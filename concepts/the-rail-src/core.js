/* ── Helpers ── */
const $ = (sel, el = document) => el.querySelector(sel);
const $$ = (sel, el = document) => [...el.querySelectorAll(sel)];
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const inr = (n) => '₹' + Math.round(n).toLocaleString('en-IN');
const inrShort = (n) => n >= 1e5 ? '₹' + (n / 1e5).toFixed(1).replace(/\.0$/, '') + 'L' : n >= 1e3 ? '₹' + (n / 1e3).toFixed(1).replace(/\.0$/, '') + 'K' : '₹' + Math.round(n);
const dateOf = (d) => new Date(d[0], d[1], d[2]);
const iso = (d) => `${d[0]}-${String(d[1] + 1).padStart(2, '0')}-${String(d[2]).padStart(2, '0')}`;
const fromIso = (s) => { const [y, m, d] = s.split('-').map(Number); return [y, m - 1, d]; };
const daysLeft = (o) => Math.round((dateOf(o.due) - TODAY) / 864e5);
const dayLabel = (d) => d.toLocaleDateString('en-IN', { weekday: 'short', day: 'numeric', month: 'short' });
const shortDate = (d) => d.toLocaleDateString('en-IN', { day: 'numeric', month: 'short' });
const longDate = (s) => s ? new Date(s + 'T00:00').toLocaleDateString('en-IN', { day: 'numeric', month: 'long' }) : '';
const inWords = (n) => n < 0 ? `${-n} day${n === -1 ? '' : 's'} overdue` : n === 0 ? 'due today' : n === 1 ? 'tomorrow' : `in ${n} days`;
const fmtVal = (v, unit = 'in') => v === undefined || v === null || v === '' ? '—' : typeof v === 'number' ? (unit === 'in' ? v + '″' : v + (unit ? ' ' + unit : '')) : esc(v);
const phoneFmt = (p) => p ? p.replace(/^(\d{5})(\d{5})$/, '$1 $2') : '';
const initials = (name) => name.split(/\s+/).filter(Boolean).slice(0, 2).map(w => w[0].toUpperCase()).join('');
const plural = (n, w, p = w + 's') => `${n} ${n === 1 ? w : p}`;
const NOW_STAMP = '24 Apr 2025, 9:41 AM';
const num = (v) => { const n = Number(v); return v === '' || v === null || v === undefined || isNaN(n) ? null : n; };

/* ── Session state ── */
const S = {
  device: 'phone', user: 'priya', trialDay: 3, trialModalShown: false,
  nav: { screen: 'orders', stack: [], p: {} },
  drawer: { screen: null, stack: [], p: {} },
  webPage: 'orders', sheet: null, d: {},
  ui: { ordersView: 'date', ordersFilter: 'all', query: '', clientQuery: '', clientTab: 'overview', billFilter: 'all', pq: {}, annual: false },
  login: { tries: 0, lockedUntil: 0 }, otp: null, call: null, rec: null,
};
const N = () => (S.device === 'web' ? S.drawer : S.nav);

