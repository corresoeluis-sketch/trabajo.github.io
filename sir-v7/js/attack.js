/* attack.js */
const ATK_DEF=[
  {id:0,label:'PC-01',  type:'pc',    rx:.13,ry:.28},
  {id:1,label:'PC-02',  type:'pc',    rx:.26,ry:.14},
  {id:2,label:'PC-03',  type:'pc',    rx:.26,ry:.64},
  {id:3,label:'PC-04',  type:'pc',    rx:.13,ry:.72},
  {id:4,label:'Router', type:'router',rx:.50,ry:.44},
  {id:5,label:'Server', type:'server',rx:.72,ry:.28},
  {id:6,label:'BD',     type:'db',    rx:.72,ry:.64},
  {id:7,label:'Laptop', type:'laptop',rx:.88,ry:.47},
];
const ATK_EDGES=[[0,4],[1,4],[2,4],[3,4],[4,5],[4,6],[4,7],[5,6]];
let atkNodes=[],atkRunning=false,atkRAF=null,atkPhase='idle',atkDefense=false;
let atkHistS=[7],atkHistI=[0],atkHistR=[0],atkChart=null,logTick=0;
let atkCanvas=null,atkCtx=null,atkW=0,atkH=0;

function initAttack(){
  atkCanvas=document.getElementById('atk-canvas');
  atkCtx=atkCanvas.getContext('2d',{alpha:false});
  function setup(){
    atkW=atkCanvas.offsetWidth; atkH=atkCanvas.height||420; atkCanvas.width=atkW; buildNetwork();
  }
  if(atkCanvas.offsetWidth>0){setup();return;}
  const ro=new ResizeObserver(e=>{if(e[0].contentRect.width>0){ro.disconnect();setup();}});
  ro.observe(atkCanvas);
}

function buildNetwork(){
  atkNodes=ATK_DEF.map(n=>({...n,x:n.rx*atkW,y:n.ry*atkH,state:'S',isolated:false,pulse:0}));
  atkPhase='idle';atkDefense=false;atkHistS=[7];atkHistI=[0];atkHistR=[0];logTick=0;
  document.getElementById('btn-attack').disabled=false;
  document.getElementById('btn-defense').disabled=true;
  updAtkCtrs();setPhase('Red estable','var(--green)');
  document.getElementById('atk-log').innerHTML='<div class="log-e"><span class="lt">00:00</span><span class="lm o">Sistema inicializado. Red estable.</span></div>';
  drawAtk();
}

function drawAtk(){
  if(!atkCtx) return;
  atkCtx.fillStyle='#0d1424'; atkCtx.fillRect(0,0,atkW,atkH);
  const hE=[],iE=[];
  ATK_EDGES.forEach(([a,b])=>{
    const na=atkNodes[a],nb=atkNodes[b];
    if(na.isolated||nb.isolated) return;
    (na.state==='I'||nb.state==='I'?iE:hE).push(na.x,na.y,nb.x,nb.y);
  });
  atkCtx.beginPath();atkCtx.strokeStyle='rgba(99,179,237,.22)';atkCtx.lineWidth=.8;
  for(let k=0;k<hE.length;k+=4){atkCtx.moveTo(hE[k],hE[k+1]);atkCtx.lineTo(hE[k+2],hE[k+3]);}atkCtx.stroke();
  atkCtx.beginPath();atkCtx.strokeStyle='rgba(248,113,113,.45)';atkCtx.lineWidth=1.5;
  for(let k=0;k<iE.length;k+=4){atkCtx.moveTo(iE[k],iE[k+1]);atkCtx.lineTo(iE[k+2],iE[k+3]);}atkCtx.stroke();

  atkNodes.forEach(n=>{
    const col=n.isolated?'#475569':n.state==='S'?'#3b82f6':n.state==='I'?'#f87171':'#4ade80';
    n.pulse+=.07;
    if(n.state==='I'&&!n.isolated){atkCtx.beginPath();atkCtx.arc(n.x,n.y,17+Math.sin(n.pulse)*3,0,6.2832);atkCtx.strokeStyle='rgba(248,113,113,.18)';atkCtx.lineWidth=1;atkCtx.stroke();}
    if(n.id===5&&atkPhase==='alert'){atkCtx.beginPath();atkCtx.arc(n.x,n.y,22,0,6.2832);atkCtx.strokeStyle=`rgba(251,191,36,${.3+Math.sin(n.pulse*2)*.25})`;atkCtx.lineWidth=2;atkCtx.stroke();}
    if(n.isolated){atkCtx.setLineDash([3,3]);atkCtx.beginPath();atkCtx.arc(n.x,n.y,21,0,6.2832);atkCtx.strokeStyle='rgba(100,116,139,.4)';atkCtx.lineWidth=1;atkCtx.stroke();atkCtx.setLineDash([]);}
    atkCtx.shadowBlur=n.state==='I'?14:6;atkCtx.shadowColor=col;
    atkCtx.beginPath();
    if(n.type==='server'||n.type==='db')atkCtx.rect(n.x-13,n.y-13,26,26);
    else if(n.type==='router'){atkCtx.moveTo(n.x,n.y-15);atkCtx.lineTo(n.x+13,n.y);atkCtx.lineTo(n.x,n.y+15);atkCtx.lineTo(n.x-13,n.y);atkCtx.closePath();}
    else atkCtx.arc(n.x,n.y,13,0,6.2832);
    atkCtx.fillStyle=col+'33';atkCtx.fill();atkCtx.strokeStyle=col;atkCtx.lineWidth=2;atkCtx.stroke();
    atkCtx.shadowBlur=0;
    const icons={pc:'💻',router:'📡',server:'🖥️',db:'🗄️',laptop:'💻'};
    atkCtx.font='13px sans-serif';atkCtx.textAlign='center';atkCtx.textBaseline='middle';atkCtx.fillStyle='#fff';atkCtx.fillText(icons[n.type],n.x,n.y);
    atkCtx.font='10px JetBrains Mono,monospace';atkCtx.fillStyle=col;atkCtx.fillText(n.label,n.x,n.y+22);
  });
}

