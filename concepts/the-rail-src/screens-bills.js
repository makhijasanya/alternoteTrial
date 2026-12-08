/* ── Bills ── */
const invClient = (inv) => client(inv.clientId ?? order(inv.lines[0].order).client);
SC.bills = () => {
  const f = S.ui.billFilter;
  const q = (S.ui.billQuery || '').trim().toLowerCase();
  const rows = invoices.map(i => ({ i, k: calc(i), c: invClient(i) })).filter(x => (f === 'all' ? x.k.status !== 'merged' : x.k.status === f) && (!q || [x.c.name, x.i.id, ...x.i.lines.map(l => l.order)].join(' ').toLowerCase().includes(q)))
    .sort((a, b) => (a.k.status === 'paid' || a.k.status === 'void') - (b.k.status === 'paid' || b.k.status === 'void') || b.k.bal - a.k.bal);
  const all = invoices.map(calc);
  return `${rootBar()}${trialBanner()}
    <h2 class="page-title" tabindex="-1" data-focus>${L('Bills')}</h2>
    <div class="kpis">
      <div class="kpi"><small>${L('To collect')}</small><b class="mono">${inr(all.reduce((s, k) => s + k.bal, 0))}</b><span>${plural(all.filter(k => k.bal > 0).length, 'invoice')}</span></div>
      <div class="kpi"><small>${L('Collected this week')}</small><b class="mono">${inr(weekly()[0])}</b><span>Mon 21 to Thu 24 Apr</span></div>
    </div>
    <div class="search orders-search">${icon('search', 18)}<label class="sr" for="bill-search">Search bills</label><input id="bill-search" data-live="billQuery" value="${esc(S.ui.billQuery || '')}" placeholder="Client, invoice or order number" autocomplete="off"></div>
    <div class="filter-row" role="group" aria-label="Filter invoices">${[['all', 'All'], ['pending', 'Pending'], ['partially_paid', 'Part paid'], ['refund_due', 'Refund due'], ['paid', 'Paid'], ['void', 'Cancelled'], ['merged', 'Merged']].map(([v, l]) => `<button type="button" class="fchip" data-a="billFilter" data-v="${v}" aria-pressed="${f === v}">${L(l)}</button>`).join('')}</div>
    <div class="ledger">${rows.map(({ i, k, c }) => `<button type="button" class="row" data-a="go" data-to="invoice" data-id="${i.id}">
      <strong>${esc(c.name)}</strong><span class="mono">${i.id} · ${plural(i.lines.length, 'order')}</span>
      <span class="right"><b class="mono">${['void', 'merged'].includes(k.status) ? '—' : k.status === 'refund_due' ? inr(k.credit) : inr(k.status === 'paid' ? k.total : k.bal)}</b><br>${badge(k.status)}</span></button>`).join('') || `<div class="empty" style="margin:16px 0">${q ? `No bill matches “${esc(S.ui.billQuery)}”. Try the client’s name or an order number.` : 'No invoices match this filter.'}</div>`}</div>`;
};