/* ── People, roles, permissions ── */
const me = () => staff.find(s => s.id === S.user);
const person = (id) => staff.find(s => s.id === id);
/* Everyday Hindi with common English words kept in English (decision Q43b). Prototype covers the main screens only. */
const HI = {
  'My orders': 'मेरे Orders', 'Bench': 'मेरा काम', 'Workshop': 'Workshop', 'Register': 'Register', 'A to Z': 'A से Z', 'By upcoming work': 'आने वाले काम से',
  'All': 'सब', 'In work': 'काम चल रहा', 'Occasions soon': 'जल्द मौके', 'Balance due': 'पैसे बाकी', 'Needs measuring': 'नाप बाकी', 'Add client': 'Client जोड़ें',
  'clients': 'clients', 'with orders in work': 'के orders चल रहे', 'Received': 'मिला', 'In progress': 'काम चालू', 'For fitting': 'Fitting के लिए',
  'Fitting approved': 'Fitting ठीक', 'Completed': 'तैयार', 'Delivered': 'दे दिया', 'Start work': 'काम शुरू करें', 'Ready for fitting': 'Fitting के लिए तैयार',
  'Mark completed': 'तैयार हो गया', 'Orders': 'Orders', 'Alterations': 'Alterations', 'Waiting approval': 'Approval बाकी', 'Cancelled': 'Cancel हुए',
  'in work': 'काम में', 'due this week': 'इस हफ़्ते देने हैं', 'overdue': 'देर हो गई', 'to collect': 'लेने बाकी', 'By delivery date': 'Delivery date से', 'By stage': 'Stage से',
  'Thursday · 24 April': 'गुरुवार · 24 अप्रैल', 'Brief': 'काम का ब्योरा', 'Instructions': 'निर्देश', 'Team': 'Team', 'Bill': 'Bill', 'Order chat': 'Order chat',
  'Measurements': 'नाप', 'Parts': 'हिस्से', 'Fitting notes': 'Fitting notes', 'Open invoice': 'Invoice खोलें', 'Cancel this order': 'Order cancel करें',
  'Ask to cancel this order': 'Order cancel करने को कहें', 'Add another product to this bill': 'इसी bill में और product जोड़ें', 'Client card': 'Client card', 'Edit': 'बदलें',
  'Overview': 'जानकारी', 'Contact': 'संपर्क', 'Tags': 'Tags', 'Notes': 'Notes', 'Account': 'हिसाब', 'Billed to date': 'अब तक का bill', 'Mobile': 'Mobile', 'Client since': 'कब से client',
  'Bills': 'Bills', 'To collect': 'लेने बाकी', 'Collected this week': 'इस हफ़्ते मिले', 'Pending': 'बाकी', 'Part paid': 'कुछ मिला', 'Refund due': 'Refund देना है', 'Paid': 'मिल गया', 'Merged': 'जोड़ दिया',
  'Alerts': 'Alerts', 'Approve': 'मंज़ूर करें', 'Decline': 'मना करें', 'Open order': 'Order खोलें', 'You’re all caught up.': 'कोई नया alert नहीं।', 'Total': 'कुल',
  'Nothing here.': 'यहाँ कुछ नहीं।', 'Ask to move to': 'Approval माँगें:', 'Orders and alterations': 'Orders और alterations', 'Mark delivered': 'Client को दे दिया', 'Mark done': 'हो गया', 'Done': 'हो गया', 'Needs changes': 'बदलाव चाहिए', 'Stage': 'Stage',
};
const hindi = () => (S.user && person(S.user)?.lang) === 'hi';
const L = (en) => hindi() ? (HI[en] ?? en) : en;
const roleOf = (s = me()) => roles.find(r => r.id === s.role) || roles[0];
const isAdmin = (s = me()) => s.role === 'admin';
const canFor = (s, p) => isAdmin(s) || roleOf(s).perms.includes(p);
const can = (p) => canFor(me(), p);
const canMoney = () => can('billing.view');
const isWorkshop = () => !can('clients.view');
const stageMode = (s = me()) => isAdmin(s) ? 'direct' : roleOf(s).stage;
const cancelMode = (s = me()) => isAdmin(s) ? 'direct' : roleOf(s).cancel;
/* Approvers: anyone (not Admin) whose role can approve requests. 0 → Admin only. 1 → assigned to every order. 2+ → each order names one. */
const approvers = () => staff.filter(s => s.active && !isAdmin(s) && canFor(s, 'orders.approve'));
const managers = approvers;
const needsApproverPick = () => approvers().length > 1;
function assignedApprover(o) {
  const list = approvers();
  if (!list.length) return null;
  if (list.length === 1) return list[0];
  return list.find(s => s.id === o.manager) || null;
}
const admins = () => staff.filter(s => s.active && isAdmin(s));
const partTailors = (o, p) => p.by?.length ? p.by : o.tailors;
const canMoveBack = (o) => isAdmin() || (canFor(me(), 'orders.approve') && (canApproveFor(o) || !needsApproverPick()));
const alertTargets = (o) => [...new Set([...o.tailors, assignedApprover(o)?.id, ...admins().map(s => s.id)].filter(Boolean))];
function seesOrder(o, s = me()) {
  if (isAdmin(s)) return true;
  if (canFor(s, 'orders.approve') && needsApproverPick()) return o.manager === s.id || o.tailors.includes(s.id);
  if (canFor(s, 'orders.view')) return true;
  return o.tailors.includes(s.id);
}
const canApproveFor = (o, s = me()) => isAdmin(s) || (canFor(s, 'orders.approve') && assignedApprover(o)?.id === s.id);
const approversFor = (o) => assignedApprover(o) ? [assignedApprover(o)] : admins();
const workshopStaff = () => staff.filter(s => s.active && !isAdmin(s) && !canFor(s, 'clients.view'));
const firstName = (n) => n.split(' ')[0];
const canEdit = () => biz.plan !== 'free_trial' || S.trialDay < 15;
const off = (ok = true) => (!ok || !canEdit()) ? ' disabled' : '';
const clientLabel = (c) => !isWorkshop() ? c.name : biz.tailorNames ? firstName(c.name) : 'Client';
const client = (id) => clients.find(c => c.id === id);
const order = (id) => orders.find(o => o.id === id);
const tpl = (id) => templates.find(t => t.id === id) || TEMPLATE_LIBRARY.find(t => t.id === id);
const invoice = (id) => invoices.find(i => i.id === id);
const invoiceFor = (o) => o.inv ? invoice(o.inv) : null;
const visibleOrders = () => orders.filter(o => seesOrder(o));
const siblings = (o) => o.inv ? orders.filter(x => x.inv === o.inv && x.id !== o.id) : [];
const garmentText = (o) => o.type === 'alteration' ? o.title : o.parts.map(p => p.name).join(' + ');
const isCancelled = (o) => o.status === 'cancelled';
const pendingOf = (o) => o.pending ? approvals.find(a => a.id === o.pending) : null;
const activeClients = () => clients.filter(c => !c.deleted);

