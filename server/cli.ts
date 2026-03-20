import { scheduler } from './scheduler/cron';
import { storage } from './storage/database';

const args = process.argv.slice(2);
const command = args[0];

async function runCli() {
  switch (command) {
    case 'run':
      console.log('Running manual fetch...');
      await scheduler.runFetch();
      process.exit(0);
      break;
    
    case 'init-config':
      console.log('Initializing default preferences...');
      storage.getPreferences(); // This creates defaults if not exists
      console.log('Done.');
      process.exit(0);
      break;

    case 'digest':
      const digests = storage.getDigests(1);
      if (digests.length > 0) {
        console.log('--- LATEST DIGEST ---');
        console.log(digests[0].content);
      } else {
        console.log('No digests found.');
      }
      process.exit(0);
      break;

    default:
      console.log('Usage: npm run cli -- [run|init-config|digest]');
      process.exit(1);
  }
}

runCli().catch(err => {
  console.error('CLI Error:', err);
  process.exit(1);
});
