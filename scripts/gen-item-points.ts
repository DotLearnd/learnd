// Writes the points table for the database from the catalogue in this repo.
//   npx tsx scripts/gen-item-points.ts          (or: npm run gen:points)
//   npx tsx scripts/gen-item-points.ts --check  exits with an error when it is out of date
// The SQL goes into a new migration, supabase/migrations/<UTC time>_item_points.sql, but only
// when the content changed since the newest *_item_points.sql, so running it twice writes
// nothing new. Apply that file in Supabase (GitHub integration, or paste it into SQL Editor).
import fs from 'node:fs';
import path from 'node:path';
import { itemPointsSql } from '../lib/item-points';

const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const dir = path.join(root, 'supabase/migrations');

export function latestItemPointsFile(): string | null {
  const files = fs.readdirSync(dir).filter(f => /^\d{14}_item_points\.sql$/.test(f)).sort();
  return files.length ? path.join(dir, files[files.length - 1]) : null;
}

function stamp(): string {
  const now = new Date().toISOString().replace(/\D/g, '').slice(0, 14);
  const newest = fs.readdirSync(dir).map(f => f.slice(0, 14)).filter(s => /^\d{14}$/.test(s)).sort().pop() || '0';
  // Migrations run in name order, so the new file must sort after every existing one.
  return now > newest ? now : String(BigInt(newest) + 1n);
}

const sql = itemPointsSql();
const latest = latestItemPointsFile();
if (latest && fs.readFileSync(latest, 'utf8') === sql) {
  console.log(`item points: up to date (${path.relative(root, latest)})`);
} else if (process.argv.includes('--check')) {
  console.error(`item points: the catalogue changed. Run \`npm run gen:points\` and apply the new supabase/migrations/*_item_points.sql in Supabase.`);
  process.exit(1);
} else {
  const file = path.join(dir, `${stamp()}_item_points.sql`);
  fs.writeFileSync(file, sql);
  console.log(`item points: wrote ${path.relative(root, file)}; apply it in Supabase (SQL Editor or the GitHub integration).`);
}
