/* ── Studio hub (admin) ── */
SC.studio = () => {
  const tiles = (list) => `<div class="tiles">${list.map(([to, ic, t, s]) => `<button type="button" class="tile" data-a="go" data-to="${to}">${icon(ic, 22)}<strong>${t}</strong><span>${s}</span></button>`).join('')}</div>`;
  const locked = staff.filter(s => s.locked).length;
  return `${rootBar()}${trialBanner()}
    <h2 class="page-title" tabindex="-1" data-focus>Studio</h2>
    <p class="page-sub">${esc(biz.name)} · @${esc(biz.username)}</p>
    <h3 class="group-label">Run the boutique</h3>
    ${tiles([['workshop', 'workshop', 'Workshop', 'Who is making what'], ['analytics', 'chart', 'Analytics', 'Revenue and turnaround'], ['convos', 'chat', 'Messages', unreadCount() ? `${unreadCount()} unread` : 'Team messages'], ['notifications', 'bell', 'Alerts', `${notifications().length} active`]])}
    <h3 class="group-label">Set up</h3>
    ${tiles([['setRoles', 'shield', 'Roles', `${roles.length} roles`], ['setStaff', 'team', 'Team', locked ? `${locked} locked profile` : `${staff.filter(s => s.active).length} active`], ['setTemplates', 'tape', 'Measurement sheets', `${templates.length} sheets`], ['fieldLib', 'clients', 'Field library', `${FIELD_LIBRARY.length} fields`], ['setTags', 'tag', 'Order tags', `${tags.length} tags`], ['setBusiness', 'store', 'Business profile', 'Invoice details, GST'], ['setWhatsApp', 'whatsapp', 'WhatsApp messages', 'What clients receive'], ['setIntegrations', 'plug', 'Integrations', Object.values(biz.integrations).filter(Boolean).length + ' connected'], ['plan', 'crown', 'Plan', biz.plan === 'free_trial' ? `Trial · day ${S.trialDay}` : PLANS.find(p => p.id === biz.plan).name], ['setNotify', 'bell', 'Alert settings', 'Who hears about what']])}`;
};

/* ── Workshop ── */
SC.workshop = () => {
  const people = isWorkshop() ? [me()] : workshopStaff();
  const active = visibleOrders().filter(o => o.stage < DELIVERED && !isCancelled(o));
  const top = !N().stack.length ? `${rootBar()}${trialBanner()}` : `<div class="topbar">${backBtn()}</div>`;
  return `${top}
    <h2 class="page-title" tabindex="-1" data-focus>${isWorkshop() ? 'My bench' : 'Workshop'}</h2>
    <p class="page-sub">${isWorkshop() ? 'Everything assigned to you, nearest delivery first' : 'Who is working on what, by delivery date'}</p>
    ${people.map(s => {
      const mine = active.filter(o => o.tailors.includes(s.id)).sort((a, b) => daysLeft(a) - daysLeft(b));
      return `<div class="bench">
        <div class="bench-head">${av(s, 40)}<div><strong>${esc(s.name)}</strong><span>${roleOf(s).name} · ${plural(mine.length, 'piece')} on the bench</span></div></div>
        <div class="load" aria-hidden="true">${Array.from({ length: 6 }, (_, i) => `<i class="${i < mine.length ? (mine[i].tags.includes('Rush') ? 'on rush' : 'on') : ''}"></i>`).join('')}</div>
        <div class="bench-list">${mine.map(o => `<button type="button" data-a="open" data-id="${o.id}"><span>${esc(clientLabel(client(o.client)))} · ${esc(o.title)}<br><span class="mono muted small">${o.id} · ${STAGES[o.stage]}${o.pending ? ' · waiting' : ''}</span></span><span class="${daysLeft(o) < 0 ? 'late-text' : ''}">${inWords(daysLeft(o))}</span></button>`).join('') || '<p class="muted small">Nothing assigned.</p>'}</div>
      </div>`;
    }).join('')}`;
};

