/* ═══════════════════════════════════════════════════════════
   simulation.js — Simulación SIR con detector de pico
   Optimizado M1: batching, grid espacial, sin filter()
   ═══════════════════════════════════════════════════════════ */

const CELL = 85;
let simNodes = [], simRunning = false, simRAF = null, simFrame = 0;
let cntS = 0, cntI = 0, cntR = 0;
const HIST_MAX = 150;
let histS = [], histI = [], histR = [];
let simCanvas = null, simCtx = null, simW = 0, simH = 0;

// ── Pico ──────────────────────────────────────────────────────
let peakI = 0, peakTime = 0, prevI = 0, currentStep = 0;
let peakReached = false, timeToPeak = null;

function waitForCanvasAndInit() {
  simCanvas = document.getElementById('sim-canvas');
  simCtx    = simCanvas.getContext('2d', { alpha: false });
  function setup() {
    simW = simCanvas.offsetWidth; simH = simCanvas.height || 400;
    simCanvas.width = simW; initNodes();
  }
  if (simCanvas.offsetWidth > 0) { setup(); return; }
  const ro = new ResizeObserver(e => { if(e[0].contentRect.width>0){ro.disconnect();setup();} });
  ro.observe(simCanvas);
}

function initNodes() {
  const n = parseInt(document.getElementById('sl-n').value);
  simW = simCanvas.offsetWidth || simW;
  simNodes = []; cntS = n-1; cntI = 1; cntR = 0;
  peakI = 0; peakTime = 0; prevI = 1; currentStep = 0;
  peakReached = false; timeToPeak = null;
  for (let i = 0; i < n; i++) {
    simNodes.push({ x:30+Math.random()*(simW-60), y:20+Math.random()*(simH-40),
      vx:(Math.random()-.5)*1.0, vy:(Math.random()-.5)*1.0, state:i===0?'I':'S' });
  }
  histS=[]; histI=[]; histR=[];
  renderCtrs(); renderR0(); renderPeak();
}

function setState(node, st) {
  if(node.state===st) return;
  if(node.state==='S')cntS--; else if(node.state==='I')cntI--; else cntR--;
  node.state=st;
  if(st==='S')cntS++; else if(st==='I')cntI++; else cntR++;
}

function renderCtrs() {
  document.getElementById('cnt-s').textContent=cntS;
  document.getElementById('cnt-i').textContent=cntI;
  document.getElementById('cnt-r').textContent=cntR;
}

function renderR0() {
  const beta=parseFloat(document.getElementById('sl-beta').value);
  const gamma=parseFloat(document.getElementById('sl-gamma').value);
  const r0v=(beta/gamma).toFixed(2);
  const r0el=document.getElementById('r0-display');
  const r0st=document.getElementById('r0-status');
  const badge=document.getElementById('r0-badge');
  if(r0el){ r0el.textContent=r0v; }
  const isEpidemic=parseFloat(r0v)>1;
  if(r0st){ r0st.textContent=isEpidemic?'⚠ EPIDEMIA ACTIVA':'✓ Infección controlada'; r0st.style.color=isEpidemic?'var(--red)':'var(--green)'; }
  if(badge){ badge.className='r0-badge '+(isEpidemic?'epidemic':'controlled'); document.getElementById('r0-num').style.color=isEpidemic?'var(--red)':'var(--green)'; }
}