const PLAN_FEATURES = { solo: ['upi'], studio: ['upi', 'whatsapp', 'reminders', 'shiprocket'], growth: ['upi', 'whatsapp', 'reminders', 'shiprocket', 'analytics', 'teamchat', 'web'], pro: ['upi', 'whatsapp', 'reminders', 'shiprocket', 'analytics', 'teamchat', 'web', 'customRoles', 'hideNames', 'calls'] };
const CLIENT_LIMIT = { solo: 50, studio: 150 };
const planAllows = (f) => biz.plan === 'free_trial' || biz.plan === 'couture' || (PLAN_FEATURES[biz.plan] || []).includes(f);
const upgradeFor = (f) => ({ whatsapp: 'Studio', reminders: 'Studio', shiprocket: 'Studio', analytics: 'Growth', teamchat: 'Growth', web: 'Growth', customRoles: 'Pro', hideNames: 'Pro', calls: 'Pro' }[f]);
const lockNote = (f, what) => planAllows(f) ? '' : `<div class="banner soon" role="note">${icon('lock', 16, 2)}<span>${what} ${what.endsWith('s') ? 'are' : 'is'} on the ${upgradeFor(f)} plan and above. <button type="button" class="linkish" data-a="go" data-to="plan">See plans</button></span></div>`;
const gstOn = (inv) => !!inv.gstOn;
const upiLink = (inv) => `upi://pay?pa=${biz.upi}&pn=${encodeURIComponent(biz.name)}&am=${calc(inv).bal}&tn=${inv.id}`;
/* ── Invoice maths: subtotal − discount + extras + GST = total ── */
function calc(inv) {
  if (inv.mergedInto) return { sub: 0, disc: 0, extras: 0, base: 0, gst: 0, total: 0, paid: 0, paidIn: 0, refunded: 0, bal: 0, credit: 0, status: 'merged' };
  const live = (l) => !l.order || !isCancelled(order(l.order) || {});
  const sub = inv.lines.filter(live).reduce((s, l) => s + (Number(l.a) || 0), 0);
  const disc = inv.discounts.filter(d => d.order ? live(d) : inv.lines.some(live)).reduce((s, d) => s + (Number(d.a) || 0), 0);
  const extras = inv.extras.reduce((s, x) => s + (Number(x.a) || 0), 0);
  const base = Math.max(0, sub - disc + extras);
  const gst = gstOn(inv) ? Math.round(base * inv.gst / 100) : 0;
  const total = base + gst;
  const paidIn = inv.payments.filter(p => p.kind !== 'refund').reduce((s, p) => s + p.amt, 0);
  const refunded = inv.payments.filter(p => p.kind === 'refund').reduce((s, p) => s + p.amt, 0);
  const paid = paidIn - refunded;
  const bal = Math.max(0, total - paid);
  const credit = Math.max(0, paid - total);
  const allCancelled = inv.lines.length > 0 && inv.lines.every(l => !live(l));
  const status = credit > 0 ? 'refund_due' : allCancelled && bal === 0 && paid === 0 ? 'void' : total > 0 && bal === 0 ? 'paid' : paid > 0 ? 'partially_paid' : 'pending';
  return { sub, disc, extras, base, gst, total, paid, paidIn, refunded, bal, credit, status };
}
const PAY_LABEL = { paid: 'Paid', partially_paid: 'Part paid', pending: 'Pending', void: 'Cancelled', merged: 'Merged', refund_due: 'Refund due' };
const weekly = () => WEEK_BASE.map((b, w) => b + invoices.flatMap(i => i.payments).filter(p => p.wk === w).reduce((s, p) => s + (p.kind === 'refund' ? -p.amt : p.amt), 0));

/* ── WhatsApp text ── */
function fillMsg(text, o, inv) {
  const c = o ? client(o.client) : inv ? invClient(inv) : null;
  return text.replace(/\{(\w+)\}/g, (m, k) => ({
    name: c ? firstName(c.name) : '', order: o?.id || '', garment: o ? (o.title || garmentText(o)).toLowerCase() : '', boutique: biz.name,
    due: o ? shortDate(dateOf(o.due)) : '', amount: inv ? inr(calc(inv).bal) : '', invoice: inv?.id || '', address: biz.address,
  }[k] ?? m));
}

/* ── Alerts ── */
function notifications() {
  const out = [];
  approvals.filter(a => a.status === 'pending').forEach(a => {
    const o = order(a.order), from = person(a.from);
    if (canApproveFor(o)) out.push({ tone: 'soon', kind: 'approval', apr: a.id, title: `${firstName(from.name)} asks to ${a.kind === 'stage' ? 'move ' + o.id + ' to ' + STAGES[a.to].toLowerCase() : 'cancel ' + o.id}`, body: `${client(o.client).name} · ${o.title}${a.kind === 'cancel' ? ' · reason: ' + a.reason : ''} · ${a.at}. If no one acts in 6 hours, Priya is alerted.` });
    else if (a.from === S.user) out.push({ tone: 'info', title: `Waiting for approval: ${o.id}`, body: `You asked to ${a.kind === 'stage' ? 'move it to ' + STAGES[a.to].toLowerCase() : 'cancel it'}. Sent to ${approversFor(o).map(s => firstName(s.name)).join(', ')}.`, open: o.id });
  });
  if (isAdmin() && needsApproverPick()) { const un = orders.filter(o => !isCancelled(o) && o.stage < DELIVERED && !assignedApprover(o)); if (un.length) out.push({ tone: 'soon', title: `${plural(un.length, 'order')} need an approver`, body: `${un.map(o => o.id).join(', ')}. Until you assign one, their requests come to you.`, open: un[0].id }); }
  orders.filter(o => o.stage < DELIVERED && !isCancelled(o) && seesOrder(o)).forEach(o => {
    const n = daysLeft(o), c = client(o.client);
    if (n < 0) out.push({ tone: 'late', title: `${o.id} is ${plural(-n, 'day')} overdue`, body: `${clientLabel(c)} · ${o.title} · ${STAGES[o.stage]}. Flagged at 12:01 AM, reminder every 6 hours until done.`, open: o.id });
    if (o.fit) { const f = Math.round((dateOf(o.fit) - TODAY) / 864e5); if (f >= 0 && f <= 1) out.push({ tone: 'soon', title: `Fitting ${f === 0 ? 'today' : 'tomorrow'}: ${clientLabel(c)}`, body: `${o.id} · ${o.title}. Reminder sent to ${o.tailors.map(t => firstName(person(t).name)).join(', ')} and the owner.`, open: o.id }); }
    if (n >= 0 && n <= 2) out.push({ tone: 'soon', title: `${clientLabel(c)}’s ${o.title.toLowerCase()} is due ${inWords(n)}`, body: `48-hour alert sent to ${o.tailors.map(t => firstName(person(t).name)).join(', ')}, the manager and the owner.`, open: o.id });
  });
  if (isAdmin()) staff.filter(s => s.locked).forEach(s => out.push({ tone: 'late', title: `${s.name}’s profile is locked`, body: 'Five wrong PINs in a row. Unlock it from Studio, Team.', go: 'staffEdit', id: s.id }));
  if (isAdmin() && biz.plan === 'free_trial' && S.trialDay >= 11) out.push({ tone: 'soon', title: S.trialDay >= 15 ? 'Your trial has ended' : `${14 - S.trialDay} day${14 - S.trialDay === 1 ? '' : 's'} left in your trial`, body: 'Choose a plan to keep creating orders and invoices.', go: 'plan' });
  alertLog.filter(a => a.to.includes(S.user)).forEach(a => out.push(a));
  return out;
}
const pushAlert = (to, a) => alertLog.unshift({ to: [...new Set(to)], tone: 'info', t: 'Now', ...a });
const orderChat = (id) => (orderChats[id] ??= { unread: {}, msgs: [] });
const orderChatOpen = (o) => !isCancelled(o) && o.stage < COMPLETED;
const orderChatList = () => orders.filter(o => seesOrder(o) && orderChatOpen(o) && orderChats[o.id]?.msgs.length);
const orderUnread = () => orderChatList().reduce((s, o) => s + (orderChats[o.id].unread[S.user] || 0), 0);
const unreadCount = () => convos.filter(c => c.members.includes(S.user)).reduce((s, c) => s + (c.unread[S.user] || 0), 0) + orderUnread();

