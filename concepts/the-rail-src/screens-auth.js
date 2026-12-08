/* ── Screens registry ── */
const SC = {};
const steps = (n) => `<div class="steps" aria-hidden="true">${[1, 2, 3, 4].map(i => `<i class="${i <= n ? 'on' : ''}"></i>`).join('')}</div>`;

SC.splash = () => `
  <div class="welcome">
    <div class="welcome-top">
      <div class="welcome-mark">${star(58, 'var(--hero-rose)')}</div>
      <div class="wordmark xl">AlterNote</div>
      <div class="welcome-tag">Every stitch, noted</div>
    </div>
    <div class="welcome-body">
      <h2 tabindex="-1" data-focus>Your measurement register, order book and bill book in one app.</h2>
      <p>Made for boutiques and couture studios: clients, measurements, tailors and payments, in Hindi-English or English.</p>
    </div>
    <div class="welcome-actions">
      <button type="button" class="primary" data-a="go" data-to="signup" data-reset="1">Create boutique account</button>
      <button type="button" class="ghost on-hero" data-a="go" data-to="login" data-reset="1">I already have an account</button>
      <small>14-day free trial. No card needed.</small>
    </div>
  </div>`;

SC.signup = () => {
  const d = S.d.su;
  return `
  <div class="topbar">${backBtn('Welcome')}</div>
  <h2 class="page-title" tabindex="-1" data-focus>Create your boutique account</h2>
  <p class="page-sub">Step 1 of 4 · You sign in with your own number and password, and you become the first Admin.</p>${steps(1)}
  <form class="pad" data-form="signup" novalidate>
    <button type="button" class="ghost google" data-a="google">${icon('google', 18)} Continue with Google</button>
    <div class="or"><span>or fill in your details</span></div>
    <h3 class="group-label flush">You</h3>
    ${input({ id: 'su-owner', label: 'Your name', model: 'd.su.owner', value: d.owner, req: true, ac: 'name' })}
    ${input({ id: 'su-mobile', label: 'Your mobile number', model: 'd.su.mobile', value: d.mobile, req: true, prefix: '+91', type: 'tel', im: 'numeric', max: 10, ac: 'tel-national', hint: 'You sign in with this. We send a 6-digit code to confirm it.' })}
    ${input({ id: 'su-password', label: 'Your password', model: 'd.su.password', value: d.password, req: true, type: 'password', ac: 'new-password', toggle: true, hint: 'At least 8 characters.' })}
    <h3 class="group-label flush">Your boutique</h3>
    ${input({ id: 'su-boutique', label: 'Boutique name', model: 'd.su.boutique', value: d.boutique, req: true, ac: 'organization' })}
    ${input({ id: 'su-email', label: 'Email', model: 'd.su.email', value: d.email, req: true, type: 'email', ac: 'email', hint: d.google ? 'Filled from your Google account.' : '' })}
    ${input({ id: 'su-city', label: 'City', model: 'd.su.city', value: d.city, req: true, ac: 'address-level2' })}
    ${input({ id: 'su-username', label: 'Boutique code', model: 'd.su.username', value: d.username, req: true, prefix: '@', ac: 'off', hint: 'A short unique name for invite links, like alternote.in/priyacouture. Nobody types it to sign in.' })}
    ${input({ id: 'su-gstin', label: 'GSTIN (optional)', model: 'd.su.gstin', value: d.gstin, max: 15, hint: 'Only if you charge GST. You can add it later, or the first time you turn GST on for a bill.' })}
    <button type="submit" class="primary">Send verification code</button>
    <p class="fine-print">Already registered? <button type="button" class="linkish" data-a="go" data-to="login" data-reset="1">Sign in</button></p>
  </form>`;
};

SC.otp = () => {
  const m = S.otp.mode || 'signup';
  return `
  <div class="topbar">${backBtn(m === 'signup' ? 'Edit details' : 'Back')}</div>
  <h2 class="page-title" tabindex="-1" data-focus>${m === 'signup' ? 'Check your messages' : 'Confirm it’s your number'}</h2>
  <p class="page-sub">${m === 'signup' ? 'Step 2 of 4 · ' : ''}Enter the 6-digit code sent to <span class="mono">+91 ${phoneFmt(S.otp.mobile)}</span>.</p>${m === 'signup' ? steps(2) : ''}
  <form class="pad" data-form="otp" novalidate>
    <fieldset class="otp" aria-describedby="otp-err otp-timer">
      <legend class="sr">Verification code</legend>
      ${[0, 1, 2, 3, 4, 5].map(i => `<input id="otp-${i}" class="otp-box mono" inputmode="numeric" ${i === 0 ? 'autocomplete="one-time-code"' : 'autocomplete="off"'} aria-label="Digit ${i + 1}">`).join('')}
    </fieldset>
    <div class="ferr center" id="otp-err" role="alert"></div>
    <p class="hint center" id="otp-timer">Code expires in 5:00</p>
    <button type="submit" class="primary">${m === 'signup' ? 'Verify and create account' : 'Verify'}</button>
    <button type="button" class="ghost" id="otp-resend" data-a="resend" disabled>Send a new code in 60s</button>
    <p class="demo-note">Demo code: <span class="mono">482913</span></p>
  </form>`;
};

