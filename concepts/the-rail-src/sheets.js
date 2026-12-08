/* ── Bottom sheets ── */
const sheetHead = (title, sub) => `<div class="sheet-head"><div><h2 id="sheet-title">${title}</h2>${sub ? `<p class="sub">${sub}</p>` : ''}</div><button type="button" class="close" data-a="closeSheet" aria-label="Close">${icon('close', 18, 2)}</button></div>`;
const SH = {};

SH.account = () => `${sheetHead(esc(me().name), `${roleOf().name} · ${esc(biz.name)}`)}
  <ul class="menu">
    ${isAdmin() ? `<li><button type="button" data-a="go" data-to="studio" data-reset="1"><span>${icon('studio', 18)} Studio</span>${icon('chev', 18)}</button></li>
      <li><button type="button" data-a="go" data-to="setBusiness"><span>${icon('store', 18)} Business profile</span>${icon('chev', 18)}</button></li>
      <li><button type="button" data-a="go" data-to="plan"><span>${icon('crown', 18)} Plan</span>${icon('chev', 18)}</button></li>`
    : ''}
    <li><button type="button" data-a="go" data-to="myProfile"><span>${icon('edit', 18)} My profile, PIN and language</span>${icon('chev', 18)}</button></li>
    <li><button type="button" data-a="go" data-to="convos"><span>${icon('chat', 18)} Chats</span>${icon('chev', 18)}</button></li>
    <li><button type="button" data-a="lockApp"><span>${icon('lock', 18)} Lock app</span>${icon('chev', 18)}</button></li>
    ${OTHER_TENANTS.some(t => t.phones.includes(me().phone)) ? `<li><button type="button" data-a="logout"><span>${icon('store', 18)} Switch boutique</span>${icon('chev', 18)}</button></li>` : ''}
    <li><button type="button" class="danger-text" data-a="logout"><span>${icon('logout', 18)} Sign out of ${esc(biz.name)}</span></button></li>
  </ul>
  <p class="hint">This phone remembers you and opens with your PIN or fingerprint. Signing out asks for your number and password again.</p>`;

SH.create = () => `${sheetHead('Add')}
  <div class="create-grid">
    <button type="button" class="create-opt" data-a="startOrder">${icon('orders', 24)}<strong>New order</strong><span>One garment or a set, made from measurements</span></button>
    <button type="button" class="create-opt" data-a="startAlt">${icon('tape', 24)}<strong>Alteration</strong><span>Changes to an existing garment</span></button>
    <button type="button" class="create-opt" data-a="go" data-to="addClient">${icon('clients', 24)}<strong>New client</strong><span>Details, then body measurements</span></button>
  </div>`;

SH.forgot = () => `${sheetHead('Reset your password', 'We email a reset link to the address on the boutique account.')}
  <form data-form="forgot" novalidate>${input({ id: 'fg-email', label: 'Account email', model: 'd.fg', value: S.d.fg || '', type: 'email', req: true, ac: 'email' })}
  <button type="submit" class="primary">Send reset link</button></form>`;

/* Tape for one body measurement on the client */
SH.measure = () => {
  const c = client(N().p.id), f = field(S.sheet.f);
  const v = S.sheet.value, min = 4, max = 80;
  const ticks = [];
  for (let q = min * 4; q <= max * 4; q++) ticks.push(`<span class="tq${q % 4 === 0 ? ' inch' : q % 2 === 0 ? ' half' : ''}">${q % 4 === 0 ? `<em>${q / 4}</em>` : ''}</span>`);
  return `${sheetHead(esc(f.label), `${esc(c.name)} · ${ZONES[f.zone]}`)}
    <div class="reading"><b class="mono" id="reading">${v.toFixed(2)}″</b><span>Scrub the tape or use the buttons</span></div>
    <div class="tape-wrap"><span class="needle"></span>
      <div class="tape" id="tape" tabindex="0" role="slider" aria-label="${esc(f.label)} in inches" aria-valuemin="${min}" aria-valuemax="${max}" aria-valuenow="${v}" aria-valuetext="${v} inches">
        <div class="tape-inner"><span class="tape-pad"></span>${ticks.join('')}<span class="tape-pad"></span></div></div></div>
    <div class="nudges"><button type="button" data-a="nudge" data-v="-1" aria-label="Decrease by one inch">−1</button><button type="button" data-a="nudge" data-v="-0.25" aria-label="Decrease by a quarter inch">−¼</button><button type="button" data-a="nudge" data-v="0.25" aria-label="Increase by a quarter inch">+¼</button><button type="button" data-a="nudge" data-v="1" aria-label="Increase by one inch">+1</button></div>
    <button type="button" class="primary" data-a="saveMeasure">Save ${esc(f.label.toLowerCase())}</button>
    ${c.body[f.id] !== undefined ? `<button type="button" class="linkish block" data-a="clearMeasure">Clear this measurement</button>` : ''}
    <div class="note-line">Saved on ${esc(firstName(c.name))}’s profile. Orders already placed keep their own values.</div>`;
};

