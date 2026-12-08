/* ── Clients register ── */
const clientMatches = (q) => activeClients().filter(c => !q || c.name.toLowerCase().includes(q) || (q.replace(/\s/g, '') && c.phone.includes(q.replace(/\s/g, ''))) || (c.notes || '').toLowerCase().includes(q)).sort((a, b) => a.name.localeCompare(b.name));

/* Occasions in the next 30 days (birthday / anniversary), keyed to the demo date. */
function nextOccasion(c) {
  const out = [];
  [['birthday', 'Birthday'], ['anniversary', 'Anniversary']].forEach(([k, label]) => {
    if (!c[k]) return;
    const [, m, d] = c[k].split('-').map(Number);
    let when = new Date(TODAY.getFullYear(), m - 1, d);
    if (when < TODAY) when = new Date(TODAY.getFullYear() + 1, m - 1, d);
    const days = Math.round((when - TODAY) / 864e5);
    if (days <= 30) out.push({ label, days, when });
  });
  return out.sort((a, b) => a.days - b.days)[0] || null;
}
const clientBalance = (c) => [...new Set(orders.filter(o => o.client === c.id).map(o => o.inv).filter(Boolean))].reduce((s, id) => s + calc(invoice(id)).bal, 0);
const clientActive = (c) => orders.filter(o => o.client === c.id && o.stage < DELIVERED && !isCancelled(o)).sort((a, b) => daysLeft(a) - daysLeft(b));
const measuredCount = (c) => BODY_FIELDS().filter(f => c.body[f.id] !== undefined).length;
const REG_FILTERS = [['all', 'All'], ['work', 'In work'], ['occasions', 'Occasions soon'], ['due', 'Balance due'], ['unmeasured', 'Needs measuring']];

/* One register entry: who she is, what's on the rail for her, what she owes, how complete her measurements are. */
function clientEntry(c) {
  const act = clientActive(c), occ = nextOccasion(c), bal = canMoney() ? clientBalance(c) : 0;
  const m = measuredCount(c), total = BODY_FIELDS().length;
  return `<button type="button" class="reg-card" data-a="openClient" data-id="${c.id}" aria-label="${esc(c.name)}${act.length ? `, ${plural(act.length, 'order')} in work` : ''}${bal ? `, ${inr(bal)} due` : ''}">
    <span class="reg-top">
      <span class="reg-name">${esc(c.name)}</span>
      ${bal ? `<span class="reg-due mono">${inr(bal)} due</span>` : ''}
    </span>
    <span class="reg-meta">${c.tags.map(t => `<span class="chip ${t.toLowerCase()}">${esc(t)}</span>`).join('')}<span>Since ${c.since}</span><span class="mono">${phoneFmt(c.phone)}</span></span>
    ${act.length ? `<span class="reg-orders">${act.slice(0, 2).map(o => `<span class="reg-order${daysLeft(o) < 0 ? ' late' : ''}"><span class="hole"></span><b>${esc(o.title)}</b><span>${STAGES[o.stage]} · ${inWords(daysLeft(o))}</span></span>`).join('')}${act.length > 2 ? `<span class="reg-more">+${act.length - 2} more</span>` : ''}</span>` : ''}
    ${c.notes ? `<span class="reg-note">“${esc(c.notes.length > 70 ? c.notes.slice(0, 68).trim() + '…' : c.notes)}”</span>` : ''}
    <span class="reg-foot">
      <span class="reg-tape" aria-label="${m} of ${total} body measurements taken"><span class="reg-tape-bar"><i style="width:${Math.round(m / total * 100)}%"></i></span><span class="mono">${m}/${total}</span> measured</span>
      ${occ ? `<span class="reg-occ">${icon('crown', 13, 2)} ${occ.label} ${occ.days === 0 ? 'today' : `in ${plural(occ.days, 'day')}`}</span>` : ''}
    </span>
  </button>`;
}

