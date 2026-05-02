/* ═══════════════════════════════════════════════════════════════════
   solver.js  —  Derivación completa "como el profesor en el tablero"

   Muestra TODAS las operaciones intermedias:
     1. Estado actual S(t), I(t), R(t)
     2. Sustitución en las EDOs
     3. Cálculo de k1, k2, k3, k4 con valores numéricos explícitos
     4. Combinación ponderada → ΔS, ΔI, ΔR
     5. Nuevo estado Sₙ₊₁, Iₙ₊₁, Rₙ₊₁

   Todo se "escribe" con un efecto typewriter animado, línea por línea.
   ═══════════════════════════════════════════════════════════════════ */

'use strict';

/* ── Estado del solver ──────────────────────────────────────────── */
let solverCanvas  = null;
let solverCtx     = null;
let solverVisible = false;
let solverRAF     = null;
let solverFrame   = 0;

// Pasos RK4 acumulados para mini-gráfica de derivadas al lado
let solverHistory = [];   // { t, S, I, R, dI }

// Bloque de "escritura" actual — lo que se anima
let blocks        = [];   // array de líneas a renderizar
let typePos       = 0;    // carácter visible hasta ahora (typewriter)
let typeTarget    = 0;    // total de caracteres del bloque actual
let typeSpeed     = 3;    // chars por frame

// Solver RK4 propio (independiente de la simulación de nodos)
let rk_S=0, rk_I=0, rk_R=0, rk_t=0, rk_N=50;
let rk_beta=0.3, rk_gamma=0.1;
let rk_running=false;
let rk_stepEvery=28; // frames entre cada paso (≈1 seg a 30fps)

/* ── Fuente y métricas ──────────────────────────────────────────── */
const MONO = 'JetBrains Mono, monospace';
const LINE_H = 22;

/* ── Paleta ─────────────────────────────────────────────────────── */
const C = {
  bg:      '#060e1c',
  grid:    'rgba(34,211,238,.04)',
  comment: '#3d5a7a',
  step:    '#94a3b8',     // texto neutro
  eq:      '#e2e8f0',     // ecuaciones principales
  sub:     '#fbbf24',     // sustitución (amarillo)
  k1:      '#22d3ee',     // k1 cyan
  k2:      '#60a5fa',     // k2 azul
  k3:      '#a78bfa',     // k3 purple
  k4:      '#f472b6',     // k4 rosa
  result:  '#4ade80',     // resultado final verde
  deltaS:  '#93c5fd',
  deltaI:  '#f87171',
  deltaR:  '#86efac',
  next:    '#4ade80',
  dim:     'rgba(148,163,184,.35)',
  border:  'rgba(34,211,238,.18)',
  rowHL:   'rgba(34,211,238,.07)',
  cursor:  '#22d3ee',
};

/* ══════════════════════════════════════════════════════════════════
   INIT
   ══════════════════════════════════════════════════════════════════ */
function initSolver() {
  solverCanvas = document.getElementById('solver-canvas');
  if (!solverCanvas) return;
  solverCtx = solverCanvas.getContext('2d', { alpha: false });
  resizeSolver();
  window.addEventListener('resize', throttle(resizeSolver, 200));

  const panel = document.getElementById('solver-panel');
  if (panel) {
    const io = new IntersectionObserver(entries => {
      solverVisible = entries[0].isIntersecting;
      if (solverVisible && !solverRAF) solverLoop();
    }, { threshold: 0.02 });
    io.observe(panel);
  }

  // Arrancar el loop siempre (el panel se oculta por CSS)
  solverLoop();
}

function resizeSolver() {
  if (!solverCanvas) return;
  solverCanvas.width  = solverCanvas.offsetWidth  || 900;
  solverCanvas.height = solverCanvas.offsetHeight || 400;
}

/* ══════════════════════════════════════════════════════════════════
   HOOKS LLAMADOS DESDE simulation.js
   ══════════════════════════════════════════════════════════════════ */