function startAttack(){
  if(atkRunning) return;
  atkRunning=true;atkPhase='spreading';
  document.getElementById('btn-attack').disabled=true;
  atkNodes[7].state='I';updAtkCtrs();
  setPhase('Ataque activo · Phishing','var(--red)');
  addLog('⚠ Phishing detectado en Laptop','w');
  function tick(){
    if(!atkRunning) return;
    drawAtk();
    ATK_EDGES.forEach(([a,b])=>{
      const na=atkNodes[a],nb=atkNodes[b];
      if(na.isolated||nb.isolated) return;
      if(na.state==='I'&&nb.state==='S'&&Math.random()<.035){nb.state='I';addLog('✗ '+nb.label+' comprometido','e');if(nb.id===5)trigAlert();}
      if(nb.state==='I'&&na.state==='S'&&Math.random()<.035){na.state='I';addLog('✗ '+na.label+' comprometido','e');if(na.id===5)trigAlert();}
    });
    if(atkDefense){
      atkNodes.forEach(n=>{
        if(n.state==='I'&&!n.isolated){
          if(Math.random()<.018){n.state='R';addLog('✓ '+n.label+' recuperado','o');}
          if(Math.random()<.008){n.isolated=true;addLog('🔒 '+n.label+' aislado','w');}
        }
      });
      if(atkNodes.every(n=>n.state!=='I'||n.isolated)){setPhase('Red estabilizada','var(--green)');addLog('✓ Amenaza neutralizada','o');}
    }
    const s=atkNodes.filter(n=>n.state==='S'&&!n.isolated).length;
    const inf=atkNodes.filter(n=>n.state==='I'&&!n.isolated).length;
    const r=atkNodes.filter(n=>n.state==='R'||n.isolated).length;
    atkHistS.push(s);atkHistI.push(inf);atkHistR.push(r);
    if(atkHistS.length>70){atkHistS.shift();atkHistI.shift();atkHistR.shift();}
    updAtkCtrs();updAtkChart();
    atkRAF=requestAnimationFrame(tick);
  }
  tick();
}
function trigAlert(){
  if(atkPhase!=='alert'&&atkPhase!=='defense'){
    atkPhase='alert';setPhase('Servidor en alerta','var(--amber)');
    addLog('⚠ Servidor: actividad anómala','w');
    document.getElementById('btn-defense').disabled=false;
  }
}
function activateDefense(){atkDefense=true;atkPhase='defense';document.getElementById('btn-defense').disabled=true;setPhase('Defensa activa · Parcheo','var(--cyan)');addLog('🛡 Defensa activada. Parcheo en curso...','o');}
function resetAttack(){atkRunning=false;cancelAnimationFrame(atkRAF);buildNetwork();}
function updAtkCtrs(){
  document.getElementById('atk-s').textContent=atkNodes.filter(n=>n.state==='S'&&!n.isolated).length;
  document.getElementById('atk-i').textContent=atkNodes.filter(n=>n.state==='I'&&!n.isolated).length;
  document.getElementById('atk-r').textContent=atkNodes.filter(n=>n.state==='R'||n.isolated).length;
}
function setPhase(txt,col){document.getElementById('p-dot').style.background=col;document.getElementById('p-txt').textContent=txt;document.getElementById('p-txt').style.color=col;}
function addLog(msg,t=''){
  const log=document.getElementById('atk-log');
  const el=document.createElement('div');el.className='log-e';
  const mm=String(Math.floor(logTick/60)).padStart(2,'0'),ss=String(logTick%60).padStart(2,'0');
  el.innerHTML=`<span class="lt">${mm}:${ss}</span><span class="lm ${t}">${msg}</span>`;
  log.appendChild(el);log.scrollTop=log.scrollHeight;
  logTick+=Math.floor(Math.random()*4)+1;
  if(log.children.length>18)log.removeChild(log.firstChild);
}
function initAtkChart(){
  const el=document.getElementById('atk-chart');if(!el) return;
  function create(){
    if(atkChart){atkChart.destroy();atkChart=null;}
    atkChart=new Chart(el.getContext('2d'),{type:'line',data:{labels:[],datasets:[
      {data:[],borderColor:'#60a5fa',borderWidth:1.5,pointRadius:0,tension:.4},
      {data:[],borderColor:'#f87171',borderWidth:1.5,pointRadius:0,tension:.4},
      {data:[],borderColor:'#4ade80',borderWidth:1.5,pointRadius:0,tension:.4},
    ]},options:{responsive:true,maintainAspectRatio:false,animation:{duration:0},plugins:{legend:{display:false}},scales:{x:{display:false},y:{min:0,max:8,grid:{color:'rgba(255,255,255,.05)'},ticks:{color:'#64748b',font:{size:9},stepSize:2}}}}});
  }
  if(el.offsetWidth>0){create();return;}
  const ro=new ResizeObserver(()=>{if(el.offsetWidth>0){ro.disconnect();create();}});ro.observe(el.parentElement||el);
}
function updAtkChart(){
  if(!atkChart) return;
  atkChart.data.labels=atkHistS.map((_,i)=>i);
  atkChart.data.datasets[0].data=[...atkHistS];
  atkChart.data.datasets[1].data=[...atkHistI];
  atkChart.data.datasets[2].data=[...atkHistR];
  atkChart.update('none');
}
