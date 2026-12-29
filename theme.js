// Color settings. Every configurable element has up to three parts: fg
// (foreground), bg (background) and border. Values are resolved in this order:
//   this browser's settings (localStorage) → SITE_THEME below → built-in default.
// To change the colors for every visitor, export a file from the settings page
// and paste its "colors" object into SITE_THEME, then run `npm run bump`.
const SITE_THEME = Object.freeze({
});

const THEME_STORAGE_KEY = 'the100:theme';
const THEME_PARTS = ['fg', 'bg', 'border'];
const THEME_PART_LABELS = { fg: '前景', bg: '背景', border: '边框' };

// ── Color math (colors are stored as #rrggbb or #rrggbbaa) ──────
const themeHex2 = n => Math.max(0, Math.min(255, Math.round(n))).toString(16).padStart(2, '0');
function normalizeThemeColor(value) {
  if (typeof value !== 'string') return null;
  const text = value.trim().toLowerCase();
  let m = /^#?([0-9a-f]{3}|[0-9a-f]{6}|[0-9a-f]{8})$/.exec(text);
  if (m) {
    let hex = m[1].length === 3 ? [...m[1]].map(c => c + c).join('') : m[1];
    if (hex.length === 8 && hex.endsWith('ff')) hex = hex.slice(0, 6);
    return '#' + hex;
  }
  m = /^rgba?\(\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)\s*(?:,\s*([\d.]+)\s*)?\)$/.exec(text);
  return m ? themeWithAlpha('#' + themeHex2(+m[1]) + themeHex2(+m[2]) + themeHex2(+m[3]), m[4] === undefined ? 1 : +m[4]) : null;
}
function themeAlpha(hex) { return hex.length === 9 ? parseInt(hex.slice(7), 16) / 255 : 1; }
function themeWithAlpha(hex, alpha) {
  const a = themeHex2(alpha * 255);
  return hex.slice(0, 7) + (a === 'ff' ? '' : a);
}
function hexToHsl(hex) {
  const [r, g, b] = [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16) / 255);
  const max = Math.max(r, g, b), min = Math.min(r, g, b), d = max - min, l = (max + min) / 2;
  const s = d ? d / (1 - Math.abs(2 * l - 1)) : 0;
  let h = 0;
  if (d) h = 60 * (max === r ? ((g - b) / d + 6) % 6 : max === g ? (b - r) / d + 2 : (r - g) / d + 4);
  return { h: Math.round(h) % 360, s: Math.round(s * 100), l: Math.round(l * 100), a: Math.round(themeAlpha(hex) * 100) };
}
function hslToHex({ h, s, l, a = 100 }) {
  const S = s / 100, L = l / 100, k = n => (n + h / 30) % 12;
  const f = n => L - S * Math.min(L, 1 - L) * Math.max(-1, Math.min(k(n) - 3, 9 - k(n), 1));
  return themeWithAlpha('#' + [0, 8, 4].map(n => themeHex2(f(n) * 255)).join(''), a / 100);
}