function onSimStart() {
  // Leer parámetros actuales
  rk_beta  = parseFloat(document.getElementById('sl-beta').value);
  rk_gamma = parseFloat(document.getElementById('sl-gamma').value);
  rk_N     = parseInt(document.getElementById('sl-n').value);
  rk_S     = rk_N - 1;
  rk_I     = 1;
  rk_R     = 0;
  rk_t     = 0;
  rk_running = true;
  solverHistory = [];
  blocks = [];
  typePos = 0; typeTarget = 0;

  // Mostrar panel
  const panel = document.getElementById('solver-panel');
  if (panel) { panel.style.display = 'block'; requestAnimationFrame(()=>panel.classList.add('solver-show')); }
}

function onSimReset() {
  rk_running = false;
  solverHistory = [];
  blocks = [];
  typePos = 0; typeTarget = 0;
  const panel = document.getElementById('solver-panel');
  if (panel) { panel.classList.remove('solver-show'); setTimeout(()=>panel.style.display='none', 600); }
}

/* ══════════════════════════════════════════════════════════════════
   GENERADOR DE BLOQUES  —  "lo que el profesor escribe"
   Cada bloque es un array de líneas { text, color, indent, size }
   ══════════════════════════════════════════════════════════════════ */
function fmt(n, decimals=4) {
  if (Math.abs(n) < 0.00005) return '0.0000';
  return (n >= 0 ? ' ' : '') + n.toFixed(decimals);
}
function fmtS(n, dec=2) { return n.toFixed(dec); }

