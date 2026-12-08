/* ── Web dashboard (admin only). The right drawer reuses the phone screens, so every flow works here too. ── */
const WEB_NAV = [['orders', 'orders', 'Orders'], ['clients', 'clients', 'Clients'], ['bills', 'bills', 'Bills'], ['analytics', 'chart', 'Analytics'], ['chats', 'chat', 'Messages'], ['team', 'team', 'Team'], ['settings', 'studio', 'Settings']];

const WP = {};
WP.orders = () => {
  const list = filteredOrders();
  const f = S.ui.ordersFilter;
  const active = visibleOrders().filter(o => o.stage < DELIVERED && !isCancelled(o));
  return `<div class="w-head"><div><h1 class="w-title">Orders</h1><p class="w-sub">${active.length} in work · ${active.filter(o => daysLeft(o) < 0).length} overdue · ${inr(invoices.reduce((s, i) => s + calc(i).bal, 0))} to collect</p></div>
    <div class="w-actions"><div class="search sm">${icon('search', 16)}<label class="sr" for="web-order-search">Search orders</label><input id="web-order-search" data-live="query" value="${esc(S.ui.query)}" placeholder="Client, number or garment"></div>
      <button type="button" class="ghost sm" data-a="startAlt">Alteration</button><button type="button" class="primary sm" data-a="startOrder"${off()}>${icon('plus', 16, 2.2)} New order</button></div></div>
    <div class="filter-row on-web" role="group" aria-label="Show">${ORDER_FILTERS.map(([k, l]) => `<button type="button" class="fchip" data-a="ordersFilter" data-v="${k}" aria-pressed="${f === k}">${l}</button>`).join('')}</div>
    ${f === 'cancelled' ? `<div class="board one">${list.map(tagCard).join('') || '<p class="muted">No cancelled orders.</p>'}</div>`
    : `<div class="board">${STAGES.slice(0, DELIVERED).map((s, i) => { const items = list.filter(o => o.stage === i).sort((a, b) => daysLeft(a) - daysLeft(b)); return `
      <section class="col" aria-label="${s}"><div class="col-head"><strong>${s}</strong><span>${items.length}</span></div>
        ${items.map(tagCard).join('') || '<p class="muted small">Nothing here.</p>'}</section>`; }).join('')}</div>`}`;
};
WP.clients = () => {
  const q = S.ui.clientQuery.trim().toLowerCase();
  const list = clientMatches(q);
  return `<div class="w-head"><div><h1 class="w-title">Clients</h1><p class="w-sub">${plural(activeClients().length, 'client')} in the register</p></div>
    <div class="w-actions"><div class="search sm">${icon('search', 16)}<label class="sr" for="web-search">Search clients</label><input id="web-search" data-live="clientQuery" value="${esc(S.ui.clientQuery)}" placeholder="Name or phone"></div>
    <button type="button" class="primary sm" data-a="go" data-to="addClient"${off()}>${icon('plus', 16, 2.2)} Add client</button></div></div>
    <div class="table-wrap"><table class="wtable"><thead><tr><th scope="col">Name</th><th scope="col">Mobile</th><th scope="col">Tags</th><th scope="col">In work</th><th scope="col">Body measurements</th><th scope="col" class="num">Balance due</th></tr></thead>
    <tbody>${list.map(c => { const os = orders.filter(o => o.client === c.id); const bal = [...new Set(os.map(o => o.inv).filter(Boolean))].reduce((s, id) => s + calc(invoice(id)).bal, 0); return `
      <tr><td><button type="button" class="cell-link" data-a="openClient" data-id="${c.id}">${esc(c.name)}</button></td><td class="mono">${phoneFmt(c.phone)}</td>
      <td><span class="chips">${c.tags.map(t => `<span class="chip ${t.toLowerCase()}">${t}</span>`).join('')}</span></td>
      <td>${os.filter(o => o.stage < DELIVERED && !isCancelled(o)).length}</td><td>${BODY_FIELDS().filter(f => c.body[f.id] !== undefined).length} of ${BODY_FIELDS().length}</td><td class="num mono">${bal ? inr(bal) : '—'}</td></tr>`; }).join('')}</tbody></table></div>`;
};
WP.bills = () => {
  const rows = invoices.map(i => ({ i, k: calc(i), c: invClient(i) }));
  return `<div class="w-head"><div><h1 class="w-title">Bills</h1><p class="w-sub">${inr(rows.reduce((s, r) => s + r.k.bal, 0))} to collect · ${inr(weekly()[0])} collected this week</p></div></div>
    <div class="table-wrap"><table class="wtable"><thead><tr><th scope="col">Invoice</th><th scope="col">Client</th><th scope="col">Orders</th><th scope="col" class="num">Total</th><th scope="col" class="num">Received</th><th scope="col" class="num">Balance</th><th scope="col">Status</th></tr></thead>
    <tbody>${rows.map(({ i, k, c }) => `<tr><td><button type="button" class="cell-link mono" data-a="go" data-to="invoice" data-id="${i.id}">${i.id}</button></td><td>${esc(c.name)}</td><td class="mono small">${i.lines.map(l => l.order.replace('ORD-2025-', '')).join(', ')}</td>
      <td class="num mono">${inr(k.total)}</td><td class="num mono">${inr(k.paid)}</td><td class="num mono">${inr(k.bal)}</td><td>${badge(k.status)}</td></tr>`).join('')}</tbody></table></div>`;
};
WP.analytics = () => `<div class="w-head"><div><h1 class="w-title">Analytics</h1><p class="w-sub">Last 6 weeks · only admins can see this page</p></div></div>${analyticsBody(true)}`;
WP.chats = () => `<div class="web-msgs">${SC.convos()}</div>`;
WP._oldChats = () => `<div class="w-head"><div><h1 class="w-title">Chats</h1><p class="w-sub">Open a chat on the right. Attach an order to talk about it.</p></div><div class="w-actions"><button type="button" class="primary sm" data-a="newChat">${icon('plus', 16, 2.2)} New chat</button></div></div>
  <div class="table-wrap"><div class="ledger pad-x">${convos.filter(c => c.members.includes(S.user)).map(c => { const last = c.msgs.at(-1), un = c.unread[S.user] || 0; return `<button type="button" class="convo" data-a="go" data-to="thread" data-id="${c.id}">${convoAv(c)}
    <span class="convo-main"><strong>${esc(convoName(c))}</strong><small>${last ? esc(msgPreview(last)) : 'No messages yet'}</small></span><span class="convo-side"><small>${last?.t || ''}</small>${un ? `<span class="count">${un}</span>` : ''}</span></button>`; }).join('')}</div></div>`;