function renderPeak() {
  const N = simNodes.length || 1;
  const pct = Math.round((peakI / N) * 100);

  // Anillo de pico
  const ringCanvas = document.getElementById('peak-ring');
  if (ringCanvas) {
    const rc = ringCanvas.getContext('2d');
    const size = 70;
    ringCanvas.width = ringCanvas.height = size;
    rc.clearRect(0,0,size,size);
    // Fondo
    rc.beginPath(); rc.arc(size/2,size/2,28,0,6.2832);
    rc.strokeStyle='rgba(255,255,255,.06)'; rc.lineWidth=6; rc.stroke();
    // Arco del pico
    const angle = (pct/100)*(Math.PI*2) - Math.PI/2;
    rc.beginPath(); rc.arc(size/2,size/2,28,-Math.PI/2,angle);
    const col = pct>60?'#f87171':pct>30?'#fbbf24':'#4ade80';
    rc.strokeStyle=col; rc.lineWidth=6; rc.lineCap='round'; rc.stroke();
    // Texto
    const center=document.getElementById('peak-ring-center');
    if(center){ center.textContent=peakI; center.style.color=col; }
  }

  // Tiempo al pico
  const ttpEl=document.getElementById('ttp-value');
  const ttpWrap=document.getElementById('ttp-wrap');
  if(ttpEl){
    if(peakReached){ ttpEl.textContent='ALCANZADO'; ttpEl.style.color='var(--green)'; if(ttpWrap)ttpWrap.classList.remove('approaching'); }
    else if(timeToPeak!==null){ const s=Math.max(0,timeToPeak-currentStep); ttpEl.textContent=s>0?s+'s aprox.':'~ahora'; ttpEl.style.color='var(--amber)'; if(ttpWrap)ttpWrap.classList.add('approaching'); }
    else{ ttpEl.textContent='calculando…'; ttpEl.style.color='var(--text3)'; }
  }

  // Caja de pico
  const peakBox=document.getElementById('peak-box');
  if(peakBox){ peakBox.className='peak-box '+(pct>40?'alert':'safe'); }

  // Max infectados label
  const maxI=document.getElementById('max-i-val');
  if(maxI) maxI.textContent=peakI+' nodos ('+pct+'%)';
}

// Predecir pico con modelo SIR analítico
function predictPeak() {
  const beta=parseFloat(document.getElementById('sl-beta').value);
  const gamma=parseFloat(document.getElementById('sl-gamma').value);
  const N=simNodes.length;
  const S0=cntS, I0=cntI;
  if(beta<=gamma||S0===0) return null;
  // Pico cuando S = N*gamma/beta = N/R0
  const Speak = N*gamma/beta;
  if(S0<=Speak) return 0; // ya pasamos el pico
  // Tiempo aprox con log (aproximación)
  const r0=beta/gamma;
  const approxT=Math.round(Math.log((S0-Speak)/I0)/(beta*S0/N-gamma)*8);
  return Math.max(1,approxT);
}

