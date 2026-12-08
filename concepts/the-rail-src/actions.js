/* ── Rendering ── */
function dockHtml() {
  const plus = isAdmin() || can('orders.create');
  let tabs;
  if (isAdmin()) tabs = [['orders', 'Orders', 'orders'], ['clients', 'Clients', 'clients'], ['bills', 'Bills', 'bills'], ['studio', 'Studio', 'studio']];
  else {
    tabs = [['orders', isWorkshop() ? 'My orders' : 'Orders', 'orders'], ...(can('clients.view') ? [['clients', 'Clients', 'clients']] : []), ...(canMoney() ? [['bills', 'Bills', 'bills']] : []), ['workshop', isWorkshop() ? 'Bench' : 'Workshop', 'workshop']];
    // Keep the bar balanced: the + sits dead centre, so tabs either side must be equal in number.
    if (!plus || tabs.length % 2) tabs.push(['convos', 'Messages', 'chat']);
  }
  if (plus) tabs.splice(tabs.length / 2, 0, ['plus']);
  const root = rootScreen(), un = unreadCount();
  return tabs.map(([id, label, ic]) => id === 'plus'
    ? `<button type="button" class="plus" data-a="sheet" data-s="create" aria-label="Add an order, alteration or client"${off(can('orders.create'))}>${icon('plus', 26, 2.2)}</button>`
    : `<button type="button" data-a="tab" data-v="${id}" ${root === id ? 'aria-current="page"' : ''}${id === 'convos' && un ? ` aria-label="${label}, ${un} unread"` : ''}><span class="dock-ic">${icon(ic, 22)}${id === 'convos' && un ? `<span class="dot">${un}</span>` : ''}</span><span>${L(label)}</span></button>`).join('');
}

function render(o = {}) {
  const a = document.activeElement;
  const key = o.scrollTop ? null : a && a !== document.body ? (a.id ? '#' + CSS.escape(a.id) : a.dataset?.k ? `[data-k="${CSS.escape(a.dataset.k)}"]` : null) : null;
  const caret = a && 'selectionStart' in a && typeof a.selectionStart === 'number' ? a.selectionStart : null;
  if (S.device === 'web') {
    $('#phone-wrap').hidden = true; $('#web-wrap').hidden = false;
    const ms = $('#w-main')?.scrollTop || 0, ds = $('#drawer-screen')?.scrollTop || 0;
    renderWeb(); fitWeb();
    if ($('#w-main')) $('#w-main').scrollTop = o.page ? 0 : ms;
    if ($('#drawer-screen')) { $('#drawer-screen').scrollTop = o.scrollTop ? 0 : ds; if (o.scrollTop) $('#drawer-screen').classList.add('enter'); }
  } else {
    $('#phone-wrap').hidden = false; $('#web-wrap').hidden = true;
    const scr = $('#screen'), st = scr.scrollTop;
    scr.innerHTML = SC[S.nav.screen]();
    const ob = ONBOARD.has(S.nav.screen);
    $('#phone').classList.toggle('is-onboard', ob);
    $('#dock').hidden = ob;
    if (!ob) $('#dock').innerHTML = dockHtml();
    scr.classList.remove('enter');
    if (o.scrollTop) { scr.scrollTop = 0; void scr.offsetWidth; scr.classList.add('enter'); } else scr.scrollTop = st;
    if (o.bottom) scr.scrollTop = scr.scrollHeight;
  }
  renderSheet(false);
  syncControls();
  const target = key && document.querySelector(key);
  if (target) { target.focus({ preventScroll: true }); if (caret !== null && target.setSelectionRange) try { target.setSelectionRange(caret, caret); } catch (e) { } }
  else if (o.scrollTop || o.page) { const host = S.device === 'web' ? ($('#drawer-screen') && o.scrollTop ? $('#drawer-screen') : $('#w-main')) : $('#screen'); host && ($('[data-focus]', host) || host).focus({ preventScroll: true }); }
}

function renderSheet(focus = true) {
  const host = S.device === 'web' ? $('#web-overlay') : $('#overlay');
  if (!host) return;
  if (!S.sheet) { host.innerHTML = ''; return; }
  const full = S.sheet.type === 'call' || S.sheet.type === 'trialModal';
  const prev = $('.sheet', host)?.scrollTop || 0;
  host.innerHTML = `<div class="scrim" data-a="closeSheet"></div><div class="sheet${full ? ' full' : ''}" role="dialog" aria-modal="true" aria-labelledby="sheet-title">${full ? '' : '<div class="grab" aria-hidden="true"></div>'}${SH[S.sheet.type]()}</div>`;
  $('.sheet', host).scrollTop = focus ? 0 : prev;
  if (S.sheet.type === 'measure' && $('#tape')) setupTape();
  if (focus) ($('.sheet .close', host) || $('.sheet button', host))?.focus({ preventScroll: true });
}
function openSheet(type, extra = {}) { sync(); S.sheet = { type, ...extra }; renderSheet(); }
function closeSheet() { if (S.sheet?.type === 'call') S.call = null; S.sheet = null; renderSheet(); }