SC.clients = () => {
  const q = S.ui.clientQuery.trim().toLowerCase();
  const f = S.ui.regFilter || 'all', sort = S.ui.regSort || 'az';
  const all = activeClients();
  const test = { all: () => true, work: c => clientActive(c).length, occasions: c => nextOccasion(c), due: c => canMoney() && clientBalance(c) > 0, unmeasured: c => measuredCount(c) < 6 };
  const filters = REG_FILTERS.filter(([k]) => k !== 'due' || canMoney());
  let list = clientMatches(q).filter(test[f]);
  const soon = all.map(c => ({ c, o: nextOccasion(c) })).filter(x => x.o).sort((a, b) => a.o.days - b.o.days);
  let body;
  if (sort === 'az') {
    list = list.slice().sort((a, b) => a.name.localeCompare(b.name));
    const seen = new Set();
    const rows = list.map(c => {
      const L = c.name[0].toUpperCase(), first = !seen.has(L); seen.add(L);
      const busy = clientActive(c).length;
      return `<li${first ? ` id="reg-L-${L}"` : ''}><button type="button" class="az-row" data-a="openClient" data-id="${c.id}"><span class="az-txt"><b>${esc(c.name)}</b><small class="mono">+91 ${phoneFmt(c.phone)}</small></span>${busy ? `<span class="az-dot" role="img" aria-label="${plural(busy, 'order')} in work"></span>` : ''}${icon('chev', 16)}</button></li>`;
    }).join('');
    const rail = q ? '' : `<div class="az-rail" role="group" aria-label="Jump to letter">${'ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split('').map(L => `<button type="button" data-a="regJump" data-v="${L}" aria-label="Jump to ${L}"${seen.has(L) ? '' : ' disabled'}>${L}</button>`).join('')}<span class="az-bubble" aria-hidden="true"></span></div>`;
    body = rows ? `<div class="az-wrap${q ? ' no-rail' : ''}"><ol class="reg-az">${rows}</ol>${rail}</div>` : '';
  } else {
    list = list.slice().sort((a, b) => { const x = clientActive(a)[0], y = clientActive(b)[0]; return (x ? daysLeft(x) : 999) - (y ? daysLeft(y) : 999) || a.name.localeCompare(b.name); });
    const busy = list.filter(c => clientActive(c).length), rest = list.filter(c => !clientActive(c).length);
    body = (busy.length ? `<h3 class="group-label flush reg-group">Orders in work · nearest delivery first</h3>${busy.map(clientEntry).join('')}` : '') + (rest.length ? `<h3 class="group-label flush reg-group">No orders in work</h3>${rest.map(clientEntry).join('')}` : '');
  }
  return `${rootBar()}${trialBanner()}
    <div class="title-row"><h2 class="page-title" tabindex="-1" data-focus>${L('Register')}</h2>
      ${can('clients.add') ? `<button type="button" class="pill-btn" data-a="go" data-to="addClient"${off()}>${icon('plus', 16, 2.2)} ${L('Add client')}</button>` : ''}</div>
    <div class="reg-sums">
      <span><b>${all.length}</b>${CLIENT_LIMIT[biz.plan] ? ` of ${CLIENT_LIMIT[biz.plan]}` : ''} ${L('clients')}</span><span><b>${all.filter(c => clientActive(c).length).length}</b> ${L('with orders in work')}</span>
      ${canMoney() ? `<span><b class="mono">${inrShort(all.reduce((s, c) => s + clientBalance(c), 0))}</b> owed</span>` : ''}
    </div>
    ${soon.length ? `<div class="occ-strip" aria-label="Occasions in the next 30 days">${soon.map(({ c, o }) => `<button type="button" class="occ" data-a="openClient" data-id="${c.id}"><small>${o.label} · ${shortDate(o.when)}</small><b>${esc(firstName(c.name))}</b><span>${o.days === 0 ? 'Today' : `In ${plural(o.days, 'day')}`}</span></button>`).join('')}</div>` : ''}
    <div class="search">${icon('search', 18)}<label class="sr" for="client-search">Search clients by name or phone</label><input id="client-search" data-live="clientQuery" value="${esc(S.ui.clientQuery)}" placeholder="Name, phone or note" autocomplete="off"></div>
    <div class="filter-row" role="group" aria-label="Show clients">${filters.map(([k, l]) => `<button type="button" class="fchip" data-a="regFilter" data-v="${k}" aria-pressed="${f === k}">${L(l)}</button>`).join('')}</div>
    <div class="seg-row"><div class="seg sm" role="group" aria-label="Order the register"><button type="button" data-a="regSort" data-v="az" aria-pressed="${sort === 'az'}">${L('A to Z')}</button><button type="button" data-a="regSort" data-v="work" aria-pressed="${sort === 'work'}">${L('By upcoming work')}</button></div></div>
    <div class="ledger reg${sort === 'az' ? ' is-az' : ''}">${body || `<div class="empty" style="margin:16px 0">${q ? `No client matches “${esc(S.ui.clientQuery)}”. Try a phone number or something from her notes.` : 'No clients here yet.'}</div>`}</div>`;
};

