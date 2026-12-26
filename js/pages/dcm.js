// Animations and simulators used only on dcm.html. Uses REDUCE and live() from js/common.js.
const sm=(x)=>{x=Math.min(1,Math.max(0,x));return x*x*(3-2*x)};
{ // photo flyover: keys are in photo units (0..1), z is zoom over "cover", ox pushes the subject away from the card.
  // FLY (js/flyover.js) gives the position in the flyover. While it is shut the photo holds the title shot behind the top section.
  const W=2400,H=1659,ph=document.getElementById('ph'),spot=document.getElementById('spot'),ring=document.getElementById('ring');
  const K=[
    {u:.5,v:.42,z:1.25,ox:.15},
    {u:.42,v:.42,z:1.35,ox:-.17,s:null},
    {u:.73,v:.44,z:1.8,ox:.2,s:[.705,.405,.035]},
    {u:.47,v:.33,z:1.7,ox:-.2,s:[.47,.27,.12]},
    {u:.22,v:.66,z:1.8,ox:-.2,s:[.15,.71,.1]},
    {u:.47,v:.22,z:2.3,ox:.2,s:[.47,.2,.095]},
    {u:.55,v:.38,z:2.4,ox:-.2,s:[.545,.4,.045]},
    {u:.73,v:.43,z:2.1,ox:.2,s:[.7,.4,.085]},
    {u:.81,v:.48,z:2.8,ox:-.2,s:[.807,.483,.07]},
    {u:.38,v:.75,z:2.3,ox:.2,s:[.38,.75,.065]},
    {u:.53,v:.5,z:1.02,ox:0}];
  const toc=[...document.querySelectorAll('.toc2 a')],chs=toc.map(a=>document.querySelector(a.getAttribute('href')));
  {let p='';document.querySelectorAll('.toc2 > *').forEach(n=>{if(n.classList.contains('lv'))p=['b','r','c','t','s'].find(c=>n.classList.contains(c))||'';else if(n.tagName==='A')n.dataset.p=p})}
  // on a phone held upright with the flyover shut, the photo's subject sits in the top section's board zone (.hero-board)
  const zone=document.querySelector('.hero-board'),zb=zone&&zone.querySelector('.fly-btn'),zmq=matchMedia('(max-width: 1100px) and (orientation: portrait)');
  const zoneY=(mob)=>{if(!FLY.open&&zone&&zmq.matches){const r=zone.getBoundingClientRect();return r.top+(r.height-(zb?zb.offsetHeight+8:0))/2}return mob?innerHeight*.36:innerHeight/2};
  let t0=performance.now();
  function frame(now){
    const vw=innerWidth,vh=innerHeight,mob=vw<800,p=Math.max(0,Math.min(10,FLY.p())),i=Math.min(9,Math.floor(p)),f=p-i,e=sm((f-.28)/.44);
    const a=K[i],b=K[i+1],L=(x,y)=>x+(y-x)*e,tt=REDUCE?0:(now-t0)/1000,dr=p<1?1-p:0;
    let u=L(a.u,b.u)+.006*Math.sin(tt*.21)*dr,v=L(a.v,b.v)+.004*Math.cos(tt*.17)*dr,z=L(a.z,b.z)*(1+.012*Math.sin(tt*.13)*dr),ox=mob?0:L(a.ox,b.ox);
    const s=Math.max(vw/W,vh/H)*1.04*z;let tx=vw/2+ox*vw-u*W*s,ty=zoneY(mob)-v*H*s;
    tx=Math.min(0,Math.max(vw-W*s,tx));ty=Math.min(0,Math.max(vh-H*s,ty));
    ph.style.transform=`translate3d(${tx.toFixed(1)}px,${ty.toFixed(1)}px,0) scale(${s.toFixed(4)})`;
    const r=Math.round(p),k=K[r],sa=k&&k.s?Math.max(0,1-Math.abs(p-r)*3.2):0;
    if(sa>0){const X=tx+k.s[0]*W*s,Y=ty+k.s[1]*H*s,R=k.s[2]*W*s;
      spot.style.background=`radial-gradient(circle at ${X.toFixed(0)}px ${Y.toFixed(0)}px,rgba(8,10,12,0) ${R.toFixed(0)}px,rgba(8,10,12,${(.62*sa).toFixed(3)}) ${(R*1.9+40).toFixed(0)}px)`;
      ring.style.cssText=`opacity:${sa.toFixed(3)};width:${(2*R).toFixed(0)}px;height:${(2*R).toFixed(0)}px;transform:translate(${(X-R).toFixed(0)}px,${(Y-R).toFixed(0)}px)`;}
    else{spot.style.background='none';ring.style.opacity=0}
    let kk=-1;chs.forEach((c,j)=>{if(c&&c.getBoundingClientRect().top<vh*0.35)kk=j});toc.forEach((x,j)=>{x.classList.toggle('on',j===kk);x.classList.toggle('done',j<kk)});
    const post=document.querySelector('.post');if(post){const rr=post.getBoundingClientRect(),q=Math.min(1,Math.max(0,(vh*0.35-rr.top)/rr.height));document.getElementById('readbar').style.width=(q*100).toFixed(1)+'%';document.getElementById('readpct').textContent=Math.round(q*100)+'%'}
  }
  let queued=false;const tick=(now)=>{queued=false;frame(now);if(!REDUCE&&(FLY.open||scrollY<innerHeight*0.9)&&!document.hidden)req()};const req=()=>{if(!queued){queued=true;requestAnimationFrame(tick)}};
  addEventListener('scroll',req,{passive:true,capture:true});document.addEventListener('fly',req);addEventListener('resize',req);document.addEventListener('visibilitychange',req);
  const img=ph.querySelector('img');if(img.complete)req();else img.addEventListener('load',req);req();
}
{ // chapter 1: brushed DC motor
  const cv=document.getElementById('dcmot'),cap=document.getElementById('dcmotcap'),g=cv.getContext('2d');let lastF=null;
  live(cv,(T)=>{const th=T*1.1,cx=480,cy=230;g.clearRect(0,0,960,460);
    g.fillStyle='#c94f3c';g.beginPath();g.arc(cx,cy,190,Math.PI*0.72,Math.PI*1.28);g.arc(cx,cy,160,Math.PI*1.28,Math.PI*0.72,true);g.fill();
    g.fillStyle='#4a6fa5';g.beginPath();g.arc(cx,cy,190,-Math.PI*0.28,Math.PI*0.28);g.arc(cx,cy,160,Math.PI*0.28,-Math.PI*0.28,true);g.fill();
    g.fillStyle='#fff';g.font='600 20px Geist, sans-serif';g.textAlign='center';g.textBaseline='middle';g.fillText('N',cx-175,cy);g.fillText('S',cx+175,cy);
    const fl=Math.sin(th)>0,col=fl?'#c9772f':'#3d7fc0';
    g.save();g.translate(cx,cy);g.rotate(th);
    g.strokeStyle=col;g.lineWidth=12;g.lineCap='round';g.beginPath();g.moveTo(0,-128);g.lineTo(0,128);g.stroke();
    [[-128,fl],[128,!fl]].forEach(([y,into])=>{g.fillStyle='#fff';g.beginPath();g.arc(0,y,15,0,Math.PI*2);g.fill();g.strokeStyle=col;g.lineWidth=3;g.stroke();
      g.fillStyle=col;if(into){g.beginPath();g.moveTo(-7,y-7);g.lineTo(7,y+7);g.moveTo(7,y-7);g.lineTo(-7,y+7);g.stroke()}else{g.beginPath();g.arc(0,y,4,0,Math.PI*2);g.fill()}});
    g.fillStyle='#b98a4a';g.beginPath();g.arc(0,0,40,-Math.PI/2+0.16,Math.PI/2-0.16);g.arc(0,0,20,Math.PI/2-0.16,-Math.PI/2+0.16,true);g.fill();
    g.fillStyle='#8f6a38';g.beginPath();g.arc(0,0,40,Math.PI/2+0.16,Math.PI*1.5-0.16);g.arc(0,0,20,Math.PI*1.5-0.16,Math.PI/2+0.16,true);g.fill();g.restore();
    g.fillStyle='#3a3a3a';g.fillRect(cx-72,cy-11,28,22);g.fillRect(cx+44,cy-11,28,22);
    g.strokeStyle='#1a1a18';g.lineWidth=2;g.beginPath();g.moveTo(cx-72,cy);g.lineTo(cx-110,cy);g.lineTo(cx-110,cy+215);g.moveTo(cx+72,cy);g.lineTo(cx+110,cy);g.lineTo(cx+110,cy+215);g.stroke();
    g.font='500 14px Geist, sans-serif';g.fillStyle='#4a4944';g.fillText('+ brush',cx-150,cy+200);g.fillText('brush −',cx+150,cy+200);
    g.font='500 13px Geist, sans-serif';g.fillStyle='#77756d';g.fillText('commutator',cx,cy+62);
    g.strokeStyle='#2e6aa8';g.lineWidth=3;g.beginPath();g.arc(cx,cy,215,-Math.PI*0.62,-Math.PI*0.38);g.stroke();
    const ex=cx+Math.cos(-Math.PI*0.38)*215,ey=cy+Math.sin(-Math.PI*0.38)*215;g.fillStyle='#2e6aa8';g.beginPath();g.moveTo(ex+10,ey-2);g.lineTo(ex-6,ey-10);g.lineTo(ex-4,ey+8);g.fill();
    g.textAlign='left';g.font='400 13px Geist, sans-serif';g.fillStyle='#4a4944';g.fillText('⊗ current into the page   ⊙ out of the page',24,30);
    if(fl!==lastF){lastF=fl;cap.textContent=fl?'Half turn 1: the commutator sends current one way through the coil.':'Half turn 2: the brushes now touch the other segments, so the coil current has flipped.';}});
}
{ // chapter 2: speed vs torque
  const R=2.2,KE=0.0055,I0=0.12,vin=document.getElementById('vin'),ld=document.getElementById('load'),vo=document.getElementById('vino'),lo=document.getElementById('loado');
  const line=document.getElementById('spdline'),cur=document.getElementById('spdcur'),dot=document.getElementById('spddot'),lab=document.getElementById('spdlab');
  const X=(t)=>70+t/30*620,Y=(rpm)=>260-rpm/22000*230,YI=(a)=>260-a/6*230;
  function draw(){const V=+vin.value,Tl=+ld.value/1000,Ist=V/R,Tst=Math.max(0,KE*(Ist-I0)),w0=(V-I0*R)/KE,rpm0=w0*60/(2*Math.PI);
    line.setAttribute('d',`M${X(0)} ${Y(rpm0)}L${X(Tst*1000)} ${Y(0)}`);cur.setAttribute('d',`M${X(0)} ${YI(I0)}L${X(Math.min(30,Tst*1000))} ${YI(Ist)}${Tst*1000<30?`L${X(30)} ${YI(Ist)}`:''}`);
    let I,rpm,stall=false;if(Tl>=Tst){stall=true;I=Ist;rpm=0}else{I=I0+Tl/KE;rpm=(V-I*R)/KE*60/(2*Math.PI)}
    const x=X(Math.min(+ld.value,Tst*1000)),y=Y(rpm);dot.setAttribute('cx',x);dot.setAttribute('cy',y);
    lab.setAttribute('x',Math.min(560,x+14));lab.setAttribute('y',Math.max(52,y-14));lab.textContent=stall?'stalled':`${Math.round(rpm).toLocaleString()} rpm`;
    vo.textContent=`${V.toFixed(1)} V`;lo.textContent=`${(+ld.value).toFixed(1)} mN·m · ${I.toFixed(2)} A${stall?' · stalled':''} · back-EMF ${(stall?0:V-I*R).toFixed(1)} V`;}
  vin.addEventListener('input',draw);ld.addEventListener('input',draw);draw();
}
{ // chapter 5: PWM and motor current
  const r=document.getElementById('duty2'),o=document.getElementById('duty2o'),vp=document.getElementById('pw2v'),ip=document.getElementById('pw2i'),av=document.getElementById('pw2a'),al=document.getElementById('pw2al'),cap=document.getElementById('pw2cap'),svg=document.getElementById('pwm2'),bt=[...svg.parentNode.querySelectorAll('.seg button')];
  let fast=0,off=0;bt.forEach(b=>b.addEventListener('click',()=>{fast=+b.dataset.f;bt.forEach(x=>x.classList.toggle('on',x===b));draw()}));
  function draw(){const D=r.value/100,P=fast?26:124,x0=80,x1=700,hi=40,lo=120,ib=270,ih=60,rip=fast?.06:.38;let dv=`M${x0} ${lo}`,di='';
    for(let x=x0-((off%P)+P);x<x1;x+=P){const a1=Math.max(x0,x),a2=Math.min(x1,x+D*P),b2=Math.min(x1,x+P);if(a2>a1)dv+=`L${a1} ${lo}L${a1} ${hi}L${a2} ${hi}L${a2} ${lo}`;if(b2>a2)dv+=`L${b2} ${lo}`;}
    const amp=rip*D*(1-D)*4*ih*0.5,base=ib-D*ih*1.6;
    for(let x=x0-((off%P)+P),first=true;x<x1+P;x+=P){const pts=[[x,base+amp],[x+D*P,base-amp],[x+P,base+amp]];pts.forEach(([px,py])=>{const cx=Math.min(x1,Math.max(x0,px));di+=(first?'M':'L')+cx.toFixed(1)+' '+py.toFixed(1);first=false})}
    vp.setAttribute('d',dv);ip.setAttribute('d',di);const ya=lo-D*(lo-hi);av.setAttribute('y1',ya);av.setAttribute('y2',ya);al.setAttribute('y',ya-6);
    o.textContent=`${Math.round(D*100)}% · analogWrite ${Math.round(D*255)}`;cap.textContent=fast?'Fast PWM: tiny current ripple and no audible whine, but more switching per second.':'Slow PWM: the current rises and falls more in each pulse, and the motor may whine.';}
  let on=false;new IntersectionObserver(es=>{on=es[0].isIntersecting;if(on)requestAnimationFrame(tk)}).observe(svg);
  function tk(){if(!on)return;if(!REDUCE)off+=fast?0.25:0.7;draw();if(!REDUCE)requestAnimationFrame(tk)}
  r.addEventListener('input',draw);draw();
}
{ // chapter 6: H-bridge modes
  const M={fwd:{q:[1,0,0,1],p:'M80 50H200V210H320M400 210H520V370H80',s:'cw',c:'Forward: Q1 and Q4 are on. Current flows from the battery through Q1, the motor from A to B, and Q4 back to ground.'},
    rev:{q:[0,1,1,0],p:'M80 50H520V210H400M320 210H200V370H80',s:'ccw',c:'Reverse: Q3 and Q2 are on. Current now flows through the motor from B to A, so it turns the other way.'},
    brk:{q:[0,1,0,1],p:'M320 210H200V370H520V210H400',s:'slow',c:'Brake: both bottom switches are on. The spinning motor\'s own back-EMF drives a current round this loop, which stops it quickly.'},
    cst:{q:[0,0,0,0],p:'',s:'slow',c:'Coast: every switch is off. No current is driven, and the motor slows down on its own.'},
    st:{q:[1,1,0,0],p:'M80 50H200V370H80',s:'',c:'Shoot-through: Q1 and Q2 together short the battery. Huge current, no motion, and both MOSFETs can fail in microseconds. The firmware and dead time must never allow this.'}};
  const btn=[...document.querySelectorAll('#hbm button')],q=['q1','q2','q3','q4'].map(id=>document.getElementById(id)),cur=document.getElementById('hbcur'),sp=document.getElementById('hbspin'),cap=document.getElementById('hbcap'),rows=[...document.querySelectorAll('#hbt tbody tr')];
  function set(m){const s=M[m];btn.forEach(b=>b.classList.toggle('on',b.dataset.m===m));q.forEach((g,i)=>g.classList.toggle('on',!!s.q[i]));
    cur.setAttribute('d',s.p);cur.classList.toggle('bad',m==='st');cur.style.opacity=s.p?1:0;sp.setAttribute('class','spin '+s.s);sp.style.opacity=s.s?1:0;cap.textContent=s.c;rows.forEach(r=>r.classList.toggle('on',r.dataset.m===m))}
  btn.forEach(b=>b.addEventListener('click',()=>set(b.dataset.m)));set('fwd');
}
{ // chapter 10: OLED replica
  const el=document.getElementById('oled'),st=document.getElementById('o-st'),md=document.getElementById('o-md'),sp=document.getElementById('o-sp'),bar=document.getElementById('o-bar'),es=document.getElementById('o-es');
  const seq=[['RUNNING','FWD',0,47,3],['RUNNING','FWD',47,47,2.5],['STOPPING','FWD',47,0,2],['STOPPED','---',0,0,1],['RUNNING','REV',0,30,2.5],['RUNNING','REV',30,30,2],['E-STOP','---',0,0,2.5]],tot=seq.reduce((a,s)=>a+s[4],0);
  let last='';live(el,(T)=>{let t=(T+2)%tot,k=0;while(t>seq[k][4]){t-=seq[k][4];k++}const s=seq[k],pc=Math.round(s[2]+(s[3]-s[2])*Math.min(1,t/(s[4]*0.7))),es_on=s[0]==='E-STOP';
    const key=s[0]+s[1]+pc+es_on;if(key===last)return;last=key;st.textContent=s[0];md.textContent=s[1];sp.textContent=`${pc}% (${Math.round(pc*2.55)})`;bar.style.width=pc+'%';es.classList.toggle('on',es_on)});
}
{ // videos play only while on screen
}