/* ── Tape scrubber ── */
const QPX = 12, TMIN = 4, TMAX = 80;
function setupTape() {
  const tape = $('#tape');
  requestAnimationFrame(() => { tape.scrollLeft = (S.sheet.value - TMIN) * 4 * QPX; });
  let raf;
  tape.addEventListener('scroll', () => {
    cancelAnimationFrame(raf);
    raf = requestAnimationFrame(() => {
      const v = Math.min(TMAX, Math.max(TMIN, TMIN + Math.round(tape.scrollLeft / QPX) / 4));
      if (S.sheet && v !== S.sheet.value) { S.sheet.value = v; updateReading(); }
    });
  });
  tape.addEventListener('keydown', (e) => {
    const d = { ArrowRight: .25, ArrowUp: .25, ArrowLeft: -.25, ArrowDown: -.25, PageUp: 1, PageDown: -1 }[e.key];
    if (d) { e.preventDefault(); nudge(d); }
  });
}
function updateReading() {
  const v = S.sheet.value;
  $('#reading').textContent = v.toFixed(2) + '″';
  $('#tape').setAttribute('aria-valuenow', v); $('#tape').setAttribute('aria-valuetext', v + ' inches');
}
function nudge(d) {
  S.sheet.value = Math.min(TMAX, Math.max(TMIN, S.sheet.value + d));
  $('#tape').scrollTo({ left: (S.sheet.value - TMIN) * 4 * QPX, behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
  updateReading();
}

/* ── Draft setup when a screen opens ── */
function prepare(to, ds = {}) {
  const id = ds.id;
  switch (to) {
    case 'signup': S.d.su ??= { boutique: '', owner: '', mobile: '', email: '', city: '', username: '', password: '', gstin: '' }; break;
    case 'login': S.d.li ??= { phone: '' }; break;
    case 'setup': S.d.bz = { address: biz.address, upi: biz.upi, gst: String(biz.gstRate), names: biz.tailorNames }; break;
    case 'onTemplates': S.d.ot ??= { sel: ['blouse', 'lehenga', 'dupatta', 'kurti', 'salwar'], custom: [], blank: '' }; S.ui.pq.onTpl = ''; break;
    case 'editOrder': S.d.eo = null; break;
    case 'addClient': S.d.cl = { name: '', phone: '', email: '', birthday: '', anniversary: '', tags: [], notes: '', ret: ds.return || null }; break;
    case 'editClient': { const c = client(+id); S.d.cl = { id: c.id, name: c.name, phone: c.phone, email: c.email, birthday: c.birthday, anniversary: c.anniversary, tags: c.tags.slice(), notes: c.notes }; break; }
    case 'staffEdit': { const s = id ? person(id) : null; S.d.se = s ? { id: s.id, name: s.name, phone: s.phone, role: s.role, pin: '' } : { id: null, name: '', phone: '', role: 'tailor', pin: '', invite: true }; S.ui.pq['se-role'] = ''; break; }
    case 'roleEdit': { const r = id ? roles.find(x => x.id === id) : null; S.d.re = r ? { id: r.id, name: r.name, color: r.color, perms: r.perms.slice(), stage: r.stage, cancel: r.cancel } : { id: null, name: '', color: '#8c2f63', perms: ['measurements.view'], stage: 'request', cancel: 'none' }; break; }
    case 'tplEdit': { const t = tpl(id); S.d.te = { isNew: false, id: t.id, name: t.name, fields: t.fields.slice() }; S.ui.pq.tplField = ''; break; }
    case 'setBusiness': S.d.bs = { name: biz.name, city: biz.city, phone: biz.phone, email: biz.email, gstin: biz.gstin, upi: biz.upi, address: biz.address, gst: String(biz.gstRate), names: biz.tailorNames }; break;
    case 'myProfile': S.d.mp = { name: me().name, phone: me().phone }; break;
    case 'thread': { const r = chatRef(id); r.chat.unread[S.user] = 0; S.rec = null; S.ui.playing = null; break; }
    case 'setTags': S.d.tg = tags.slice(); S.d.tgNew = ''; break;
    case 'setWhatsApp': S.ui.arPick = null; break;
    case 'newChat': S.d.nc = { members: [], name: '' }; S.ui.pq.nc = ''; break;
  }
}
const paramsFrom = (ds) => {
  const p = {};
  if (ds.id !== undefined) p.id = /^\d+$/.test(ds.id) ? Number(ds.id) : ds.id;
  if (ds.i !== undefined) p.i = Number(ds.i);
  return p;
};
function enterApp(id) {
  S.user = id;
  S.nav = { screen: 'orders', stack: [], p: {} };
  S.drawer = { screen: null, stack: [], p: {} };
  S.sheet = null;
  render({ scrollTop: true });
  if (isAdmin() && biz.plan === 'free_trial' && S.trialDay === 14 && !S.trialModalShown && S.device === 'phone') { S.trialModalShown = true; openSheet('trialModal'); }
}
function guard() { if (!canEdit()) { toast('Read-only until you choose a plan.', 'warn'); return false; } return true; }
const blankAlt = () => ({ client: null, garment: '', madeHere: true, instructions: '', changes: [{ field: '', cur: '', tgt: '' }], refs: [], tailors: ['mohan'], due: '2025-05-10', charge: '' });
const rerender = (el) => el?.closest('.sheet') ? renderSheet(false) : render();
const toNum = (v) => v === '' || v === undefined ? undefined : isNaN(v) ? v : Number(v);
const leadersFor = (o) => alertTargets(o);
/* Body fields typed on new orders that differ from the client's saved body measurements */
function bodyDiffs(g) {
  const c = g.client ? client(g.client) : null, out = [];
  if (!c) return out;
  g.items.forEach(d => d.parts.forEach(p => Object.entries(p.v).forEach(([f, v]) => {
    const fd = field(f); if (!fd || fd.kind !== 'body' || v === '' || v === undefined) return;
    const n = toNum(v); if (c.body[f] !== n && !out.some(x => x.f === f)) out.push({ f, label: fd.label, from: c.body[f], to: n, unit: fd.unit });
  })));
  return out;
}
const afterCreate = (id) => {
  if (S.device === 'web') { S.drawer = { screen: 'ticket', stack: [], p: { id } }; render({ scrollTop: true }); }
  else { S.nav = { screen: 'orders', stack: [], p: {} }; render({ scrollTop: true }); }
};
const threadId = () => N().p.id;
const chatMembers = (r) => r.o ? [...new Set([...alertTargets(r.o), ...staff.filter(s => s.active && seesOrder(r.o, s) && canFor(s, 'orders.view')).map(s => s.id)])] : r.c.members;
const pushMsgTo = (id, m) => {
  const r = chatRef(id), c = r.chat;
  c.msgs.push({ from: S.user, t: '9:41', ...m });
  chatMembers(r).filter(x => x !== S.user).forEach(x => { c.unread[x] = (c.unread[x] || 0) + 1; });
};
const pushMsg = (m) => { pushMsgTo(threadId(), m); render({ bottom: true }); };

function applyCancel(o, d) {
  const by = d.byName || me().name;
  o.status = 'cancelled'; o.pending = null;
  o.cancel = { reason: d.reason, charge: d.charge || 0, by, at: '24 Apr, 9:41 AM' };
  let inv = invoiceFor(o);
  if (!inv && d.charge) {
    inv = { id: `INV-2025-${String(seq.inv++).padStart(4, '0')}`, lines: [], extras: [], discounts: [], gst: biz.gstRate, gstOn: !!biz.gstin, payments: [], by, at: NOW_STAMP };
    invoices.push(inv); o.inv = inv.id;
    inv.lines.push(line(o.id, o.title, 0));
  }
  if (inv && d.charge) inv.extras.push({ l: `Cancellation charge · ${o.id} · ${d.reason}`, a: d.charge });
  const refund = inv ? calc(inv).credit : 0;
  pushAlert(leadersFor(o), { title: `Cancelled: ${o.id}`, body: `${o.title} · ${d.reason}`, open: o.id });
  return refund;
}

/* ── Click actions ── */
const A = {
  go(ds) {
    if (ds.to === 'addClient' && CLIENT_LIMIT[biz.plan] && activeClients().length >= CLIENT_LIMIT[biz.plan]) { openSheet('planLimit'); return; }
    prepare(ds.to, ds);
    if (S.device === 'web' && ds.reset) S.drawer = { screen: null, stack: [], p: {} };
    go(ds.to, paramsFrom(ds), { reset: !!ds.reset });
  },
  tab(ds) { go(ds.v, {}, { reset: true }); },
  open(ds) { go('ticket', { id: ds.id }); },
  openClient(ds) { S.ui.clientTab = 'overview'; go('client', { id: Number(ds.id) }); },
  back() { back(); },
  backTo(ds) { const n = N(); while (n.stack.length && n.screen !== ds.to) { const p = n.stack.pop(); n.screen = p.screen; n.p = p.p; } render({ scrollTop: true }); },
  closeSheet() { closeSheet(); },
  closeDrawer() { S.drawer = { screen: null, stack: [], p: {} }; render(); },
  sheet(ds) {
    if (ds.s === 'recordPay') { const k = calc(invoice(N().p.id)); S.d.rp = { amt: String(k.bal), method: 'UPI' }; }
    if (ds.s === 'markPaid') S.d.mp2 = 'UPI';
    if (ds.s === 'markRefunded') S.d.rfAmt = undefined;
    if (ds.s === 'markRefunded') { S.d.rfMethod = 'UPI'; S.d.rfNotify = true; }
    if (ds.s === 'create' && !guard()) return;
    if (ds.s === 'partPicker') S.ui.pq.part = '';
    if (ds.s === 'attach' || ds.s === 'orderPicker') { S.d.chatText = $('#thread-input')?.value || S.d.chatText || ''; S.ui.pq.chatOrder = ''; }
    if (ds.s === 'ship') { S.d.shAddr = ''; S.d.shPkg = 'small'; }
    if (ds.s === 'addTemplate') { S.d.atBlank = ''; S.ui.pq.addTpl = ''; }
    openSheet(ds.s);
  },
  pick(ds, el) {
    sync();
    const v = ds.v;
    if (ds.model.startsWith('biz.')) { biz[ds.model.slice(4)] = v; render(); toast('Saved'); return; }
    if (ds.multi) { const arr = getPath(ds.model) || []; setPath(ds.model, arr.includes(v) ? arr.filter(x => x !== v) : [...arr, v]); }
    else setPath(ds.model, v);
    rerender(el);
  },
  spPick(ds, el) {
    sync();
    const v = ds.num ? Number(ds.v) : ds.v;
    if (ds.multi) setPath(ds.model, [...(getPath(ds.model) || []), v]); else setPath(ds.model, v);
    S.ui.pq[ds.sp] = '';
    if (ds.model === 'd.grp.client') S.d.grp.items.forEach(d => d.parts.forEach(p => prefillPart(p, client(v))));
    rerender(el);
    $('#sp-' + ds.sp)?.focus();
  },
  spRemove(ds, el) {
    sync();
    const v = ds.num ? Number(ds.v) : ds.v;
    if (ds.multi) setPath(ds.model, (getPath(ds.model) || []).filter(x => String(x) !== String(v))); else setPath(ds.model, null);
    rerender(el);
  },
  peek(ds, el) { const f = $('#' + ds.for); const show = f.type === 'password'; f.type = show ? 'text' : 'password'; el.setAttribute('aria-label', show ? 'Hide password' : 'Show password'); },
  ordersView(ds) { S.ui.ordersView = ds.v; render(); },
  ordersFilter(ds) { S.ui.ordersFilter = ds.v; render(); },
  billFilter(ds) { S.ui.billFilter = ds.v; render(); },
  clientTab(ds) { S.ui.clientTab = ds.v; render(); },
  regFilter(ds) { S.ui.regFilter = ds.v; render(); },
  regSort(ds) { S.ui.regSort = ds.v; render(); },
  regJump(ds) { azJump(ds.v); },
  annual(ds) { S.ui.annual = !!ds.v; render(); },
  webPage(ds) { S.webPage = ds.v; S.drawer = { screen: null, stack: [], p: {} }; render({ page: true }); },

  /* Onboarding */
  google() { sync(); Object.assign(S.d.su, { email: 'priya.mehta@gmail.com', owner: S.d.su.owner || 'Priya Mehta', google: true }); render(); toast('Email filled from Google'); },
  resend() { S.otp.sentAt = Date.now(); $$('.otp-box').forEach(i => { i.value = ''; }); setErr('otp', ''); toast(`New code sent to +91 ${phoneFmt(S.otp.mobile)}`); },
  bzNames(ds, el) { sync(); S.d.bz.names = !S.d.bz.names; el.setAttribute('aria-checked', S.d.bz.names); },
  setupNext() { sync(); Object.assign(biz, { address: S.d.bz.address, upi: S.d.bz.upi || biz.upi, gstRate: Number(S.d.bz.gst), tailorNames: S.d.bz.names }); prepare('onTemplates'); go('onTemplates', {}, { reset: true }); },
  tplSel(ds) { sync(); const s = S.d.ot.sel; S.d.ot.sel = s.includes(ds.id) ? s.filter(x => x !== ds.id) : [...s, ds.id]; render(); },
  otBlank() {
    sync(); const name = (S.d.ot.blank || '').trim();
    if (!setErr('ot-blank', name ? ([...TEMPLATE_LIBRARY, ...S.d.ot.custom].some(t => t.name.toLowerCase() === name.toLowerCase()) ? `“${name}” already exists. Pick it from the list.` : '') : 'Give the blank sheet a name.')) return $('#ot-blank').focus();
    S.d.ot.custom.push({ id: 'c' + Date.now(), name, fields: [] }); S.d.ot.blank = ''; render(); toast(`${name} added. Pick its fields later in Studio.`);
  },
  otRemoveCustom(ds) { S.d.ot.custom.splice(Number(ds.i), 1); render(); },
  tplNext() {
    sync(); const d = S.d.ot;
    if (!d.sel.length && !d.custom.length) { setErr('tpl', 'Pick at least one sheet, or add a blank canvas.'); return; }
    templates.splice(0, templates.length, ...d.sel.map(fromLib), ...d.custom);
    go('onDone', {}, { reset: true });
  },
  enterApp(ds) { enterApp(ds.id); toast('Welcome to AlterNote'); },

  /* Sign in */
  clearLock() { S.login = { tries: 0, lockedUntil: 0 }; render(); },
  logout() { S.device = 'phone'; S.sheet = null; S.d.li = { phone: '' }; S.nav = { screen: 'login', stack: [], p: {} }; render({ scrollTop: true }); toast('Signed out'); },
  lockApp() { S.device = 'phone'; S.sheet = null; S.d.pin = ''; S.d.pinErr = ''; S.nav = { screen: 'pin', stack: [], p: { id: S.user } }; render({ scrollTop: true }); },
  loginTenant(ds) {
    if (ds.id !== 'home') { toast(`${OTHER_TENANTS.find(t => t.id === ds.id).name} isn’t part of this demo. Pick ${biz.name}.`); return; }
    go('loginPass');
  },
  forgotPass() { S.otp = { mobile: S.d.li.phone, sentAt: Date.now(), mode: 'reset' }; go('otp'); toast(`Code sent to +91 ${phoneFmt(S.d.li.phone)}`); },
  fingerprint() { const s = person(N().p.id); s.tries = 0; S.d.pin = ''; enterApp(s.id); toast(`Unlocked with fingerprint`); },
  pinKey(ds) {
    const s = person(N().p.id);
    S.d.pinShake = false;
    if (ds.v === 'del') S.d.pin = (S.d.pin || '').slice(0, -1);
    else if ((S.d.pin || '').length < 4) S.d.pin = (S.d.pin || '') + ds.v;
    if (S.d.pin.length === 4) {
      if (S.d.pin === s.pin) { s.tries = 0; S.d.pin = ''; enterApp(s.id); toast(`Signed in as ${s.name}`); return; }
      s.tries++; S.d.pin = ''; S.d.pinShake = true;
      if (s.tries >= 5) { s.tries = 0; S.d.li = { phone: s.phone }; pushAlert(['priya'], { tone: 'late', title: `${s.name} needed a password after 5 wrong PINs`, body: 'The app asked for the full password on their phone.', go: 'staffEdit', id: s.id }); go('loginPass', {}, { reset: true }); toast('Five wrong PINs. Sign in with your password.', 'warn'); return; }
      S.d.pinErr = `Wrong PIN. ${plural(5 - s.tries, 'try', 'tries')} left before this profile locks.`;
    }
    render();
  },

  /* Stages and approvals */
  stagePick(ds) {
    if (!guard()) return;
    const o = order(N().p.id), to = Number(ds.v), access = stageAccess(o);
    if (to < o.stage) { if (!canMoveBack(o)) return; S.d.sbReason = ''; openSheet('stageBack', { to }); return; }
    if (access === 'direct') openSheet('stageConfirm', { to, send: true });
    else if (access === 'request') { S.d.srNote = ''; openSheet('stageRequest', { to }); }
  },
  confirmStageBack() {
    sync(); const o = order(N().p.id), to = S.sheet.to, reason = (S.d.sbReason || '').trim(), reopen = o.stage === DELIVERED;
    if (!setErr('sb-reason', reason ? '' : 'Say why it’s going back. The team sees this.')) return $('#sb-reason').focus();
    const from = o.stage; o.stage = to;
    (o.fitNotes ??= []).push({ result: reopen ? 'Reopened' : `Moved back from ${STAGES[from].toLowerCase()}`, text: reason, by: me().name, at: '24 Apr, 9:41 AM' });
    pushAlert(alertTargets(o).filter(x => x !== S.user), { tone: reopen ? 'late' : 'soon', title: reopen ? `${o.id} was reopened` : `${o.id} moved back to ${STAGES[to].toLowerCase()}`, body: `${reason} · by ${me().name}`, open: o.id });
    closeSheet(); render(); toast(reopen ? `Reopened. Priya and the tailors were alerted.` : `Moved back to ${STAGES[to].toLowerCase()}. The team was alerted.`);
  },
  scSend(ds, el) { S.sheet.send = !S.sheet.send; renderSheet(false); },
  needsChanges() { if (!guard()) return; S.d.ffNote = ''; openSheet('fittingFeedback'); },
  rfNotify() { sync(); S.d.rfNotify = !S.d.rfNotify; renderSheet(false); },
  confirmRefund() {
    sync(); const inv = invoice(N().p.id), k = calc(inv), c = invClient(inv), amt = Number(S.d.rfAmt ?? k.credit);
    if (!setErr('rf-amt', amt > 0 && amt <= k.credit && /^\d+$/.test(String(S.d.rfAmt ?? k.credit)) ? '' : `Enter an amount up to ${inr(k.credit)}.`)) return $('#rf-amt').focus();
    inv.payments.push({ amt, method: S.d.rfMethod, wk: 0, at: '24 Apr, 9:41 AM', by: me().name, kind: 'refund' });
    S.d.rfAmt = undefined;
    closeSheet(); render(); toast(`${inr(amt)} marked refunded by ${S.d.rfMethod}${amt < k.credit ? `. ${inr(k.credit - amt)} still due` : ''}${S.d.rfNotify ? `. ${firstName(c.name)} was told on WhatsApp` : ''}.`);
  },
  invGst() {
    if (!guard()) return; const inv = invoice(N().p.id);
    if (gstOn(inv)) { inv.gstOn = false; render(); toast('GST off. This prints as a plain bill.'); return; }
    if (!biz.gstin) { S.d.gsGstin = ''; openSheet('gstin'); return; }
    inv.gstOn = true; render(); toast(`GST ${inv.gst}% on. This prints as a tax invoice.`);
  },
  saveGstin() {
    sync(); const g = (S.d.gsGstin || '').toUpperCase();
    if (!setErr('gs-gstin', g && GSTIN_OK(g) ? '' : 'A GSTIN is 15 characters, like 08ABCDE1234F1Z5.')) return $('#gs-gstin').focus();
    biz.gstin = g; invoice(N().p.id).gstOn = true; closeSheet(); render(); toast('GSTIN saved. This bill now prints as a tax invoice.');
  },
  mergeOrder(ds) {
    const target = invoice(N().p.id), o = order(ds.id), src = invoiceFor(o);
    if (src) {
      const only = src.lines.every(l => l.order === o.id);
      const take = (arr, test) => { const out = arr.filter(test); src[arr === src.lines ? 'lines' : arr === src.discounts ? 'discounts' : arr === src.extras ? 'extras' : 'payments'] = arr.filter(x => !test(x)); return out; };
      target.lines.push(...take(src.lines, l => l.order === o.id).map(l => ({ ...l, from: src.id })));
      target.discounts.push(...take(src.discounts, d => only || d.order === o.id).map(d => ({ ...d, order: d.order || o.id })));
      if (only) target.extras.push(...take(src.extras, () => true).map(x => ({ ...x, l: `${x.l} · ${o.id}` })));
      target.payments.push(...take(src.payments, p => only || p.order === o.id).map(p => ({ ...p, order: p.order || o.id })));
      if (only) Object.assign(src, { clientId: o.client, mergedInto: target.id, mergedAt: '24 Apr 2025', mergedBy: me().name });
    } else target.lines.push(line(o.id, o.title, o.amount || 0));
    o.inv = target.id;
    if (!isAdmin()) pushAlert(admins().map(x => x.id), { title: `${me().name} added ${o.id} to ${target.id}`, body: 'An earlier order was moved onto this bill with its payments.', go: 'invoice', id: target.id });
    closeSheet(); render(); toast(`${o.id} added to ${target.id}${src ? ` with its payments. ${src.id} is closed` : ''}.`);
  },
  openTpl(ds) { S.sheet = null; renderSheet(); prepare('tplEdit', { id: ds.v }); go('tplEdit', { id: ds.v }); },
  msgTab(ds) { S.ui.msgTab = ds.v; render(); },
  openOrderThread(ds) { prepare('thread', { id: 'order:' + ds.id }); go('thread', { id: 'order:' + ds.id }); },
  confirmStage() {
    const o = order(N().p.id), { to, send, apr: aprId } = S.sheet, c = client(o.client);
    o.stage = to;
    if (aprId) {
      const apr = approvals.find(a => a.id === aprId);
      apr.status = 'approved'; apr.by = S.user; o.pending = null;
      pushAlert([apr.from], { title: `Approved: ${o.id} moved to ${STAGES[to].toLowerCase()}`, body: `By ${me().name}`, open: o.id });
    }
    const apr2 = aprId ? approvals.find(a => a.id === aprId) : null;
    if (to === FIT_OK) (o.fitNotes ??= []).push({ result: 'Fitting approved', text: '', by: me().name, at: '24 Apr, 9:41 AM' });
    if (apr2?.fit) (o.fitNotes ??= []).push({ result: 'Needs changes', text: apr2.note, by: `${person(apr2.from).name}, approved by ${me().name}`, at: '24 Apr, 9:41 AM' });
    pushAlert(alertTargets(o).filter(x => x !== S.user), { title: `${o.id} moved to ${STAGES[to].toLowerCase()}`, body: `${o.title} · by ${me().name}`, open: o.id });
    const msg = CLIENT_STAGE_MSG[to] && send && !S.sheet.silent;
    closeSheet(); render();
    toast(`Moved to ${STAGES[to].toLowerCase()}${msg ? `. ${firstName(c.name)} was sent an update on WhatsApp` : ''}.`);
  },
  sendStageRequest() {
    sync();
    const o = order(N().p.id), to = S.sheet.to, id = 'apr-' + seq.apr++;
    approvals.push({ id, order: o.id, kind: 'stage', from: S.user, to, note: (S.d.srNote || '').trim(), at: '9:41 AM', status: 'pending' });
    o.pending = id;
    closeSheet(); render();
    toast(`Request sent to ${approversFor(o).map(s => firstName(s.name)).join(' or ')}`);
  },
  approve(ds) {
    if (!guard()) return;
    const apr = approvals.find(a => a.id === ds.id), o = order(apr.order);
    if (apr.kind === 'cancel') {
      const refund = applyCancel(o, { reason: apr.reason, charge: apr.charge, refundMethod: apr.refundMethod, byName: me().name });
      apr.status = 'approved'; apr.by = S.user;
      pushAlert([apr.from], { title: `Approved: ${o.id} cancelled`, body: `By ${me().name}`, open: o.id });
      render(); toast(`${o.id} cancelled${refund ? `. Refund due: ${inr(refund)}` : ''}.`);
      return;
    }
    if (N().screen !== 'ticket' || N().p.id !== o.id) go('ticket', { id: o.id });
    openSheet('stageConfirm', { to: apr.to, send: !apr.fit, silent: !!apr.fit, apr: apr.id });
  },
  decline(ds) {
    const apr = approvals.find(a => a.id === ds.id), o = order(apr.order);
    apr.status = 'declined'; apr.by = S.user; o.pending = null;
    pushAlert([apr.from], { title: `Declined: ${o.id}`, body: `${me().name} kept it at ${STAGES[o.stage].toLowerCase()}`, open: o.id });
    render(); toast(`Request declined. ${firstName(person(apr.from).name)} has been told.`);
  },
  partTick(ds) {
    if (!guard()) return;
    const o = order(N().p.id), p = o.parts[Number(ds.i)];
    p.done = !p.done; render(); toast(`${p.name} ${p.done ? 'marked done' : 'marked not done'}`);
  },

  /* New order */
  startOrder() { if (!guard()) return; S.d.grp = { client: null, inv: null, group: null, items: [blankDraft()], cur: 0, notify: true }; S.ui.pq = {}; S.sheet = null; go('newOrder'); },
  addToBill() {
    if (!guard()) return;
    const o = order(N().p.id);
    S.d.grp = { client: o.client, inv: o.inv, group: o.group, items: [blankDraft(iso(o.due))], cur: 0, notify: true }; S.ui.pq = {};
    go('newOrder');
  },
  newClientFromOrder() { sync(); prepare('addClient', { return: 'newOrder' }); go('addClient'); },
  addPart(ds) {
    const g = S.d.grp, d = curDraft();
    if (ds.lib && !templates.some(t => t.id === ds.v)) templates.push(fromLib(ds.v));
    const p = ds.v === 'custom' ? part(null, {}, false, 'Custom garment') : part(ds.v);
    if (ds.v !== 'custom') p.name = tpl(ds.v).name;
    prefillPart(p, g.client ? client(g.client) : null);
    d.parts.push(p);
    closeSheet(); render(); toast(`${p.name} added${g.client ? ', measurements filled where known' : ''}`);
  },
  removePart(ds) { sync(); curDraft().parts.splice(Number(ds.i), 1); render(); },
  editDraft(ds) { S.d.grp.cur = Number(ds.i); back(); },
  addDraft() { const g = S.d.grp; g.items.push(blankDraft(g.items[0].due)); g.cur = g.items.length - 1; back(); toast('New product on the same bill'); },
  removeDraft(ds) { const g = S.d.grp; g.items.splice(Number(ds.i), 1); g.cur = 0; render(); },
  grpNotify(ds, el) { S.d.grp.notify = !S.d.grp.notify; render(); },
  placeOrders() {
    if (!guard()) return;
    const g = S.d.grp;
    if (!g.synced) { const diffs = bodyDiffs(g); if (diffs.length) { openSheet('measSync', { diffs }); return; } }
    const nums = nextNumbers();
    const base = g.group ?? seq.ord++;
    let inv = g.inv ? invoice(g.inv) : null;
    if (!inv) { inv = { id: `INV-2025-${String(seq.inv++).padStart(4, '0')}`, lines: [], extras: [], discounts: [], gst: biz.gstRate, gstOn: !!biz.gstin, payments: [], by: me().name, at: NOW_STAMP }; invoices.push(inv); }
    const ids = g.items.map((d, i) => {
      const id = nums[i], suffix = Number(id.split('-').pop());
      const title = d.title.trim() || autoTitle(d);
      const parts = d.parts.map(p => ({ ...p, v: Object.fromEntries(Object.entries(p.v).filter(([, v]) => v !== '').map(([k, v]) => [k, toNum(v)])) }));
      orders.push({ id, group: base, suffix, type: 'order', status: 'active', client: g.client, title, parts, tailors: [...new Set([...d.tailors, ...parts.flatMap(p => p.by || [])])], manager: d.manager, stage: 0, tags: d.tags.slice(), due: fromIso(d.due), fit: d.fit ? fromIso(d.fit) : null, refs: d.refs.length, inv: inv.id, amount: Number(d.total), by: firstName(me().name), at: '24 Apr', brief: d.brief.trim(), pending: null, cancel: null });
      inv.lines.push(line(id, title, Number(d.total)));
      if (Number(d.discount)) inv.discounts.push({ l: `Discount · ${id}`, a: Number(d.discount), order: id });
      if (Number(d.advance)) inv.payments.push({ amt: Number(d.advance), method: 'Cash', wk: 0, at: '24 Apr, 9:41 AM', by: me().name, kind: 'advance', order: id });
      pushAlert(leadersFor(order(id)), { title: `New order ${id}`, body: title, open: id });
      return id;
    });
    const notify = g.notify, who = firstName(client(g.client).name);
    S.d.grp = null;
    afterCreate(ids[0]);
    toast(`${ids.join(', ')} placed on ${inv.id}${notify ? `. ${who} got a WhatsApp confirmation` : ''}.`);
  },

  measSync(ds) {
    const g = S.d.grp, c = client(g.client);
    if (ds.v === 'update') { S.sheet.diffs.forEach(x => { c.body[x.f] = x.to; }); c.bodyBy = `${firstName(me().name)}, 24 Apr`; }
    g.synced = true; S.sheet = null; renderSheet();
    toast(ds.v === 'update' ? `${firstName(c.name)}’s saved measurements updated` : 'Kept on this order only');
    A.placeOrders();
  },

  /* Alterations */
  startAlt() { if (!guard()) return; S.d.na = blankAlt(); S.ui.pq = {}; S.sheet = null; go('newAlt'); },
  removeRef(ds) { sync(); getPath(ds.model).splice(Number(ds.i), 1); render(); },
  altQuick(ds) {
    sync(); const ch = S.d.na.changes;
    let i = ch.findIndex(c => !c.field && !c.cur);
    if (i < 0) { ch.push({ field: '', cur: '', tgt: '' }); i = ch.length - 1; }
    Object.assign(ch[i], { field: ds.label, cur: ds.v });
    render(); $('#na-t-' + i)?.focus();
  },
  altAdd() { sync(); S.d.na.changes.push({ field: '', cur: '', tgt: '' }); render(); $('#na-f-' + (S.d.na.changes.length - 1))?.focus(); },
  altRemove(ds) { sync(); S.d.na.changes.splice(Number(ds.i), 1); if (!S.d.na.changes.length) S.d.na.changes.push({ field: '', cur: '', tgt: '' }); render(); },
  naMade(ds, el) { sync(); S.d.na.madeHere = !S.d.na.madeHere; el.setAttribute('aria-checked', S.d.na.madeHere); },
  createAltInvoice() {
    if (!guard()) return;
    const o = order(N().p.id), invId = `INV-2025-${String(seq.inv++).padStart(4, '0')}`;
    invoices.push({ id: invId, lines: [line(o.id, `Alteration: ${o.title}`, o.amount || 0)], extras: [], discounts: [], gst: biz.gstRate, gstOn: !!biz.gstin, payments: [], by: me().name, at: NOW_STAMP });
    o.inv = invId; go('invoice', { id: invId }); toast(`Invoice ${invId} created`);
  },

  /* Cancel */
  startCancel() { if (!guard()) return; S.d.co = { reason: 'Prefer not to say', other: '', charge: '', refundMethod: 'UPI', notify: true }; openSheet('cancelOrder'); },
  coNotify(ds, el) { sync(); S.d.co.notify = !S.d.co.notify; renderSheet(false); },

  /* Ship */
  /* Clients and measurements */
  measure(ds) {
    if (!can('measurements.edit') || !guard()) return;
    const c = client(N().p.id);
    S.sheet = { type: 'measure', f: ds.f, value: typeof c.body[ds.f] === 'number' ? c.body[ds.f] : 30 };
    renderSheet();
  },
  nudge(ds) { nudge(Number(ds.v)); },
  saveMeasure() {
    const c = client(N().p.id), f = field(S.sheet.f), v = S.sheet.value;
    c.body[f.id] = v; c.bodyBy = `${firstName(me().name)}, 24 Apr`;
    closeSheet(); render(); toast(`${f.label} saved · ${v}″`);
  },
  clearMeasure() { const c = client(N().p.id), f = field(S.sheet.f); delete c.body[f.id]; closeSheet(); render(); toast(`${f.label} cleared`); },
  finishNewClient() {
    const p = N().p, c = client(p.id);
    if (p.isNew && S.d.cl?.ret === 'newOrder' && S.d.grp) {
      S.d.grp.client = c.id; S.d.grp.items.forEach(d => d.parts.forEach(pt => prefillPart(pt, c)));
      back(); toast(`${c.name} added and picked for this order`); return;
    }
    if (p.isNew) { replace('client', { id: c.id }); S.ui.clientTab = 'measurements'; render(); toast(`${c.name} added to the register`); return; }
    back();
  },
  startDeleteClient() { openSheet('deleteClient'); },
  deleteClient() { const c = client(N().p.id); c.deleted = true; S.sheet = null; go('clients', {}, { reset: true }); toast(`${c.name} deleted from the register`); },

  /* Billing */
  editInvoice() {
    if (!guard()) return;
    const inv = invoice(N().p.id);
    S.d.ei = { id: inv.id, lines: inv.lines.map(l => ({ ...l })), extras: inv.extras.map(x => ({ ...x })), discounts: inv.discounts.map(x => ({ ...x })), gst: inv.gst, payments: inv.payments };
    openSheet('editInvoice');
  },
  eiAdd(ds) { sync(); S.d.ei[ds.list].push({ l: '', a: '' }); renderSheet(false); $(`#ei-${ds.list === 'extras' ? 'x' : 'd'}l-${S.d.ei[ds.list].length - 1}`)?.focus(); },
  eiRemove(ds) { sync(); S.d.ei[ds.list].splice(Number(ds.i), 1); renderSheet(false); },
  confirmMarkPaid() {
    const inv = invoice(N().p.id), k = calc(inv);
    inv.payments.push({ amt: k.bal, method: S.d.mp2 || 'UPI', wk: 0, at: '24 Apr, 9:41 AM', by: me().name, kind: 'full' });
    closeSheet(); render(); toast(`${inr(k.bal)} marked paid by ${S.d.mp2}. Balance is zero.`);
  },
  sendQR() { const inv = invoice(N().p.id); back(); toast(`Balance and UPI QR sent to ${firstName(invClient(inv).name)} on WhatsApp`); },
  sendLink() { if (!guard()) return; replace('payLinkSent', { id: N().p.id }); toast('Payment link sent on WhatsApp'); },
  copyLink() {
    const inv = invoice(N().p.id), url = `rzp.io/l/an${inv.id.slice(-4)}k`;
    try { navigator.clipboard.writeText(url).then(() => toast('Link copied'), () => toast(`Copy didn’t work. The link is ${url}`, 'warn')); }
    catch (e) { toast(`Copy didn’t work. The link is ${url}`, 'warn'); }
  },
  simulatePay() {
    const inv = invoice(N().p.id), k = calc(inv);
    inv.payments.push({ amt: k.bal, method: 'Razorpay link', wk: 0, at: '24 Apr, 9:46 AM', by: `${me().name} (link)`, kind: 'payment' });
    pushAlert(staff.filter(s => isAdmin(s)).map(s => s.id), { title: `Payment received · ${inv.id}`, body: `${inr(k.bal)} via Razorpay`, go: 'invoice', id: inv.id });
    render(); toast(`${inr(k.bal)} received. Invoice marked paid.`);
  },
  sharePdf() { const inv = invoice(N().p.id); closeSheet(); toast(`${inv.id} sent to ${firstName(invClient(inv).name)} on WhatsApp`); },

  /* Chats */
  newChat() { prepare('newChat'); go('newChat'); },
  call(ds) {
    const c = convos.find(x => x.id === threadId());
    S.call = { convo: c.id, with: c.members.find(m => m !== S.user), mode: ds.v, start: Date.now() + 1500, muted: false, speaker: false };
    openSheet('call');
  },
  callMute() { S.call.muted = !S.call.muted; renderSheet(false); },
  callSpeaker() { S.call.speaker = !S.call.speaker; renderSheet(false); },
  callVideo() { S.call.mode = S.call.mode === 'video' ? 'voice' : 'video'; renderSheet(false); },
  endCall() {
    const secs = Math.max(0, Math.floor((Date.now() - S.call.start) / 1000));
    closeSheet(); toast(secs ? `Call ended · ${Math.floor(secs / 60)}:${String(secs % 60).padStart(2, '0')}` : 'Call cancelled');
  },
  recStart() { S.rec = { convo: threadId(), start: Date.now() }; render({ bottom: true }); $('[data-a="recSend"]')?.focus(); },
  recCancel() { S.rec = null; render(); toast('Recording discarded'); },
  recSend() { const dur = Math.max(1, Math.round((Date.now() - S.rec.start) / 1000)); S.rec = null; pushMsg({ kind: 'voice', dur: Math.min(dur, 59) }); },
  playVoice(ds) {
    const i = ds.i;
    S.ui.playing = S.ui.playing === i ? null : i; render();
    if (S.ui.playing === i) { clearTimeout(A._pt); A._pt = setTimeout(() => { if (S.ui.playing === i) { S.ui.playing = null; render(); } }, 3000); }
  },
  chatOrder(ds) { const o = order(ds.id); if (seesOrder(o)) go('ticket', { id: o.id }); else toast('You don’t have access to this order.', 'warn'); },
  sendOrderCard(ds) { const text = (S.d.chatText || '').trim(); S.d.chatText = ''; S.sheet = null; renderSheet(); pushMsg({ kind: 'order', order: ds.id, text }); },

  /* Settings */
  bsNames(ds, el) { sync(); S.d.bs.names = !S.d.bs.names; el.setAttribute('aria-checked', S.d.bs.names); },
  setLang(ds) { me().lang = ds.v; render(); toast(ds.v === 'hi' ? 'भाषा: हिंदी. Main screens हिंदी में दिखेंगी।' : 'Language: English'); },
  clientLang(ds) { client(N().p.id).waLang = ds.v; render(); toast(`WhatsApp messages to ${firstName(client(N().p.id).name)} go in ${ds.v === 'hi' ? 'Hindi' : 'English'}`); },
  remDays(ds) { if (!guard()) return; biz.rem[ds.k2].days = Number(ds.v); render(); toast('Saved'); },
  remOn(ds, el) { if (!guard()) return; const r = biz.rem[ds.v]; r.on = !r.on; el.setAttribute('aria-checked', r.on); toast('Saved'); },
  notify(ds, el) { if (!guard()) return; biz.notify[ds.v] = !biz.notify[ds.v]; el.setAttribute('aria-checked', biz.notify[ds.v]); toast('Saved'); },
  perm(ds, el) { sync(); const p = S.d.re.perms; S.d.re.perms = p.includes(ds.v) ? p.filter(x => x !== ds.v) : [...p, ds.v]; el.setAttribute('aria-checked', S.d.re.perms.includes(ds.v)); },
  seInvite(ds, el) { sync(); S.d.se.invite = S.d.se.invite === false; el.setAttribute('aria-checked', S.d.se.invite); },
  unlock(ds) { if (!guard()) return; const s = person(ds.id); s.locked = false; s.tries = 0; render(); toast(`${firstName(s.name)} can sign in again`); },
  deactivate() { const s = person(S.d.se.id); s.active = false; S.sheet = null; back(); toast(`${s.name} deactivated`); },
  reactivate() { const s = person(S.d.se.id); s.active = true; render(); toast(`${s.name} reactivated`); },
  addMember() { if (rolesNeedReview()) { openSheet('rolesFirst'); return; } prepare('staffEdit', {}); go('staffEdit'); },
  addMemberAnyway() { biz.rolesReviewed = true; prepare('staffEdit', {}); go('staffEdit'); },
  rolesDone() { biz.rolesReviewed = true; back(); toast('Roles saved. You can add team members now.'); },
  deleteRole() {
    const r = roles.find(x => x.id === S.d.re.id), using = staff.filter(s => s.role === r.id);
    if (using.length) { setErr('re', `${using.map(s => s.name).join(', ')} ${using.length > 1 ? 'have' : 'has'} this role. Move them to another role first.`); return; }
    roles.splice(roles.indexOf(r), 1); back(); toast(`${r.name} role removed`);
  },
  tfRemove(ds) { sync(); S.d.te.fields.splice(Number(ds.i), 1); render(); },
  tfAdd(ds) { sync(); S.d.te.fields.push(ds.v); S.ui.pq.tplField = ''; render(); $('#sp-tplField')?.focus(); },
  tfCreate() {
    sync(); const label = (S.ui.pq.tplField || '').trim();
    const f = F('x' + Date.now(), label[0].toUpperCase() + label.slice(1), 'upper', 'garment');
    FIELD_LIBRARY.push(f); S.d.te.fields.push(f.id); S.ui.pq.tplField = '';
    render(); toast(`${f.label} added to the field library. Set its body part in Field library.`);
  },
  removeTemplate() { const t = tpl(S.d.te.id); templates.splice(templates.indexOf(t), 1); back(); toast(`${t.name} sheet removed. Orders that used it keep their values.`); },
  atBlank() {
    sync(); const name = (S.d.atBlank || '').trim();
    if (!setErr('at-blank', name ? (templates.some(t => t.name.toLowerCase() === name.toLowerCase()) ? `You already have a sheet called “${name}”.` : '') : 'Give the sheet a name.')) return $('#at-blank').focus();
    const t = { id: 't' + Date.now(), name, fields: [] }; templates.push(t);
    S.sheet = null; prepare('tplEdit', { id: t.id }); go('tplEdit', { id: t.id }); toast(`${name} created. Add its fields.`);
  },
  atLib(ds) { templates.push(fromLib(ds.v)); closeSheet(); render(); toast(`${tpl(ds.v).name} added`); },
  editField(ds) {
    const f = ds.id ? field(ds.id) : null;
    S.d.fe = f ? { isNew: false, id: f.id, label: f.label, zone: f.zone, kind: f.kind, unit: f.unit } : { isNew: true, id: null, label: '', zone: 'upper', kind: 'body', unit: biz.unit };
    openSheet('fieldEdit');
  },
  deleteField() {
    const f = field(S.d.fe.id);
    FIELD_LIBRARY.splice(FIELD_LIBRARY.indexOf(f), 1);
    templates.forEach(t => { t.fields = t.fields.filter(x => x !== f.id); });
    closeSheet(); render(); toast(`${f.label} removed from the library and from sheets`);
  },
  tagRemove(ds) { sync(); S.d.tg.splice(Number(ds.i), 1); tags.splice(Number(ds.i), 1); render(); },
  tagAdd() {
    sync(); const t = (S.d.tgNew || '').trim();
    if (!setErr('tg', t ? (tags.some(x => x.toLowerCase() === t.toLowerCase()) ? `“${t}” is already a tag.` : '') : 'Type a tag name first.')) return $('#tg-new').focus();
    tags.push(t); S.d.tg.push(t); S.d.tgNew = ''; render(); toast(`${t} added`);
  },
  integration(ds) {
    const k = ds.v;
    if (k === 'razorpay' && !biz.integrations.razorpay) { S.d.rz = {}; go('paySetup'); return; }
    biz.integrations[k] = !biz.integrations[k]; render();
    toast(`${{ razorpay: 'Razorpay', shiprocket: 'Shiprocket', whatsapp: 'WhatsApp Business' }[k]} ${biz.integrations[k] ? 'connected (demo)' : 'disconnected'}`);
  },
  editWa(ds) {
    const k = ds.v;
    S.d.wa = k.startsWith('ar:') ? { greet: autoReply.greet, ops: autoReply.options.map(o => o.reply) } : { text: waTemplates[k].text };
    S.ui.lastTa = 'wa-text';
    openSheet('waEdit', { key: k });
  },
  waInsert(ds) {
    const ta = $('#' + (S.ui.lastTa || 'wa-text'));
    const p = ta.selectionStart ?? ta.value.length;
    ta.value = ta.value.slice(0, p) + ds.v + ta.value.slice(ta.selectionEnd ?? p);
    ta.focus(); ta.setSelectionRange(p + ds.v.length, p + ds.v.length);
  },
  arPick(ds) { S.ui.arPick = Number(ds.i); render(); },
  planDemo(ds) { biz.plan = ds.v; S.sheet = null; render(); toast(`Plan set to ${PLANS.find(p => p.id === ds.v)?.name || 'Free trial'} (demo)`); },
  choosePlan(ds) { openSheet('confirmPlan', { id: ds.id }); },
  startPlan(ds) { biz.plan = ds.id; S.sheet = null; render(); toast(`You’re on ${PLANS.find(p => p.id === ds.id).name}. Everything is editable.`); },

  /* Reviewer controls */
  asUser(ds) {
    S.user = ds.v; S.sheet = null; S.rec = null;
    S.nav = { screen: 'orders', stack: [], p: {} }; S.drawer = { screen: null, stack: [], p: {} };
    render({ scrollTop: true, page: true });
  },
  device(ds) { S.device = ds.v; S.sheet = null; if (ONBOARD.has(S.nav.screen) && ds.v === 'web') S.nav = { screen: 'orders', stack: [], p: {} }; render({ scrollTop: true, page: true }); },
  trial(ds) {
    S.trialDay = Number(ds.v); biz.plan = 'free_trial'; S.trialModalShown = false; S.sheet = null;
    render();
    if (S.trialDay === 14 && isAdmin() && S.device === 'phone' && !ONBOARD.has(S.nav.screen)) { S.trialModalShown = true; openSheet('trialModal'); }
  },
  restart(ds) { S.device = 'phone'; S.sheet = null; prepare(ds.v); S.nav = { screen: ds.v, stack: [], p: {} }; render({ scrollTop: true }); },
};

/* ── Form submits ── */
const PHONE_OK = (p) => /^[6-9]\d{9}$/.test(p || '');
const EMAIL_OK = (e) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(e || '');
const GSTIN_OK = (g) => !g || /^\d{2}[A-Z]{5}\d{4}[A-Z][1-9A-Z]Z[0-9A-Z]$/.test(g.toUpperCase());
const AMOUNT_OK = (v) => !v || /^\d+$/.test(String(v));
const firstBad = () => { const bad = $('[aria-invalid="true"]'); bad?.scrollIntoView({ block: 'center' }); bad?.focus(); };
const F_ = {
  signup() {
    sync(); const d = S.d.su;
    const req = (id, v, msg) => setErr(id, (v || '').trim() ? '' : msg);
    let ok = req('su-boutique', d.boutique, 'Enter your boutique’s name.');
    ok = req('su-owner', d.owner, 'Enter your name.') && ok;
    ok = setErr('su-mobile', PHONE_OK(d.mobile) ? '' : 'Enter a 10-digit Indian mobile number.') && ok;
    ok = setErr('su-email', EMAIL_OK(d.email) ? '' : 'Enter an email like name@gmail.com.') && ok;
    ok = req('su-city', d.city, 'Enter your city.') && ok;
    ok = setErr('su-username', usernameErr(d.username)) && ok;
    ok = setErr('su-password', d.password.length >= 8 ? '' : 'Use at least 8 characters.') && ok;
    ok = setErr('su-gstin', GSTIN_OK(d.gstin) ? '' : 'A GSTIN is 15 characters, like 08ABCDE1234F1Z5. Leave it empty to add later.') && ok;
    if (!ok) return firstBad();
    S.otp = { mobile: d.mobile, sentAt: Date.now(), mode: 'signup' };
    go('otp');
  },
  otp() {
    const code = $$('.otp-box').map(i => i.value).join('');
    if (code.length < 6) return setErr('otp', 'Enter all 6 digits.');
    if (Date.now() - S.otp.sentAt > 300000) return setErr('otp', 'This code has expired. Send a new one.');
    if (code !== '482913') { $$('.otp-box').forEach(i => { i.value = ''; }); $('#otp-0').focus(); return setErr('otp', 'That code doesn’t match. Check the SMS and try again.'); }
    if (S.otp.mode === 'first' || S.otp.mode === 'reset') { S.d.sp = { pin: '' }; go('setPass', {}, { reset: true }); return; }
    const d = S.d.su;
    Object.assign(biz, { name: d.boutique.trim(), username: d.username.trim().toLowerCase(), password: d.password, city: d.city.trim(), phone: d.mobile, email: d.email.trim(), gstin: d.gstin.toUpperCase(), rolesReviewed: false });
    Object.assign(person('priya'), { name: d.owner.trim(), phone: d.mobile, password: d.password });
    S.user = 'priya';
    prepare('setup'); go('setup', {}, { reset: true }); toast('Account created. You’re the Admin.');
  },
  loginNumber() {
    sync(); const ph = (S.d.li.phone || '').replace(/\D/g, '');
    if (!setErr('li-phone', PHONE_OK(ph) ? '' : 'Enter your 10-digit mobile number.')) return $('#li-phone').focus();
    S.d.li.phone = ph;
    const list = tenantsFor(ph);
    go(!list.length ? 'loginNone' : list.length > 1 ? 'loginPick' : 'loginPass');
  },
  loginPass() {
    const s = staff.find(x => x.phone === S.d.li.phone && x.active), pass = $('#li-pass').value;
    if (S.login.lockedUntil > Date.now()) return;
    if (!pass) return setErr('li', 'Enter your password.');
    if (s.password ? pass === s.password : pass === s.tempPass) {
      S.login.tries = 0; S.user = s.id;
      if (!s.password) { S.otp = { mobile: s.phone, sentAt: Date.now(), mode: 'first' }; go('otp', {}, { reset: true }); toast(`Code sent to +91 ${phoneFmt(s.phone)}`); return; }
      enterApp(s.id); toast(`Signed in as ${s.name}. This phone remembers you.`); return;
    }
    S.login.tries++;
    if (S.login.tries >= 5) { S.login.lockedUntil = Date.now() + 600000; render(); return; }
    setErr('li', `That password is wrong. ${plural(5 - S.login.tries, 'try', 'tries')} left before a 10-minute lock.`);
    $('#li-pass').value = ''; $('#li-pass').focus();
  },
  setPass() {
    sync(); const d = S.d.sp, pass = $('#sp-pass').value;
    let ok = setErr('sp-pass', pass.length >= 8 ? '' : 'Use at least 8 characters.');
    ok = setErr('sp-pin', /^\d{4}$/.test(d.pin || '') ? '' : 'Use exactly 4 digits.') && ok;
    if (!ok) return firstBad();
    const s = staff.find(x => x.phone === S.otp.mobile);
    s.password = pass; s.tempPass = null; s.pin = d.pin; S.d.sp = {};
    enterApp(s.id); toast(S.otp.mode === 'reset' ? 'Password changed' : `Welcome, ${firstName(s.name)}. Your password is set.`);
  },
  forgot() {
    sync();
    if (!setErr('fg-email', EMAIL_OK(S.d.fg) ? '' : 'Enter the email on the boutique account.')) return $('#fg-email').focus();
    closeSheet(); toast(`Reset link sent to ${S.d.fg}`);
  },
  editOrder() {
    sync(); const d = S.d.eo, o = order(d.id);
    let ok = setErr('eo-title', d.title.trim() ? '' : 'Give the order a name.');
    if (needsApproverPick()) ok = setErr('eo-appr', d.manager ? '' : 'Pick who approves this order’s requests.') && ok;
    ok = setErr('eo-due', d.due ? '' : 'Pick a delivery date.') && ok;
    ok = setErr('eo-brief', d.brief.trim() ? '' : 'Add a brief so the tailor knows what to make.') && ok;
    if (!ok) return firstBad();
    const moved = iso(o.due) !== d.due;
    o.parts.forEach((p, i) => { p.by = d.partBy?.[i]?.length ? d.partBy[i].slice() : null; });
    const tailorsAll = [...new Set([...d.tailors, ...o.parts.flatMap(p => p.by || [])])];
    Object.assign(o, { title: d.title.trim(), due: fromIso(d.due), fit: d.fit ? fromIso(d.fit) : null, tailors: tailorsAll, manager: d.manager, tags: d.tags, brief: d.brief.trim() });
    const clash = S.ui.clash; S.ui.clash = false;
    S.d.eo = null; back(); toast(clash ? 'Saved on top of Anika’s change. Her note is kept.' : moved ? 'Saved. The delivery alert moved to 48 hours before the new date.' : 'Order saved');
  },
  newOrder() {
    sync(); const g = S.d.grp, d = curDraft();
    let ok = setErr('no-client', g.client ? '' : 'Choose a client, or add a new one.');
    ok = setErr('no-parts', d.parts.length ? '' : 'Add at least one garment.') && ok;
    ok = setErr('no-due', d.due ? '' : 'Pick a delivery date.') && ok;
    if (needsApproverPick()) ok = setErr('no-appr', d.manager ? '' : 'Pick who approves this order’s requests.') && ok;
    ok = setErr('no-brief', d.brief.trim() ? '' : 'Add a brief so the tailor knows what to make.') && ok;
    ok = setErr('no-total', /^\d+$/.test(d.total) && +d.total > 0 ? '' : 'Enter the total in rupees, like 4500.') && ok;
    ok = setErr('no-adv', !d.advance || (/^\d+$/.test(d.advance) && +d.advance <= +d.total - (+d.discount || 0)) ? '' : 'The advance can’t be more than the total after discount.') && ok;
    ok = setErr('no-disc', !d.discount || (/^\d+$/.test(d.discount) && +d.discount < +d.total) ? '' : 'The discount has to be less than the total.') && ok;
    if (!ok) return firstBad();
    if (N().stack.at(-1)?.screen === 'orderReview') back(); else go('orderReview');
  },
  newAlt() {
    sync(); const d = S.d.na;
    let ok = setErr('na-client', d.client ? '' : 'Choose a client.');
    ok = setErr('na-garment', d.garment.trim() ? '' : 'Say which garment this is.') && ok;
    ok = setErr('na-instr', d.instructions.trim() ? '' : 'Add instructions for the tailor.') && ok;
    ok = setErr('na-due', d.due ? '' : 'Pick a delivery date.') && ok;
    ok = setErr('na-charge', AMOUNT_OK(d.charge) ? '' : 'Use numbers only, like 800.') && ok;
    if (!ok) return firstBad();
    if (!guard()) return;
    const id = `ALT-2025-${String(seq.alt++).padStart(4, '0')}`;
    orders.push({ id, type: 'alteration', status: 'active', client: d.client, title: d.garment.trim(), madeHere: d.madeHere, tailors: d.tailors.slice(), manager: null, stage: 0, tags: [], due: fromIso(d.due), refs: d.refs.length, inv: null, amount: Number(d.charge) || 0, by: firstName(me().name), at: '24 Apr', pending: null, cancel: null, parts: [],
      brief: d.instructions.trim(), changes: d.changes.filter(c => c.field.trim()).map(c => ({ field: c.field.trim(), cur: c.cur || '—', tgt: c.tgt || '—' })) });
    pushAlert(leadersFor(order(id)), { title: `New alteration ${id}`, body: d.garment.trim(), open: id });
    S.d.na = null; afterCreate(id);
    toast(`${id} added. Create its invoice when you’re ready.`);
  },
  thread() {
    const inp = $('#thread-input'), text = inp.value.trim(); if (!text) return;
    pushMsg({ kind: 'text', text }); $('#thread-input')?.focus();
  },
  newChat() {
    sync(); const d = S.d.nc;
    if (!d.members.length) return setErr('nc', 'Pick at least one person.');
    let c;
    if (d.members.length === 1) c = convos.find(x => !x.group && x.members.length === 2 && x.members.includes(S.user) && x.members.includes(d.members[0]));
    else if (!setErr('nc-name', (d.name || '').trim() ? '' : 'Give the group a name.')) return $('#nc-name').focus();
    if (!c) { c = { id: 'c' + Date.now(), name: d.members.length > 1 ? d.name.trim() : null, group: d.members.length > 1, members: [S.user, ...d.members], unread: {}, msgs: [] }; convos.push(c); }
    replace('thread', { id: c.id });
  },
  client() {
    sync(); const d = S.d.cl, editing = !!d.id;
    let ok = setErr('cl-name', d.name.trim() ? '' : 'Enter the client’s name.');
    ok = setErr('cl-phone', PHONE_OK(d.phone) ? '' : 'Enter a 10-digit Indian mobile number.') && ok;
    ok = setErr('cl-email', !d.email || EMAIL_OK(d.email) ? '' : 'Check the email address.') && ok;
    if (!ok) return firstBad();
    const dup = activeClients().find(c => c.phone === d.phone && c.id !== d.id);
    if (dup && d.dupOk !== d.phone) { d.dupOk = d.phone; setErr('cl-phone', `This number is already saved for ${dup.name}. Save again to keep both.`); return $('#cl-phone').focus(); }
    if (!guard()) return;
    const data = { name: d.name.trim(), phone: d.phone, email: d.email.trim(), birthday: d.birthday, anniversary: d.anniversary, tags: d.tags, notes: d.notes.trim() };
    if (editing) { Object.assign(client(d.id), data); back(); toast(`${data.name} saved`); return; }
    const c = { id: Date.now(), since: 'Apr 2025', lifetime: 0, body: {}, bodyBy: '', ...data };
    clients.push(c);
    replace('clientBody', { id: c.id, isNew: true });
  },
  business() {
    sync(); const d = S.d.bs;
    let ok = setErr('bs-name', d.name.trim() ? '' : 'Enter the boutique name.');
    ok = setErr('bs-city', d.city.trim() ? '' : 'Enter the city.') && ok;
    ok = setErr('bs-phone', PHONE_OK(d.phone) ? '' : 'Enter a 10-digit Indian mobile number.') && ok;
    ok = setErr('bs-email', EMAIL_OK(d.email) ? '' : 'Check the email address.') && ok;
    ok = setErr('bs-gstin', GSTIN_OK(d.gstin) ? '' : 'A GSTIN is 15 characters, like 08ABCDE1234F1Z5.') && ok;
    ok = setErr('bs-upi', /^[\w.-]+@[\w]+$/.test(d.upi || '') ? '' : 'A UPI ID looks like name@okhdfc.') && ok;
    ok = setErr('bs-address', d.address.trim() ? '' : 'Enter the shop address.') && ok;
    if (!ok) return firstBad();
    Object.assign(biz, { name: d.name.trim(), city: d.city.trim(), phone: d.phone, email: d.email.trim(), gstin: d.gstin.toUpperCase(), upi: d.upi.trim(), address: d.address.trim(), gstRate: Number(d.gst), tailorNames: d.names });
    back(); toast('Business profile saved');
  },
  staff() {
    sync(); const d = S.d.se, s = d.id ? person(d.id) : null;
    let ok = setErr('se-name', d.name.trim() ? '' : 'Enter their name.');
    ok = setErr('se-phone', PHONE_OK(d.phone) ? '' : 'Enter a 10-digit Indian mobile number.') && ok;
    ok = setErr('se-role', s?.owner || d.role ? '' : 'Pick a role.') && ok;
    ok = setErr('se-pin', (!s && (d.pin || '').length < 8) || (s && d.pin && d.pin.length < 8) ? 'Use at least 8 characters.' : '') && ok;
    if (d.phone && staff.some(x => x.phone === d.phone && x.id !== d.id)) ok = setErr('se-phone', 'Someone on this team already uses this number.') && ok;
    if (!ok) return firstBad();
    if (s) { Object.assign(s, { name: d.name.trim(), phone: d.phone }); if (!s.owner) s.role = d.role; if (d.pin) { s.tempPass = d.pin; s.password = null; } back(); toast(`${s.name} saved${d.pin ? '. They set a new password at next sign-in.' : ''}`); return; }
    const pal = [['#e8edf9', '#3b5ba9'], ['#e4f2ea', '#2f7d5b'], ['#f6ead2', '#8a5f17'], ['#f4e4ee', '#8c2f63']][staff.length % 4];
    staff.push({ id: 's' + Date.now(), name: d.name.trim(), role: d.role, phone: d.phone, pin: '1234', password: null, tempPass: d.pin, tries: 0, locked: false, active: true, bg: pal[0], fg: pal[1] });
    convos.find(c => c.id === 'workroom')?.members.push(staff.at(-1).id);
    back(); toast(`${d.name.trim()} added${d.invite !== false ? '. WhatsApp invite sent with the temporary password.' : '. Share the temporary password with them.'}`);
  },
  role() {
    sync(); const d = S.d.re, r = d.id ? roles.find(x => x.id === d.id) : null;
    const name = (d.name || '').trim();
    if (!setErr('re-name', name ? '' : 'Give the role a name.')) return $('#re-name').focus();
    const clash = roles.find(x => x.name.toLowerCase() === name.toLowerCase() && x.id !== d.id);
    if (!setErr('re-name', clash ? `A role called “${clash.name}” already exists.` : '')) return $('#re-name').focus();
    const data = { name, color: d.color, perms: d.perms.filter(p => !p.startsWith('finances.')), stage: d.stage, cancel: d.cancel };
    if (r) Object.assign(r, data); else roles.push({ id: 'r' + Date.now(), isDefault: false, ...data });
    biz.rolesReviewed = true;
    back(); toast('Role saved. Signed-in staff get the change within a minute.');
  },
  template() {
    sync(); const d = S.d.te, name = d.name.trim();
    if (!setErr('te-name', name ? (templates.some(t => t.name.toLowerCase() === name.toLowerCase() && t.id !== d.id) ? `A sheet called “${name}” already exists.` : '') : 'Give the sheet a name.')) return $('#te-name').focus();
    if (!d.fields.length) return setErr('te', 'Add at least one field from the library.');
    Object.assign(tpl(d.id), { name, fields: d.fields.slice() });
    back(); toast(`${name} sheet saved`);
  },
  fieldEdit() {
    sync(); const d = S.d.fe, label = (d.label || '').trim();
    if (!setErr('fe-label', label ? (FIELD_LIBRARY.some(f => f.label.toLowerCase() === label.toLowerCase() && f.id !== d.id) ? `“${label}” is already in the library.` : '') : 'Give the field a name.')) return $('#fe-label').focus();
    if (d.isNew) FIELD_LIBRARY.push(F('x' + Date.now(), label, d.zone, d.kind, { unit: d.unit }));
    else Object.assign(field(d.id), { label, zone: d.zone, kind: d.kind, unit: d.unit });
    closeSheet(); render(); toast(`${label} saved`);
  },
  tags() {
    sync(); const list = (S.d.tg || []).map(t => (t || '').trim());
    if (list.some(t => !t)) return setErr('tg', 'Tags can’t be empty. Remove the empty one instead.');
    if (new Set(list.map(t => t.toLowerCase())).size !== list.length) return setErr('tg', 'Two tags have the same name.');
    const renames = tags.map((t, i) => [t, list[i]]).filter(([a, b]) => a !== b);
    orders.forEach(o => { o.tags = o.tags.map(t => (renames.find(([a]) => a === t) || [, t])[1]); });
    tags.splice(0, tags.length, ...list);
    back(); toast('Tags saved');
  },
  waEdit() {
    sync(); const k = S.sheet.key;
    if (k.startsWith('ar:')) {
      if (!S.d.wa.greet.trim() || S.d.wa.ops.some(x => !x.trim())) return setErr('wa', 'Every message needs some text.');
      autoReply.greet = S.d.wa.greet.trim(); S.d.wa.ops.forEach((t, i) => { autoReply.options[i].reply = t.trim(); });
    } else {
      if (!S.d.wa.text.trim()) return setErr('wa', 'The message can’t be empty.');
      waTemplates[k].text = S.d.wa.text.trim();
    }
    closeSheet(); render(); toast('Message saved');
  },
  myProfile() {
    sync(); const d = S.d.mp, s = me();
    let ok = setErr('mp-name', d.name.trim() ? '' : 'Enter your name.');
    ok = setErr('mp-phone', PHONE_OK(d.phone) ? '' : 'Enter a 10-digit Indian mobile number.') && ok;
    if (d.nw) {
      ok = setErr('mp-cur', d.cur === s.pin ? '' : 'Your current PIN doesn’t match.') && ok;
      ok = setErr('mp-new', /^\d{4}$/.test(d.nw) ? '' : 'Use exactly 4 digits.') && ok;
    }
    if (!ok) return firstBad();
    Object.assign(s, { name: d.name.trim(), phone: d.phone }); if (d.nw) s.pin = d.nw;
    back(); toast(d.nw ? 'Profile saved. New PIN set.' : 'Profile saved');
  },
  recordPay() {
    sync(); const inv = invoice(N().p.id), k = calc(inv), amt = Number(S.d.rp.amt);
    if (!setErr('rp-amt', !/^\d+$/.test(S.d.rp.amt) || amt <= 0 ? 'Enter the amount received, like 5000.' : amt > k.bal ? `That’s more than the balance of ${inr(k.bal)}.` : '')) return $('#rp-amt').focus();
    inv.payments.push({ amt, method: S.d.rp.method, wk: 0, at: '24 Apr, 9:41 AM', by: me().name, kind: 'payment' });
    closeSheet(); render(); toast(`${inr(amt)} recorded. Balance ${inr(calc(inv).bal)}.`);
  },
  editInvoice() {
    sync(); const d = S.d.ei;
    if (d.lines.some(l => !/^\d+$/.test(String(l.a)))) return setErr('ei', 'Each order needs an amount in rupees.');
    const badX = d.extras.findIndex(x => !String(x.l).trim() || !/^\d+$/.test(String(x.a)));
    if (badX >= 0) { setErr('ei', `Extra charge ${badX + 1} needs a name and an amount.`); return $('#ei-xl-' + badX).focus(); }
    const badD = d.discounts.findIndex(x => !/^\d+$/.test(String(x.a)));
    if (badD >= 0) { setErr('ei', `Discount ${badD + 1} needs an amount.`); return $('#ei-da-' + badD).focus(); }
    Object.assign(invoice(d.id), { lines: d.lines.map(l => ({ ...l, a: Number(l.a) })), extras: d.extras.map(x => ({ l: String(x.l).trim(), a: Number(x.a) })), discounts: d.discounts.map(x => ({ ...x, l: String(x.l || '').trim(), a: Number(x.a) })), gst: Number(d.gst) });
    closeSheet(); render(); toast('Invoice saved');
  },
  razorpay() {
    sync(); const d = S.d.rz || {};
    let ok = setErr('rz-key', /^rzp_(live|test)_\w{6,}$/.test(d.key || '') ? '' : 'Key IDs start with rzp_live_ or rzp_test_.');
    ok = setErr('rz-secret', (d.secret || '').length >= 8 ? '' : 'Paste the full key secret.') && ok;
    if (!ok) return firstBad();
    biz.integrations.razorpay = true;
    if (N().p.id) replace('payLink', { id: N().p.id }); else back();
    toast('Razorpay connected');
  },
  cancelOrder() {
    sync(); const o = order(N().p.id), d = S.d.co;
    const reason = d.reason === 'Other' ? (d.other || '').trim() : d.reason;
    let ok = setErr('co-other', d.reason === 'Other' && !reason ? 'Say what happened, or pick “Prefer not to say”.' : '');
    ok = setErr('co-charge', AMOUNT_OK(d.charge) ? '' : 'Use numbers only, like 500.') && ok;
    if (!ok) return firstBad();
    const charge = Number(d.charge) || 0;
    if (cancelMode() === 'request') {
      const id = 'apr-' + seq.apr++;
      approvals.push({ id, order: o.id, kind: 'cancel', from: S.user, reason, charge, refundMethod: d.refundMethod, notify: d.notify, at: '9:41 AM', status: 'pending' });
      o.pending = id; closeSheet(); render();
      return toast(`Cancel request sent to ${approversFor(o).map(s => firstName(s.name)).join(' or ')}`);
    }
    const refund = applyCancel(o, { reason, charge });
    closeSheet(); render();
    toast(`${o.id} cancelled${refund ? `. Refund due: ${inr(refund)}, mark it on the invoice once paid` : ''}${d.notify ? `. ${firstName(client(o.client).name)} was told on WhatsApp` : ''}.`);
  },
  fittingFeedback() {
    sync(); const o = order(N().p.id), note = (S.d.ffNote || '').trim();
    if (stageAccess(o) === 'request') {
      const id = 'apr-' + seq.apr++;
      approvals.push({ id, order: o.id, kind: 'stage', from: S.user, to: 1, fit: true, note, at: '9:41 AM', status: 'pending' });
      o.pending = id; closeSheet(); render();
      return toast(`Sent to ${approversFor(o).map(s => firstName(s.name)).join(' or ')} to approve`);
    }
    o.stage = 1;
    (o.fitNotes ??= []).push({ result: 'Needs changes', text: note, by: me().name, at: '24 Apr, 9:41 AM' });
    pushAlert(alertTargets(o).filter(x => x !== S.user), { title: `Fitting needs changes: ${o.id}`, body: note || 'No note added. Ask at the counter.', open: o.id });
    closeSheet(); render(); toast(`Back to In progress. ${o.tailors.map(t => firstName(person(t).name)).join(' and ') || 'The team'} alerted.`);
  },
  orderChatInline() {
    const inp = $('#oc-input'), text = inp.value.trim(); if (!text) return;
    pushMsgTo('order:' + N().p.id, { kind: 'text', text }); render(); $('#oc-input')?.focus();
  },
  ship() {
    sync();
    if (!setErr('sh-addr', (S.d.shAddr || '').trim().length > 10 ? '' : 'Enter the full address with the PIN code.')) return $('#sh-addr').focus();
    const o = order(N().p.id);
    closeSheet(); toast(`Shipment created. Tracking SR${o.group}${o.suffix}84 sent to ${firstName(client(o.client).name)} on WhatsApp.`);
  },
};
function usernameErr(u) {
  u = (u || '').trim().toLowerCase().replace(/^@/, '');
  if (!u) return 'Choose a username.';
  if (!/^[a-z0-9_.]{4,20}$/.test(u)) return 'Use 4 to 20 lowercase letters, numbers, dots or underscores.';
  if (TAKEN_USERNAMES.includes(u)) return 'This username is already taken.';
  return '';
}

/* ── Register A–Z index ── */
function azJump(L, bubble) {
  const row = document.getElementById('reg-L-' + L), host = S.device === 'web' ? $('#w-main') : $('#screen');
  if (!row || !host) return;
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const top = row.getBoundingClientRect().top - host.getBoundingClientRect().top + host.scrollTop - 8;
  host.scrollTo({ top, behavior: reduce || bubble ? 'auto' : 'smooth' });
  const b = $('.az-bubble');
  if (b && bubble) { b.textContent = L; b.style.top = bubble + 'px'; b.classList.add('on'); }
}
let azDrag = null;
const azAt = (rail, y) => {
  const live = $$('button', rail).filter(b => !b.disabled);
  let best = null, d = Infinity;
  live.forEach(b => { const r = b.getBoundingClientRect(), m = Math.abs(r.top + r.height / 2 - y); if (m < d) { d = m; best = b; } });
  return best;
};
const azMove = (rail, e) => {
  const b = azAt(rail, e.clientY);
  if (!b || b.dataset.v === azDrag) return;
  azDrag = b.dataset.v;
  azJump(b.dataset.v, b.getBoundingClientRect().top - rail.getBoundingClientRect().top + b.offsetHeight / 2);
};
document.addEventListener('pointerdown', (e) => {
  const rail = e.target.closest?.('.az-rail');
  if (!rail || e.pointerType === 'mouse') return;
  e.preventDefault(); azDrag = ''; rail.setPointerCapture(e.pointerId); azMove(rail, e);
});
document.addEventListener('pointermove', (e) => { const rail = $('.az-rail'); if (azDrag !== null && rail) azMove(rail, e); });
['pointerup', 'pointercancel'].forEach(t => document.addEventListener(t, () => { if (azDrag === null) return; azDrag = null; $('.az-bubble')?.classList.remove('on'); }));

/* ── Event wiring ── */
document.addEventListener('click', (e) => {
  const el = e.target.closest('[data-a]');
  if (!el || el.disabled || el.getAttribute('aria-disabled') === 'true') return;
  const fn = A[el.dataset.a];
  if (fn) { e.preventDefault(); fn(el.dataset, el); }
});
document.addEventListener('submit', (e) => {
  e.preventDefault();
  const f = F_[e.target.dataset.form];
  if (f) f();
});
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape' && S.sheet) { e.preventDefault(); if (S.sheet.type === 'call') A.endCall(); else closeSheet(); return; }
  const g = e.target.closest?.('g[data-a]');
  if (g && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); A[g.dataset.a]?.(g.dataset, g); }
  if (e.target.classList?.contains('otp-box') && e.key === 'Backspace' && !e.target.value) { const i = +e.target.id.split('-')[1]; if (i > 0) $('#otp-' + (i - 1)).focus(); }
});
document.addEventListener('focusin', (e) => { if (e.target.matches?.('.sheet textarea')) S.ui.lastTa = e.target.id; });
document.addEventListener('input', (e) => {
  const t = e.target;
  if (t.dataset.live) { sync(); setPath('ui.' + t.dataset.live, t.value); render(); return; }
  if (t.classList.contains('otp-box')) {
    const digits = t.value.replace(/\D/g, '');
    const i = +t.id.split('-')[1];
    if (digits.length > 1) { digits.slice(0, 6 - i).split('').forEach((d, k) => { $('#otp-' + (i + k)).value = d; }); $('#otp-' + Math.min(5, i + digits.length - 1)).focus(); }
    else { t.value = digits.slice(0, 1); if (digits && i < 5) $('#otp-' + (i + 1)).focus(); }
    if ($$('.otp-box').every(b => b.value)) F_.otp();
    return;
  }
  if (t.id === 'su-gstin' || t.id === 'bs-gstin') { const p = t.selectionStart; t.value = t.value.toUpperCase(); t.setSelectionRange(p, p); }
  if (t.closest('[data-form="editInvoice"]')) { sync(); $('#ei-total').textContent = inr(calc(S.d.ei).total); }
});
document.addEventListener('focusout', (e) => {
  if (e.target.id === 'su-username') setErr('su-username', e.target.value ? usernameErr(e.target.value) : '');
});
document.addEventListener('change', (e) => {
  const t = e.target, kind = t.dataset.aChange;
  if (t.id === 'jump') { jump(t.value); t.value = ''; return; }
  if (t.id === 'co-reason' || t.id === 'co-charge') { sync(); renderSheet(false); return; }
  if (!kind || !t.files?.length) return;
  const files = [...t.files];
  if (kind === 'chatDoc') { S.sheet = null; renderSheet(); pushMsg({ kind: 'doc', name: files[0].name }); return; }
  const readAll = files.map(f => new Promise(res => { const r = new FileReader(); r.onload = () => res(r.result); r.readAsDataURL(f); }));
  Promise.all(readAll).then(urls => {
    sync();
    if (kind === 'logo') { biz.logo = urls[0]; render(); toast('Logo added'); return; }
    if (kind === 'chatPhoto') { S.sheet = null; renderSheet(); pushMsg({ kind: 'photo', src: files[0].type.startsWith('image') ? urls[0] : null }); return; }
    const list = getPath(t.dataset.model), max = Number(t.dataset.max), room = max - list.length;
    list.push(...urls.slice(0, room));
    render();
    if (urls.length > room) toast(`Only ${max} photos fit. ${plural(urls.length - room, 'photo')} left out.`, 'warn');
  });
});
window.addEventListener('resize', fitWeb);