/* ── Analytics (admin only) ── */
function barChart(vals, labels) {
  const W = 320, H = 180, L = 40, B = 26, T = 18;
  const max = Math.ceil(Math.max(...vals) / 20000) * 20000;
  const bw = (W - L - 8) / vals.length;
  const y = (v) => H - B - (v / max) * (H - B - T);
  const ticks = [0, max / 2, max];
  return `<svg class="chart" viewBox="0 0 ${W} ${H}" role="img" aria-label="Collected per week: ${vals.map((v, i) => `${labels[i]} ${inr(v)}`).join(', ')}">
    ${ticks.map(t => `<line class="grid" x1="${L}" x2="${W}" y1="${y(t)}" y2="${y(t)}"/><text class="axis" x="${L - 6}" y="${y(t) + 4}" text-anchor="end">${inrShort(t)}</text>`).join('')}
    ${vals.map((v, i) => { const x = L + i * bw + 6, h = H - B - y(v), last = i === vals.length - 1; return `
      <rect class="${last ? 'bar now' : 'bar'}" x="${x}" y="${y(v)}" width="${bw - 12}" height="${Math.max(h, 1)}" rx="3"/>
      <text class="bar-val${last ? ' now' : ''}" x="${x + (bw - 12) / 2}" y="${y(v) - 5}" text-anchor="middle">${inrShort(v)}</text>
      <text class="axis${last ? ' now' : ''}" x="${x + (bw - 12) / 2}" y="${H - 8}" text-anchor="middle">${labels[i]}</text>`; }).join('')}
  </svg>`;
}
function analyticsBody(wide = false) {
  const wk = weekly().slice().reverse();
  const labels = ['17 Mar', '24 Mar', '31 Mar', '7 Apr', '14 Apr', 'This wk'];
  const collected = wk.reduce((a, b) => a + b, 0);
  const toCollect = invoices.reduce((s, i) => s + calc(i).bal, 0);
  const alts = orders.filter(o => o.type === 'alteration').length;
  const placed = ORDERS_PLACED_6W + orders.filter(o => o.at === '24 Apr').length;
  const live = orders.filter(o => !isCancelled(o));
  const top = activeClients().map(c => ({ c, v: c.lifetime })).sort((a, b) => b.v - a.v).slice(0, 4);
  const topMax = top[0].v;
  return `
    <div class="kpis${wide ? ' four' : ''}">
      <div class="kpi"><small>Collected, 6 weeks</small><b class="mono">${inrShort(collected)}</b><span>After refunds</span></div>
      <div class="kpi"><small>To collect</small><b class="mono">${inrShort(toCollect)}</b><span>Open balances</span></div>
      <div class="kpi"><small>Orders placed</small><b class="mono">${placed}</b><span>Including ${plural(alts, 'alteration')}</span></div>
      <div class="kpi"><small>Average turnaround</small><b class="mono">9.5 days</b><span>Received to delivered</span></div>
    </div>
    <div class="${wide ? 'grid2' : ''}">
      ${sec('Collected per week', barChart(wk, labels), '<span class="muted small" style="text-transform:none;letter-spacing:0">Last 6 weeks</span>')}
      ${sec('In work by stage', `<div class="stage-counts">${STAGES.slice(0, DELIVERED).map((s, i) => `<div><b class="mono">${live.filter(o => o.stage === i).length}</b><span>${s}</span><small>${live.filter(o => o.stage === i && o.type === 'alteration').length} alteration</small></div>`).join('')}</div>`)}
      ${sec('Top clients', `<div class="hbars">${top.map(({ c, v }) => `<div class="hbar"><span>${esc(c.name)}</span><i style="--w:${(v / topMax) * 100}%"></i><b class="mono">${inrShort(v)}</b></div>`).join('')}</div>`, '<span class="muted small" style="text-transform:none;letter-spacing:0">Billed to date</span>')}
      ${sec('Orders and alterations', `<div class="pay-row"><span>Orders in work</span><b class="mono">${live.filter(o => o.type === 'order' && o.stage < DELIVERED).length}</b></div><div class="pay-row"><span>Alterations in work</span><b class="mono">${live.filter(o => o.type === 'alteration' && o.stage < DELIVERED).length}</b></div><div class="pay-row"><span>Cancelled</span><b class="mono">${orders.filter(isCancelled).length}</b></div>`)}
    </div>
`;
}
SC.analytics = () => `${head('Analytics', { sub: 'Only admins can see revenue and analytics. A weekly summary is sent every Monday.' })}${analyticsBody()}`;

