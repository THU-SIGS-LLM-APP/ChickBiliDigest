export interface UserPreference {
  tags: string[];
  creators: string[];
  keywords: string[];
  negativeKeywords: string[];
  excludedCreators: string[];
  fetchTime: string; // HH:mm
  maxResults: number;
}

export interface VideoItem {
  bvid: string;
  title: string;
  creator: string;
  description: string;
  tags: string[];
  publishTime: number; // timestamp
  url: string;
  viewCount: number;
  likeCount: number;
  score?: number;
}

export interface Digest {
  id: number;
  date: string;
  content: string;
  videoCount: number;
}