/* Timers: OTP expiry, resend cooldown, login lock, call clock, voice recording */
setInterval(() => {
  if (S.otp && $('#otp-timer')) {
    const el = Math.floor((Date.now() - S.otp.sentAt) / 1000), left = Math.max(0, 300 - el);
    $('#otp-timer').textContent = left ? `Code expires in ${Math.floor(left / 60)}:${String(left % 60).padStart(2, '0')}` : 'Code expired. Send a new one.';
    const rs = $('#otp-resend'), wait = Math.max(0, 60 - el);
    rs.disabled = wait > 0; rs.textContent = wait ? `Send a new code in ${wait}s` : 'Send a new code';
  }
  if ($('#lock-timer')) {
    const left = Math.max(0, Math.ceil((S.login.lockedUntil - Date.now()) / 1000));
    if (!left) { S.login = { tries: 0, lockedUntil: 0 }; render(); } else $('#lock-timer').textContent = `${Math.floor(left / 60)}:${String(left % 60).padStart(2, '0')}`;
  }
  if (S.call && $('#call-timer')) {
    const s = Math.floor((Date.now() - S.call.start) / 1000);
    $('#call-timer').textContent = s < 0 ? 'Calling…' : `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}${S.call.muted ? ' · muted' : ''}`;
  }
  if (S.rec && $('#rec-timer')) { const s = Math.floor((Date.now() - S.rec.start) / 1000); $('#rec-timer').textContent = `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; }
}, 1000);

/* ── Reviewer controls (outside the phone) ── */
function syncControls() {
  $$('[data-a="asUser"]').forEach(b => b.setAttribute('aria-pressed', b.dataset.v === S.user && !ONBOARD.has(S.nav.screen) ? 'true' : 'false'));
  $$('[data-a="device"]').forEach(b => b.setAttribute('aria-pressed', b.dataset.v === S.device));
  $$('[data-a="trial"]').forEach(b => b.setAttribute('aria-pressed', biz.plan === 'free_trial' && Number(b.dataset.v) === S.trialDay));
  $$('[data-a="planDemo"]').forEach(b => b.setAttribute('aria-pressed', biz.plan === b.dataset.v));
}
const JUMPS = [
  ['Sign up and sign in', [['Welcome', 'splash'], ['Create account', 'signup'], ['Verify code', 'otp'], ['Boutique setup', 'setup'], ['Pick measurement sheets', 'onTemplates'], ['Setup done', 'onDone'], ['Sign in with number', 'login'], ['Choose boutique (same number in 2)', 'loginPick', { phone: '9876543212' }], ['Number not added', 'loginNone', { phone: '9999900000' }], ['Password', 'loginPass', { phone: '9876543210' }], ['First sign-in (temporary password)', 'loginPass', { phone: '9876543214' }], ['Set own password', 'setPass', { phone: '9876543214' }], ['Daily open: PIN or fingerprint', 'pin', { id: 'anika' }]]],
  ['Orders', [['Orders', 'orders'], ['Bridal set (3 parts)', 'ticket', { id: 'ORD-2025-0089-1' }], ['Order at fitting', 'ticket', { id: 'ORD-2025-0083-1' }], ['Sibling order on the same bill', 'ticket', { id: 'ORD-2025-0089-2' }], ['Order waiting for approval', 'ticket', { id: 'ORD-2025-0086-1' }], ['Cancelled order', 'ticket', { id: 'ORD-2025-0084-1' }], ['Edit order', 'editOrder', { id: 'ORD-2025-0089-1' }], ['Simulate a clash (two people edit)', 'editOrder', { id: 'ORD-2025-0089-1', clash: 1 }], ['New order', 'newOrder'], ['New alteration', 'newAlt'], ['Alteration', 'ticket', { id: 'ALT-2025-0011' }], ['Alerts', 'notifications']]],
  ['Clients', [['Register', 'clients'], ['Client card', 'client', { id: 1 }], ['Body measurements', 'clientBody', { id: 1 }], ['Add client', 'addClient'], ['Edit client', 'editClient', { id: 1 }]]],
  ['Billing', [['Bills', 'bills'], ['Invoice with 2 orders', 'invoice', { id: 'INV-2025-0041' }], ['Invoice with refund due', 'invoice', { id: 'INV-2025-0035' }], ['Merged bill', 'invoice', { id: 'INV-2025-0029' }], ['Plain bill (no GST)', 'invoice', { id: 'INV-2025-0037' }], ['Balance with UPI QR', 'payQR', { id: 'INV-2025-0041' }], ['Razorpay setup', 'paySetup', { id: 'INV-2025-0041' }], ['Payment link', 'payLink', { id: 'INV-2025-0041' }], ['Link sent', 'payLinkSent', { id: 'INV-2025-0041' }]]],
  ['Messages', [['Chats', 'convos', { tab: 'chats' }], ['Order messages', 'convos', { tab: 'orders' }], ['Order chat', 'thread', { id: 'order:ORD-2025-0089-1' }], ['Workroom', 'thread', { id: 'workroom' }], ['Chat with Anika', 'thread', { id: 'dm-anika' }], ['New chat', 'newChat']]],
  ['Studio', [['Studio', 'studio'], ['Workshop', 'workshop'], ['Analytics', 'analytics'], ['Roles', 'setRoles'], ['Edit role', 'roleEdit', { id: 'tailor' }], ['Team', 'setStaff'], ['Team member', 'staffEdit', { id: 'ramesh' }], ['Measurement sheets', 'setTemplates'], ['Edit sheet', 'tplEdit', { id: 'blouse' }], ['Field library', 'fieldLib'], ['Order tags', 'setTags'], ['Business profile', 'setBusiness'], ['WhatsApp messages', 'setWhatsApp'], ['Integrations', 'setIntegrations'], ['Plan', 'plan'], ['Alert settings', 'setNotify']]],
];
function jump(v) {
  const [g, i] = v.split(':').map(Number), [, screen, p = {}] = JUMPS[g][1][i];
  S.device = 'phone'; S.sheet = null; S.rec = null;
  if (!ONBOARD.has(screen)) S.user = 'priya';
  if (screen === 'otp' && !S.otp) { prepare('signup'); S.d.su.mobile = '9876543210'; S.otp = { mobile: '9876543210', sentAt: Date.now() }; }
  if (screen === 'pin') { S.d.pin = ''; S.d.pinErr = ''; }
  if (p.phone) { S.d.li = { phone: p.phone }; if (screen === 'setPass') { S.otp = { mobile: p.phone, sentAt: Date.now(), mode: 'first' }; S.d.sp = { pin: '' }; } }
  if (screen === 'newOrder') { S.d.grp = { client: null, inv: null, group: null, items: [blankDraft()], cur: 0, notify: true }; S.ui.pq = {}; }
  if (screen === 'newAlt') { S.d.na = blankAlt(); S.ui.pq = {}; }
  prepare(screen, { id: p.id !== undefined ? String(p.id) : undefined });
  const parent = { ticket: 'orders', editOrder: 'orders', newOrder: 'orders', newAlt: 'orders', notifications: 'orders', client: 'clients', clientBody: 'clients', addClient: 'clients', editClient: 'clients', invoice: 'bills', payQR: 'bills', paySetup: 'bills', payLink: 'bills', payLinkSent: 'bills' }[screen] || 'studio';
  const stack = ONBOARD.has(screen) || ROOTS[screen] ? [] : [{ screen: parent, p: {} }];
  if (screen === 'clientBody') stack.push({ screen: 'client', p: { id: p.id } });
  if (['payQR', 'paySetup', 'payLink', 'payLinkSent'].includes(screen)) stack.push({ screen: 'invoice', p: { id: p.id } });
  if (screen === 'client') S.ui.clientTab = 'overview';
  if (p.tab) S.ui.msgTab = p.tab;
  S.ui.clash = !!p.clash;
  S.nav = { screen, stack, p };
  render({ scrollTop: true });
}
$('#jump').innerHTML = '<option value="">Jump to a screen…</option>' + JUMPS.map(([g, list], gi) => `<optgroup label="${g}">${list.map(([l], i) => `<option value="${gi}:${i}">${l}</option>`).join('')}</optgroup>`).join('');

render({ scrollTop: true });
if (location.hash === '#test') window.__t = { S, A, F_, SC, SH, go, render, order, client, invoice, calc, part, prefillPart, staff, biz, templates, field, alertLog, nextNumbers };