/* ── Chats ── */
const convoName = (c) => c.group ? c.name : person(c.members.find(m => m !== S.user)).name;
const convoAv = (c) => c.group ? `<span class="av group" style="width:44px;height:44px" aria-hidden="true">${icon('team', 20)}</span>` : av(person(c.members.find(m => m !== S.user)), 44);
const msgPreview = (m) => m.kind === 'voice' ? 'Voice message' : m.kind === 'photo' ? 'Photo' : m.kind === 'doc' ? 'Document' : m.kind === 'order' ? `Order ${m.order}${m.text ? ': ' + m.text : ''}` : m.text;
SC.convos = () => {
  const tab = S.ui.msgTab || 'chats';
  const chatUn = convos.filter(c => c.members.includes(S.user)).reduce((s, c) => s + (c.unread[S.user] || 0), 0), ordUn = orderUnread();
  let body;
  if (tab === 'chats') {
    const list = convos.filter(c => c.members.includes(S.user)).sort((a, b) => (b.fixed ? 1 : 0) - (a.fixed ? 1 : 0));
    body = list.map(c => {
      const last = c.msgs.at(-1), un = c.unread[S.user] || 0;
      return `<button type="button" class="convo" data-a="go" data-to="thread" data-id="${c.id}">${convoAv(c)}
        <span class="convo-main"><strong>${esc(convoName(c))}${c.fixed ? ' <span class="zone full">Everyone</span>' : ''}</strong><small>${last ? `${last.from === S.user ? 'You' : esc(firstName(person(last.from).name))}: ${esc(msgPreview(last))}` : 'No messages yet'}</small></span>
        <span class="convo-side"><small>${last?.t || ''}</small>${un ? `<span class="count" aria-label="${un} unread">${un}</span>` : ''}</span></button>`;
    }).join('');
  } else {
    const list = orderChatList().sort((a, b) => daysLeft(a) - daysLeft(b));
    body = list.map(o => {
      const ch = orderChats[o.id], last = ch.msgs.at(-1), un = ch.unread[S.user] || 0;
      return `<button type="button" class="convo" data-a="go" data-to="thread" data-id="order:${o.id}"><span class="av ordav" aria-hidden="true">${icon('tag', 20)}</span>
        <span class="convo-main"><strong>${esc(clientLabel(client(o.client)))} · ${esc(o.title)}</strong><small><span class="mono">${o.id}</span> · ${STAGES[o.stage]} · ${last.from === S.user ? 'You' : esc(firstName(person(last.from).name))}: ${esc(msgPreview(last))}</small></span>
        <span class="convo-side"><small>${last.t}</small>${un ? `<span class="count" aria-label="${un} unread">${un}</span>` : ''}</span></button>`;
    }).join('') || '<div class="empty" style="margin:16px 0">No order chats yet. Open an order and write in its chat to start one.</div>';
  }
  return `${head('Messages', { sub: tab === 'chats' ? 'Talk to your team. Attach an order to talk about it.' : 'One chat per order, for everyone on it. Closes when the order is completed.', right: tab === 'chats' ? `<button type="button" class="pill-btn" data-a="newChat">${icon('plus', 16, 2.2)} New chat</button>` : '' })}
    <div class="tabs" role="tablist" aria-label="Messages"><button type="button" role="tab" aria-selected="${tab === 'chats'}" data-a="msgTab" data-v="chats">Chats${chatUn ? ` <span class="count sm">${chatUn}</span>` : ''}</button><button type="button" role="tab" aria-selected="${tab === 'orders'}" data-a="msgTab" data-v="orders">Order messages${ordUn ? ` <span class="count sm">${ordUn}</span>` : ''}</button></div>
    <div class="ledger">${body}</div>`;
};
const waveBars = (seed, n = 26) => Array.from({ length: n }, (_, i) => `<i style="height:${30 + ((seed * 7 + i * 13) % 60)}%"></i>`).join('');
function bubbleBody(m, i, cid = '') {
  if (m.kind === 'order') {
    const o = order(m.order);
    if (!o) return esc(m.text || '');
    return `<button type="button" class="mini-tag" data-a="chatOrder" data-id="${o.id}" aria-label="Open order ${o.id}"><span class="hole"></span><span class="mono">${o.id}</span>
      <strong>${esc(seesOrder(o) ? clientLabel(client(o.client)) : 'Order')}</strong><span>${esc(o.title)}</span>${isCancelled(o) ? '<span class="track-label">Cancelled</span>' : track(o)}</button>${m.text ? `<span class="msg-text">${esc(m.text)}</span>` : ''}`;
  }
  const key = cid + ':' + i;
  if (m.kind === 'voice') return `<span class="voice"><button type="button" class="vplay" data-a="playVoice" data-i="${key}" aria-label="Play voice message, ${m.dur} seconds">${icon(S.ui.playing === key ? 'pause' : 'play', 16, 2)}</button><span class="wave${S.ui.playing === key ? ' playing' : ''}" aria-hidden="true">${waveBars(m.dur)}</span><span class="mono small">0:${String(m.dur).padStart(2, '0')}</span></span>`;
  if (m.kind === 'photo') return `${m.src ? `<img class="msg-photo" src="${m.src}" alt="Photo from ${esc(firstName(person(m.from).name))}">` : '<span class="ref-swatch s1 msg-photo" role="img" aria-label="Photo"></span>'}${m.text ? `<span class="msg-text">${esc(m.text)}</span>` : ''}`;
  if (m.kind === 'doc') return `<span class="doc-row">${icon('file', 20)}<span><b>${esc(m.name)}</b><small>Document</small></span></span>`;
  return esc(m.text);
}
/* A thread is either a team chat (convos) or an order chat (id "order:ORD-…"). */
function chatRef(id) {
  if (id.startsWith('order:')) {
    const o = order(id.slice(6));
    return { id, o, chat: orderChat(o.id), group: true, open: orderChatOpen(o), name: `${clientLabel(client(o.client))} · ${o.title}`,
      sub: [...new Set([...o.tailors, assignedApprover(o)?.id, ...admins().map(s => s.id)].filter(Boolean))].map(x => firstName(person(x).name)).join(', ') };
  }
  const c = convos.find(x => x.id === id);
  const other = c.group ? null : person(c.members.find(m => m !== S.user));
  return { id, c, chat: c, group: c.group, open: true, name: convoName(c), sub: c.group ? c.members.map(m => firstName(person(m).name)).join(', ') : roleOf(other).name };
}
SC.thread = () => {
  const r = chatRef(N().p.id), ch = r.chat;
  const rec = S.rec && S.rec.convo === r.id;
  return `<div class="topbar">${backBtn(r.o ? 'Back' : 'Messages')}${r.o ? `<button type="button" class="pill-btn" data-a="open" data-id="${r.o.id}">${icon('tag', 16)} Open order</button>` : `<span class="top-actions"><button type="button" class="iconbtn" data-a="call" data-v="voice" aria-label="Voice call ${esc(r.name)}">${icon('phone', 20)}</button></span>`}</div>
    <div class="thread-head">${r.o ? `<span class="av ordav" aria-hidden="true">${icon('tag', 20)}</span>` : convoAv(r.c)}<div><h2 class="thread-title" tabindex="-1" data-focus>${esc(r.name)}</h2><small>${r.o ? `<span class="mono">${r.o.id}</span> · ${STAGES[r.o.stage]} · ` : ''}${esc(r.sub)}</small></div></div>
    <div class="msgs thread">${ch.msgs.map((m, i) => `<div class="msg ${m.from === S.user ? 'me' : 'them'} k-${m.kind}">${r.group && m.from !== S.user ? `<b class="who">${esc(firstName(person(m.from).name))}</b>` : ''}${bubbleBody(m, i, r.id)}<small>${m.t}</small></div>`).join('') || `<p class="muted center">${r.o ? 'Talk about this order here. Everyone on it can read along.' : 'Say hello, or attach an order to talk about it.'}</p>`}</div>
    ${!r.open ? `<div class="composer sticky closed-note">${icon('lock', 16, 2)} This order is ${isCancelled(r.o) ? 'cancelled' : 'completed'}, so its chat is read only.</div>`
    : rec ? `<div class="composer sticky recording" role="group" aria-label="Recording a voice message">
        <span class="rec-dot" aria-hidden="true"></span><span class="mono" id="rec-timer">0:00</span><span class="wave live" aria-hidden="true">${waveBars(3, 18)}</span>
        <button type="button" class="iconbtn sm" data-a="recCancel" aria-label="Discard recording">${icon('trash', 16)}</button>
        <button type="button" class="send-btn" data-a="recSend" aria-label="Send voice message">${icon('send', 18, 2)}</button></div>`
    : `<form class="composer sticky wa-style" data-form="thread">
        <button type="button" class="comp-btn" data-a="sheet" data-s="attach" aria-label="Attach a file${r.o ? '' : ' or an order'}">${icon('plus', 22, 2)}</button>
        <label class="sr" for="thread-input">Message ${esc(r.name)}</label><input id="thread-input" autocomplete="off" placeholder="Message">
        <label class="comp-btn cam" for="cam-file" aria-label="Take a photo">${icon('camera', 20)}</label><input type="file" id="cam-file" class="sr" accept="image/*" capture="environment" data-a-change="chatPhoto">
        <button type="button" class="comp-btn mic" data-a="recStart" aria-label="Record a voice message">${icon('mic', 20)}</button>
        <button type="submit" class="send-btn" aria-label="Send message">${icon('send', 18, 2)}</button></form>`}`;
};
SC.newChat = () => {
  const d = S.d.nc;
  return `${head('New chat', { sub: 'Only people on your team can be added.' })}
    <form class="pad" data-form="newChat" novalidate>
      ${searchPick({ id: 'nc', label: 'People', model: 'd.nc.members', items: staff.filter(s => s.active && s.id !== S.user).map(s => ({ v: s.id, label: s.name, sub: roleOf(s).name })), value: d.members, multi: true })}
      ${d.members.length > 1 ? input({ id: 'nc-name', label: 'Group name', model: 'd.nc.name', value: d.name, req: true, ph: 'For example, Bridal team' }) : ''}
      <button type="submit" class="primary">${d.members.length > 1 ? 'Create group' : 'Open chat'}</button>
    </form>`;
};