// ── Configurable elements ───────────────────────────────────────
// Each part is [default, ...css variables]. A default naming another variable
// ('--line') follows it. `derive` gives the alpha at which an untouched bg or
// border follows a changed foreground. `solid` backgrounds have no transparency.
// index.html must use the same defaults as fallbacks: var(--name, default).
function buildThemeGroups() {
  const dimension = (id, label, color, derive, extra = {}) => ({
    id, label, derive, dimension: true,
    fg: [color], bg: [themeWithAlpha(color, derive.bg)], border: [themeWithAlpha(color, derive.border)], ...extra,
  });
  const domainVar = { Nature: '--nature', Spirit: '--spirit', Society: '--society' };
  return [
    { id: 'ui', label: '界面', hint: '页面、面板和按钮的基础颜色。', items: [
      { id: 'page', label: '页面', solid: true, fg: ['#e8ecf2', '--text'], bg: ['#0a0d13', '--bg'], border: ['#1a202b', '--line-soft'] },
      { id: 'panel', label: '面板与次要文字', solid: true, fg: ['#a7b0bf', '--text-2'], bg: ['#10141c', '--surface-1'], border: ['#252c39', '--line'] },
      { id: 'control', label: '控件与辅助文字', solid: true, fg: ['#6c7686', '--text-3'], bg: ['#161b25', '--surface-2'] },
      { id: 'hover', label: '控件悬停', solid: true, bg: ['#1e2430', '--surface-3'] },
      { id: 'accent', label: '选中与强调', derive: { bg: 0.14, border: 0.45 }, fg: ['#7cb0ff', '--accent'],
        bg: ['rgba(124, 176, 255, .14)', '--accent-bg'], border: ['rgba(124, 176, 255, .45)', '--accent-line'] },
      { id: 'title', label: '标题与排名', fg: ['#e6c27a', '--gold'] },
      { id: 'toolbar', label: '地图工具栏', fg: ['--text-2', '--toolbar-text'], bg: ['rgba(16, 20, 28, .74)', '--glass'], border: ['--line', '--toolbar-line'] },
      { id: 'popover', label: '悬停提示与下拉菜单', fg: ['--text', '--popover-text'], bg: ['rgba(20, 25, 34, .94)', '--popover-bg'], border: ['--line', '--popover-line'] },
      { id: 'reader-zh', label: '中文正文', fg: ['#d5dbe4', '--reader-zh'] },
      { id: 'reader-en', label: '英文正文', fg: ['--text-3', '--reader-en'] },
    ] },
    { id: 'map', label: '地图', hint: '平面地图和地球仪共用。各地区的陆地颜色在“地区”中调整。', items: [
      { id: 'backdrop', label: '地图外背景', solid: true, bg: ['#101828', '--map-backdrop'] },
      { id: 'ocean', label: '海洋', solid: true, bg: ['#0b1422', '--ocean'], border: ['rgba(148, 163, 184, .14)', '--ocean-line'] },
      { id: 'land', label: '未归类陆地与国界', solid: true, bg: ['#1b2436'], border: ['#2a3550'] },
      { id: 'graticule', label: '经纬线', border: ['rgba(148, 163, 184, .07)', '--graticule'] },
      { id: 'dot', label: '人物圆点', fg: ['--bg', '--dot-text'], border: ['#0a0d13', '--dot-line'] },
      { id: 'atmosphere', label: '地球仪光晕', solid: true, bg: ['#7cb0ff', '--atmosphere'] },
    ] },
    { id: 'timeline', label: '时间线', hint: '人物条和圆点的颜色取自当前的着色维度。', items: [
      { id: 'plot', label: '绘图区与时代名', fg: ['--text-2', '--plot-text'], bg: ['--bg', '--plot-bg'], border: ['--line-soft', '--plot-line'] },
      { id: 'axis', label: '刻度文字与坐标轴', fg: ['--text-3', '--axis-text'], border: ['--line', '--axis-line'] },
      { id: 'grid', label: '网格线', border: ['rgba(148, 163, 184, .06)', '--grid-line'] },
      { id: 'bar', label: '人物条内文字', fg: ['--bg', '--bar-text'] },
    ] },
    { id: 'region', label: '地区', hint: '前景用于地图陆地（自动调暗）、圆点和标签文字；背景和边框用于标签。',
      items: Object.entries(REGIONS).map(([id, r]) => dimension(id, r.label, normalizeThemeColor(r.color), { bg: 0.15, border: 0.27 })) },
    { id: 'domain', label: '领域', hint: '前景用于圆点、时间线泳道和文字；背景和边框用于标签及选中的筛选按钮。',
      items: Object.entries(DOMAIN_LABELS).map(([id, d]) => {
        const v = domainVar[id];
        return dimension(id, d.label, normalizeThemeColor(d.color), { bg: 0.14, border: 0.4 },
          { fg: [d.color, v, v + '-text'], bg: [themeWithAlpha(d.color, 0.14), v + '-bg'], border: [themeWithAlpha(d.color, 0.4), v + '-line'] });
      }) },
    { id: 'role', label: '身份', hint: '前景用于圆点、人物条和标签文字；背景和边框用于标签。',
      items: Object.entries(ROLE_COLORS).map(([id, color]) => dimension(id, ROLE_LABELS[id] || id, color, { bg: 0.09, border: 0.27 })) },
    { id: 'period', label: '时段', hint: '前景用于文字和时间线底色；背景和边框用于时段胶囊。',
      items: Object.entries(PERIOD_CATEGORIES).map(([id, c]) => dimension(id, c.zh, c.color, { bg: 0.22, border: 0.55 }, {
        fg: [c.color, `--period-${id}`], bg: [themeWithAlpha(c.color, 0.22), `--period-${id}-bg`],
        border: [themeWithAlpha(c.color, 0.55), `--period-${id}-line`], always: true })) },
  ];
}