const bodyList = (c, editable) => Object.entries(ZONES).map(([z, label]) => {
  const fs = BODY_FIELDS().filter(f => f.zone === z);
  return `<div class="zone-group"><h4>${label}</h4><ul class="meas-list">${fs.map(f => `<li><button type="button" data-a="measure" data-f="${f.id}"${editable ? '' : ' disabled'}><span>${esc(f.label)}</span><span class="mono">${fmtVal(c.body[f.id], f.unit)} ${editable ? icon('chev', 16) : ''}</span></button></li>`).join('')}</ul></div>`;
}).join('');

/* ── Client card ── */
SC.client = () => {
  const c = client(N().p.id), tab = S.ui.clientTab;
  const os = orders.filter(o => o.client === c.id);
  const active = os.filter(o => o.stage < DELIVERED && !isCancelled(o));
  const owed = canMoney() ? [...new Set(os.map(o => o.inv).filter(Boolean))].reduce((s, id) => s + calc(invoice(id)).bal, 0) : 0;
  const filled = BODY_FIELDS().filter(f => c.body[f.id] !== undefined).length;
  const tabs = [['overview', L('Overview')], ['measurements', L('Measurements')], ['orders', `${L('Orders')} (${os.length})`]];
  let body = '';
  if (tab === 'overview') {
    body = `
      ${sec(L('Contact'), `
        <div class="pay-row"><span>${L('Mobile')}</span><b class="mono">+91 ${phoneFmt(c.phone)}</b></div>
        ${c.email ? `<div class="pay-row"><span>Email</span><b>${esc(c.email)}</b></div>` : ''}
        ${c.birthday ? `<div class="pay-row"><span>Birthday</span><b>${longDate(c.birthday)}</b></div>` : ''}
        ${c.anniversary ? `<div class="pay-row"><span>Anniversary</span><b>${longDate(c.anniversary)}</b></div>` : ''}
        <div class="pay-row"><span>${L('Client since')}</span><b>${c.since}</b></div>
        ${!isWorkshop() ? `<div class="field" style="margin-top:10px"><span class="flabel" id="g-walang">WhatsApp language</span><div class="pick" role="group" aria-labelledby="g-walang">${[['en', 'English'], ['hi', 'Hindi']].map(([v, l]) => `<button type="button" data-a="clientLang" data-v="${v}" aria-pressed="${(c.waLang || biz.waLang) === v}">${l}</button>`).join('')}</div></div>` : ''}`,
        can('clients.edit') ? `<button type="button" data-a="go" data-to="editClient" data-id="${c.id}"${off()}>Edit</button>` : '')}
      ${c.tags.length ? sec(L('Tags'), `<div class="chips">${c.tags.map(t => `<span class="chip ${t.toLowerCase()}">${esc(t)}</span>`).join('')}</div>`) : ''}
      ${c.notes ? sec(L('Notes'), `<p class="brief">${esc(c.notes)}</p>`) : ''}
      ${canMoney() ? sec(L('Account'), `<div class="pay-row"><span>${L('Billed to date')}</span><b class="mono">${inr(c.lifetime)}</b></div><div class="pay-row strong"><span>${L('Balance due')}</span><b class="mono">${inr(owed)}</b></div>`) : ''}
      ${can('clients.delete') ? `<div class="pad"><button type="button" class="ghost danger" data-a="startDeleteClient"${off()}>${icon('trash', 18)} Delete client</button>
        ${active.length ? `<p class="hint center">${esc(firstName(c.name))} has ${plural(active.length, 'order')} in work. Cancel or deliver ${active.length > 1 ? 'them' : 'it'} first.</p>` : ''}</div>` : ''}`;
  } else if (tab === 'measurements') {
    const editable = can('measurements.edit') && canEdit();
    body = `<div class="section"><h3><span>Body measurements</span>${editable ? `<button type="button" data-a="go" data-to="clientBody" data-id="${c.id}">Edit</button>` : ''}</h3>
      <p class="hint" style="margin:-4px 0 8px">${filled ? `${filled} of ${BODY_FIELDS().length} measured · updated by ${esc(c.bodyBy || '—')}` : 'Not measured yet.'} New orders fill garment forms from these.</p>
      <div class="form-card flat">${dressForm(c.body, false)}</div>
      ${bodyList(c, false)}</div>`;
  } else {
    body = `<div class="section"><h3><span>${L('Orders and alterations')}</span></h3><div class="bench-list">${os.map(o => `<button type="button" data-a="open" data-id="${o.id}"><span>${esc(o.title)}${o.type === 'alteration' ? ' <span class="chip alt">Alteration</span>' : ''}<br><span class="mono muted small">${o.id} · ${dayLabel(dateOf(o.due))}</span></span><span>${isCancelled(o) ? 'Cancelled' : STAGES[o.stage]}</span></button>`).join('') || '<p class="brief muted">No orders yet.</p>'}</div></div>`;
  }
  return `<div class="topbar">${backBtn()}</div>
    <div class="client-head"><h2 class="page-title" tabindex="-1" data-focus>${esc(c.name)}</h2>
      <p class="page-sub mono">+91 ${phoneFmt(c.phone)}</p></div>
    <div class="tabs" role="tablist" aria-label="Client sections">${tabs.map(([id, l]) => `<button type="button" role="tab" aria-selected="${tab === id}" data-a="clientTab" data-v="${id}">${l}</button>`).join('')}</div>
    ${body}`;
};