SH.recordPay = () => {
  const inv = invoice(N().p.id), k = calc(inv), d = S.d.rp;
  return `${sheetHead('Record payment', `<span class="mono">${inv.id}</span> · balance ${inr(k.bal)}`)}
    <form data-form="recordPay" novalidate>
      ${input({ id: 'rp-amt', label: 'Amount received', model: 'd.rp.amt', value: d.amt, req: true, prefix: '₹', im: 'numeric' })}
      ${pick('Paid by', 'd.rp.method', ['UPI', 'Cash', 'Card', 'Bank transfer'].map(m => [m, m]), d.method)}
      <p class="hint">Recorded as ${esc(me().name)}, ${NOW_STAMP}. Payment records can’t be edited later.</p>
      <button type="submit" class="primary">Record payment</button></form>`;
};
SH.markPaid = () => {
  const inv = invoice(N().p.id), k = calc(inv);
  return `${sheetHead('Mark fully paid', `<span class="mono">${inv.id}</span>`)}
    <p class="brief">Records <b class="mono">${inr(k.bal)}</b> as received and sets the balance to zero.</p>
    ${pick('How did they pay?', 'd.mp2', [['UPI', 'UPI'], ['Cash', 'Cash'], ['Card', 'Card']], S.d.mp2)}
    <p class="hint">Recorded as ${esc(me().name)}, ${NOW_STAMP}.</p>
    <button type="button" class="primary" data-a="confirmMarkPaid">Mark ${inr(k.bal)} as paid</button>`;
};

SH.editInvoice = () => {
  const d = S.d.ei, k = calc(d);
  return `${sheetHead('Edit invoice', `<span class="mono">${d.id}</span>`)}
    <form data-form="editInvoice" novalidate>
      <div class="field"><span class="flabel">Orders</span>
        <div class="line-rows">${d.lines.map((l, i) => `<div class="line-row">
          <div><span class="mono small muted">${l.order}</span><label class="sr" for="ei-l-${i}">Description for ${l.order}</label><input id="ei-l-${i}" data-model="d.ei.lines.${i}.l" value="${esc(l.l)}"></div>
          <div class="affix"><span>₹</span><label class="sr" for="ei-a-${i}">Amount for ${l.order}</label><input id="ei-a-${i}" class="mono" inputmode="numeric" data-model="d.ei.lines.${i}.a" value="${esc(l.a)}"></div></div>`).join('')}</div></div>
      <div class="field"><span class="flabel">Extra charges</span>
        <div class="line-rows">${d.extras.map((x, i) => `<div class="line-row three">
          <label class="sr" for="ei-xl-${i}">Extra charge ${i + 1}</label><input id="ei-xl-${i}" data-model="d.ei.extras.${i}.l" value="${esc(x.l)}" placeholder="Rush charge, lining, latkans">
          <div class="affix"><span>₹</span><label class="sr" for="ei-xa-${i}">Amount for extra charge ${i + 1}</label><input id="ei-xa-${i}" class="mono" inputmode="numeric" data-model="d.ei.extras.${i}.a" value="${esc(x.a)}"></div>
          <button type="button" class="iconbtn sm" data-a="eiRemove" data-list="extras" data-i="${i}" aria-label="Remove extra charge ${i + 1}">${icon('close', 14, 2.2)}</button></div>`).join('')}</div>
        <button type="button" class="ghost sm" data-a="eiAdd" data-list="extras">${icon('plus', 16, 2.2)} Add extra charge</button></div>
      <div class="field"><span class="flabel">Discounts</span>
        <div class="line-rows">${d.discounts.map((x, i) => `<div class="line-row three">
          <label class="sr" for="ei-dl-${i}">Discount ${i + 1}</label><input id="ei-dl-${i}" data-model="d.ei.discounts.${i}.l" value="${esc(x.l)}" placeholder="Loyalty">
          <div class="affix"><span>₹</span><label class="sr" for="ei-da-${i}">Amount for discount ${i + 1}</label><input id="ei-da-${i}" class="mono" inputmode="numeric" data-model="d.ei.discounts.${i}.a" value="${esc(x.a)}"></div>
          <button type="button" class="iconbtn sm" data-a="eiRemove" data-list="discounts" data-i="${i}" aria-label="Remove discount ${i + 1}">${icon('close', 14, 2.2)}</button></div>`).join('')}</div>
        <button type="button" class="ghost sm" data-a="eiAdd" data-list="discounts">${icon('plus', 16, 2.2)} Add discount</button></div>
      ${pick('GST', 'd.ei.gst', [['0', '0%'], ['5', '5%'], ['12', '12%'], ['18', '18%']], String(d.gst))}
      <div class="pay-row strong"><span>New total</span><b class="mono" id="ei-total">${inr(k.total)}</b></div>
      <div class="ferr" id="ei-err" role="alert"></div>
      <button type="submit" class="primary">Save invoice</button></form>`;
};

