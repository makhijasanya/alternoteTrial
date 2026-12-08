/* ── Seed data: one sample boutique, dated around Thu 24 Apr 2025 ── */
const TODAY = new Date(2025, 3, 24);
const STAGES = ['Received', 'In progress', 'For fitting', 'Fitting approved', 'Completed', 'Delivered'];
const FITTING = 2, FIT_OK = 3, COMPLETED = 4, DELIVERED = 5;
// Stages that message the client on WhatsApp. Fitting approved and Completed are internal.
const CLIENT_STAGE_MSG = { 1: 'progress', 2: 'fitting', 5: 'delivered' };

/* Field library. kind 'body' = stored on the client as full-body measurements.
   kind 'garment' = only used inside templates, stored on the order. */
const ZONES = { upper: 'Upper body', lower: 'Lower body', full: 'Full length' };
const F = (id, label, zone, kind = 'body', extra = {}) => ({ id, label, zone, kind, type: 'numeric', unit: 'in', ...extra });
const FIELD_LIBRARY = [
  F('bust', 'Bust', 'upper'), F('upbust', 'Upper bust', 'upper'), F('underbust', 'Under bust', 'upper'), F('chest', 'Chest', 'upper'),
  F('shoulder', 'Shoulder', 'upper'), F('neck', 'Neck round', 'upper'), F('armhole', 'Armhole', 'upper'), F('bicep', 'Bicep', 'upper'),
  F('wrist', 'Wrist', 'upper'), F('arm', 'Arm length', 'upper'), F('back', 'Back length', 'upper'), F('front', 'Front length', 'upper'), F('apex', 'Apex point', 'upper'),
  F('waist', 'Waist', 'lower'), F('hip', 'Hip', 'lower'), F('thigh', 'Thigh', 'lower'), F('knee', 'Knee', 'lower'), F('calf', 'Calf', 'lower'),
  F('ankle', 'Ankle', 'lower'), F('inseam', 'Inseam', 'lower'), F('wtk', 'Waist to knee', 'lower'), F('wtf', 'Waist to floor', 'lower'),
  F('height', 'Height', 'full'),
  F('neckf', 'Front neck depth', 'upper', 'garment'), F('neckb', 'Back neck depth', 'upper', 'garment'), F('sleeve', 'Sleeve length', 'upper', 'garment'),
  F('sleeveRound', 'Sleeve round', 'upper', 'garment'), F('blength', 'Blouse length', 'upper', 'garment'),
  F('klength', 'Kurti length', 'full', 'garment'), F('slength', 'Sherwani length', 'full', 'garment'), F('glength', 'Gown length', 'full', 'garment'),
  F('llength', 'Lehenga length', 'lower', 'garment'), F('plength', 'Pant length', 'lower', 'garment'), F('bottom', 'Bottom round', 'lower', 'garment'),
  F('flare', 'Flare', 'lower', 'garment', { type: 'select', unit: '', options: ['Kali', 'A-line', 'Mermaid', 'Circular'] }),
  F('dlength', 'Dupatta length', 'full', 'garment'), F('dwidth', 'Dupatta width', 'full', 'garment'),
];
const field = (id) => FIELD_LIBRARY.find(f => f.id === id);
const BODY_FIELDS = () => FIELD_LIBRARY.filter(f => f.kind === 'body');

