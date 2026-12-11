/*
 * PAMTEK Inverter Flow Card (wide) — картка потоків енергії для інверторів
 * AOHAI / Sandisolar / Megatron / Coretech NewGen (платформа PAMTEK).
 * Широка версія картки inverter-flow-card.
 * Розтягується на всю ширину, висота фіксована (config.height, px; за замовчуванням 270).
 * У центрі — малюнок інвертора Aohai (світлодіоди мигають, коли немає мережі),
 * кульки на лініях потоків чергуються кольорами джерел енергії:
 *   жовтий = PV, синій = мережа, помаранчевий = АКБ.
 * Без залежностей.
 *
 * type: custom:inverter-flow-card-wide
 * Конфіг той самий, що й в inverter-flow-card + необов'язкове  height: 270
 *
 * Необов'язковий Smart Load (піктограма розетки під інвертором):
 *   smartload:
 *     power: sensor.ao_hai_inverter_smart_load_power   # Вт або кВт, визначається автоматично
 *     limit: 3                                         # кВт, для кольору (за замовчуванням 3)
 *     voltage: sensor.ao_hai_inverter_smart_load_voltage   # необов'язково, для підказки
 *     current: sensor.ao_hai_inverter_smart_load_current   # необов'язково, для підказки
 */
const R = 52, START = 135, SWEEP = 270;
const VBH = 335;            // висота viewBox (незмінна)
const MIN_VBW = 480;        // мінімальна ширина viewBox
const C_OK = '#43a047', C_WARN = '#fb8c00', C_BAD = '#e53935', C_OFF = '#9e9e9e', C_BLUE = '#42a5f5';

// кольори джерел енергії на лініях потоків
const SRC = { pv: '#fbc02d', grid: C_BLUE, bat: C_WARN };
// кульки: цикл із SLOTS позицій по SP одиниць; швидкість така сама, як у пунктира (44 за 2.8 с)
const SLOTS = 8, SP = 44, CYC = SLOTS * SP, SPEED = 44 / 2.8;

// режим інвертора: індекс = код, значення = [назва, колір]
const MODES = [
  ['Waiting', C_OFF], ['On-grid', C_BLUE], ['Off-grid', '#ffb300'], ['Fault', C_BAD],
  ['Flashing', C_WARN], ['Bypass', '#ab47bc'], ['Self-charge', '#26a69a'], ['Generator', '#8d6e63'],
];
const MODE_UNKNOWN = ['Unknown', C_OFF];

const pt = (cx, cy, r, a) => {
  const t = (a * Math.PI) / 180;
  return [cx + r * Math.cos(t), cy + r * Math.sin(t)];
};
const SEGS = 54;
const STOPS = [[0, '#43a047'], [0.33, '#fdd835'], [0.66, '#fb8c00'], [1, '#e53935']];
const hex2rgb = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
const colorAt = (f) => {
  f = Math.max(0, Math.min(1, f));
  for (let i = 1; i < STOPS.length; i++) {
    if (f <= STOPS[i][0]) {
      const [f0, c0] = STOPS[i - 1], [f1, c1] = STOPS[i];
      const t = (f - f0) / (f1 - f0), a = hex2rgb(c0), b = hex2rgb(c1);
      return `rgb(${a.map((v, j) => Math.round(v + (b[j] - v) * t)).join(',')})`;
    }
  }
  return STOPS[STOPS.length - 1][1];
};
const arcSeg = (cx, cy, f0, f1) => {
  const [x1, y1] = pt(cx, cy, R, START + SWEEP * Math.max(f0, 0));
  const [x2, y2] = pt(cx, cy, R, START + SWEEP * f1);
  return `M${x1.toFixed(2)} ${y1.toFixed(2)}A${R} ${R} 0 0 1 ${x2.toFixed(2)} ${y2.toFixed(2)}`;
};
const arcPath = (cx, cy, frac) => {
  if (frac <= 0.002) return '';
  const a2 = START + SWEEP * Math.min(frac, 1);
  const [x1, y1] = pt(cx, cy, R, START);
  const [x2, y2] = pt(cx, cy, R, a2);
  return `M${x1.toFixed(2)} ${y1.toFixed(2)}A${R} ${R} 0 ${a2 - START > 180 ? 1 : 0} 1 ${x2.toFixed(2)} ${y2.toFixed(2)}`;
};

// розкладка SLOTS кульок по джерелах пропорційно частках, з чергуванням кольорів
const allocSlots = (sh) => {
  const keys = Object.keys(SRC);
  const tot = keys.reduce((a, k) => a + (sh[k] > 0 ? sh[k] : 0), 0);
  if (tot <= 1e-9) return null;
  const cnt = { pv: 0, grid: 0, bat: 0 }, seq = [];
  for (let i = 0; i < SLOTS; i++) {
    let best = null, bd = -1e9;
    for (const k of keys) {
      if (!(sh[k] > 0)) continue;
      const d = (sh[k] / tot) * (i + 1) - cnt[k];
      if (d > bd + 1e-9) { bd = d; best = k; }
    }
    cnt[best]++;
    seq.push(best);
  }
  return seq;
};

/* ---------- піктограми (кожна в боксі 40x40) ---------- */
const ICON_SMART = `
  <g fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round">
    <path d="M14 2V11M26 2V11"/>
    <path d="M9 11H31V19A11 11 0 0 1 9 19Z"/>
    <path d="M20 30V38"/>
  </g>`;

const ICON_PV = `
  <g id="pv-sun" stroke="currentColor" stroke-width="1.6" stroke-linecap="round">
    <circle cx="10" cy="9" r="4" fill="#fbc02d" stroke="none"/>
    <path d="M10 1v2M10 15v2M2 9h2M16 9h2M4.3 3.3l1.4 1.4M14.3 13.3l1.4 1.4M4.3 14.7l1.4-1.4M14.3 4.7l1.4-1.4"/>
  </g>
  <g id="pv-cloud" style="display:none" stroke="currentColor" stroke-width="1.3" stroke-linejoin="round">
    <path d="M6 17a4 4 0 0 1 0-8 5.5 5.5 0 0 1 10.3-1.5A4.5 4.5 0 0 1 17 17z" fill="#b0bec5" transform="translate(8,-5) scale(.8)"/>
    <path d="M6 17a4 4 0 0 1 0-8 5.5 5.5 0 0 1 10.3-1.5A4.5 4.5 0 0 1 17 17z" fill="#78909c"/>
  </g>
  <polygon points="12,20 40,20 35,38 5,38" fill="#1565c0" stroke="currentColor" stroke-width="1.5"/>
  <path d="M21 20L17 38M30 20L26 38M8.5 29H37.5" stroke="#fff" stroke-width="1" fill="none"/>`;

