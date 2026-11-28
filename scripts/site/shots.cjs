// usage: node shots.cjs <base_url> <out_dir>  -> full-page PNGs of every page at 1440 and 390 wide
const { chromium } = require(process.env.PLAYWRIGHT || 'playwright');
const pages = (process.env.PAGES ? process.env.PAGES.split(',') : null) || ['', 'cv/'];
(async () => {
  const [base, out] = process.argv.slice(2);
  const b = await chromium.launch();
  for (const w of [1440, 390]) {
    const p = await b.newPage({ viewport: { width: w, height: 900 }, deviceScaleFactor: 1 });
    for (const u of pages) {
      await p.goto(base + u, { waitUntil: 'networkidle' });
      // lazy images: scroll through once so every slide image is loaded
      await p.evaluate(async () => { for (let y = 0; y < document.body.scrollHeight; y += 700) { window.scrollTo(0, y); await new Promise(r => setTimeout(r, 60)); } window.scrollTo(0, 0); });
      await p.waitForLoadState('networkidle');
      const name = (u.replace(/projects\//, '').replace(/\//g, '') || 'home') + '_' + w + '.png';
      await p.screenshot({ path: out + '/' + name, fullPage: true });
      console.log(name);
    }
    await p.close();
  }
  await b.close();
})();