/* Common templates AlterNote offers to every boutique. */
const TEMPLATE_LIBRARY = [
  { id: 'blouse', name: 'Blouse', fields: ['bust', 'upbust', 'underbust', 'waist', 'shoulder', 'armhole', 'sleeve', 'sleeveRound', 'blength', 'neckf', 'neckb', 'apex'] },
  { id: 'sareeblouse', name: 'Saree blouse', fields: ['bust', 'underbust', 'waist', 'shoulder', 'armhole', 'sleeve', 'blength', 'neckf', 'neckb'] },
  { id: 'lehenga', name: 'Lehenga', fields: ['waist', 'hip', 'llength', 'flare'] },
  { id: 'dupatta', name: 'Dupatta', fields: ['dlength', 'dwidth'] },
  { id: 'kurti', name: 'Kurti', fields: ['bust', 'waist', 'hip', 'shoulder', 'armhole', 'sleeve', 'klength', 'neckf'] },
  { id: 'salwar', name: 'Salwar', fields: ['waist', 'hip', 'thigh', 'knee', 'ankle', 'plength'] },
  { id: 'churidar', name: 'Churidar', fields: ['waist', 'hip', 'thigh', 'knee', 'calf', 'ankle', 'plength'] },
  { id: 'sharara', name: 'Sharara', fields: ['waist', 'hip', 'wtf', 'bottom'] },
  { id: 'palazzo', name: 'Palazzo', fields: ['waist', 'hip', 'plength', 'bottom'] },
  { id: 'pant', name: 'Pant', fields: ['waist', 'hip', 'thigh', 'knee', 'inseam', 'plength', 'bottom'] },
  { id: 'anarkali', name: 'Anarkali', fields: ['bust', 'waist', 'shoulder', 'armhole', 'sleeve', 'klength', 'flare'] },
  { id: 'gown', name: 'Gown', fields: ['bust', 'waist', 'hip', 'shoulder', 'sleeve', 'glength', 'flare'] },
  { id: 'petticoat', name: 'Petticoat', fields: ['waist', 'hip', 'wtf'] },
  { id: 'sherwani', name: 'Sherwani', fields: ['chest', 'waist', 'shoulder', 'neck', 'sleeve', 'slength'] },
  { id: 'kurta', name: 'Kurta (men)', fields: ['chest', 'waist', 'shoulder', 'neck', 'sleeve', 'klength'] },
  { id: 'nehru', name: 'Nehru jacket', fields: ['chest', 'waist', 'shoulder', 'neck', 'back'] },
];
const fromLib = (id) => { const t = TEMPLATE_LIBRARY.find(x => x.id === id); return { id: t.id, name: t.name, fields: t.fields.slice() }; };
const templates = ['blouse', 'lehenga', 'dupatta', 'kurti', 'salwar', 'sharara', 'anarkali', 'petticoat', 'sherwani'].map(fromLib);

/* Permissions. Stage and cancel use three modes: direct, request, none. */
const PERMS = [
  { cat: 'Clients', keys: [['clients.view', 'View client profiles'], ['clients.add', 'Add clients'], ['clients.edit', 'Edit clients'], ['clients.delete', 'Delete clients']] },
  { cat: 'Orders', keys: [['orders.view', 'See all orders'], ['orders.create', 'Create orders'], ['orders.edit', 'Edit order details'], ['orders.approve', 'Approve requests from the team']] },
  { cat: 'Measurements', keys: [['measurements.view', 'View measurements'], ['measurements.edit', 'Edit measurements']] },
  { cat: 'Billing', keys: [['billing.view', 'View invoices'], ['billing.create', 'Create and edit invoices'], ['billing.send', 'Send payment requests'], ['billing.record_payment', 'Record payments'], ['billing.merge', 'Add earlier orders to a bill']] },
  { cat: 'Settings', keys: [['settings.business', 'Business profile'], ['settings.staff', 'Team'], ['settings.roles', 'Roles'], ['settings.templates', 'Measurement sheets']] },
];
const ALL_PERMS = PERMS.flatMap(c => c.keys.map(k => k[0]));
const MODES = [['direct', 'Change directly'], ['request', 'Ask for approval'], ['none', 'Can’t change']];
const CANCEL_MODES = [['direct', 'Cancel directly'], ['request', 'Ask for approval'], ['none', 'Can’t cancel']];

const biz = {
  name: 'Priya’s Couture Studio', username: 'priyacouture', password: 'boutique', city: 'Jaipur',
  phone: '9876543210', email: 'priya.mehta@gmail.com', gstin: '08ABCDE1234F1Z5', upi: 'priyacouture@okhdfc',
  address: '14 Bapu Bazaar, Jaipur 302003', logo: null, gstRate: 5,
  tailorNames: true, plan: 'free_trial', managerVisibility: 'auto', rolesReviewed: true,
  integrations: { razorpay: false, shiprocket: false, whatsapp: true },
  unit: 'in', waLang: 'en',
  rem: { fitting: { on: true }, before: { on: true, days: 1 }, after1: { on: true, days: 3 }, after2: { on: true, days: 7 } },
  notify: { delivery: true, overdue: true, newOrder: true, approvals: true, payment: true, summary: true, whatsapp: true },
};

