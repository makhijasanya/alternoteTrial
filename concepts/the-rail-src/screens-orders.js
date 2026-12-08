/* ── Root top bar: brand, alerts, chats, account ── */
const rootBar = () => {
  const n = notifications().length, u = unreadCount();
  return `<div class="topbar">
    <span class="mini-brand">${star(20)} AlterNote</span>
    <span class="top-actions">
      <button type="button" class="iconbtn" data-a="go" data-to="notifications" aria-label="Alerts${n ? `, ${n} new` : ''}">${icon('bell', 20)}${n ? `<span class="dot">${n}</span>` : ''}</button>
      <button type="button" class="iconbtn" data-a="go" data-to="convos" aria-label="Chats${u ? `, ${u} unread` : ''}">${icon('chat', 20)}${u ? `<span class="dot">${u}</span>` : ''}</button>
      <button type="button" class="avatar-btn" data-a="sheet" data-s="account" aria-label="${esc(me().name)}, account">${av(me(), 40)}</button>
    </span></div>`;
};
const trialBanner = () => {
  if (biz.plan !== 'free_trial' || !isAdmin() || S.trialDay >= 15) return roBanner();
  if (S.trialDay >= 11) {
    const left = 14 - S.trialDay;
    return `<div class="banner soon" role="note">${icon('crown', 16, 2)}<span>${left === 0 ? 'Last day of your free trial.' : `${plural(left, 'day')} left in your free trial.`} <button type="button" class="linkish" data-a="go" data-to="plan">See plans</button></span></div>`;
  }
  return '';
};

/* ── Orders page ── */
const ORDER_FILTERS = [['all', 'All'], ['orders', 'Orders'], ['alterations', 'Alterations'], ['waiting', 'Waiting approval'], ['cancelled', 'Cancelled']];
function matchesQuery(o, q) {
  if (!q) return true;
  const c = client(o.client);
  return [clientLabel(c), o.id, o.title, ...o.parts.map(p => p.name)].join(' ').toLowerCase().includes(q);
}
function filteredOrders(f = S.ui.ordersFilter, q = S.ui.query.trim().toLowerCase()) {
  return visibleOrders().filter(o => matchesQuery(o, q) && ({
    all: !isCancelled(o), orders: !isCancelled(o) && o.type === 'order', alterations: !isCancelled(o) && o.type === 'alteration',
    waiting: !!o.pending, cancelled: isCancelled(o),
  })[f]);
}
function orderList(list, view) {
  const active = list.filter(o => o.stage < DELIVERED || isCancelled(o)).sort((a, b) => daysLeft(a) - daysLeft(b));
  const done = list.filter(o => o.stage === DELIVERED && !isCancelled(o));
  if (!active.length && !done.length) return '';
  let body;
  if (S.ui.ordersFilter === 'cancelled') body = active.map(tagCard).join('');
  else if (view === 'stage') {
    body = STAGES.slice(0, DELIVERED).map((s, i) => {
      const items = active.filter(o => o.stage === i);
      return `<section class="day" aria-label="${s}"><span class="knot" aria-hidden="true"></span>
        <div class="day-head"><strong>${L(s)}</strong><span>${plural(items.length, 'piece')}</span></div>
        ${items.map(tagCard).join('') || `<p class="muted small">${L('Nothing here.')}</p>`}</section>`;
    }).join('');
  } else {
    const groups = [];
    active.forEach(o => {
      const k = o.due.join('-');
      let g = groups.find(x => x.k === k);
      if (!g) groups.push(g = { k, d: dateOf(o.due), n: daysLeft(o), items: [] });
      g.items.push(o);
    });
    body = groups.map(g => `
      <section class="day${g.n < 0 ? ' late' : g.n <= 3 ? ' soon' : ''}" aria-label="${dayLabel(g.d)}">
        <span class="knot" aria-hidden="true"></span>
        <div class="day-head"><strong>${dayLabel(g.d)}</strong><span>${inWords(g.n)}</span></div>
        ${g.items.map(tagCard).join('')}
      </section>`).join('');
  }
  return body + (done.length ? `<details class="done"><summary>Delivered recently (${done.length})</summary>${done.map(tagCard).join('')}</details>` : '');
}