/* ── Settings ── */
SC.setBusiness = () => {
  const d = S.d.bs;
  return `${head('Business profile', { sub: 'Shown on invoices and payment messages.' })}
    <form class="pad" data-form="business" novalidate>
      ${input({ id: 'bs-name', label: 'Boutique name', model: 'd.bs.name', value: d.name, req: true })}
      ${input({ id: 'bs-user', label: 'Boutique code', value: biz.username, prefix: '@', ro: true, req: true, hint: 'Used in invite links. Your team signs in with their own number.' })}
      ${input({ id: 'bs-city', label: 'City', model: 'd.bs.city', value: d.city, req: true })}
      ${input({ id: 'bs-phone', label: 'Business mobile', model: 'd.bs.phone', value: d.phone, req: true, prefix: '+91', im: 'numeric', max: 10 })}
      ${input({ id: 'bs-email', label: 'Email', model: 'd.bs.email', value: d.email, req: true, type: 'email' })}
      ${input({ id: 'bs-gstin', label: 'GSTIN (optional)', model: 'd.bs.gstin', value: d.gstin, max: 15, hint: 'Only if you charge GST. Each bill has its own GST switch.' })}
      ${input({ id: 'bs-upi', label: 'UPI ID', model: 'd.bs.upi', value: d.upi, req: true, hint: 'Used for QR codes in payment messages.' })}
      ${input({ id: 'bs-address', label: 'Address', model: 'd.bs.address', value: d.address, type: 'textarea', req: true })}
      ${pick('Measurements in', 'biz.unit', [['in', 'Inches'], ['cm', 'Centimetres']], biz.unit)}
      ${pick('WhatsApp language for new clients', 'biz.waLang', [['en', 'English'], ['hi', 'Hindi']], biz.waLang)}
      ${pick('Default GST rate', 'd.bs.gst', [['0', '0%'], ['5', '5%'], ['12', '12%'], ['18', '18%']], d.gst)}
      ${toggle('bs-names', 'Tailors see client first names', 'Off shows tailors the order number only. Surnames are always hidden.', d.names, 'bsNames')}
      <button type="submit" class="primary"${off()}>Save business profile</button>
    </form>`;
};

const rolesNeedReview = () => !biz.rolesReviewed || roles.filter(r => r.id !== 'admin').length === 0;
SC.setStaff = () => `${head('Team', { sub: 'Each person signs in with their own mobile number and password.', right: `<button type="button" class="pill-btn" data-a="addMember"${off()}>${icon('plus', 16, 2.2)} Add</button>` })}
  ${rolesNeedReview() ? `<div class="banner soon" role="note">${icon('shield', 16, 2)}<span>Define roles first, so each person gets the right access. <button type="button" class="linkish" data-a="go" data-to="setRoles">Review roles</button></span></div>` : ''}
  <div class="ledger">${staff.map(s => `<button type="button" class="convo" data-a="go" data-to="staffEdit" data-id="${s.id}">${av(s, 44)}
    <span class="convo-main"><strong>${esc(s.name)}</strong><small>${roleOf(s).name} · +91 ${phoneFmt(s.phone)}</small></span>
    <span class="convo-side">${s.locked ? '<span class="badge late">Locked</span>' : !s.active ? '<span class="badge pending">Inactive</span>' : !s.password ? '<span class="badge partially_paid">Invited</span>' : '<span class="badge paid">Active</span>'}</span></button>`).join('')}</div>`;

