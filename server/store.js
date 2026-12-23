import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DATA_DIR = process.env.DIAR_DATA_DIR ? path.resolve(process.env.DIAR_DATA_DIR) : path.join(__dirname, 'data');
const DB_FILE = path.join(DATA_DIR, 'db.json');

let cache = null;

export function getDB() {
  if (cache) return cache;
  if (!fs.existsSync(DB_FILE)) return null;
  cache = JSON.parse(fs.readFileSync(DB_FILE, 'utf8'));
  return cache;
}

export function saveDB(db = cache) {
  if (!db) return;
  cache = db;
  fs.mkdirSync(DATA_DIR, { recursive: true });
  const tmp = `${DB_FILE}.tmp`;
  fs.writeFileSync(tmp, JSON.stringify(db, null, 2), 'utf8');
  fs.renameSync(tmp, DB_FILE);
}

export function setDB(db) {
  cache = db;
  saveDB(db);
}

export function clearCache() {
  cache = null;
}

export function dbFilePath() {
  return DB_FILE;
}
