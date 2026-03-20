import fs from 'fs';
import path from 'path';
import { VideoItem, Digest } from '../types';
import { format } from 'date-fns';

const DIGEST_DIR = path.join(process.cwd(), 'data', 'digests');
if (!fs.existsSync(DIGEST_DIR)) {
  fs.mkdirSync(DIGEST_DIR, { recursive: true });
}

export class DigestGenerator {
  generateMarkdown(videos: VideoItem[]): string {
    const dateStr = format(new Date(), 'yyyy-MM-dd');
    let md = `# Bilibili Daily Digest - ${dateStr}\n\n`;
    
    if (videos.length === 0) {
      md += "No new recommendations for today. Check back tomorrow!\n";
      return md;
    }

    md += `Found ${videos.length} videos matching your preferences.\n\n`;

    videos.forEach((v, i) => {
      md += `### ${i + 1}. [${v.title}](${v.url})\n`;
      md += `- **Creator:** ${v.creator}\n`;
      md += `- **Score:** ${v.score?.toFixed(1)}\n`;
      md += `- **Views:** ${v.viewCount.toLocaleString()}\n`;
      md += `- **Published:** ${format(new Date(v.publishTime * 1000), 'yyyy-MM-dd HH:mm')}\n`;
      md += `- **Tags:** ${v.tags.join(', ')}\n\n`;
      if (v.description) {
        const desc = v.description.length > 200 ? v.description.substring(0, 200) + '...' : v.description;
        md += `> ${desc}\n\n`;
      }
      md += `---\n\n`;
    });

    return md;
  }

  saveToFile(content: string): string {
    const filename = `digest_${format(new Date(), 'yyyyMMdd_HHmm')}.md`;
    const filepath = path.join(DIGEST_DIR, filename);
    fs.writeFileSync(filepath, content);
    return filepath;
  }
}
