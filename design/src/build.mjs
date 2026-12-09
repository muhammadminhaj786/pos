// Generates POS design screens as HTML. Render to PNG with render.ps1
import { writeFileSync, mkdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const out = join(here, 'html');
mkdirSync(out, { recursive: true });

// ---------- Design tokens (final palette) ----------
const C = {
  bg: '#F4F1EA', card: '#FFFFFF', text: '#1C1917', text2: '#57534E',
  line: '#DDD6C9', control: '#8A847C',
  go: '#166534', goHover: '#14532D', okTint: '#DCFCE7', okText: '#14532D',
  danger: '#B91C1C', dangerTint: '#FEE2E2',
  warn: '#F59E0B', warnTint: '#FEF3C7', info: '#1D4ED8', infoTint: '#DBEAFE',
};
const CAT = [
  { id: 'karahi', en: 'Karahi', ur: 'کڑاہی', c: '#8A5A3B', e: '🥘' },
  { id: 'rice', en: 'Rice', ur: 'چاول', c: '#C9A227', e: '🍛' },
  { id: 'bbq', en: 'BBQ', ur: 'باربی کیو', c: '#E07A2F', e: '🍢' },
  { id: 'bread', en: 'Roti', ur: 'روٹی', c: '#8FA33F', e: '🫓' },
  { id: 'drinks', en: 'Drinks', ur: 'مشروبات', c: '#2F7FC1', e: '🥤' },
  { id: 'sweet', en: 'Sweet', ur: 'میٹھا', c: '#D47FA6', e: '🍮' },
];

// ---------- Icons (stroke SVG) ----------
const P = {
  check: '<polyline points="20 6 9 17 4 12"/>',
  x: '<line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/>',
  plus: '<line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/>',
  minus: '<line x1="5" y1="12" x2="19" y2="12"/>',
  trash: '<path d="M3 6h18M8 6V4h8v2M19 6l-1 14H6L5 6M10 11v6M14 11v6"/>',
  send: '<path d="M5 12h14M13 5l7 7-7 7"/>',
  back: '<path d="M19 12H5M11 5l-7 7 7 7"/>',
  cash: '<rect x="2" y="6" width="20" height="12" rx="2"/><circle cx="12" cy="12" r="2.5"/><path d="M6 10v4M18 10v4"/>',
  card: '<rect x="2" y="5" width="20" height="14" rx="2"/><line x1="2" y1="10" x2="22" y2="10"/><line x1="6" y1="15" x2="10" y2="15"/>',
  phone: '<rect x="6" y="2" width="12" height="20" rx="2"/><line x1="11" y1="18" x2="13" y2="18"/>',
  printer: '<path d="M6 9V2h12v7"/><path d="M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2"/><rect x="6" y="14" width="12" height="8"/>',
  help: '<circle cx="12" cy="12" r="10"/><path d="M9.1 9a3 3 0 0 1 5.8 1c0 2-3 3-3 3"/><line x1="12" y1="17" x2="12.01" y2="17"/>',
  bag: '<path d="M6 2 3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4z"/><path d="M3 6h18M16 10a4 4 0 0 1-8 0"/>',
  bike: '<circle cx="5.5" cy="17.5" r="3.5"/><circle cx="18.5" cy="17.5" r="3.5"/><path d="M15 6h3l2 11.5M5.5 17.5 9 10h7l2.5 7.5M9 10 8 7H5"/>',
  table: '<rect x="3" y="8" width="18" height="4" rx="1"/><path d="M6 12v8M18 12v8"/>',
  del: '<path d="M21 4H8l-7 8 7 8h13a2 2 0 0 0 2-2V6a2 2 0 0 0-2-2z"/><path d="M18 9l-6 6M12 9l6 6"/>',
  clock: '<circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/>',
  bell: '<path d="M18 8a6 6 0 0 0-12 0c0 7-3 9-3 9h18s-3-2-3-9M13.7 21a2 2 0 0 1-3.4 0"/>',
  lock: '<rect x="3" y="11" width="18" height="11" rx="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/>',
  list: '<path d="M8 6h13M8 12h13M8 18h13M3 6h.01M3 12h.01M3 18h.01"/>',
  chart: '<path d="M3 3v18h18M7 16v-5M12 16V8M17 16v-3"/>',
  logout: '<path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4M16 17l5-5-5-5M21 12H9"/>',
};
const ic = (n, s = 24, w = 2.5) =>
  `<svg width="${s}" height="${s}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round">${P[n]}</svg>`;
const rs = (n) => 'Rs ' + n.toLocaleString('en-US');

// ---------- Shared CSS ----------
const css = `
*{box-sizing:border-box;margin:0;padding:0}
html,body{width:1280px;height:800px;overflow:hidden}
body{background:${C.bg};color:${C.text};font-family:"Segoe UI",Roboto,Arial,sans-serif;font-size:18px;-webkit-font-smoothing:antialiased}
.ur{font-family:"Segoe UI","Noto Naskh Arabic",Tahoma,sans-serif;direction:rtl;color:${C.text2};font-size:15px;font-weight:600;line-height:1.1}
.app{display:flex;flex-direction:column;height:800px}
.top{height:64px;flex:none;background:${C.text};color:#fff;display:flex;align-items:center;padding:0 16px;gap:16px}
.brand{display:flex;align-items:center;gap:10px;font-weight:800;font-size:20px}
.brand .logo{width:38px;height:38px;border-radius:10px;background:${C.warn};color:${C.text};display:grid;place-items:center;font-size:20px}
.top .title{flex:1;text-align:center;font-size:22px;font-weight:700}
.top .meta{display:flex;align-items:center;gap:10px;font-size:17px;color:#E7E5E4}
.pill{display:flex;align-items:center;gap:8px;height:44px;padding:0 16px;border-radius:12px;background:#2E2A27;color:#fff;font-weight:700;font-size:17px}
.pill.help{background:${C.warn};color:${C.text}}
.av{width:30px;height:30px;border-radius:50%;display:grid;place-items:center;font-weight:800;font-size:15px;color:#fff}
.btn{display:flex;align-items:center;justify-content:center;gap:12px;border-radius:14px;font-weight:800;font-size:22px;border:2px solid transparent;height:72px;padding:0 22px;text-align:center}
.btn .ur{color:inherit;opacity:.85;font-size:16px}
.btn .stack{display:flex;flex-direction:column;align-items:flex-start;gap:2px}
.go{background:${C.go};color:#fff;box-shadow:0 4px 0 ${C.goHover}}
.out{background:#fff;color:${C.text};border-color:${C.control}}
.dark{background:${C.text};color:#fff}
.red{background:#fff;color:${C.danger};border-color:${C.danger}}
.redfill{background:${C.danger};color:#fff}
.card{background:${C.card};border:1.5px solid ${C.line};border-radius:16px}
.muted{color:${C.text2}}
.num{font-variant-numeric:tabular-nums}
`;

const topbar = (title, staff = { n: 'Ali', c: '#0F766E' }) => `
<div class="top">
  <div class="brand"><div class="logo">🍽</div>Karachi Darbar</div>
  <div class="title">${title}</div>
  <div class="meta">
    <div class="pill help">${ic('help', 22)} Help</div>
    <div class="pill"><div class="av" style="background:${staff.c}">${staff.n[0]}</div>${staff.n}</div>
    <div class="pill">${ic('clock', 20)} 8:45 PM</div>
  </div>
</div>`;

const page = (name, body, extraCss = '') => {
  writeFileSync(join(out, name + '.html'),
    `<!DOCTYPE html><html><head><meta charset="utf-8"><style>${css}${extraCss}</style></head><body>${body}</body></html>`);
};

// =====================================================================
// 01 LOGIN
// =====================================================================
const staff = [
  { n: 'Ali', r: 'Waiter', c: '#0F766E' }, { n: 'Sara', r: 'Cashier', c: '#9D174D' },
  { n: 'Bilal', r: 'Waiter', c: '#1E5A8A' }, { n: 'Ayesha', r: 'Waiter', c: '#7C2D12' },
  { n: 'Usman', r: 'Manager', c: '#4D7C0F' }, { n: 'Hina', r: 'Waiter', c: '#A16207' },
];
page('01-login', `
<div class="app">
  <div class="top"><div class="brand"><div class="logo">🍽</div>Karachi Darbar</div><div class="title">Start your shift</div>
  <div class="meta"><div class="pill help">${ic('help', 22)} Help</div><div class="pill">${ic('clock', 20)} 8:45 PM</div></div></div>
  <div class="wrap">
    <div class="left">
      <div class="h">1. Tap your photo <span class="ur">اپنی تصویر دبائیں</span></div>
      <div class="staff">
        ${staff.map((s, i) => `<div class="st card ${i === 0 ? 'sel' : ''}">
          ${i === 0 ? `<div class="tick">${ic('check', 22, 3.5)}</div>` : ''}
          <div class="big" style="background:${s.c}">${s.n[0]}</div><b>${s.n}</b><span class="muted">${s.r}</span></div>`).join('')}
      </div>
    </div>
    <div class="right card">
      <div class="h">2. Enter your PIN <span class="ur">اپنا پن لکھیں</span></div>
      <div class="who"><div class="av" style="background:#0F766E;width:44px;height:44px;font-size:20px">A</div><b>Ali</b></div>
      <div class="dots"><i class="on"></i><i class="on"></i><i></i><i></i></div>
      <div class="pad">
        ${[1,2,3,4,5,6,7,8,9].map(n => `<div class="k">${n}</div>`).join('')}
        <div class="k red">${ic('x', 30, 3)}</div><div class="k">0</div><div class="k out">${ic('del', 30, 2.5)}</div>
      </div>
      <div class="btn go" style="margin-top:16px;height:84px;font-size:24px">${ic('check', 30, 3.5)}<div class="stack">Start shift<span class="ur">شفٹ شروع کریں</span></div></div>
    </div>
  </div>
</div>`, `
.wrap{flex:1;display:flex;gap:24px;padding:24px}
.h{font-size:26px;font-weight:800;margin-bottom:18px;display:flex;align-items:baseline;gap:14px}
.h .ur{font-size:20px}
.left{flex:1}
.staff{display:grid;grid-template-columns:repeat(3,1fr);gap:16px}
.st{height:200px;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:6px;position:relative;font-size:22px}
.st .muted{font-size:17px}
.st .big{width:96px;height:96px;border-radius:50%;display:grid;place-items:center;color:#fff;font-size:44px;font-weight:800;margin-bottom:6px}
.st.sel{border:4px solid ${C.go};background:${C.okTint}}
.tick{position:absolute;top:12px;right:12px;width:36px;height:36px;border-radius:50%;background:${C.go};color:#fff;display:grid;place-items:center}
.right{width:440px;padding:24px}
.who{display:flex;align-items:center;gap:12px;font-size:22px;margin-bottom:14px}
.dots{display:flex;gap:18px;justify-content:center;margin:6px 0 20px}
.dots i{width:26px;height:26px;border-radius:50%;border:3px solid ${C.control}}
.dots i.on{background:${C.text};border-color:${C.text}}
.pad{display:grid;grid-template-columns:repeat(3,1fr);gap:12px}
.k{height:80px;border-radius:14px;background:#fff;border:2px solid ${C.control};display:grid;place-items:center;font-size:38px;font-weight:800;box-shadow:0 3px 0 ${C.line}}
.k.red{color:${C.danger};border-color:${C.danger}}
`);

// =====================================================================
// 02 TABLES
// =====================================================================
const tables = [
  [1,'free'],[2,'eat',1250,'32 min'],[3,'free'],[4,'bill',3480,'58 min'],
  [5,'eat',2450,'18 min'],[6,'free'],[7,'free'],[8,'eat',890,'6 min'],
  [9,'free'],[10,'bill',1760,'47 min'],[11,'eat',4100,'25 min'],[12,'free'],
];
const tState = {
  free: { bg: '#fff', bd: C.line, lab: 'Free', ur: 'خالی', dot: C.go, icon: 'check' },
  eat: { bg: C.warnTint, bd: C.warn, lab: 'Eating', ur: 'کھانا جاری', dot: '#B45309', icon: 'clock' },
  bill: { bg: C.infoTint, bd: C.info, lab: 'Wants bill', ur: 'بل چاہیے', dot: C.info, icon: 'bell' },
};
page('02-tables', `
<div class="app">
  ${topbar('Choose a table')}
  <div class="wrap">
    <div class="side">
      <div class="mode on">${ic('table', 34)}<div><b>Dine-in</b><div class="ur">ہال</div></div></div>
      <div class="mode">${ic('bag', 34)}<div><b>Takeaway</b><div class="ur">پارسل</div></div></div>
      <div class="mode">${ic('bike', 34)}<div><b>Delivery</b><div class="ur">ڈیلیوری</div></div></div>
      <div style="flex:1"></div>
      <div class="legend">
        ${Object.values(tState).map(s => `<div><span class="sw" style="background:${s.bg};border-color:${s.bd}"></span>${s.lab}</div>`).join('')}
      </div>
    </div>
    <div class="grid">
      ${tables.map(([n, s, amt, t]) => { const S = tState[s]; return `
      <div class="tb ${n===5?'sel':''}" style="background:${S.bg};border-color:${S.bd}">
        <div class="no">${n}</div>
        <div class="st" style="color:${S.dot}">${ic(S.icon, 22, 3)} ${S.lab}</div>
        ${amt ? `<div class="am num">${rs(amt)} <span class="muted">· ${t}</span></div>` : `<div class="am muted">Tap to start</div>`}
      </div>`; }).join('')}
    </div>
  </div>
</div>`, `
.wrap{flex:1;display:flex;gap:20px;padding:20px}
.side{width:230px;display:flex;flex-direction:column;gap:12px}
.mode{height:96px;border-radius:16px;background:#fff;border:2px solid ${C.line};display:flex;align-items:center;gap:16px;padding:0 20px;font-size:22px}
.mode.on{background:${C.text};color:#fff;border-color:${C.text}}
.mode.on .ur{color:#D6D3D1}
.legend{background:#fff;border-radius:14px;padding:14px 16px;border:1.5px solid ${C.line};display:flex;flex-direction:column;gap:10px;font-size:17px;font-weight:600}
.legend div{display:flex;align-items:center;gap:10px}
.sw{width:22px;height:22px;border-radius:6px;border:3px solid}
.grid{flex:1;display:grid;grid-template-columns:repeat(4,1fr);grid-template-rows:repeat(3,1fr);gap:16px}
.tb{border-radius:18px;border:3px solid;padding:14px 18px;display:flex;flex-direction:column;justify-content:space-between}
.tb.sel{outline:5px solid ${C.text};outline-offset:2px}
.no{font-size:56px;font-weight:900;line-height:1}
.st{display:flex;align-items:center;gap:8px;font-weight:800;font-size:20px}
.am{font-size:18px;font-weight:700}
`);

// =====================================================================
// 03 ORDER (main screen)  + 04 OPTIONS modal on top
// =====================================================================
const items = [
  ['Chicken Biryani','چکن بریانی',450,'🍛'],['Beef Biryani','بیف بریانی',550,'🍛'],['Mutton Pulao','مٹن پلاؤ',750,'🍚'],['Sindhi Biryani','سندھی بریانی',500,'🍛'],
  ['Veg Pulao','سبزی پلاؤ',350,'🍚'],['Plain Rice','سادہ چاول',200,'🍚'],['Egg Fried Rice','انڈا فرائیڈ رائس',400,'🍳'],['Chicken Fried Rice','چکن فرائیڈ رائس',480,'🥘'],
  ['Family Biryani','فیملی بریانی',1400,'🍲'],['Zarda','زردہ',300,'🍯'],['Raita','رائتہ',80,'🥣'],['Salad','سلاد',100,'🥗'],
];
const order = [
  ['Chicken Biryani','Full',2,900],['Chicken Karahi','Half',1,1100],['Naan','',4,160],['Raita','',2,160],['Coke 1.5L','',1,130],
];
const orderTotal = order.reduce((a, o) => a + o[3], 0);

const orderBody = (modal = '') => `
<div class="app">
  ${topbar('Table 5 · New order')}
  <div class="wrap">
    <div class="cats">
      ${CAT.map(c => `<div class="cat ${c.id==='rice'?'on':''}" style="--c:${c.c}"><span class="e">${c.e}</span><b>${c.en}</b><span class="ur">${c.ur}</span></div>`).join('')}
    </div>
    <div class="items" style="--c:#C9A227">
      ${items.map(([en, ur, p, e], i) => `<div class="it ${i===0?'hit':''}">
        ${i===0 ? '<div class="badge">2</div>' : ''}
        <div class="ph">${e}</div>
        <div class="nm">${en}</div><div class="ur">${ur}</div>
        <div class="pr num">${rs(p)}</div></div>`).join('')}
    </div>
    <div class="bill card">
      <div class="bh"><div><b>Table 5</b> <span class="muted">· 4 people</span></div><div class="muted" style="font-size:16px">Order #0128</div></div>
      <div class="lines">
        ${order.map(([n, v, q, p], i) => `<div class="ln ${i===0?'new':''}">
          <div class="q">
            <div class="qb">${ic('minus', 22, 3)}</div><div class="qn num">${q}</div><div class="qb">${ic('plus', 22, 3)}</div>
          </div>
          <div class="nm2"><b>${n}</b>${v ? `<span class="muted">${v}</span>` : ''}</div>
          <div class="lp num">${rs(p)}</div>
          <div class="rm">${ic('trash', 22, 2.5)}</div>
        </div>`).join('')}
      </div>
      <div class="tot"><div><b>Total</b> <span class="ur" style="font-size:18px">کل</span></div><div class="tv num">${rs(orderTotal)}</div></div>
      <div class="acts">
        <div class="btn out" style="flex:1">${ic('cash', 28)}<div class="stack">Pay<span class="ur">بل</span></div></div>
        <div class="btn go" style="flex:2.2">${ic('send', 30, 3)}<div class="stack">Send to Kitchen<span class="ur">کچن بھیجیں</span></div></div>
      </div>
    </div>
  </div>
  ${modal}
</div>`;
const orderCss = `
.wrap{flex:1;display:flex;gap:14px;padding:14px;min-height:0}
.cats{width:132px;display:flex;flex-direction:column;gap:10px}
.cat{flex:1;border-radius:14px;background:#fff;border:2px solid ${C.line};border-left:10px solid var(--c);display:flex;flex-direction:column;align-items:center;justify-content:center;gap:1px;font-size:19px}
.cat .e{font-size:30px;line-height:1.1}
.cat .ur{font-size:13px}
.cat.on{background:var(--c);color:#fff;border-color:var(--c);box-shadow:inset 0 0 0 3px rgba(0,0,0,.18)}
.cat.on .ur{color:#fff}
.items{flex:1;display:grid;grid-template-columns:repeat(4,1fr);grid-template-rows:repeat(3,1fr);gap:12px}
.it{background:#fff;border-radius:14px;border:2px solid ${C.line};border-top:8px solid var(--c);padding:8px 10px;display:flex;flex-direction:column;position:relative}
.it.hit{border-color:${C.go};border-top-color:${C.go};background:${C.okTint}}
.badge{position:absolute;top:6px;right:8px;min-width:36px;height:36px;border-radius:18px;background:${C.go};color:#fff;font-weight:900;font-size:20px;display:grid;place-items:center}
.ph{height:66px;border-radius:10px;background:#F7EFD9;display:grid;place-items:center;font-size:42px;margin-bottom:6px}
.it.hit .ph{background:#fff}
.nm{font-weight:800;font-size:18px;line-height:1.15}
.it .ur{font-size:14px;text-align:left;direction:rtl;margin-top:2px}
.pr{margin-top:auto;font-weight:900;font-size:22px}
.bill{width:420px;display:flex;flex-direction:column;padding:14px}
.bh{display:flex;justify-content:space-between;align-items:baseline;font-size:22px;padding-bottom:10px;border-bottom:2px solid ${C.line}}
.lines{flex:1;display:flex;flex-direction:column}
.ln{display:flex;align-items:center;gap:10px;padding:8px 0;border-bottom:1.5px dashed ${C.line}}
.ln.new{background:${C.okTint};margin:0 -14px;padding:8px 14px}
.q{display:flex;align-items:center;gap:4px}
.qb{width:44px;height:44px;border-radius:10px;border:2px solid ${C.control};display:grid;place-items:center;background:#fff}
.qn{width:32px;text-align:center;font-weight:900;font-size:22px}
.nm2{flex:1;display:flex;flex-direction:column;font-size:17px;line-height:1.15}
.nm2 .muted{font-size:15px}
.lp{font-weight:800;font-size:18px}
.rm{width:44px;height:44px;border-radius:10px;color:${C.danger};display:grid;place-items:center;border:2px solid ${C.dangerTint}}
.tot{display:flex;justify-content:space-between;align-items:center;padding:12px 0;font-size:24px;border-top:3px solid ${C.text}}
.tv{font-size:38px;font-weight:900}
.acts{display:flex;gap:10px}
.acts .btn{height:84px;font-size:21px;white-space:nowrap;gap:10px;padding:0 14px}
`;
page('03-order', orderBody(), orderCss);

const modal = `
<div class="scrim"></div>
<div class="modal card">
  <div class="mh">
    <div class="mph">🍛</div>
    <div style="flex:1"><div style="font-size:30px;font-weight:900">Chicken Biryani</div><div class="ur" style="font-size:20px;text-align:left">چکن بریانی</div></div>
    <div class="btn out" style="width:72px;padding:0">${ic('x', 32, 3)}</div>
  </div>
  <div class="sec">Size <span class="ur">سائز</span></div>
  <div class="row">
    <div class="opt">Half<span class="num">${rs(250)}</span></div>
    <div class="opt on"><div class="tk">${ic('check', 20, 3.5)}</div>Full<span class="num">${rs(450)}</span></div>
  </div>
  <div class="sec">Add extra <span class="ur">اضافی</span></div>
  <div class="row">
    <div class="opt on"><div class="tk">${ic('check', 20, 3.5)}</div>🥣 Raita<span class="num">+ Rs 80</span></div>
    <div class="opt">🥗 Salad<span class="num">+ Rs 100</span></div>
    <div class="opt">🥚 Egg<span class="num">+ Rs 60</span></div>
  </div>
  <div class="foot">
    <div class="qty">
      <div class="qb2">${ic('minus', 34, 3.5)}</div><div class="qn2 num">2</div><div class="qb2">${ic('plus', 34, 3.5)}</div>
    </div>
    <div class="btn go" style="flex:1;height:88px;font-size:26px">${ic('plus', 32, 3.5)}<div class="stack">Add · ${rs(1060)}<span class="ur">شامل کریں</span></div></div>
  </div>
</div>`;
page('04-item-options', orderBody(modal), orderCss + `
.app{position:relative}
.scrim{position:absolute;inset:0;background:rgba(28,25,23,.6)}
.modal{position:absolute;left:50%;top:50%;transform:translate(-50%,-50%);width:760px;padding:24px;box-shadow:0 20px 60px rgba(0,0,0,.35)}
.mh{display:flex;align-items:center;gap:18px;padding-bottom:16px;border-bottom:2px solid ${C.line}}
.mph{width:96px;height:96px;border-radius:16px;background:#F7EFD9;display:grid;place-items:center;font-size:60px}
.sec{font-size:22px;font-weight:800;margin:18px 0 10px;display:flex;gap:12px;align-items:baseline}
.row{display:flex;gap:12px}
.opt{flex:1;height:96px;border-radius:14px;border:2px solid ${C.control};background:#fff;display:flex;flex-direction:column;align-items:center;justify-content:center;font-size:24px;font-weight:800;position:relative}
.opt span{font-size:18px;color:${C.text2};font-weight:700}
.opt.on{border:4px solid ${C.go};background:${C.okTint}}
.tk{position:absolute;top:8px;left:8px;width:30px;height:30px;border-radius:50%;background:${C.go};color:#fff;display:grid;place-items:center}
.foot{display:flex;gap:16px;margin-top:24px;align-items:center}
.qty{display:flex;align-items:center;gap:8px}
.qb2{width:88px;height:88px;border-radius:14px;border:2px solid ${C.control};display:grid;place-items:center;background:#fff}
.qn2{width:70px;text-align:center;font-size:44px;font-weight:900}
`);

// =====================================================================
// 05 PAYMENT
// =====================================================================
const notes = [
  [10,'#6E8B3D'],[20,'#C2652A'],[50,'#7B4E8C'],[100,'#C0392B'],
  [500,'#2E7D4F'],[1000,'#2B5C9E'],[5000,'#8C6A2E'],
];
const due = orderTotal; // 2450
page('05-payment', `
<div class="app">
  ${topbar('Table 5 · Take payment')}
  <div class="wrap">
    <div class="sum card">
      <div class="h2">Bill <span class="ur">بل</span></div>
      ${order.map(([n, v, q, p]) => `<div class="sl"><span><b class="num">${q}×</b> ${n} ${v ? `<span class="muted">(${v})</span>` : ''}</span><b class="num">${rs(p)}</b></div>`).join('')}
      <div style="flex:1"></div>
      <div class="sl muted"><span>Subtotal</span><span class="num">${rs(due)}</span></div>
      <div class="sl muted"><span>Tax</span><span class="num">Rs 0</span></div>
      <div class="back btn out">${ic('back', 28)} Back to order</div>
    </div>
    <div class="mid">
      <div class="methods">
        <div class="m on">${ic('cash', 34)}<div><b>Cash</b><div class="ur">نقد</div></div></div>
        <div class="m">${ic('card', 34)}<div><b>Card</b><div class="ur">کارڈ</div></div></div>
        <div class="m">${ic('phone', 34)}<div><b>Mobile</b><div class="ur">موبائل والٹ</div></div></div>
      </div>
      <div class="due card"><div><div class="lb">To pay <span class="ur">ادا کرنا ہے</span></div><div class="big num">${rs(due)}</div></div>
        <div class="exact btn out">${ic('check', 26, 3)} Exact amount</div></div>
      <div class="lb" style="margin:6px 0 10px">Tap the notes the customer gave <span class="ur">گاہک کے دیے ہوئے نوٹ دبائیں</span></div>
      <div class="notes">
        ${notes.map(([v, c]) => `<div class="note ${v===1000?'tap':''}" style="--n:${c}">
          ${v===1000?'<div class="cnt">×3</div>':''}<div class="nv num">${v.toLocaleString('en-US')}</div><div class="nr">Rupees</div></div>`).join('')}
        <div class="note clr">${ic('x', 30, 3)}<div class="nr" style="color:${C.danger}">Clear</div></div>
      </div>
    </div>
    <div class="right">
      <div class="got card"><div class="lb">Received <span class="ur">وصول</span></div><div class="mv num">${rs(3000)}</div></div>
      <div class="chg"><div class="lb" style="color:${C.okText}">Give back <span class="ur" style="color:${C.okText}">واپس دیں</span></div><div class="cv num">${rs(3000 - due)}</div></div>
      <div style="flex:1"></div>
      <div class="btn go" style="height:110px;font-size:28px">${ic('check', 38, 3.5)}<div class="stack">Finish &amp; Print<span class="ur">مکمل</span></div></div>
    </div>
  </div>
</div>`, `
.wrap{flex:1;display:flex;gap:16px;padding:16px;min-height:0}
.h2{font-size:26px;font-weight:900;padding-bottom:10px;border-bottom:2px solid ${C.line};margin-bottom:6px;display:flex;gap:12px;align-items:baseline}
.sum{width:300px;padding:16px;display:flex;flex-direction:column}
.sl{display:flex;justify-content:space-between;padding:8px 0;font-size:17px;border-bottom:1.5px dashed ${C.line}}
.back{margin-top:12px;height:64px;font-size:19px}
.mid{flex:1;display:flex;flex-direction:column;gap:12px}
.methods{display:flex;gap:10px}
.m{flex:1;height:80px;border-radius:14px;background:#fff;border:2px solid ${C.line};display:flex;align-items:center;justify-content:center;gap:12px;font-size:21px}
.m.on{background:${C.text};color:#fff;border-color:${C.text}}
.m.on .ur{color:#D6D3D1}
.due{display:flex;justify-content:space-between;align-items:center;padding:12px 18px}
.lb{font-size:19px;font-weight:800;display:flex;gap:10px;align-items:baseline}
.big{font-size:52px;font-weight:900;line-height:1.05}
.exact{height:64px;font-size:19px}
.notes{display:grid;grid-template-columns:repeat(4,1fr);gap:12px;flex:1}
.note{border-radius:14px;background:var(--n);color:#fff;display:flex;flex-direction:column;align-items:center;justify-content:center;position:relative;border:4px solid rgba(255,255,255,.35);box-shadow:inset 0 0 0 2px rgba(0,0,0,.15),0 4px 0 rgba(0,0,0,.18)}
.note::before{content:"";position:absolute;inset:10px;border:2px dashed rgba(255,255,255,.4);border-radius:8px}
.nv{font-size:40px;font-weight:900;line-height:1}
.nr{font-size:15px;font-weight:700;opacity:.9}
.note.tap{outline:5px solid ${C.text};outline-offset:2px}
.cnt{position:absolute;top:-12px;right:-10px;background:${C.text};color:#fff;font-weight:900;font-size:20px;padding:4px 10px;border-radius:12px;z-index:2}
.clr{background:#fff;color:${C.danger};border:2px solid ${C.danger};box-shadow:none}
.clr::before{display:none}
.right{width:330px;display:flex;flex-direction:column;gap:12px}
.got{padding:16px}
.mv{font-size:42px;font-weight:900}
.chg{background:${C.okTint};border:3px solid ${C.go};border-radius:16px;padding:16px}
.cv{font-size:64px;font-weight:900;color:${C.okText};line-height:1.05}
`);

// =====================================================================
// 06 DONE
// =====================================================================
page('06-done', `
<div class="app">
  ${topbar('Payment done')}
  <div class="wrap">
    <div class="box card">
      <div class="ok">${ic('check', 96, 4)}</div>
      <div class="t1">Paid! <span class="ur" style="font-size:30px">ادائیگی مکمل</span></div>
      <div class="t2">Table 5 · Cash · ${rs(due)}</div>
      <div class="change"><div class="lb">Give back to customer <span class="ur">گاہک کو واپس دیں</span></div><div class="cv num">${rs(550)}</div></div>
      <div class="acts">
        <div class="btn out" style="flex:1">${ic('printer', 30)}<div class="stack">Print again<span class="ur">دوبارہ پرنٹ</span></div></div>
        <div class="btn go" style="flex:1.4">${ic('table', 32, 3)}<div class="stack">Back to tables<span class="ur">میزیں</span></div></div>
      </div>
    </div>
  </div>
</div>`, `
.wrap{flex:1;display:grid;place-items:center}
.box{width:720px;padding:36px;display:flex;flex-direction:column;align-items:center;gap:10px}
.ok{width:160px;height:160px;border-radius:50%;background:${C.go};color:#fff;display:grid;place-items:center;box-shadow:0 0 0 16px ${C.okTint}}
.t1{font-size:52px;font-weight:900;margin-top:20px;display:flex;gap:18px;align-items:baseline}
.t2{font-size:22px;color:${C.text2};font-weight:600}
.change{width:100%;background:${C.okTint};border:3px solid ${C.go};border-radius:16px;padding:16px;text-align:center;margin-top:10px}
.lb{font-size:20px;font-weight:800;color:${C.okText};display:flex;gap:10px;justify-content:center;align-items:baseline}
.lb .ur{color:${C.okText}}
.cv{font-size:72px;font-weight:900;color:${C.okText};line-height:1.05}
.acts{width:100%;display:flex;gap:14px;margin-top:14px}
.acts .btn{height:96px}
`);

// =====================================================================
// 07 VOID with manager PIN (error prevention)
// =====================================================================
page('07-remove-confirm', orderBody(`
<div class="scrim"></div>
<div class="modal card">
  <div class="warnic">${ic('trash', 56, 2.5)}</div>
  <div class="t">Remove this item?</div>
  <div class="ur" style="font-size:24px;text-align:center;direction:rtl">یہ آئٹم ہٹانا ہے؟</div>
  <div class="itm"><span class="e">🥘</span><div style="flex:1"><b>Chicken Karahi</b><div class="muted">Half · already sent to kitchen</div></div><b class="num">${rs(1100)}</b></div>
  <div class="note">${ic('lock', 24, 2.5)} Food already sent to kitchen. Manager must enter PIN.</div>
  <div class="acts">
    <div class="btn out" style="flex:1;height:92px">${ic('back', 30)}<div class="stack">No, keep it<span class="ur">نہیں، رکھیں</span></div></div>
    <div class="btn redfill" style="flex:1;height:92px">${ic('trash', 30)}<div class="stack">Yes, remove<span class="ur">ہاں، ہٹائیں</span></div></div>
  </div>
</div>`), orderCss + `
.app{position:relative}
.scrim{position:absolute;inset:0;background:rgba(28,25,23,.6)}
.modal{position:absolute;left:50%;top:50%;transform:translate(-50%,-50%);width:620px;padding:28px;display:flex;flex-direction:column;align-items:center;gap:10px;box-shadow:0 20px 60px rgba(0,0,0,.35)}
.warnic{width:110px;height:110px;border-radius:50%;background:${C.dangerTint};color:${C.danger};display:grid;place-items:center}
.t{font-size:38px;font-weight:900}
.itm{width:100%;display:flex;align-items:center;gap:14px;border:2px solid ${C.line};border-radius:14px;padding:12px 16px;font-size:21px;margin-top:6px}
.itm .e{font-size:44px}
.itm .muted{font-size:16px}
.note{width:100%;display:flex;align-items:center;gap:10px;background:${C.warnTint};border:2px solid ${C.warn};border-radius:12px;padding:12px 14px;font-weight:700;font-size:17px}
.modal .acts{width:100%;display:flex;gap:14px;margin-top:8px}
`);

// =====================================================================
// 00 STYLE GUIDE
// =====================================================================
const sw = (hex, name, use, dark) => `<div class="sw2"><div class="chip" style="background:${hex};color:${dark ? C.text : '#fff'}">Aa</div><div><b>${name}</b><div class="hx">${hex}</div><div class="muted u">${use}</div></div></div>`;
page('00-style-guide', `
<div class="app">
  ${topbar('Design system · Warm Paper')}
  <div class="wrap">
    <div class="col">
      <div class="h">Base colours</div>
      ${sw(C.bg,'Paper','Screen background — less glare than white',true)}
      ${sw(C.card,'Card','Tiles, panels',true)}
      ${sw(C.text,'Ink','Main text · 15.5:1 contrast')}
      ${sw(C.text2,'Ink soft','Second text · 6.8:1')}
      ${sw(C.control,'Edge','Button borders · 3.3:1')}
    </div>
    <div class="col">
      <div class="h">Meaning colours (only these!)</div>
      ${sw(C.go,'Go green','Send / Pay / Finish — 1 per screen')}
      ${sw(C.okTint,'Done tint','Selected, added, change due',true)}
      ${sw(C.danger,'Stop red','Remove / Void only + trash icon')}
      ${sw(C.warn,'Amber','Busy table, warnings — dark text',true)}
      ${sw(C.info,'Blue','Table wants bill')}
    </div>
    <div class="col">
      <div class="h">Food categories (stripe only)</div>
      ${CAT.map(c => `<div class="cs" style="border-left-color:${c.c}"><span style="font-size:26px">${c.e}</span><b>${c.en}</b><span class="hx" style="margin-left:auto">${c.c}</span></div>`).join('')}
      <div class="h" style="margin-top:12px">Buttons</div>
      <div class="btn go" style="height:64px;font-size:19px">${ic('send', 24, 3)} Send to Kitchen</div>
      <div style="display:flex;gap:8px;margin-top:8px"><div class="btn out" style="flex:1;height:56px;font-size:17px">${ic('cash',22)} Pay</div><div class="btn red" style="flex:1;height:56px;font-size:17px">${ic('trash',22)} Remove</div></div>
    </div>
    <div class="col rules">
      <div class="h">8 rules</div>
      <ol>
        <li><b>Photo + word + price</b> on every item. Never icon-only.</li>
        <li><b>Big buttons:</b> min 64px, 8px+ gaps. Text 18px+, totals 38px+.</li>
        <li><b>2 taps</b> to add any item. No dropdowns, no typing.</li>
        <li><b>Green = go</b>, red = remove. Always with icon + word.</li>
        <li><b>Main button</b> always bottom-right, same place.</li>
        <li><b>Cash by notes</b> — tap notes, change shown huge.</li>
        <li><b>Undo, not popups</b> — confirm only remove/void/pay.</li>
        <li><b>English + Urdu</b> on every action.</li>
      </ol>
    </div>
  </div>
</div>`, `
.wrap{flex:1;display:flex;gap:16px;padding:20px}
.col{flex:1;display:flex;flex-direction:column;gap:10px}
.h{font-size:20px;font-weight:900;margin-bottom:2px}
.sw2{display:flex;gap:12px;align-items:center;background:#fff;border:1.5px solid ${C.line};border-radius:14px;padding:10px}
.chip{width:64px;height:64px;border-radius:12px;display:grid;place-items:center;font-weight:900;font-size:22px;border:1.5px solid ${C.line};flex:none}
.hx{font-family:Consolas,monospace;font-size:15px;color:${C.text2}}
.u{font-size:14px;line-height:1.2}
.cs{display:flex;align-items:center;gap:10px;background:#fff;border:1.5px solid ${C.line};border-left:10px solid;border-radius:12px;padding:6px 12px;font-size:18px}
.rules ol{background:#fff;border:1.5px solid ${C.line};border-radius:14px;padding:14px 14px 14px 36px;display:flex;flex-direction:column;gap:12px;font-size:16.5px;line-height:1.3;flex:1}
`);

console.log('built', out);