SC.orders = () => {
  const all = visibleOrders().filter(o => !isCancelled(o));
  const active = all.filter(o => o.stage < DELIVERED);
  const overdue = active.filter(o => daysLeft(o) < 0);
  const week = active.filter(o => daysLeft(o) >= 0 && daysLeft(o) <= 7);
  const due = invoices.reduce((s, i) => s + calc(i).bal, 0);
  const list = filteredOrders();
  const view = S.ui.ordersView, f = S.ui.ordersFilter;
  const counts = Object.fromEntries(ORDER_FILTERS.map(([k]) => [k, filteredOrders(k, '').filter(o => k === 'cancelled' || o.stage < DELIVERED || k === 'waiting').length]));
  const body = orderList(list, view);
  return `${rootBar()}${trialBanner()}
    <div class="dateline"><small>${L('Thursday · 24 April')}</small><h2 tabindex="-1" data-focus>${L(isWorkshop() ? 'My orders' : 'Orders')}</h2></div>
    <div class="sums">
      <span class="sum"><b>${active.length}</b> ${L('in work')}</span>
      <span class="sum"><b>${week.length}</b> ${L('due this week')}</span>
      ${overdue.length ? `<span class="sum late"><b>${overdue.length}</b> ${L('overdue')}</span>` : ''}
      ${canMoney() ? `<span class="sum warn"><b class="mono">${inrShort(due)}</b> ${L('to collect')}</span>` : ''}
    </div>
    <div class="search orders-search">${icon('search', 18)}<label class="sr" for="order-search">Search orders</label><input id="order-search" data-live="query" value="${esc(S.ui.query)}" placeholder="Client, order number or garment" autocomplete="off"></div>
    <div class="filter-row" role="group" aria-label="Show">${ORDER_FILTERS.map(([k, l]) => `<button type="button" class="fchip" data-a="ordersFilter" data-v="${k}" aria-pressed="${f === k}">${L(l)}${counts[k] ? ` <b>${counts[k]}</b>` : ''}</button>`).join('')}</div>
    ${f !== 'cancelled' ? `<div class="seg-row"><div class="seg sm" role="group" aria-label="Arrange orders">
      <button type="button" data-a="ordersView" data-v="date" aria-pressed="${view === 'date'}">${L('By delivery date')}</button>
      <button type="button" data-a="ordersView" data-v="stage" aria-pressed="${view === 'stage'}">${L('By stage')}</button></div></div>` : ''}
    <div class="rail">${body || `<div class="empty">${S.ui.query ? `No order matches “${esc(S.ui.query)}”. Try the client’s name or the order number.` : f === 'waiting' ? 'Nothing is waiting for approval.' : f === 'cancelled' ? 'No cancelled orders.' : f === 'alterations' ? 'No alterations in work. Tap + to add one.' : isWorkshop() ? 'Nothing is assigned to you right now. New work shows up here.' : 'No orders yet. Tap + to add the first one.'}</div>`}</div>`;
};

