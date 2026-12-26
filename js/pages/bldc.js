// Animations and simulators used only on bldc.html. Uses REDUCE and live() from js/common.js.
{
  // walkthrough cards and the progress dots
  const steps=[...document.querySelectorAll('.step')], dots=[...document.querySelectorAll('#prog i')], prog=document.getElementById('prog');let t=false;
  const toc=[...document.querySelectorAll('.toc2 a')],chs=toc.map(a=>document.querySelector(a.getAttribute('href')));
  const upd=()=>{t=false;const p=scrollY/innerHeight;steps.forEach(s=>{const c=s.querySelector('.card');if(c)c.classList.toggle('on',Math.abs(p-(+s.dataset.i))<0.55)});
    dots.forEach((d,i)=>d.classList.toggle('on',Math.round(p)===i+1));prog.classList.toggle('off',p<0.5||p>9.6);
    let k=-1;chs.forEach((c,i)=>{if(c&&c.getBoundingClientRect().top<innerHeight*0.35)k=i});toc.forEach((a,i)=>{a.classList.toggle('on',i===k);a.classList.toggle('done',i<k)});
    const post=document.querySelector('.post');if(post){const r=post.getBoundingClientRect(),q=Math.min(1,Math.max(0,(innerHeight*0.35-r.top)/r.height));document.getElementById('readbar').style.width=(q*100).toFixed(1)+'%';document.getElementById('readpct').textContent=Math.round(q*100)+'%'}};
  {let p='';document.querySelectorAll('.toc2 > *').forEach(n=>{if(n.classList.contains('lv'))p=['b','r','c','t','s'].find(c=>n.classList.contains(c))||'';else if(n.tagName==='A')n.dataset.p=p})}
  addEventListener('scroll',()=>{if(!t){t=true;requestAnimationFrame(upd)}},{passive:true});upd();
}
// run a canvas animation only while it is on screen
const SIXS=[['A','B','C'],['A','C','B'],['B','C','A'],['B','A','C'],['C','A','B'],['C','B','A']];
const COL={hi:'#c9772f',lo:'#3d7fc0',fl:'#cfccc3'};
function stator(g,cx,cy,R,step,scale=1){
  const ang={A:-90,B:30,C:150},s=SIXS[step];
  g.strokeStyle='rgba(26,26,24,.16)';g.lineWidth=24*scale;g.beginPath();g.arc(cx,cy,R+30*scale,0,Math.PI*2);g.stroke();
  ['A','B','C'].forEach(p=>{const st=p===s[0]?'hi':p===s[1]?'lo':'fl';[0,180].forEach((o,k)=>{const rr=(ang[p]+o)*Math.PI/180;
    g.save();g.translate(cx+Math.cos(rr)*R,cy+Math.sin(rr)*R);g.rotate(rr+Math.PI/2);g.fillStyle=COL[st];g.beginPath();g.roundRect(-30*scale,-19*scale,60*scale,38*scale,9*scale);g.fill();g.restore();
    if(k===0){g.fillStyle='#1a1a18';g.font=`600 ${20*scale}px Geist, sans-serif`;g.textAlign='center';g.textBaseline='middle';g.fillText(p,cx+Math.cos(rr)*(R+58*scale),cy+Math.sin(rr)*(R+58*scale))}})});
}
function magnet(g,cx,cy,len,th,scale=1){g.save();g.translate(cx,cy);g.rotate(th);
  g.fillStyle='#c94f3c';g.beginPath();g.roundRect(-22*scale,-len,44*scale,len,[12*scale,12*scale,0,0]);g.fill();
  g.fillStyle='#4a6fa5';g.beginPath();g.roundRect(-22*scale,0,44*scale,len,[0,0,12*scale,12*scale]);g.fill();
  g.fillStyle='#fff';g.font=`600 ${18*scale}px Geist, sans-serif`;g.textAlign='center';g.textBaseline='middle';g.fillText('N',0,-len*0.62);g.fillText('S',0,len*0.62);g.restore();
  g.fillStyle='#1a1a18';g.beginPath();g.arc(cx,cy,7*scale,0,Math.PI*2);g.fill();}
{ // chapter 4: six-step motor
  const cv=document.getElementById('motor'),cap=document.getElementById('motorcap'),rows=[...document.querySelectorAll('#t6 tbody tr')],g=cv.getContext('2d');let last=-1;
  live(cv,(T)=>{const th=T*1.1,k=Math.floor(((th*180/Math.PI)%360)/60);
    if(k!==last){last=k;rows.forEach((r,i)=>r.classList.toggle('on',i===k));const s=SIXS[k];cap.textContent=`Step ${k+1} of 6: ${s[0]} to battery, ${s[1]} to ground, ${s[2]} floating`;}
    g.clearRect(0,0,720,560);stator(g,360,280,170,k);magnet(g,360,280,108,th);
    g.font='500 15px Geist, sans-serif';g.textAlign='left';g.textBaseline='middle';
    [['hi','to battery'],['lo','to ground'],['fl','floating']].forEach(([c,t],i)=>{g.fillStyle=COL[c];g.fillRect(24,24+i*26,16,16);g.fillStyle='#4a4944';g.fillText(t,48,32+i*26)});});
}
{ // chapter 1: brushed vs brushless
  const cv=document.getElementById('bvb'),g=cv.getContext('2d');
  live(cv,(T)=>{const th=T*1.2;g.clearRect(0,0,960,440);
    g.textAlign='center';g.textBaseline='middle';g.font='600 18px Geist, sans-serif';g.fillStyle='#1a1a18';g.fillText('Brushed DC',240,26);g.fillText('Brushless DC (BLDC)',720,26);
    g.font='400 14px Geist, sans-serif';g.fillStyle='#77756d';g.fillText('brushes switch the coil',240,418);g.fillText('electronics switch the coils',720,418);
    // brushed: fixed magnets, spinning coil and commutator, fixed brushes
    const cx=240,cy=225;
    g.fillStyle='#c94f3c';g.beginPath();g.arc(cx,cy,165,Math.PI*0.75,Math.PI*1.25);g.arc(cx,cy,140,Math.PI*1.25,Math.PI*0.75,true);g.fill();
    g.fillStyle='#4a6fa5';g.beginPath();g.arc(cx,cy,165,-Math.PI*0.25,Math.PI*0.25);g.arc(cx,cy,140,Math.PI*0.25,-Math.PI*0.25,true);g.fill();
    g.fillStyle='#fff';g.font='600 16px Geist, sans-serif';g.fillText('N',cx-152,cy);g.fillText('S',cx+152,cy);
    const flip=Math.cos(th)>0;g.save();g.translate(cx,cy);g.rotate(th);
    g.strokeStyle=flip?'#c9772f':'#3d7fc0';g.lineWidth=10;g.lineCap='round';g.beginPath();g.moveTo(0,-110);g.lineTo(0,110);g.stroke();
    g.fillStyle='#b98a4a';g.beginPath();g.arc(0,0,34,-Math.PI/2+0.15,Math.PI/2-0.15);g.arc(0,0,18,Math.PI/2-0.15,-Math.PI/2+0.15,true);g.fill();
    g.fillStyle='#8f6a38';g.beginPath();g.arc(0,0,34,Math.PI/2+0.15,Math.PI*1.5-0.15);g.arc(0,0,18,Math.PI*1.5-0.15,Math.PI/2+0.15,true);g.fill();g.restore();
    g.fillStyle='#3a3a3a';g.fillRect(cx-62,cy-10,26,20);g.fillRect(cx+36,cy-10,26,20);
    g.font='400 12.5px Geist, sans-serif';g.fillStyle='#4a4944';g.fillText('brush',cx-49,cy+26);g.fillText('brush',cx+49,cy+26);
    // brushless: six-step stator, spinning magnet
    const k=Math.floor(((th*180/Math.PI)%360)/60);stator(g,720,225,118,k,0.8);magnet(g,720,225,78,th,0.8);});
}
{ // chapter 4: Hall sensors
  const cv=document.getElementById('hallc'),cap=document.getElementById('hallcap'),g=cv.getContext('2d');
  const S=[-90,30,150],NM=['H1','H2','H3'],cx=190,cy=200,R=128;let last='';
  const out=(th,i)=>Math.cos(th-S[i]*Math.PI/180)>0?1:0;
  live(cv,(T)=>{const th=T*0.9;g.clearRect(0,0,960,400);
    g.strokeStyle='rgba(26,26,24,.16)';g.lineWidth=22;g.beginPath();g.arc(cx,cy,R+18,0,Math.PI*2);g.stroke();
    magnet(g,cx,cy,96,th+Math.PI/2,0.95);
    S.forEach((a,i)=>{const r=a*Math.PI/180,x=cx+Math.cos(r)*(R+18),y=cy+Math.sin(r)*(R+18),o=out(th,i);
      g.fillStyle=o?'#3f9a57':'#cfccc3';g.beginPath();g.roundRect(x-15,y-11,30,22,5);g.fill();
      g.fillStyle='#1a1a18';g.font='600 13px Geist, sans-serif';g.textAlign='center';g.textBaseline='middle';g.fillText(NM[i],x+Math.cos(r)*30,y+Math.sin(r)*30)});
    const X0=420,X1=930,Y=[90,170,250];
    g.font='500 14px Geist, sans-serif';g.textAlign='left';
    Y.forEach((y,i)=>{g.fillStyle='#4a4944';g.fillText(NM[i],X0-46,y);g.strokeStyle='rgba(26,26,24,.15)';g.lineWidth=1;g.beginPath();g.moveTo(X0,y+18);g.lineTo(X1,y+18);g.stroke();
      g.strokeStyle='#3f9a57';g.lineWidth=2.4;g.beginPath();for(let k=0;k<=360;k++){const a=th-(360-k)*Math.PI/180*1,yy=out(a,i)?y-18:y+18,xx=X0+k/360*(X1-X0);k?g.lineTo(xx,yy):g.moveTo(xx,yy)}g.stroke()});
    g.strokeStyle='#1a1a18';g.lineWidth=1.2;g.beginPath();g.moveTo(X1,60);g.lineTo(X1,280);g.stroke();
    const code=[0,1,2].map(i=>out(th,i)).join(' ');const step=Math.floor((((th*180/Math.PI)%360)+360)%360/60)+1;
    g.font='500 15px Geist Mono, monospace';g.fillStyle='#1a1a18';g.textAlign='left';g.fillText(`code ${code}  →  step ${step}`,X0,330);
    g.font='400 13px Geist, sans-serif';g.fillStyle='#77756d';g.fillText('newest on the right · the code changes every 60°',X0,360);
    const t=`Hall code ${code} → step ${step}`;if(t!==last){last=t;cap.textContent=t}});
}
{ // chapter 10: control techniques
  const cv=document.getElementById('ctrlc'),cap=document.getElementById('ctrlcap'),g=cv.getContext('2d'),btns=[...document.querySelectorAll('.seg button')];
  const CAP=['Six-step: blocks of current, two phases at a time. Torque dips at each switch.','Sinusoidal: smooth sine currents in all three phases. Torque is almost flat.','FOC: the same smooth currents, controlled as Iq (torque) and Id (flux) that turn with the rotor.'];
  let m=0;btns.forEach(b=>b.addEventListener('click',()=>{m=+b.dataset.m;btns.forEach(x=>x.classList.toggle('on',x===b));cap.textContent=CAP[m]}));
  const col=['#c9772f','#3d7fc0','#3f9a57'];
  const blk=(d)=>{d=((d%360)+360)%360;if(d>=30&&d<=150)return 1;if(d>=210&&d<=330)return -1;return 0};
  const cur=(d,p)=>m===0?blk(d-p*120):Math.sin((d-p*120)*Math.PI/180);
  const tq=(d)=>m===0?1-0.16*Math.pow(Math.abs(Math.cos(((d-30)%60)*Math.PI/60)),6):m===1?1-0.02*Math.cos(6*d*Math.PI/180):1;
  live(cv,(T)=>{const X0=70,X1=m===2?700:930,sw=X1-X0,now=(T*90)%720;g.clearRect(0,0,960,420);
    g.font='500 13px Geist, sans-serif';g.fillStyle='#4a4944';g.textAlign='left';g.textBaseline='middle';g.fillText('Phase currents',X0,26);g.fillText('Torque',X0,262);
    g.strokeStyle='rgba(26,26,24,.15)';g.lineWidth=1;g.beginPath();g.moveTo(X0,140);g.lineTo(X1,140);g.moveTo(X0,360);g.lineTo(X1,360);g.stroke();
    for(let p=0;p<3;p++){g.strokeStyle=col[p];g.lineWidth=2.4;g.beginPath();for(let k=0;k<=sw;k++){const d=k/sw*720,y=140-cur(d,p)*80;k?g.lineTo(X0+k,y):g.moveTo(X0+k,y)}g.stroke();}
    g.strokeStyle='#1a1a18';g.lineWidth=2.4;g.beginPath();for(let k=0;k<=sw;k++){const d=k/sw*720,y=360-tq(d)*70;k?g.lineTo(X0+k,y):g.moveTo(X0+k,y)}g.stroke();
    const xc=X0+now/720*sw;g.strokeStyle='rgba(26,26,24,.5)';g.lineWidth=1.2;g.beginPath();g.moveTo(xc,40);g.lineTo(xc,375);g.stroke();
    ['A','B','C'].forEach((n,p)=>{g.fillStyle=col[p];g.fillRect(X0+120+p*54,20,12,12);g.fillStyle='#4a4944';g.fillText(n,X0+138+p*54,26)});
    if(m===2){const cx=835,cy=200,r=90,a=now*Math.PI/180;
      g.strokeStyle='rgba(26,26,24,.18)';g.lineWidth=1;g.beginPath();g.arc(cx,cy,r,0,Math.PI*2);g.stroke();
      const ax=(ang,len,c,w,lab)=>{const x=cx+Math.cos(ang)*len,y=cy+Math.sin(ang)*len;g.strokeStyle=c;g.lineWidth=w;g.beginPath();g.moveTo(cx,cy);g.lineTo(x,y);g.stroke();g.fillStyle=c;g.font='600 13px Geist, sans-serif';g.textAlign='center';g.fillText(lab,cx+Math.cos(ang)*(len+18),cy+Math.sin(ang)*(len+18))};
      ax(-a,r,'rgba(26,26,24,.45)',1.5,'d');ax(-a-Math.PI/2,r,'rgba(26,26,24,.45)',1.5,'q');ax(-a-Math.PI/2,r*0.75,'#3d7fc0',4,'Iq');
      g.font='400 12.5px Geist, sans-serif';g.fillStyle='#77756d';g.textAlign='center';g.fillText('d-q axes turn with the rotor',cx,cy+r+34);g.fillText('Id = 0, Iq sets the torque',cx,cy+r+52);}
  });
}
{ // chapter 5: PWM slider
  const r=document.getElementById('duty'),o=document.getElementById('dutyo'),w=document.getElementById('pwmw'),a=document.getElementById('pwma'),l=document.getElementById('pwml'),svg=document.getElementById('pwmsvg');
  let off=0,on=false;new IntersectionObserver(es=>{on=es[0].isIntersecting;if(on)requestAnimationFrame(tick)}).observe(svg);
  function draw(){const D=r.value/100,P=96,x0=30,x1=700,hi=34,lo=180;let d=`M${x0} ${lo}`;
    for(let x=x0-((off%P)+P);x<x1;x+=P){const a1=Math.max(x0,x),a2=Math.min(x1,x+D*P),b2=Math.min(x1,x+P);
      if(a2>a1){d+=` L${a1} ${lo} L${a1} ${hi} L${a2} ${hi} L${a2} ${lo}`}if(b2>a2)d+=` L${b2} ${lo}`}
    w.setAttribute('d',d);const y=lo-D*(lo-hi);a.setAttribute('y1',y);a.setAttribute('y2',y);l.setAttribute('y',y-8);
    o.textContent=`${Math.round(D*100)}% · ${(D*24).toFixed(1)} V of 24 V`;}
  function tick(){if(!on)return;if(!REDUCE)off+=0.6;draw();if(!REDUCE)requestAnimationFrame(tick)}
  r.addEventListener('input',draw);draw();
}
{ // chapter 6: back-EMF, comparator and switching moments
  const cv=document.getElementById('bemfc'),cap=document.getElementById('bemfcap'),g=cv.getContext('2d');
  const X0=80,X1=930,Wd=X1-X0,rowY={A:70,B:170,C:270},amp=34,phs={A:0,B:120,C:240},col={A:'#c9772f',B:'#3d7fc0',C:'#3f9a57'};
  const f=(x)=>{x=((x%360)+360)%360;if(x<30)return x/30;if(x<=150)return 1;if(x<210)return (180-x)/30;if(x<=330)return -1;return (x-360)/30};
  const slope=(x)=>{x=((x%360)+360)%360;return x<=30||x>=330||(x>=150&&x<=210)};
  const X=(d)=>X0+d/360*Wd;let lastTxt='';
  live(cv,(T)=>{const cur=(T*55)%360;g.clearRect(0,0,960,470);
    g.font='500 14px Geist, sans-serif';g.textAlign='left';g.textBaseline='middle';
    for(let z=0;z<360;z+=60){g.strokeStyle='rgba(26,26,24,.10)';g.lineWidth=1;g.setLineDash([3,5]);g.beginPath();g.moveTo(X(z),30);g.lineTo(X(z),420);g.stroke();
      g.strokeStyle='rgba(201,119,47,.5)';g.setLineDash([6,5]);g.beginPath();g.moveTo(X(z+30),30);g.lineTo(X(z+30),420);g.stroke();}
    g.setLineDash([]);
    for(const p of ['A','B','C']){const y0=rowY[p];g.strokeStyle='rgba(26,26,24,.18)';g.beginPath();g.moveTo(X0,y0);g.lineTo(X1,y0);g.stroke();
      g.fillStyle='#4a4944';g.fillText(p,30,y0);
      g.lineWidth=9;g.strokeStyle=col[p]+'44';g.beginPath();let pen=false;
      for(let d=0;d<=360;d+=1){const v=f(d-phs[p]),sx=X(d),sy=y0-v*amp;if(slope(d-phs[p])){if(!pen){g.moveTo(sx,sy);pen=true}else g.lineTo(sx,sy)}else pen=false}g.stroke();
      g.lineWidth=2.4;g.strokeStyle=col[p];g.beginPath();for(let d=0;d<=360;d+=1){const sx=X(d),sy=y0-f(d-phs[p])*amp;d?g.lineTo(sx,sy):g.moveTo(sx,sy)}g.stroke();}
    // comparator output for whichever phase is floating
    const fp=['A','B','C'].find(p=>slope(cur-phs[p]));
    g.fillStyle='#4a4944';g.fillText('Comparator',X0-70,372-26);
    g.lineWidth=2.4;g.strokeStyle='#1a1a18';g.beginPath();
    for(let d=0;d<=360;d+=1){const q=['A','B','C'].find(p=>slope(d-phs[p]));const hiV=f(d-phs[q])>0;const y=hiV?352:392;d?g.lineTo(X(d),y):g.moveTo(X(d),y)}g.stroke();
    // cursor
    g.strokeStyle='#1a1a18';g.lineWidth=1.4;g.beginPath();g.moveTo(X(cur),24);g.lineTo(X(cur),410);g.stroke();
    const y=rowY[fp]-f(cur-phs[fp])*amp;g.fillStyle=col[fp];g.beginPath();g.arc(X(cur),y,7,0,Math.PI*2);g.fill();
    g.font='500 12.5px Geist, sans-serif';g.fillStyle='#77756d';g.textAlign='left';g.fillText('· · zero crossings      — — switch 30° later',X0,446);
    const zc=Math.floor((cur+30)/60)*60%360,before=(((cur-zc)%360)+360)%360;const txt=`Phase ${fp} floating. ${before<180&&((cur-zc+360)%360)<30?'Zero crossing passed, switching in '+Math.round(30-((cur-zc+360)%360))+'°':'Waiting for its zero crossing'}.`;
    if(txt!==lastTxt){lastTxt=txt;cap.textContent=txt}});
}
{ // videos play only while on screen
}
