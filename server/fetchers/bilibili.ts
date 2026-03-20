import axios from 'axios';
import { VideoItem, UserPreference } from '../types';

const SEARCH_API = 'https://api.bilibili.com/x/web-interface/search/all/v2';
const VIDEO_DETAIL_API = 'https://api.bilibili.com/x/web-interface/view';

export class BilibiliFetcher {
  private headers: any = {
    'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
    'Referer': 'https://www.bilibili.com',
    'Origin': 'https://www.bilibili.com',
    'Accept': 'application/json, text/plain, */*',
    'Accept-Language': 'zh-CN,zh;q=0.9,en;q=0.8',
  };

  private async ensureCookies() {
    if (this.headers.Cookie) return;
    try {
      console.log('Fetching guest cookies from Bilibili...');
      const res = await axios.get('https://api.bilibili.com/x/frontend/finger/spi', {
        headers: { 'User-Agent': this.headers['User-Agent'] }
      });
      if (res.data.code === 0) {
        const { b_3, b_4 } = res.data.data;
        this.headers.Cookie = `buvid3=${b_3}; buvid4=${b_4}`;
        console.log('Successfully obtained guest cookies.');
      }
    } catch (error) {
      console.warn('Failed to fetch guest cookies, continuing without them.');
    }
  }

  async fetchByKeyword(keyword: string, limit = 10): Promise<VideoItem[]> {
    try {
      await this.ensureCookies();
      console.log(`Searching Bilibili for: ${keyword}`);
      // Using a more specific search API that is often more reliable
      const SEARCH_TYPE_API = 'https://api.bilibili.com/x/web-interface/search/type';
      const response = await axios.get(SEARCH_TYPE_API, {
        params: { 
          keyword, 
          search_type: 'video',
          page: 1, 
          pagesize: limit,
          order: 'totalrank' // Default ranking
        },
        headers: this.headers,
        timeout: 10000
      });

      if (response.data.code !== 0) {
        console.warn(`Bilibili API returned code ${response.data.code}: ${response.data.message}`);
        if (response.data.code === -412) {
          throw new Error('Bilibili verification required (IP blocked). Try again later or use a proxy.');
        }
        return [];
      }

      // In search/type, results are directly in data.result
      const results = response.data.data.result || [];
      console.log(`Found ${results.length} results for "${keyword}"`);
      
      if (results.length === 0) {
        console.log('No results found. This might be due to strict filtering or empty results for this keyword.');
      }

      return results.map((v: any) => this.mapToVideoItem(v));
    } catch (error: any) {
      console.error(`Error fetching keyword "${keyword}":`, error.message);
      throw error;
    }
  }

  async fetchByTag(tag: string, limit = 10): Promise<VideoItem[]> {
    // Bilibili doesn't have a direct "tag" search API that is easy to use without auth
    // We'll use keyword search as a proxy for tag search
    return this.fetchByKeyword(tag, limit);
  }

  async fetchByCreator(creator: string, limit = 10): Promise<VideoItem[]> {
    // Similar to tag, we'll search for the creator name
    return this.fetchByKeyword(creator, limit);
  }

  async fetchPopular(limit = 20): Promise<VideoItem[]> {
    try {
      await this.ensureCookies();
      console.log('Fetching Bilibili popular videos as fallback...');
      const POPULAR_API = 'https://api.bilibili.com/x/web-interface/popular';
      const response = await axios.get(POPULAR_API, {
        params: { ps: limit, pn: 1 },
        headers: this.headers,
        timeout: 10000
      });

      if (response.data.code !== 0) {
        console.warn(`Bilibili Popular API returned code ${response.data.code}`);
        return [];
      }

      const results = response.data.data.list || [];
      return results.map((v: any) => this.mapToVideoItem(v));
    } catch (error: any) {
      console.error('Error fetching popular videos:', error.message);
      return [];
    }
  }

  private mapToVideoItem(v: any): VideoItem {
    // Bilibili search result mapping
    // Note: Search API returns some fields differently than Detail API
    return {
      bvid: v.bvid,
      title: v.title.replace(/<em class="keyword">/g, '').replace(/<\/em>/g, ''),
      creator: v.author,
      description: v.description || '',
      tags: (v.tag || '').split(','),
      publishTime: v.pubdate || Date.now() / 1000,
      url: `https://www.bilibili.com/video/${v.bvid}`,
      viewCount: v.play || 0,
      likeCount: v.favorites || 0 // Search API favorites is a good proxy for likes
    };
  }

  async fetchAll(prefs: UserPreference): Promise<VideoItem[]> {
    const allVideos: Map<string, VideoItem> = new Map();

    // Fetch by keywords
    for (const kw of prefs.keywords) {
      const videos = await this.fetchByKeyword(kw, 5);
      videos.forEach(v => allVideos.set(v.bvid, v));
      await new Promise(resolve => setTimeout(resolve, 500)); // 500ms delay
    }

    // Fetch by tags
    for (const tag of prefs.tags) {
      const videos = await this.fetchByTag(tag, 5);
      videos.forEach(v => allVideos.set(v.bvid, v));
      await new Promise(resolve => setTimeout(resolve, 500));
    }

    // Fetch by creators
    for (const creator of prefs.creators) {
      const videos = await this.fetchByCreator(creator, 5);
      videos.forEach(v => allVideos.set(v.bvid, v));
      await new Promise(resolve => setTimeout(resolve, 500));
    }

    return Array.from(allVideos.values());
  }
}