const ICON_GRID = `
  <g stroke="currentColor" stroke-width="2" fill="none" stroke-linejoin="round" stroke-linecap="round">
    <path d="M20 2L12 38M20 2L28 38"/>
    <path d="M16 20H24M14 29H26"/>
    <path d="M16 20L26 29M24 20L14 29"/>
    <path d="M4 12H36M8 7H32"/>
  </g>
  <g id="gx" style="display:none">
    <path d="M2 2L38 38M38 2L2 38" stroke="${C_BAD}" stroke-width="3.5" stroke-linecap="round"/>
  </g>
  <g id="gb" style="display:none">
    <circle cx="33" cy="33" r="8" fill="${C_WARN}" stroke="var(--card-background-color,#fff)" stroke-width="1.5"/>
    <path d="M28.5 33H37.5" stroke="#fff" stroke-width="2.6" stroke-linecap="round"/>
  </g>`;

const ICON_LOAD = `
  <polygon points="1,19 20,3 39,19" fill="currentColor"/>
  <rect x="6" y="17" width="28" height="21" fill="currentColor"/>
  <rect x="12" y="23" width="6" height="11" fill="var(--card-background-color,#fff)"/>
  <rect x="22" y="23" width="6" height="11" fill="var(--card-background-color,#fff)"/>`;

const batIcon = (k, x, y) => `
  <g class="clk" data-pop="${k}" transform="translate(${x},${y})">
    <rect x="-3" y="-3" width="24" height="38" fill="transparent"/>
    <rect x="6" y="0" width="6" height="3" fill="currentColor"/>
    <rect x="1" y="3" width="16" height="27" rx="2" fill="none" stroke="currentColor" stroke-width="2"/>
    <rect id="lv-${k}" x="3" y="28" width="12" height="0" fill="${C_OK}" opacity=".85"/>
    <polygon points="10,8 4,18 8.5,18 7.5,26 14,15 9.5,15" fill="#fff" stroke="#333" stroke-width=".7"/>
  </g>`;

