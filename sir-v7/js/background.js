/* ═══════════════════════════════════════════════════════════
   background.js
   Fondo animado épico: capas de símbolos matemáticos,
   ecuaciones diferenciales, binario y red de nodos que
   se infectan. Diseñado para MacBook M1 — eficiente.
   ═══════════════════════════════════════════════════════════ */

(function initBackground() {
  const canvas = document.getElementById('bg-canvas');
  const ctx    = canvas.getContext('2d', { alpha: true });
  let W, H;

  function resize() {
    W = canvas.width  = canvas.offsetWidth;
    H = canvas.height = canvas.offsetHeight;
    initLayers();
  }

  /* ── Símbolos matemáticos y de ciberseguridad ─────────────── */
  const MATH_SYMBOLS = [
    // EDOs del SIR
    'dS/dt', 'dI/dt', 'dR/dt',
    'β·S·I/N', 'γ·I', 'R₀=β/γ',
    // Integrales y cálculo
    '∫I(t)dt', '∫₀^∞', '∂f/∂t',
    '∇·F=0', 'Σᵢ=1ⁿ', 'lim{t→∞}',
    // RK4
    'k₁=f(tₙ,yₙ)', 'yₙ₊₁=yₙ+h/6', 'O(h⁵)',
    // Álgebra / estabilidad
    'det(J)', 'λ∈ℝ', 'eᴬᵗ', 'tr(A)',
    // Binario / Hex
    '01010111', '11001010', '0xDEAD', '0x1337',
    // Ciberseguridad
    'XOR', 'AES-256', 'SHA-512',
    '{encrypt}', '/exploit', '>>shell',
    'FIREWALL', 'PATCH', 'CVE-2017',
    'MALWARE', 'BOTNET', 'PAYLOAD',
    // Umbrales SIR
    'R₀>1', 'S∞<N', 'N·γ/β', 'herd_imm',
  ];

  /* ── Partículas de texto flotante ─────────────────────────── */
  let textParticles = [];
  function initTextParticles() {
    textParticles = [];
    const count = Math.floor(W / 60);
    for (let i = 0; i < count; i++) {
      spawnTextParticle(true);
    }
  }

  function spawnTextParticle(random = false) {
    const sym = MATH_SYMBOLS[Math.floor(Math.random() * MATH_SYMBOLS.length)];
    const isMath  = sym.includes('/') || sym.includes('·') || sym.includes('∫') || sym.includes('=') || sym.includes('∂') || sym.includes('∇') || sym.includes('Σ') || sym.includes('λ') || sym.includes('e^') || sym.includes('N=');
    const isBinary = sym.match(/^[01]+$/) || sym.startsWith('0x');
    const isCyber  = !isMath && !isBinary;

    let color;
    if (isMath)   color = `rgba(${34+Math.random()*20|0},${180+Math.random()*31|0},${220+Math.random()*35|0},`;
    else if (isBinary) color = `rgba(74,${180+Math.random()*45|0},${100+Math.random()*80|0},`;
    else           color = `rgba(${150+Math.random()*50|0},${100+Math.random()*60|0},${240+Math.random()*15|0},`;

    const p = {
      sym,
      x: random ? Math.random() * W : Math.random() * W,
      y: random ? Math.random() * H : H + 20,
      vy: -(0.12 + Math.random() * 0.25),
      vx: (Math.random() - 0.5) * 0.15,
      size: 10 + Math.random() * 7,
      alpha: 0,
      maxAlpha: 0.08 + Math.random() * 0.14,
      fadeIn: true,
      color,
      rotation: (Math.random() - 0.5) * 0.3,
      rotSpeed: (Math.random() - 0.5) * 0.002,
      life: 0,
      maxLife: 300 + Math.random() * 400,
    };
    textParticles.push(p);
    return p;
  }

  /* ── Red de nodos con infección ───────────────────────────── */
  let netNodes = [];
  function initNetNodes() {
    netNodes = [];
    const count = Math.min(35, Math.floor(W / 38));
    for (let i = 0; i < count; i++) {
      netNodes.push({
        x:  Math.random() * W,
        y:  Math.random() * H,
        vx: (Math.random() - 0.5) * 0.3,
        vy: (Math.random() - 0.5) * 0.3,
        r:  1.2 + Math.random() * 1.8,
        state: i < 2 ? 'I' : 'S',
        rec: 0,
        pulse: Math.random() * Math.PI * 2,
      });
    }
  }

  /* ── Líneas de ecuaciones diferenciales animadas ──────────── */
  const EQ_LINES = [
    { text: 'dS/dt = -β·S·I/N',               x: .06, y: .10, angle: -0.04, size: 13 },
    { text: 'dI/dt = β·S·I/N - γ·I',          x: .52, y: .20, angle:  0.03, size: 13 },
    { text: 'dR/dt = γ·I',                    x: .74, y: .66, angle: -0.03, size: 13 },
    { text: 'R₀ = β / γ',                     x: .16, y: .76, angle:  0.05, size: 14 },
    { text: 'N = S(t) + I(t) + R(t)',         x: .38, y: .87, angle: -0.03, size: 12 },
    { text: '∫₀^∞ I(t) dt < ∞',              x: .80, y: .40, angle:  0.05, size: 13 },
    { text: 'λ = β·S₀/N - γ',                x: .28, y: .44, angle: -0.05, size: 12 },
    { text: 'k₁ = f(tₙ, Iₙ)',                x: .62, y: .82, angle:  0.04, size: 11 },
    { text: 'Iₙ₊₁ = Iₙ + h/6(k₁+2k₂+2k₃+k₄)', x: .03, y: .55, angle: -0.03, size: 10 },
    { text: 'I(t*) = N·γ/β = N/R₀',          x: .44, y: .32, angle:  0.04, size: 11 },
    { text: 'S(∞) + R(∞) = N',               x: .85, y: .15, angle: -0.04, size: 11 },
    { text: 'det(J) = -γ(β·S/N - γ)',        x: .22, y: .18, angle:  0.03, size: 10 },
  ];
  let eqLines = EQ_LINES.map(e => ({ ...e, alpha: 0, dir: 1, t: Math.random() * 200 }));

  /* ── Streams de código binario vertical ───────────────────── */
  let streams = [];
  function initStreams() {
    streams = [];
    const cols = Math.floor(W / 22);
    for (let i = 0; i < cols; i++) {
      if (Math.random() > 0.55) continue;
      streams.push({
        x:     i * 22 + Math.random() * 8,
        y:     Math.random() * H,
        speed: 0.8 + Math.random() * 1.4,
        chars: Array.from({ length: 12 + Math.random() * 18 | 0 }, () =>
          Math.random() > 0.5 ? '1' : '0'),
        alpha: 0.04 + Math.random() * 0.08,
        hue:   Math.random() > 0.5 ? 'cyan' : 'green',
      });
    }
  }

  /* ── Hexágonos de fondo ────────────────────────────────────── */
  let hexagons = [];
  function initHexagons() {
    hexagons = [];
    const count = Math.floor(W * H / 90000);
    for (let i = 0; i < count; i++) {
      hexagons.push({
        x:      Math.random() * W,
        y:      Math.random() * H,
        r:      30 + Math.random() * 50,
        alpha:  0.015 + Math.random() * 0.025,
        pulse:  Math.random() * Math.PI * 2,
        speed:  0.004 + Math.random() * 0.006,
        color:  Math.random() > 0.6 ? 'cyan' : Math.random() > 0.5 ? 'purple' : 'blue',
      });
    }
  }

  function initLayers() {
    initTextParticles();
    initNetNodes();
    initStreams();
    initHexagons();
  }

  /* ── Helpers de dibujo ────────────────────────────────────── */
  function drawHexagon(ctx, x, y, r) {
    ctx.beginPath();
    for (let i = 0; i < 6; i++) {
      const a = (Math.PI / 3) * i - Math.PI / 6;
      i === 0 ? ctx.moveTo(x + r * Math.cos(a), y + r * Math.sin(a))
              : ctx.lineTo(x + r * Math.cos(a), y + r * Math.sin(a));
    }
    ctx.closePath();
  }

  let frame = 0;

  function draw() {
    if (!pageVisible) { requestAnimationFrame(draw); return; }
    frame++;
    ctx.clearRect(0, 0, W, H);

    /* ── 1. Hexágonos de fondo ───────────────── */
    hexagons.forEach(h => {
      h.pulse += h.speed;
      const a = h.alpha * (0.6 + 0.4 * Math.sin(h.pulse));
      const col = h.color === 'cyan'   ? `rgba(34,211,238,${a})`
                : h.color === 'purple' ? `rgba(167,139,250,${a})`
                : `rgba(59,130,246,${a})`;
      drawHexagon(ctx, h.x, h.y, h.r + Math.sin(h.pulse) * 3);
      ctx.strokeStyle = col;
      ctx.lineWidth   = 0.6;
      ctx.stroke();
    });

    /* ── 2. Streams de binario (vertical) ───── */
    if (frame % 2 === 0) {
      streams.forEach(s => {
        s.y += s.speed;
        if (s.y > H + 200) s.y = -200;
        s.chars.forEach((c, i) => {
          const fade = 1 - i / s.chars.length;
          const alpha = s.alpha * fade;
          const col = s.hue === 'cyan'
            ? `rgba(34,211,238,${alpha})`
            : `rgba(74,222,128,${alpha})`;
          ctx.fillStyle = col;
          ctx.font = `${9 + (i === 0 ? 2 : 0)}px JetBrains Mono, monospace`;
          ctx.fillText(c, s.x, s.y - i * 13);
        });
        // Mutar caracteres ocasionalmente
        if (Math.random() < 0.03)
          s.chars[Math.random() * s.chars.length | 0] = Math.random() > 0.5 ? '1' : '0';
      });
    }

    /* ── 3. Red de nodos SIR ─────────────────── */
    netNodes.forEach(n => {
      n.x += n.vx; n.y += n.vy;
      if (n.x < 0 || n.x > W) n.vx = -n.vx;
      if (n.y < 0 || n.y > H) n.vy = -n.vy;
      n.pulse += 0.04;
    });

    // Conexiones (solo cada 3 frames para M1)
    if (frame % 3 === 0) {
      for (let i = 0; i < netNodes.length; i++) {
        for (let j = i + 1; j < netNodes.length; j++) {
          const dx = netNodes[i].x - netNodes[j].x;
          const dy = netNodes[i].y - netNodes[j].y;
          const d2 = dx * dx + dy * dy;
          if (d2 > 14400) continue; // 120²
          const alpha = (1 - Math.sqrt(d2) / 120) * 0.08;
          const inf   = netNodes[i].state === 'I' || netNodes[j].state === 'I';
          ctx.beginPath();
          ctx.moveTo(netNodes[i].x, netNodes[i].y);
          ctx.lineTo(netNodes[j].x, netNodes[j].y);
          ctx.strokeStyle = inf ? `rgba(248,113,113,${alpha * 1.8})` : `rgba(34,211,238,${alpha})`;
          ctx.lineWidth   = 0.5;
          ctx.stroke();
          // Contagio suave
          if (inf && Math.random() < 0.0003) {
            if (netNodes[i].state === 'I' && netNodes[j].state === 'S') netNodes[j].state = 'I';
            if (netNodes[j].state === 'I' && netNodes[i].state === 'S') netNodes[i].state = 'I';
          }
        }
      }
    }

    // Nodos
    netNodes.forEach(n => {
      if (n.state === 'I') { n.rec++; if (n.rec > 500 && Math.random() < 0.002) { n.state = 'R'; n.rec = 0; } }
      if (n.state === 'R') { n.rec++; if (n.rec > 800) { n.state = 'S'; n.rec = 0; } }
      const col = n.state === 'S' ? 'rgba(59,130,246,0.4)'
                : n.state === 'I' ? 'rgba(248,113,113,0.5)'
                : 'rgba(74,222,128,0.4)';
      ctx.beginPath(); ctx.arc(n.x, n.y, n.r, 0, 6.2832);
      ctx.fillStyle = col; ctx.fill();
    });

    /* ── 4. Ecuaciones diferenciales flotantes ── */
    eqLines.forEach((e, idx) => {
      e.t += 0.008;
      e.alpha += e.dir * 0.003;
      if (e.alpha > 0.12) e.dir = -1;
      if (e.alpha < 0)    { e.alpha = 0; e.dir = 1; e.t = 0; }
      const yOff = Math.sin(e.t + idx) * 10;
      ctx.save();
      ctx.globalAlpha = e.alpha;
      ctx.translate(e.x * W, e.y * H + yOff);
      ctx.rotate(e.angle);
      const fs = e.size || 12;
      ctx.font = `600 ${fs}px JetBrains Mono, monospace`;
      ctx.fillStyle = idx % 4 === 0 ? '#22d3ee'
                    : idx % 4 === 1 ? '#a78bfa'
                    : idx % 4 === 2 ? '#60a5fa'
                    : '#4ade80';
      ctx.fillText(e.text, 0, 0);
      ctx.restore();
    });

    /* ── 5. Partículas de texto flotante ─────── */
    for (let i = textParticles.length - 1; i >= 0; i--) {
      const p = textParticles[i];
      p.x += p.vx; p.y += p.vy;
      p.rotation += p.rotSpeed;
      p.life++;
      if (p.fadeIn) {
        p.alpha = Math.min(p.alpha + 0.003, p.maxAlpha);
        if (p.alpha >= p.maxAlpha) p.fadeIn = false;
      } else if (p.life > p.maxLife * 0.75) {
        p.alpha = Math.max(p.alpha - 0.002, 0);
      }
      if (p.y < -30 || p.alpha <= 0) {
        textParticles.splice(i, 1);
        if (textParticles.length < Math.floor(W / 55)) spawnTextParticle();
        continue;
      }
      ctx.save();
      ctx.globalAlpha = p.alpha;
      ctx.translate(p.x, p.y);
      ctx.rotate(p.rotation);
      ctx.font = `${p.size}px JetBrains Mono, monospace`;
      ctx.fillStyle = p.color + p.alpha + ')';
      ctx.fillText(p.sym, 0, 0);
      ctx.restore();
    }

    /* ── 6. Viñeta radial para profundidad ───── */
    const vignette = ctx.createRadialGradient(W/2, H/2, H*0.3, W/2, H/2, H*0.9);
    vignette.addColorStop(0, 'transparent');
    vignette.addColorStop(1, 'rgba(3,7,18,0.7)');
    ctx.fillStyle = vignette;
    ctx.fillRect(0, 0, W, H);

    requestAnimationFrame(draw);
  }

  resize();
  window.addEventListener('resize', throttle(resize, 300));
  draw();
})();
