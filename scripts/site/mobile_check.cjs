// usage: node mobile_check.cjs <url> <out_png>  -> phone view scrolled to the first slide figure, plus overflow numbers
const { chromium } = require(process.env.PLAYWRIGHT || 'playwright');
(async () => {
  const [url, out] = process.argv.slice(2);
  const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2 });
  await p.goto(url, { waitUntil: 'networkidle' });
  const fig = p.locator('figure.slide-fig').nth(1); await fig.scrollIntoViewIfNeeded();
  await p.waitForTimeout(1500);
  await p.evaluate(() => window.scrollBy(0, -120));
  await p.screenshot({ path: out });
  const r = await p.evaluate(() => ({ W: document.documentElement.clientWidth, sw: document.documentElement.scrollWidth,
    scroller: (() => { const a = document.querySelector('.slide-img'); return a ? [a.clientWidth, a.scrollWidth] : null; })() }));
  console.log(JSON.stringify(r)); await b.close();
})();
