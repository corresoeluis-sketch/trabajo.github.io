/* charts.js — robust lazy init + buffered data */
let mainChart=null, phaseChart=null, chartsReady=false;
let bufS=[],bufI=[],bufR=[];
const BASE_OPTS={responsive:true,maintainAspectRatio:false,animation:{duration:0},plugins:{legend:{display:false}},scales:{x:{display:false},y:{min:0,grid:{color:'rgba(255,255,255,.05)'},ticks:{color:'#64748b',font:{size:10}}}}};

function createCharts(){
  if(chartsReady) return;
  const mE=document.getElementById('main-chart'), pE=document.getElementById('phase-chart');
  if(!mE||!pE) return;
  if(mainChart){mainChart.destroy();mainChart=null;}
  if(phaseChart){phaseChart.destroy();phaseChart=null;}
  mainChart=new Chart(mE,{type:'line',options:{...BASE_OPTS},data:{labels:[],datasets:[
    {data:[],borderColor:'#60a5fa',borderWidth:2,pointRadius:0,tension:.4,fill:true,backgroundColor:'rgba(96,165,250,.08)'},
    {data:[],borderColor:'#f87171',borderWidth:2,pointRadius:0,tension:.4,fill:true,backgroundColor:'rgba(248,113,113,.08)'},
    {data:[],borderColor:'#4ade80',borderWidth:2,pointRadius:0,tension:.4,fill:true,backgroundColor:'rgba(74,222,128,.08)'},
  ]}});
  phaseChart=new Chart(pE,{type:'scatter',data:{datasets:[{data:[],borderColor:'#a78bfa',backgroundColor:'rgba(167,139,250,.5)',pointRadius:2.5}]},options:{responsive:true,maintainAspectRatio:false,animation:{duration:0},plugins:{legend:{display:false}},scales:{x:{title:{display:true,text:'S(t)',color:'#60a5fa',font:{size:10}},grid:{color:'rgba(255,255,255,.05)'},ticks:{color:'#64748b',font:{size:9}}},y:{title:{display:true,text:'I(t)',color:'#f87171',font:{size:10}},grid:{color:'rgba(255,255,255,.05)'},ticks:{color:'#64748b',font:{size:9}}}}}});
  chartsReady=true;
  if(bufS.length>0){
    mainChart.data.labels=bufS.map((_,i)=>i);
    mainChart.data.datasets[0].data=[...bufS];
    mainChart.data.datasets[1].data=[...bufI];
    mainChart.data.datasets[2].data=[...bufR];
    mainChart.update('none');
    phaseChart.data.datasets[0].data=bufS.map((s,i)=>({x:s,y:bufI[i]}));
    phaseChart.update('none');
    bufS=[];bufI=[];bufR=[];
  }
  setTimeout(drawIntg,50);
}

function initCharts(){
  createCharts(); if(chartsReady) return;
  const sec=document.getElementById('charts');
  if(sec){const io=new IntersectionObserver(e=>{if(e[0].isIntersecting){io.disconnect();createCharts();}},{threshold:.01});io.observe(sec);}
  let att=0;const iv=setInterval(()=>{att++;createCharts();if(chartsReady||att>20)clearInterval(iv);},500);
}

function pushChartsData(s,inf,r){
  if(!chartsReady){bufS.push(s);bufI.push(inf);bufR.push(r);if(bufS.length>150){bufS.shift();bufI.shift();bufR.shift();}return;}
  const len=mainChart.data.labels.length;
  mainChart.data.labels.push(len);
  mainChart.data.datasets[0].data.push(s);
  mainChart.data.datasets[1].data.push(inf);
  mainChart.data.datasets[2].data.push(r);
  if(mainChart.data.labels.length>150){mainChart.data.labels.shift();mainChart.data.datasets.forEach(d=>d.data.shift());}
  mainChart.update('none');
  phaseChart.data.datasets[0].data.push({x:s,y:inf});
  if(phaseChart.data.datasets[0].data.length>150)phaseChart.data.datasets[0].data.shift();
  phaseChart.update('none');
}

function drawIntg(){
  const canvas=document.getElementById('intg-canvas');
  if(!canvas) return;
  const ctx=canvas.getContext('2d');
  const W=canvas.width=canvas.offsetWidth||500, H=canvas.height||150;
  ctx.clearRect(0,0,W,H);
  const N=1000,beta=.3,gamma=.1,h=.1;
  let S=990,I=10,R=0; const pts=[];
  for(let i=0;i<150;i++){const dS=-beta*S*I/N,dI=beta*S*I/N-gamma*I,dR=gamma*I;S+=h*dS;I+=h*dI;R+=h*dR;pts.push(I/N);}
  const px=28,py=16,cW=W-px*2,cH=H-py*2;
  ctx.beginPath();
  pts.forEach((v,i)=>{const x=px+(i/pts.length)*cW,y=py+cH*(1-v);i===0?ctx.moveTo(x,y):ctx.lineTo(x,y);});
  ctx.lineTo(px+cW,py+cH);ctx.lineTo(px,py+cH);ctx.closePath();
  const g=ctx.createLinearGradient(0,py,0,py+cH);
  g.addColorStop(0,'rgba(167,139,250,.55)');g.addColorStop(1,'rgba(167,139,250,.02)');
  ctx.fillStyle=g;ctx.fill();
  ctx.beginPath();
  pts.forEach((v,i)=>{const x=px+(i/pts.length)*cW,y=py+cH*(1-v);i===0?ctx.moveTo(x,y):ctx.lineTo(x,y);});
  ctx.strokeStyle='#a78bfa';ctx.lineWidth=2.5;ctx.stroke();
  ctx.fillStyle='rgba(167,139,250,.8)';ctx.font='10px JetBrains Mono,monospace';
  ctx.fillText('∫ I(t) dt = total acumulado de infecciones',px+8,py+18);
}

window.addEventListener('resize',throttle(()=>{if(mainChart)mainChart.resize();if(phaseChart)phaseChart.resize();drawIntg();},250));