function generateBlock(S, I, R, t, beta, gamma, N, h) {
  const SN   = S * I / N;
  const dS_f = -beta * SN;
  const dI_f =  beta * SN - gamma * I;
  const dR_f =  gamma * I;

  // k1
  const k1S = dS_f, k1I = dI_f, k1R = dR_f;

  // k2
  const S2 = S + h/2*k1S, I2 = I + h/2*k1I;
  const SN2 = S2*I2/N;
  const k2S = -beta*SN2;
  const k2I =  beta*SN2 - gamma*I2;
  const k2R =  gamma*I2;

  // k3
  const S3 = S + h/2*k2S, I3 = I + h/2*k2I;
  const SN3 = S3*I3/N;
  const k3S = -beta*SN3;
  const k3I =  beta*SN3 - gamma*I3;
  const k3R =  gamma*I3;

  // k4
  const S4 = S + h*k3S, I4 = I + h*k3I;
  const SN4 = S4*I4/N;
  const k4S = -beta*SN4;
  const k4I =  beta*SN4 - gamma*I4;
  const k4R =  gamma*I4;

  // Combinación
  const dS = h/6*(k1S + 2*k2S + 2*k3S + k4S);
  const dI = h/6*(k1I + 2*k2I + 2*k3I + k4I);
  const dR = h/6*(k1R + 2*k2R + 2*k3R + k4R);

  const nS = Math.max(0, S + dS);
  const nI = Math.max(0, I + dI);
  const nR = Math.max(0, R + dR);
  const r0 = (beta/gamma).toFixed(2);

  const lines = [
    // ── Encabezado del paso ────────────────────────────────────────
    { text: `╔══ PASO  t = ${fmtS(t,1)}  ─────────────────────────────────────────`, color: C.border,  indent:0, size:11 },
    { text: `║  β = ${beta.toFixed(3)}   γ = ${gamma.toFixed(3)}   N = ${N}   h = ${h}   R₀ = ${r0}`, color: C.comment, indent:0, size:10 },
    { text: `║`, color: C.border, indent:0, size:11 },

    // ── Estado actual ──────────────────────────────────────────────
    { text: `║  Estado actual:`, color: C.step, indent:0, size:11 },
    { text: `║    S(${fmtS(t,1)}) = ${fmtS(S,3)}    I(${fmtS(t,1)}) = ${fmtS(I,3)}    R(${fmtS(t,1)}) = ${fmtS(R,3)}`, color: C.eq, indent:0, size:12 },
    { text: `║`, color: C.border, indent:0, size:11 },

    // ── Las tres EDOs con valores sustituidos ──────────────────────
    { text: `║  Ecuaciones diferenciales  ←  sustitución de valores:`, color: C.step, indent:0, size:11 },
    { text: `║    dS/dt = −β · S · I / N`, color: C.dim,  indent:0, size:11 },
    { text: `║          = −${beta.toFixed(3)} × ${fmtS(S,2)} × ${fmtS(I,2)} / ${N}`, color: C.sub,  indent:0, size:11 },
    { text: `║          = ${fmt(dS_f)}`, color: C.deltaS, indent:0, size:12 },
    { text: `║`, color: C.border, indent:0, size:11 },
    { text: `║    dI/dt = β · S · I / N  −  γ · I`, color: C.dim, indent:0, size:11 },
    { text: `║          = ${beta.toFixed(3)} × ${fmtS(S,2)} × ${fmtS(I,2)} / ${N}  −  ${gamma.toFixed(3)} × ${fmtS(I,2)}`, color: C.sub, indent:0, size:11 },
    { text: `║          = ${fmt(beta*SN)} − ${fmt(gamma*I)}`, color: C.sub, indent:0, size:11 },
    { text: `║          = ${fmt(dI_f)}`, color: C.deltaI, indent:0, size:12 },
    { text: `║`, color: C.border, indent:0, size:11 },
    { text: `║    dR/dt = γ · I`, color: C.dim, indent:0, size:11 },
    { text: `║          = ${gamma.toFixed(3)} × ${fmtS(I,2)}`, color: C.sub, indent:0, size:11 },
    { text: `║          = ${fmt(dR_f)}`, color: C.deltaR, indent:0, size:12 },
    { text: `║`, color: C.border, indent:0, size:11 },

    // ── k1 ──────────────────────────────────────────────────────────
    { text: `║  ─── k₁  (pendiente en tₙ) ──────────────────────────────`, color: C.comment, indent:0, size:10 },
    { text: `║    k₁S = ${fmt(k1S)}`, color: C.k1, indent:0, size:11 },
    { text: `║    k₁I = ${fmt(k1I)}`, color: C.k1, indent:0, size:11 },
    { text: `║    k₁R = ${fmt(k1R)}`, color: C.k1, indent:0, size:11 },
    { text: `║`, color: C.border, indent:0, size:11 },

    // ── k2 ──────────────────────────────────────────────────────────
    { text: `║  ─── k₂  (pendiente a tₙ + h/2, usando k₁) ─────────────`, color: C.comment, indent:0, size:10 },
    { text: `║    S₂ = ${fmtS(S,3)} + ${h/2}×(${fmt(k1S,3)}) = ${fmtS(S2,3)}`, color: C.dim, indent:0, size:10 },
    { text: `║    I₂ = ${fmtS(I,3)} + ${h/2}×(${fmt(k1I,3)}) = ${fmtS(I2,3)}`, color: C.dim, indent:0, size:10 },
    { text: `║    k₂S = ${fmt(k2S)}`, color: C.k2, indent:0, size:11 },
    { text: `║    k₂I = ${fmt(k2I)}`, color: C.k2, indent:0, size:11 },
    { text: `║    k₂R = ${fmt(k2R)}`, color: C.k2, indent:0, size:11 },
    { text: `║`, color: C.border, indent:0, size:11 },

    // ── k3 ──────────────────────────────────────────────────────────
    { text: `║  ─── k₃  (pendiente a tₙ + h/2, usando k₂) ─────────────`, color: C.comment, indent:0, size:10 },
    { text: `║    S₃ = ${fmtS(S,3)} + ${h/2}×(${fmt(k2S,3)}) = ${fmtS(S3,3)}`, color: C.dim, indent:0, size:10 },
    { text: `║    I₃ = ${fmtS(I,3)} + ${h/2}×(${fmt(k2I,3)}) = ${fmtS(I3,3)}`, color: C.dim, indent:0, size:10 },
    { text: `║    k₃S = ${fmt(k3S)}`, color: C.k3, indent:0, size:11 },
    { text: `║    k₃I = ${fmt(k3I)}`, color: C.k3, indent:0, size:11 },
    { text: `║    k₃R = ${fmt(k3R)}`, color: C.k3, indent:0, size:11 },
    { text: `║`, color: C.border, indent:0, size:11 },

    // ── k4 ──────────────────────────────────────────────────────────
    { text: `║  ─── k₄  (pendiente en tₙ + h, usando k₃) ──────────────`, color: C.comment, indent:0, size:10 },
    { text: `║    S₄ = ${fmtS(S,3)} + ${h}×(${fmt(k3S,3)}) = ${fmtS(S4,3)}`, color: C.dim, indent:0, size:10 },
    { text: `║    I₄ = ${fmtS(I,3)} + ${h}×(${fmt(k3I,3)}) = ${fmtS(I4,3)}`, color: C.dim, indent:0, size:10 },
    { text: `║    k₄S = ${fmt(k4S)}`, color: C.k4, indent:0, size:11 },
    { text: `║    k₄I = ${fmt(k4I)}`, color: C.k4, indent:0, size:11 },
    { text: `║    k₄R = ${fmt(k4R)}`, color: C.k4, indent:0, size:11 },
    { text: `║`, color: C.border, indent:0, size:11 },

    // ── Combinación ponderada ────────────────────────────────────────
    { text: `║  ─── Combinación  h/6 · (k₁ + 2k₂ + 2k₃ + k₄) ─────────`, color: C.comment, indent:0, size:10 },
    { text: `║    ΔS = ${h}/6 × (${fmt(k1S,3)} + 2×${fmt(k2S,3)} + 2×${fmt(k3S,3)} + ${fmt(k4S,3)})`, color: C.dim, indent:0, size:10 },
    { text: `║       = ${fmt(dS)}`, color: C.deltaS, indent:0, size:12 },
    { text: `║    ΔI = ${h}/6 × (${fmt(k1I,3)} + 2×${fmt(k2I,3)} + 2×${fmt(k3I,3)} + ${fmt(k4I,3)})`, color: C.dim, indent:0, size:10 },
    { text: `║       = ${fmt(dI)}`, color: C.deltaI, indent:0, size:12 },
    { text: `║    ΔR = ${h}/6 × (${fmt(k1R,3)} + 2×${fmt(k2R,3)} + 2×${fmt(k3R,3)} + ${fmt(k4R,3)})`, color: C.dim, indent:0, size:10 },
    { text: `║       = ${fmt(dR)}`, color: C.deltaR, indent:0, size:12 },
    { text: `║`, color: C.border, indent:0, size:11 },

    // ── Nuevo estado ─────────────────────────────────────────────────
    { text: `║  ─── Nuevo estado  t = ${fmtS(t+h,1)} ────────────────────────────`, color: C.comment, indent:0, size:10 },
    { text: `║    S(${fmtS(t+h,1)}) = ${fmtS(S,3)} + (${fmt(dS,4)}) = ${fmtS(nS,4)}`, color: C.result, indent:0, size:12 },
    { text: `║    I(${fmtS(t+h,1)}) = ${fmtS(I,3)} + (${fmt(dI,4)}) = ${fmtS(nI,4)}`, color: C.result, indent:0, size:12 },
    { text: `║    R(${fmtS(t+h,1)}) = ${fmtS(R,3)} + (${fmt(dR,4)}) = ${fmtS(nR,4)}`, color: C.result, indent:0, size:12 },
    { text: `╚${'═'.repeat(60)}`, color: C.border, indent:0, size:11 },
  ];

  return { lines, nS, nI, nR, dI };
}