/* ---------- інвертор Aohai (вкладений svg, обрізаний по корпусу: 600 x 432) ---------- */
const inverterSvg = (x, y, w, h) => `
  <svg x="${x}" y="${y}" width="${w}" height="${h}" viewBox="100 36 600 432">
    <defs>
      <linearGradient id="bodyGrad" x1="0%" y1="0%" x2="0%" y2="100%">
        <stop offset="0%" stop-color="#f2f3f5"/><stop offset="85%" stop-color="#e8eaed"/><stop offset="100%" stop-color="#dcdfe4"/>
      </linearGradient>
      <linearGradient id="coverGrad" x1="0%" y1="0%" x2="0%" y2="100%">
        <stop offset="0%" stop-color="#ebedf0"/><stop offset="100%" stop-color="#dfe2e7"/>
      </linearGradient>
      <linearGradient id="bezelGrad" x1="0%" y1="0%" x2="0%" y2="100%">
        <stop offset="0%" stop-color="#1e1c1a"/><stop offset="100%" stop-color="#121110"/>
      </linearGradient>
      <filter id="ledGlow" x="-50%" y="-50%" width="200%" height="200%">
        <feGaussianBlur stdDeviation="1.8" result="blur"/>
        <feMerge><feMergeNode in="blur"/><feMergeNode in="SourceGraphic"/></feMerge>
      </filter>
      <g id="keyhole">
        <circle cx="0" cy="-4" r="3.2" fill="#ffffff"/>
        <circle cx="0" cy="2" r="5.5" fill="#ffffff"/>
        <rect x="-3.2" y="-4" width="6.4" height="6" fill="#ffffff"/>
      </g>
    </defs>

    <path d="M 186 58 L 186 44 Q 186 38 192 38 L 608 38 Q 614 38 614 44 L 614 58 Z" fill="#1b1b1d"/>
    <use href="#keyhole" x="210" y="49"/><use href="#keyhole" x="400" y="49"/><use href="#keyhole" x="590" y="49"/>

    <g fill="#1e1f22">
      <rect x="115" y="458" width="9" height="4" rx="1"/><rect x="133" y="458" width="88" height="4" rx="2"/>
      <rect x="267" y="458" width="12" height="5" rx="1"/><rect x="269" y="463" width="8" height="3" rx="1"/>
      <rect x="288" y="458" width="52" height="4" rx="2"/><rect x="466" y="458" width="52" height="4" rx="2"/>
      <rect x="560" y="458" width="88" height="4" rx="2"/>
    </g>
    <g fill="#b8bcc2">
      <rect x="696" y="138" width="3" height="10" rx="1"/><rect x="696" y="218" width="3" height="10" rx="1"/>
      <rect x="696" y="298" width="3" height="10" rx="1"/><rect x="696" y="405" width="3" height="8" rx="1"/>
    </g>

    <rect x="103" y="58" width="594" height="314" rx="2" fill="url(#bodyGrad)"/>
    <rect x="103" y="373" width="594" height="85" rx="2" fill="url(#coverGrad)"/>
    <line x1="103" y1="372.5" x2="697" y2="372.5" stroke="#8c9199" stroke-width="1.2"/>
    <rect x="235" y="371.5" width="42" height="2" fill="#686c73"/><rect x="379" y="371.5" width="42" height="2" fill="#686c73"/>
    <rect x="523" y="371.5" width="42" height="2" fill="#686c73"/>
    <line x1="103.5" y1="58" x2="103.5" y2="458" stroke="#ffffff" stroke-width="1" opacity="0.7"/>
    <line x1="696.5" y1="58" x2="696.5" y2="458" stroke="#c5c9d0" stroke-width="1"/>

    <g transform="translate(349, 108)" fill="#0073c6">
      <path d="M 10 0 L 16 0 L 24 14 L 18.5 14 L 17 11.2 L 9 11.2 L 7.5 14 L 2 14 Z M 13 4.2 L 10.7 8.4 L 15.3 8.4 Z"/>
      <path d="M 27 4 Q 27 0 32 0 L 42 0 Q 47 0 47 4 L 47 10 Q 47 14 42 14 L 32 14 Q 27 14 27 10 Z M 32.5 3.2 L 32.5 10.8 L 41.5 10.8 L 41.5 3.2 Z"/>
      <path d="M 51 0 L 56.5 0 L 56.5 5.2 L 65.5 5.2 L 65.5 0 L 71 0 L 71 14 L 65.5 14 L 65.5 8.5 L 56.5 8.5 L 56.5 14 L 51 14 Z"/>
      <path d="M 82 0 L 88 0 L 96 14 L 90.5 14 L 89 11.2 L 81 11.2 L 79.5 14 L 74 14 Z M 85 4.2 L 82.7 8.4 L 87.3 8.4 Z"/>
      <rect x="98.5" y="0" width="5.5" height="14"/>
    </g>

    <path d="M 345 162 L 455 162 C 486 162, 493 175, 493 221 C 493 267, 486 280, 455 280 L 345 280 C 314 280, 307 267, 307 221 C 307 175, 314 162, 345 162 Z" fill="url(#bezelGrad)"/>

    <g filter="url(#ledGlow)">
      <circle id="led-status" cx="350" cy="177" r="2.2" style="fill:#3b3f44"/>
      <circle id="led-pv"     cx="375" cy="177" r="2.2" style="fill:#3b3f44"/>
      <circle id="led-bat"    cx="400" cy="177" r="2.2" style="fill:#3b3f44"/>
      <circle id="led-load"   cx="425" cy="177" r="2.2" style="fill:#3b3f44"/>
      <circle id="led-grid"   cx="450" cy="177" r="2.2" style="fill:#3b3f44"/>
    </g>

    <g font-size="4.2" text-anchor="middle" letter-spacing="0.2">
      <circle cx="350" cy="184.5" r="2" fill="none" stroke="#b5b8be" stroke-width="0.6"/>
      <line x1="350" y1="182.2" x2="350" y2="184.2" stroke="#b5b8be" stroke-width="0.6"/>
      <text class="lb" x="350" y="191.5">STATUS</text>
      <rect x="373" y="182.8" width="4" height="3.2" fill="none" stroke="#b5b8be" stroke-width="0.6"/>
      <line x1="375" y1="182.8" x2="375" y2="186" stroke="#b5b8be" stroke-width="0.5"/>
      <text class="lb" x="375" y="191.5">PV</text>
      <rect x="398.5" y="182.8" width="3" height="3.5" fill="none" stroke="#b5b8be" stroke-width="0.6"/>
      <rect x="399.3" y="182" width="1.4" height="0.8" fill="#b5b8be"/>
      <text class="lb" x="400" y="191.5">BAT</text>
      <path d="M 423 184.5 L 425 182.6 L 427 184.5 V 186.3 H 423 Z" fill="none" stroke="#b5b8be" stroke-width="0.6"/>
      <text class="lb" x="425" y="191.5">LOAD</text>
      <path d="M 448.5 186.3 L 450 182.5 L 451.5 186.3 M 448.2 183.8 H 451.8" fill="none" stroke="#b5b8be" stroke-width="0.6"/>
      <text class="lb" x="450" y="191.5">GRID</text>
    </g>

    <rect x="348" y="196" width="104" height="58" rx="1.5" fill="#f7f9fc"/>
    <text class="sd" id="sc-time" x="352" y="201.5" font-size="3.6">--</text>
    <path d="M 398.5 200.5 Q 400 199 401.5 200.5 M 399.2 201.3 Q 400 200.5 400.8 201.3" fill="none" stroke="#2c7be5" stroke-width="0.6"/>
    <circle cx="400" cy="202" r="0.5" fill="#2c7be5"/>
    <circle cx="447.5" cy="200.2" r="1.4" fill="none" stroke="#2c7be5" stroke-width="0.7"/>
    <g fill="none" stroke="#5a9bd5" stroke-width="0.7">
      <polyline points="373,212 383,212 383,221 393,221"/><polyline points="373,238 383,238 383,228 393,228"/>
      <polyline points="407,221 417,221 417,212 427,212"/><polyline points="407,228 417,228 417,238 427,238"/>
    </g>
    <circle cx="364" cy="212" r="7.5" fill="none" stroke="#1e78d6" stroke-width="1.2"/>
    <rect x="361" y="209.5" width="6" height="4.5" fill="none" stroke="#1e78d6" stroke-width="0.7"/>
    <line x1="364" y1="209.5" x2="364" y2="214" stroke="#1e78d6" stroke-width="0.6"/>
    <text class="sv" id="sc-pv" x="364" y="223.5" font-size="3.4" text-anchor="middle">0.00kW</text>
    <circle cx="364" cy="238" r="7.5" fill="none" stroke="#1e78d6" stroke-width="1.2"/>
    <path d="M 362 241 L 364 234.5 L 366 241 M 361.5 236.5 H 366.5 M 362 238.5 H 366" fill="none" stroke="#1e78d6" stroke-width="0.7"/>
    <text class="sv" id="sc-grid" x="364" y="249.5" font-size="3.4" text-anchor="middle">0.00kW</text>
    <text class="sm" id="sc-mode" x="400" y="213" font-size="3.6" text-anchor="middle"></text>
    <rect x="394" y="216" width="12" height="17" rx="1.2" fill="#ffffff" stroke="#1e78d6" stroke-width="1"/>
    <rect x="397" y="219" width="6" height="4" fill="#1e78d6"/>
    <circle cx="400" cy="227" r="1.5" fill="none" stroke="#1e78d6" stroke-width="0.8"/>
    <circle cx="436" cy="212" r="7.5" fill="none" stroke="#1e78d6" stroke-width="1.2"/>
    <path d="M 432.5 212.5 L 436 209 L 439.5 212.5 V 215.5 H 432.5 Z" fill="none" stroke="#1e78d6" stroke-width="0.7"/>
    <text class="sv" id="sc-load" x="436" y="223.5" font-size="3.4" text-anchor="middle">0.00kW</text>
    <circle cx="436" cy="238" r="7.5" fill="none" stroke="#28a745" stroke-width="1.2"/>
    <rect x="433.5" y="235" width="5" height="6.5" rx="0.5" fill="none" stroke="#28a745" stroke-width="0.7"/>
    <rect x="434.5" y="237.5" width="3" height="3.2" fill="#28a745"/>
    <text class="sv" id="sc-soc" x="436" y="249.5" font-size="3.4" text-anchor="middle">--</text>
    <path d="M 398 242 H 402 V 245.5 C 402 247 400 248 400 248 C 400 248 398 247 398 245.5 Z" fill="#1e78d6"/>
  </svg>`;

