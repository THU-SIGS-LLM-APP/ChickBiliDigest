import cron from 'node-cron';
import { storage } from '../storage/database';
import { BilibiliFetcher } from '../fetchers/bilibili';
import { VideoRanker } from '../ranking/ranker';
import { DigestGenerator } from '../notifier/digest';
import { format } from 'date-fns';

export class Scheduler {
  private fetcher = new BilibiliFetcher();
  private ranker = new VideoRanker();
  private digestGen = new DigestGenerator();
  private task: any = null;

  start() {
    const prefs = storage.getPreferences();
    const [hour, minute] = prefs.fetchTime.split(':');
    
    // Schedule daily fetch
    const cronExpr = `${minute} ${hour} * * *`;
    console.log(`Scheduling daily fetch at ${prefs.fetchTime} (Cron: ${cronExpr})`);
    
    if (this.task) this.task.stop();
    
    this.task = cron.schedule(cronExpr, () => {
      console.log('Running scheduled fetch...');
      this.runFetch();
    });
  }

  async runFetch() {
    try {
      const prefs = storage.getPreferences();
      console.log('Fetching videos from Bilibili...');
      
      let rawVideos = await this.fetcher.fetchAll(prefs);
      console.log(`Fetched ${rawVideos.length} raw videos.`);

      // Fallback to popular if nothing found
      if (rawVideos.length === 0) {
        console.log('Keyword search returned 0 results. Falling back to popular videos...');
        rawVideos = await this.fetcher.fetchPopular(20);
      }
      
      const rankedVideos = this.ranker.rank(rawVideos, prefs);
      const topVideos = rankedVideos.slice(0, prefs.maxResults);
      
      console.log(`Top ${topVideos.length} videos selected.`);

      // Save to DB
      storage.saveVideos(topVideos);

      // Generate Digest
      const md = this.digestGen.generateMarkdown(topVideos);
      const filepath = this.digestGen.saveToFile(md);
      
      // Save digest to DB
      storage.saveDigest({
        date: format(new Date(), 'yyyy-MM-dd'),
        content: md,
        videoCount: topVideos.length
      });

      console.log(`Digest generated and saved to ${filepath}`);
      return topVideos;
    } catch (error) {
      console.error('Error during fetch run:', error);
      throw error;
    }
  }

  updateSchedule() {
    this.start();
  }
}

export const scheduler = new Scheduler();