/* ── Order ticket ── */
const NEXT_LABEL = ['', 'Start work', 'Ready for fitting', 'Fitting approved', 'Mark completed', 'Mark delivered'];
const stageAccess = (o) => {
  if (isCancelled(o) || o.pending) return 'locked';
  if (isWorkshop() && !o.tailors.includes(S.user)) return 'none';
  return stageMode();
};
function orderChatSection(o) {
  const ch = orderChat(o.id), open = orderChatOpen(o);
  const last = ch.msgs.slice(-4);
  return sec(L('Order chat'), `
    <p class="hint" style="margin:-4px 0 8px">Everyone on this order, the approver and Admin. ${open ? 'Also in Messages, Order messages.' : 'Closed after completion. Read only.'}</p>
    ${last.length ? `<div class="msgs">${last.map((m, i) => `<div class="msg ${m.from === S.user ? 'me' : 'them'} k-${m.kind}">${m.from !== S.user ? `<b class="who">${esc(firstName(person(m.from).name))}</b>` : ''}${bubbleBody(m, ch.msgs.length - last.length + i, 'order:' + o.id)}<small>${m.t}</small></div>`).join('')}</div>` : '<p class="brief muted" style="margin-bottom:10px">No messages on this order yet.</p>'}
    ${ch.msgs.length > 4 ? `<button type="button" class="linkish block" data-a="go" data-to="thread" data-id="order:${o.id}">See all ${ch.msgs.length} messages</button>` : ''}
    ${open ? `<form class="composer wa-style inline" data-form="orderChatInline"><label class="sr" for="oc-input">Message about this order</label><input id="oc-input" autocomplete="off" placeholder="Message the team">
      <button type="button" class="comp-btn mic" data-a="openOrderThread" data-id="${o.id}" aria-label="Open the order chat to record a voice message">${icon('mic', 20)}</button>
      <button type="submit" class="send-btn" aria-label="Send message">${icon('send', 18, 2)}</button></form>` : ''}`,
    `<button type="button" data-a="go" data-to="thread" data-id="order:${o.id}">Open chat</button>`);
}
SC.ticket = () => {
  const o = order(N().p.id), c = client(o.client), n = daysLeft(o);
  const alt = o.type === 'alteration', cancelled = isCancelled(o);
  const access = stageAccess(o);
  const apr = pendingOf(o);
  const inv = invoiceFor(o), k = inv ? calc(inv) : null;
  const sib = siblings(o);
  const nextStage = o.stage < DELIVERED ? o.stage + 1 : null;
  const canTick = !cancelled && (access === 'direct' || access === 'request' || access === 'locked' && !cancelled) && (!isWorkshop() || o.tailors.includes(S.user));
  const cm = cancelMode();
  const stamps = [...o.tags.map(stampFor), o.pending ? '<span class="stamp waiting">WAITING</span>' : '', cancelled ? '<span class="stamp cancelled">CANCELLED</span>' : ''].join('');
  return `
    <div class="topbar">${backBtn()}${can('orders.edit') && !isWorkshop() && !cancelled ? `<button type="button" class="pill-btn" data-a="go" data-to="editOrder" data-id="${o.id}"${off()}>${icon('edit', 16)} ${L('Edit')}</button>` : ''}</div>
    ${roBanner()}
    ${apr ? `<div class="banner soon approval" role="note">${icon('shield', 16, 2)}<span><b>${esc(firstName(person(apr.from).name))}</b> asked to ${apr.kind === 'stage' ? `move this to <b>${STAGES[apr.to].toLowerCase()}</b>` : `cancel this order (${esc(apr.reason)}${apr.charge ? `, charge ${inr(apr.charge)}` : ''})`} · ${apr.at}
      ${canApproveFor(o) ? `<span class="approval-btns"><button type="button" class="primary sm" data-a="approve" data-id="${apr.id}"${off()}>Approve</button><button type="button" class="ghost sm" data-a="decline" data-id="${apr.id}"${off()}>Decline</button></span>`
        : `<small>Waiting for ${approversFor(o).map(s => firstName(s.name)).join(' or ')}. If no one acts in 6 hours, Priya is alerted.</small>`}</span></div>` : ''}
    ${!cancelled && o.stage < DELIVERED && needsApproverPick() && !assignedApprover(o) && isAdmin() ? `<div class="banner soon" role="note">${icon('shield', 16, 2)}<span>No approver on this order, so its requests come to you. <button type="button" class="linkish" data-a="go" data-to="editOrder" data-id="${o.id}">Assign an approver</button></span></div>` : ''}
    ${cancelled ? `<div class="banner late" role="note">${icon('cancel', 16, 2)}<span>Cancelled by ${esc(o.cancel.by)}, ${esc(o.cancel.at)}. Reason: ${esc(o.cancel.reason)}${o.cancel.charge ? `. Cancellation charge ${inr(o.cancel.charge)}` : ''}.</span></div>` : ''}
    <div class="ticket"><div class="tag"><div class="tag-in${stamps ? ' has-stamps' : ''}"><span class="hole"></span>
      <div class="stamps">${stamps}</div>
      <span class="tag-no mono">${o.id}${alt ? ' · Alteration' : ''}</span>
      <h2 tabindex="-1" data-focus>${esc(clientLabel(c))}</h2>
      <div class="tag-meta">${esc(o.title)}${alt ? (o.madeHere ? ' · made here' : ' · made elsewhere') : o.parts.length > 1 ? ` · ${garmentText(o)}` : ''}</div>
      ${o.fit && o.stage < DELIVERED && !cancelled ? `<div class="tag-fit">${icon('tape', 14, 2)} Fitting ${dayLabel(dateOf(o.fit))}</div>` : ''}
      <div class="countdown${n < 0 && o.stage < DELIVERED && !cancelled ? ' late' : ''}"><strong>${cancelled ? 'Cancelled' : o.stage === DELIVERED ? 'Delivered' : n < 0 ? -n + 'd late' : n === 0 ? 'Today' : n + (n === 1 ? ' day' : ' days')}</strong><span>Delivery<br>${dayLabel(dateOf(o.due))}</span></div>
    </div></div></div>

    ${sib.length ? `<div class="linked" aria-label="Orders on the same bill"><span class="linked-label">${icon('link', 14, 2)} Same bill <span class="mono">${o.inv}</span></span>
      <div class="linked-items"><span class="linked-item on"><b class="mono">-${o.suffix}</b> ${esc(o.title)}</span>${sib.map(s => `<button type="button" class="linked-item" data-a="open" data-id="${s.id}"><b class="mono">-${s.suffix}</b> ${esc(s.title)}${isCancelled(s) ? ' · cancelled' : ''}</button>`).join('')}</div></div>` : ''}

    ${!cancelled ? sec(L('Stage'), `
      <div class="stages${access === 'direct' ? ' pickable' : ''}">${STAGES.map((s, i) => {
        const enabled = access === 'direct' ? i > o.stage || (i === o.stage - 1 && canMoveBack(o)) : access === 'request' ? i === nextStage : false;
        return `<button type="button" class="stage-stop${i < o.stage ? ' on' : i === o.stage ? ' now' : ''}" data-a="stagePick" data-v="${i}" ${enabled && canEdit() ? '' : 'disabled'} aria-label="${s}${i === o.stage ? ', current stage' : ''}"><i></i><span>${L(s)}</span></button>`;
      }).join('')}</div>
      ${o.stage === FITTING && (access === 'direct' || access === 'request') ? `<div class="btn-pair fit-pair"><button type="button" class="primary" data-a="stagePick" data-v="${FIT_OK}"${off()}>${icon('check', 18, 2.4)} ${access === 'request' ? 'Ask: fitting approved' : L('Fitting approved')}</button><button type="button" class="ghost" data-a="needsChanges"${off()}>${L('Needs changes')}</button></div>`
      : `${access === 'direct' && nextStage !== null ? `<button type="button" class="primary" data-a="stagePick" data-v="${nextStage}"${off()}>${L(NEXT_LABEL[nextStage])} ${icon('arrow', 18, 2)}</button>` : ''}
      ${access === 'request' && nextStage !== null ? `<button type="button" class="primary" data-a="stagePick" data-v="${nextStage}"${off()}>${hindi() ? `${L('Ask to move to')} ${L(STAGES[nextStage])}` : `Ask to move to ${STAGES[nextStage].toLowerCase()}`}</button>` : ''}`}
      ${o.stage === DELIVERED && canMoveBack(o) ? `<button type="button" class="ghost" data-a="stagePick" data-v="${COMPLETED}"${off()}>${icon('undo', 18)} Reopen this order</button>` : ''}
      <div class="note-line">${access === 'direct' ? `Tap a later stage to move forward. You confirm before the client is told.${canMoveBack(o) && o.stage > 0 ? ' You can move it back one stage, with a reason.' : ''}` : access === 'request' ? `Your request goes to ${approversFor(o).map(s => firstName(s.name)).join(' or ')}.` : access === 'locked' ? 'Waiting for approval before the stage can change.' : 'Your role can’t change the stage.'}</div>`) : ''}

    ${alt ? sec('Alteration changes', `
      <table class="changes"><thead><tr><th scope="col">Where</th><th scope="col">Now</th><th scope="col">Make it</th></tr></thead>
      <tbody>${o.changes.map(ch => `<tr><td>${esc(ch.field)}</td><td class="mono">${esc(ch.cur)}${!isNaN(ch.cur) && ch.cur !== '—' ? '″' : ''}</td><td class="mono strong">${esc(ch.tgt)}${!isNaN(ch.tgt) ? '″' : ''}</td></tr>`).join('')}</tbody></table>
      <p class="note-line left">These changes live on this alteration only. ${esc(firstName(c.name))}’s body measurements are not changed.</p>`)
    : sec(o.parts.length > 1 ? `${L('Parts')} (${o.parts.filter(p => p.done).length}/${o.parts.length} ${L('Done').toLowerCase()})` : L('Measurements'), o.parts.map((p, i) => {
        const t = p.tpl ? tpl(p.tpl) : null;
        const fids = t ? t.fields : Object.keys(p.v);
        const shown = fids.filter(f => p.v[f] !== undefined && p.v[f] !== '');
        const who = partTailors(o, p), mine = !isWorkshop() || who.includes(S.user);
        return `<div class="part">
          <div class="part-head"><strong>${esc(p.name)}<small class="part-by">${who.length ? who.map(t => firstName(person(t).name)).join(', ') : 'No one assigned'}</small></strong>
            <button type="button" class="tick-btn" data-a="partTick" data-i="${i}" aria-pressed="${p.done}"${canTick && mine ? off() : ' disabled'}>${icon('check', 14, 2.6)} ${L(p.done ? 'Done' : 'Mark done')}</button></div>
          ${mine ? `<div class="meas-grid">${shown.map(f => `<div class="meas-cell"><small>${esc(field(f)?.label || f)}</small><b>${fmtVal(p.v[f], field(f)?.unit)}</b></div>`).join('') || '<p class="muted small">No measurements yet.</p>'}</div>`
            : `<p class="muted small not-mine">${esc(who.map(t => firstName(person(t).name)).join(' and '))} make${who.length === 1 ? 's' : ''} this part. Its measurements are only shown to them.</p>`}</div>`;
      }).join('') + `<p class="note-line left">Measured for this order on ${o.at}. ${isWorkshop() ? 'View only.' : 'Changes here don’t touch the client’s body measurements.'}</p>`,
      can('clients.view') ? `<button type="button" data-a="openClient" data-id="${c.id}">${L('Client card')}</button>` : '<span class="view-only">View only</span>')}

    ${sec(L(alt ? 'Instructions' : 'Brief'), `<p class="brief">${esc(o.brief)}</p>
      ${o.refs ? `<div class="refs">${Array.from({ length: o.refs }, (_, i) => `<span class="ref-swatch s${i % 4}" role="img" aria-label="Reference photo ${i + 1}"></span>`).join('')}</div>` : ''}`)}

    ${o.fitNotes?.length ? sec(L('Fitting notes'), o.fitNotes.map(f => `<div class="fit-note"><b>${esc(f.result)}</b>${f.text ? ` · ${esc(f.text)}` : ''}<small>${esc(f.by)}, ${esc(f.at)}</small></div>`).join('')) : ''}

    ${orderChatSection(o)}

    ${!isWorkshop() ? sec(L('Team'), `<div class="team-row">${o.tailors.map(id => { const s = person(id); return `<span class="team-chip">${av(s, 28)}<span>${esc(s.name)}<small>${roleOf(s).name}</small></span></span>`; }).join('') || '<span class="muted">No one assigned yet.</span>'}
      ${assignedApprover(o) ? `<span class="team-chip">${av(assignedApprover(o), 28)}<span>${esc(assignedApprover(o).name)}<small>Approver${needsApproverPick() ? '' : ' (only one)'}</small></span></span>` : ''}</div>`) : ''}

    ${canMoney() ? (inv ? sec(L('Bill'), `
      <div class="pay-row"><span>Invoice</span><b class="mono">${inv.id}</b></div>
      ${sib.length ? `<div class="pay-row"><span>Orders on this bill</span><b>${sib.length + 1}</b></div>` : ''}
      <div class="pay-row"><span>${L('Total')}</span><b class="mono">${k.total ? inr(k.total) : 'Not priced yet'}</b></div>
      <div class="pay-row"><span>${L('Received')}</span><b class="mono">${inr(k.paid)}</b></div>
      <div class="pay-row strong"><span>${L('Balance due')}</span><b class="mono">${inr(k.bal)}</b></div>
      <button type="button" class="ghost" data-a="go" data-to="invoice" data-id="${inv.id}">${L('Open invoice')}</button>`, badge(k.status))
      : sec('Bill', `<p class="brief muted">No invoice yet. Alteration invoices are created by hand when the work is agreed.</p>
        ${!cancelled ? `<button type="button" class="ghost" data-a="createAltInvoice"${off(can('billing.create'))}>${icon('plus', 16, 2.2)} Create invoice${o.amount ? ` for ${inr(o.amount)}` : ''}</button>` : ''}`)) : ''}

    ${!cancelled && !isWorkshop() ? `<div class="pad ticket-actions">
      ${o.stage >= COMPLETED && biz.integrations.shiprocket ? `<button type="button" class="ghost" data-a="sheet" data-s="ship"${off()}>${icon('truck', 18)} Ship with Shiprocket</button>` : ''}
      ${o.type === 'order' && can('orders.create') ? `<button type="button" class="ghost" data-a="addToBill"${off()}>${icon('plus', 16, 2.2)} ${L('Add another product to this bill')}</button>` : ''}
      ${cm !== 'none' && o.stage < DELIVERED && !o.pending ? `<button type="button" class="ghost danger" data-a="startCancel"${off()}>${icon('cancel', 18)} ${L(cm === 'request' ? 'Ask to cancel this order' : 'Cancel this order')}</button>` : ''}
    </div>` : ''}
    <p class="created">Created by ${o.by} · ${o.at}</p>`;
};

