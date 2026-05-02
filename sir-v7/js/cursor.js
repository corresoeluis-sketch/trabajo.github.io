/* cursor.js */
const cur = document.getElementById('cur');
const curR= document.getElementById('cur-r');
let mx=0,my=0,rx=0,ry=0;
document.addEventListener('mousemove',e=>{ mx=e.clientX; my=e.clientY; cur.style.left=mx+'px'; cur.style.top=my+'px'; });
(function animR(){ rx+=(mx-rx)*.1; ry+=(my-ry)*.1; curR.style.left=rx+'px'; curR.style.top=ry+'px'; requestAnimationFrame(animR); })();
window.addEventListener('load',()=>setTimeout(()=>document.getElementById('loader').classList.add('off'),900));
const revObs=new IntersectionObserver(entries=>entries.forEach(e=>{if(e.isIntersecting)e.target.classList.add('vis');}),{threshold:.08});
document.querySelectorAll('.reveal').forEach(el=>revObs.observe(el));