/* Stage change: direct (with WhatsApp preview) or an approval of someone's request */
SH.stageConfirm = () => {
  const o = order(N().p.id), c = client(o.client), to = S.sheet.to, apr = S.sheet.apr ? approvals.find(a => a.id === S.sheet.apr) : null;
  const msgKey = CLIENT_STAGE_MSG[to];
  const open = o.parts.filter(p => !p.done).length;
  return `${sheetHead(apr ? `Approve ${esc(firstName(person(apr.from).name))}’s request` : `Move to ${STAGES[to].toLowerCase()}?`, `<span class="mono">${o.id}</span> · ${esc(clientLabel(c))} · now ${STAGES[o.stage].toLowerCase()}`)}
    ${to >= FITTING && open ? `<div class="banner soon flush" role="note">${icon('tape', 16, 2)}<span>${plural(open, 'part')} not marked done yet. You can still move it.</span></div>` : ''}
    ${msgKey && !S.sheet.silent ? `${toggle('sc-send', `Send WhatsApp update to ${firstName(c.name)}`, '', S.sheet.send, 'scSend')}
      ${S.sheet.send ? `<div class="wa-bubble preview">${esc(fillMsg(waTemplates[msgKey].text, o)).replace(/\n/g, '<br>')}</div>` : '<p class="hint">The client won’t be told about this change.</p>'}`
      : `<p class="hint">${S.sheet.silent ? 'Sends it back to the workshop.' : `${STAGES[to]} is an internal stage.`} The client isn’t messaged.</p>`}
    <button type="button" class="primary" data-a="confirmStage">${apr ? 'Approve and move' : 'Move'} to ${STAGES[to].toLowerCase()}${msgKey && S.sheet.send ? ' and send update' : ''}</button>
    <button type="button" class="ghost" data-a="closeSheet">Keep it at ${STAGES[o.stage].toLowerCase()}</button>`;
};
SH.planLimit = () => `${sheetHead(`Your plan allows ${CLIENT_LIMIT[biz.plan]} clients`, `You have ${activeClients().length}. Everything you’ve saved stays usable.`)}
  <p class="brief">To add more clients, move to a bigger plan.</p>
  <button type="button" class="primary" data-a="go" data-to="plan">See plans</button>
  <button type="button" class="ghost" data-a="closeSheet">Not now</button>`;
SH.gstin = () => `${sheetHead('Add your GSTIN', 'Only GST-registered boutiques can charge GST. It prints on every tax invoice.')}
  ${input({ id: 'gs-gstin', label: 'GSTIN', model: 'd.gsGstin', value: S.d.gsGstin || '', max: 15, req: true, hint: '15 characters, like 08ABCDE1234F1Z5. Saved to your business profile.' })}
  <button type="button" class="primary" data-a="saveGstin">Save and charge GST</button>
  <button type="button" class="ghost" data-a="closeSheet">Keep this as a plain bill</button>`;
