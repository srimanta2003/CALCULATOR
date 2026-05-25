/* ProCalc Scientific Calculator Logic */
const state = {
  expression: '0',
  preview: '',
  result: '0',
  memory: 0,
  memoryHistory: [],
  history: [],
  theme: localStorage.getItem('procalc-theme') || 'system',
  angleMode: localStorage.getItem('procalc-angle') || 'Deg',
  graph: {
    scale: 40,
    offsetX: 0,
    offsetY: 0,
    function: 'x^2',
    custom: 'x^2',
  },
  voiceEnabled: false,
  soundEnabled: true,
  compact: false,
  sidebarOpen: true,
  undoStack: [],
  redoStack: [],
};

const DOM = {
  expressionDisplay: document.getElementById('expressionDisplay'),
  previewDisplay: document.getElementById('previewDisplay'),
  resultDisplay: document.getElementById('resultDisplay'),
  historyList: document.getElementById('historyList'),
  historySearch: document.getElementById('historySearch'),
  clearHistory: document.getElementById('clearHistory'),
  exportTxt: document.getElementById('exportTxt'),
  exportPdf: document.getElementById('exportPdf'),
  memoryBadge: document.getElementById('memoryBadge'),
  memoryList: document.getElementById('memoryList'),
  voiceBtn: document.getElementById('voiceBtn'),
  soundBtn: document.getElementById('soundBtn'),
  converterCategory: document.getElementById('converterCategory'),
  converterFrom: document.getElementById('converterFrom'),
  converterTo: document.getElementById('converterTo'),
  converterValue: document.getElementById('converterValue'),
  convertBtn: document.getElementById('convertBtn'),
  converterResult: document.getElementById('converterResult'),
  graphFunction: document.getElementById('graphFunction'),
  graphExpression: document.getElementById('graphExpression'),
  plotGraph: document.getElementById('plotGraph'),
  graphCanvas: document.getElementById('graphCanvas'),
  graphCoordinates: document.getElementById('graphCoordinates'),
  zoomIn: document.getElementById('zoomIn'),
  zoomOut: document.getElementById('zoomOut'),
  resetGraph: document.getElementById('resetGraph'),
  advancedResult: document.getElementById('advancedResult'),
  solverResult: document.getElementById('solverResult'),
  themeMenu: document.getElementById('themeMenu'),
  themePicker: document.getElementById('themePicker'),
  fullscreenBtn: document.getElementById('fullscreenBtn'),
  compactBtn: document.getElementById('compactBtn'),
  sidebarToggle: document.getElementById('sidebarToggle'),
  closeSidebar: document.getElementById('closeSidebar'),
  sidebar: document.getElementById('sidebar'),
  angleMode: document.getElementById('angleMode'),
  toast: document.getElementById('toast'),
  themeOptions: document.querySelectorAll('.theme-option'),
  tabButtons: document.querySelectorAll('.tab-btn'),
  tabPanels: document.querySelectorAll('.tab-panel'),
  actionButtons: document.querySelectorAll('[data-action]'),
  valueButtons: document.querySelectorAll('[data-value]'),
  memoryButtons: document.querySelectorAll('[data-memory]'),
  advButtons: document.querySelectorAll('[data-adv]'),
  solverButtons: document.querySelectorAll('[data-solve]'),
  panelButtons: document.querySelectorAll('.panel-btn'),
  graphCtx: document.getElementById('graphCanvas').getContext('2d'),
  dragHandle: document.getElementById('dragHandle'),
  calculatorShell: document.getElementById('calculatorShell'),
};

const conversions = {
  length: { Meter: 1, Kilometer: 0.001, Mile: 0.000621371, Inch: 39.3701, Foot: 3.28084 },
  weight: { Gram: 1, Kilogram: 0.001, Pound: 0.00220462 },
  temperature: { Celsius: 'C', Fahrenheit: 'F', Kelvin: 'K' },
  time: { Second: 1, Minute: 1/60, Hour: 1/3600 },
  speed: { 'km/h': 1, 'm/s': 0.277778 },
  storage: { KB: 1, MB: 0.001, GB: 0.000001, TB: 0.000000001 },
  area: { 'Square meter': 1, Acre: 0.000247105 },
  volume: { Liter: 1, Milliliter: 1000 },
  bases: { BIN: 'bin', OCT: 'oct', DEC: 'dec', HEX: 'hex' },
};

const constants = {
  π: Math.PI,
  pi: Math.PI,
  e: Math.E,
  phi: (1 + Math.sqrt(5)) / 2,
  G: 9.80665,
  c: 299792458,
  h: 6.62607015e-34,
};