const THEME_GROUPS = buildThemeGroups();
const themeIndex = new Map();      // 'group.item.part' → { group, item, part }
const themeVarKeys = new Map();    // '--name' → key
function indexTheme() {
  themeIndex.clear();
  for (const group of THEME_GROUPS) for (const item of group.items) for (const part of THEME_PARTS) {
    if (!item[part]) continue;
    const key = `${group.id}.${item.id}.${part}`;
    themeIndex.set(key, { group, item, part });
    for (const name of item[part].slice(1)) themeVarKeys.set(name, key);
  }
}
indexTheme();

const isOpaquePart = (item, part) => part === 'fg' || Boolean(item.solid && part === 'bg');

// Keep only known keys with valid colors, so a bad import can't break the page.
function sanitizeTheme(colors) {
  const clean = {};
  if (!colors || typeof colors !== 'object') return clean;
  for (const [key, { item, part }] of themeIndex) {
    const color = Object.hasOwn(colors, key) ? normalizeThemeColor(colors[key]) : null;
    if (color) clean[key] = isOpaquePart(item, part) ? color.slice(0, 7) : color;
  }
  return clean;
}

let userTheme = {};
const themeOverride = key => userTheme[key] || sanitizedSiteTheme[key] || null;
let sanitizedSiteTheme = sanitizeTheme(SITE_THEME);

// { value, changed }: changed is false while the built-in default applies.
function resolveTheme(key) {
  const { group, item, part } = themeIndex.get(key);
  const own = themeOverride(key);
  if (own) return { value: own, changed: true };
  const fg = part !== 'fg' && item.derive && themeOverride(`${group.id}.${item.id}.fg`);
  if (fg) return { value: themeWithAlpha(fg, item.derive[part]), changed: true };
  const fallback = item[part][0];
  if (fallback.startsWith('--')) return { value: resolveTheme(themeVarKeys.get(fallback)).value, changed: false };
  const value = normalizeThemeColor(fallback);
  return { value: isOpaquePart(item, part) ? value.slice(0, 7) : value, changed: false };
}
const themeValue = key => resolveTheme(key).value;

// Role tags need a background and border next to ROLE_COLORS' foreground.
function roleTagStyle(role) {
  if (!themeIndex.has(`role.${role}.fg`)) return '';
  return `color:${themeValue(`role.${role}.fg`)};background:${themeValue(`role.${role}.bg`)};border-color:${themeValue(`role.${role}.border`)}`;
}
function regionTagStyle(region) {
  return `color:${themeValue(`region.${region}.fg`)};background:${themeValue(`region.${region}.bg`)};border-color:${themeValue(`region.${region}.border`)}`;
}

// Objects in index.html that also hold colors; set by initTheme().
let themeTargets = { regionAdditions: {}, countryBase: {}, repaint() {} };