/* ── Icons ── */
const ICON = {
  orders: '<path d="M12 2.5v19" stroke-dasharray="2.6 2.6"/><path d="M12 7h6.5l2 2.5-2 2.5H12"/><circle cx="14.2" cy="9.5" r=".9"/>',
  clients: '<path d="M5 4h11a2 2 0 0 1 2 2v14H7a2 2 0 0 1-2-2z"/><path d="M5 18a2 2 0 0 1 2-2h11"/><path d="M9 8h5"/>',
  workshop: '<path d="M18.5 3.5 5 17"/><path d="M3.5 20.5 5 17l1.5 1.5z"/><path d="M16.5 3.5a2 2 0 0 1 4 4"/>',
  bills: '<path d="M5.5 3h13v18l-2.2-1.4L14 21l-2-1.4L10 21l-2.3-1.4L5.5 21z"/><path d="M9 8h6M9 12h6M9 16h3"/>',
  studio: '<rect x="3.5" y="3.5" width="7" height="7" rx="1.5"/><rect x="13.5" y="3.5" width="7" height="7" rx="1.5"/><rect x="3.5" y="13.5" width="7" height="7" rx="1.5"/><rect x="13.5" y="13.5" width="7" height="7" rx="1.5"/>',
  plus: '<path d="M12 5v14M5 12h14"/>', back: '<path d="M14.5 6l-6 6 6 6"/>', chev: '<path d="M9.5 6l6 6-6 6"/>', close: '<path d="M6 6l12 12M18 6 6 18"/>',
  send: '<path d="M4 12 20 4l-6 16-2.5-6.5z"/>', search: '<circle cx="11" cy="11" r="6.5"/><path d="M20 20l-4.2-4.2"/>', check: '<path d="M5 12.5l4.5 4.5L19 7.5"/>',
  arrow: '<path d="M5 12h14M13.5 6.5 19 12l-5.5 5.5"/>', bell: '<path d="M6 9a6 6 0 1 1 12 0c0 6.5 2.5 8 2.5 8h-17S6 15.5 6 9"/><path d="M10 20.5a2.2 2.2 0 0 0 4 0"/>',
  chat: '<path d="M4 5.5h16v10H9l-5 4z"/>', phone: '<path d="M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a1 1 0 0 1-1 1A16 16 0 0 1 4 5a1 1 0 0 1 1-1"/>',
  video: '<rect x="3" y="6" width="13" height="12" rx="2"/><path d="m16 10 5-3v10l-5-3"/>', mic: '<rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5.5 11a6.5 6.5 0 0 0 13 0M12 17.5V21"/>',
  speaker: '<path d="M4 9.5h3.5L12 5v14l-4.5-4.5H4z"/><path d="M15.5 8.5a5 5 0 0 1 0 7M18 6a8.5 8.5 0 0 1 0 12"/>', lock: '<rect x="5" y="10.5" width="14" height="10" rx="2"/><path d="M8 10.5V8a4 4 0 0 1 8 0v2.5"/>',
  edit: '<path d="M4 20h4L19 9l-4-4L4 16z"/><path d="m13.5 6.5 4 4"/>', trash: '<path d="M4.5 7h15M9.5 7V4.5h5V7M6.5 7l1 13h9l1-13"/>',
  camera: '<path d="M4 8h3l2-2.5h6L17 8h3v11H4z"/><circle cx="12" cy="13" r="3.5"/>', tape: '<path d="M3.5 15.5 15.5 3.5l5 5-12 12z"/><path d="M7.5 11.5l1.8 1.8M10.5 8.5l1.8 1.8M13.5 5.5l1.8 1.8"/>',
  chart: '<path d="M4 20V10M10 20V4M16 20v-7M21 20H3"/>', team: '<circle cx="9" cy="8" r="3.5"/><path d="M2.5 20c.8-3.3 3.4-5 6.5-5s5.7 1.7 6.5 5"/><path d="M16 4.6a3.5 3.5 0 0 1 0 6.8M18 15.2c1.9.7 3.1 2.3 3.5 4.8"/>',
  shield: '<path d="M12 3 4.5 6v5.5c0 4.7 3.2 8.2 7.5 9.5 4.3-1.3 7.5-4.8 7.5-9.5V6z"/>', store: '<path d="M4 9.5 5.5 4h13L20 9.5M4 9.5h16M4 9.5V20h16V9.5M9.5 20v-5.5h5V20"/>',
  undo: '<path d="M9 7 4.5 11.5 9 16"/><path d="M4.5 11.5H15a4.5 4.5 0 0 1 0 9h-3"/>',
  key: '<circle cx="8" cy="15" r="4"/><path d="m11 12 9-9M16 7l3 3M18 5l2 2"/>',
  finger: '<path d="M8.5 20.5c1.2-2 1.8-4.3 1.8-6.8a1.7 1.7 0 0 1 3.4 0c0 1.5-.1 2.9-.4 4.3M12 4.5a7 7 0 0 1 7 7c0 1.6-.1 3.1-.4 4.6M5 9.5a7 7 0 0 1 3-4.2M5 13c0 2-.4 3.9-1 5.6M15.7 20c.4-1.2.7-2.5.9-3.8M8.2 11.5a3.8 3.8 0 0 1 7.6.4"/>',
  crown: '<path d="M3.5 8 8 12l4-7 4 7 4.5-4-2 11h-13z"/>',
  google: '<path d="M20.5 12.2c0-.6 0-1.2-.2-1.7H12v3.3h4.8a4.2 4.2 0 0 1-1.8 2.7v2.2h2.9c1.7-1.6 2.6-3.9 2.6-6.5z"/><path d="M12 21c2.4 0 4.5-.8 5.9-2.2L15 16.6c-.8.6-1.8.9-3 .9-2.3 0-4.3-1.6-5-3.7H4v2.3A9 9 0 0 0 12 21z"/><path d="M7 13.8a5.4 5.4 0 0 1 0-3.6V7.9H4a9 9 0 0 0 0 8.2z"/><path d="M12 6.5c1.3 0 2.5.5 3.4 1.3l2.6-2.6A9 9 0 0 0 4 7.9l3 2.3c.7-2.1 2.7-3.7 5-3.7z"/>',
  eye: '<path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12z"/><circle cx="12" cy="12" r="3"/>', backspace: '<path d="M8.5 5.5H20v13H8.5L3 12z"/><path d="m11.5 9.5 5 5M16.5 9.5l-5 5"/>',
  whatsapp: '<path d="M4 20l1.3-4A8 8 0 1 1 8 18.8z"/><path d="M9 9.5c.3 2 2.3 4.3 4.6 5l1.4-1.4-2-1-.8.8c-.8-.3-1.6-1.1-1.9-1.9l.8-.8-1-2z"/>',
  link: '<path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1"/><path d="M14 10a4 4 0 0 0-5.7 0l-3 3A4 4 0 0 0 11 18.7l1-1"/>', logout: '<path d="M14 4h5v16h-5M9.5 8 5.5 12l4 4M5.5 12H15"/>',
  qr: '<rect x="4" y="4" width="6" height="6" rx="1"/><rect x="14" y="4" width="6" height="6" rx="1"/><rect x="4" y="14" width="6" height="6" rx="1"/><path d="M14 14h2v2h-2zM18 18h2v2h-2zM14 18h2M18 14h2"/>',
  file: '<path d="M6 3h8l4 4v14H6z"/><path d="M14 3v4h4"/>', image: '<rect x="3.5" y="5" width="17" height="14" rx="2"/><circle cx="9" cy="10" r="1.8"/><path d="m20.5 16-5-5-8 8"/>',
  play: '<path d="M8 5v14l11-7z"/>', pause: '<path d="M8 5v14M16 5v14"/>', truck: '<path d="M3 6h11v10H3zM14 9h4l3 3v4h-7"/><circle cx="7" cy="17.5" r="1.8"/><circle cx="17" cy="17.5" r="1.8"/>',
  tag: '<path d="M8 3h12v18H8l-5-5V8z"/><circle cx="8" cy="12" r="1.4"/>', share: '<circle cx="6" cy="12" r="2.5"/><circle cx="18" cy="6" r="2.5"/><circle cx="18" cy="18" r="2.5"/><path d="m8.2 10.8 7.6-3.6M8.2 13.2l7.6 3.6"/>',
  cancel: '<circle cx="12" cy="12" r="8.5"/><path d="m6 6 12 12"/>', plug: '<path d="M9 3v5M15 3v5M6.5 8h11v3a5.5 5.5 0 0 1-11 0zM12 16.5V21"/>',
};
const icon = (n, s = 20, w = 1.8) => `<svg width="${s}" height="${s}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICON[n] || ''}</svg>`;
const star = (s, c = 'var(--rose)') => `<svg width="${s}" height="${s}" viewBox="0 0 100 100" aria-hidden="true"><g stroke="${c}" stroke-width="9" stroke-linecap="round"><line x1="63" y1="50" x2="84" y2="50"/><line x1="59.19" y1="59.19" x2="67.68" y2="67.68"/><line x1="50" y1="63" x2="50" y2="84"/><line x1="40.81" y1="59.19" x2="32.32" y2="67.68"/><line x1="37" y1="50" x2="16" y2="50"/><line x1="40.81" y1="40.81" x2="32.32" y2="32.32"/><line x1="50" y1="37" x2="50" y2="16"/><line x1="59.19" y1="40.81" x2="67.68" y2="32.32"/></g></svg>`;