SC.staffEdit = () => {
  const d = S.d.se, s = d.id ? person(d.id) : null;
  return `${head(s ? esc(s.name) : 'Add team member', { sub: s ? (s.owner ? 'Owner · Admin' : roleOf(s).name + (s.password ? '' : ' · invited, not signed in yet')) : 'They sign in with this number and the temporary password, then set their own.' })}
    ${s?.locked ? `<div class="banner late" role="alert">${icon('lock', 16, 2)}<span>Locked after five wrong passwords. <button type="button" class="linkish" data-a="unlock" data-id="${s.id}"${off()}>Unlock</button></span></div>` : ''}
    <form class="pad" data-form="staff" novalidate>
      ${input({ id: 'se-name', label: 'Name', model: 'd.se.name', value: d.name, req: true })}
      ${input({ id: 'se-phone', label: 'Mobile number', model: 'd.se.phone', value: d.phone, req: true, prefix: '+91', im: 'numeric', max: 10, hint: 'They sign in with this number. Alerts go here on WhatsApp.' })}
      ${s?.owner ? '' : searchPick({ id: 'se-role', label: 'Role', model: 'd.se.role', items: roles.filter(r => r.id !== 'admin' || s?.role === 'admin').map(r => ({ v: r.id, label: r.name, sub: MODES.find(m => m[0] === r.stage)[1] })), value: d.role, ph: 'Search roles' })}
      ${s?.owner ? '' : input({ id: 'se-pin', label: s ? 'New temporary password' : 'Temporary password', model: 'd.se.pin', value: d.pin, req: !s, hint: s ? 'Only if they forgot theirs. They set a new one when they next sign in.' : 'At least 8 characters. They replace it with their own at first sign-in.' })}
      ${s ? '' : toggle('se-invite', 'Send a WhatsApp invite', `A link to download AlterNote, their number and the temporary password go to +91 ${d.phone ? phoneFmt(d.phone) : 'their number'}.`, d.invite !== false, 'seInvite')}
      <button type="submit" class="primary"${off()}>${s ? 'Save' : 'Add to team'}</button>
      ${s && !s.owner ? (s.active ? `<button type="button" class="ghost danger" data-a="sheet" data-s="deactivate"${off()}>Remove from ${esc(biz.name)}</button>` : `<button type="button" class="ghost" data-a="reactivate"${off()}>Add back to the team</button>`) : ''}
    </form>`;
};

function approvalDiagram() {
  const n = approvers().length, active = n === 0 ? 0 : n === 1 ? 1 : 2;
  const row = (y, i, title, nodes) => `<g class="adg-row${i === active ? ' now' : ''}">
    <text class="adg-case" x="8" y="${y - 22}">${title}</text>
    <rect class="adg-box" x="8" y="${y - 12}" width="82" height="30" rx="8"/><text class="adg-t" x="49" y="${y + 7}" text-anchor="middle">Tailor asks</text>
    ${nodes.map(([x, label, sub, hl]) => `<line class="adg-line${hl ? ' hl' : ''}" x1="92" y1="${y + 3}" x2="${x - 4}" y2="${y + 3}" marker-end="url(#adg-arrow)"/>
      <rect class="adg-box${hl ? ' hl' : ''}" x="${x}" y="${y - 12}" width="102" height="30" rx="8"/><text class="adg-t" x="${x + 51}" y="${y + 7}" text-anchor="middle">${label}</text>
      ${sub ? `<text class="adg-sub" x="${x + 51}" y="${y + 32}" text-anchor="middle">${sub}</text>` : ''}`).join('')}</g>`;
  return `<figure class="adg"><svg viewBox="0 0 330 250" role="img" aria-label="How approval requests reach people. With no approver, requests go to Admin. With one approver, they go to that person and Admin sees everything. With two or more, each order names its approver and requests go to that person and Admin.">
    <defs><marker id="adg-arrow" viewBox="0 0 8 8" refX="7" refY="4" markerWidth="7" markerHeight="7" orient="auto"><path d="M0 0 8 4 0 8z" fill="currentColor"/></marker></defs>
    ${row(42, 0, 'No approver', [[214, 'Admin', 'decides', true]])}
    ${row(122, 1, 'One approver', [[214, 'That approver', 'assigned to every order', true]])}
    ${row(202, 2, 'Two or more approvers', [[214, 'Order’s approver', 'picked on each order', true]])}
    <text class="adg-sub" x="322" y="245" text-anchor="end">Admin sees every request in all three.</text>
  </svg><figcaption>Right now: ${n === 0 ? 'no one besides Admin can approve, so requests come to Admin.' : n === 1 ? `${esc(approvers()[0].name)} is the only approver, so every order goes to them automatically.` : `${n} people can approve, so every order needs one of them assigned.`}</figcaption></figure>`;
}
SC.setRoles = () => `${head('Roles', { sub: 'Decide what each role can see and change. Changes reach signed-in staff within a minute.', right: `<button type="button" class="pill-btn" data-a="go" data-to="roleEdit"${off()}>${icon('plus', 16, 2.2)} New role</button>` })}
  <div class="ledger">${roles.map(r => { const n = staff.filter(s => s.role === r.id && s.active).length; return `<button type="button" class="convo" data-a="go" data-to="roleEdit" data-id="${r.id}">
    <span class="role-dot" style="background:${r.color}" aria-hidden="true"></span>
    <span class="convo-main"><strong>${esc(r.name)}</strong><small>${r.id === 'admin' ? 'Full access, every alert' : `${r.perms.includes('orders.approve') ? 'Approves requests · ' : ''}Stage: ${MODES.find(x => x[0] === r.stage)[1].toLowerCase()}`} · ${plural(n, 'person', 'people')}</small></span>${icon('chev', 16)}</button>`; }).join('')}</div>
  ${sec('How approvals reach people', `${approvalDiagram()}
    <p class="hint">An approver is anyone whose role has “Approve requests from the team”, whatever the role is called. Approvers also get the order’s new-order, 48-hour, cancellation and stage alerts.</p>`)}
  <div class="pad"><button type="button" class="primary" data-a="rolesDone">Roles look right</button></div>`;