WP.team = () => `<div class="w-head"><div><h1 class="w-title">Team</h1><p class="w-sub">Roles first, then people</p></div>
  <div class="w-actions"><button type="button" class="ghost sm" data-a="go" data-to="setRoles">Roles</button><button type="button" class="primary sm" data-a="addMember"${off()}>${icon('plus', 16, 2.2)} Add member</button></div></div>
  <div class="table-wrap"><table class="wtable"><thead><tr><th scope="col">Name</th><th scope="col">Role</th><th scope="col">Stage changes</th><th scope="col">Mobile</th><th scope="col">In work</th><th scope="col">Status</th></tr></thead>
  <tbody>${staff.map(s => `<tr><td><button type="button" class="cell-link" data-a="go" data-to="staffEdit" data-id="${s.id}">${esc(s.name)}</button></td><td><button type="button" class="cell-link plain" data-a="go" data-to="roleEdit" data-id="${s.role}"><span class="role-dot sm" style="background:${roleOf(s).color}"></span>${roleOf(s).name}</button></td>
    <td>${MODES.find(m => m[0] === stageMode(s))[1]}</td><td class="mono">${phoneFmt(s.phone)}</td><td>${orders.filter(o => o.stage < DELIVERED && !isCancelled(o) && o.tailors.includes(s.id)).length || '—'}</td><td>${s.locked ? '<span class="badge late">Locked</span>' : s.active ? '<span class="badge paid">Active</span>' : '<span class="badge pending">Inactive</span>'}</td></tr>`).join('')}</tbody></table></div>`;