const mathHelpers = {
  sec: x => 1 / Math.cos(x),
  csc: x => 1 / Math.sin(x),
  cot: x => 1 / Math.tan(x),
  asinh: x => Math.log(x + Math.sqrt(x * x + 1)),
  acosh: x => Math.log(x + Math.sqrt(x - 1) * Math.sqrt(x + 1)),
  atanh: x => 0.5 * Math.log((1 + x) / (1 - x)),
  log10: x => Math.log10(x),
  ln: x => Math.log(x),
  sqrt: x => Math.sqrt(x),
  cbrt: x => Math.cbrt(x),
  root: (x, n) => Math.sign(x) * Math.pow(Math.abs(x), 1 / n),
  factorial: x => {
    const n = Math.floor(x);
    if (n < 0) return NaN;
    let result = 1;
    for (let i = 2; i <= n; i++) result *= i;
    return result;
  },
  rand: () => Math.random(),
  round: x => Math.round(x),
  floor: x => Math.floor(x),
  ceil: x => Math.ceil(x),
  abs: x => Math.abs(x),
  exp: x => Math.exp(x),
  pow: (x, y) => Math.pow(x, y),
};

function setTheme(theme) {
  state.theme = theme;
  document.documentElement.setAttribute('data-theme', theme);
  localStorage.setItem('procalc-theme', theme);
  showToast(`Theme set to ${theme}`);
}

function applyStoredSettings() {
  setTheme(state.theme);
  DOM.angleMode.textContent = state.angleMode;
  state.sidebarOpen = true;
  DOM.sidebar.style.display = 'block';
  if (state.theme === 'system') {
    const media = window.matchMedia('(prefers-color-scheme: dark)');
    document.documentElement.setAttribute('data-theme', media.matches ? 'dark' : 'light');
  }
}

function showToast(message) {
  DOM.toast.textContent = message;
  DOM.toast.classList.add('show');
  clearTimeout(showToast.timeoutId);
  showToast.timeoutId = setTimeout(() => DOM.toast.classList.remove('show'), 2600);
}

function clamp(value, min, max) {
  return Math.min(Math.max(value, min), max);
}