/* Sample UPI QR: a deterministic pattern seeded from the payment string. Labelled as a sample in the UI. */
function qrSvg(seed, size = 168) {
  const n = 25; let h = 2166136261;
  for (const ch of seed) h = Math.imul(h ^ ch.charCodeAt(0), 16777619);
  const rnd = () => { h ^= h << 13; h ^= h >>> 17; h ^= h << 5; return ((h >>> 0) % 1000) / 1000; };
  const finder = (x, y) => (r, c) => { const dr = r - y, dc = c - x; if (dr < 0 || dc < 0 || dr > 6 || dc > 6) return null; return dr === 0 || dr === 6 || dc === 0 || dc === 6 || (dr >= 2 && dr <= 4 && dc >= 2 && dc <= 4); };
  const fs = [finder(0, 0), finder(n - 7, 0), finder(0, n - 7)];
  let rects = '';
  for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) {
    let on = null;
    for (const f of fs) { const v = f(r, c); if (v !== null) on = v; }
    const nearFinder = (r < 8 && c < 8) || (r < 8 && c >= n - 8) || (r >= n - 8 && c < 8);
    if (on === null) on = nearFinder ? false : rnd() > .52;
    if (on) rects += `<rect x="${c}" y="${r}" width="1" height="1"/>`;
  }
  return `<svg class="qr" width="${size}" height="${size}" viewBox="-2 -2 ${n + 4} ${n + 4}" role="img" aria-label="Sample UPI QR code"><rect x="-2" y="-2" width="${n + 4}" height="${n + 4}" fill="#ffffff"/><g fill="#111111">${rects}</g></svg>`;
}