SC.editOrder = () => {
  const o = order(N().p.id);
  S.d.eo ??= { id: o.id, title: o.title, due: iso(o.due), fit: o.fit ? iso(o.fit) : '', tailors: o.tailors.slice(), partBy: o.parts.map(p => (p.by || []).slice()), manager: o.manager, tags: o.tags.slice(), brief: o.brief };
  const d = S.d.eo;
  return `${head('Edit order', { sub: `<span class="mono">${o.id}</span> · ${esc(client(o.client).name)}` })}
    ${S.ui.clash ? `<div class="banner soon clash" role="alert">${icon('team', 16, 2)}<span><b>Anika changed this order at 11:02</b> (added a note: “Client wants a hidden pocket”). You’re now looking at her version, and your change is kept. Review and save.</span></div>` : ''}
    <form class="pad" data-form="editOrder" novalidate>
      ${input({ id: 'eo-title', label: 'Order name', model: 'd.eo.title', value: d.title, req: true })}
      ${input({ id: 'eo-due', label: 'Delivery date', model: 'd.eo.due', value: d.due, type: 'date', req: true, min: '2025-04-24', hint: 'Changing it cancels the old alert and schedules a new one 48 hours before.' })}
      ${input({ id: 'eo-fit', label: 'Fitting date (optional)', model: 'd.eo.fit', value: d.fit, type: 'date', min: '2025-04-24', hint: 'Tailors and the owner get a reminder the day before.' })}
      ${searchPick({ id: 'eo-tailors', label: 'Tailors', model: 'd.eo.tailors', items: workshopStaff().map(s => ({ v: s.id, label: s.name, sub: roleOf(s).name })), value: d.tailors, multi: true })}
      ${o.parts.length > 1 ? `<div class="field"><span class="flabel">Who makes each part</span>${o.parts.map((p, i) => pick(p.name, `d.eo.partBy.${i}`, workshopStaff().map(s => [s.id, firstName(s.name)]), d.partBy[i], true)).join('')}<p class="hint">Leave a part empty and the order’s tailors make it. Each tailor sees only their own parts’ measurements.</p></div>` : ''}
      ${needsApproverPick() ? pick('Approver', 'd.eo.manager', approvers().map(s => [s.id, s.name]), d.manager, false, 'eo-appr') : ''}
      ${pick('Tags', 'd.eo.tags', tags.map(t => [t, t]), d.tags, true)}
      ${input({ id: 'eo-brief', label: o.type === 'alteration' ? 'Instructions' : 'Brief', model: 'd.eo.brief', value: d.brief, type: 'textarea', req: true })}
      <button type="submit" class="primary"${off()}>Save changes</button>
    </form>`;
};