SC.setup = () => `
  <h2 class="page-title" tabindex="-1" data-focus style="margin-top:18px">Set up ${esc(biz.name)}</h2>
  <p class="page-sub">Step 3 of 4 · This appears on your invoices.</p>${steps(3)}
  <div class="pad">
    <div class="field"><span class="flabel">Logo</span>
      <label class="logo-drop" for="logo-file">${biz.logo ? `<img src="${biz.logo}" alt="Boutique logo">` : `${icon('camera', 22)}<span>Add your logo</span>`}</label>
      <input type="file" id="logo-file" accept="image/*" class="sr" data-a-change="logo">
      <div class="hint">PNG or JPG. Shown on invoices and payment messages.</div></div>
    ${input({ id: 'bz-address', label: 'Shop address', model: 'd.bz.address', value: S.d.bz?.address ?? biz.address, type: 'textarea' })}
    ${input({ id: 'bz-upi', label: 'UPI ID for payments', model: 'd.bz.upi', value: S.d.bz?.upi ?? biz.upi, hint: 'Used for the QR code on payment messages.' })}
    ${pick('Default GST rate', 'd.bz.gst', [['0', '0%'], ['5', '5%'], ['12', '12%'], ['18', '18%']], String(S.d.bz?.gst ?? biz.gstRate))}
    ${toggle('bz-names', 'Tailors see client first names', 'Turn off to show tailors the order number only.', S.d.bz?.names ?? biz.tailorNames, 'bzNames')}
    <button type="button" class="primary" data-a="setupNext">Continue</button>
  </div>`;

/* Measurement sheets: search the common library, Blank canvas is always pinned at the top. */
SC.onTemplates = () => {
  const d = S.d.ot;
  const q = (S.ui.pq.onTpl || '').trim().toLowerCase();
  const list = TEMPLATE_LIBRARY.filter(t => !q || t.name.toLowerCase().includes(q) || t.fields.some(f => field(f).label.toLowerCase().includes(q)));
  const count = d.sel.length + d.custom.length;
  return `
  <h2 class="page-title" tabindex="-1" data-focus style="margin-top:18px">Pick your measurement sheets</h2>
  <p class="page-sub">Step 4 of 4 · Choose the garments you make. You can edit fields any time.</p>${steps(4)}
  <div class="pad">
    <div class="blank-card">
      <div><strong>Blank canvas</strong><span>Start a sheet from scratch and pick its fields later.</span></div>
      <div class="blank-row"><label class="sr" for="ot-blank">Name for a blank sheet</label><input id="ot-blank" data-model="d.ot.blank" value="${esc(d.blank || '')}" placeholder="For example, Indo-western jacket">
        <button type="button" class="ghost sm" data-a="otBlank">${icon('plus', 16, 2.2)} Add</button></div>
      <div class="ferr" id="ot-blank-err" role="alert"></div>
      ${d.custom.length ? `<div class="sp-selected">${d.custom.map((c, i) => `<span class="sp-chip">${esc(c.name)}<button type="button" data-a="otRemoveCustom" data-i="${i}" aria-label="Remove ${esc(c.name)}">${icon('close', 12, 2.6)}</button></span>`).join('')}</div>` : ''}
    </div>
    <div class="search">${icon('search', 18)}<label class="sr" for="ot-search">Search common sheets</label><input id="ot-search" data-live="pq.onTpl" value="${esc(S.ui.pq.onTpl || '')}" placeholder="Search blouse, lehenga, sherwani…" autocomplete="off"></div>
    <div class="tpl-picks">${list.map(t => `
      <button type="button" class="tpl-pick" data-a="tplSel" data-id="${t.id}" data-k="tpl:${t.id}" aria-pressed="${d.sel.includes(t.id)}">
        <span class="tick">${icon('check', 16, 2.6)}</span>
        <strong>${t.name}</strong><span>${t.fields.slice(0, 5).map(f => field(f).label).join(', ')}${t.fields.length > 5 ? ` and ${t.fields.length - 5} more` : ''}</span>
      </button>`).join('') || `<p class="muted">No common sheet matches “${esc(S.ui.pq.onTpl)}”. Use Blank canvas above to make your own.</p>`}</div>
    <div class="ferr" id="tpl-err" role="alert"></div>
    <button type="button" class="primary sticky-cta" data-a="tplNext">Continue with ${plural(count, 'sheet')}</button>
  </div>`;
};