/* ── Shared components ── */
const av = (s, size = 40, cls = '') => `<span class="av ${cls}" style="width:${size}px;height:${size}px;background:${s.bg};color:${s.fg};font-size:${Math.round(size * .34)}px" aria-hidden="true">${initials(s.name)}</span>`;
const stampFor = (t) => `<span class="stamp ${t.toLowerCase().replace(/\s+/g, '-')}">${esc(t.toUpperCase())}</span>`;
const chips = (o) => {
  const c = o.tags.map(t => `<span class="chip ${t.toLowerCase().replace(/\s+/g, '-')}">${esc(t)}</span>`);
  if (o.type === 'alteration') c.push('<span class="chip alt">Alteration</span>');
  if (o.pending) c.push('<span class="chip waiting">Waiting</span>');
  if (isCancelled(o)) c.push('<span class="chip cancelled">Cancelled</span>');
  return c.length ? `<span class="chips">${c.join('')}</span>` : '';
};
const track = (o) => `<span class="track" aria-label="Stage ${o.stage + 1} of ${STAGES.length}: ${STAGES[o.stage]}">${STAGES.map((_, i) => `<span class="st${i <= o.stage ? ' on' : ''}"></span>`).join('')}<span class="track-label">${L(STAGES[o.stage])}</span></span>`;
const badge = (status) => `<span class="badge ${status}">${L(PAY_LABEL[status])}</span>`;
const moneyOnTag = (o) => {
  if (!canMoney() || isCancelled(o)) return '';
  const inv = invoiceFor(o);
  if (!inv) return `<span class="amt">No invoice</span>`;
  const k = calc(inv);
  return k.total === 0 ? `<span class="amt">Price not set</span>` : k.status === 'paid' ? `<span class="amt mono paid">Paid</span>` : `<span class="amt mono">${inr(k.bal)} due</span>`;
};

const tagCard = (o) => {
  const c = client(o.client), sib = siblings(o).length;
  const who = isWorkshop() ? '' : ' · ' + (o.tailors.map(t => firstName(person(t).name)).join(', ') || 'No tailor yet');
  return `<div class="hang${isCancelled(o) ? ' is-cancelled' : ''}"><button type="button" class="tag" data-a="open" data-id="${o.id}">
    <div class="tag-in"><span class="hole"></span>
      <div class="tag-top"><span class="tag-no mono">${o.id}</span>${chips(o)}</div>
      <div class="tag-name">${esc(clientLabel(c))}</div>
      <div class="tag-meta">${esc(o.title)}${o.parts.length > 1 ? ` · ${o.parts.length} parts` : ''}${esc(who)}</div>
      <div class="tag-foot">${isCancelled(o) ? '<span class="track-label">Cancelled</span>' : track(o)}${moneyOnTag(o)}</div>
      ${sib ? `<div class="linked-chip">${icon('link', 13, 2)} Same bill as ${siblings(o).map(s => '-' + s.suffix).join(', ')}</div>` : ''}
    </div></button></div>`;
};

const backBtn = (label = 'Back') => `<button type="button" class="back" data-a="back">${icon('back', 18, 2)} ${esc(label)}</button>`;
const head = (title, opts = {}) => `
  <div class="topbar">${opts.back === false ? '<span></span>' : backBtn(opts.back || 'Back')}${opts.right || ''}</div>
  <h2 class="page-title" tabindex="-1" data-focus>${title}</h2>${opts.sub ? `<p class="page-sub">${opts.sub}</p>` : ''}`;
const sec = (title, body, right = '') => `<div class="section"><h3><span>${title}</span>${right}</h3>${body}</div>`;
const roBanner = () => canEdit() ? '' : `<div class="banner ro" role="note">${icon('lock', 16, 2)}<span>Your trial has ended, so the app is read-only. Everything is still here. <button type="button" class="linkish" data-a="go" data-to="plan">Choose a plan</button></span></div>`;