SH.stageBack = () => {
  const o = order(N().p.id), to = S.sheet.to, reopen = o.stage === DELIVERED;
  return `${sheetHead(reopen ? 'Reopen this order?' : `Move back to ${STAGES[to].toLowerCase()}?`, `<span class="mono">${o.id}</span> · now ${STAGES[o.stage].toLowerCase()}`)}
    ${input({ id: 'sb-reason', label: 'Reason', model: 'd.sbReason', value: S.d.sbReason || '', type: 'textarea', req: true, ph: reopen ? 'For example, client brought it back, hem came loose' : 'For example, embroidery missed on the left panel' })}
    <p class="hint">${reopen ? 'It goes back to Completed. Priya, the approver and the tailors are alerted.' : 'The tailors and the approver are alerted.'} The client isn’t messaged.</p>
    <button type="button" class="primary" data-a="confirmStageBack">${reopen ? 'Reopen order' : `Move back to ${STAGES[to].toLowerCase()}`}</button>
    <button type="button" class="ghost" data-a="closeSheet">Keep it at ${STAGES[o.stage].toLowerCase()}</button>`;
};
SH.measSync = () => {
  const c = client(S.d.grp.client);
  return `${sheetHead(`Update ${esc(firstName(c.name))}’s saved measurements too?`, 'Some numbers on this order differ from her body measurements.')}
    <table class="changes"><thead><tr><th scope="col">Field</th><th scope="col">Saved</th><th scope="col">This order</th></tr></thead>
    <tbody>${S.sheet.diffs.map(x => `<tr><td>${esc(x.label)}</td><td class="mono">${fmtVal(x.from, x.unit)}</td><td class="mono strong">${fmtVal(x.to, x.unit)}</td></tr>`).join('')}</tbody></table>
    <button type="button" class="primary" data-a="measSync" data-v="update">Update saved measurements</button>
    <button type="button" class="ghost" data-a="measSync" data-v="keep">Only this order</button>`;
};
SH.stageRequest = () => {
  const o = order(N().p.id), to = S.sheet.to, ap = approversFor(o);
  return `${sheetHead(`Ask to move to ${STAGES[to].toLowerCase()}`, `<span class="mono">${o.id}</span>`)}
    <p class="brief">Your role needs approval to change stages. ${ap.map(s => esc(firstName(s.name))).join(' or ')} will get the request. The client is told only after it’s approved.</p>
    ${input({ id: 'sr-note', label: 'Note for the approver', model: 'd.srNote', value: S.d.srNote || '', ph: 'For example, fitting done, client happy' })}
    <button type="button" class="primary" data-a="sendStageRequest">Send request</button>`;
};

/* Cancel: reason required, optional charge, refund if paid more than the new total */
function cancelPreview(o, charge) {
  const inv = invoiceFor(o);
  if (!inv) return { refund: 0, newTotal: charge ? charge + Math.round(charge * biz.gstRate / 100) : 0, paid: 0 };
  const prev = o.status; o.status = 'cancelled';
  if (charge) inv.extras.push({ l: '_tmp', a: charge });
  const k = calc(inv);
  if (charge) inv.extras.pop();
  o.status = prev;
  return { refund: k.credit, newTotal: k.total, paid: k.paid };
}
SH.cancelOrder = () => {
  const o = order(N().p.id), c = client(o.client), d = S.d.co;
  const req = cancelMode() === 'request';
  const pv = cancelPreview(o, Number(d.charge) || 0);
  return `${sheetHead(req ? 'Ask to cancel this order' : 'Cancel this order', `<span class="mono">${o.id}</span> · ${esc(c.name)} · ${esc(o.title)}`)}
    <form data-form="cancelOrder" novalidate>
      ${input({ id: 'co-reason', label: 'Reason', model: 'd.co.reason', value: d.reason, type: 'select', options: CANCEL_REASONS, req: true })}
      ${d.reason === 'Other' ? input({ id: 'co-other', label: 'What happened?', model: 'd.co.other', value: d.other, req: true }) : ''}
      ${canMoney() ? input({ id: 'co-charge', label: 'Cancellation charge', model: 'd.co.charge', value: d.charge, prefix: '₹', im: 'numeric', hint: 'For work or fabric already used. Added to the invoice with the reason.' }) : ''}
      ${canMoney() && pv.refund > 0 ? `<div class="refund-box"><div class="pay-row"><span>Received so far</span><b class="mono">${inr(pv.paid)}</b></div><div class="pay-row"><span>New bill total</span><b class="mono">${inr(pv.newTotal)}</b></div><div class="pay-row strong"><span>Refund due to ${esc(firstName(c.name))}</span><b class="mono">${inr(pv.refund)}</b></div>
        <p class="hint">The invoice shows “Refund due”. Mark it refunded there once you’ve paid ${esc(firstName(c.name))}.</p></div>` : ''}
      ${siblings(o).length ? `<p class="hint">${plural(siblings(o).length, 'other order')} on this bill stay as they are.</p>` : ''}
      ${toggle('co-notify', `Tell ${firstName(c.name)} on WhatsApp`, '', d.notify, 'coNotify')}
      <div class="ferr" id="co-err" role="alert"></div>
      <button type="submit" class="primary danger-bg">${req ? `Send cancel request to ${approversFor(o).map(s => firstName(s.name)).join(' or ')}` : 'Cancel order'}</button>
      <button type="button" class="ghost" data-a="closeSheet">Keep the order</button></form>`;
};