/* ── New order: one or more products, each with one or more garment parts ── */
const blankDraft = (due = '2025-05-15') => ({ title: '', fit: '', parts: [], tailors: [], manager: null, tags: [], due, brief: '', refs: [], total: '', advance: '', discount: '' });
const curDraft = () => S.d.grp.items[S.d.grp.cur];
const autoTitle = (d) => d.parts.map(p => p.name).join(' + ');
function prefillPart(p, c) {
  const fids = p.tpl ? tpl(p.tpl).fields : BODY_FIELDS().map(f => f.id);
  fids.forEach(fid => { if ((p.v[fid] === undefined || p.v[fid] === '') && c && c.body[fid] !== undefined) p.v[fid] = String(c.body[fid]); });
}
const nextNumbers = () => {
  const g = S.d.grp;
  const base = g.group ?? seq.ord;
  const start = g.group != null ? Math.max(...orders.filter(o => o.group === base).map(o => o.suffix)) + 1 : 1;
  return g.items.map((_, i) => `ORD-2025-${String(base).padStart(4, '0')}-${start + i}`);
};

SC.newOrder = () => {
  const g = S.d.grp, d = curDraft(), c = g.client ? client(g.client) : null;
  const nums = nextNumbers();
  const multi = g.items.length > 1 || g.inv;
  return `${head(multi ? `Product ${g.cur + 1}` : 'New order', { sub: `Number <span class="mono">${nums[g.cur]}</span>${g.inv ? ` · on bill <span class="mono">${g.inv}</span>` : multi ? ' · same bill as the others' : ''}` })}
    ${roBanner()}
    <form class="pad" data-form="newOrder" novalidate>
      ${g.cur > 0 || g.inv ? `<div class="field"><span class="flabel">Client</span><div class="locked-val">${esc(c.name)} <small>Same client for every product on one bill</small></div></div>`
        : searchPick({ id: 'no-client', label: 'Client', model: 'd.grp.client', items: activeClients().map(x => ({ v: x.id, label: x.name, sub: phoneFmt(x.phone) })), value: g.client, num: true, always: true, ph: 'Search by name or phone', addLabel: 'Add new client', addAction: 'newClientFromOrder' })}

      <div class="field"><span class="flabel" id="g-parts">Garments</span>
        ${d.parts.map((p, i) => {
          const t = p.tpl ? tpl(p.tpl) : null;
          const fids = t ? t.fields : BODY_FIELDS().map(f => f.id);
          const pre = c ? c.body : {};
          const filled = fids.filter(f => pre[f] !== undefined).length;
          return `<div class="part-card">
            <div class="part-head"><strong>${esc(p.name)}</strong>${t ? '' : '<span class="zone full">Custom · full body</span>'}
              <button type="button" class="iconbtn sm" data-a="removePart" data-i="${i}" aria-label="Remove ${esc(p.name)}">${icon('close', 14, 2.2)}</button></div>
            <p class="hint" style="margin:0 0 8px">${!c ? 'Pick a client to fill in their body measurements.' : filled ? `${filled} of ${fids.length} filled from ${esc(firstName(c.name))}’s body measurements. Changes stay on this order.` : `${esc(firstName(c.name))} has no matching body measurements. Enter them here.`}</p>
            ${measInputs(fids, p.v, `d.grp.items.${g.cur}.parts.${i}.v`, pre)}
            ${pick('Made by', `d.grp.items.${g.cur}.parts.${i}.by`, workshopStaff().map(s => [s.id, firstName(s.name)]), p.by || [], true)}
          </div>`;
        }).join('')}
        <button type="button" class="add-part" data-a="sheet" data-s="partPicker">${icon('plus', 18, 2.2)} ${d.parts.length ? 'Add another garment to this order' : 'Add a garment'}</button>
        <p class="hint">A set (like blouse, lehenga and dupatta) is one order with several garments. Each garment can have its own tailor.</p>
        <div class="ferr" id="no-parts-err" role="alert"></div></div>

      ${input({ id: 'no-title', label: 'Order name', model: `d.grp.items.${g.cur}.title`, value: d.title, ph: autoTitle(d) || 'For example, Bridal set', hint: 'Shown on the tag. Leave it empty to use the garment names.' })}
      ${searchPick({ id: 'no-tailors', label: 'Tailors', model: `d.grp.items.${g.cur}.tailors`, items: workshopStaff().map(s => ({ v: s.id, label: s.name, sub: roleOf(s).name })), value: d.tailors, multi: true, req: false })}
      ${needsApproverPick() ? pick('Approver', `d.grp.items.${g.cur}.manager`, approvers().map(s => [s.id, s.name]), d.manager, false, 'no-appr') : ''}
      ${pick('Tags', `d.grp.items.${g.cur}.tags`, tags.map(x => [x, x]), d.tags, true)}
      ${input({ id: 'no-due', label: 'Delivery date', model: `d.grp.items.${g.cur}.due`, value: d.due, type: 'date', req: true, min: '2025-04-25', hint: 'Assigned tailors, the manager and the owner get an alert 48 hours before.' })}
      ${input({ id: 'no-fit', label: 'Fitting date (optional)', model: `d.grp.items.${g.cur}.fit`, value: d.fit || '', type: 'date', min: '2025-04-25', hint: 'A reminder goes out the day before.' })}
      ${input({ id: 'no-brief', label: 'Brief', model: `d.grp.items.${g.cur}.brief`, value: d.brief, type: 'textarea', req: true, ph: 'Fabric, neckline, lining, anything the tailor must not change' })}
      ${refPicker(`d.grp.items.${g.cur}.refs`, d.refs, 5)}
      <div class="money-box">
        ${input({ id: 'no-total', label: 'Total amount', model: `d.grp.items.${g.cur}.total`, value: d.total, prefix: '₹', im: 'numeric', req: true })}
        <div class="row2">
          ${input({ id: 'no-adv', label: 'Advance', model: `d.grp.items.${g.cur}.advance`, value: d.advance, prefix: '₹', im: 'numeric' })}
          ${input({ id: 'no-disc', label: 'Discount', model: `d.grp.items.${g.cur}.discount`, value: d.discount, prefix: '₹', im: 'numeric' })}
        </div>
        <p class="hint">GST and extra charges go on the invoice.</p>
      </div>
      <button type="submit" class="primary"${off()}>Review</button>
    </form>`;
};
const refPicker = (model, list, max) => `<div class="field"><span class="flabel">Reference photos <span class="opt">${list.length} of ${max}</span></span>
  <div class="refs edit">${list.map((src, i) => `<span class="ref-thumb"><img src="${src}" alt="Reference ${i + 1}"><button type="button" data-a="removeRef" data-model="${model}" data-i="${i}" aria-label="Remove photo ${i + 1}">${icon('close', 14, 2.4)}</button></span>`).join('')}
  ${list.length < max ? `<label class="ref-add" for="ref-file">${icon('camera', 20)}<span>Add</span></label><input type="file" id="ref-file" class="sr" accept="image/*" multiple data-a-change="refs" data-model="${model}" data-max="${max}">` : ''}</div></div>`;