const CSS = `
  :host { display: block; }
  ha-card { padding: 6px 4px 4px; overflow: hidden; }
  svg.main { width: 100%; display: block; color: var(--primary-text-color); }
  text { pointer-events: none; font-family: var(--paper-font-body1_-_font-family, Roboto, sans-serif); fill: var(--primary-text-color); }
  .ic { pointer-events: none; }
  .track { fill: none; stroke: rgba(128,128,128,.28); stroke-width: 11; }
  .val { fill: none; stroke-width: 11; transition: stroke .3s; }
  .num { font-size: 20px; font-weight: 700; text-anchor: middle; }
  .unit { font-size: 9px; text-anchor: middle; fill: var(--secondary-text-color); }
  .end { font-size: 12px; text-anchor: middle; }
  .hdr { font-size: 15px; font-weight: 600; text-anchor: middle; }
  .sub { font-size: 10px; text-anchor: middle; fill: var(--secondary-text-color); }
  .warn { font-size: 12px; font-weight: 700; text-anchor: middle; fill: ${C_BAD}; }
  .hit { fill: transparent; }
  .clk { cursor: pointer; }
  .flow { fill: none; stroke: rgba(128,128,128,.5); stroke-width: 1.8; stroke-dasharray: 6 5; }
  .flow.on { stroke-width: 2.6; animation: fl .7s linear infinite; }
  .flow.on.rev { animation-direction: reverse; }
  @keyframes fl { to { stroke-dashoffset: -11; } }
  /* кульки: колір задає атрибут stroke, малюнок і рух — з JS (dasharray + Web Animations) */
  .dots { fill: none; stroke-width: 7; stroke-linecap: round; display: none; pointer-events: none; }
  .dots.on { display: inline; }
  .mode { font-size: 11px; font-weight: 700; text-anchor: middle; }
  .dt { font-size: 9.5px; font-weight: 700; text-anchor: middle; }
  .dl { font-size: 8px; text-anchor: start; fill: var(--secondary-text-color); }
  .dv { font-size: 9px; font-weight: 700; text-anchor: end; }
  .dsep { stroke: rgba(128,128,128,.35); stroke-width: .6; }
  .fl2 { font-size: 7px; text-anchor: middle; fill: var(--secondary-text-color); }
  .fv { font-size: 10px; font-weight: 700; text-anchor: middle; }
  /* підписи на малюнку інвертора (клас сильніший за правило text) */
  .lb { fill: #b5b8be; }
  .sd { fill: #6b7785; }
  .sv { fill: #3a4552; }
  .sm { fill: #4f5b66; }
  .blink { animation: bl 1s steps(1) infinite; }
  @keyframes bl { 0%, 49% { opacity: 1; } 50%, 100% { opacity: .1; } }
`;
const ROWS = 4;

class InverterFlowCardWide extends HTMLElement {
  constructor() {
    super();
    this.attachShadow({ mode: 'open' });
    this._detail = {};
    this._timers = {};
    this._anims = {};
    this._vbW = MIN_VBW;
    this._H = 270;
  }

  setConfig(config) {
    if (!config || !config.pv || !config.battery || !config.grid || !config.load) {
      throw new Error('Потрібні секції: pv, battery, grid, load');
    }
    this._config = config;
    this._H = Number(config.height) > 0 ? Number(config.height) : 270;
    this._measure();
    this._build();
    if (this._hass) this._update();
  }

  set hass(h) {
    this._hass = h;
    if (this._built) this._update();
  }

  getCardSize() { return Math.max(3, Math.ceil(this._H / 50)); }

  // вид «Секції»: за замовчуванням кастомна картка займає лише 6 з 12 колонок — просимо всю ширину
  getGridOptions() { return { columns: 'full', min_columns: 6 }; }
  getLayoutOptions() { return { grid_columns: 'full' }; }

  connectedCallback() {
    this._tick();
    this._timer = setInterval(() => this._tick(), 1000);
    this._ro = new ResizeObserver(() => this._resize());
    this._ro.observe(this);
  }
  disconnectedCallback() {
    clearInterval(this._timer);
    if (this._ro) this._ro.disconnect();
    Object.values(this._timers).forEach(clearTimeout);
    this._timers = {};
  }

  /* ---------------- геометрія: ширина viewBox залежить від ширини картки ---------------- */
  _measure() {
    const w = this.getBoundingClientRect().width - 8;
    if (w > 0) this._vbW = Math.max(MIN_VBW, Math.round((w * VBH) / this._H));
  }
  _resize() {
    if (!this._config) return;
    const old = this._vbW;
    this._measure();
    if (Math.abs(this._vbW - old) > 2) {
      this._build();
      if (this._hass) this._update();
    }
  }
  _geom() {
    const W = this._vbW, c = W / 2;
    const lx = Math.max(85, Math.round(W * 0.2)), rx = W - lx;
    // інвертор по центру: ширина залежить від вільного місця між вузлами
    const gap = (rx - 65) - (lx + 65);
    const iw = Math.max(96, Math.min(170, gap * 0.58));
    const ih = iw * 0.72;                 // пропорції корпусу 600 x 432
    const hw = iw / 2, j = hw + 16;       // j — де лінія потоку робить злам
    return {
      W, c, lx, rx, iw, ih,
      N: {
        pv: { cx: lx, cy: 95 }, grid: { cx: rx, cy: 95 },
        bat: { cx: lx, cy: 235 }, load: { cx: rx, cy: 235 },
      },
      F: {
        pv:   `M${lx + 65} 95H${c - j}V165H${c - hw}`,
        bat:  `M${lx + 65} 235H${c - j}V165H${c - hw}`,
        grid: `M${rx - 65} 95H${c + j}V165H${c + hw}`,
        load: `M${c + hw} 165H${c + j}V235H${rx - 65}`,
      },
    };
  }