/* Add a garment to the order being created */
SH.partPicker = () => {
  const q = (S.ui.pq.part || '').trim().toLowerCase();
  const mine = templates.filter(t => !q || t.name.toLowerCase().includes(q));
  const lib = TEMPLATE_LIBRARY.filter(t => !templates.some(x => x.id === t.id) && (!q || t.name.toLowerCase().includes(q)));
  return `${sheetHead('Add a garment', 'Pick a measurement sheet, or use custom with the full body.')}
    <div class="search">${icon('search', 18)}<label class="sr" for="part-search">Search garments</label><input id="part-search" data-live="pq.part" value="${esc(S.ui.pq.part || '')}" placeholder="Blouse, lehenga, pant…" autocomplete="off"></div>
    <div class="sp-list big">
      <button type="button" class="pinned" data-a="addPart" data-v="custom"><span>Custom garment<small>All body measurements, filled from the client’s profile</small></span>${icon('plus', 16, 2)}</button>
      ${mine.map(t => `<button type="button" data-a="addPart" data-v="${t.id}"><span>${esc(t.name)}<small>${plural(t.fields.length, 'field')}</small></span>${icon('plus', 16, 2)}</button>`).join('')}
      ${lib.length ? `<p class="sp-group">From the common library</p>${lib.map(t => `<button type="button" data-a="addPart" data-v="${t.id}" data-lib="1"><span>${esc(t.name)}<small>Adds it to your sheets too</small></span>${icon('plus', 16, 2)}</button>`).join('')}` : ''}
      ${!mine.length && !lib.length ? `<p class="muted small sp-empty">No sheet called “${esc(S.ui.pq.part)}”. Use Custom garment, or create the sheet in Studio.</p>` : ''}
    </div>`;
};

/* Chat attachments */
SH.attach = () => `${sheetHead('Attach')}
  <div class="create-grid">
    <label class="create-opt" for="att-media">${icon('image', 24)}<strong>Photo or video</strong><span>From your gallery</span></label><input type="file" id="att-media" class="sr" accept="image/*,video/*" data-a-change="chatPhoto">
    <label class="create-opt" for="att-doc">${icon('file', 24)}<strong>Document</strong><span>PDF, design sheet, bill</span></label><input type="file" id="att-doc" class="sr" data-a-change="chatDoc">
    <button type="button" class="create-opt" data-a="sheet" data-s="orderPicker">${icon('orders', 24)}<strong>An order</strong><span>Talk about a specific order</span></button>
  </div>`;
SH.orderPicker = () => {
  const q = (S.ui.pq.chatOrder || '').trim().toLowerCase();
  const list = visibleOrders().filter(o => !isCancelled(o) && matchesQuery(o, q)).sort((a, b) => daysLeft(a) - daysLeft(b));
  return `${sheetHead('Pick an order', 'It appears in the chat as a tag. Tapping it opens the order.')}
    <div class="search">${icon('search', 18)}<label class="sr" for="co-search">Search orders</label><input id="co-search" data-live="pq.chatOrder" value="${esc(S.ui.pq.chatOrder || '')}" placeholder="Client, order number or garment" autocomplete="off"></div>
    <div class="sp-list big">${list.map(o => `<button type="button" data-a="sendOrderCard" data-id="${o.id}"><span>${esc(clientLabel(client(o.client)))} · ${esc(o.title)}<small class="mono">${o.id} · ${STAGES[o.stage]} · ${inWords(daysLeft(o))}</small></span>${icon('send', 16, 2)}</button>`).join('') || '<p class="muted small sp-empty">No order matches.</p>'}</div>`;
};

SH.rolesFirst = () => `${sheetHead('Define roles first', 'Each person’s access comes from their role.')}
  <p class="brief">Check what Manager, Tailor and the other roles can see and change before you add people. You can edit roles later too.</p>
  <button type="button" class="primary" data-a="go" data-to="setRoles">Review roles</button>
  <button type="button" class="ghost" data-a="addMemberAnyway">The roles are fine, add a member</button>`;

SH.deleteClient = () => {
  const c = client(N().p.id), active = orders.filter(o => o.client === c.id && o.stage < DELIVERED && !isCancelled(o));
  if (active.length) return `${sheetHead(`Can’t delete ${esc(firstName(c.name))} yet`)}
    <p class="brief">${esc(firstName(c.name))} has ${plural(active.length, 'order')} in work: ${active.map(o => `<span class="mono">${o.id}</span>`).join(', ')}. Cancel or deliver ${active.length > 1 ? 'them' : 'it'} first.</p>
    <button type="button" class="ghost" data-a="closeSheet">OK</button>`;
  return `${sheetHead(`Delete ${esc(c.name)}?`, 'Removes them from the register and searches.')}
    <p class="brief">Past orders and invoices stay, with the name on them, for your records.</p>
    <button type="button" class="primary danger-bg" data-a="deleteClient">Delete client</button>
    <button type="button" class="ghost" data-a="closeSheet">Keep client</button>`;
};