/* ── Body measurements (client data). Step 2 of adding a client, or edited later. ── */
SC.clientBody = () => {
  const p = N().p, c = client(p.id);
  const editable = can('measurements.edit') && canEdit();
  return `<div class="topbar">${p.isNew ? '<span></span>' : backBtn('Client')}${p.isNew ? `<button type="button" class="linkish" data-a="finishNewClient">Skip for now</button>` : ''}</div>
    <h2 class="page-title" tabindex="-1" data-focus>Body measurements — ${esc(firstName(c.name))}</h2>
    <p class="page-sub">${p.isNew ? 'Step 2 of 2 · ' : ''}Tap any value to measure it on the tape. Garment forms in new orders start from these.</p>
    ${p.isNew ? `<div class="steps" aria-hidden="true"><i class="on"></i><i class="on"></i></div>` : ''}
    ${roBanner()}
    <div class="form-card">${dressForm(c.body, editable)}</div>
    <div class="section">${bodyList(c, editable)}</div>
    <div class="pad"><button type="button" class="primary" data-a="finishNewClient">${p.isNew ? `Save ${esc(firstName(c.name))}` : 'Done'}</button></div>`;
};

/* ── Add / edit client (step 1) ── */
SC.addClient = SC.editClient = () => {
  const editing = N().screen === 'editClient';
  const d = S.d.cl;
  return `${head(editing ? 'Edit client' : 'Add client', { sub: editing ? '' : 'Step 1 of 2 · Name and mobile are enough to start.' })}
    ${editing ? '' : '<div class="steps" aria-hidden="true"><i class="on"></i><i></i></div>'}
    <form class="pad" data-form="client" novalidate>
      ${input({ id: 'cl-name', label: 'Full name', model: 'd.cl.name', value: d.name, req: true, ac: 'off' })}
      ${input({ id: 'cl-phone', label: 'Mobile number', model: 'd.cl.phone', value: d.phone, req: true, prefix: '+91', type: 'tel', im: 'numeric', max: 10 })}
      ${input({ id: 'cl-email', label: 'Email', model: 'd.cl.email', value: d.email, type: 'email' })}
      <div class="row2">
        ${input({ id: 'cl-bday', label: 'Birthday', model: 'd.cl.birthday', value: d.birthday, type: 'date' })}
        ${input({ id: 'cl-anniv', label: 'Anniversary', model: 'd.cl.anniversary', value: d.anniversary, type: 'date' })}
      </div>
      ${pick('Client tags', 'd.cl.tags', CLIENT_TAGS.map(t => [t, t]), d.tags, true)}
      ${input({ id: 'cl-notes', label: 'Notes', model: 'd.cl.notes', value: d.notes, type: 'textarea', ph: 'Fit preferences, favourite fabrics, how they like to be contacted' })}
      <button type="submit" class="primary"${off()}>${editing ? 'Save changes' : 'Next: body measurements'}</button>
    </form>`;
};