SC.orderReview = () => {
  const g = S.d.grp, c = client(g.client), nums = nextNumbers();
  const before = g.inv ? invoice(g.inv) : { lines: [], discounts: [], extras: [], payments: [], gst: biz.gstRate, gstOn: !!biz.gstin };
  /* The bill with the new orders on it, so Review shows exactly what they add under the bill's own GST setting. */
  const after = { ...before, lines: [...before.lines, ...g.items.map((d, i) => line(nums[i], '', +d.total || 0))], discounts: [...before.discounts, ...g.items.map((d, i) => ({ a: +d.discount || 0, order: nums[i] }))] };
  const k0 = calc(before), k1 = calc(after), gstAdded = k1.gst - k0.gst;
  const adv = g.items.reduce((s, d) => s + (+d.advance || 0), 0);
  return `${head('Review', { sub: `${esc(c.name)} · ${plural(g.items.length, 'order')} on ${g.inv ? `bill <span class="mono">${g.inv}</span>` : 'one new bill'}` })}
    ${g.items.map((d, i) => `<div class="ticket review-tag"><div class="tag"><div class="tag-in${d.tags.length ? ' has-stamps' : ''}"><span class="hole"></span>
      <div class="stamps">${d.tags.map(stampFor).join('')}</div>
      <span class="tag-no mono">${nums[i]}</span>
      <h2>${esc(d.title || autoTitle(d))}</h2><div class="tag-meta">${esc(d.parts.map(p => p.name).join(' + '))}</div>
      <div class="review-meta"><span>${d.tailors.map(id => firstName(person(id).name)).join(', ') || 'No tailor yet'}</span><span>${dayLabel(dateOf(fromIso(d.due)))}</span><span class="mono">${inr(+d.total || 0)}</span></div>
      <div class="review-actions"><button type="button" class="linkish" data-a="editDraft" data-i="${i}">Edit</button>${g.items.length > 1 ? `<button type="button" class="linkish danger-text" data-a="removeDraft" data-i="${i}">Remove</button>` : ''}</div>
    </div></div></div>`).join('')}
    <div class="pad"><button type="button" class="add-part" data-a="addDraft">${icon('plus', 18, 2.2)} Add another product to this bill</button>
      <p class="hint">Each product gets its own order number, stage and tailors. They share one invoice.</p></div>
    ${canMoney() ? sec('Bill', `
      ${g.items.map((d, i) => `<div class="pay-row"><span class="mono">${nums[i]}</span><b class="mono">${inr(+d.total || 0)}</b></div>${+d.discount ? `<div class="pay-row"><span>Discount</span><b class="mono">− ${inr(+d.discount)}</b></div>` : ''}`).join('')}
      ${gstAdded ? `<div class="pay-row"><span>GST ${before.gst}%</span><b class="mono">+ ${inr(gstAdded)}</b></div>` : ''}
      <div class="pay-row strong"><span>Total</span><b class="mono">${inr(k1.total - k0.total)}</b></div>
      ${adv ? `<div class="pay-row"><span>Advance received</span><b class="mono">${inr(adv)}</b></div>` : ''}`) : ''}
    <div class="pad">
      ${toggle('no-notify', `Send order confirmation to ${firstName(c.name)} on WhatsApp`, '', g.notify, 'grpNotify')}
      ${g.notify ? `<div class="wa-bubble preview">${esc(fillMsg(waTemplates.placed.text, { id: nums[0], title: g.items[0].title || autoTitle(g.items[0]), client: c.id, due: fromIso(g.items[0].due), parts: [] })).replace(/\n/g, '<br>')}${g.items.length > 1 ? `<br>+ ${plural(g.items.length - 1, 'more order')}` : ''}</div>` : ''}
      <button type="button" class="primary" data-a="placeOrders"${off()}>Place ${plural(g.items.length, 'order')}</button>
    </div>`;
};