SH.deactivate = () => {
  const s = person(S.d.se.id);
  return `${sheetHead(`Remove ${esc(firstName(s.name))} from ${esc(biz.name)}?`, 'They can’t sign in to this boutique any more. Their work, chats and history stay on every order. Other boutiques they work for are not affected.')}
    <button type="button" class="primary danger-bg" data-a="deactivate">Remove from team</button>
    <button type="button" class="ghost" data-a="closeSheet">Cancel</button>`;
};

SH.confirmPlan = () => {
  const p = PLANS.find(x => x.id === S.sheet.id), annual = S.ui.annual;
  return `${sheetHead(`Start ${p.name}`, `${inr(annual ? Math.round(p.price * 12 * 0.8) : p.price)} per ${annual ? 'year' : 'month'}`)}
    <ul class="checklist">${p.lines.map(l => `<li>${icon('check', 18, 2.4)} ${l}</li>`).join('')}</ul>
    <p class="hint">Your orders, clients and measurements carry over. Billing starts today.</p>
    <button type="button" class="primary" data-a="startPlan" data-id="${p.id}">Start ${p.name}</button>`;
};

SH.trialModal = () => `<div class="trial-modal">
  <div class="welcome-mark">${star(48, 'var(--hero-rose)')}</div>
  <h2 id="sheet-title">Your free trial ends today</h2>
  <p>Pick a plan to keep adding orders and invoices tomorrow. If you don’t, the app turns read-only. Nothing is deleted.</p>
  <button type="button" class="primary" data-a="go" data-to="plan">See plans</button>
  <button type="button" class="ghost on-hero" data-a="closeSheet">Remind me later</button></div>`;

SH.call = () => {
  const c = S.call, conv = convos.find(x => x.id === c.convo), name = convoName(conv), video = c.mode === 'video';
  return `<div class="call${video ? ' video' : ''}">
    ${video ? `<div class="video-tile" aria-hidden="true">${icon('video', 40, 1.4)}<span>Camera preview isn’t available in the prototype</span></div>` : conv.group ? `<span class="av group" style="width:96px;height:96px">${icon('team', 40)}</span>` : av(person(c.with), 96, 'squircle')}
    <h2 id="sheet-title">${esc(name)}</h2>
    <p class="mono" id="call-timer">Calling…</p>
    <div class="call-btns">
      <button type="button" data-a="callMute" aria-pressed="${c.muted}">${icon('mic', 22)}<span>${c.muted ? 'Unmute' : 'Mute'}</span></button>
      <button type="button" data-a="callSpeaker" aria-pressed="${c.speaker}">${icon('speaker', 22)}<span>Speaker</span></button>
      <button type="button" data-a="callVideo" aria-pressed="${video}">${icon('video', 22)}<span>${video ? 'Video on' : 'Video'}</span></button>
    </div>
    <button type="button" class="end-call" data-a="endCall" aria-label="End call">${icon('phone', 26, 2)}</button></div>`;
};

SH.pdf = () => {
  const inv = invoice(N().p.id), c = invClient(inv), k = calc(inv), final = k.status === 'paid';
  return `${sheetHead(final ? 'Send final invoice' : 'Share invoice', `<span class="mono">${inv.id}</span> · ${esc(c.name)}`)}
    <div class="pdf-page" aria-label="Invoice PDF preview">
      <div class="pdf-head">${star(16, '#d9385e')}<b>${esc(biz.name)}</b><span class="mono">${inv.id}</span></div>
      ${inv.lines.map(l => `<div class="pdf-row${isCancelled(order(l.order)) ? ' struck' : ''}"><span>${esc(l.l)}</span><span class="mono">${inr(l.a)}</span></div>`).join('')}
      ${inv.extras.map(x => `<div class="pdf-row"><span>${esc(x.l)}</span><span class="mono">${inr(x.a)}</span></div>`).join('')}
      <div class="pdf-row"><span>GST ${inv.gst}%</span><span class="mono">${inr(k.gst)}</span></div>
      <div class="pdf-row total"><span>Total</span><span class="mono">${inr(k.total)}</span></div>
      <div class="pdf-row"><span>${final ? 'Paid in full' : 'Balance due'}</span><span class="mono">${inr(final ? k.paid : k.bal)}</span></div>
    </div>
    <div class="wa-bubble preview">${esc(fillMsg((final ? waTemplates.finalInvoice : waTemplates.paymentDue).text, null, inv)).replace(/\n/g, '<br>')}</div>
    <p class="hint">The prototype can’t save files, so this shows the PDF instead of downloading it.</p>
    <button type="button" class="primary" data-a="sharePdf">${icon('whatsapp', 18)} Send on WhatsApp to +91 ${phoneFmt(c.phone)}</button>`;
};

