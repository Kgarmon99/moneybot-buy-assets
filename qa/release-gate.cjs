const { chromium } = require('playwright');
const assert = require('node:assert/strict');
const URL = 'http://127.0.0.1:5199/';

const results = [];
const errors = [];
const blockers = [];
const check = (name, condition, detail = '') => {
  if (!condition) throw new Error(`${name}${detail ? `: ${detail}` : ''}`);
  results.push({ name, detail });
};
function monitor(page) {
  page.on('console', msg => { if (msg.type() === 'error') errors.push(`console: ${msg.text()}`); });
  page.on('pageerror', err => errors.push(`pageerror: ${err.message}`));
  page.on('requestfailed', req => errors.push(`requestfailed: ${req.url()} ${req.failure()?.errorText || ''}`));
  page.on('response', res => { if (res.status() >= 400) errors.push(`http ${res.status()}: ${res.url()}`); });
}

(async () => {
  const browser = await chromium.launch({ headless: true, executablePath: process.env.CHROME_PATH || '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome' });
  try {
    const desktop = await browser.newContext({ viewport: { width: 1280, height: 900 }, reducedMotion: 'reduce' });
    const page = await desktop.newPage();
    monitor(page);
    await page.goto(URL, { waitUntil: 'networkidle' });
    check('initial dialog visible', await page.locator('#startModal').evaluate(el => el.classList.contains('open')));
    await page.waitForFunction(() => document.activeElement?.id === 'startBtn');
    check('initial focus', await page.evaluate(() => document.activeElement?.id === 'startBtn'));
    check('all images loaded', await page.locator('img').evaluateAll(imgs => imgs.every(i => i.complete && i.naturalWidth > 0)));
    check('kit mascot path', await page.evaluate(() => MoneyBotGameKit.asset('mascotAvatar') === 'assets/moneybot/assets/moneybot-logo-avatar.png'));
    check('no horizontal overflow desktop', await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
    const viewportContent = await page.locator('meta[name="viewport"]').getAttribute('content');
    check('viewport allows user zoom', !/user-scalable\s*=\s*no/i.test(viewportContent || ''), viewportContent || 'missing');
    const nameless = await page.locator('button').evaluateAll(btns => btns.filter(b => !(b.getAttribute('aria-label') || b.innerText).trim()).length);
    check('buttons have accessible names', nameless === 0, `${nameless} nameless`);
    check('reduced motion rule active', await page.evaluate(() => matchMedia('(prefers-reduced-motion: reduce)').matches && getComputedStyle(document.querySelector('.modal-card')).animationName === 'none'));

    await page.keyboard.press('Enter');
    await page.waitForFunction(() => document.activeElement?.matches('[data-inspect="income"]'));
    check('start via keyboard and focus transfer', await page.evaluate(() => state.mode === 'auction' && document.activeElement?.dataset.inspect === 'income'));
    await page.keyboard.press('q');
    await page.keyboard.press('w');
    await page.keyboard.press('e');
    check('inspection keyboard shortcuts', await page.evaluate(() => state.credits === 0 && state.inspections.has('income') && state.inspections.has('costs') && !state.inspections.has('risk')));
    check('yield verification semantics', await page.evaluate(() => !document.querySelector('#yieldValue').textContent.includes('est.') && document.querySelector('#yieldCell').classList.contains('revealed')));
    const bidBefore = await page.evaluate(() => state.bid);
    await page.keyboard.press('1');
    check('cash-bid keyboard shortcut', await page.evaluate(before => state.leader === 'You' && state.bid > before && state.financed === false, bidBefore));
    const cashBeforeFinance = await page.evaluate(() => state.cash);
    await page.keyboard.press('2');
    check('finance keyboard shortcut', await page.evaluate(cash => state.leader === 'You' && state.financed === true && state.cash === cash, cashBeforeFinance));
    await page.keyboard.press('3');
    check('binding bid cannot be passed away', await page.evaluate(() => state.passed === false && document.querySelector('.toast')?.textContent.includes('binding')));
    const targets = await page.locator('.inspection-buttons button, .ceiling-controls button, .auction-controls button, #soundBtn').evaluateAll(btns => btns.filter(b => !b.disabled && getComputedStyle(b).display !== 'none').map(b => ({id:b.id || b.dataset.inspect, w:b.getBoundingClientRect().width, h:b.getBoundingClientRect().height})));
    check('desktop controls meet 44px targets', targets.every(t => t.w >= 44 && t.h >= 44), JSON.stringify(targets.filter(t => t.w < 44 || t.h < 44)));
    await desktop.close();

    const mobile = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, deviceScaleFactor: 2 });
    const mp = await mobile.newPage();
    monitor(mp);
    await mp.goto(URL, { waitUntil: 'networkidle' });
    check('no horizontal overflow mobile start', await mp.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
    const startBox = await mp.locator('#startBtn').boundingBox();
    await mp.touchscreen.tap(startBox.x + startBox.width / 2, startBox.y + startBox.height / 2);
    await mp.waitForFunction(() => state.mode === 'auction');
    const inspect = mp.locator('[data-inspect="income"]');
    await inspect.scrollIntoViewIfNeeded();
    const inspectBox = await inspect.boundingBox();
    await mp.touchscreen.tap(inspectBox.x + inspectBox.width / 2, inspectBox.y + inspectBox.height / 2);
    check('touch inspection behavior', await mp.evaluate(() => state.inspections.has('income') && state.credits === 1));
    const mobileMetrics = await mp.evaluate(() => {
      const ids = ['timer','lotCard','bidBtn','financeBtn','passBtn'];
      const rects = Object.fromEntries(ids.map(id => { const r=document.getElementById(id).getBoundingClientRect(); return [id,{top:Math.round(r.top),bottom:Math.round(r.bottom),left:Math.round(r.left),right:Math.round(r.right),width:Math.round(r.width),height:Math.round(r.height)}]; }));
      const buttons=[...document.querySelectorAll('.inspection-buttons button,.ceiling-controls button,.auction-controls button,#soundBtn')].filter(b=>!b.disabled).map(b=>({name:b.id||b.dataset.inspect,w:b.getBoundingClientRect().width,h:b.getBoundingClientRect().height}));
      return {innerWidth,innerHeight,scrollWidth:document.documentElement.scrollWidth,scrollHeight:document.documentElement.scrollHeight,scrollY,rects,buttons};
    });
    check('no horizontal overflow mobile play', mobileMetrics.scrollWidth <= mobileMetrics.innerWidth, JSON.stringify(mobileMetrics));
    check('mobile controls meet 44px targets', mobileMetrics.buttons.every(t => t.w >= 44 && t.h >= 44), JSON.stringify(mobileMetrics.buttons.filter(t => t.w < 44 || t.h < 44)));
    const primaryVisible = ['bidBtn','financeBtn','passBtn'].every(id => mobileMetrics.rects[id].top >= 0 && mobileMetrics.rects[id].bottom <= mobileMetrics.innerHeight);
    if (!primaryVisible) blockers.push(`At 390x844 and scrollY=0, primary controls begin at y=${mobileMetrics.rects.bidBtn.top} and Pass ends at y=${mobileMetrics.rects.passBtn.bottom}; viewport ends at y=${mobileMetrics.innerHeight}.`);
    results.push({name:'primary mobile controls visible without scrolling', detail:primaryVisible ? 'PASS' : 'FAIL'});
    await mp.locator('#bidBtn').scrollIntoViewIfNeeded();
    const bidBox = await mp.locator('#bidBtn').boundingBox();
    await mp.touchscreen.tap(bidBox.x + bidBox.width / 2, bidBox.y + bidBox.height / 2);
    check('touch bid behavior', await mp.evaluate(() => state.leader === 'You' && state.bid > LOTS[state.round].open));
    results.push({name:'mobile geometry', detail:JSON.stringify(mobileMetrics)});
    await mp.screenshot({ path: '/tmp/moneybot-release-gate-mobile.png', fullPage: true });
    await mobile.close();

    const econ = await browser.newContext({ viewport: { width: 1000, height: 800 } });
    const ep = await econ.newPage();
    monitor(ep);
    await ep.goto(URL, { waitUntil: 'networkidle' });
    const invariant = await ep.evaluate(() => LOTS.map(l => ({name:l.name, claimed:l.claimed, costs:l.costs, trueFlow:l.trueFlow, ok:l.claimed-l.costs===l.trueFlow})));
    check('lot cashflow arithmetic', invariant.every(x => x.ok), JSON.stringify(invariant.filter(x => !x.ok)));
    await ep.click('#startBtn');
    await ep.evaluate(() => clearTimers());
    await ep.click('#financeBtn');
    await ep.evaluate(() => hammer());
    const financed = await ep.evaluate(() => ({cash:state.cash,debt:state.debt,debtPayment:state.debtPayment,flow:flow(),worth:worth(),bid:state.bid,price:state.holdings[0].price,value:state.holdings[0].value}));
    const expectedDown = Math.ceil(financed.bid * .4);
    const expectedLoan = financed.bid - expectedDown;
    check('financing cash/debt arithmetic', financed.cash === 10000-expectedDown && financed.debt === expectedLoan && financed.debtPayment === Math.ceil(expectedLoan*.018) && financed.flow === 215-Math.ceil(expectedLoan*.018), JSON.stringify(financed));
    check('net-worth arithmetic', financed.worth === financed.cash + financed.value - financed.debt, JSON.stringify(financed));
    check('score cap', await ep.evaluate(() => { state.score = 1_000_000; return portfolioScore() === 10000; }));
    const rp = await econ.newPage();
    monitor(rp);
    await rp.goto(URL, { waitUntil: 'networkidle' });
    await rp.click('#startBtn');
    const rivalBudget = await rp.evaluate(() => { clearTimers(); state.bid = 2000; state.leader = 'Maya'; hammer(); return state.rivals.maya.budget; });
    check('rival purchase reduces budget', rivalBudget === 7200, String(rivalBudget));
    await econ.close();

    const timed = await browser.newContext({ viewport: { width: 1000, height: 900 } });
    const tp = await timed.newPage();
    monitor(tp);
    await tp.goto(URL, { waitUntil: 'networkidle' });
    await tp.click('#startBtn');
    await tp.click('#soundBtn');
    await tp.click('#passBtn');
    await tp.waitForSelector('#lotResultModal.open', { timeout: 15000 });
    check('natural countdown and pass settlement', await tp.evaluate(() => state.mode === 'result' && state.passed === true && state.leader !== 'You' && state.holdings.length === 0));
    await timed.close();

    const full = await browser.newContext({ viewport: { width: 1000, height: 900 } });
    const fp = await full.newPage();
    monitor(fp);
    await fp.goto(URL, { waitUntil: 'networkidle' });
    await fp.click('#startBtn');
    await fp.click('#soundBtn');
    for (let i=0; i<8; i++) {
      await fp.click('#passBtn');
      await fp.evaluate(() => { state.time = 0; hammer(); });
      await fp.waitForSelector('#lotResultModal.open');
      check(`lot ${i+1} settled`, await fp.locator('#roundValue').textContent() === `${i+1} / 8`);
      await fp.click('#nextLotBtn');
    }
    await fp.waitForSelector('#stressModal.open');
    await fp.waitForFunction(() => document.activeElement?.id === 'runStressBtn');
    check('stress-test transition', await fp.evaluate(() => state.mode === 'stress' && document.activeElement?.id === 'runStressBtn'));
    await fp.click('#runStressBtn');
    await fp.waitForSelector('#gameResultModal.open', { timeout: 8000 });
    check('full completion', await fp.evaluate(() => state.mode === 'done' && document.querySelector('#grade').textContent === 'D'));
    check('completion focus', await fp.evaluate(() => document.activeElement?.id === 'restartBtn'));
    await fp.click('#restartBtn');
    check('restart reset', await fp.evaluate(() => state.mode === 'start' && state.round === 0 && state.cash === 10000 && state.debt === 0 && state.holdings.length === 0 && state.sound === false && document.querySelector('#soundBtn').textContent === 'MUTE' && document.querySelector('#startModal').classList.contains('open') && document.activeElement?.id === 'startBtn'));
    await full.close();

    check('no console/page/network errors', errors.length === 0, errors.join(' | '));
    const ok = blockers.length === 0 && errors.length === 0;
    console.log(JSON.stringify({ok, results, blockers, errors}, null, 2));
    if (!ok) process.exitCode = 1;
  } catch (err) {
    console.error(JSON.stringify({ok:false, error:err.stack || String(err), results, blockers, errors}, null, 2));
    process.exitCode = 1;
  } finally {
    await browser.close();
  }
})();