function input(o) {
  const val = o.value ?? '';
  const common = `id="${o.id}" ${o.model ? `data-model="${o.model}"` : ''} ${o.ac ? `autocomplete="${o.ac}"` : ''} ${o.im ? `inputmode="${o.im}"` : ''} ${o.max ? `maxlength="${o.max}"` : ''} ${o.ro ? 'readonly' : ''} ${o.req ? 'aria-required="true"' : ''} aria-describedby="${o.id}-err${o.hint ? ` ${o.id}-hint` : ''}"`;
  let ctl;
  if (o.type === 'textarea') ctl = `<textarea ${common} placeholder="${esc(o.ph || '')}">${esc(val)}</textarea>`;
  else if (o.type === 'select') ctl = `<select ${common}>${o.options.map(op => `<option ${String(val) === String(op) ? 'selected' : ''}>${esc(op)}</option>`).join('')}</select>`;
  else ctl = `<input type="${o.type || 'text'}" ${common} value="${esc(val)}" placeholder="${esc(o.ph || '')}" ${o.min ? `min="${o.min}"` : ''}>`;
  if (o.prefix) ctl = `<div class="affix"><span>${o.prefix}</span>${ctl}</div>`;
  if (o.toggle) ctl = `<div class="affix end">${ctl}<button type="button" class="affix-btn" data-a="peek" data-for="${o.id}" aria-label="Show password">${icon('eye', 18)}</button></div>`;
  return `<div class="field"><label for="${o.id}">${esc(o.label)}${o.req ? '' : ' <span class="opt">optional</span>'}</label>${ctl}
    ${o.hint ? `<div class="hint" id="${o.id}-hint">${o.hint}</div>` : ''}<div class="ferr" id="${o.id}-err" role="alert">${esc(o.err || '')}</div></div>`;
}
const pick = (label, model, opts, value, multi = false, errId = null) => {
  const gid = 'g-' + model.replace(/\W/g, '-');
  return `<div class="field"><span class="flabel" id="${gid}">${esc(label)}</span><div class="pick" role="group" aria-labelledby="${gid}">${opts.map(([v, l]) => {
    const on = multi ? (value || []).map(String).includes(String(v)) : String(value) === String(v);
    return `<button type="button" data-a="pick" data-model="${model}" data-v="${esc(v)}" data-multi="${multi ? 1 : ''}" data-k="${model}:${esc(v)}" aria-pressed="${on}">${esc(l)}</button>`;
  }).join('')}</div>${errId ? `<div class="ferr" id="${errId}-err" role="alert"></div>` : ''}</div>`;
};
/* Searchable list: chips when there are few options, a search box when there are more than `threshold`. */
function searchPick({ id, label, model, items, value, multi = false, threshold = 5, ph = 'Search', addLabel, addAction, num: numeric = false, req = true, always = false }) {
  if (!always && items.length <= threshold) {
    const html = pick(label, model, items.map(i => [i.v, i.label]), value, multi, id);
    return addLabel ? html.replace('</div><div class="ferr"', `<button type="button" class="add" data-a="${addAction}">${icon('plus', 14, 2.4)} ${esc(addLabel)}</button></div><div class="ferr"`) : html;
  }
  const q = (S.ui.pq[id] || '').trim().toLowerCase();
  const selected = multi ? (value || []) : value === null || value === undefined || value === '' ? [] : [value];
  const sel = items.filter(i => selected.map(String).includes(String(i.v)));
  const matches = items.filter(i => !selected.map(String).includes(String(i.v)) && (!q || (i.label + ' ' + (i.sub || '')).toLowerCase().includes(q))).slice(0, 6);
  const showList = multi || !sel.length;
  return `<div class="field sp"><label for="sp-${id}">${esc(label)}${req ? '' : ' <span class="opt">optional</span>'}</label>
    ${sel.length ? `<div class="sp-selected">${sel.map(i => `<span class="sp-chip">${esc(i.label)}<button type="button" data-a="spRemove" data-model="${model}" data-v="${esc(i.v)}" data-multi="${multi ? 1 : ''}" data-num="${numeric ? 1 : ''}" aria-label="Remove ${esc(i.label)}">${icon('close', 12, 2.6)}</button></span>`).join('')}</div>` : ''}
    ${showList ? `<div class="search sp-box">${icon('search', 16)}<input id="sp-${id}" data-live="pq.${id}" value="${esc(S.ui.pq[id] || '')}" placeholder="${esc(ph)}" autocomplete="off"></div>
    <div class="sp-list" role="listbox" aria-label="${esc(label)} results">${matches.map(i => `<button type="button" role="option" aria-selected="false" data-a="spPick" data-model="${model}" data-v="${esc(i.v)}" data-multi="${multi ? 1 : ''}" data-num="${numeric ? 1 : ''}" data-sp="${id}" data-k="sp:${id}:${esc(i.v)}"><span>${esc(i.label)}${i.sub ? `<small>${esc(i.sub)}</small>` : ''}</span>${icon('plus', 16, 2)}</button>`).join('') || `<p class="muted small sp-empty">No match for “${esc(S.ui.pq[id] || '')}”.</p>`}
      ${addLabel ? `<button type="button" class="sp-add" data-a="${addAction}">${icon('plus', 16, 2.2)} ${esc(addLabel)}</button>` : ''}</div>` : ''}
    <div class="ferr" id="${id}-err" role="alert"></div></div>`;
}
const toggle = (id, label, small, on, a = 'toggle', extra = '') => `<div class="toggle"><span id="${id}-l">${esc(label)}${small ? `<small>${small}</small>` : ''}</span><button type="button" class="switch" role="switch" id="${id}" data-k="${id}" aria-checked="${!!on}" aria-labelledby="${id}-l" data-a="${a}" ${extra}></button></div>`;
const zoneTag = (f) => `<span class="zone ${f.zone}">${ZONES[f.zone]}</span>`;