  /* ---------------- побудова DOM ---------------- */
  _build() {
    Object.values(this._anims).forEach((a) => a.anim.cancel());
    this._anims = {};
    const { W, c, iw, ih, N, F } = this._geom();
    this._N = N;
    const sm = this._config.smartload;
    if (sm) F.smart = `M${c} ${165 + ih / 2}V246`;      // лінія вниз від інвертора до Smart Load
    const node = (k, iconSvg, extra = '', defExtra = '', center = null) => {
      const { cx, cy } = N[k];
      const icon = iconSvg
        ? `<g class="ic" transform="translate(${cx - 20},${cy - 34})">${iconSvg}</g>` : '';
      let rows = '';
      for (let i = 0; i < ROWS; i++) {
        const y = cy - 14 + i * 12;
        rows += `<text class="dl" id="xl-${k}-${i}" x="${cx - 39}" y="${y}"></text>
                 <text class="dv" id="xv-${k}-${i}" x="${cx + 39}" y="${y}"></text>`;
      }
      return `
      <g id="n-${k}">
        <path class="track" d="${arcPath(cx, cy, 1)}"/>
        <g id="v-${k}">${Array.from({ length: SEGS }, (_, i) =>
          `<path class="val" id="s-${k}-${i}" stroke="${colorAt((i + 0.5) / SEGS)}"/>`).join('')}</g>
        <circle class="hit clk" data-pop="${k}" cx="${cx}" cy="${cy}" r="${R + 8}"/>
        <g id="d-${k}">
          ${icon}
          ${defExtra}
          ${center || `<text class="num" id="t-${k}" x="${cx}" y="${cy + 34}">--</text>
          <text class="unit" x="${cx}" y="${cy + 47}">kW</text>`}
        </g>
        <g id="x-${k}" style="display:none">
          <text class="dt" id="xt-${k}" x="${cx}" y="${cy - 29}"></text>
          <line class="dsep" x1="${cx - 30}" x2="${cx + 30}" y1="${cy - 24}" y2="${cy - 24}"/>
          ${rows}
        </g>
        <text class="end" x="${cx - 37}" y="${cy + 55}">0</text>
        <text class="end" id="e-${k}" x="${cx + 37}" y="${cy + 55}"></text>
        ${extra}
      </g>`;
    };
    const b = N.bat;
    const batIcons = `
      ${batIcon('bms1', b.cx - 21, b.cy - 36)}
      ${batIcon('bms2', b.cx + 3, b.cy - 36)}`;
    const batCenter = `
      <text class="num" id="t-bat1" x="${b.cx - 19}" y="${b.cy + 33}" style="font-size:15px">--</text>
      <text class="num" id="t-bat2" x="${b.cx + 19}" y="${b.cy + 33}" style="font-size:15px">--</text>
      <text class="unit" x="${b.cx - 19}" y="${b.cy + 45}" style="font-size:8px">АКБ1</text>
      <text class="unit" x="${b.cx + 19}" y="${b.cy + 45}" style="font-size:8px">АКБ2</text>`;
    const batExtra = `
      <text class="hdr" id="bsoc" x="${b.cx}" y="${b.cy + 70}" style="font-size:14px;font-weight:700"></text>
      <text class="sub" id="bsub" x="${b.cx}" y="${b.cy + 83}"></text>`;
    const p = N.pv;
    const pvCfg = this._config.pv;
    const hasFc = !!(pvCfg.forecast_today || pvCfg.forecast_tomorrow);
    const pvExtra = !hasFc ? '' : `
      <text class="fl2" x="${p.cx - 28}" y="23">сьогодні</text>
      <text class="fv" id="fc-t" x="${p.cx - 28}" y="34">--</text>
      <line class="dsep" x1="${p.cx}" x2="${p.cx}" y1="15" y2="35"/>
      <text class="fl2" x="${p.cx + 28}" y="23">завтра</text>
      <text class="fv" id="fc-n" x="${p.cx + 28}" y="34">--</text>`;
    const g = N.grid;
    const gridExtra = `
      <text class="warn" id="gw" x="${g.cx}" y="${g.cy + 68}"></text>
      <text class="sub" id="gs" x="${g.cx}" y="${g.cy + 78}" style="font-size:9px"></text>`;
    const flowLines = Object.entries(F)
      .map(([k, d]) => `<path class="flow" id="f-${k}" d="${d}"/>`).join('');
    // по одному шару кульок на кожне джерело (pv / grid / bat) на кожній лінії
    const flowDots = Object.entries(F).map(([k, d]) =>
      Object.entries(SRC).map(([s, col]) =>
        `<path class="dots" id="p-${k}-${s}" d="${d}" stroke="${col}"/>`).join('')).join('');

    const top = 165 - ih / 2, bottom = 165 + ih / 2;
    const smartNode = sm ? `
          <g id="n-smart">
            <g class="ic" id="ic-smart" transform="translate(${c - 20},248)" style="color:${C_OFF}">${ICON_SMART}</g>
            <text class="num" id="t-smart" x="${c}" y="304" style="font-size:16px">--</text>
            <text class="unit" x="${c}" y="316">kW · Smart Load</text>
            <circle class="hit clk" id="hit-smart" cx="${c}" cy="280" r="34"/>
          </g>` : '';
    this.shadowRoot.innerHTML = `
      <style>${CSS}</style>
      <ha-card>
        <svg class="main" viewBox="0 0 ${W} ${VBH}" style="height:${this._H}px" xmlns="http://www.w3.org/2000/svg">
          <text class="hdr" id="clock" x="${c}" y="20"></text>
          <text class="hdr" id="dow" x="${W - 25}" y="21" style="font-size:13px;text-anchor:end"></text>

          ${flowLines}
          ${flowDots}

          ${node('pv', ICON_PV, pvExtra)}
          ${node('grid', ICON_GRID, gridExtra)}
          ${node('bat', '', batExtra, batIcons, batCenter)}
          ${node('load', ICON_LOAD)}
          ${smartNode}

          ${inverterSvg(c - iw / 2, top, iw, ih)}
          <text class="mode" id="ctr-m" x="${c}" y="${top - 6}"></text>
          <text id="ctr-t" x="${sm ? c + 10 : c}" y="${bottom + 14}" style="font-size:12px;font-weight:700;text-anchor:${sm ? 'start' : 'middle'}">--</text>
        </svg>
      </ha-card>`;

    this.shadowRoot.querySelectorAll('[data-pop]').forEach((el) => {
      el.addEventListener('click', (e) => {
        e.stopPropagation();
        const key = el.dataset.pop;
        const n = this._nodeOf(key);
        if (el.classList.contains('hit') && this._detail[n]) this._closeD(n);
        else this._openD(n, key);
      });
    });
    const hs = this._q('hit-smart');
    if (hs) {
      hs.addEventListener('click', (e) => {
        e.stopPropagation();
        const x = this._config.smartload;
        const parts = [['P', x.power], ['U', x.voltage], ['I', x.current]]
          .filter(([, id]) => id).map(([l, id]) => `${l}: ${this._fmt(id)}`);
        const sub = this._q('t-smart');
        const lab = this.shadowRoot.querySelector('#n-smart .unit');
        if (this._smartTimer) { clearTimeout(this._smartTimer); this._smartTimer = null; lab.textContent = 'kW · Smart Load'; return; }
        lab.textContent = parts.join(' · ');
        this._smartTimer = setTimeout(() => { lab.textContent = 'kW · Smart Load'; this._smartTimer = null; },
          (this._config.detail_timeout ?? 15) * 1000);
      });
    }
    this._built = true;
    this._tick();
  }

