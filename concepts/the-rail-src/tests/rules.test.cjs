/* Business-rule checks for the clickable prototype.
   Run: python3 concepts/the-rail-src/build.py && node concepts/the-rail-src/tests/rules.test.cjs
   Each test loads a fresh copy of the built page with the #test hook (window.__t) and compares what run(t) returns. */
const { chromium } = require('playwright');
const path = require('path');
const assert = require('assert');

const PAGE = 'file://' + path.resolve(__dirname, '../../the-rail.html') + '#test';

const draft = (total, extra = {}) => ({ title: 'Test', fit: '', parts: [], tailors: [], manager: null, tags: [], due: '2025-05-15', brief: 'Test', refs: [], total, advance: '', discount: '', ...extra });

const tests = [
  ['Bill maths: GST switched off charges none', { total: 1800, gst: 0 }, t => {
    const k = t.calc(t.invoice('INV-2025-0037'));
    return { total: k.total, gst: k.gst };
  }],
  ['Bill maths: a cancellation charge plus its GST stays on the bill', { total: 525, credit: 475 }, t => {
    const k = t.calc(t.invoice('INV-2025-0035'));
    return { total: k.total, credit: k.credit };
  }],
  ['Bill maths: a partial refund leaves the rest due', { credit: 275, status: 'refund_due' }, t => {
    const inv = t.invoice('INV-2025-0035');
    inv.payments.push({ amt: 200, method: 'Cash', wk: 0, at: 'now', by: 'test', kind: 'refund' });
    const k = t.calc(inv);
    return { credit: k.credit, status: k.status };
  }],
  ['Bug 1: clearing the GSTIN does not change an already-paid bill', { total: 4410, status: 'paid' }, t => {
    t.biz.gstin = '';
    const k = t.calc(t.invoice('INV-2025-0036'));
    return { total: k.total, status: k.status };
  }],
  ['Bug 1: a new bill keeps the GST setting it was created with', { gstOn: true, charged: true }, t => {
    t.go('ticket', { id: 'ALT-2025-0011' });
    t.A.createAltInvoice();
    const inv = t.invoice(t.order('ALT-2025-0011').inv);
    t.biz.gstin = '';
    return { gstOn: inv.gstOn, charged: t.calc(inv).gst > 0 };
  }],
  ['Bug 2: a bill-level discount drops when its only order is cancelled', { total: 1050, credit: 1950 }, t => {
    const o = t.order('ORD-2025-0086-1'), inv = t.invoice('INV-2025-0039');
    o.status = 'cancelled'; o.pending = null;
    inv.extras.push({ l: 'Cancellation charge', a: 1000 });
    const k = t.calc(inv);
    return { total: k.total, credit: k.credit };
  }],
  ['Bug 3: a bill that kept a cancellation charge is not shown as void', 'paid', t => {
    const inv = t.invoice('INV-2025-0035');
    inv.payments.push({ amt: 475, method: 'Cash', wk: 0, at: 'now', by: 'test', kind: 'refund' });
    return t.calc(inv).status;
  }],
  ['Bug 4: a product added after a sibling moved bills gets a new number', 'ORD-2025-0089-3', t => {
    t.order('ORD-2025-0089-2').inv = 'INV-2025-0029';
    const o = t.order('ORD-2025-0089-1');
    t.S.d.grp = { client: o.client, inv: o.inv, group: o.group, items: [{}], cur: 0, notify: true };
    return t.nextNumbers()[0];
  }],
  ['Bug 5: tailors never see a client surname in alerts or the stage sheet', { leaks: 0, sheetHasSurname: false }, t => {
    t.go('ticket', { id: 'ORD-2025-0087-1' });
    t.S.sheet = { name: 'stageConfirm', to: 1, send: false };
    t.A.confirmStage();
    const leaks = t.alertLog.filter(a => a.to.includes('ramesh') && /Sharma/.test(a.title + ' ' + a.body)).length;
    t.S.user = 'ramesh';
    t.go('ticket', { id: 'ORD-2025-0087-1' });
    t.S.sheet = { name: 'stageConfirm', to: 1, send: true };
    return { leaks, sheetHasSurname: /Sharma/.test(t.SH.stageConfirm()) };
  }],
  ['Bug 6: an advance above the total after discount is refused', 'newOrder', (t, d) => {
    t.S.d.grp = { client: t.order('ORD-2025-0086-1').client, inv: null, group: null, items: [{ ...d, parts: [t.part(null)] }], cur: 0, notify: true };
    t.go('newOrder');
    t.F_.newOrder();
    return t.S.nav.screen;
  }, draft('1000', { advance: '1000', discount: '500' })],
  ['Bug 7: Review shows what the new order adds under the bill\'s own GST setting', { showsGst: false, totalRow: '₹2,000' }, (t, d) => {
    const o = t.order('ORD-2025-0082-1');
    t.S.d.grp = { client: o.client, inv: o.inv, group: o.group, items: [{ ...d, parts: [t.part(null)] }], cur: 0, notify: true };
    const html = t.SC.orderReview();
    return { showsGst: /GST \d+%/.test(html), totalRow: (html.match(/<span>Total<\/span><b class="mono">([^<]+)/) || [])[1] };
  }, draft('2000')],
  ['Bug 8: moving to For fitting warns about unfinished parts', true, t => {
    t.go('ticket', { id: 'ORD-2025-0089-1' });
    t.S.sheet = { name: 'stageConfirm', to: 2, send: true };
    return /not marked done yet/.test(t.SH.stageConfirm());
  }],
];

(async () => {
  const browser = await chromium.launch();
  let failed = 0;
  for (const [name, expected, run, arg] of tests) {
    const page = await browser.newPage();
    const errors = [];
    page.on('pageerror', e => errors.push(e.message));
    await page.goto(PAGE);
    await page.waitForFunction(() => window.__t);
    try {
      const got = await page.evaluate(([src, a]) => (0, eval)(`(${src})`)(window.__t, a), [run.toString(), arg]);
      assert.deepStrictEqual(got, expected);
      assert.deepStrictEqual(errors, []);
      console.log('pass ', name);
    } catch (e) {
      failed++;
      console.log('FAIL ', name, '\n      ', e.message.split('\n').slice(0, 6).join('\n       '));
    }
    await page.close();
  }
  await browser.close();
  console.log(failed ? `${failed} failed` : 'all passed');
  process.exit(failed ? 1 : 0);
})();