const roles = [
  { id: 'admin', name: 'Admin', isDefault: true, color: '#d9385e', perms: ALL_PERMS.slice(), stage: 'direct', cancel: 'direct' },
  { id: 'manager', name: 'Manager', isDefault: true, color: '#4a6b78', perms: ['clients.view', 'clients.add', 'clients.edit', 'orders.view', 'orders.create', 'orders.edit', 'orders.approve', 'measurements.view', 'measurements.edit'], stage: 'direct', cancel: 'direct' },
  { id: 'help', name: 'Help', isDefault: true, color: '#3b5ba9', perms: ['clients.view', 'clients.add', 'clients.edit', 'orders.view', 'orders.edit', 'measurements.view', 'measurements.edit'], stage: 'request', cancel: 'request' },
  { id: 'tailor', name: 'Tailor', isDefault: true, color: '#2f7d5b', perms: ['measurements.view'], stage: 'request', cancel: 'none' },
  { id: 'emb', name: 'Embroiderer', isDefault: false, color: '#a8741f', perms: ['measurements.view'], stage: 'request', cancel: 'none' },
];

const staff = [
  { id: 'priya', name: 'Priya Mehta', role: 'admin', phone: '9876543210', pin: '1234', password: 'boutique', tries: 0, locked: false, active: true, owner: true, bg: '#d9385e', fg: '#ffffff' },
  { id: 'anika', name: 'Anika Singh', role: 'manager', phone: '9876543211', pin: '1234', password: 'boutique', tries: 0, locked: false, active: true, bg: '#e3ecef', fg: '#355361' },
  { id: 'ramesh', name: 'Ramesh Kumar', role: 'tailor', phone: '9876543212', pin: '1234', password: 'boutique', tries: 0, locked: false, active: true, bg: '#e4f2ea', fg: '#2f7d5b' },
  { id: 'mohan', name: 'Mohan Joshi', role: 'tailor', phone: '9876543213', pin: '1234', password: 'boutique', tries: 0, locked: false, active: true, bg: '#f6ead2', fg: '#8a5f17' },
  { id: 'salma', name: 'Salma Khan', role: 'emb', phone: '9876543214', pin: '1234', password: null, tempPass: 'salma123', tries: 0, locked: false, active: true, bg: '#f4e4ee', fg: '#8c2f63' },
];

// Other boutiques on AlterNote. Each has its own users; the same number can be a user in more than one.
const OTHER_TENANTS = [{ id: 'rang', name: 'Rang Boutique', city: 'Jaipur', phones: ['9876543212'] }];

const tags = ['Rush', 'Bridal', 'VIP', 'New design'];
const CLIENT_TAGS = ['Bridal', 'VIP', 'Regular', 'Referral'];