  _q(id) { return this.shadowRoot.getElementById(id); }

  /* ---------------- годинник ---------------- */
  _tick() {
    if (!this._built) return;
    const d = new Date(), p = (n) => String(n).padStart(2, '0');
    this._q('clock').textContent =
      `${p(d.getDate())}/${p(d.getMonth() + 1)}/${d.getFullYear()}  ${p(d.getHours())}:${p(d.getMinutes())}:${p(d.getSeconds())}`;
    this._q('dow').textContent = d.toLocaleDateString('uk-UA', { weekday: 'short' });
    this._q('sc-time').textContent =
      `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())} ${p(d.getHours())}:${p(d.getMinutes())}:${p(d.getSeconds())}`;
  }

  /* ---------------- допоміжні ---------------- */
  _st(id) { return id && this._hass ? this._hass.states[id] : undefined; }
  _num(id) {
    const s = this._st(id);
    if (!s) return null;
    const v = parseFloat(s.state);
    return Number.isFinite(v) ? v : null;
  }
  _kw(id) {
    const v = this._num(id);
    if (v === null) return null;
    const u = String(this._st(id).attributes.unit_of_measurement || '').trim().toLowerCase();
    if (u === 'kw') return v;
    if (u === 'mw') return v * 1000;
    return v / 1000;
  }
  // значення в kWh; одиниці визначаються автоматично (kWh за замовчуванням)
  _kwh(id) {
    const v = this._num(id);
    if (v === null) return null;
    const u = String(this._st(id).attributes.unit_of_measurement || '').trim().toLowerCase();
    if (u === 'wh') return v / 1000;
    if (u === 'mwh') return v * 1000;
    return v;
  }
  _fmt(id) {
    const s = this._st(id);
    if (!s) return 'н/д';
    if (s.state === 'on') return 'Увімкнено';
    if (s.state === 'off') return 'Вимкнено';
    const n = Number(s.state);
    const u = s.attributes.unit_of_measurement || '';
    if (s.state.trim() !== '' && Number.isFinite(n)) return `${Math.round(n * 100) / 100} ${u}`.trim();
    return s.state;
  }
  _mode(id) {
    const s = this._st(id);
    if (!s) return MODE_UNKNOWN;
    const raw = String(s.state).trim();
    const n = Number(raw);
    if (raw !== '' && Number.isInteger(n)) return MODES[n] || MODE_UNKNOWN;
    const low = raw.toLowerCase();
    const hit = MODES.find((m) => m[0].toLowerCase() === low);
    if (hit) return hit;
    return low === 'unavailable' || low === 'unknown' || low === '' ? MODE_UNKNOWN : [raw, C_OFF];
  }

  // кульки на лінії потоку k: sh = частки джерел {pv, grid, bat} (null = немає потоку);
  // кожне джерело отримує свої позиції в циклі, тому кольори чергуються
  _dots(k, sh, rev) {
    const seq = sh ? allocSlots(sh) : null;
    Object.keys(SRC).forEach((s) => {
      const el = this._q(`p-${k}-${s}`);
      const key = `${k}-${s}`;
      const pos = seq ? seq.reduce((a, v, i) => (v === s ? a.concat(i) : a), []) : [];
      const cur = this._anims[key];
      if (!pos.length) {
        el.classList.remove('on');
        if (cur) { cur.anim.cancel(); delete this._anims[key]; }
        return;
      }
      const arr = pos.map((p, j) => {
        const nxt = j + 1 < pos.length ? pos[j + 1] : pos[0] + SLOTS;
        return `0.01 ${((nxt - p) * SP - 0.01).toFixed(2)}`;
      }).join(' ');
      const o0 = -(3 + pos[0] * SP);
      const sig = `${arr}|${o0}|${rev ? 1 : 0}`;
      el.setAttribute('stroke-dasharray', arr);
      el.classList.add('on');
      if (cur && cur.sig === sig) return;      // нічого не змінилось — не перезапускаємо анімацію
      if (cur) cur.anim.cancel();
      const anim = el.animate(
        [{ strokeDashoffset: `${o0}px` }, { strokeDashoffset: `${o0 - CYC}px` }],
        { duration: (CYC / SPEED) * 1000, iterations: Infinity, easing: 'linear', direction: rev ? 'reverse' : 'normal' });
      this._anims[key] = { sig, anim };
    });
  }