SC.onDone = () => `
  <div class="done-hero">
    <div class="done-tag"><span class="hole"></span><span class="mono">ORD-2025-0001-1</span><strong>Ready for your first order</strong></div>
    <h2 class="page-title center" tabindex="-1" data-focus>${esc(biz.name)} is set up</h2>
    <p class="page-sub center">Your 14-day free trial ends on 8 May. Nothing is deleted when it ends.</p>
  </div>
  <div class="pad">
    <ul class="checklist">
      <li>${icon('check', 18, 2.4)} Admin account for ${esc(me().name)}</li>
      <li>${icon('check', 18, 2.4)} ${plural(templates.length, 'measurement sheet')}</li>
      <li class="todo">${icon('team', 18, 2)} Next: review roles, then add your team in Studio</li>
    </ul>
    <button type="button" class="primary" data-a="enterApp" data-id="priya">Open my orders</button>
  </div>`;

/* Sign in: every person has their own login inside a boutique. The number finds the boutique. */
const tenantsFor = (phone) => [...(staff.some(s => s.phone === phone && s.active) ? [{ id: 'home', name: biz.name, city: biz.city }] : []), ...OTHER_TENANTS.filter(t => t.phones.includes(phone))];
const lockBanner = () => S.login.lockedUntil > Date.now() ? `<div class="banner late" role="alert">${icon('lock', 16, 2)}<span>Too many wrong passwords. Try again in <b class="mono" id="lock-timer">10:00</b>. <button type="button" class="linkish" data-a="clearLock">Skip the wait (demo)</button></span></div>` : '';
SC.login = () => `
  <div class="topbar">${backBtn('Welcome')}</div>
  <div class="login-mark">${star(40)}<span class="wordmark">AlterNote</span></div>
  <h2 class="page-title" tabindex="-1" data-focus>Sign in</h2>
  <p class="page-sub">Use your own mobile number. We find your boutique from it.</p>
  <form class="pad" data-form="loginNumber" novalidate>
    ${input({ id: 'li-phone', label: 'Mobile number', model: 'd.li.phone', value: S.d.li?.phone, req: true, prefix: '+91', type: 'tel', im: 'numeric', max: 10, ac: 'tel-national' })}
    <button type="submit" class="primary">Continue</button>
    <p class="fine-print">New to AlterNote? <button type="button" class="linkish" data-a="go" data-to="signup" data-reset="1">Start a boutique</button></p>
    <p class="demo-note">Demo numbers: Priya <span class="mono">98765 43210</span> · Ramesh, in two boutiques <span class="mono">98765 43212</span> · Salma, first sign-in <span class="mono">98765 43214</span> · not added <span class="mono">99999 00000</span></p>
  </form>`;

SC.loginPick = () => {
  const list = tenantsFor(S.d.li.phone);
  return `
  <div class="topbar">${backBtn('Change number')}</div>
  <h2 class="page-title" tabindex="-1" data-focus>Choose your boutique</h2>
  <p class="page-sub"><span class="mono">+91 ${phoneFmt(S.d.li.phone)}</span> works at ${plural(list.length, 'boutique')}. Each has its own password.</p>
  <div class="ledger" style="margin:8px 18px">${list.map(t => `<button type="button" class="convo" data-a="loginTenant" data-id="${t.id}"><span class="av group" style="width:44px;height:44px" aria-hidden="true">${icon('store', 20)}</span><span class="convo-main"><strong>${esc(t.name)}</strong><small>${esc(t.city)}</small></span><span class="convo-side">${icon('chev', 18)}</span></button>`).join('')}</div>`;
};