SH.fittingFeedback = () => {
  const o = order(N().p.id), req = stageAccess(o) === 'request';
  return `${sheetHead('Fitting needs changes', `<span class="mono">${o.id}</span> · goes back to In progress`)}
    <form data-form="fittingFeedback" novalidate>
      ${input({ id: 'ff-note', label: 'What to fix', model: 'd.ffNote', value: S.d.ffNote || '', type: 'textarea', ph: 'For example, take in the waist by half an inch' })}
      <p class="hint">${o.tailors.map(t => firstName(person(t).name)).join(' and ') || 'The team'} get this as an alert. The client isn’t messaged.</p>
      <button type="submit" class="primary">${req ? `Ask ${approversFor(o).map(s => firstName(s.name)).join(' or ')} to send it back` : 'Send back to In progress'}</button></form>`;
};
SH.markRefunded = () => {
  const inv = invoice(N().p.id), k = calc(inv), c = invClient(inv);
  const amt = S.d.rfAmt ?? String(k.credit);
  return `${sheetHead('Mark refunded', `<span class="mono">${inv.id}</span> · ${inr(k.credit)} due to ${esc(c.name)}`)}
    <p class="brief">Records what you paid back. The app doesn’t send money. Paying part now? Enter that amount; the rest stays as refund due.</p>
    ${input({ id: 'rf-amt', label: 'Amount paid back', model: 'd.rfAmt', value: amt, prefix: '₹', im: 'numeric', req: true })}
    ${pick('Paid back by', 'd.rfMethod', [['UPI', 'UPI'], ['Cash', 'Cash'], ['Bank transfer', 'Bank transfer']], S.d.rfMethod)}
    ${toggle('rf-notify', `Tell ${firstName(c.name)} on WhatsApp`, '', S.d.rfNotify, 'rfNotify')}
    ${S.d.rfNotify ? `<div class="wa-bubble preview">Hi ${esc(firstName(c.name))} ji, we’ve sent ${Number(amt) < k.credit ? 'part of your refund, ' : 'your refund of '}${inr(Number(amt) || 0)} for ${inv.id} by ${esc(S.d.rfMethod)}. Thank you for your patience. ${esc(biz.name)}</div>` : ''}
    <p class="hint">Recorded as ${esc(me().name)}, ${NOW_STAMP}.</p>
    <div class="ferr" id="rf-amt-err" role="alert"></div>
    <button type="button" class="primary" data-a="confirmRefund">Mark refunded</button>`;
};
SH.addOrderToBill = () => {
  const inv = invoice(N().p.id), c = invClient(inv);
  const list = orders.filter(o => o.client === c.id && o.inv !== inv.id && !isCancelled(o) && o.type === 'order');
  return `${sheetHead('Add an earlier order', `To ${inv.id} · ${esc(c.name)}`)}
    <p class="hint">The order joins this bill with its price, discount, advance, payments and notes. Its old bill is closed and points here.</p>
    <div class="sp-list big">${list.map(o => { const old = invoiceFor(o), ok = old ? calc(old) : null; return `<button type="button" data-a="mergeOrder" data-id="${o.id}"><span>${esc(o.title)} <span class="mono small">${o.id}</span><small>${STAGES[o.stage]} · placed ${o.at}${old ? ` · ${old.id}${ok.paid ? `, ${inr(ok.paid)} paid` : ''}` : ''}</small></span>${icon('plus', 16, 2)}</button>`; }).join('') || `<p class="muted small sp-empty">${esc(firstName(c.name))} has no other open orders.</p>`}</div>`;
};
SH.ship = () => {
  const o = order(N().p.id), c = client(o.client);
  return `${sheetHead('Ship with Shiprocket', `<span class="mono">${o.id}</span> · ${esc(c.name)}`)}
    <form data-form="ship" novalidate>
      ${input({ id: 'sh-addr', label: 'Delivery address', model: 'd.shAddr', value: S.d.shAddr ?? '', type: 'textarea', req: true, ph: 'House, street, city, PIN code' })}
      ${pick('Package', 'd.shPkg', [['small', 'Small · up to 1 kg'], ['medium', 'Medium · 1 to 3 kg'], ['large', 'Large · over 3 kg']], S.d.shPkg)}
      <button type="submit" class="primary">${icon('truck', 18)} Create shipment</button></form>`;
};