function simStep() {
  if(!pageVisible){simRAF=requestAnimationFrame(simStep);return;}
  simFrame++; currentStep++;
  const beta=parseFloat(document.getElementById('sl-beta').value);
  const gamma=parseFloat(document.getElementById('sl-gamma').value);

  simCtx.fillStyle='#0d1424';
  simCtx.fillRect(0,0,simW,simH);

  for(let i=0;i<simNodes.length;i++){
    const n=simNodes[i]; n.x+=n.vx; n.y+=n.vy;
    if(n.x<6||n.x>simW-6)n.vx=-n.vx;
    if(n.y<6||n.y>simH-6)n.vy=-n.vy;
  }

  const grid=buildGrid(simNodes,CELL);
  const hL=[],iL=[];
  for(let i=0;i<simNodes.length;i++){
    const ni=simNodes[i], cx=ni.x/CELL|0, cy=ni.y/CELL|0;
    for(let dx=-1;dx<=1;dx++)for(let dy=-1;dy<=1;dy++){
      const b=grid[(cx+dx)+','+(cy+dy)];
      if(!b) continue;
      for(let k=0;k<b.length;k++){
        const j=b[k]; if(j<=i) continue;
        const nj=simNodes[j], ddx=ni.x-nj.x, ddy=ni.y-nj.y;
        if(ddx*ddx+ddy*ddy>6400) continue;
        const isI=ni.state==='I'||nj.state==='I';
        (isI?iL:hL).push(ni.x,ni.y,nj.x,nj.y);
        if(ni.state==='I'&&nj.state==='S'&&Math.random()<beta*.07) setState(nj,'I');
        if(nj.state==='I'&&ni.state==='S'&&Math.random()<beta*.07) setState(ni,'I');
      }
    }
  }

  simCtx.beginPath(); simCtx.strokeStyle='rgba(99,179,237,.14)'; simCtx.lineWidth=.5;
  for(let k=0;k<hL.length;k+=4){simCtx.moveTo(hL[k],hL[k+1]);simCtx.lineTo(hL[k+2],hL[k+3]);}
  simCtx.stroke();
  simCtx.beginPath(); simCtx.strokeStyle='rgba(248,113,113,.35)'; simCtx.lineWidth=.7;
  for(let k=0;k<iL.length;k+=4){simCtx.moveTo(iL[k],iL[k+1]);simCtx.lineTo(iL[k+2],iL[k+3]);}
  simCtx.stroke();

  const bl=[],rd=[],gr=[];
  for(let i=0;i<simNodes.length;i++){
    const n=simNodes[i];
    if(n.state==='I'&&Math.random()<gamma*.05) setState(n,'R');
    if(n.state==='S')bl.push(n.x,n.y);
    else if(n.state==='I')rd.push(n.x,n.y);
    else gr.push(n.x,n.y);
  }

  simCtx.fillStyle='#3b82f6'; simCtx.beginPath();
  for(let k=0;k<bl.length;k+=2){simCtx.moveTo(bl[k]+5,bl[k+1]);simCtx.arc(bl[k],bl[k+1],5,0,6.2832);}
  simCtx.fill();

  simCtx.shadowBlur=10; simCtx.shadowColor='#f87171';
  simCtx.fillStyle='#f87171'; simCtx.beginPath();
  for(let k=0;k<rd.length;k+=2){simCtx.moveTo(rd[k]+5,rd[k+1]);simCtx.arc(rd[k],rd[k+1],5,0,6.2832);}
  simCtx.fill(); simCtx.shadowBlur=0;

  simCtx.shadowBlur=5; simCtx.shadowColor='#4ade80';
  simCtx.fillStyle='#4ade80'; simCtx.beginPath();
  for(let k=0;k<gr.length;k+=2){simCtx.moveTo(gr[k]+5,gr[k+1]);simCtx.arc(gr[k],gr[k+1],5,0,6.2832);}
  simCtx.fill(); simCtx.shadowBlur=0;

  // Detector de pico
  if(cntI > peakI){ peakI=cntI; peakTime=currentStep; peakReached=false; }
  if(prevI>0&&cntI<prevI&&!peakReached&&cntI<peakI*.9){ peakReached=true; }
  prevI=cntI;

  if(simFrame%3===0){
    renderCtrs(); renderR0();
    // Predecir tiempo al pico cada 30 frames
    if(!peakReached&&simFrame%30===0) timeToPeak=predictPeak();
    renderPeak();
    histS.push(cntS); histI.push(cntI); histR.push(cntR);
    if(histS.length>HIST_MAX){histS.shift();histI.shift();histR.shift();}
    pushChartsData(cntS,cntI,cntR);
  }

  if(simRunning) simRAF=requestAnimationFrame(simStep);
}

function startSim(){
  if(simRunning){simRunning=false;cancelAnimationFrame(simRAF);document.getElementById('btn-start').textContent='▶ Iniciar';return;}
  simRunning=true; document.getElementById('btn-start').textContent='⏸ Pausar'; if(typeof onSimStart==='function')onSimStart(); simStep();
}
function criticalScenario(){
  document.getElementById('sl-beta').value=.8; document.getElementById('lbl-beta').textContent='.80';
  document.getElementById('sl-gamma').value=.05; document.getElementById('lbl-gamma').textContent='.05';
  for(let i=0;i<simNodes.length;i++) if(i%3===0) setState(simNodes[i],'I');
  if(!simRunning) startSim();
}
function resetSim(){
  simRunning=false; cancelAnimationFrame(simRAF);
  peakI=0; peakTime=0; prevI=0; currentStep=0; peakReached=false; timeToPeak=null;
  document.getElementById('btn-start').textContent='▶ Iniciar';
  if(typeof onSimReset==='function')onSimReset();
  if(simCanvas&&simCanvas.offsetWidth>0) initNodes();
}
document.getElementById('sl-beta').addEventListener('input',()=>{renderR0();timeToPeak=null;});
document.getElementById('sl-gamma').addEventListener('input',()=>{renderR0();timeToPeak=null;});