const clients = [
  { id: 1, name: 'Meera Kapoor', phone: '9810000001', email: 'meera.kapoor@gmail.com', birthday: '1994-03-12', anniversary: '2025-05-02', since: 'Jan 2022', tags: ['Bridal', 'VIP'], lifetime: 62000,
    notes: 'Prefers 0.5 in extra on the waist. Wants at least two blouse fittings. Favourite fabric: Banarasi silk.', bodyBy: 'Priya, 12 Apr',
    body: { bust: 36, upbust: 34, underbust: 30, shoulder: 14.5, armhole: 7.5, arm: 22, back: 15, front: 16, apex: 9.5, waist: 28, hip: 38, thigh: 22, knee: 15, wtf: 41, height: 64 } },
  { id: 2, name: 'Sneha Rao', phone: '9810000002', email: 'sneha.rao@gmail.com', birthday: '1990-07-22', anniversary: '', since: 'Mar 2023', tags: ['Regular'], lifetime: 24000, notes: '', bodyBy: 'Anika, 2 Apr',
    body: { bust: 34, shoulder: 13.5, armhole: 7, arm: 21, back: 14, front: 15, waist: 26, hip: 36, height: 62 } },
  { id: 3, name: 'Anita Sharma', phone: '9810000003', email: '', birthday: '1988-06-05', anniversary: '2012-11-25', since: 'Jun 2023', tags: ['Bridal'], lifetime: 34000,
    notes: 'Likes flared silhouettes and heavy embroidery.', bodyBy: 'Priya, 18 Mar',
    body: { bust: 38, shoulder: 14, arm: 22, waist: 30, hip: 40, wtf: 40 } },
  { id: 4, name: 'Pooja Gupta', phone: '9810000004', email: 'pooja.g@gmail.com', birthday: '1996-05-11', anniversary: '', since: 'Sep 2024', tags: ['Regular'], lifetime: 8400, notes: '', bodyBy: 'Priya, 9 Feb',
    body: { bust: 36, shoulder: 14, waist: 28, hip: 38 } },
  { id: 5, name: 'Nisha Verma', phone: '9810000005', email: 'nisha.verma@gmail.com', birthday: '1992-12-01', anniversary: '', since: 'Feb 2022', tags: ['VIP'], lifetime: 44000,
    notes: 'Very precise about measurements. Always wants a printed receipt.', bodyBy: 'Anika, 20 Apr',
    body: { bust: 35, shoulder: 13.5, armhole: 7.25, arm: 21.5, back: 14.5, front: 15.5, waist: 27, hip: 37, height: 63 } },
  { id: 6, name: 'Aarti Malhotra', phone: '9811200011', email: '', birthday: '', anniversary: '', since: 'Aug 2024', tags: ['Regular'], lifetime: 0, notes: '', bodyBy: '', body: {} },
  { id: 7, name: 'Bhavna Iyer', phone: '9811200012', email: '', birthday: '', anniversary: '', since: 'Aug 2024', tags: ['Regular'], lifetime: 0, notes: '', bodyBy: '', body: {} },
  { id: 8, name: 'Divya Menon', phone: '9811200013', email: '', birthday: '', anniversary: '', since: 'Aug 2024', tags: ['Regular'], lifetime: 0, notes: '', bodyBy: '', body: {} },
  { id: 9, name: 'Esha Khanna', phone: '9811200014', email: '', birthday: '', anniversary: '', since: 'Aug 2024', tags: ['Regular'], lifetime: 0, notes: '', bodyBy: '', body: {} },
  { id: 10, name: 'Farah Siddiqui', phone: '9811200015', email: '', birthday: '', anniversary: '', since: 'Aug 2024', tags: ['Regular'], lifetime: 0, notes: '', bodyBy: '', body: {} },
  { id: 11, name: 'Harleen Kaur', phone: '9811200016', email: '', birthday: '', anniversary: '', since: 'Aug 2024', tags: ['Regular'], lifetime: 0, notes: '', bodyBy: '', body: {} },
  { id: 12, name: 'Ishita Bose', phone: '9811200017', email: '', birthday: '', anniversary: '', since: 'Aug 2024', tags: ['Regular'], lifetime: 0, notes: '', bodyBy: '', body: {} },
  { id: 13, name: 'Kavya Reddy', phone: '9811200018', email: '', birthday: '', anniversary: '', since: 'Aug 2024', tags: ['Regular'], lifetime: 0, notes: '', bodyBy: '', body: {} },
  { id: 14, name: 'Ritu Agarwal', phone: '9811200019', email: '', birthday: '', anniversary: '', since: 'Aug 2024', tags: ['Regular'], lifetime: 0, notes: '', bodyBy: '', body: {} },
  { id: 15, name: 'Simran Bedi', phone: '9811200020', email: '', birthday: '', anniversary: '', since: 'Aug 2024', tags: ['Regular'], lifetime: 0, notes: '', bodyBy: '', body: {} },
  { id: 16, name: 'Tanvi Desai', phone: '9811200021', email: '', birthday: '', anniversary: '', since: 'Aug 2024', tags: ['Regular'], lifetime: 0, notes: '', bodyBy: '', body: {} },
  { id: 17, name: 'Zoya Ahmed', phone: '9811200022', email: '', birthday: '', anniversary: '', since: 'Aug 2024', tags: ['Regular'], lifetime: 0, notes: '', bodyBy: '', body: {} },
];

const part = (tpl, v = {}, done = false, name = null, by = null) => ({ tpl, name: name || (tpl ? TEMPLATE_LIBRARY.find(t => t.id === tpl)?.name : 'Custom'), v, done, by });
const ord = (group, suffix, o) => ({ id: `ORD-2025-${String(group).padStart(4, '0')}-${suffix}`, group, suffix, type: 'order', status: 'active', manager: null, pending: null, cancel: null, refs: 0, tags: [], by: 'Priya', at: '10 Apr', ...o });