SH.addTemplate = () => {
  const q = (S.ui.pq.addTpl || '').trim().toLowerCase();
  const lib = TEMPLATE_LIBRARY.filter(t => !templates.some(x => x.id === t.id) && (!q || t.name.toLowerCase().includes(q)));
  return `${sheetHead('Add a measurement sheet')}
    <h3 class="group-label flush">Your sheets</h3>
    <div class="sp-list big" style="margin-bottom:14px">${templates.map(t => `<button type="button" data-a="openTpl" data-v="${t.id}"><span>${esc(t.name)}<small>${plural(t.fields.length, 'field')} · tap to view or edit</small></span>${icon('chev', 16)}</button>`).join('')}</div>
    <h3 class="group-label flush">Add a new one</h3>
    <div class="blank-card"><div><strong>Blank canvas</strong><span>Start from scratch and pick fields from the library.</span></div>
      <div class="blank-row"><label class="sr" for="at-blank">Name for a blank sheet</label><input id="at-blank" data-model="d.atBlank" value="${esc(S.d.atBlank || '')}" placeholder="For example, Indo-western jacket"><button type="button" class="ghost sm" data-a="atBlank">Create</button></div>
      <div class="ferr" id="at-blank-err" role="alert"></div></div>
    <div class="search">${icon('search', 18)}<label class="sr" for="at-search">Search common sheets</label><input id="at-search" data-live="pq.addTpl" value="${esc(S.ui.pq.addTpl || '')}" placeholder="Search common sheets" autocomplete="off"></div>
    <div class="sp-list big">${lib.map(t => `<button type="button" data-a="atLib" data-v="${t.id}"><span>${esc(t.name)}<small>${t.fields.slice(0, 4).map(f => field(f).label).join(', ')}…</small></span>${icon('plus', 16, 2)}</button>`).join('') || '<p class="muted small sp-empty">You already have every common sheet that matches.</p>'}</div>`;
};

SH.fieldEdit = () => {
  const d = S.d.fe;
  return `${sheetHead(d.isNew ? 'New field' : esc(d.label))}
    <form data-form="fieldEdit" novalidate>
      ${input({ id: 'fe-label', label: 'Field name', model: 'd.fe.label', value: d.label, req: true })}
      ${pick('Part of the body', 'd.fe.zone', Object.entries(ZONES), d.zone)}
      ${pick('Saved on', 'd.fe.kind', [['body', 'The client (body measurement)'], ['garment', 'The order only (garment)']], d.kind)}
      ${pick('Unit', 'd.fe.unit', [['in', 'Inches'], ['cm', 'Centimetres'], ['', 'None']], d.unit)}
      <div class="ferr" id="fe-err" role="alert"></div>
      <button type="submit" class="primary">Save field</button>
      ${!d.isNew ? `<button type="button" class="ghost danger" data-a="deleteField">Remove from library</button><p class="hint center">Values already saved on clients and orders are kept.</p>` : ''}
    </form>`;
};

const PLACEHOLDERS = ['{name}', '{order}', '{garment}', '{due}', '{amount}', '{invoice}', '{boutique}', '{address}'];
SH.waEdit = () => {
  const k = S.sheet.key;
  const isAr = k.startsWith('ar:');
  const label = isAr ? 'Auto-reply' : waTemplates[k].name;
  return `${sheetHead(`Edit: ${esc(label)}`, 'Tap a placeholder to add it. AlterNote fills it in for each client.')}
    <form data-form="waEdit" novalidate>
      ${isAr ? input({ id: 'wa-text', label: 'Greeting', model: 'd.wa.greet', value: S.d.wa.greet, type: 'textarea', req: true }) + autoReply.options.map((op, i) => input({ id: `wa-op-${i}`, label: `${i + 1}. ${op.label} · reply`, model: `d.wa.ops.${i}`, value: S.d.wa.ops[i], type: 'textarea', req: true })).join('')
        : input({ id: 'wa-text', label: 'Message', model: 'd.wa.text', value: S.d.wa.text, type: 'textarea', req: true })}
      <div class="ph-chips">${PLACEHOLDERS.map(p => `<button type="button" class="chipbtn" data-a="waInsert" data-v="${p}">${p}</button>`).join('')}</div>
      <div class="ferr" id="wa-err" role="alert"></div>
      <button type="submit" class="primary">Save message</button></form>`;
};