function sanitizeExpression(expr) {
  return expr
    .replace(/×/g, '*')
    .replace(/÷/g, '/')
    .replace(/\^/g, '**')
    .replace(/π/g, 'PI')
    .replace(/(?<![A-Za-z0-9_.])e(?![A-Za-z])/g, 'E')
    .replace(/√\(/g, 'sqrt(')
    .replace(/([0-9])\(/g, '$1*(')
    .replace(/\)\(/g, ')*(')
    .replace(/([0-9])([A-Za-z])/g, '$1*$2')
    .replace(/\bdeg\b/gi, state.angleMode === 'Rad' ? '1' : '1')
    .replace(/%/g, '/100');
}

function buildExpression(expr) {
  const sanitized = sanitizeExpression(expr);
  const angle = state.angleMode;
  const convert = x => (angle === 'Deg' ? (x * Math.PI) / 180 : angle === 'Grad' ? (x * Math.PI) / 200 : x);
  const convertInv = x => (angle === 'Deg' ? (x * 180) / Math.PI : angle === 'Grad' ? (x * 200) / Math.PI : x);

  const functionMap = {
    sin: `Math.sin(${angle === 'Deg' ? 'toRad' : angle === 'Grad' ? 'toGradRad' : ''}($1))`,
  };

  return sanitized;
}

function evaluateExpression(expr) {
  if (!expr || expr.trim() === '') return '';
  try {
    const formula = sanitizeExpression(expr);
    const toRad = x => (state.angleMode === 'Deg' ? (x * Math.PI) / 180 : state.angleMode === 'Grad' ? (x * Math.PI) / 200 : x);
    const fromRad = x => (state.angleMode === 'Deg' ? (x * 180) / Math.PI : state.angleMode === 'Grad' ? (x * 200) / Math.PI : x);
    const context = {
      ...mathHelpers,
      PI: Math.PI,
      E: Math.E,
      phi: constants.phi,
      τ: 2 * Math.PI,
      sec: mathHelpers.sec,
      csc: mathHelpers.csc,
      cot: mathHelpers.cot,
      asinh: mathHelpers.asinh,
      acosh: mathHelpers.acosh,
      atanh: mathHelpers.atanh,
      log10: mathHelpers.log10,
      ln: mathHelpers.ln,
      sqrt: mathHelpers.sqrt,
      cbrt: mathHelpers.cbrt,
      root: mathHelpers.root,
      factorial: mathHelpers.factorial,
      rand: mathHelpers.rand,
      abs: mathHelpers.abs,
      floor: mathHelpers.floor,
      ceil: mathHelpers.ceil,
      round: mathHelpers.round,
      exp: mathHelpers.exp,
      pow: mathHelpers.pow,
      sin: x => Math.sin(toRad(x)),
      cos: x => Math.cos(toRad(x)),
      tan: x => Math.tan(toRad(x)),
      asin: x => fromRad(Math.asin(x)),
      acos: x => fromRad(Math.acos(x)),
      atan: x => fromRad(Math.atan(x)),
      sinh: x => Math.sinh(x),
      cosh: x => Math.cosh(x),
      tanh: x => Math.tanh(x),
      abs: x => Math.abs(x),
    };

    const runner = new Function(...Object.keys(context), `return ${formula}`);
    const result = runner(...Object.values(context));
    if (result === Infinity || result === -Infinity) throw new Error('Infinity');
    if (Number.isNaN(result)) throw new Error('Invalid result');
    return result;
  } catch (error) {
    return error.message.includes('Infinity') ? '∞' : 'Error';
  }
}

function formatOutput(value) {
  if (value === null || value === undefined || value === '') return '0';
  if (typeof value === 'number' && !Number.isFinite(value)) return '∞';
  if (typeof value === 'number') {
    return value.toString().length > 16 ? value.toExponential(10) : value.toString();
  }
  return String(value);
}

function updateDisplay() {
  DOM.expressionDisplay.textContent = state.expression;
  const previewValue = evaluateExpression(state.expression);
  if (previewValue === 'Error') {
    DOM.previewDisplay.textContent = 'Invalid expression';
  } else if (previewValue === '∞') {
    DOM.previewDisplay.textContent = 'Infinity detected';
  } else {
    DOM.previewDisplay.textContent = previewValue === '' ? '' : `Preview: ${formatOutput(previewValue)}`;
  }
  DOM.resultDisplay.textContent = state.result;
  DOM.memoryBadge.textContent = state.memory === 0 ? '' : 'M';
}

function pushUndo() {
  state.undoStack.push(state.expression);
  if (state.undoStack.length > 50) state.undoStack.shift();
}

function undo() {
  if (!state.undoStack.length) return;
  state.redoStack.push(state.expression);
  state.expression = state.undoStack.pop();
  updateDisplay();
}

function redo() {
  if (!state.redoStack.length) return;
  state.undoStack.push(state.expression);
  state.expression = state.redoStack.pop();
  updateDisplay();
}

function appendValue(value) {
  pushUndo();
  if (state.expression === '0' && value !== '.') {
    state.expression = value;
  } else {
    state.expression += value;
  }
  updateDisplay();
}

function deleteLast() {
  if (state.expression.length <= 1) {
    state.expression = '0';
  } else {
    state.expression = state.expression.slice(0, -1);
  }
  updateDisplay();
}

function clearAll() {
  pushUndo();
  state.expression = '0';
  state.result = '0';
  updateDisplay();
}

function toggleSign() {
  pushUndo();
  if (state.expression.startsWith('-')) {
    state.expression = state.expression.slice(1);
  } else {
    state.expression = `-${state.expression}`;
  }
  updateDisplay();
}

function calculateResult() {
  const value = evaluateExpression(state.expression);
  if (value === 'Error' || value === '∞') {
    state.result = value;
    updateDisplay();
    if (value === 'Error') showToast('Please check syntax or parentheses.');
    return;
  }
  state.result = formatOutput(value);
  updateDisplay();
  addHistoryEntry(state.expression, state.result);
  saveState();
  if (state.soundEnabled) playClick();
  if (state.voiceEnabled) speak(`Result ${state.result}`);
}

function addHistoryEntry(expr, result) {
  const entry = { expr, result, time: new Date().toLocaleString() };
  state.history.unshift(entry);
  if (state.history.length > 120) state.history.pop();
  renderHistory();
  saveHistory();
}

function renderHistory(filter = '') {
  const query = filter.trim().toLowerCase();
  DOM.historyList.innerHTML = state.history
    .filter(entry => entry.expr.toLowerCase().includes(query) || entry.result.toLowerCase().includes(query))
    .map(entry => `<button class="history-item" data-expression="${encodeURIComponent(entry.expr)}"><strong>${entry.expr}</strong><span>= ${entry.result}</span><small>${entry.time}</small></button>`)
    .join('') || '<p class="empty-state">No history yet.</p>';
  document.querySelectorAll('.history-item').forEach(btn => {
    btn.addEventListener('click', () => {
      state.expression = decodeURIComponent(btn.dataset.expression);
      updateDisplay();
    });
  });
}

function saveHistory() {
  localStorage.setItem('procalc-history', JSON.stringify(state.history));
}

function loadHistory() {
  const raw = localStorage.getItem('procalc-history');
  if (raw) {
    try {
      state.history = JSON.parse(raw);
    } catch (error) {
      state.history = [];
    }
  }
  renderHistory();
}

function saveState() {
  localStorage.setItem('procalc-expression', state.expression);
  localStorage.setItem('procalc-result', state.result);
  localStorage.setItem('procalc-memory', String(state.memory));
  localStorage.setItem('procalc-memory-history', JSON.stringify(state.memoryHistory));
}

function loadState() {
  const savedExpr = localStorage.getItem('procalc-expression');
  const savedResult = localStorage.getItem('procalc-result');
  const savedMemory = localStorage.getItem('procalc-memory');
  const savedMemoryHistory = localStorage.getItem('procalc-memory-history');
  if (savedExpr) state.expression = savedExpr;
  if (savedResult) state.result = savedResult;
  if (savedMemory) state.memory = Number(savedMemory) || 0;
  if (savedMemoryHistory) {
    try { state.memoryHistory = JSON.parse(savedMemoryHistory); } catch (error) { state.memoryHistory = []; }
  }
}

function updateMemoryDisplay() {
  DOM.memoryList.innerHTML = state.memoryHistory.length
    ? state.memoryHistory.map(item => `<div class="memory-row"><strong>${item.label}</strong><span>${item.value}</span></div>`).join('')
    : '<p class="empty-state">Memory is empty.</p>';
  DOM.memoryBadge.textContent = state.memory !== 0 ? 'M' : '';
}

function handleMemory(action) {
  const currentValue = Number(state.result) || 0;
  if (action === 'MC') {
    state.memory = 0;
    state.memoryHistory = [];
    showToast('Memory cleared');
  }
  if (action === 'MR') {
    state.expression = formatOutput(state.memory);
    showToast('Memory recalled');
  }
  if (action === 'M+') {
    state.memory += currentValue;
    state.memoryHistory.unshift({ label: 'M+', value: formatOutput(currentValue), time: new Date().toLocaleTimeString() });
    showToast('Added to memory');
  }
  if (action === 'M-') {
    state.memory -= currentValue;
    state.memoryHistory.unshift({ label: 'M-', value: formatOutput(currentValue), time: new Date().toLocaleTimeString() });
    showToast('Subtracted from memory');
  }
  saveState();
  updateMemoryDisplay();
  updateDisplay();
}

function populateConverterOptions() {
  const category = DOM.converterCategory.value;
  const units = conversions[category];
  DOM.converterFrom.innerHTML = Object.keys(units).map(name => `<option value="${name}">${name}</option>`).join('');
  DOM.converterTo.innerHTML = Object.keys(units).map(name => `<option value="${name}">${name}</option>`).join('');
  if (category === 'bases') {
    DOM.converterValue.placeholder = 'Enter binary, octal, decimal, or hex';
  } else {
    DOM.converterValue.placeholder = 'Enter value to convert';
  }
}

function convertUnits() {
  const category = DOM.converterCategory.value;
  const from = DOM.converterFrom.value;
  const to = DOM.converterTo.value;
  const raw = DOM.converterValue.value.trim();
  if (!raw) {
    showToast('Enter a value to convert');
    return;
  }
  let output = '';
  if (category === 'temperature') {
    const value = Number(raw);
    if (Number.isNaN(value)) return showToast('Temperature must be a number');
    output = convertTemperature(value, from, to);
  } else if (category === 'bases') {
    output = convertBases(raw, from, to);
  } else {
    const units = conversions[category];
    const fromFactor = units[from];
    const toFactor = units[to];
    const number = Number(raw);
    if (Number.isNaN(number)) return showToast('Value must be numeric');
    output = (number / fromFactor) * toFactor;
  }
  DOM.converterResult.textContent = `Result: ${formatOutput(output)} ${category === 'bases' ? '' : to}`;
}

function convertTemperature(value, from, to) {
  if (from === to) return value;
  let celsius = value;
  if (from === 'Fahrenheit') celsius = (value - 32) * (5 / 9);
  if (from === 'Kelvin') celsius = value - 273.15;
  if (to === 'Fahrenheit') return (celsius * 9 / 5) + 32;
  if (to === 'Kelvin') return celsius + 273.15;
  return celsius;
}

function convertBases(raw, from, to) {
  let decimal;
  try {
    if (from === 'BIN') decimal = parseInt(raw, 2);
    if (from === 'OCT') decimal = parseInt(raw, 8);
    if (from === 'DEC') decimal = parseInt(raw, 10);
    if (from === 'HEX') decimal = parseInt(raw, 16);
  } catch (error) {
    return 'Invalid base input';
  }
  if (Number.isNaN(decimal)) return 'Invalid base input';
  if (to === 'BIN') return decimal.toString(2);
  if (to === 'OCT') return decimal.toString(8);
  if (to === 'DEC') return decimal.toString(10);
  if (to === 'HEX') return decimal.toString(16).toUpperCase();
  return decimal;
}

function renderGraph() {
  const canvas = DOM.graphCanvas;
  const ctx = DOM.graphCtx;
  const width = canvas.width = canvas.clientWidth * window.devicePixelRatio;
  const height = canvas.height = canvas.clientHeight * window.devicePixelRatio;
  ctx.setTransform(window.devicePixelRatio, 0, 0, window.devicePixelRatio, 0, 0);
  ctx.clearRect(0, 0, canvas.clientWidth, canvas.clientHeight);
  ctx.save();
  ctx.translate(canvas.clientWidth / 2 + state.graph.offsetX, canvas.clientHeight / 2 + state.graph.offsetY);
  ctx.strokeStyle = 'rgba(255,255,255,0.22)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(-canvas.clientWidth / 2, 0);
  ctx.lineTo(canvas.clientWidth / 2, 0);
  ctx.moveTo(0, -canvas.clientHeight / 2);
  ctx.lineTo(0, canvas.clientHeight / 2);
  ctx.stroke();
  ctx.fillStyle = 'rgba(255,255,255,0.5)';
  ctx.font = '12px Inter';
  for (let x = -canvas.clientWidth / 2; x <= canvas.clientWidth / 2; x += state.graph.scale) {
    ctx.beginPath();
    ctx.moveTo(x, -4);
    ctx.lineTo(x, 4);
    ctx.stroke();
    const label = Math.round(x / state.graph.scale);
    if (label !== 0) ctx.fillText(label, x + 2, 14);
  }
  for (let y = -canvas.clientHeight / 2; y <= canvas.clientHeight / 2; y += state.graph.scale) {
    ctx.beginPath();
    ctx.moveTo(-4, y);
    ctx.lineTo(4, y);
    ctx.stroke();
    const label = Math.round(-y / state.graph.scale);
    if (label !== 0) ctx.fillText(label, 6, y - 4);
  }

  const expression = state.graph.function === 'custom' ? DOM.graphExpression.value.trim() || 'x^2' : state.graph.function;
  const graphFn = functionFromName(expression);
  ctx.strokeStyle = '#3bb0ff';
  ctx.lineWidth = 2;
  ctx.beginPath();
  let first = true;
  for (let px = -canvas.clientWidth / 2; px <= canvas.clientWidth / 2; px += 1) {
    const x = px / state.graph.scale;
    let y = graphFn(x);
    if (!Number.isFinite(y)) {
      first = true;
      continue;
    }
    const py = -y * state.graph.scale;
    if (first) {
      ctx.moveTo(px, py);
      first = false;
    } else {
      ctx.lineTo(px, py);
    }
  }
  ctx.stroke();
  ctx.restore();
}

function functionFromName(label) {
  const custom = DOM.graphExpression.value.trim();
  if (label === 'custom') {
    return x => evaluateExpression(custom.replace(/x/g, `(${x})`)) || 0;
  }
  if (label === 'x^2') return x => x * x;
  if (label === 'sin(x)') return x => Math.sin(x);
  if (label === 'cos(x)') return x => Math.cos(x);
  if (label === 'tan(x)') return x => Math.tan(x);
  return x => x * x;
}

function handleGraphHover(event) {
  const rect = DOM.graphCanvas.getBoundingClientRect();
  const x = (event.clientX - rect.left - rect.width / 2 - state.graph.offsetX) / state.graph.scale;
  const y = -(event.clientY - rect.top - rect.height / 2 - state.graph.offsetY) / state.graph.scale;
  DOM.graphCoordinates.textContent = `x: ${x.toFixed(2)}, y: ${y.toFixed(2)}`;
}

function zoomGraph(amount) {
  state.graph.scale = clamp(state.graph.scale + amount, 15, 120);
  renderGraph();
}

function resetGraph() {
  state.graph.scale = 40;
  state.graph.offsetX = 0;
  state.graph.offsetY = 0;
  renderGraph();
}

function setTab(tab) {
  DOM.tabButtons.forEach(btn => btn.classList.toggle('active', btn.dataset.tab === tab));
  DOM.tabPanels.forEach(panel => panel.classList.toggle('active', panel.id === `${tab}Panel`));
}

function exportHistoryTxt() {
  if (!state.history.length) return showToast('No history to export.');
  const content = state.history.map(item => `${item.time} | ${item.expr} = ${item.result}`).join('\n');
  const blob = new Blob([content], { type: 'text/plain' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = 'ProCalc-history.txt';
  link.click();
  URL.revokeObjectURL(url);
}

function printHistoryPdf() {
  const printWindow = window.open('', '', 'width=800,height=700');
  if (!printWindow) return showToast('Unable to open print dialog.');
  printWindow.document.write('<html><head><title>History Export</title><style>body{font-family:Inter,sans-serif;background:#111;color:#fff;padding:24px;}h1{margin-bottom:16px;}pre{white-space:pre-wrap;word-break:break-word;}</style></head><body><h1>ProCalc History</h1><pre>' + state.history.map(item => `${item.time} | ${item.expr} = ${item.result}`).join('\n') + '</pre></body></html>');
  printWindow.document.close();
  printWindow.focus();
  printWindow.print();
}

function computeGCD(a, b) {
  a = Math.abs(a); b = Math.abs(b);
  while (b) [a, b] = [b, a % b];
  return a;
}

function computeLCM(a, b) {
  if (!a || !b) return 0;
  return Math.abs((a * b) / computeGCD(a, b));
}

function isPrime(n) {
  if (n <= 1) return false;
  if (n <= 3) return true;
  if (n % 2 === 0 || n % 3 === 0) return false;
  for (let i = 5; i * i <= n; i += 6) if (n % i === 0 || n % (i + 2) === 0) return false;
  return true;
}

function generateFibonacci(n) {
  const result = [];
  let a = 0, b = 1;
  while (result.length < n) {
    result.push(a);
    [a, b] = [b, a + b];
  }
  return result;
}

function nPr(n, r) {
  if (r > n || n < 0 || r < 0) return NaN;
  let result = 1;
  for (let i = 0; i < r; i++) result *= (n - i);
  return result;
}

function nCr(n, r) {
  if (r > n || n < 0 || r < 0) return NaN;
  return nPr(n, r) / mathHelpers.factorial(r);
}

function computeStats(values) {
  const arr = values.filter(n => !Number.isNaN(n));
  if (!arr.length) return {};
  arr.sort((a, b) => a - b);
  const mean = arr.reduce((sum, n) => sum + n, 0) / arr.length;
  const median = arr.length % 2 === 1 ? arr[(arr.length - 1) / 2] : (arr[arr.length / 2 - 1] + arr[arr.length / 2]) / 2;
  const freq = arr.reduce((map, n) => { map[n] = (map[n] || 0) + 1; return map; }, {});
  const mode = Object.keys(freq).sort((a, b) => freq[b] - freq[a])[0];
  const variance = arr.reduce((sum, n) => sum + Math.pow(n - mean, 2), 0) / arr.length;
  const stdDev = Math.sqrt(variance);
  return { mean, median, mode, stdDev };
}

function parseComplex(raw) {
  const cleaned = raw.replace(/\s+/g, '').replace(/−/g, '-');
  const match = cleaned.match(/^([+-]?\d+(?:\.\d+)?)?([+-]?\d*(?:\.\d+)?)i$/i);
  if (!match) return null;
  const real = Number(match[1] || 0);
  const imag = Number(match[2] || (match[1] && cleaned.includes('-') ? -1 : 1));
  return { real, imag };
}

function simplifyFraction(raw) {
  const parts = raw.split('/').map(part => Number(part.trim()));
  if (parts.length !== 2 || parts.some(n => Number.isNaN(n))) return null;
  const [num, den] = parts;
  const gcd = computeGCD(num, den);
  return `${num / gcd}/${den / gcd}`;
}

function solveLinear(m, b, x) {
  return m * x + b;
}

function solveQuadratic(a, b, c) {
  const discriminant = b * b - 4 * a * c;
  if (discriminant < 0) return { steps: 'Complex roots', roots: [(-b / (2*a)).toFixed(4) + ' ± ' + (Math.sqrt(-discriminant) / (2*a)).toFixed(4) + 'i'] };
  const root1 = (-b + Math.sqrt(discriminant)) / (2*a);
  const root2 = (-b - Math.sqrt(discriminant)) / (2*a);
  return { steps: `Δ = ${discriminant}
x = (-b ± √Δ) / 2a`, roots: [root1, root2] };
}

function solvePolynomial(expr, x) {
  const value = evaluateExpression(expr.replace(/x/g, `(${x})`));
  return value;
}

function solveSimultaneous(eq1, eq2) {
  const parse = equation => {
    const [lhs, rhs] = equation.split('=');
    const clean = lhs.replace(/\s+/g, '').replace('-', '+-');
    const parts = clean.split('+').filter(Boolean);
    const result = { x: 0, y: 0, c: Number(rhs) };
    parts.forEach(item => {
      if (item.includes('x')) result.x += Number(item.replace('x', '') || 1);
      else if (item.includes('y')) result.y += Number(item.replace('y', '') || 1);
    });
    return result;
  };
  const a = parse(eq1);
  const b = parse(eq2);
  const det = a.x * b.y - a.y * b.x;
  if (det === 0) return null;
  const x = (a.c * b.y - a.y * b.c) / det;
  const y = (a.x * b.c - a.c * b.x) / det;
  return { x, y };
}

function toggleAngleMode() {
  const order = ['Deg', 'Rad', 'Grad'];
  const next = order[(order.indexOf(state.angleMode) + 1) % order.length];
  state.angleMode = next;
  DOM.angleMode.textContent = next;
  localStorage.setItem('procalc-angle', next);
  showToast(`${next} mode enabled`);
}

function handleVoiceInput() {
  if (!('webkitSpeechRecognition' in window || 'SpeechRecognition' in window)) return showToast('Voice input not supported.');
  const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
  const recognition = new SpeechRecognition();
  recognition.lang = 'en-US';
  recognition.interimResults = false;
  recognition.maxAlternatives = 1;
  recognition.start();
  recognition.onresult = event => {
    const transcript = event.results[0][0].transcript;
    state.expression = transcript.replace(/divide by/gi, '/').replace(/times/gi, '*').replace(/plus/gi, '+').replace(/minus/gi, '-');
    updateDisplay();
    showToast('Voice captured');
  };
  recognition.onerror = () => showToast('Voice recognition error');
}

function speak(text) {
  if (!('speechSynthesis' in window)) return;
  const utterance = new SpeechSynthesisUtterance(text);
  utterance.rate = 1.05;
  window.speechSynthesis.speak(utterance);
}

function playClick() {
  try {
    const context = new (window.AudioContext || window.webkitAudioContext)();
    const oscillator = context.createOscillator();
    const gain = context.createGain();
    oscillator.type = 'sine';
    oscillator.frequency.value = 500;
    gain.gain.value = 0.06;
    oscillator.connect(gain);
    gain.connect(context.destination);
    oscillator.start();
    oscillator.stop(context.currentTime + 0.04);
  } catch (error) {
    // If audio is unavailable, the calculator still works normally.
  }
}

function toggleSidebar() {
  state.sidebarOpen = !state.sidebarOpen;
  DOM.sidebar.style.display = state.sidebarOpen ? 'block' : 'none';
}

function toggleCompact() {
  state.compact = !state.compact;
  document.body.classList.toggle('compact-mode', state.compact);
  DOM.calculatorShell.style.minHeight = state.compact ? 'auto' : '610px';
  showToast(state.compact ? 'Compact mode on' : 'Compact mode off');
}

function toggleFullscreen() {
  if (!document.fullscreenElement) {
    document.documentElement.requestFullscreen().catch(() => showToast('Fullscreen unavailable'));
  } else {
    document.exitFullscreen();
  }
}

function handleKeypress(event) {
  const key = event.key;
  if (key === 'Enter') {
    calculateResult();
    event.preventDefault();
    return;
  }
  if (key === 'Backspace') {
    deleteLast();
    event.preventDefault();
    return;
  }
  if (key === 'Escape') {
    clearAll();
    event.preventDefault();
    return;
  }
  if (event.ctrlKey && key.toLowerCase() === 'z') {
    undo();
    event.preventDefault();
    return;
  }
  if (event.ctrlKey && key.toLowerCase() === 'y') {
    redo();
    event.preventDefault();
    return;
  }
  if (event.ctrlKey && key.toLowerCase() === 'c') {
    navigator.clipboard.writeText(state.result).then(() => showToast('Answer copied'));
  }
  if (event.ctrlKey && key.toLowerCase() === 'v') {
    navigator.clipboard.readText().then(text => { state.expression = text; updateDisplay(); showToast('Pasted expression'); });
  }
  if (event.ctrlKey && key.toLowerCase() === 'f') {
    event.preventDefault();
    const query = prompt('Find function or button:');
    if (!query) return;
    const target = Array.from(document.querySelectorAll('.calc-btn')).find(btn => btn.textContent.toLowerCase().includes(query.toLowerCase()));
    if (target) {
      target.classList.add('highlight');
      setTimeout(() => target.classList.remove('highlight'), 1200);
      showToast(`Found: ${target.textContent}`);
    } else {
      showToast('Function not found');
    }
    return;
  }
  const validChars = '0123456789.+-*/()%^';
  if (validChars.includes(key)) {
    appendValue(key);
    event.preventDefault();
  }
  const functionShortcuts = { 's': 'sin(', 'c': 'cos(', 't': 'tan(', 'l': 'ln(', 'p': 'π' };
  if (functionShortcuts[key.toLowerCase()]) {
    appendValue(functionShortcuts[key.toLowerCase()]);
    event.preventDefault();
  }
}

function initTabs() {
  DOM.tabButtons.forEach(btn => {
    btn.addEventListener('click', () => setTab(btn.dataset.tab));
  });
  setTab('history');
}

function initButtons() {
  DOM.valueButtons.forEach(btn => btn.addEventListener('click', () => appendValue(btn.dataset.value)));
  DOM.actionButtons.forEach(btn => {
    btn.addEventListener('click', () => {
      const action = btn.dataset.action;
      if (action === 'AC') clearAll();
      if (action === 'delete') deleteLast();
      if (action === 'toggle-sign') toggleSign();
      if (action === 'percent') appendValue('%');
      if (action === 'equals') calculateResult();
    });
  });
  DOM.memoryButtons.forEach(btn => btn.addEventListener('click', () => handleMemory(btn.dataset.memory)));
  DOM.advButtons.forEach(btn => {
    btn.addEventListener('click', () => {
      const op = btn.dataset.adv;
      const valueMap = {
        gcd: () => computeGCD(Number(document.getElementById('gcdA').value), Number(document.getElementById('gcdB').value)),
        lcm: () => computeLCM(Number(document.getElementById('lcmA').value), Number(document.getElementById('lcmB').value)),
        prime: () => isPrime(Number(document.getElementById('primeN').value)),
        fib: () => generateFibonacci(Number(document.getElementById('fibN').value)),
        nPr: () => nPr(Number(document.getElementById('permN').value), Number(document.getElementById('permR').value)),
        nCr: () => nCr(Number(document.getElementById('combN').value), Number(document.getElementById('combR').value)),
        stats: () => computeStats(document.getElementById('statsValues').value.split(',').map(v => Number(v.trim()))),
        complex: () => parseComplex(document.getElementById('complexValue').value),
        fraction: () => simplifyFraction(document.getElementById('fractionValue').value),
      };
      const result = valueMap[op]();
      DOM.advancedResult.textContent = typeof result === 'object' ? JSON.stringify(result, null, 2) : String(result);
    });
  });
  DOM.solverButtons.forEach(btn => {
    btn.addEventListener('click', () => {
      const op = btn.dataset.solve;
      const resultMap = {
        linear: () => solveLinear(Number(document.getElementById('linearM').value), Number(document.getElementById('linearB').value), Number(document.getElementById('linearX').value)),
        quadratic: () => solveQuadratic(Number(document.getElementById('quadA').value), Number(document.getElementById('quadB').value), Number(document.getElementById('quadC').value)),
        polynomial: () => solvePolynomial(document.getElementById('polyExpr').value, Number(document.getElementById('polyX').value)),
        simultaneous: () => solveSimultaneous(document.getElementById('simA').value, document.getElementById('simB').value),
      };
      const output = resultMap[op]();
      DOM.solverResult.textContent = typeof output === 'object' ? JSON.stringify(output, null, 2) : String(output);
    });
  });
  DOM.panelButtons.forEach(btn => btn.addEventListener('click', () => setTab(btn.dataset.panel)));
}

function initConverter() {
  DOM.converterCategory.addEventListener('change', populateConverterOptions);
  DOM.convertBtn.addEventListener('click', convertUnits);
  populateConverterOptions();
}

function initGraphControls() {
  DOM.graphFunction.addEventListener('change', () => {
    state.graph.function = DOM.graphFunction.value;
    renderGraph();
  });
  DOM.plotGraph.addEventListener('click', () => {
    state.graph.function = DOM.graphFunction.value;
    renderGraph();
  });
  DOM.zoomIn.addEventListener('click', () => zoomGraph(8));
  DOM.zoomOut.addEventListener('click', () => zoomGraph(-8));
  DOM.resetGraph.addEventListener('click', resetGraph);
  DOM.graphCanvas.addEventListener('mousemove', handleGraphHover);
}

function initThemeMenu() {
  DOM.themePicker.addEventListener('click', () => DOM.themeMenu.classList.toggle('open'));
  DOM.themeOptions.forEach(button => button.addEventListener('click', () => {
    setTheme(button.dataset.theme);
    DOM.themeMenu.classList.remove('open');
  }));
  document.addEventListener('click', event => {
    if (!DOM.themeMenu.contains(event.target) && !DOM.themePicker.contains(event.target)) DOM.themeMenu.classList.remove('open');
  });
}

function initShortcutButtons() {
  DOM.fullscreenBtn.addEventListener('click', toggleFullscreen);
  DOM.compactBtn.addEventListener('click', toggleCompact);
  DOM.sidebarToggle.addEventListener('click', toggleSidebar);
  DOM.closeSidebar.addEventListener('click', toggleSidebar);
  DOM.clearHistory.addEventListener('click', () => {
    state.history = [];
    saveHistory();
    renderHistory();
    showToast('History cleared');
  });
  DOM.exportTxt.addEventListener('click', exportHistoryTxt);
  DOM.exportPdf.addEventListener('click', printHistoryPdf);
  DOM.historySearch.addEventListener('input', e => renderHistory(e.target.value));
  DOM.voiceBtn.addEventListener('click', handleVoiceInput);
  DOM.soundBtn.addEventListener('click', () => {
    state.soundEnabled = !state.soundEnabled;
    DOM.soundBtn.textContent = state.soundEnabled ? '🔊' : '🔇';
    showToast(`Sound ${state.soundEnabled ? 'on' : 'off'}`);
  });
  DOM.angleMode.addEventListener('click', toggleAngleMode);
}

function initDrag() {
  let dragging = false;
  let startX = 0;
  let startY = 0;
  let initialLeft = 0;
  let initialTop = 0;
  DOM.dragHandle.addEventListener('pointerdown', event => {
    dragging = true;
    startX = event.clientX;
    startY = event.clientY;
    const rect = DOM.calculatorShell.getBoundingClientRect();
    initialLeft = rect.left;
    initialTop = rect.top;
    DOM.dragHandle.setPointerCapture(event.pointerId);
  });
  window.addEventListener('pointermove', event => {
    if (!dragging) return;
    const dx = event.clientX - startX;
    const dy = event.clientY - startY;
    DOM.calculatorShell.style.position = 'relative';
    DOM.calculatorShell.style.left = `${dx}px`;
    DOM.calculatorShell.style.top = `${dy}px`;
  });
  window.addEventListener('pointerup', () => {
    dragging = false;
  });
}

function initApp() {
  applyStoredSettings();
  loadState();
  loadHistory();
  updateMemoryDisplay();
  updateDisplay();
  initTabs();
  initButtons();
  initConverter();
  initGraphControls();
  initThemeMenu();
  initShortcutButtons();
  initDrag();
  window.addEventListener('keydown', handleKeypress);
  if (state.history.length === 0) addHistoryEntry('0', '0');
  renderGraph();
}

initApp();
