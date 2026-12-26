// Animations and simulators used only on holonomic.html. Uses REDUCE and live() from js/common.js.
{ // chapter list and reading progress
  const toc=[...document.querySelectorAll('.toc2 a')],chs=toc.map(a=>document.querySelector(a.getAttribute('href')));
  {let p='';document.querySelectorAll('.toc2 > *').forEach(n=>{if(n.classList.contains('lv'))p=['b','r','c','t','s'].find(c=>n.classList.contains(c))||'';else if(n.tagName==='A')n.dataset.p=p})}
  let t=false;const upd=()=>{t=false;let k=-1;chs.forEach((c,i)=>{if(c&&c.getBoundingClientRect().top<innerHeight*0.35)k=i});toc.forEach((a,i)=>{a.classList.toggle('on',i===k);a.classList.toggle('done',i<k)});
    const post=document.querySelector('.post'),r=post.getBoundingClientRect(),q=Math.min(1,Math.max(0,(innerHeight*0.35-r.top)/r.height));document.getElementById('readbar').style.width=(q*100).toFixed(1)+'%';document.getElementById('readpct').textContent=Math.round(q*100)+'%'};
  addEventListener('scroll',()=>{if(!t){t=true;requestAnimationFrame(upd)}},{passive:true});upd();
}
const TH=[90,210,330].map(d=>d*Math.PI/180),COL=['#c9772f','#2e6aa8','#2f7d45'];
const wheels=(vx,vy,w)=>TH.map(t=>-Math.sin(t)*vx+Math.cos(t)*vy+w);
function drawBot(g,x,y,r,head,ws,dark){ // top view; head = rotation, ws = wheel speeds -1..1
  g.save();g.translate(x,y);g.rotate(head);
  g.fillStyle=dark?'#1d2228':'#ebe8e0';g.strokeStyle=dark?'#8a929b':'#1a1a18';g.lineWidth=2;
  g.beginPath();for(let k=0;k<3;k++){const a=TH[k]+Math.PI/3;g.lineTo(Math.cos(a)*r*1.05,-Math.sin(a)*r*1.05)}g.closePath();g.fill();g.stroke();
  for(let k=0;k<3;k++){const t=TH[k],cx=Math.cos(t)*r*.82,cy=-Math.sin(t)*r*.82;g.save();g.translate(cx,cy);g.rotate(-t);
    g.fillStyle=dark?'#3a4048':'#5b636c';g.fillRect(-r*.1,-r*.26,r*.2,r*.52);
    const s=ws?ws[k]:0;if(Math.abs(s)>.03){g.strokeStyle=COL[k];g.lineWidth=3;g.beginPath();g.moveTo(r*.24,0);g.lineTo(r*.24,-s*r*.6);g.stroke();
      g.beginPath();g.moveTo(r*.24-5,-s*r*.6+Math.sign(s)*7);g.lineTo(r*.24,-s*r*.6);g.lineTo(r*.24+5,-s*r*.6+Math.sign(s)*7);g.stroke()}
    g.restore()}
  g.fillStyle='#c9772f';g.beginPath();g.moveTo(0,-r*.5);g.lineTo(-7,-r*.5+12);g.lineTo(7,-r*.5+12);g.closePath();g.fill();
  g.restore()}
{ // hero: the robot traces a square and a circle while always facing up
  const cv=document.getElementById('herocv'),g=cv.getContext('2d');let px=450,py=450,hd=0,T0=0;
  const fit=()=>{const r=cv.getBoundingClientRect();const d=Math.min(devicePixelRatio||1,2);cv.width=Math.max(300,r.width*d|0);cv.height=Math.max(300,r.height*d|0)};fit();addEventListener('resize',fit);
  const path=(t)=>{const p=(t%16)/4,k=Math.floor(p),f=p-k;const sq=[[-1,-1],[1,-1],[1,1],[-1,1],[-1,-1]];return [sq[k][0]+(sq[k+1][0]-sq[k][0])*f,sq[k][1]+(sq[k+1][1]-sq[k][1])*f]};
  let tr=[];
  const loop=(ts)=>{const t=REDUCE?2:ts/1000;const W=cv.width,H=cv.height,s=Math.min(W,H),cx=W*(W>H?0.55:0.5),cy=H*(W>H?0.5:0.52),A=s*0.24;
    g.clearRect(0,0,W,H);g.strokeStyle='rgba(255,255,255,.06)';g.lineWidth=1;const gs=s/12;for(let x=(cx%gs);x<W;x+=gs){g.beginPath();g.moveTo(x,0);g.lineTo(x,H);g.stroke()}for(let y=(cy%gs);y<H;y+=gs){g.beginPath();g.moveTo(0,y);g.lineTo(W,y);g.stroke()}
    const [ux,uy]=path(t),[nx,ny]=path(t+.05),x=cx+ux*A,y=cy+uy*A,vx=(nx-ux)/.05,vy=-(ny-uy)/.05,m=Math.hypot(vx,vy)||1,spin=Math.sin(t*.4)*.25;
    tr.push([x,y]);if(tr.length>90)tr.shift();g.strokeStyle='rgba(201,119,47,.5)';g.lineWidth=3*devicePixelRatio;g.beginPath();tr.forEach((p,i)=>i?g.lineTo(p[0],p[1]):g.moveTo(p[0],p[1]));g.stroke();
    hd-=REDUCE?0:spin*0.004;drawBot(g,x,y,s*.11,hd,wheels(vx/m*.8,vy/m*.8,spin).map(v=>v/1.3),true);
    if(!REDUCE&&vis)requestAnimationFrame(loop)};let vis=true;requestAnimationFrame(loop);
  new IntersectionObserver(es=>{const w=vis;vis=es[0].isIntersecting;if(vis&&!w&&!REDUCE)requestAnimationFrame(loop)}).observe(cv);
}
{ // chapter 4: drive pad
  const cv=document.getElementById('ikcv'),g=cv.getContext('2d'),tu=document.getElementById('turn'),to=document.getElementById('turno');
  const P={x:320,y:230},R=150;let d={x:.6,y:.4},drag=false,bx=720,by=230,hd=0,tr=[];
  const pos=(e)=>{const r=cv.getBoundingClientRect();return [(e.clientX-r.left)/r.width*960,(e.clientY-r.top)/r.height*460]};
  const set=(e)=>{const [x,y]=pos(e);let vx=(x-P.x)/R,vy=-(y-P.y)/R;const m=Math.hypot(vx,vy);if(m>1){vx/=m;vy/=m}d={x:vx,y:vy}};
  cv.addEventListener('pointerdown',e=>{const [x,y]=pos(e);if(x<520){drag=true;cv.setPointerCapture(e.pointerId);set(e)}});
  cv.addEventListener('pointermove',e=>{if(drag)set(e)});cv.addEventListener('pointerup',()=>drag=false);
  cv.style.touchAction='none';
  const out=[1,2,3].map(i=>[document.getElementById('w'+i),document.getElementById('b'+i)]);
  live(cv,(T,dt)=>{const w=tu.value/100;to.textContent=w===0?'none':(w>0?'left ':'right ')+Math.abs(Math.round(w*100))+'%';
    let ws=wheels(d.x,d.y,w);const mx=Math.max(1,...ws.map(Math.abs));ws=ws.map(v=>v/mx);
    ws.forEach((v,i)=>{out[i][0].textContent=(v>0?'+':'')+Math.round(v*100)+'%';out[i][1].style.setProperty('--w',Math.abs(v*50)+'%');out[i][1].style.setProperty('--x',v<0?'-100%':'0%')});
    // move the robot: world velocity = body velocity rotated by heading
    const sp=110/mx,c=Math.cos(hd),s=Math.sin(hd);bx+=(d.x*c+d.y*s)*sp*dt;by+=(d.x*s-d.y*c)*sp*dt;hd-=w*1.6/mx*dt;
    if(bx<560)bx=900;if(bx>920)bx=580;if(by<20)by=440;if(by>440)by=20;
    tr.push([bx,by]);if(tr.length>140)tr.shift();
    g.clearRect(0,0,960,460);
    g.fillStyle='#ebe8e0';g.beginPath();g.arc(P.x,P.y,R,0,Math.PI*2);g.fill();g.strokeStyle='rgba(26,26,24,.22)';g.lineWidth=1.5;g.stroke();
    g.beginPath();g.moveTo(P.x-R,P.y);g.lineTo(P.x+R,P.y);g.moveTo(P.x,P.y-R);g.lineTo(P.x,P.y+R);g.stroke();
    g.font='500 14px Geist, sans-serif';g.fillStyle='#77756d';g.textAlign='center';g.fillText('forward',P.x,P.y-R-10);g.fillText('back',P.x,P.y+R+22);g.textAlign='left';g.fillText('right',P.x+R+8,P.y+5);g.textAlign='right';g.fillText('left',P.x-R-8,P.y+5);
    const kx=P.x+d.x*R,ky=P.y-d.y*R;g.strokeStyle='#c9772f';g.lineWidth=3;g.beginPath();g.moveTo(P.x,P.y);g.lineTo(kx,ky);g.stroke();
    g.fillStyle='#c9772f';g.beginPath();g.arc(kx,ky,13,0,Math.PI*2);g.fill();g.fillStyle='#fff';g.beginPath();g.arc(kx,ky,5,0,Math.PI*2);g.fill();
    g.textAlign='center';g.fillStyle='#4a4944';g.fillText('drag the dot',P.x,P.y+R+44>460?450:P.y+R+44);
    g.fillStyle='#f5f3ee';g.fillRect(560,10,380,440);g.strokeStyle='rgba(26,26,24,.12)';g.strokeRect(560,10,380,440);
    g.save();g.beginPath();g.rect(560,10,380,440);g.clip();
    g.strokeStyle='rgba(201,119,47,.5)';g.lineWidth=3;g.beginPath();tr.forEach((p,i)=>{if(i&&Math.hypot(p[0]-tr[i-1][0],p[1]-tr[i-1][1])>60)g.moveTo(p[0],p[1]);else i?g.lineTo(p[0],p[1]):g.moveTo(p[0],p[1])});g.stroke();
    drawBot(g,bx,by,46,hd,ws,false);g.restore()});
}