const orders = [
  ord(89, 1, { client: 1, title: 'Bridal set', tailors: ['ramesh', 'salma'], stage: 1, tags: ['Rush', 'Bridal'], due: [2025, 3, 27], fit: [2025, 3, 25], refs: 3, inv: 'INV-2025-0041', amount: 36500,
    brief: 'Heavy embroidery on a Banarasi base, sage green dupatta. Flare panels, not A-line. Start with the skirt.',
    parts: [part('blouse', { bust: 36, upbust: 34, underbust: 30, waist: 28.5, shoulder: 14.5, armhole: 7.5, sleeve: 11, blength: 14, neckf: 7, neckb: 9, apex: 9.5 }, true, null, ['ramesh']),
      part('lehenga', { waist: 28.5, hip: 38, llength: 41, flare: 'Kali' }, false, null, ['ramesh']), part('dupatta', { dlength: 98, dwidth: 44 }, false, null, ['salma'])] }),
  ord(89, 2, { client: 1, title: 'Reception blouse', tailors: ['mohan'], stage: 0, due: [2025, 4, 2], refs: 1, inv: 'INV-2025-0041', amount: 6500,
    brief: 'Gold tissue blouse to wear with her own saree. Elbow sleeves.', parts: [part('blouse', { bust: 36, waist: 28, shoulder: 14.5, armhole: 7.5, sleeve: 12, blength: 14.5, neckf: 6.5, neckb: 8 })] }),
  ord(83, 1, { client: 5, title: 'Anarkali suit', tailors: ['mohan'], stage: 2, tags: ['VIP'], due: [2025, 3, 25], fit: [2025, 3, 25], refs: 2, inv: 'INV-2025-0038', amount: 12000, at: '8 Apr',
    brief: 'Ivory georgette anarkali with gota patti on the yoke. Full sleeves, 46 in length.',
    parts: [part('anarkali', { bust: 35, waist: 27, shoulder: 13.5, armhole: 7.25, sleeve: 21.5, klength: 46, flare: 'Circular' }, true), part('churidar', { waist: 27, hip: 37, ankle: 9, plength: 40 }, true)] }),
  ord(82, 1, { client: 3, title: 'Dupatta edging', tailors: ['mohan'], stage: 4, due: [2025, 3, 22], refs: 1, inv: 'INV-2025-0037', amount: 1800, at: '15 Apr',
    brief: 'Add zari lace border on all four sides of the client’s own dupatta.', parts: [part('dupatta', { dlength: 96, dwidth: 42 }, true)] }),
  ord(88, 1, { client: 2, title: 'Blouse and petticoat', tailors: ['mohan'], stage: 2, due: [2025, 4, 2], refs: 2, inv: 'INV-2025-0040', amount: 4800, at: '12 Apr',
    brief: 'Green silk blouse with mirror work embroidery. Backless design with a tassel tie.',
    parts: [part('blouse', { bust: 34, waist: 26, shoulder: 13.5, armhole: 7, sleeve: 6, blength: 13.5, neckf: 7, neckb: 10 }, true), part('petticoat', { waist: 26, hip: 36, wtf: 39 })] }),
  ord(86, 1, { client: 5, title: 'Blouse', tailors: ['ramesh'], stage: 1, tags: ['VIP'], due: [2025, 4, 5], refs: 1, inv: 'INV-2025-0039', amount: 8500, at: '14 Apr', pending: 'apr-1',
    brief: 'Royal blue silk blouse, boat neckline, sleeveless.', parts: [part('blouse', { bust: 35, waist: 27, shoulder: 13.5, armhole: 7.25, blength: 14, neckf: 4, neckb: 6 }, true)] }),
  ord(87, 1, { client: 3, title: 'Sharara set', tailors: ['ramesh', 'salma'], stage: 0, tags: ['Bridal'], due: [2025, 4, 8], refs: 4, inv: 'INV-2025-0042', amount: 28000, at: '21 Apr',
    brief: 'Heavy embroidery sharara with a flared dupatta in royal blue.',
    parts: [part('kurti', { bust: 38, waist: 30, hip: 40, shoulder: 14, sleeve: 22, klength: 34 }, false, null, ['ramesh']), part('sharara', { waist: 30, hip: 40, wtf: 40, bottom: 60 }, false, null, ['ramesh']), part('dupatta', { dlength: 98, dwidth: 44 }, false, null, ['salma'])] }),
  { id: 'ALT-2025-0011', type: 'alteration', status: 'active', client: 2, title: 'Cotton blouse', madeHere: true, tailors: ['mohan'], manager: null, stage: 2, tags: [], due: [2025, 4, 12], refs: 1, inv: null, amount: 1500, by: 'Priya', at: '19 Apr', pending: null, cancel: null, parts: [],
    brief: 'Take the waist in and shorten the right sleeve only. Do not touch the neckline.',
    changes: [{ field: 'Waist', cur: '28', tgt: '26' }, { field: 'Right sleeve', cur: '21', tgt: '19.5' }, { field: 'Neckline', cur: '—', tgt: 'Unchanged' }] },
  ord(85, 1, { client: 4, title: 'Kurti set', tailors: ['mohan'], stage: 5, due: [2025, 3, 20], inv: 'INV-2025-0036', amount: 4200, at: '2 Apr',
    brief: 'Cotton kurti with patchwork detailing.', parts: [part('kurti', { bust: 36, waist: 28, hip: 38, shoulder: 14, sleeve: 20, klength: 42 }, true), part('salwar', { waist: 28, hip: 38, plength: 39 }, true)] }),
  ord(71, 1, { client: 1, title: 'Mehendi kurti', tailors: ['mohan'], stage: 3, due: [2025, 4, 3], refs: 1, inv: 'INV-2025-0029', amount: 7800, at: '22 Mar',
    brief: 'Yellow chanderi kurti for the mehendi. Mirror work on the yoke, no sleeves lining.', parts: [part('kurti', { bust: 36, waist: 28, hip: 38, shoulder: 14.5, klength: 40 }, true)] }),
  ord(84, 1, { client: 4, title: 'Blouse', tailors: ['ramesh'], stage: 0, status: 'cancelled', due: [2025, 4, 1], inv: 'INV-2025-0035', amount: 3000, at: '5 Apr',
    brief: 'Plain cotton blouse.', parts: [part('blouse', { bust: 36, waist: 28 })],
    cancel: { reason: 'Client changed her mind', charge: 500, by: 'Priya Mehta', at: '18 Apr, 3:10 PM' } }),
];