const PAY_KIND = { payment: '', full: 'Marked fully paid · ', refund: 'Refunded · ', advance: 'Advance · ', moved: '' };
const payLabel = (p) => `${PAY_KIND[p.kind] ?? ''}${p.method}${p.order ? ` · for <span class="mono">${p.order}</span>` : ''}`;
SC.invoice = () => {
  const inv = invoice(N().p.id), c = invClient(inv), k = calc(inv);
  const open = k.bal > 0;
  if (inv.mergedInto) return `<div class="topbar">${backBtn()}</div>
    <h2 class="page-title mono" tabindex="-1" data-focus>${inv.id}</h2>
    <div class="banner soon" role="note">${icon('link', 16, 2)}<span>Merged into <button type="button" class="linkish mono" data-a="go" data-to="invoice" data-id="${inv.mergedInto}">${inv.mergedInto}</button> on ${esc(inv.mergedAt)} by ${esc(inv.mergedBy)}. Its orders, notes and payments now live there.</span></div>`;
  return `<div class="topbar">${backBtn()}${can('billing.create') ? `<button type="button" class="pill-btn" data-a="editInvoice"${off()}>${icon('edit', 16)} Edit</button>` : ''}</div>
    ${roBanner()}
    <article class="invoice" aria-labelledby="inv-title">
      <header class="inv-head">
        <div>${biz.logo ? `<img class="inv-logo" src="${biz.logo}" alt="">` : star(26, 'var(--hero-rose)')}<strong>${esc(biz.name)}</strong><small>${esc(biz.address)}${gstOn(inv) && biz.gstin ? `<br>GSTIN ${esc(biz.gstin)}` : ''}</small></div>
        <div class="inv-no"><small class="doc-kind">${gstOn(inv) ? 'Tax invoice' : 'Bill'}</small><b class="mono" id="inv-title" tabindex="-1" data-focus>${inv.id}</b><small>${inv.at.split(',')[0]}</small></div>
      </header>
      <div class="inv-to"><small>Billed to</small><strong>${esc(c.name)}</strong><span class="mono">+91 ${phoneFmt(c.phone)}</span></div>
      <table class="inv-lines">
        <thead><tr><th scope="col">Item</th><th scope="col" class="num">Amount</th></tr></thead>
        <tbody>${inv.lines.map(l => { const o = order(l.order), x = o && isCancelled(o); return `<tr class="${x ? 'struck' : ''}"><td><button type="button" class="cell-link plain mono small" data-a="open" data-id="${l.order}">${l.order}</button>${o ? `<small class="muted"> · ${dayLabel(dateOf(o.due))}</small>` : ''}<br>${esc(l.l)}${x ? '<small class="late-text"> · cancelled</small>' : ''}${o?.brief ? `<small class="line-note">${esc(o.brief)}</small>` : ''}${l.from ? `<small class="line-note">Moved from ${l.from}</small>` : ''}</td><td class="num mono">${inr(l.a)}</td></tr>`; }).join('')}
        ${inv.discounts.map(d => `<tr><td>Discount${d.l ? ` · ${esc(d.l)}` : ''}</td><td class="num mono">− ${inr(d.a)}</td></tr>`).join('')}
        ${inv.extras.map(x => `<tr><td>${esc(x.l)}</td><td class="num mono">+ ${inr(x.a)}</td></tr>`).join('')}</tbody>
      </table>
      <dl class="inv-sum">
        <div><dt>Subtotal</dt><dd class="mono">${inr(k.base)}</dd></div>
        ${gstOn(inv) ? `<div><dt>GST ${inv.gst}%</dt><dd class="mono">+ ${inr(k.gst)}</dd></div>` : ''}
        <div class="total"><dt>Total</dt><dd class="mono">${inr(k.total)}</dd></div>
      </dl>
      <div class="inv-pay"><h3>Payments ${badge(k.status)}</h3>
        ${inv.payments.map(p => `<div class="pay-line${p.kind === 'refund' ? ' refund' : ''}"><span><b class="mono">${p.kind === 'refund' ? '− ' : ''}${inr(p.amt)}</b> · ${payLabel(p)}<small>Recorded by ${p.by}, ${p.at}</small></span></div>`).join('') || '<p class="muted small">No payments yet.</p>'}
        <div class="pay-row strong"><span>Balance due</span><b class="mono">${inr(k.bal)}</b></div>
        ${k.credit ? `<div class="refund-box due"><div class="pay-row strong"><span>Refund due to ${esc(firstName(c.name))}</span><b class="mono">${inr(k.credit)}</b></div>${can('billing.record_payment') ? `<button type="button" class="primary sm" data-a="sheet" data-s="markRefunded"${off()}>Mark refunded</button>` : ''}<p class="hint">Pay the client outside the app, then mark it here. In-app refunds come with payments.</p></div>` : ''}
      </div>
      <footer class="inv-foot">Created by ${inv.by} · ${inv.at}. Invoice records can’t be changed after they’re created.</footer>
    </article>
    ${can('billing.create') ? `<div class="pad">${toggle('inv-gst', 'Charge GST on this bill', gstOn(inv) ? `${inv.gst}% · prints as a tax invoice with your GSTIN` : biz.gstin ? 'Off · prints as a plain bill' : 'Off · you’ll be asked for your GSTIN when you turn it on', gstOn(inv), 'invGst', off())}</div>` : ''}
    <div class="pad">
      ${open && can('billing.record_payment') ? `<div class="btn-pair"><button type="button" class="primary" data-a="sheet" data-s="recordPay"${off()}>Mark payment received</button><button type="button" class="ghost" data-a="sheet" data-s="markPaid"${off()}>Mark fully paid</button></div>` : ''}
      ${open && can('billing.send') ? `<h3 class="group-label flush">Ask ${esc(firstName(c.name))} to pay</h3>
        <button type="button" class="ghost" data-a="go" data-to="payQR" data-id="${inv.id}"${off()}>${icon('qr', 18)} Send UPI Pay now link and QR on WhatsApp</button>
        <button type="button" class="ghost" data-a="go" data-to="${biz.integrations.razorpay ? 'payLink' : 'paySetup'}" data-id="${inv.id}"${off()}>${icon('link', 18)} Send Razorpay payment link</button>` : ''}
      ${can('billing.merge') ? `<button type="button" class="ghost" data-a="sheet" data-s="addOrderToBill"${off()}>${icon('plus', 16, 2.2)} Add an earlier order to this bill</button>` : ''}
      <button type="button" class="ghost" data-a="sheet" data-s="pdf">${icon('share', 18)} ${k.status === 'paid' ? 'Send final invoice on WhatsApp' : 'Share invoice PDF'}</button>
      ${k.status === 'paid' ? `<div class="banner ok" role="note">${icon('check', 16, 2.4)}<span>Paid in full.</span></div>` : ''}
    </div>`;
};