/* ══════════════════════════════════════════════════════════════════
   RENDER LOOP
   ══════════════════════════════════════════════════════════════════ */
function solverLoop() {
  if (!solverCtx) return;
  solverFrame++;

  // Avanzar un paso RK4 cada N frames
  if (rk_running && simRunning && solverFrame % rk_stepEvery === 0) {
    rk_beta  = parseFloat(document.getElementById('sl-beta').value);
    rk_gamma = parseFloat(document.getElementById('sl-gamma').value);
    const h = 0.5;
    const res = generateBlock(rk_S, rk_I, rk_R, rk_t, rk_beta, rk_gamma, rk_N, h);
    blocks = res.lines;
    typePos = 0;
    typeTarget = blocks.reduce((acc, l) => acc + l.text.length, 0);
    rk_S = res.nS; rk_I = res.nI; rk_R = res.nR; rk_t += h;
    solverHistory.push({ t: rk_t, S: rk_S, I: rk_I, R: rk_R, dI: res.dI });
    if (solverHistory.length > 100) solverHistory.shift();
  }

  // Avanzar typewriter
  if (typePos < typeTarget) typePos = Math.min(typePos + typeSpeed, typeTarget);

  // Dibujar
  drawSolverFrame();

  solverRAF = requestAnimationFrame(solverLoop);
}