const pay = (amt, method, wk, at, kind = 'payment', by = 'Priya Mehta', order = null) => ({ amt, method, wk, at, by, kind, order });
const line = (order, l, a) => ({ order, l, a });
const invoices = [
  { id: 'INV-2025-0041', lines: [line('ORD-2025-0089-1', 'Bridal set (blouse, lehenga, dupatta)', 36500), line('ORD-2025-0089-2', 'Reception blouse', 6500)], extras: [{ l: 'Rush charge', a: 2500 }], discounts: [], gst: 5, gstOn: true, payments: [pay(10000, 'UPI', 2, '10 Apr, 4:12 PM', 'advance', 'Priya Mehta', 'ORD-2025-0089-1')], by: 'Priya Mehta', at: '10 Apr 2025, 4:10 PM' },
  { id: 'INV-2025-0029', lines: [line('ORD-2025-0071-1', 'Mehendi kurti', 7800)], extras: [], discounts: [], gst: 5, gstOn: true, payments: [pay(3000, 'Cash', 5, '22 Mar, 12:10 PM', 'advance', 'Priya Mehta', 'ORD-2025-0071-1')], by: 'Priya Mehta', at: '22 Mar 2025, 12:05 PM' },
  { id: 'INV-2025-0038', lines: [line('ORD-2025-0083-1', 'Anarkali suit', 12000)], extras: [], discounts: [], gst: 5, gstOn: true, payments: [pay(5000, 'Cash', 0, '22 Apr, 11:05 AM')], by: 'Priya Mehta', at: '8 Apr 2025, 12:30 PM' },
  { id: 'INV-2025-0037', lines: [line('ORD-2025-0082-1', 'Zari lace edging, 4 sides', 1800)], extras: [], discounts: [], gst: 5, payments: [pay(1800, 'UPI', 0, '21 Apr, 6:40 PM')], gstOn: false, by: 'Priya Mehta', at: '15 Apr 2025, 5:02 PM' },
  { id: 'INV-2025-0040', lines: [line('ORD-2025-0088-1', 'Blouse and petticoat', 4800)], extras: [], discounts: [], gst: 5, gstOn: true, payments: [], by: 'Priya Mehta', at: '12 Apr 2025, 3:15 PM' },
  { id: 'INV-2025-0039', lines: [line('ORD-2025-0086-1', 'Silk blouse, boat neck', 8500)], extras: [], discounts: [{ l: 'Loyalty', a: 425 }], gst: 5, gstOn: true, payments: [pay(3000, 'Cash', 1, '14 Apr, 1:20 PM')], by: 'Priya Mehta', at: '14 Apr 2025, 1:18 PM' },
  { id: 'INV-2025-0042', lines: [line('ORD-2025-0087-1', 'Sharara set', 28000)], extras: [], discounts: [], gst: 5, gstOn: true, payments: [], by: 'Priya Mehta', at: '21 Apr 2025, 10:45 AM' },
  { id: 'INV-2025-0036', lines: [line('ORD-2025-0085-1', 'Cotton kurti set with patchwork', 4200)], extras: [], discounts: [], gst: 5, gstOn: true, payments: [pay(4410, 'UPI', 0, '20 Apr, 5:30 PM')], by: 'Priya Mehta', at: '2 Apr 2025, 11:00 AM' },
  { id: 'INV-2025-0035', lines: [line('ORD-2025-0084-1', 'Cotton blouse', 3000)], extras: [{ l: 'Cancellation charge · ORD-2025-0084-1 · Client changed her mind', a: 500 }], discounts: [], gst: 5, gstOn: true,
    payments: [pay(1000, 'Cash', 3, '5 Apr, 12:00 PM', 'advance', 'Priya Mehta', 'ORD-2025-0084-1')], by: 'Priya Mehta', at: '5 Apr 2025, 12:00 PM' },
];
const WEEK_BASE = [9800, 14200, 21500, 38500, 61000, 42000];
const ORDERS_PLACED_6W = 23;