  /* ---------------- оновлення ---------------- */
  _update() {
    const c = this._config;
    const thr = c.grid_voltage_threshold ?? 180;

    const sw = c.grid.switch ? (this._st(c.grid.switch) || {}).state : 'on';
    const volt = this._num(c.grid.voltage);
    const present = volt !== null ? volt >= thr : sw === 'on';
    const gridState = !present ? 'none' : sw === 'off' ? 'relay' : 'ok';
    const gridOk = gridState === 'ok';

    const pvP = this._kw(c.pv.power) ?? 0;
    const gP = gridOk ? (this._kw(c.grid.power) ?? 0) : 0;
    const bP = this._kw(c.battery.power) ?? 0;   // мінус = розряд
    const lP = this._kw(c.load.power) ?? 0;

    const lim = {
      pv: c.pv.limit ?? 9, grid: c.grid.limit ?? 6,
      bat: c.battery.limit ?? 6, load: c.load.limit ?? 6,
    };

    const soc = this._num(c.battery.soc);
    const s1 = this._num(c.battery.bms1 && c.battery.bms1.soc);
    const s2 = this._num(c.battery.bms2 && c.battery.bms2.soc);
    const socCol = (v) => (v === null ? C_OFF : v < 20 ? C_BAD : v < 50 ? C_WARN : C_OK);

    const steps = c.color_mode === 'steps';
    const setG = (k, val, base, opt = {}) => {
      const { cx, cy } = this._N[k];
      const frac = opt.frac !== undefined ? opt.frac
        : lim[k] > 0 ? Math.min(Math.abs(val) / lim[k], 1) : 0;
      const off = base === C_OFF;
      const col = opt.col ? opt.col : off ? C_OFF
        : steps ? (frac <= 0.25 ? C_OK : frac <= 0.5 ? '#fdd835' : frac <= 0.75 ? C_WARN : C_BAD)
        : colorAt(frac);
      for (let i = 0; i < SEGS; i++) {
        const s = this._q(`s-${k}-${i}`);
        const a0 = i / SEGS, a1 = Math.min((i + 1) / SEGS, frac);
        if (a1 - a0 > 0.0005) {
          s.setAttribute('d', arcSeg(cx, cy, i ? a0 - 0.004 : a0, a1));
          s.style.stroke = opt.col || off || steps ? col : '';
        } else {
          s.setAttribute('d', '');
        }
      }
      if (k === 'bat') { this._q('e-bat').textContent = 100; return; }
      const t = this._q(`t-${k}`);
      t.textContent = val.toFixed(2);
      t.style.fill = col;
      this._q(`e-${k}`).textContent = lim[k];
    };
    setG('pv', pvP, C_OK);
    setG('grid', gP, gridOk ? C_OK : C_OFF);
    const socG = soc !== null ? soc : (s1 !== null && s2 !== null ? (s1 + s2) / 2 : (s1 ?? s2));
    setG('bat', 0, C_OK, { frac: socG === null ? 0 : Math.max(0, Math.min(socG, 100)) / 100, col: socCol(socG) });
    setG('load', lP, C_OK);

    const vTxt = volt === null ? '' : `${Math.round(volt)} V`;
    this._q('gx').style.display = gridState === 'none' ? '' : 'none';
    this._q('gb').style.display = gridState === 'relay' ? '' : 'none';
    const gw = this._q('gw');
    gw.textContent = gridState === 'none' ? 'НЕМАЄ МЕРЕЖІ'
      : gridState === 'relay' ? 'ВІДКЛЮЧЕНО РЕЛЕ' : '';
    gw.style.fill = gridState === 'relay' ? C_WARN : C_BAD;
    this._q('gs').textContent = gridState === 'relay' ? `мережа є · ${vTxt}`
      : gridState === 'none' ? vTxt : '';

    // прогноз сонця (kWh): сьогодні (залишок) / завтра; нижче порога -> хмари замість сонця
    const fcT = this._kwh(c.pv.forecast_today);
    const fcN = this._kwh(c.pv.forecast_tomorrow);
    const fcThr = c.pv.forecast_threshold ?? 4;
    const cloudy = fcT !== null && fcT < fcThr;
    this._q('pv-sun').style.display = cloudy ? 'none' : '';
    this._q('pv-cloud').style.display = cloudy ? '' : 'none';
    const ft = this._q('fc-t'), fn = this._q('fc-n');
    if (!ft || !fn) { /* прогноз не налаштовано */ } else {
    ft.textContent = fcT === null ? '--' : `${fcT.toFixed(1)} kWh`;
    ft.style.fill = fcT === null ? C_OFF : cloudy ? C_WARN : '#fbc02d';
    fn.textContent = fcN === null ? '--' : `${fcN.toFixed(1)} kWh`;
    }

    const sm = c.smartload;
    const sP = sm ? (this._kw(sm.power) ?? 0) : 0;   // Smart Load, кВт

    // ---- потоки: хто кого живить ----
    // джерела: PV, імпорт з мережі, розряд АКБ; споживачі: навантаження, заряд АКБ, експорт у мережу.
    // Енергія кожного споживача розподіляється між джерелами пропорційно їх потужності
    // (АКБ не заряджається від самої себе, мережа не експортує свій імпорт).
    const eps = 0.02;
    const pvS = Math.max(pvP, 0), gIn = Math.max(gP, 0), bDis = Math.max(-bP, 0);
    const mix = (sh, fb) => (Object.values(sh).some((v) => v > 1e-6) ? sh : { [fb]: 1 });
    const flows = {
      pv:   pvP > eps ? { sh: { pv: 1 }, rev: false } : null,
      grid: gP > eps ? { sh: { grid: 1 }, rev: false }
          : gP < -eps ? { sh: mix({ pv: pvS, bat: bDis }, 'pv'), rev: true } : null,
      bat:  bP < -eps ? { sh: { bat: 1 }, rev: false }
          : bP > eps ? { sh: mix({ pv: pvS, grid: gIn }, 'grid'), rev: true } : null,
      load: lP > eps ? { sh: mix({ pv: pvS, grid: gIn, bat: bDis }, 'grid'), rev: false } : null,
    };
    if (sm) flows.smart = sP > eps ? { sh: mix({ pv: pvS, grid: gIn, bat: bDis }, 'grid'), rev: false } : null;
    Object.keys(flows).forEach((k) => {
      const f = flows[k];
      const line = this._q(`f-${k}`);
      line.classList.toggle('on', !!f);
      line.classList.toggle('rev', !!(f && f.rev));
      // пунктир — кольором переважного джерела, кульки поверх чергують усі кольори
      const dom = f ? Object.keys(f.sh).reduce((a, b) => ((f.sh[b] || 0) > (f.sh[a] || 0) ? b : a), Object.keys(f.sh)[0]) : null;
      line.style.stroke = f ? SRC[dom] : '';
      this._dots(k, f ? f.sh : null, f ? f.rev : false);
    });

    // Smart Load: піктограма + значення (колір за навантаженням, сірий коли споживання нема)
    if (sm) {
      const sLim = sm.limit ?? 3;
      const active = sP > eps;
      const scol = active ? colorAt(Math.min(sP / sLim, 1)) : C_OFF;
      const st = this._q('t-smart');
      st.textContent = sP.toFixed(2);
      st.style.fill = scol;
      this._q('ic-smart').style.color = scol;
    }

    // центр узла АКБ: SOC каждой батареи
    [['t-bat1', s1], ['t-bat2', s2]].forEach(([id, v]) => {
      const el = this._q(id);
      el.textContent = v === null ? '--' : `${Math.round(v)}%`;
      el.style.fill = socCol(v);
    });
    // снизу: мощность АКБ в ваттах со знаком (+ заряд, − разряд)
    const bW = Math.round(Math.abs(bP) * 1000);
    const bs = this._q('bsoc');
    if (bW < 20) {
      bs.textContent = '0 W';
      bs.style.fill = C_OFF;
    } else {
      bs.textContent = `${bP > 0 ? '+' : '−'}${bW} W`;
      bs.style.fill = bP > 0 ? C_OK : C_WARN;
    }
    this._q('bsub').textContent = '';
    const lvl = (k, s) => {
      const r = this._q(`lv-${k}`);
      const v = s === null ? 0 : Math.max(0, Math.min(s, 100));
      const h = (23 * v) / 100;
      r.setAttribute('y', 28 - h);
      r.setAttribute('height', h);
      r.setAttribute('fill', v < 20 ? C_BAD : v < 50 ? C_WARN : C_OK);
    };
    lvl('bms1', s1);
    lvl('bms2', s2);

    // стан інвертора (підпис під малюнком) і режим роботи (над малюнком)
    const inv = c.inverter && c.inverter.switch ? (this._st(c.inverter.switch) || {}).state : undefined;
    const ct = this._q('ctr-t');
    const [txt, col] = inv === 'on' ? ['ON', C_OK] : inv === 'off' ? ['OFF', C_BAD] : ['--', C_OFF];
    ct.textContent = txt;
    ct.style.fill = col;

    let modeName = '';
    const mEl = this._q('ctr-m');
    if (c.inverter && c.inverter.mode) {
      const [mName, mCol] = this._mode(c.inverter.mode);
      modeName = mName;
      mEl.textContent = mName;
      mEl.style.fill = mCol;
    } else {
      mEl.textContent = '';
    }

    // екран інвертора (дрібні живі значення)
    this._q('sc-pv').textContent = `${pvP.toFixed(2)}kW`;
    this._q('sc-grid').textContent = `${gP.toFixed(2)}kW`;
    this._q('sc-load').textContent = `${lP.toFixed(2)}kW`;
    this._q('sc-soc').textContent = soc === null ? '--' : `${Math.round(soc)}%`;
    this._q('sc-mode').textContent = modeName;

    // світлодіоди: зелений = активно; немає мережі — усі мигають (мережа червоним, решта помаранчевим);
    // мережа є, але відключена реле — мигає лише GRID
    const LED_OFF = '#3b3f44', LED_ON = '#2ecc71';
    const led = (id, on, color, blink) => {
      const el = this._q(id);
      el.style.fill = on ? color : LED_OFF;
      el.classList.toggle('blink', !!blink);
    };
    const noGrid = gridState === 'none';
    const fault = modeName === 'Fault';
    const invKnown = inv === 'on' || inv === 'off';
    led('led-status', invKnown || fault, fault || inv === 'off' ? C_BAD : LED_ON, noGrid || fault);
    led('led-pv', pvP > eps, LED_ON, noGrid);
    led('led-bat', Math.abs(bP) > eps, bP < 0 ? C_WARN : LED_ON, noGrid);
    led('led-load', lP > eps, LED_ON, noGrid);
    led('led-grid', gridState !== 'ok', gridState === 'relay' ? C_WARN : C_BAD, gridState !== 'ok');
    if (noGrid) {
      ['led-status', 'led-pv', 'led-bat', 'led-load'].forEach((id) => { this._q(id).style.fill = C_WARN; });
    }

    Object.keys(this._detail).forEach((n) => this._renderD(n));
  }

