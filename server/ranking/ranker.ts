import { VideoItem, UserPreference } from '../types';

export class VideoRanker {
  rank(videos: VideoItem[], prefs: UserPreference): VideoItem[] {
    return videos
      .map(video => ({
        ...video,
        score: this.calculateScore(video, prefs)
      }))
      .filter(video => !this.isExcluded(video, prefs))
      .sort((a, b) => (b.score || 0) - (a.score || 0));
  }

  private calculateScore(video: VideoItem, prefs: UserPreference): number {
    let score = 0;

    // 1. Creator Match
    if (prefs.creators.some(c => video.creator.toLowerCase().includes(c.toLowerCase()))) {
      score += 50;
    }

    // 2. Keyword Match (Title and Description)
    const text = (video.title + ' ' + video.description).toLowerCase();
    prefs.keywords.forEach(kw => {
      if (text.includes(kw.toLowerCase())) {
        score += 20;
      }
    });

    // 3. Tag Match
    video.tags.forEach(tag => {
      if (prefs.tags.some(t => tag.toLowerCase().includes(t.toLowerCase()))) {
        score += 15;
      }
    });

    // 4. Recency Bonus (Videos from last 24h)
    const now = Date.now() / 1000;
    const ageInHours = (now - video.publishTime) / 3600;
    if (ageInHours < 24) {
      score += 30;
    } else if (ageInHours < 72) {
      score += 10;
    }

    // 5. Popularity Bonus (Logarithmic scale for view count)
    if (video.viewCount > 0) {
      score += Math.log10(video.viewCount) * 5;
    }

    // 6. Penalty for Negative Keywords
    prefs.negativeKeywords.forEach(nw => {
      if (text.includes(nw.toLowerCase())) {
        score -= 100;
      }
    });

    return score;
  }

  private isExcluded(video: VideoItem, prefs: UserPreference): boolean {
    // Excluded creators
    if (prefs.excludedCreators.some(ec => video.creator.toLowerCase().includes(ec.toLowerCase()))) {
      return true;
    }

    // Hard exclusion for very low scores (negative keywords)
    if ((video.score || 0) < -50) {
      return true;
    }

    return false;
  }
}