const approvals = [
  { id: 'apr-1', order: 'ORD-2025-0086-1', kind: 'stage', from: 'ramesh', to: 2, at: '9:12 AM', status: 'pending' },
];

const convos = [
  { id: 'workroom', name: 'Workroom', group: true, fixed: true, members: ['priya', 'anika', 'ramesh', 'mohan', 'salma'], unread: { priya: 2, anika: 1, ramesh: 2, mohan: 2, salma: 2 },
    msgs: [
      { from: 'priya', kind: 'text', text: 'Sab log dhyan dein: Saturday ko shop 2 baje band hogi.', t: 'Yesterday' },
      { from: 'anika', kind: 'order', order: 'ORD-2025-0089-1', text: 'Meera ji ka bridal set. Rush hai, Sunday delivery.', t: '8:30' },
      { from: 'salma', kind: 'voice', dur: 14, t: '8:41' },
      { from: 'ramesh', kind: 'text', text: 'Skirt panels aaj shaam tak ho jayenge.', t: '8:55' },
    ] },
  { id: 'dm-anika', name: null, group: false, members: ['priya', 'anika'], unread: { priya: 1 },
    msgs: [{ from: 'anika', kind: 'order', order: 'ORD-2025-0083-1', text: 'Nisha ji ka trial kal 11 baje confirm hai.', t: '8:52' }] },
  { id: 'dm-ramesh', name: null, group: false, members: ['priya', 'ramesh'], unread: {},
    msgs: [{ from: 'priya', kind: 'text', text: 'Ramesh bhai, kal thoda jaldi aa sakte ho?', t: 'Mon' }, { from: 'ramesh', kind: 'text', text: 'Haan didi, 9 baje aa jaunga.', t: 'Mon' }] },
];