/* ── New alteration ── */
SC.newAlt = () => {
  const d = S.d.na;
  const c = d.client ? client(d.client) : null;
  const bodyNums = c ? BODY_FIELDS().filter(f => typeof c.body[f.id] === 'number') : [];
  return `${head('New alteration', { sub: `Number <span class="mono">ALT-2025-${String(seq.alt).padStart(4, '0')}</span>` })}
    ${roBanner()}
    <form class="pad" data-form="newAlt" novalidate>
      ${searchPick({ id: 'na-client', label: 'Client', model: 'd.na.client', items: activeClients().map(x => ({ v: x.id, label: x.name, sub: phoneFmt(x.phone) })), value: d.client, num: true, always: true, ph: 'Search by name or phone' })}
      ${input({ id: 'na-garment', label: 'Garment', model: 'd.na.garment', value: d.garment, req: true, ph: 'For example, cotton blouse, wedding sherwani' })}
      ${toggle('na-made', 'Made by this boutique', 'Helps tailors find the original pattern.', d.madeHere, 'naMade')}
      ${input({ id: 'na-instr', label: 'Instructions', model: 'd.na.instructions', value: d.instructions, type: 'textarea', req: true, ph: 'What to change, and what must not be touched' })}
      <div class="field"><span class="flabel">Changes</span>
        ${bodyNums.length ? `<div class="quick-add"><span class="hint">From ${esc(firstName(c.name))}’s body measurements:</span>${bodyNums.slice(0, 6).map(f => `<button type="button" data-a="altQuick" data-label="${esc(f.label)}" data-v="${c.body[f.id]}">${esc(f.label)} ${c.body[f.id]}″</button>`).join('')}</div>` : ''}
        <div class="change-rows">${d.changes.map((ch, i) => `
          <div class="change-row">
            <label class="sr" for="na-f-${i}">Where, change ${i + 1}</label><input id="na-f-${i}" data-model="d.na.changes.${i}.field" value="${esc(ch.field)}" placeholder="Where">
            <label class="sr" for="na-c-${i}">Now</label><input id="na-c-${i}" class="mono" data-model="d.na.changes.${i}.cur" value="${esc(ch.cur)}" placeholder="Now" inputmode="decimal">
            <span aria-hidden="true">→</span>
            <label class="sr" for="na-t-${i}">Make it</label><input id="na-t-${i}" class="mono" data-model="d.na.changes.${i}.tgt" value="${esc(ch.tgt)}" placeholder="Make it">
            <button type="button" class="iconbtn sm" data-a="altRemove" data-i="${i}" aria-label="Remove change ${i + 1}">${icon('close', 14, 2.2)}</button>
          </div>`).join('')}</div>
        <button type="button" class="ghost sm" data-a="altAdd">${icon('plus', 16, 2.2)} Add a change</button>
        <p class="hint">Saved on this alteration only. The client’s body measurements are never changed by an alteration.</p></div>
      ${refPicker('d.na.refs', d.refs, 3)}
      ${searchPick({ id: 'na-tailors', label: 'Tailor', model: 'd.na.tailors', items: workshopStaff().map(s => ({ v: s.id, label: s.name, sub: roleOf(s).name })), value: d.tailors, multi: true, req: false })}
      ${input({ id: 'na-due', label: 'Delivery date', model: 'd.na.due', value: d.due, type: 'date', req: true, min: '2025-04-25' })}
      ${input({ id: 'na-charge', label: 'Agreed charge', model: 'd.na.charge', value: d.charge, prefix: '₹', im: 'numeric', hint: 'No invoice is created now. Create it from the order when you’re ready.' })}
      <button type="submit" class="primary"${off()}>Add alteration</button>
    </form>`;
};