function applyTheme() {
  const style = document.documentElement.style;
  const set = (name, value) => (value ? style.setProperty(name, value) : style.removeProperty(name));
  for (const [key, { item, part }] of themeIndex) {
    const { value, changed } = resolveTheme(key);
    for (const name of item[part].slice(1)) set(name, changed || item.always ? value : null);
  }
  for (const id of Object.keys(PERIOD_CATEGORIES)) {
    const bg = themeValue(`period.${id}.bg`);
    set(`--period-${id}-hot`, themeWithAlpha(bg, Math.min(1, themeAlpha(bg) * 1.9)));
  }
  // The lit globe uses three shades of the ocean color.
  const ocean = resolveTheme('map.ocean.bg');
  const shade = dl => { const c = hexToHsl(ocean.value); return hslToHex({ ...c, l: Math.max(0, Math.min(100, c.l + dl)) }); };
  set('--ocean-light', ocean.changed && shade(12));
  set('--ocean-mid', ocean.changed && ocean.value);
  set('--ocean-dark', ocean.changed && shade(-8));
  style.colorScheme = hexToHsl(themeValue('ui.page.bg')).l > 55 ? 'light' : 'dark';

  for (const [key, { group, item, part }] of themeIndex) {
    if (part !== 'fg') continue;
    const value = themeValue(key);
    if (group.id === 'role') ROLE_COLORS[item.id] = value;
    else if (group.id === 'domain') DOMAIN_LABELS[item.id].color = value;
    else if (group.id === 'region') {
      if (REGIONS[item.id]) REGIONS[item.id].color = value;
      if (themeTargets.regionAdditions[item.id]) themeTargets.regionAdditions[item.id] = value;
    }
  }
  themeTargets.countryBase.fill = themeValue('map.land.bg');
  themeTargets.countryBase.stroke = themeValue('map.land.border');
}

function loadTheme() {
  try { userTheme = sanitizeTheme(JSON.parse(localStorage.getItem(THEME_STORAGE_KEY))); } catch { userTheme = {}; }
}
function saveTheme() {
  try {
    if (Object.keys(userTheme).length) localStorage.setItem(THEME_STORAGE_KEY, JSON.stringify(userTheme));
    else localStorage.removeItem(THEME_STORAGE_KEY);
    return true;
  } catch { return false; }
}

// ── Settings page ───────────────────────────────────────────────
function initTheme(targets) {
  themeTargets = targets;
  // Subregions colored only on the map join the region list.
  const regions = THEME_GROUPS.find(g => g.id === 'region');
  for (const [id, color] of Object.entries(targets.regionAdditions)) {
    if (regions.items.some(item => item.id === id)) continue;
    regions.items.push({ id, label: id, dimension: true, derive: { bg: 0.15, border: 0.27 },
      fg: [color], bg: [themeWithAlpha(color, 0.15)], border: [themeWithAlpha(color, 0.27)] });
  }
  indexTheme();
  sanitizedSiteTheme = sanitizeTheme(SITE_THEME);
  loadTheme();
  applyTheme();
  initThemePanel();
}

