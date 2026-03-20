import Database from 'better-sqlite3';
import path from 'path';
import fs from 'fs';
import { UserPreference, VideoItem, Digest } from '../types';

const DATA_DIR = path.join(process.cwd(), 'data');
if (!fs.existsSync(DATA_DIR)) {
  fs.mkdirSync(DATA_DIR);
}

const db = new Database(path.join(DATA_DIR, 'bili_digest.db'));

// Initialize tables
db.exec(`
  CREATE TABLE IF NOT EXISTS preferences (
    id INTEGER PRIMARY KEY CHECK (id = 1),
    data TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS videos (
    bvid TEXT PRIMARY KEY,
    title TEXT,
    creator TEXT,
    description TEXT,
    tags TEXT,
    publish_time INTEGER,
    url TEXT,
    view_count INTEGER,
    like_count INTEGER,
    score REAL,
    fetched_at INTEGER
  );

  CREATE TABLE IF NOT EXISTS digests (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    date TEXT NOT NULL,
    content TEXT NOT NULL,
    video_count INTEGER NOT NULL,
    created_at INTEGER NOT NULL
  );
`);

export const storage = {
  getPreferences(): UserPreference {
    const row = db.prepare('SELECT data FROM preferences WHERE id = 1').get() as { data: string } | undefined;
    if (!row) {
      const defaultPrefs: UserPreference = {
        tags: [],
        creators: [],
        keywords: [],
        negativeKeywords: [],
        excludedCreators: [],
        fetchTime: '09:00',
        maxResults: 10
      };
      this.savePreferences(defaultPrefs);
      return defaultPrefs;
    }
    return JSON.parse(row.data);
  },

  savePreferences(prefs: UserPreference) {
    const data = JSON.stringify(prefs);
    db.prepare('INSERT OR REPLACE INTO preferences (id, data) VALUES (1, ?)').run(data);
  },

  saveVideos(videos: VideoItem[]) {
    const insert = db.prepare(`
      INSERT OR REPLACE INTO videos 
      (bvid, title, creator, description, tags, publish_time, url, view_count, like_count, score, fetched_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);

    const transaction = db.transaction((items: VideoItem[]) => {
      for (const item of items) {
        insert.run(
          item.bvid,
          item.title,
          item.creator,
          item.description,
          JSON.stringify(item.tags),
          item.publishTime,
          item.url,
          item.viewCount,
          item.likeCount,
          item.score || 0,
          Date.now()
        );
      }
    });

    transaction(videos);
  },

  getVideoByBvid(bvid: string): VideoItem | undefined {
    const row = db.prepare('SELECT * FROM videos WHERE bvid = ?').get() as any;
    if (!row) return undefined;
    return {
      bvid: row.bvid,
      title: row.title,
      creator: row.creator,
      description: row.description,
      tags: JSON.parse(row.tags),
      publishTime: row.publish_time,
      url: row.url,
      viewCount: row.view_count,
      likeCount: row.like_count,
      score: row.score
    };
  },

  saveDigest(digest: Omit<Digest, 'id'>) {
    db.prepare('INSERT INTO digests (date, content, video_count, created_at) VALUES (?, ?, ?, ?)')
      .run(digest.date, digest.content, digest.videoCount, Date.now());
  },

  getDigests(limit = 10): Digest[] {
    return db.prepare('SELECT * FROM digests ORDER BY created_at DESC LIMIT ?').all(limit) as Digest[];
  },

  getRecentVideos(limit = 50): VideoItem[] {
    const rows = db.prepare('SELECT * FROM videos ORDER BY fetched_at DESC LIMIT ?').all(limit) as any[];
    return rows.map(row => ({
      bvid: row.bvid,
      title: row.title,
      creator: row.creator,
      description: row.description,
      tags: JSON.parse(row.tags),
      publishTime: row.publish_time,
      url: row.url,
      viewCount: row.view_count,
      likeCount: row.like_count,
      score: row.score
    }));
  }
};