SC.loginNone = () => `
  <div class="topbar">${backBtn('Change number')}</div>
  <div class="pin-wrap">
    <span class="av group" style="width:72px;height:72px" aria-hidden="true">${icon('team', 32)}</span>
    <h2 class="page-title center" tabindex="-1" data-focus>No boutique has added this number</h2>
    <p class="page-sub center"><span class="mono">+91 ${phoneFmt(S.d.li.phone)}</span> isn’t on any team yet. Ask the boutique owner to add you in Studio, Team. You’ll get a WhatsApp invite.</p>
    <div class="pad" style="width:100%"><button type="button" class="primary" data-a="go" data-to="signup" data-reset="1">Start my own boutique</button>
    <button type="button" class="ghost" data-a="back">Try another number</button></div>
  </div>`;

SC.loginPass = () => {
  const s = staff.find(x => x.phone === S.d.li.phone && x.active);
  return `
  <div class="topbar">${backBtn('Change number')}</div>
  <div class="pin-wrap">${av(s, 64, 'squircle')}</div>
  <h2 class="page-title center" tabindex="-1" data-focus>Hi ${esc(firstName(s.name))}</h2>
  <p class="page-sub center">${esc(biz.name)} · <span class="mono">+91 ${phoneFmt(s.phone)}</span></p>
  <form class="pad" data-form="loginPass" novalidate>
    ${lockBanner()}
    ${s.password ? '' : `<div class="banner soon" role="note">${icon('key', 16, 2)}<span>First time? Use the temporary password ${esc(firstName(staff.find(x => x.owner).name))} sent you. You’ll set your own next.</span></div>`}
    ${input({ id: 'li-pass', label: s.password ? 'Password' : 'Temporary password', model: 'd.li.pass', value: '', req: true, type: 'password', ac: 'current-password', toggle: true })}
    <div class="ferr" id="li-err" role="alert"></div>
    <button type="submit" class="primary"${S.login.lockedUntil > Date.now() ? ' disabled' : ''}>Sign in</button>
    <p class="fine-print"><button type="button" class="linkish" data-a="forgotPass">Forgot password?</button></p>
    <p class="demo-note">Demo password: <span class="mono">${s.password ? 'boutique' : esc(s.tempPass)}</span></p>
  </form>`;
};

SC.setPass = () => `
  <h2 class="page-title" tabindex="-1" data-focus style="margin-top:18px">Set your own password</h2>
  <p class="page-sub">${S.otp?.mode === 'reset' ? 'Your number is confirmed. Choose a new password.' : 'Only you will know it. Your boutique’s temporary password stops working.'}</p>
  <form class="pad" data-form="setPass" novalidate>
    ${input({ id: 'sp-pass', label: 'New password', model: 'd.sp.pass', value: '', req: true, type: 'password', ac: 'new-password', toggle: true, hint: 'At least 8 characters.' })}
    ${input({ id: 'sp-pin', label: 'App PIN', model: 'd.sp.pin', value: S.d.sp?.pin || '', req: true, im: 'numeric', max: 4, hint: '4 digits. Opens the app each day; fingerprint works too.' })}
    <button type="submit" class="primary">Save and open AlterNote</button>
  </form>`;

SC.pin = () => {
  const s = person(N().p.id), entry = S.d.pin || '';
  return `
  <div class="topbar"><span class="mini-brand">${star(20)} AlterNote</span><button type="button" class="linkish" data-a="logout">Not you? Sign out</button></div>
  <div class="pin-wrap">
    ${av(s, 72, 'squircle')}
    <h2 class="page-title center" tabindex="-1" data-focus>Hi ${esc(firstName(s.name))}, enter your PIN</h2>
    <p class="page-sub center">${esc(biz.name)}</p>
    <div class="pin-dots${S.d.pinShake ? ' shake' : ''}" aria-live="polite" aria-label="${entry.length} of 4 digits entered">${[0, 1, 2, 3].map(i => `<i class="${i < entry.length ? 'on' : ''}"></i>`).join('')}</div>
    <div class="ferr center" role="alert">${esc(S.d.pinErr || '')}</div>
    <div class="keypad">${['1', '2', '3', '4', '5', '6', '7', '8', '9', '', '0', 'del'].map(k => k === '' ? '<span></span>' : k === 'del'
      ? `<button type="button" data-a="pinKey" data-v="del" aria-label="Delete last digit">${icon('backspace', 22)}</button>`
      : `<button type="button" data-a="pinKey" data-v="${k}" class="mono">${k}</button>`).join('')}</div>
    <button type="button" class="ghost" data-a="fingerprint">${icon('finger', 20)} Use fingerprint</button>
    <p class="demo-note">Demo PIN: <span class="mono">1234</span></p>
  </div>`;
};
