import { spawnSync } from 'node:child_process';
import { existsSync } from 'node:fs';

function run(args: string[]) {
  const result = spawnSync(process.execPath,args,{ stdio:'inherit' });
  if (result.error) throw result.error;
  if (result.status !== 0) process.exit(result.status ?? 1);
}

if (process.env.VERCEL_ENV === 'preview' && process.env.SITE_PREVIEW_MIGRATE === '1') {
  if (!process.env.DATABASE_URL || existsSync('.env.local') || existsSync('.env')) {
    throw new Error('Configure the isolated Preview database through Vercel.');
  }
  run(['--import','tsx','scripts/migrate.ts']);
}
run(['node_modules/next/dist/bin/next','build','--webpack']);
