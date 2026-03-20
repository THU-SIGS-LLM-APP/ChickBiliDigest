import express from 'express';
import path from 'path';
import { createServer as createViteServer } from 'vite';
import { storage } from './storage/database';
import { scheduler } from './scheduler/cron';

async function startServer() {
  const app = express();
  const PORT = 3000;

  app.use(express.json());

  // API Routes
  app.get('/api/preferences', (req, res) => {
    res.json(storage.getPreferences());
  });

  app.post('/api/preferences', (req, res) => {
    storage.savePreferences(req.body);
    scheduler.updateSchedule();
    res.json({ success: true });
  });

  app.get('/api/digests', (req, res) => {
    res.json(storage.getDigests());
  });

  app.get('/api/videos/recent', (req, res) => {
    res.json(storage.getRecentVideos());
  });

  app.post('/api/run-now', async (req, res) => {
    try {
      const prefs = storage.getPreferences();
      if (prefs.keywords.length === 0 && prefs.tags.length === 0 && prefs.creators.length === 0) {
        return res.status(400).json({ error: 'Please add at least one keyword, tag, or creator in Settings first.' });
      }

      const videos = await scheduler.runFetch();
      if (videos.length === 0) {
        return res.status(200).json({ success: true, count: 0, error: 'No videos found. Try different keywords or check if Bilibili is accessible.' });
      }
      res.json({ success: true, count: videos.length });
    } catch (error: any) {
      console.error('Fetch error:', error);
      res.status(500).json({ error: `Fetch failed: ${error.message || 'Unknown error'}` });
    }
  });

  // Vite middleware for development
  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  // Start scheduler
  scheduler.start();

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`BiliDigest server running on http://localhost:${PORT}`);
  });
}

startServer().catch(err => {
  console.error('Failed to start server:', err);
});