SC.notifications = () => {
  const list = notifications();
  return `${head(L('Alerts'), { sub: 'Delivery alerts go out 48 hours before. Overdue pieces are flagged at 12:01 AM and re-alerted every 6 hours.' })}
    <div class="ledger">${list.map(x => x.kind === 'approval' ? `<div class="note-row soon approval-row"><span class="note-dot" aria-hidden="true"></span><span><strong>${esc(x.title)}</strong><small>${esc(x.body)}</small>
        <span class="approval-btns"><button type="button" class="primary sm" data-a="approve" data-id="${x.apr}"${off()}>${L('Approve')}</button><button type="button" class="ghost sm" data-a="decline" data-id="${x.apr}"${off()}>${L('Decline')}</button><button type="button" class="linkish" data-a="open" data-id="${approvals.find(a => a.id === x.apr).order}">${L('Open order')}</button></span></span></div>`
      : `<button type="button" class="note-row ${x.tone}" data-a="${x.open ? 'open' : 'go'}" ${x.open ? `data-id="${x.open}"` : `data-to="${x.go}" ${x.id ? `data-id="${x.id}"` : ''}`}>
      <span class="note-dot" aria-hidden="true"></span><span><strong>${esc(x.title)}</strong><small>${esc(x.body)}${x.t ? ` · ${esc(x.t)}` : ''}</small></span>${icon('chev', 16)}</button>`).join('') || `<div class="empty" style="margin:16px 0">${L('You’re all caught up.')}</div>`}</div>`;
};