/* Dress form for full-body measurements */
const FORM_LINES = [['shoulder', 47, 48, 152], ['bust', 88, 42, 158], ['waist', 136, 64, 136], ['hip', 184, 47, 153]];
function dressForm(values, editable) {
  return `<svg class="dressform" viewBox="0 0 290 250" role="group" aria-label="Full-body measurements on a dress form${editable ? '. Select a value to edit it.' : ''}">
    <path class="body" d="M88 14c0 12-2 19-18 25L46 47c-6 2-8 10-6 20 2 14 4 26 10 40 6 14 12 22 14 30-2 14-12 30-16 48-2 16 4 32 12 42h80c8-10 14-26 12-42-4-18-14-34-16-48 2-8 8-16 14-30 6-14 8-26 10-40 2-10 0-18-6-20l-24-8c-16-6-18-13-18-25z"/>
    <path class="stand" d="M100 227v15M78 244h44"/>
    ${FORM_LINES.map(([f, y, x1, x2]) => `<g class="${editable ? 'hit' : ''}" ${editable ? `tabindex="0" role="button" data-a="measure" data-f="${f}" aria-label="Edit ${field(f).label}, ${fmtVal(values[f])}"` : ''}>
      <line class="mline" x1="${x1}" y1="${y}" x2="${x2}" y2="${y}"/><line class="lead" x1="${x2}" y1="${y}" x2="196" y2="${y}"/>
      <text class="lbl" x="202" y="${y - 4}">${field(f).label.toUpperCase()}</text><text class="val" x="202" y="${y + 12}">${fmtVal(values[f])}</text></g>`).join('')}
  </svg>`;
}
/* Measurement inputs for a list of field ids, bound to a model path */
function measInputs(fieldIds, values, model, prefill = {}) {
  return `<div class="meas-inputs">${fieldIds.map(fid => {
    const f = field(fid); if (!f) return '';
    const v = values[fid] ?? '';
    const from = prefill[fid] !== undefined && String(prefill[fid]) === String(v) && v !== '';
    if (f.type === 'select') return `<label class="mi"><span>${esc(f.label)}</span><select data-model="${model}.${fid}" id="${model.replace(/\W/g, '-')}-${fid}">${['', ...f.options].map(op => `<option ${String(v) === op ? 'selected' : ''} value="${esc(op)}">${op || '—'}</option>`).join('')}</select></label>`;
    return `<label class="mi${from ? ' from' : ''}"><span>${esc(f.label)}</span><input id="${model.replace(/\W/g, '-')}-${fid}" class="mono" inputmode="decimal" data-model="${model}.${fid}" value="${esc(v)}" placeholder="—"><em>${f.unit}</em></label>`;
  }).join('')}</div>`;
}

/* ── Navigation ── */
const ONBOARD = new Set(['splash', 'signup', 'otp', 'setup', 'onTemplates', 'onDone', 'login', 'loginPick', 'loginNone', 'loginPass', 'setPass', 'pin']);
const ROOTS = { orders: 1, clients: 1, bills: 1, studio: 1, workshop: 1, convos: 1 };
function go(screen, p = {}, opts = {}) {
  sync();
  const n = N();
  if (opts.reset) n.stack = [];
  else if (n.screen) n.stack.push({ screen: n.screen, p: n.p });
  n.screen = screen; n.p = p;
  S.sheet = null;
  render({ scrollTop: true });
}
function replace(screen, p = {}) { const n = N(); n.screen = screen; n.p = p; S.sheet = null; render({ scrollTop: true }); }
function back() {
  sync();
  const n = N();
  const prev = n.stack.pop();
  if (prev) { n.screen = prev.screen; n.p = prev.p; }
  else if (S.device === 'web') n.screen = null;
  else n.screen = 'orders';
  S.sheet = null;
  render({ scrollTop: true });
}
const rootScreen = () => { const n = N(); return n.stack.length ? n.stack[0].screen : n.screen; };

function getPath(path) { return path.split('.').reduce((o, k) => o?.[k], S); }
function setPath(path, v) { const ks = path.split('.'); const last = ks.pop(); const o = ks.reduce((o, k) => (o[k] ??= {}), S); o[last] = v; }
function sync() { $$('[data-model]:is(input:not([type="file"]),textarea,select)').forEach(el => setPath(el.dataset.model, el.value)); }

let toastTimer;
function toast(text, tone = 'ok') {
  clearTimeout(toastTimer);
  const host = S.device === 'web' ? $('#web-toast') : $('#toast');
  host.innerHTML = `<div class="toast ${tone}">${icon(tone === 'ok' ? 'check' : 'lock', 16, 2.4)} <span>${esc(text)}</span></div>`;
  toastTimer = setTimeout(() => { host.innerHTML = ''; }, 3400);
}
const setErr = (id, msg) => { const el = $('#' + id + '-err'); if (el) el.textContent = msg || ''; const f = $('#' + id) || $('#sp-' + id); if (f) f.setAttribute('aria-invalid', msg ? 'true' : 'false'); return !msg; };