SC.roleEdit = () => {
  const d = S.d.re, r = d.id ? roles.find(x => x.id === d.id) : null;
  const admin = d.id === 'admin';
  const COLORS = ['#d9385e', '#3b5ba9', '#2f7d5b', '#a8741f', '#8c2f63', '#4a6b78'];
  return `${head(r ? esc(r.name) : 'New role', { sub: admin ? 'Admin always has full access and can’t be removed.' : 'Name it after the job, like Cutter or Receptionist.' })}
    <form class="pad" data-form="role" novalidate>
      ${admin ? '' : input({ id: 're-name', label: 'Role name', model: 'd.re.name', value: d.name, req: true })}
      ${admin ? '' : `<div class="field"><span class="flabel" id="g-re-color">Colour</span><div class="swatches" role="group" aria-labelledby="g-re-color">${COLORS.map(c => `<button type="button" data-a="pick" data-model="d.re.color" data-v="${c}" data-k="rc:${c}" aria-pressed="${d.color === c}" style="background:${c}" aria-label="Colour ${c}"></button>`).join('')}</div></div>`}
      ${admin ? '' : `<div class="perm-group"><h3>Stage changes</h3>${pick('When they change a stage', 'd.re.stage', MODES, d.stage)}<p class="hint">Ask for approval sends the request to the manager. Every client-facing change is confirmed with a WhatsApp preview.</p></div>
        <div class="perm-group"><h3>Cancelling orders</h3>${pick('When they cancel an order', 'd.re.cancel', CANCEL_MODES, d.cancel)}</div>`}
      ${PERMS.map(cat => `<div class="perm-group"><h3>${cat.cat}</h3>${cat.keys.map(([key, label]) => {
        const on = admin || d.perms.includes(key);
        return `<div class="perm${admin ? ' locked' : ''}"><span id="pm-${key.replace('.', '-')}">${label}</span>
          <button type="button" class="switch" role="switch" aria-checked="${on}" aria-labelledby="pm-${key.replace('.', '-')}" data-a="perm" data-v="${key}" data-k="pm:${key}"${admin ? ' disabled' : ''}></button></div>`;
      }).join('')}</div>`).join('')}
      <div class="perm-group finance-lock"><h3>${icon('lock', 14, 2.2)} Finances</h3>
        <div class="perm locked"><span>Revenue, analytics and payouts<small>Admin only</small></span><button type="button" class="switch" role="switch" aria-checked="${admin}" disabled aria-label="Finances"></button></div>
        <p class="lock-note">This permission can’t be given to any role other than Admin. It is fixed for security.</p></div>
      <div class="ferr" id="re-err" role="alert"></div>
      ${admin ? '' : `<button type="submit" class="primary"${off()}>Save role</button>`}
      ${r && !admin ? `<button type="button" class="ghost danger" data-a="deleteRole"${off()}>Remove role</button>` : ''}
    </form>`;
};

SC.setTemplates = () => `${head('Measurement sheets', { sub: 'Garment forms used in orders. Values are saved on each order.', right: `<button type="button" class="pill-btn" data-a="sheet" data-s="addTemplate"${off()}>${icon('plus', 16, 2.2)} Add sheet</button>` })}
  <div class="ledger">${templates.map(t => `<button type="button" class="row" data-a="go" data-to="tplEdit" data-id="${t.id}"><strong>${esc(t.name)}</strong><span class="muted small">${t.fields.map(f => field(f)?.label).filter(Boolean).join(', ') || 'No fields yet'}</span><span class="right">${plural(t.fields.length, 'field')}</span></button>`).join('')}</div>`;

SC.tplEdit = () => {
  const d = S.d.te;
  const q = (S.ui.pq.tplField || '').trim().toLowerCase();
  const avail = FIELD_LIBRARY.filter(f => !d.fields.includes(f.id) && (!q || f.label.toLowerCase().includes(q))).slice(0, 8);
  const exact = FIELD_LIBRARY.some(f => f.label.toLowerCase() === q);
  return `${head(d.isNew ? 'New measurement sheet' : esc(d.name), { sub: 'Removing a field hides it from new orders. Values already saved are kept.' })}
    <form class="pad" data-form="template" novalidate>
      ${input({ id: 'te-name', label: 'Sheet name', model: 'd.te.name', value: d.name, req: true })}
      <div class="field"><span class="flabel">Fields (${d.fields.length})</span>
        <ul class="tpl-fields">${d.fields.map((fid, i) => { const f = field(fid); return `<li><span>${esc(f?.label || fid)}</span>${f ? zoneTag(f) : ''}<button type="button" class="iconbtn sm" data-a="tfRemove" data-i="${i}" aria-label="Remove ${esc(f?.label || fid)}">${icon('close', 14, 2.2)}</button></li>`; }).join('') || '<li class="muted">No fields yet. Add them from the library below.</li>'}</ul></div>
      <div class="field sp"><label for="sp-tplField">Add a field</label>
        <div class="search sp-box">${icon('search', 16)}<input id="sp-tplField" data-live="pq.tplField" value="${esc(S.ui.pq.tplField || '')}" placeholder="Search the field library" autocomplete="off"></div>
        <div class="sp-list">${avail.map(f => `<button type="button" data-a="tfAdd" data-v="${f.id}" data-k="tf:${f.id}"><span>${esc(f.label)}<small>${ZONES[f.zone]} · ${f.kind === 'body' ? 'body measurement' : 'garment only'}</small></span>${icon('plus', 16, 2)}</button>`).join('')}
          ${q && !exact ? `<button type="button" class="sp-add" data-a="tfCreate">${icon('plus', 16, 2.2)} Create field “${esc(S.ui.pq.tplField)}”</button>` : ''}</div></div>
      <div class="ferr" id="te-err" role="alert"></div>
      <button type="submit" class="primary"${off()}>Save sheet</button>
      ${!d.isNew ? `<button type="button" class="ghost danger" data-a="removeTemplate"${off()}>Remove sheet</button>` : ''}
    </form>`;
};