/* ══════════════════════════════════════════════════════════════════
   DIBUJAR FRAME
   ══════════════════════════════════════════════════════════════════ */
function drawSolverFrame() {
  const W = solverCanvas.width;
  const H = solverCanvas.height;

  // Fondo
  solverCtx.fillStyle = C.bg;
  solverCtx.fillRect(0, 0, W, H);

  // Grid sutil
  solverCtx.strokeStyle = C.grid;
  solverCtx.lineWidth = 0.5;
  for (let x = 0; x < W; x += 36) { solverCtx.beginPath(); solverCtx.moveTo(x,0); solverCtx.lineTo(x,H); solverCtx.stroke(); }
  for (let y = 0; y < H; y += 28) { solverCtx.beginPath(); solverCtx.moveTo(0,y); solverCtx.lineTo(W,y); solverCtx.stroke(); }

  if (!rk_running || blocks.length === 0) {
    drawIdleScreen(W, H);
    return;
  }

  // Dividir canvas: izquierda = derivación, derecha = mini gráfica
  const splitX = Math.min(W * 0.68, 660);
  drawDerivation(0, 0, splitX, H);
  drawMiniGraph(splitX + 10, 0, W - splitX - 10, H);
}

/* ── Pantalla de espera ────────────────────────────────────────── */
function drawIdleScreen(W, H) {
  const cx = W/2, cy = H/2;
  solverCtx.textAlign = 'center';

  solverCtx.font = `bold 12px ${MONO}`;
  solverCtx.fillStyle = 'rgba(34,211,238,.3)';
  solverCtx.fillText('// Resolución numérica · Runge-Kutta orden 4', cx, cy - 88);

  const eqs = [
    { t:'dS/dt  =  −β · S(t) · I(t) / N', c:'#60a5fa', y:cy-44 },
    { t:'dI/dt  =  β · S(t) · I(t) / N  −  γ · I(t)', c:'#f87171', y:cy+0  },
    { t:'dR/dt  =  γ · I(t)',               c:'#4ade80', y:cy+44 },
  ];
  eqs.forEach(e => {
    solverCtx.font = `bold 16px ${MONO}`;
    solverCtx.fillStyle = e.c;
    solverCtx.fillText(e.t, cx, e.y);
  });

  const b = parseFloat(document.getElementById('sl-beta').value);
  const g = parseFloat(document.getElementById('sl-gamma').value);
  solverCtx.font = `11px ${MONO}`;
  solverCtx.fillStyle = 'rgba(148,163,184,.45)';
  solverCtx.fillText(`β = ${b.toFixed(3)}   γ = ${g.toFixed(3)}   R₀ = ${(b/g).toFixed(3)}`, cx, cy + 88);
  solverCtx.font = `10px ${MONO}`;
  solverCtx.fillStyle = 'rgba(34,211,238,.2)';
  solverCtx.fillText('▶  Pulsa Iniciar para ver la derivación completa en tiempo real', cx, cy + 112);
  solverCtx.textAlign = 'left';
}