WP.settings = () => `<div class="w-head"><div><h1 class="w-title">Settings</h1><p class="w-sub">${esc(biz.name)} · @${esc(biz.username)}</p></div></div>
  <div class="tiles wide">${[['setBusiness', 'store', 'Business profile', 'Invoice details, GST, UPI'], ['setRoles', 'shield', 'Roles and permissions', `${roles.length} roles`], ['setTemplates', 'tape', 'Measurement sheets', `${templates.length} sheets`], ['fieldLib', 'clients', 'Field library', `${FIELD_LIBRARY.length} fields`], ['setTags', 'tag', 'Order tags', `${tags.length} tags`], ['setWhatsApp', 'whatsapp', 'WhatsApp messages', 'What clients receive'], ['setIntegrations', 'plug', 'Integrations', 'Razorpay, Shiprocket, WhatsApp'], ['setNotify', 'bell', 'Alert settings', 'Who hears about what'], ['plan', 'crown', 'Plan', biz.plan === 'free_trial' ? `Trial · day ${S.trialDay}` : 'Active plan']].map(([to, ic, t, s]) => `<button type="button" class="tile" data-a="go" data-to="${to}">${icon(ic, 22)}<strong>${t}</strong><span>${s}</span></button>`).join('')}</div>`;

function renderWeb() {
  const web = $('#web');
  if (!isAdmin()) {
    web.innerHTML = `<div class="w-blocked" role="alert"><div class="blocked-card">${icon('lock', 34, 1.8)}
      <span class="mono muted">Error 403 · admin only</span><h1 tabindex="-1" data-focus>The web dashboard is for admins</h1>
      <p>You’re signed in as ${esc(me().name)} (${roleOf().name}). Your orders and chats are in the AlterNote app on your phone.</p>
      <button type="button" class="primary" data-a="device" data-v="phone">Open the phone app</button></div></div>`;
    return;
  }
  const page = S.webPage, d = S.drawer;
  web.innerHTML = `<div class="w-shell">
    <aside class="w-side"><div class="w-brand">${star(24, 'var(--hero-rose)')}<span class="wordmark">AlterNote</span></div>
      <nav aria-label="Dashboard"><ul>${WEB_NAV.map(([id, ic, l]) => `<li><button type="button" data-a="webPage" data-v="${id}" ${page === id ? 'aria-current="page"' : ''}>${icon(ic, 18)} ${l}</button></li>`).join('')}</ul></nav>
      <div class="w-me">${av(me(), 34)}<span><strong>${esc(me().name)}</strong><small>Admin · ${esc(biz.name)}</small></span></div></aside>
    <main class="w-main" id="w-main" tabindex="-1">${trialBanner()}${WP[page]()}</main>
    ${d.screen ? `<aside class="w-drawer" aria-label="Details"><button type="button" class="w-close" data-a="closeDrawer" aria-label="Close panel">${icon('close', 18, 2)}</button><div class="screen" id="drawer-screen">${SC[d.screen]()}</div></aside>` : ''}
    <div id="web-overlay"></div><div id="web-toast" role="status" aria-live="polite"></div>
  </div>`;
}

function fitWeb() {
  const wrap = $('#web-wrap'), web = $('#web');
  if (!wrap || S.device !== 'web') return;
  const scale = Math.min(1, wrap.clientWidth / 1280);
  web.style.transform = `scale(${scale})`;
  wrap.style.height = 800 * scale + 'px';
}
