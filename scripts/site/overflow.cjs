// usage: node overflow.cjs <url> [width]  -> lists elements wider than the viewport
const { chromium } = require(process.env.PLAYWRIGHT || 'playwright');
(async () => {
  const [url, w = '390'] = process.argv.slice(2);
  const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: +w, height: 800 } });
  await p.goto(url, { waitUntil: 'networkidle' });
  const r = await p.evaluate(() => { const W = document.documentElement.clientWidth; const out = [];
    for (const el of document.querySelectorAll('body *')) { const rc = el.getBoundingClientRect(); if (rc.right > W + 1 && rc.width > 0) out.push([el.tagName + (el.className ? '.' + String(el.className).split(' ')[0] : ''), Math.round(rc.left), Math.round(rc.right), (el.textContent || '').trim().slice(0, 30)]); }
    return { W, sw: document.documentElement.scrollWidth, out: out.slice(0, 15) }; });
  console.log(JSON.stringify(r)); await b.close();
})();
