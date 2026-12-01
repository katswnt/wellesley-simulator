// Compare the two production builds served locally, with a fresh browser per campus.
const {chromium} = await import(process.env.PLAYWRIGHT_MODULE || 'playwright');
const [wellesley, stanford] = process.argv.slice(2);
if (!wellesley || !stanford) throw new Error('Pass the Wellesley and Stanford production-build URLs.');

const sites = [
  {name:'Wellesley', url:wellesley, title:'#title[data-live="true"]', play:'#titlePlay', game:'body[data-screen="play"]'},
  {name:'Stanford', url:stanford, title:'#title.live', play:'#title [data-act="play"]', game:'body.in-game'}
];

async function sample(session, site, phase) {
  await session.send('HeapProfiler.collectGarbage');
  const {usedSize, backingStorageSize} = await session.send('Runtime.getHeapUsage');
  const mib = bytes => Math.round(bytes / 1048576 * 10) / 10;
  return {site, phase, javascriptMiB:mib(usedSize), backingStorageMiB:mib(backingStorageSize)};
}

const results = [];
for (const site of sites) {
  const browser = await chromium.launch({
    executablePath:process.env.CHROMIUM_PATH || undefined,
    args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']
  });
  try {
    const page = await browser.newPage({viewport:{width:390,height:844},deviceScaleFactor:1,hasTouch:true,isMobile:true});
    page.setDefaultTimeout(180000);
    const origin = new URL(site.url).origin;
    await page.route('**/*', route => {
      const url = new URL(route.request().url());
      return /^https?:$/.test(url.protocol) && url.origin !== origin ? route.abort() : route.continue();
    });
    const session = await page.context().newCDPSession(page);
    await page.goto(site.url, {waitUntil:'domcontentloaded'});
    await page.locator(site.title).waitFor();
    results.push(await sample(session, site.name, 'flyover'));
    await page.locator(site.play).click();
    await page.locator(site.game).waitFor();
    await page.evaluate(() => new Promise(resolve => requestAnimationFrame(() =>
      requestAnimationFrame(() => requestAnimationFrame(resolve)))));
    results.push(await sample(session, site.name, 'playing'));
  } finally {
    await browser.close();
  }
}
console.table(results);