  /* ---------------- деталі всередині піктограми ---------------- */
  _nodeOf(key) { return key.startsWith('bms') ? 'bat' : key; }

  _popDef(key) {
    const c = this._config, b = c.battery;
    const D = {
      pv: ['PV', [
        ['Потужність', c.pv.power], ['Напруга', c.pv.voltage],
        ['Струм', c.pv.current], ['За день', c.pv.today]]],
      grid: ['Мережа', [
        ['Вимикач', c.grid.switch], ['Потужність', c.grid.power],
        ['Напруга', c.grid.voltage], ['Струм', c.grid.current]]],
      load: ['Навантаження', [
        ['Потужність', c.load.power], ['Напруга', c.load.voltage], ['Струм', c.load.current]]],
      bat: ['АКБ (всього)', [
        ['Підключено', b.packs], ['Потужність', b.power], ['SOC', b.soc]]],
      bms1: ['АКБ 1', [
        ['SOC', b.bms1 && b.bms1.soc], ['Потужність', b.bms1 && b.bms1.power],
        ['Струм', b.bms1 && b.bms1.current]]],
      bms2: ['АКБ 2', [
        ['SOC', b.bms2 && b.bms2.soc], ['Потужність', b.bms2 && b.bms2.power],
        ['Струм', b.bms2 && b.bms2.current]]],
    };
    return D[key];
  }

  _openD(n, key) {
    this._detail[n] = key;
    this._renderD(n);
    this._armTimer(n);
  }
  _closeD(n) {
    delete this._detail[n];
    clearTimeout(this._timers[n]);
    this._renderD(n);
  }
  _armTimer(n) {
    clearTimeout(this._timers[n]);
    const t = (this._config.detail_timeout ?? 15) * 1000;
    if (t > 0) this._timers[n] = setTimeout(() => this._closeD(n), t);
  }
  _renderD(n) {
    const key = this._detail[n];
    this._q(`d-${n}`).style.display = key ? 'none' : '';
    this._q(`x-${n}`).style.display = key ? '' : 'none';
    if (!key) return;
    const def = this._popDef(key);
    if (!def) return;
    this._q(`xt-${n}`).textContent = def[0];
    const rows = def[1].filter(([, id]) => id);
    for (let i = 0; i < ROWS; i++) {
      const r = rows[i];
      this._q(`xl-${n}-${i}`).textContent = r ? r[0] : '';
      this._q(`xv-${n}-${i}`).textContent = r ? this._fmt(r[1]) : '';
    }
  }
}

const CARD_VERSION = '1.0.0';
console.info(`%c PAMTEK INVERTER FLOW CARD %c ${CARD_VERSION} `, 'background:#43a047;color:#fff;font-weight:700', 'background:#333;color:#fff');

customElements.define('inverter-flow-card-wide', InverterFlowCardWide);
window.customCards = window.customCards || [];
window.customCards.push({
  type: 'inverter-flow-card-wide',
  name: 'PAMTEK Inverter Flow Card (wide)',
  description: 'PAMTEK: схема живлення гібридного інвертора (AOHAI / Sandisolar / Megatron / Coretech NewGen) на всю ширину',
});