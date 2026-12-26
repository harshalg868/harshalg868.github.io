// Animations and simulators used only on rcboat.html. Uses REDUCE and live() from js/common.js.
{ // chapter list and reading progress
  const toc=[...document.querySelectorAll('.toc2 a')],chs=toc.map(a=>document.querySelector(a.getAttribute('href')));
  {let p='';document.querySelectorAll('.toc2 > *').forEach(n=>{if(n.classList.contains('lv'))p=['b','r','c','t','s'].find(c=>n.classList.contains(c))||'';else if(n.tagName==='A')n.dataset.p=p})}
  let t=false;const upd=()=>{t=false;let k=-1;chs.forEach((c,i)=>{if(c&&c.getBoundingClientRect().top<innerHeight*0.35)k=i});toc.forEach((a,i)=>{a.classList.toggle('on',i===k);a.classList.toggle('done',i<k)});
    const post=document.querySelector('.post'),r=post.getBoundingClientRect(),q=Math.min(1,Math.max(0,(innerHeight*0.35-r.top)/r.height));document.getElementById('readbar').style.width=(q*100).toFixed(1)+'%';document.getElementById('readpct').textContent=Math.round(q*100)+'%'};
  addEventListener('scroll',()=>{if(!t){t=true;requestAnimationFrame(upd)}},{passive:true});upd();
}
function boatSide(g,x,y,s,ang,blur){ // side view, nose to the left
  g.save();g.translate(x,y);g.scale(s,s);
  g.fillStyle='#2a5c8f';g.beginPath();g.moveTo(-120,0);g.lineTo(110,0);g.lineTo(110,-16);g.lineTo(-100,-16);g.quadraticCurveTo(-128,-14,-130,-6);g.closePath();g.fill(); // hull
  g.fillStyle='#e8b04a';g.fillRect(-100,-20,210,5);
  g.fillStyle='#d9dde2';g.fillRect(-40,-34,40,14);g.fillStyle='#3a4048';g.fillRect(-36,-31,14,8); // deck box
  g.fillStyle='#8a929b';g.fillRect(48,-80,8,64);g.fillRect(36,-22,40,6); // mount
  g.fillStyle='#4a5058';g.fillRect(56,-88,16,20); // motor
  g.save();g.translate(78,-78);g.fillStyle='rgba(200,210,220,'+(blur?.28:.9)+')';
  if(blur){g.beginPath();g.ellipse(0,0,5,46,0,0,Math.PI*2);g.fill()}else{g.rotate(ang);g.fillRect(-3,-46,6,92)}g.restore();
  g.fillStyle='#c9772f';g.fillRect(96,-92,4,52);g.fillRect(104,-92,4,52); // rudders
  g.restore()}
{ // hero: the boat skims across the water with its air stream
  const cv=document.getElementById('herocv'),g=cv.getContext('2d');
  const fit=()=>{const r=cv.getBoundingClientRect();const d=Math.min(devicePixelRatio||1,2);cv.width=Math.max(300,r.width*d|0);cv.height=Math.max(300,r.height*d|0)};fit();addEventListener('resize',fit);
  const P=[...Array(70)].map(()=>[Math.random(),Math.random(),Math.random()]);
  const loop=(ts)=>{const t=REDUCE?1:ts/1000,W=cv.width,H=cv.height,s=Math.min(W,H)/360,cx=W*(W>H?.58:.47),wy=H*(W>H?.62:.66);
    g.clearRect(0,0,W,H);
    const gr=g.createLinearGradient(0,wy,0,H);gr.addColorStop(0,'rgba(46,106,168,.35)');gr.addColorStop(1,'rgba(46,106,168,0)');g.fillStyle=gr;g.fillRect(0,wy,W,H-wy);
    g.strokeStyle='rgba(140,190,230,.35)';g.lineWidth=1.5*devicePixelRatio;
    for(let k=0;k<5;k++){g.beginPath();for(let x=0;x<=W;x+=8){const yy=wy+k*14*s+Math.sin(x/(40*s)+t*2.2+k)*3*s;x?g.lineTo(x,yy):g.moveTo(x,yy)}g.stroke()}
    const by=wy+Math.sin(t*1.6)*2*s,bx=cx+Math.sin(t*.5)*14*s;
    // air stream behind the propeller
    P.forEach(p=>{p[0]+=REDUCE?0:.012;if(p[0]>1){p[0]=0;p[1]=Math.random()}const x=bx+78*s+p[0]*240*s,y=by-78*s+(p[1]-.5)*80*s*(1+p[0]*.6);g.strokeStyle='rgba(127,183,217,'+(.55*(1-p[0]))+')';g.lineWidth=2*devicePixelRatio;g.beginPath();g.moveTo(x,y);g.lineTo(x+22*s,y);g.stroke()});
    // spray from the bow
    g.fillStyle='rgba(220,235,245,.5)';for(let k=0;k<10;k++){const a=(t*3+k*.7)%1;g.beginPath();g.arc(bx-128*s-a*30*s,by-2*s-Math.sin(a*Math.PI)*12*s,(2+k%3)*s*(1-a),0,Math.PI*2);g.fill()}
    boatSide(g,bx,by,s*(W>H?1.1:.82),t*40,true);
    if(!REDUCE&&vis)requestAnimationFrame(loop)};let vis=true;requestAnimationFrame(loop);
  new IntersectionObserver(es=>{const w=vis;vis=es[0].isIntersecting;if(vis&&!w&&!REDUCE)requestAnimationFrame(loop)}).observe(cv);
}
{ // chapter 2: throttle
  const cv=document.getElementById('thcv'),g=cv.getContext('2d'),th=document.getElementById('thr'),o=document.getElementById('thro'),tv=document.getElementById('tv'),tr=document.getElementById('tr'),tt=document.getElementById('tt');
  let ang=0;const P=[...Array(60)].map(()=>[Math.random(),Math.random()]);
  live(cv,(T,dt)=>{const u=th.value/100,rpm=2300*7.4*u;o.textContent=Math.round(u*100)+'%';tv.textContent=(7.4*u).toFixed(1)+' V';tr.textContent=Math.round(rpm/100)*100+' rpm';tt.textContent=Math.round(u*u*100)+'% of full';
    ang+=rpm/60*2*Math.PI*dt*0.02;g.clearRect(0,0,960,300);
    g.fillStyle='#ebe8e0';g.fillRect(0,226,960,74);
    P.forEach(p=>{p[0]+=dt*(.2+u*1.6);if(p[0]>1){p[0]=0;p[1]=Math.random()}const x=470+p[0]*470,y=130+(p[1]-.5)*110*(1+p[0]*.5);g.strokeStyle='rgba(46,106,168,'+(u*.8*(1-p[0]))+')';g.lineWidth=3;g.beginPath();g.moveTo(x,y);g.lineTo(x+20+u*40,y);g.stroke()});
    g.save();g.translate(160,230);boatSide(g,140,0,1.25,ang,u>.35);g.restore();
    g.font='500 14px Geist, sans-serif';g.fillStyle='#4a4944';g.textAlign='left';g.fillText('air pushed back',700,40);g.fillText('boat pushed forward',40,40);
    g.strokeStyle='#c9772f';g.lineWidth=4;const L=30+u*u*150;g.beginPath();g.moveTo(200,60);g.lineTo(200-L,60);g.stroke();g.beginPath();g.moveTo(212-L,50);g.lineTo(200-L,60);g.lineTo(212-L,70);g.stroke()});
}
{ // chapter 3: steering, top view
  const cv=document.getElementById('stcv'),g=cv.getContext('2d'),ru=document.getElementById('rud'),o=document.getElementById('rudo');
  let b={x:480,y:300,h:-Math.PI/2},trl=[];
  live(cv,(T,dt)=>{const r=+ru.value;o.textContent=r===0?'0°, straight':Math.abs(r)+'° '+(r>0?'left':'right');
    b.h-=r/30*1.1*dt;b.x+=Math.cos(b.h)*90*dt;b.y+=Math.sin(b.h)*90*dt;
    if(b.x<-40||b.x>1000||b.y<-40||b.y>420){b={x:480,y:340,h:-Math.PI/2};trl=[]}
    trl.push([b.x,b.y]);if(trl.length>200)trl.shift();
    g.clearRect(0,0,960,380);g.fillStyle='rgba(46,106,168,.08)';g.fillRect(0,0,960,380);
    g.strokeStyle='rgba(201,119,47,.55)';g.lineWidth=3;g.beginPath();trl.forEach((p,i)=>i?g.lineTo(p[0],p[1]):g.moveTo(p[0],p[1]));g.stroke();
    g.save();g.translate(b.x,b.y);g.rotate(b.h+Math.PI/2);
    const ra=r*Math.PI/180;
    for(let k=0;k<6;k++){const a=((T*2+k/6)%1);g.strokeStyle='rgba(46,106,168,'+(.6*(1-a))+')';g.lineWidth=2.5;g.beginPath();const d=40+a*90;g.moveTo(-12+k*5,40);g.lineTo(-12+k*5-Math.sin(ra)*d,40+Math.cos(ra)*d);g.stroke()}
    g.fillStyle='#2a5c8f';g.beginPath();g.moveTo(0,-46);g.quadraticCurveTo(18,-40,18,-20);g.lineTo(18,34);g.lineTo(-18,34);g.lineTo(-18,-20);g.quadraticCurveTo(-18,-40,0,-46);g.fill();
    g.fillStyle='#8a929b';g.fillRect(-20,20,40,6);g.fillStyle='rgba(200,210,220,.9)';g.fillRect(-22,24,44,4);
    g.fillStyle='#c9772f';[-8,8].forEach(x=>{g.save();g.translate(x,32);g.rotate(ra);g.fillRect(-1.5,0,3,16);g.restore()});
    g.restore()});
}