SC.payQR = () => {
  const inv = invoice(N().p.id), c = invClient(inv), k = calc(inv);
  return `${head('Send balance on WhatsApp', { sub: `${esc(c.name)} · <span class="mono">${inv.id}</span>` })}
    <div class="pad">
      <div class="wa">
        <div class="wa-head">${icon('whatsapp', 18)} <span>WhatsApp to +91 ${phoneFmt(c.phone)}</span></div>
        <div class="wa-bubble qr-bubble">${qrSvg(biz.upi + inv.id + k.bal)}<span class="qr-cap">Scan to pay <b class="mono">${inr(k.bal)}</b> to <span class="mono">${esc(biz.upi)}</span></span></div>
        <div class="wa-bubble">${esc(fillMsg(waTemplates.paymentDue.text, null, inv)).replace(/\n/g, '<br>')}<span class="pay-now">${icon('link', 14, 2)} Pay now ${inr(k.bal)}</span><small>9:41 ✓✓</small></div>
        <div class="wa-bubble doc">${icon('file', 20)}<span><b>${inv.id}.pdf</b><small>Invoice with balance due</small></span></div>
      </div>
      <p class="hint">Pay now opens GPay, PhonePe, Paytm or any UPI app with the amount and invoice number filled in:</p>
      <span class="upi-link mono">${esc(upiLink(inv))}</span>
      <p class="hint">Without a payment gateway the app can’t see the money arrive. Tap Mark payment received when it shows in your bank.</p>
      <button type="button" class="primary" data-a="sendQR"${off()}>${icon('send', 18, 2)} Send on WhatsApp</button>
    </div>`;
};

SC.paySetup = () => {
  const d = S.d.rz || {};
  return `${head('Connect Razorpay', { sub: 'Connect once, then send a payment link from any invoice.' })}
    <div class="section"><ul class="benefits">
      <li>${icon('link', 18)}<span><b>One link, every method.</b> Clients pay by UPI, card or net banking.</span></li>
      <li>${icon('check', 18, 2.2)}<span><b>Marked paid for you.</b> The invoice updates when the payment lands.</span></li>
      <li>${icon('bills', 18)}<span><b>Settles next working day.</b> Money goes straight to your bank account.</span></li>
    </ul></div>
    <form class="pad" data-form="razorpay" novalidate>
      <p class="hint">In your Razorpay dashboard, open Settings, then API keys, and generate a key.</p>
      ${input({ id: 'rz-key', label: 'Key ID', model: 'd.rz.key', value: d.key, req: true, ph: 'rzp_live_…', ac: 'off' })}
      ${input({ id: 'rz-secret', label: 'Key secret', model: 'd.rz.secret', value: d.secret, req: true, type: 'password', ac: 'off', toggle: true })}
      <button type="submit" class="primary"${off()}>Connect Razorpay</button>
    </form>`;
};

const payMsg = (inv) => {
  const c = invClient(inv), k = calc(inv);
  return `Hi ${firstName(c.name)} ji 🙏\nYour balance at ${biz.name} is ${inr(k.bal)} (${inv.id}).\nPay securely here: rzp.io/l/an${inv.id.slice(-4)}k\nThank you!`;
};
SC.payLink = () => {
  const inv = invoice(N().p.id), c = invClient(inv), k = calc(inv);
  return `${head('Payment link', { sub: `${esc(c.name)} · <span class="mono">${inv.id}</span>` })}
    <div class="pad">
      <div class="kpi wide"><small>Link amount</small><b class="mono">${inr(k.bal)}</b><span>Full balance due</span></div>
      <div class="wa">
        <div class="wa-head">${icon('whatsapp', 18)} <span>WhatsApp to +91 ${phoneFmt(c.phone)}</span></div>
        <div class="wa-bubble">${esc(payMsg(inv)).replace(/\n/g, '<br>')}<small>9:41 ✓✓</small></div>
        <div class="wa-foot">UPI · Cards · Net banking</div>
      </div>
      <button type="button" class="primary" data-a="sendLink"${off()}>${icon('send', 18, 2)} Send on WhatsApp</button>
      <button type="button" class="ghost" data-a="copyLink">Copy link</button>
    </div>`;
};
SC.payLinkSent = () => {
  const inv = invoice(N().p.id), c = invClient(inv), k = calc(inv);
  const paid = k.status === 'paid';
  const steps = [['Link sent', 'WhatsApp, 9:41 AM', true], ['Opened by ' + firstName(c.name), paid ? '9:44 AM' : 'Waiting', paid], ['Payment received', paid ? inr(inv.payments.at(-1).amt) + ' via Razorpay' : 'Waiting', paid]];
  return `${head('Link sent', { sub: `${esc(c.name)} · <span class="mono">${inv.id}</span>` })}
    <div class="section"><ol class="timeline">${steps.map(([t, s, on]) => `<li class="${on ? 'on' : ''}"><span class="tl-dot">${on ? icon('check', 14, 2.6) : ''}</span><span><strong>${t}</strong><small>${s}</small></span></li>`).join('')}</ol></div>
    <div class="pad">
      ${paid ? `<div class="banner ok" role="note">${icon('check', 16, 2.4)}<span>Paid. The invoice is marked paid and settles to your bank next working day.</span></div>`
        : `<button type="button" class="ghost" data-a="simulatePay">Simulate ${esc(firstName(c.name))} paying (demo)</button>`}
      <button type="button" class="primary" data-a="backTo" data-to="invoice">Back to invoice</button>
    </div>`;
};
