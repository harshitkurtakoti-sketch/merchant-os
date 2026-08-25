/**
 * disk_store.ts — SERVER ONLY
 * Handles file-system persistence for MockStore.
 * Only called from Node.js server contexts (API routes, server components).
 * Client bundles never import this file directly.
 */
import fs from 'fs';
import path from 'path';

const FILE_PATH = path.join(process.cwd(), '.data', 'merchant_store.json');

export function saveStoreToDisk(data: Record<string, unknown[]>): void {
  try {
    const dir = path.dirname(FILE_PATH);
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true });
    }
    fs.writeFileSync(FILE_PATH, JSON.stringify(data, null, 2), 'utf-8');
  } catch (err) {
    console.warn('[disk_store:save]', err);
  }
}

export function loadStoreFromDisk(): Record<string, unknown[]> | null {
  try {
    if (!fs.existsSync(FILE_PATH)) return null;
    const raw = fs.readFileSync(FILE_PATH, 'utf-8');
    if (!raw || !raw.trim()) return null;
    const data = JSON.parse(raw);
    return (data && typeof data === 'object') ? data : null;
  } catch (err) {
    console.warn('[disk_store:load]', err);
    return null;
  }
}