SC.fieldLib = () => `${head('Field library', { sub: 'Every measurement your sheets can use. Body measurements are saved on the client; garment fields only on orders.', right: `<button type="button" class="pill-btn" data-a="editField"${off()}>${icon('plus', 16, 2.2)} New field</button>` })}
  ${Object.entries(ZONES).map(([z, label]) => `<h3 class="group-label">${label}</h3><div class="ledger">${FIELD_LIBRARY.filter(f => f.zone === z).map(f => `<button type="button" class="row" data-a="editField" data-id="${f.id}"><strong class="row-small">${esc(f.label)}</strong><span class="muted small">${f.kind === 'body' ? 'Body measurement' : 'Garment only'}${f.type === 'select' ? ' · choice' : ` · ${f.unit || 'text'}`}</span><span class="right">${plural(templates.filter(t => t.fields.includes(f.id)).length, 'sheet')}</span></button>`).join('')}</div>`).join('')}`;

SC.setTags = () => `${head('Order tags', { sub: 'Tags mark orders on the tag and help you filter. AlterNote starts you with Rush, Bridal and VIP.' })}
  <form class="pad" data-form="tags" novalidate>
    <ul class="tag-edit">${tags.map((t, i) => `<li><label class="sr" for="tg-${i}">Tag ${i + 1}</label><input id="tg-${i}" data-model="d.tg.${i}" value="${esc(S.d.tg?.[i] ?? t)}"><button type="button" class="iconbtn sm" data-a="tagRemove" data-i="${i}" aria-label="Remove ${esc(t)}">${icon('trash', 16)}</button></li>`).join('')}</ul>
    <div class="blank-row"><label class="sr" for="tg-new">New tag</label><input id="tg-new" data-model="d.tgNew" value="${esc(S.d.tgNew || '')}" placeholder="New tag, for example Trial pending"><button type="button" class="ghost sm" data-a="tagAdd">${icon('plus', 16, 2.2)} Add</button></div>
    <div class="ferr" id="tg-err" role="alert"></div>
    <button type="submit" class="primary"${off()}>Save tags</button>
  </form>`;

SC.setIntegrations = () => {
  const card = (k, ic, name, body, state) => `<div class="int-card"><div class="int-top">${icon(ic, 22)}<strong>${name}</strong>${state ? '<span class="badge paid">Connected</span>' : '<span class="badge pending">Not connected</span>'}</div><p>${body}</p>
    <button type="button" class="${state ? 'ghost' : 'primary'} sm" data-a="integration" data-v="${k}"${off()}>${state ? 'Disconnect' : 'Connect'}</button></div>`;
  return `${head('Integrations', { sub: 'Connect the services you already use. Details for payouts and settlements come later.' })}
    <div class="pad">
      ${card('razorpay', 'link', 'Razorpay', 'Send payment links from invoices. Payments mark the invoice paid by themselves.', biz.integrations.razorpay)}
      ${card('shiprocket', 'truck', 'Shiprocket', 'Ship finished orders to clients from the order page and share tracking on WhatsApp.', biz.integrations.shiprocket)}
      ${card('whatsapp', 'whatsapp', 'WhatsApp Business', `Sends order updates, payment messages and invoices from +91 ${phoneFmt(biz.phone)}.`, biz.integrations.whatsapp)}
    </div>`;
};

SC.setWhatsApp = () => {
  const o = order('ORD-2025-0089-1'), inv = invoice('INV-2025-0041');
  const sample = (k) => fillMsg(waTemplates[k].text, ['paymentDue', 'finalInvoice'].includes(k) ? null : o, ['paymentDue', 'finalInvoice'].includes(k) ? inv : null);
  const ar = S.ui.arPick;
  return `${head('WhatsApp messages', { sub: 'What clients receive, and when. Tap a message to edit it.' })}
    <h3 class="group-label">Sent to clients</h3>
    <div class="ledger">${Object.entries(waTemplates).map(([k, t]) => `<button type="button" class="note-row info" data-a="editWa" data-v="${k}"><span class="note-dot" aria-hidden="true"></span><span><strong>${t.name}</strong><small>${esc(sample(k)).slice(0, 110)}${sample(k).length > 110 ? '…' : ''}</small></span>${icon('edit', 16)}</button>`).join('')}</div>
    <p class="hint pad">Fitting approved is internal, so it never messages the client.</p>
    <h3 class="group-label">Auto-reply for new numbers</h3>
    <div class="pad"><div class="wa ar-preview" aria-label="Preview of the auto-reply">
      <div class="wa-head">${icon('whatsapp', 18)} <span>Preview · unknown number +91 99000 12345</span></div>
      <div class="wa-bubble in">Hi, do you make lehengas?<small>10:02</small></div>
      <div class="wa-bubble">${esc(fillMsg(autoReply.greet)).replace(/\n/g, '<br>')}<br>${autoReply.options.map((op, i) => `${i + 1}. ${esc(op.label)}`).join('<br>')}<small>10:02 ✓✓</small></div>
      <div class="ar-opts">${autoReply.options.map((op, i) => `<button type="button" data-a="arPick" data-i="${i}" aria-pressed="${ar === i}">${i + 1}. ${esc(op.label)}</button>`).join('')}</div>
      ${ar !== undefined && ar !== null ? `<div class="wa-bubble in">${ar + 1}<small>10:03</small></div><div class="wa-bubble">${esc(fillMsg(autoReply.options[ar].reply)).replace(/\n/g, '<br>')}<small>10:03 ✓✓</small></div>${ar === 2 ? '<p class="hint">Handed to your team. It shows up in Alerts so someone replies.</p>' : ''}` : ''}
    </div>
    <button type="button" class="ghost" data-a="editWa" data-v="ar:greet">${icon('edit', 16)} Edit the auto-reply</button></div>`;
};