/* ── Columna izquierda: derivación paso a paso ─────────────────── */
function drawDerivation(x0, y0, w, h) {
  const PAD_X = 14;
  const PAD_Y = 12;
  const MAX_LINES = Math.floor((h - PAD_Y*2) / LINE_H);

  // Calcular qué líneas están "escritas" ya (typewriter)
  let charsLeft = typePos;
  const visibleLines = [];
  for (const line of blocks) {
    if (charsLeft <= 0) break;
    const visible = line.text.slice(0, charsLeft);
    visibleLines.push({ ...line, visible });
    charsLeft -= line.text.length;
  }

  // Scroll: mostrar siempre las últimas MAX_LINES
  const displayLines = visibleLines.slice(
    Math.max(0, visibleLines.length - MAX_LINES), visibleLines.length
  );

  // Fondo de la columna
  solverCtx.fillStyle = 'rgba(4,10,20,.6)';
  solverCtx.fillRect(x0, y0, w, h);

  // Borde derecho
  solverCtx.strokeStyle = 'rgba(34,211,238,.12)';
  solverCtx.lineWidth = 1;
  solverCtx.beginPath(); solverCtx.moveTo(x0+w, y0); solverCtx.lineTo(x0+w, y0+h); solverCtx.stroke();

  displayLines.forEach((line, idx) => {
    const ly = y0 + PAD_Y + idx * LINE_H;

    // Resaltar ciertas líneas con fondo
    const isResult = line.color === C.result || line.color === C.deltaS || line.color === C.deltaI || line.color === C.deltaR;
    if (isResult) {
      solverCtx.fillStyle = 'rgba(34,211,238,.04)';
      solverCtx.fillRect(x0, ly - 14, w, LINE_H);
    }

    // Texto
    const sz = line.size || 11;
    solverCtx.font = `${isResult ? 'bold ' : ''}${sz}px ${MONO}`;
    solverCtx.fillStyle = line.color || C.eq;
    solverCtx.fillText(line.visible, x0 + PAD_X, ly);
  });

  // Cursor parpadeante al final de la última línea visible
  if (visibleLines.length > 0 && typePos < typeTarget) {
    const lastIdx = Math.min(visibleLines.length - 1, MAX_LINES - 1);
    const lastLine = visibleLines[visibleLines.length - 1];
    const ly = y0 + PAD_Y + lastIdx * LINE_H;
    const sz = lastLine.size || 11;
    solverCtx.font = `${sz}px ${MONO}`;
    const textW = solverCtx.measureText(lastLine.visible).width;
    if (Math.floor(Date.now() / 400) % 2 === 0) {
      solverCtx.fillStyle = C.cursor;
      solverCtx.fillRect(x0 + PAD_X + textW + 2, ly - 12, 2, 14);
    }
  }
}

