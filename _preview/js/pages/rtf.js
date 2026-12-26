// Animations and simulators used only on rtf.html. Uses REDUCE and live() from js/common.js.
{ // chapter list and reading progress
  const toc=[...document.querySelectorAll('.toc2 a')],chs=toc.map(a=>document.querySelector(a.getAttribute('href')));
  {let p='';document.querySelectorAll('.toc2 > *').forEach(n=>{if(n.classList.contains('lv'))p=['b','r','c','t','s'].find(c=>n.classList.contains(c))||'';else if(n.tagName==='A')n.dataset.p=p})}
  let t=false;const upd=()=>{t=false;let k=-1;chs.forEach((c,i)=>{if(c&&c.getBoundingClientRect().top<innerHeight*0.35)k=i});toc.forEach((a,i)=>{a.classList.toggle('on',i===k);a.classList.toggle('done',i<k)});
    const post=document.querySelector('.post'),r=post.getBoundingClientRect(),q=Math.min(1,Math.max(0,(innerHeight*0.35-r.top)/r.height));document.getElementById('readbar').style.width=(q*100).toFixed(1)+'%';document.getElementById('readpct').textContent=Math.round(q*100)+'%'};
  addEventListener('scroll',()=>{if(!t){t=true;requestAnimationFrame(upd)}},{passive:true});upd();
}
{ // chapter 3: heading hold
  const cv=document.getElementById('hcv'),g=cv.getContext('2d'),bt=[...document.querySelectorAll('#lm button')];let m=1,b,tr;
  const reset=()=>{b={x:60,y:160,h:0,i:0};tr=[]};reset();
  bt.forEach(x=>x.addEventListener('click',()=>{m=+x.dataset.m;bt.forEach(y=>y.classList.toggle('on',y===x));reset()}));
  live(cv,(T,dt)=>{const e=b.h;let c=0;if(m){b.i+=e*dt;c=-(2.2*e+0.8*b.i)}
    const vl=1+c*.5,vr=0.94-c*.5,v=(vl+vr)/2*120;b.h+=(vl-vr)*1.1*dt;b.x+=Math.cos(b.h)*v*dt;b.y+=Math.sin(b.h)*v*dt;
    if(b.x>920||b.y<10||b.y>310)reset();tr.push([b.x,b.y]);
    g.clearRect(0,0,960,320);g.fillStyle='#ebe8e0';g.fillRect(0,0,960,320);
    g.strokeStyle='rgba(26,26,24,.35)';g.setLineDash([8,8]);g.lineWidth=2;g.beginPath();g.moveTo(40,160);g.lineTo(940,160);g.stroke();g.setLineDash([]);
    g.strokeStyle=m?'#2f7d45':'#c94f3c';g.lineWidth=3;g.beginPath();tr.forEach((p,i)=>i?g.lineTo(p[0],p[1]):g.moveTo(p[0],p[1]));g.stroke();
    g.save();g.translate(b.x,b.y);g.rotate(b.h);g.fillStyle='#2e6aa8';g.beginPath();g.roundRect(-24,-20,48,40,8);g.fill();g.fillStyle='#1a1a18';g.fillRect(-14,-26,28,7);g.fillRect(-14,19,28,7);g.fillStyle='#fff';g.beginPath();g.moveTo(18,0);g.lineTo(6,-7);g.lineTo(6,7);g.fill();g.restore();
    g.font='500 14px Geist, sans-serif';g.fillStyle='#4a4944';g.fillText('heading error '+(b.h*180/Math.PI).toFixed(1)+'°',24,300)});
}
(function(){var vs=document.querySelectorAll('.gal.media video');if(!('IntersectionObserver' in window)){return}
var io=new IntersectionObserver(function(es){es.forEach(function(e){var v=e.target;if(e.isIntersecting){if(v.preload==='none'){v.preload='auto'}var p=v.play();if(p&&p.catch)p.catch(function(){})}else{v.pause()}})},{rootMargin:'120px'});
vs.forEach(function(v){io.observe(v)})})();
