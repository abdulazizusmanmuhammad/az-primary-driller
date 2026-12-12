import { mkdir, writeFile } from 'node:fs/promises';
import { dirname, resolve } from 'node:path';
import { chromium } from 'playwright-core';
import { STORAGE_KEYS } from '../src/utils/storage.js';

const DEFAULT_BASE = 'http://localhost:5173/az-primary-driller/';
const DEFAULT_OUT = 'migration-data/localstorage-export.json';
const CHROME = process.env.CHROME_PATH ?? '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';

function readArg(name, fallback) {
  const index = process.argv.indexOf(name);
  if (index === -1) return fallback;
  return process.argv[index + 1] ?? fallback;
}

const baseUrl = readArg('--url', DEFAULT_BASE);
const outPath = resolve(readArg('--out', DEFAULT_OUT));
const headed = process.argv.includes('--headed');

const browser = await chromium.launch({
  headless: !headed,
  executablePath: CHROME,
});

try {
  const page = await browser.newPage({ viewport: { width: 1280, height: 900 } });

  await page.goto(baseUrl, { waitUntil: 'load' });
  await page.waitForTimeout(1000);

  const exported = await page.evaluate((keys) => {
    const data = {};
    const missing = [];
    const invalid = [];

    for (const [name, key] of Object.entries(keys)) {
      const raw = window.localStorage.getItem(key);

      if (raw === null) {
        missing.push(name);
        continue;
      }

      try {
        data[name] = JSON.parse(raw);
      } catch {
        invalid.push(name);
        data[name] = raw;
      }
    }

    return {
      data,
      missing,
      invalid,
      localStorageKeys: Object.keys(window.localStorage).sort(),
    };
  }, STORAGE_KEYS);

  const payload = {
    metadata: {
      exportedAt: new Date().toISOString(),
      sourceUrl: baseUrl,
      origin: new URL(baseUrl).origin,
      storageKeys: STORAGE_KEYS,
    },
    ...exported,
  };

  await mkdir(dirname(outPath), { recursive: true });
  await writeFile(outPath, `${JSON.stringify(payload, null, 2)}\n`, 'utf8');

  console.log(`Exported localStorage data to ${outPath}`);
  console.log(`Missing keys: ${exported.missing.length ? exported.missing.join(', ') : 'none'}`);
  console.log(`Invalid JSON: ${exported.invalid.length ? exported.invalid.join(', ') : 'none'}`);
} finally {
  await browser.close();
}