SC.plan = () => {
  const annual = S.ui.annual;
  const left = Math.max(0, 14 - S.trialDay);
  return `${head('Plan', { sub: biz.plan === 'free_trial' ? (S.trialDay >= 15 ? 'Your trial has ended. Your data is safe and nothing is deleted.' : `Free trial · ${plural(left, 'day')} left · ends 8 May`) : `You’re on ${PLANS.find(p => p.id === biz.plan).name}.` })}
    <div class="seg-row"><div class="seg sm" role="group" aria-label="Billing period"><button type="button" data-a="annual" data-v="" aria-pressed="${!annual}">Monthly</button><button type="button" data-a="annual" data-v="1" aria-pressed="${!!annual}">Yearly · save 20%</button></div></div>
    <div class="plans">${PLANS.map(p => `<div class="plan${p.pick ? ' pick' : ''}${biz.plan === p.id ? ' current' : ''}">
      ${p.pick ? '<span class="plan-flag">Most boutiques pick this</span>' : ''}
      <div class="plan-top"><strong>${p.name}</strong><span><b class="mono">${inr(annual ? Math.round(p.price * 12 * 0.8) : p.price)}</b>/${annual ? 'year' : 'month'}</span></div>
      <ul>${p.lines.map(l => `<li>${icon('check', 14, 2.4)} ${l}</li>`).join('')}</ul>
      ${biz.plan === p.id ? '<span class="badge paid">Current plan</span>' : `<button type="button" class="${p.pick ? 'primary' : 'ghost'} sm" data-a="choosePlan" data-id="${p.id}">Choose ${p.name}</button>`}
    </div>`).join('')}</div>
    <p class="hint center pad">Need help moving from registers or Excel? White-glove setup is ₹2,500 once.</p>`;
};

const remRow = (k, label, small, opts) => { const r = biz.rem[k], lock = !planAllows('reminders');
  return `${toggle('rem-' + k, label, small, r.on && !lock, 'remOn', `data-v="${k}"${lock ? ' disabled' : ''}`)}${opts && r.on && !lock ? `<div class="pick sm" role="group" aria-label="${esc(label)}: days">${opts.map(d => `<button type="button" data-a="remDays" data-k2="${k}" data-v="${d}" aria-pressed="${r.days === d}">${plural(d, 'day')}</button>`).join('')}</div>` : ''}`; };
SC.setNotify = () => `${head('Alert settings', { sub: 'Who hears about what, and when.' })}
  <h3 class="group-label">Payment reminders to clients</h3>
  <div class="pad">
    ${lockNote('reminders', 'WhatsApp payment reminders')}
    <p class="hint">Sent on WhatsApp with the UPI Pay now link, only while a balance is due. Staff can always send one by hand from the bill.</p>
    ${remRow('fitting', 'When the order is ready for fitting', '“Balance of ₹X is due at delivery.”')}
    ${remRow('before', `${plural(biz.rem.before.days, 'day')} before delivery`, 'If a balance is left.', [1, 2, 3])}
    ${remRow('after1', `${plural(biz.rem.after1.days, 'day')} after delivery`, 'If still unpaid.', [1, 2, 3, 5])}
    ${remRow('after2', `${plural(biz.rem.after2.days, 'day')} after delivery`, 'Last reminder. After this the bill shows as overdue.', [5, 7, 10, 14])}
  </div>
  <h3 class="group-label">Team alerts</h3>
  <div class="pad">
    ${toggle('nt-delivery', 'Delivery due in 48 hours', 'Everyone assigned to the order, their manager and the owner.', biz.notify.delivery, 'notify', 'data-v="delivery"')}
    ${toggle('nt-overdue', 'Overdue orders', 'Flagged at 12:01 AM, then a reminder every 6 hours until done.', biz.notify.overdue, 'notify', 'data-v="overdue"')}
    ${toggle('nt-new', 'New orders and cancellations', 'The assigned tailors, the manager and admins.', biz.notify.newOrder, 'notify', 'data-v="newOrder"')}
    ${toggle('nt-apr', 'Approval requests', 'Managers who can approve, and Admin after 6 hours.', biz.notify.approvals, 'notify', 'data-v="approvals"')}
    ${toggle('nt-payment', 'Payment received', 'Admins, when a payment link or QR is paid.', biz.notify.payment, 'notify', 'data-v="payment"')}
    ${toggle('nt-summary', 'Weekly and monthly summary', 'Revenue, orders and turnaround, sent to admins.', biz.notify.summary, 'notify', 'data-v="summary"')}
    ${toggle('nt-wa', 'Send team alerts on WhatsApp too', 'Push notifications are always on. Chats and missed calls alert in the app.', biz.notify.whatsapp, 'notify', 'data-v="whatsapp"')}
  </div>`;

SC.myProfile = () => {
  const d = S.d.mp;
  return `${head('My profile', { sub: `${roleOf().name} · ${esc(biz.name)}` })}
    <form class="pad" data-form="myProfile" novalidate>
      ${input({ id: 'mp-name', label: 'Name', model: 'd.mp.name', value: d.name, req: true })}
      ${input({ id: 'mp-phone', label: 'Mobile number', model: 'd.mp.phone', value: d.phone, req: true, prefix: '+91', im: 'numeric', max: 10 })}
      ${input({ id: 'mp-cur', label: 'Current PIN', model: 'd.mp.cur', value: '', im: 'numeric', max: 4, type: 'password', hint: 'Only needed to change your PIN.' })}
      ${input({ id: 'mp-new', label: 'New PIN', model: 'd.mp.nw', value: '', im: 'numeric', max: 4, type: 'password' })}
      <div class="field"><span class="flabel" id="g-lang">App language</span><div class="pick" role="group" aria-labelledby="g-lang">${[['en', 'English'], ['hi', 'हिंदी']].map(([v, l]) => `<button type="button" data-a="setLang" data-v="${v}" aria-pressed="${(me().lang || 'en') === v}">${l}</button>`).join('')}</div>
        <div class="hint">Only changes the app on your phone. Hindi keeps common words like Order, Bill and Fitting in English. In the prototype, the main screens are translated.</div></div>
      <button type="submit" class="primary"${off()}>Save profile</button>
    </form>`;
};