function initThemePanel() {
  const $ = id => document.getElementById(id);
  const panel = $('theme-panel'), list = $('theme-list'), openButton = $('theme-open');
  const inputs = Object.fromEntries(['h', 's', 'l', 'a'].map(k => [k, { range: $(`theme-${k}`), number: $(`theme-${k}-value`) }]));
  let groupId = 'ui', selected = 'ui.page.fg', hsl = null, frame = 0;

  // Repaint at most once per frame while a slider moves.
  function commit() {
    cancelAnimationFrame(frame);
    frame = requestAnimationFrame(() => { applyTheme(); themeTargets.repaint(); syncList(); });
    $('theme-status').textContent = saveTheme() ? '已自动保存到当前浏览器' : '浏览器禁止存储，刷新后会丢失';
  }
  function showGroup() {
    // Small screens show only the part of the site this group affects.
    document.body.dataset.themeGroup = groupId;
    renderTabs(); renderList();
    if (window.matchMedia('(max-width: 720px)').matches) window.dispatchEvent(new Event('resize'));
  }
  function renderTabs() {
    $('theme-tabs').replaceChildren(...THEME_GROUPS.map(group => {
      const tab = document.createElement('button');
      tab.type = 'button'; tab.className = 'fit-btn'; tab.textContent = group.label;
      tab.classList.toggle('active', group.id === groupId);
      tab.setAttribute('aria-pressed', String(group.id === groupId));
      tab.addEventListener('click', () => {
        groupId = group.id;
        const item = group.items[0];
        showGroup();
        select(`${groupId}.${item.id}.${THEME_PARTS.find(part => item[part])}`);
        list.scrollTop = 0;
      });
      return tab;
    }));
  }
  function renderList() {
    const group = THEME_GROUPS.find(g => g.id === groupId);
    $('theme-hint').textContent = group.hint;
    list.replaceChildren(...group.items.map(item => {
      const row = document.createElement('div');
      row.className = 'theme-row';
      const label = document.createElement('span');
      label.className = item.dimension ? 'tag-pill' : 'theme-label';
      label.textContent = item.label;
      if (item.dimension) label.dataset.sample = `${groupId}.${item.id}`;
      const name = document.createElement('div');
      name.className = 'theme-name';
      name.append(label);
      row.append(name, ...THEME_PARTS.map(part => {
        if (!item[part]) return document.createElement('span');
        const swatch = document.createElement('button');
        swatch.type = 'button'; swatch.className = 'theme-swatch';
        swatch.dataset.key = `${groupId}.${item.id}.${part}`;
        swatch.addEventListener('click', () => select(swatch.dataset.key));
        return swatch;
      }));
      return row;
    }));
    syncList();
  }
  function syncList() {
    for (const swatch of list.querySelectorAll('.theme-swatch')) {
      const { item, part } = themeIndex.get(swatch.dataset.key);
      const value = themeValue(swatch.dataset.key);
      swatch.style.setProperty('--swatch', value);
      swatch.classList.toggle('changed', Boolean(userTheme[swatch.dataset.key]));
      swatch.setAttribute('aria-pressed', String(swatch.dataset.key === selected));
      swatch.setAttribute('aria-label', `${item.label} ${THEME_PART_LABELS[part]} ${value}`);
      swatch.title = `${THEME_PART_LABELS[part]} ${value}`;
    }
    for (const sample of list.querySelectorAll('[data-sample]')) {
      const key = sample.dataset.sample;
      sample.style.color = themeValue(key + '.fg');
      sample.style.background = themeValue(key + '.bg');
      sample.style.borderColor = themeValue(key + '.border');
    }
    $('theme-reset-one').disabled = !userTheme[selected];
    $('theme-reset-all').disabled = !Object.keys(userTheme).length;
  }
  function syncEditor() {
    const { item, part } = themeIndex.get(selected);
    const { h, s, l, a } = hsl, color = hslToHex(hsl), opaque = color.slice(0, 7);
    $('theme-selected').textContent = `${item.label} · ${THEME_PART_LABELS[part]}`;
    for (const [k, input] of Object.entries(inputs)) {
      input.range.value = hsl[k];
      if (document.activeElement !== input.number) input.number.value = hsl[k];
    }
    $('theme-a-row').hidden = isOpaquePart(item, part);
    const hue = [0, 60, 120, 180, 240, 300, 360].map(x => `hsl(${x} 90% 55%)`).join(',');
    const track = (k, stops) => inputs[k].range.style.setProperty('--track', `linear-gradient(90deg,${stops})`);
    track('h', hue);
    track('s', `hsl(${h} 0% ${l}%),hsl(${h} 100% ${l}%)`);
    track('l', `#000,hsl(${h} ${s}% 50%),#fff`);
    track('a', `transparent,${opaque}`);
    const shown = themeOverride(selected) || themeValue(selected);
    $('theme-preview').style.setProperty('--swatch', shown);
    if (document.activeElement !== $('theme-hex')) $('theme-hex').value = shown;
  }
  function select(key) {
    selected = key;
    hsl = hexToHsl(themeValue(key));
    $('theme-hex').removeAttribute('aria-invalid');
    syncList(); syncEditor();
  }
  function setColor(color) {
    userTheme[selected] = color;
    syncEditor(); commit();
  }

  for (const [k, { range, number }] of Object.entries(inputs)) {
    const update = input => {
      if (input.value.trim() === '' || !Number.isFinite(Number(input.value))) return;
      hsl[k] = Math.max(0, Math.min(Number(range.max), Math.round(Number(input.value))));
      setColor(hslToHex(hsl));
    };
    range.addEventListener('input', () => update(range));
    number.addEventListener('input', () => update(number));
    number.addEventListener('change', () => { number.value = hsl[k]; });
  }
  $('theme-hex').addEventListener('input', () => {
    const { item, part } = themeIndex.get(selected);
    const color = normalizeThemeColor($('theme-hex').value);
    $('theme-hex').toggleAttribute('aria-invalid', !color);
    if (!color) return;
    const value = isOpaquePart(item, part) ? color.slice(0, 7) : color;
    hsl = hexToHsl(value);
    setColor(value);
  });
  $('theme-hex').addEventListener('change', () => {
    $('theme-hex').removeAttribute('aria-invalid');
    $('theme-hex').value = themeValue(selected);
  });
  $('theme-reset-one').addEventListener('click', () => {
    delete userTheme[selected];
    select(selected); commit();
  });
  $('theme-reset-all').addEventListener('click', () => {
    if (!window.confirm('恢复全部颜色？当前浏览器中的自定义颜色会被清除。')) return;
    userTheme = {};
    select(selected); commit();
  });
  $('theme-export').addEventListener('click', () => {
    const colors = { ...sanitizedSiteTheme, ...userTheme };
    const url = URL.createObjectURL(new Blob([JSON.stringify({ version: 1, colors }, null, 2)], { type: 'application/json' }));
    const link = Object.assign(document.createElement('a'), { href: url, download: 'the100-colors.json' });
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    $('theme-status').textContent = `已导出 ${Object.keys(colors).length} 项自定义颜色`;
  });
  $('theme-import').addEventListener('click', () => $('theme-file').click());
  $('theme-file').addEventListener('change', async () => {
    const [file] = $('theme-file').files;
    $('theme-file').value = '';
    if (!file) return;
    let colors = {};
    try { colors = sanitizeTheme(JSON.parse(await file.text())?.colors); } catch {}
    const count = Object.keys(colors).length;
    if (!count) { $('theme-status').textContent = '导入失败：文件中没有可用的颜色'; return; }
    userTheme = colors;
    select(selected); commit();
    $('theme-status').textContent = `已导入 ${count} 项颜色`;
  });

  // #colors links straight to the page, so it can be bookmarked and closed with Back.
  function syncOpen() {
    const open = location.hash === '#colors';
    if (open === document.body.classList.contains('theme-open')) return;
    document.body.classList.toggle('theme-open', open);
    panel.hidden = !open;
    openButton.setAttribute('aria-expanded', String(open));
    if (open) { showGroup(); select(selected); $('theme-close').focus({ preventScroll: true }); }
    window.dispatchEvent(new Event('resize'));   // the map and timeline share the remaining width
  }
  const close = () => {
    history.replaceState(null, '', location.pathname + location.search);
    syncOpen();
    openButton.focus({ preventScroll: true });
  };
  openButton.addEventListener('click', () => {
    if (location.hash === '#colors') close(); else location.hash = 'colors';
  });
  $('theme-close').addEventListener('click', close);
  panel.addEventListener('keydown', e => { if (e.key === 'Escape') { e.stopPropagation(); close(); } });
  window.addEventListener('hashchange', syncOpen);
  syncOpen();
}

// Apply saved colors before the first paint; initTheme() finishes the job.
if (typeof document !== 'undefined') { loadTheme(); applyTheme(); }
