// Animations and simulators used only on lf.html. Uses REDUCE and live() from js/common.js.
{ // chapter list and reading progress
  const toc=[...document.querySelectorAll('.toc2 a')],chs=toc.map(a=>document.querySelector(a.getAttribute('href')));
  {let p='';document.querySelectorAll('.toc2 > *').forEach(n=>{if(n.classList.contains('lv'))p=['b','r','c','t','s'].find(c=>n.classList.contains(c))||'';else if(n.tagName==='A')n.dataset.p=p})}
  let t=false;const upd=()=>{t=false;let k=-1;chs.forEach((c,i)=>{if(c&&c.getBoundingClientRect().top<innerHeight*0.35)k=i});toc.forEach((a,i)=>{a.classList.toggle('on',i===k);a.classList.toggle('done',i<k)});
    const post=document.querySelector('.post'),r=post.getBoundingClientRect(),q=Math.min(1,Math.max(0,(innerHeight*0.35-r.top)/r.height));document.getElementById('readbar').style.width=(q*100).toFixed(1)+'%';document.getElementById('readpct').textContent=Math.round(q*100)+'%'};
  addEventListener('scroll',()=>{if(!t){t=true;requestAnimationFrame(upd)}},{passive:true});upd();
}
const S=[-3.5,-2.5,-1.5,-.5,.5,1.5,2.5,3.5];
{ // chapter 2: weighted average
  const r=document.getElementById('lpos'),o=document.getElementById('lposo'),ln=document.getElementById('posline'),bars=document.getElementById('posbars'),ar=document.getElementById('posarrow'),tx=document.getElementById('postxt');
  const X=(s)=>360+s*72,NS='http://www.w3.org/2000/svg';const el=S.map(s=>{const g=document.createElementNS(NS,'g');g.innerHTML=`<rect x="${X(s)-18}" y="30" width="36" height="80" rx="6" fill="var(--paper2)" stroke="var(--rule-strong)"/><rect class="f" x="${X(s)-18}" width="36" rx="6" fill="#2e6aa8"/><text x="${X(s)}" y="124" text-anchor="middle" font-size="12" fill="var(--mut)">${s>0?'+':''}${s}</text>`;bars.appendChild(g);return g.querySelector('.f')});
  function draw(){const p=r.value/10,lx=X(p);ln.setAttribute('x',lx-20);let sw=0,w=0;S.forEach((s,i)=>{const d=Math.abs(X(s)-lx),v=Math.max(0,Math.min(1,1-(d-14)/40));sw+=v;w+=v*s;el[i].setAttribute('y',110-v*80);el[i].setAttribute('height',v*80)});
    const e=sw>0.05?w/sw:NaN;o.textContent=isNaN(e)?'line lost':`error ${e.toFixed(2)}`;tx.textContent=isNaN(e)?'line lost: keep turning the way it was last seen':`error = ${e.toFixed(2)}`;
    ar.setAttribute('d',isNaN(e)?'':`M360 14H${360+e*72}${Math.abs(e)>0.1?`M${360+e*72-Math.sign(e)*10} 8L${360+e*72} 14L${360+e*72-Math.sign(e)*10} 20`:''}`)}
  r.addEventListener('input',draw);draw();
}
{ // chapter 4: PID simulator
  const cv=document.getElementById('lfsim'),g=cv.getContext('2d'),TR=[];for(let k=0;k<720;k++){const t=k/720*Math.PI*2;TR.push([480+330*Math.cos(t)+60*Math.cos(3*t),235+150*Math.sin(t)+45*Math.sin(2*t)])}
  const ui={kp:document.getElementById('kp'),kd:document.getElementById('kd'),ki:document.getElementById('ki'),v:document.getElementById('spd')},out={kp:'kpo',kd:'kdo',ki:'kio',v:'spdo'};
  const P={};const sync=()=>{for(const k in ui){P[k]=+ui[k].value;document.getElementById(out[k]).textContent=k==='v'?`${P[k]} px/s`:P[k]}};Object.values(ui).forEach(i=>i.addEventListener('input',()=>{sync();btn.forEach(b=>b.classList.remove('on'))}));
  const PRE={low:[8,0,0],p:[45,0,0],pd:[45,4,0]},btn=[...document.querySelectorAll('#lfm button')];
  btn.forEach(b=>b.addEventListener('click',()=>{const v=PRE[b.dataset.p];ui.kp.value=v[0];ui.kd.value=v[1];ui.ki.value=v[2];sync();btn.forEach(x=>x.classList.toggle('on',x===b));reset()}));
  const dist=(x,y)=>{let m=1e9;for(const p of TR){const dx=p[0]-x,dy=p[1]-y,d=dx*dx+dy*dy;if(d<m)m=d}return Math.sqrt(m)};
  let b,trail,flips,le2,tF;function reset(){const a=TR[0],c=TR[3];b={x:a[0],y:a[1],th:Math.atan2(c[1]-a[1],c[0]-a[0]),le:0,ie:0,r:new Array(8).fill(0),e:0,wl:P.v||110,wr:P.v||110,lost:0};trail=[];flips=[];le2=0;tF=0}
  sync();reset();
  const re=document.getElementById('re'),rl=document.getElementById('rl'),rr=document.getElementById('rr'),rw=document.getElementById('rw');let tUI=0,simT=0;
  function step(dt){const f=[Math.cos(b.th),Math.sin(b.th)],rt=[-Math.sin(b.th),Math.cos(b.th)],L=26,sp=6;let sum=0,w=0;
    for(let i=0;i<8;i++){const sx=b.x+f[0]*L+rt[0]*S[i]*sp,sy=b.y+f[1]*L+rt[1]*S[i]*sp,d=dist(sx,sy),r=Math.max(0,Math.min(1,1-(d-5)/6));b.r[i]=r;sum+=r;w+=r*S[i]}
    let e;if(sum<0.05){e=Math.sign(b.le||1)*4;b.lost+=dt}else{e=w/sum;b.lost=0}
    const de=(e-b.le)/dt;b.ie=Math.max(-20,Math.min(20,b.ie+e*dt));b.le=e;b.e=e;
    const c=P.kp*e+P.kd*de+P.ki*b.ie,vm=P.v*1.6,vl=Math.max(-vm*.3,Math.min(vm,P.v+c)),vr=Math.max(-vm*.3,Math.min(vm,P.v-c)),a=Math.min(1,dt/0.3);
    b.wl+=(vl-b.wl)*a;b.wr+=(vr-b.wr)*a;const v=(b.wl+b.wr)/2;b.th+=(b.wl-b.wr)/30*dt;b.x+=Math.cos(b.th)*v*dt;b.y+=Math.sin(b.th)*v*dt;
    simT+=dt;if(Math.abs(e)>0.3){if(Math.sign(e)!==Math.sign(le2)&&le2!==0)flips.push(simT);le2=e}while(flips.length&&flips[0]<simT-5)flips.shift();
    if(b.lost>1.5||b.x<-40||b.x>1000||b.y<-40||b.y>510)reset()}
  live(cv,(T,dt)=>{if(!REDUCE){const n=2;for(let k=0;k<n;k++)step(Math.max(1/240,dt/n))}
    g.clearRect(0,0,960,470);g.lineJoin='round';g.lineCap='round';
    g.strokeStyle='#1a1a18';g.lineWidth=14;g.beginPath();TR.forEach((p,i)=>i?g.lineTo(p[0],p[1]):g.moveTo(p[0],p[1]));g.closePath();g.stroke();
    trail.push([b.x,b.y]);if(trail.length>160)trail.shift();g.strokeStyle='rgba(201,119,47,.55)';g.lineWidth=3;g.beginPath();trail.forEach((p,i)=>i?g.lineTo(p[0],p[1]):g.moveTo(p[0],p[1]));g.stroke();
    g.save();g.translate(b.x,b.y);g.rotate(b.th);
    g.fillStyle='rgba(61,127,192,.92)';g.beginPath();g.roundRect(-20,-17,40,34,8);g.fill();
    g.fillStyle='#1a1a18';g.fillRect(-12,-22,20,6);g.fillRect(-12,16,20,6);
    g.fillStyle='#22272d';g.fillRect(22,-26,8,52);
    for(let i=0;i<8;i++){g.fillStyle=b.r[i]>.3?'#ff6a4d':'#5b636c';g.beginPath();g.arc(26,S[i]*6,2.6,0,Math.PI*2);g.fill()}
    g.restore();
    g.font='500 13px Geist, sans-serif';g.fillStyle='#4a4944';g.textAlign='left';g.fillText('sensors',24,28);
    for(let i=0;i<8;i++){g.fillStyle='#ebe8e0';g.fillRect(24+i*18,38,14,40);g.fillStyle='#2e6aa8';g.fillRect(24+i*18,78-b.r[i]*40,14,b.r[i]*40)}
    tUI+=dt;if(tUI>0.12){tUI=0;re.textContent=b.e.toFixed(2);rl.textContent=Math.round(b.wl);rr.textContent=Math.round(b.wr);rw.textContent=(flips.length/5).toFixed(1)}});
}