/* ── Columna derecha: mini gráfica I(t) + derivadas ────────────── */
function drawMiniGraph(x0, y0, w, h) {
  if (w < 80 || solverHistory.length < 2) return;

  const PAD = { top:28, right:8, bottom:36, left:38 };
  const gW = w - PAD.left - PAD.right;
  const gH = (h - PAD.top - PAD.bottom) / 2 - 8;
  const gX = x0 + PAD.left;

  /* ── Gráfica superior: S, I, R ───────────────────────────────── */
  const gY1 = y0 + PAD.top;
  drawMiniTitle(gX, gY1 - 8, '// S(t)  I(t)  R(t)  — solución RK4');

  const maxN = solverHistory[0].S + solverHistory[0].I + solverHistory[0].R || rk_N;
  drawMiniAxes(gX, gY1, gW, gH, 0, maxN);

  [
    { key: 'S', color: '#60a5fa' },
    { key: 'I', color: '#f87171' },
    { key: 'R', color: '#4ade80' },
  ].forEach(({ key, color }) => {
    const pts = solverHistory.map((s, i) => ({ x: gX + (i/(solverHistory.length-1))*gW, y: gY1 + gH - (s[key]/maxN)*gH }));
    drawMiniLine(pts, color, 1.8);
    // Valor actual
    const last = solverHistory[solverHistory.length-1];
    const lx = gX + gW + 4;
    const ly = gY1 + gH - (last[key]/maxN)*gH;
    solverCtx.font = `bold 9px ${MONO}`; solverCtx.fillStyle = color;
    solverCtx.fillText(`${key}=${last[key].toFixed(0)}`, lx, ly+3);
  });

  /* ── Gráfica inferior: dI/dt ─────────────────────────────────── */
  const gY2 = gY1 + gH + 20;
  drawMiniTitle(gX, gY2 - 8, '// ΔI por paso  (Runge-Kutta)');

  const dIArr   = solverHistory.map(s => s.dI);
  const dIMin   = Math.min(...dIArr) * 1.15;
  const dIMax   = Math.max(0.001, Math.max(...dIArr) * 1.15);
  drawMiniAxes(gX, gY2, gW, gH, dIMin, dIMax);

  const dIPts = dIArr.map((v, i) => ({
    x: gX + (i/(dIArr.length-1||1))*gW,
    y: gY2 + gH - ((v - dIMin)/(dIMax - dIMin))*gH,
  }));

  // Área bajo la curva
  if (dIPts.length > 1) {
    solverCtx.beginPath();
    dIPts.forEach((p,i) => i===0 ? solverCtx.moveTo(p.x,p.y) : solverCtx.lineTo(p.x,p.y));
    const zeroY2 = gY2 + gH - ((0 - dIMin)/(dIMax - dIMin))*gH;
    solverCtx.lineTo(dIPts[dIPts.length-1].x, zeroY2);
    solverCtx.lineTo(dIPts[0].x, zeroY2);
    solverCtx.closePath();
    solverCtx.fillStyle = 'rgba(248,113,113,.07)';
    solverCtx.fill();
  }
  drawMiniLine(dIPts, '#f87171', 1.8);

  // Cero punteado
  const zeroY2 = gY2 + gH - ((0 - dIMin)/(dIMax - dIMin))*gH;
  if (zeroY2 > gY2 && zeroY2 < gY2 + gH) {
    solverCtx.setLineDash([3,3]);
    solverCtx.strokeStyle = 'rgba(255,255,255,.1)'; solverCtx.lineWidth = 0.7;
    solverCtx.beginPath(); solverCtx.moveTo(gX, zeroY2); solverCtx.lineTo(gX+gW, zeroY2); solverCtx.stroke();
    solverCtx.setLineDash([]);
  }

  // t actual
  const tLabel = solverHistory[solverHistory.length-1].t.toFixed(1);
  solverCtx.font = `9px ${MONO}`; solverCtx.fillStyle = 'rgba(148,163,184,.4)';
  solverCtx.textAlign = 'center';
  solverCtx.fillText(`t = ${tLabel}`, gX + gW/2, y0 + h - 8);
  solverCtx.textAlign = 'left';
}

function drawMiniTitle(x, y, text) {
  solverCtx.font = `bold 10px ${MONO}`;
  solverCtx.fillStyle = 'rgba(34,211,238,.5)';
  solverCtx.fillText(text, x, y);
}

function drawMiniAxes(gX, gY, gW, gH, minV, maxV) {
  solverCtx.strokeStyle = 'rgba(34,211,238,.12)';
  solverCtx.lineWidth = 0.8;
  solverCtx.strokeRect(gX, gY, gW, gH);
  // Ticks Y
  [0.25, 0.5, 0.75].forEach(f => {
    const ly = gY + f * gH;
    solverCtx.strokeStyle = 'rgba(255,255,255,.04)'; solverCtx.lineWidth = 0.5;
    solverCtx.beginPath(); solverCtx.moveTo(gX, ly); solverCtx.lineTo(gX+gW, ly); solverCtx.stroke();
    const v = maxV - f * (maxV - minV);
    solverCtx.font = `8px ${MONO}`; solverCtx.fillStyle = 'rgba(148,163,184,.4)';
    solverCtx.fillText(v.toFixed(0), gX - 28, ly + 3);
  });
}

function drawMiniLine(pts, color, width) {
  if (pts.length < 2) return;
  solverCtx.beginPath();
  pts.forEach((p, i) => i===0 ? solverCtx.moveTo(p.x,p.y) : solverCtx.lineTo(p.x,p.y));
  solverCtx.strokeStyle = color; solverCtx.lineWidth = width; solverCtx.stroke();
  // Punto final
  const last = pts[pts.length-1];
  solverCtx.beginPath(); solverCtx.arc(last.x, last.y, 3, 0, 6.2832);
  solverCtx.fillStyle = color; solverCtx.fill();
}
