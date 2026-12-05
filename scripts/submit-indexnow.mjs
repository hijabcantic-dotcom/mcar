import pages from '../lib/sitemap-pages.json' with { type: 'json' };

const origin = new URL('https://mechanichead.com');
const urlList = pages.flatMap(({ path }) => ['', '?lang=en', '?lang=zh'].map((query) => new URL(path + query, origin).href));

if (process.argv.includes('--dry-run')) {
  console.log(JSON.stringify({ host: origin.hostname, urlList }, null, 2));
} else {
  const key = process.env.INDEXNOW_KEY;
  if (!key || !/^[a-zA-Z0-9-]{8,128}$/.test(key)) {
    console.error('Set INDEXNOW_KEY to your IndexNow verification key (8–128 letters, digits or hyphens).');
    process.exitCode = 1;
  } else {
    try {
      const response = await fetch('https://api.indexnow.org/indexnow', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json; charset=utf-8' },
        body: JSON.stringify({ host: origin.hostname, key, urlList }),
        signal: AbortSignal.timeout(10000),
      });
      if (response.status === 202) console.log(`Submitted ${urlList.length} URLs. IndexNow key verification is pending.`);
      else if (response.status === 200) console.log(`Submitted ${urlList.length} URLs to IndexNow.`);
      else throw new Error(`IndexNow returned HTTP ${response.status}.`);
    } catch (error) {
      console.error(error instanceof Error ? error.message : 'IndexNow request failed.');
      process.exitCode = 1;
    }
  }
}