const orderChats = {
  'ORD-2025-0089-1': { unread: { priya: 2, anika: 1, ramesh: 0, salma: 1 }, msgs: [
    { from: 'priya', kind: 'text', text: 'Ramesh bhai, rush order hai. Sunday delivery. Skirt panels se start karo.', t: '9:00' },
    { from: 'ramesh', kind: 'text', text: 'Haan didi. Fabric client kab layegi?', t: '9:05' },
    { from: 'salma', kind: 'photo', text: 'Dupatta border ka design', t: '9:31' },
    { from: 'priya', kind: 'text', text: 'Neckline bilkul mat chhedna. Client ne khaas kaha hai.', t: '9:48' },
  ] },
  'ORD-2025-0083-1': { unread: { priya: 1, mohan: 0 }, msgs: [
    { from: 'anika', kind: 'text', text: 'Nisha ji kal 11 baje trial ke liye aa rahi hain.', t: '8:40' },
    { from: 'mohan', kind: 'voice', dur: 9, t: '8:55' },
  ] },
};
const alertLog = [
  { to: ['priya', 'anika', 'ramesh', 'salma'], tone: 'info', title: 'New order ORD-2025-0087-1', body: 'Sharara set · assigned to Ramesh and Salma', open: 'ORD-2025-0087-1', t: 'Mon' },
  { to: ['priya'], tone: 'info', title: 'Missed call from Mohan', body: 'Yesterday, 7:42 PM', go: 'thread', id: 'workroom', t: 'Yesterday' },
  { to: ['priya'], tone: 'info', title: 'Weekly summary', body: '₹9,800 collected · 3 orders placed · 1 delivered', go: 'analytics', t: 'Mon' },
];

const waTemplates = {
  placed: { name: 'Order placed', text: 'Hi {name} ji 🙏\nYour order {order} ({garment}) is placed with {boutique}. Delivery by {due}.' },
  progress: { name: 'In progress', text: 'Hi {name} ji, work has started on your {garment} ({order}).' },
  fitting: { name: 'Ready for fitting', text: 'Hi {name} ji, your {garment} is ready for fitting. Please visit {boutique} when it suits you.' },
  delivered: { name: 'Delivered', text: 'Hi {name} ji, your {garment} has been delivered. Thank you for choosing {boutique}!' },
  paymentDue: { name: 'Payment due', text: 'Hi {name} ji, your balance at {boutique} is {amount} for {invoice}. Tap Pay now or scan the QR code to pay with any UPI app.' },
  finalInvoice: { name: 'Final invoice', text: 'Hi {name} ji, thank you! Invoice {invoice} is fully paid. Your copy is attached.' },
  cancelled: { name: 'Order cancelled', text: 'Hi {name} ji, your order {order} ({garment}) has been cancelled. Please call us if this is a mistake.' },
};
const autoReply = {
  greet: 'Namaste! You’ve reached {boutique}. Reply with a number:',
  options: [
    { label: 'Alteration', reply: 'Please send a photo of the garment and tell us what to change. We’ll reply with a price.' },
    { label: 'Our address', reply: '{address}\nOpen 11 AM to 8 PM, Monday to Saturday.' },
    { label: 'Place an order', reply: 'Thank you! Someone from our team will message you shortly.' },
  ],
};

const PLANS = [
  { id: 'solo', name: 'Solo', price: 499, lines: ['50 clients', '1 staff profile', '2 measurement sheets', 'UPI Pay now link and QR', 'English and Hindi'] },
  { id: 'studio', name: 'Studio', price: 799, lines: ['150 clients', '3 staff profiles', '5 measurement sheets', 'WhatsApp messages and payment reminders', 'Shiprocket'] },
  { id: 'growth', name: 'Growth', price: 1499, lines: ['Unlimited clients', '5 staff profiles', 'Unlimited sheets', 'Analytics, team chat, web dashboard'], pick: true },
  { id: 'pro', name: 'Pro', price: 2499, lines: ['10 staff profiles', 'Custom role names', 'Hide client names from tailors', 'Voice calls'] },
  { id: 'couture', name: 'Couture', price: 3999, lines: ['Unlimited staff', 'Everything in Pro', 'Priority support and onboarding'] },
];
const CANCEL_REASONS = ['Prefer not to say', 'Client changed her mind', 'Delivery date can’t be met', 'Fabric not received', 'Duplicate order', 'Other'];

const seq = { ord: 90, inv: 43, alt: 12, apr: 2 };
const TAKEN_USERNAMES = ['priyacouture', 'alternote', 'couture', 'boutique', 'tailor'];
