// ESC configurator for Flux 3D V1, by Harshal Gawande and Arnav Patil.
// On the real board the ESP32 serves this page over its own Wi-Fi and talks to it over a WebSocket.
// On the portfolio site, js/pages/configurator-sim.js loads first and replaces WebSocket with a simulator,
// so nothing here connects to anything. Used only by configurator.html.
"use strict";
const $=id=>document.getElementById(id);
const S={ws:null,state:"disconnected",pend:[],schema:[],vals:{},edits:{},rowMsg:{},tele:null,hello:null,ft:[],help:[],
  ramDirty:false,rx:0,err:0,rtt:null,hist:{rpm:[],vbus:[],ipk:[],duty:[]},cliHist:[],cliPos:0,phase:"a",lastPing:0,seq:0};
const DIP=[["000",0,"RUN","yes","Runs the saved configuration (six-step or FOC per run_mode); auto-start needs a saved configuration"],
 ["100",1,"CONFIG","tests","Configurator: write and save settings, run the Testing tab"],
 ["010",2,"OPENLOOP_TEST","yes","Open-loop power-stage test, stops itself after 5 s"],
 ["110",3,"BEMF_TEST","no","Counts comparator edges while you turn the motor by hand"],
 ["001",4,"ENCODER_TEST","no","AS5600 health and angle"],
 ["101",5,"FOC_ENCODER","yes","Voltage-mode FOC for development"],
 ["011",6,"SELFTEST","no","Board checks and gate scope test"],
 ["111",7,"SAFE","no","Outputs locked off; read status, faults and logs"]];

/* ---------------- connection & request queue ---------------- */
function setLink(st){S.state=st;const m={disconnected:["","Disconnected"],connecting:["info","Connecting…"],connected:["acc","Connected"],
  loaded:["ok","Connected · config loaded"],error:["err","Communication error"]}[st]||["",st];
  $("d-link").className="dot "+m[0];$("t-link").textContent=m[1];$("btn-conn").textContent=(st==="disconnected"||st==="error")?"Connect":"Disconnect";}
function connect(){
  if(S.ws){try{S.ws.close()}catch(e){}S.ws=null;}
  const u=$("url").value.trim();setLink("connecting");logLine("Connecting to "+u,"t");
  let ws;try{ws=new WebSocket(u)}catch(e){setLink("error");logLine("Bad address: "+e.message,"e");return}
  S.ws=ws;
  ws.onopen=async()=>{setLink("connected");logLine("Connected","t");
    try{S.hello=await send("hello");$("fwver").textContent=S.hello.fw+" v"+S.hello.ver+" · protocol "+S.hello.proto;$("f-fw").textContent="Firmware "+S.hello.ver+" ("+S.hello.build+")";
      if(S.hello.proto!==2)banner("set-banner","warn","This page speaks protocol 2; the controller reports protocol "+S.hello.proto+".");
      const sc=await send("schema");S.schema=sc.schema;await readValues();
      const ft=await send("faults table");S.ft=ft.fault_table;renderFaultTable();
      const h=await send("help");S.help=h.help;await refreshTests();setLink("loaded");renderSettings();
    }catch(e){logLine("Initial load failed: "+e,"e");setLink("error")}};
  ws.onclose=()=>{S.pend.forEach(p=>p.rej("disconnected"));S.pend=[];if(S.state!=="error")setLink("disconnected");logLine("Disconnected","w");S.ws=null;};
  ws.onerror=()=>{setLink("error")};
  ws.onmessage=ev=>{S.rx++;let d;try{d=JSON.parse(ev.data)}catch(e){S.err++;return}
    if(d.tele){onTele(d.tele);return}
    if(d.ev){logLine(d.ev.m,/fault|FAULT|E-STOP|lost/.test(d.ev.m)?"e":"",d.ev.t);return}
    const i=S.pend.findIndex(x=>x.id===d.id);if(i<0)return;const p=S.pend.splice(i,1)[0];clearTimeout(p.to);if(d.pong!==undefined){S.rtt=Math.round(performance.now()-p.t0)}
    if(d.ok===false)S.err++;p.res(d);
    updFooter();};
}
function send(line,timeout=6000){return new Promise((res,rej)=>{
  if(!S.ws||S.ws.readyState!==1){rej("not connected");return}
  const p={res,rej,t0:performance.now(),id:++S.seq};p.to=setTimeout(()=>{const i=S.pend.indexOf(p);if(i>=0)S.pend.splice(i,1);S.err++;setLink("error");rej("no reply to '"+line+"'")},timeout);
  S.pend.push(p);S.ws.send("#"+p.id+" "+line);});}
async function cmd(line,okMsg){try{const r=await send(line);if(r.ok===false){toast(r.err,"e");return r}if(okMsg)toast(okMsg,"ok");return r}catch(e){toast(String(e),"e");return null}}
setInterval(()=>{if(S.ws&&S.ws.readyState===1&&(S.state==="loaded"||S.state==="connected"))send("ping",4000).then(()=>{if(S.state==="error")setLink("loaded")}).catch(()=>{})},700);

/* ---------------- log strip & toasts ---------------- */
function logLine(m,cls,t){const b=$("logbar");const d=document.createElement("div");const ts=t!==undefined?(t/1000).toFixed(2)+"s":new Date().toLocaleTimeString();
  d.innerHTML='<span class="t">'+ts+'</span> <span class="'+(cls||"")+'"></span>';d.lastChild.textContent=m;b.appendChild(d);while(b.childNodes.length>300)b.removeChild(b.firstChild);b.scrollTop=b.scrollHeight;
  if(cls==="e"&&$("term"))termOut("[event] "+m,"err");}
function toast(m,k){logLine(m,k==="e"?"e":k==="w"?"w":"");if(k==="e")termOut(m,"err")}
$("logbar").onclick=()=>$("logbar").classList.toggle("collapsed");
function banner(id,k,html){$(id).innerHTML=html?'<div class="banner '+k+'">'+html+'</div>':""}

/* ---------------- telemetry ---------------- */
const fmt=(v,d=0)=>v===null||v===undefined||isNaN(v)?"—":Number(v).toFixed(d);
function onTele(t){S.tele=t;
  const motorOn=!["STOPPED","FAULT","ARMING"].includes(t.ms);
  $("t-mode").textContent=(t.pend?"Arming → "+t.pend:t.mode)+" · DIP "+dipStr(t.dip);$("d-mode").className="dot "+(t.mode==="CONFIG"?"acc":t.mode==="RUN"?"ok":"info");
  $("t-motor").textContent="Motor "+t.ms.replace("_"," ").toLowerCase();$("d-motor").className="dot "+(motorOn?"warn":"");
  $("t-cfg").textContent=t.cfg?(S.ramDirty||Object.keys(S.edits).length?"Unsaved changes":"Config saved"):"Not saved yet";
  $("d-cfg").className="dot "+(t.cfg?(S.ramDirty||Object.keys(S.edits).length?"warn":"ok"):"warn");
  $("t-fault").textContent=t.fault?("Fault "+t.fault+" "+t.fname):(t.warn.length?"Warning":"No faults");$("d-fault").className="dot "+(t.fault?"err":t.warn.length?"warn":"ok");
  // home
  const sixstep=["ALIGN","RAMP","CLOSED_LOOP","OPEN_LOOP","RESTART_WAIT"].includes(t.ms);
  $("h-rpm").firstChild.nodeValue=sixstep&&t.rpm?t.rpm:(motorOn?"0":"0");
  $("h-erpm").textContent=sixstep?t.erpm+" eRPM":"—";$("h-zcus").textContent=sixstep&&t.zc_us?t.zc_us+" µs":"—";
  const kv=S.vals.motor_kv,dv=t.duty;$("h-kvrpm").textContent=(kv&&t.vbus!==null&&sixstep)?"≤ "+Math.round(kv*t.vbus*dv/100)+" RPM":"—";
  $("h-duty").firstChild.nodeValue=sixstep?fmt(t.duty,1):"0";$("h-tgt").textContent=sixstep?fmt(t.tgt,1)+" %":"—";
  $("h-ms").textContent=t.ms;$("h-step").textContent=sixstep?t.step:"—";
  $("h-vbus").firstChild.nodeValue=t.vbus===null?"n/a":fmt(t.vbus,2);$("h-vlim").textContent=S.vals.vbus_min_v!==undefined?fmt(S.vals.vbus_min_v,1)+" – "+fmt(S.vals.vbus_max_v,1)+" V"+(S.vals.prot_vbus?"":" (off)"):"—";
  $("h-ipk").firstChild.nodeValue=t.isen_ok?fmt(t.ipk,1):"n/a";$("h-iabc").textContent=t.isen_ok?t.i.map(x=>fmt(x,2)).join(" / ")+" A":"sensor offset invalid";
  $("h-ilim").textContent=S.vals.i_limit_a!==undefined?fmt(S.vals.i_limit_a,1)+" A"+(S.vals.prot_i?"":" (off)"):"—";$("h-izero").textContent=t.izero.join(" / ")+" mV";
  $("h-zc").textContent=t.zc;$("h-zcg").textContent=t.zcg;$("h-zce").textContent=t.zce;$("h-zcl").textContent=t.zcl;$("h-rst").textContent=t.rst;$("h-bemf").textContent=t.bemf.join(" / ");
  $("h-enc").textContent=t.enc.ok?("OK, magnet "+(t.enc.mag?"OK":"problem")):"not read";$("h-deg").textContent=t.enc.ok?fmt(t.enc.deg,1)+"°":"—";
  $("h-th").textContent=t.ms.startsWith("FOC")?fmt(t.th,2)+" rad":"—";$("h-uq").textContent=fmt(t.uq,3);$("h-dir").textContent=t.dir?(t.dir>0?"+1":"-1")+" / "+fmt(t.off,3)+" rad":"not calibrated";
  $("h-mode").textContent=t.mode+" / "+dipStr(t.dip);$("h-up").textContent=fmtUp(t.up);$("h-loop").textContent=t.loop_us+" µs";$("h-rtt").textContent=S.rtt!==null?S.rtt+" ms":"—";
  ["l0","l1","l2"].forEach((id,i)=>$(id).classList.toggle("on",!!t.leds[i]));
  let fh="";if(t.fault){const f=S.ft.find(x=>x.code===t.fault);fh+='<div class="banner err" style="margin:0 0 6px"><b>'+t.fault+" "+t.fname+"</b>"+(f?"<br>"+esc(f.desc)+"<br><i>"+esc(f.recovery)+"</i>":"")+"</div>"}
  t.warn.forEach(w=>{const f=S.ft.find(x=>x.name===w);fh+='<div class="banner warn" style="margin:0 0 6px"><b>'+w+"</b>"+(f?" — "+esc(f.desc):"")+"</div>"});
  $("h-faults").innerHTML=fh||'<span class="badge b-ok">no faults</span>';
  if(t.fault||t.warn.length)$("h-faults").insertAdjacentHTML("beforeend",'<button id="h-clr" style="margin-top:6px">Clear faults</button>'),$("h-clr").onclick=()=>cmd("faults clear","Faults cleared");
  // run card
  const runMode=t.mode==="RUN"||t.mode==="FOC_ENCODER";$("run-start").disabled=!runMode||motorOn||!!t.fault;$("run-stop").disabled=!motorOn;
  $("thr").disabled=!(runMode&&sixstep);$("run-note").textContent=runMode?(t.cfg?"":"No saved configuration: auto-start is off until you save in CONFIG."):"Start/throttle work in RUN (000). In CONFIG use the Testing tab.";
  if(S.vals.max_duty_pct)$("thr").max=S.vals.max_duty_pct;
  // charts
  push("rpm",sixstep?t.rpm:0);push("vbus",t.vbus);push("ipk",t.isen_ok?t.ipk:null);push("duty",sixstep?t.duty:0);drawAll();
  // testing
  $("t-kind").textContent=t.test.k;const tb=$("t-state");tb.textContent=t.test.s;tb.className="badge "+({running:"b-run",passed:"b-ok",failed:"b-fail",stopped:"b-fail"}[t.test.s]||"b-idle");
  $("t-prog").style.width=t.test.dur?Math.min(100,100*t.test.el/t.test.dur)+"%":"0";$("t-time").textContent=(t.test.el/1000).toFixed(1)+" / "+(t.test.dur/1000).toFixed(1)+" s";
  $("cl-state").textContent=t.ms;$("cl-rpm").textContent=sixstep?t.rpm:"—";$("cl-zc").textContent=t.zc+" / "+t.zcg+" / "+t.zce;$("cl-rst").textContent=t.rst;
  $("foc-enc").textContent=t.enc.ok?(t.enc.mag?"AS5600 OK":"magnet problem"):"not read";$("foc-ang").textContent=t.enc.ok?fmt(t.enc.deg,1)+"° / "+fmt(t.th,2)+" rad":"—";
  $("foc-cal").textContent=t.ms==="FOC_RUN"?"done (dir "+t.dir+")":t.ms.startsWith("FOC")?t.ms.replace("FOC_","").toLowerCase()+"…":"—";
  $("dg-bemf").textContent=t.bemf.join(" / ");$("dg-rtt").textContent=S.rtt!==null?S.rtt+" ms":"—";
  $("ph-live").textContent=t.test.k==="phase"&&t.test.s==="running"?("Phase "+"ABC"[t.test.ph]+": "+(t.leds[1]?"HIGH half (PWM)":"LOW half (low side on)")):"";
  if(S._lastTest!==t.test.s&&S.ws){S._lastTest=t.test.s;refreshTests()}
  gate(t);updFooter();
}
function gate(t){const cfg=t.mode==="CONFIG",run=t.test.s==="running"||!["STOPPED","FAULT","ARMING"].includes(t.ms),fault=!!t.fault;
  const canTest=cfg&&!run&&!fault;["ol-start","cl-start","foc-start"].forEach(id=>$(id).disabled=!canTest);
  $("ph-start").disabled=!canTest||!$("ph-ok").checked;$("gt-start").disabled=!((cfg||t.mode==="SELFTEST")&&!run&&!fault);
  const bench=(cfg||t.mode==="SELFTEST")&&!run;["dg-self","dg-cal","dg-walk"].forEach(id=>$(id).disabled=!bench);
  document.querySelectorAll(".ledb").forEach(b=>b.disabled=!bench);$("dg-inj").disabled=!(cfg&&!run);
  $("t-stop").disabled=!run;$("t-reset").disabled=run;
  banner("test-banner",cfg?(fault?"err":""):"info",!cfg?"Tests run in CONFIG mode: set DIP to <b>100</b>. (Gate scope test and diagnostics also work in SELFTEST, 011.)":fault?"A fault is latched: clear it on the Home tab before testing.":"");
  const canWrite=cfg&&!run;["tb-write","tb-save","tb-load","tb-defaults","tb-import"].forEach(id=>$(id).disabled=!canWrite);
  $("tb-write").disabled=!canWrite||!Object.keys(S.edits).length;$("tb-save").disabled=!canWrite;
  banner("set-banner",canWrite?"":"warn",canWrite?"":(cfg?"The motor or a test is running: settings are read-only until it stops.":"Read-only: writing and saving need CONFIG mode (DIP <b>100</b>). You are in <b>"+t.mode+"</b>."));
  if(t.mode==="RUN"&&!t.cfg)banner("home-banner","warn","No configuration saved yet: RUN will not auto-start. Set DIP 100, adjust settings, press <b>Save to flash</b>.");else banner("home-banner","","");
  $("tb-status").textContent=Object.keys(S.edits).length?Object.keys(S.edits).length+" edited, not written":(S.ramDirty?"Written to RAM, not saved to flash":"Matches controller");
}
const dipStr=v=>[v&1,(v>>1)&1,(v>>2)&1].join("");
const fmtUp=ms=>{const s=Math.floor(ms/1000);return Math.floor(s/3600)+"h "+String(Math.floor(s/60)%60).padStart(2,"0")+"m "+String(s%60).padStart(2,"0")+"s"};
const esc=s=>String(s).replace(/[&<>"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));
function updFooter(){$("f-pk").textContent="Packets "+S.rx+" / errors "+S.err;$("f-rtt").textContent="RTT "+(S.rtt!==null?S.rtt+" ms":"—");if(S.tele)$("f-up").textContent="Uptime "+fmtUp(S.tele.up)}

/* ---------------- charts (no libraries: the ESP32 serves this page offline) ---------------- */
function push(k,v){const a=S.hist[k];a.push(v);if(a.length>150)a.shift()}
function drawAll(){draw("c-rpm",S.hist.rpm,"#ffbb00");draw("c-vbus",S.hist.vbus,"#4ea3ff");draw("c-ipk",S.hist.ipk,"#ff6b6b");draw("c-duty",S.hist.duty,"#37c27e")}
function draw(id,data,col){const c=$(id);if(!c.offsetParent)return;const w=c.width=c.clientWidth*devicePixelRatio,h=c.height=c.clientHeight*devicePixelRatio,g=c.getContext("2d");
  g.clearRect(0,0,w,h);const vals=data.filter(v=>v!==null&&v!==undefined);g.font=(11*devicePixelRatio)+"px system-ui";
  if(!vals.length){g.fillStyle="#777";g.fillText("not available",10*devicePixelRatio,20*devicePixelRatio);return}
  let mx=Math.max(...vals),mn=Math.min(0,...vals);if(mx===mn)mx=mn+1;mx*=1.1;
  g.strokeStyle="#2c2f33";g.lineWidth=1;for(let i=1;i<4;i++){const y=h*i/4;g.beginPath();g.moveTo(0,y);g.lineTo(w,y);g.stroke()}
  g.strokeStyle=col;g.lineWidth=2*devicePixelRatio;g.beginPath();let first=true;
  data.forEach((v,i)=>{if(v===null||v===undefined){first=true;return}const x=w*i/149,y=h-(v-mn)/(mx-mn)*h;first?g.moveTo(x,y):g.lineTo(x,y);first=false});g.stroke();
  g.fillStyle="#bbb";g.fillText(fmt(mx,mx<10?1:0),4*devicePixelRatio,12*devicePixelRatio);g.fillText("last "+fmt(vals[vals.length-1],1),w-90*devicePixelRatio,12*devicePixelRatio);}
window.addEventListener("resize",drawAll);

/* ---------------- settings ---------------- */
async function readValues(){const v=await send("get");S.vals=v.values;S.edits={};renderSettings();return v}
const GROUP_NOTE={Run:"What DIP 000 does with the saved configuration.",Motor:"4120 / 580 KV starting values. Duty sets current: raise it in small steps.",
 PWM:"Switching frequency and dead times.",Startup:"Align and open-loop ramp before back-EMF takes over.",BEMF:"Sensorless zero-cross detection and timing.",
 FOC:"Voltage-mode FOC (no current loop).",Limits:"Bus-voltage and current protection, sensor scaling.",Testing:"Limits for the Testing tab.",Board:"LEDs, Wi-Fi, telemetry."};
function renderSettings(){if(!S.schema.length)return;const groups={};S.schema.forEach(p=>(groups[p.group]=groups[p.group]||[]).push(p));let h="";
  for(const g in groups){h+='<h2>'+g+' <span class="dim small" style="font-weight:400">'+(GROUP_NOTE[g]||"")+'</span></h2><table class="ptable"><thead><tr><th style="width:22%">Parameter</th><th>Controller</th><th>New value</th><th>Range · default</th><th>Description</th></tr></thead><tbody>';
    groups[g].forEach(p=>{const cur=S.vals[p.key],ed=S.edits[p.key],val=ed!==undefined?ed:cur,m=S.rowMsg[p.key];
      const badges=(p.danger?'<span class="badge b-danger">danger</span>':"")+(p.unverified?'<span class="badge b-unv">unverified</span>':"")+(p.reboot?'<span class="badge b-reboot">reboot</span>':"");
      let inp;if(p.type==="bool")inp='<label class="switch"><input type="checkbox" data-k="'+p.key+'"'+(val?" checked":"")+'><span></span></label>';
      else if(p.key==="run_mode")inp='<select data-k="run_mode"><option value="0"'+(val==0?" selected":"")+'>0 · six-step sensorless</option><option value="1"'+(val==1?" selected":"")+'>1 · encoder FOC</option></select>';
      else inp='<input type="number" data-k="'+p.key+'" min="'+p.min+'" max="'+p.max+'" step="'+p.step+'" value="'+val+'">';
      const rng=p.type==="bool"?"0 / 1 · "+p.def:p.min+" – "+p.max+" "+esc(p.unit)+" · "+p.def;
      h+='<tr class="'+(m&&m.bad?"bad":m&&m.mismatch?"mismatch":ed!==undefined?"dirty":"")+'"><td><b>'+esc(p.label)+'</b>'+badges+'<div class="key">'+p.key+'</div></td><td class="mono">'+(cur===undefined?"—":(p.type==="bool"?(cur?"on":"off"):cur+" "+esc(p.unit)))+'</td><td>'+inp+' <span class="dim small">'+esc(p.unit)+'</span>'+(m&&m.text?'<div class="msg">'+esc(m.text)+'</div>':"")+'</td><td class="small dim">'+rng+'</td><td class="help">'+esc(p.help)+'</td></tr>';});
    h+="</tbody></table>";}
  $("ptables").innerHTML=h;
  $("ptables").querySelectorAll("[data-k]").forEach(el=>el.onchange=el.oninput=()=>onEdit(el));
  if(S.tele)gate(S.tele);}
function onEdit(el){const k=el.dataset.k,p=S.schema.find(x=>x.key===k);let v=el.type==="checkbox"?(el.checked?1:0):Number(el.value);
  const err=validate(p,v);delete S.rowMsg[k];
  if(v===S.vals[k])delete S.edits[k];else S.edits[k]=v;
  if(err)S.rowMsg[k]={bad:true,text:err};
  const tr=el.closest("tr");tr.className=err?"bad":(S.edits[k]!==undefined?"dirty":"");let msg=tr.querySelector(".msg");if(err){if(!msg){msg=document.createElement("div");msg.className="msg";el.parentNode.appendChild(msg)}msg.textContent=err}else if(msg)msg.remove();
  if(S.tele)gate(S.tele);}
function validate(p,v){if(isNaN(v))return"not a number";if(v<p.min-1e-9||v>p.max+1e-9)return"outside "+p.min+" – "+p.max;
  if(p.type!=="float"&&Math.abs(v-Math.round(v))>1e-6)return"must be a whole number";
  const x=Object.assign({},S.vals,S.edits);
  const rules=[[x.max_duty_pct<x.motor_duty_pct,"Max duty must be ≥ Run duty"],[x.max_duty_pct<x.start_duty_pct,"Max duty must be ≥ Start duty"],[x.ramp_end_us>=x.ramp_start_us,"Ramp end period must be shorter than ramp start"],
   [x.zc_min_us>=x.zc_max_us,"Min ZC period must be below Max"],[x.vbus_min_v>=x.vbus_max_v,"Min bus voltage must be below Max"],[x.foc_uq_default>x.foc_uq_max,"Default Uq must not exceed Max Uq"],[x.blank_us*2>=x.ramp_end_us,"Blanking must be under half the ramp end period"]];
  for(const[c,m]of rules)if(c)return m+" (check related values)";return null}
async function writeParams(){const keys=Object.keys(S.edits);if(!keys.length)return;
  if(keys.some(k=>S.rowMsg[k]&&S.rowMsg[k].bad)){toast("Fix the highlighted values first","e");return}
  let okN=0,badN=0,reboot=false;
  for(const k of keys){const r=await cmd("set "+k+" "+S.edits[k]);if(r&&r.ok){okN++;S.vals[k]=r.value;if(r.reboot)reboot=true;delete S.edits[k];delete S.rowMsg[k]}else{badN++;S.rowMsg[k]={bad:true,text:"controller refused: "+(r?r.err:"no reply")}}}
  const rb=await send("get");let mism=0;for(const k of keys){if(S.rowMsg[k]&&S.rowMsg[k].bad)continue;if(Math.abs(rb.values[k]-S.vals[k])>1e-6){mism++;S.rowMsg[k]={mismatch:true,text:"read-back differs: "+rb.values[k]}}}
  S.vals=rb.values;S.ramDirty=S.ramDirty||okN>0;renderSettings();
  toast("Write: "+okN+" accepted"+(badN?", "+badN+" refused":"")+(mism?", "+mism+" read-back mismatch":"")+(reboot?" — reboot needed for some values":"")+". Not saved to flash yet.",badN||mism?"e":"ok");}
async function saveFlash(){if(Object.keys(S.edits).length&&!confirm("You have edits that are not written yet. Save only what the controller has now?"))return;
  const r=await cmd("save");if(r&&r.ok){S.ramDirty=false;toast("Saved to flash: "+r.saved+" value(s) changed, read-back "+(r.verified?"OK":"FAILED"),r.verified?"ok":"e");await readValues()}}
function download(name,obj){const a=document.createElement("a");a.href=URL.createObjectURL(new Blob([typeof obj==="string"?obj:JSON.stringify(obj,null,2)],{type:"application/json"}));a.download=name;document.body.appendChild(a);a.click();setTimeout(()=>{URL.revokeObjectURL(a.href);a.remove()},500)}
const stamp=()=>new Date().toISOString().replace(/[:T]/g,"-").slice(0,19);
async function exportCfg(){const v=await send("get");download("bldc_esc_config_"+stamp()+".json",{fw:S.hello&&S.hello.ver,exported:new Date().toISOString(),values:v.values})}
function importCfg(){$("importfile").value="";$("importfile").click()}
$("importfile").onchange=async e=>{const f=e.target.files[0];if(!f)return;let j;try{j=JSON.parse(await f.text())}catch(x){toast("Not a JSON file","e");return}
  const vals=j.values||j;let n=0;for(const k in vals){const p=S.schema.find(x=>x.key===k);if(!p)continue;if(vals[k]!==S.vals[k]){S.edits[k]=vals[k];n++}}
  renderSettings();showTab("settings");toast("Imported "+f.name+": "+n+" value(s) differ. Review them, then Write parameters and Save to flash.","ok");termOut("config import: "+n+" value(s) loaded into Settings as edits","ok")};
$("tb-write").onclick=writeParams;$("tb-save").onclick=saveFlash;$("tb-export").onclick=exportCfg;$("tb-import").onclick=importCfg;
$("tb-revert").onclick=()=>{S.edits={};S.rowMsg={};renderSettings()};$("tb-reload").onclick=()=>readValues().then(()=>toast("Values read from controller","ok"));
$("tb-load").onclick=async()=>{const r=await cmd("load","Loaded saved values from flash");if(r&&r.ok){S.ramDirty=false;readValues()}};
$("tb-defaults").onclick=async()=>{if(!confirm("Load firmware defaults into RAM? (Save to flash to keep them.)"))return;const r=await cmd("defaults","Defaults loaded into RAM — not saved");if(r&&r.ok){S.ramDirty=true;readValues()}};

/* ---------------- testing ---------------- */
document.querySelectorAll("#ph-seg button").forEach(b=>b.onclick=()=>{S.phase=b.dataset.p;document.querySelectorAll("#ph-seg button").forEach(x=>x.classList.toggle("on",x===b))});
$("ph-hz").oninput=()=>$("ph-hz-v").textContent=Number($("ph-hz").value).toFixed(1)+" Hz";
$("ph-ok").onchange=()=>S.tele&&gate(S.tele);
$("ph-start").onclick=()=>cmd("test phase "+S.phase+" "+$("ph-hz").value+" "+$("ph-duty").value+" confirm "+$("ph-ms").value,"Phase "+S.phase.toUpperCase()+" test started");
$("ol-start").onclick=()=>cmd("test openloop "+$("ol-duty").value+" "+$("ol-ms").value,"Open-loop test started");
$("cl-start").onclick=()=>cmd("test closedloop "+$("cl-duty").value+" "+$("cl-ms").value,"Closed-loop test started");
$("foc-start").onclick=()=>cmd("test foc "+$("foc-ms").value,"FOC test started");
$("foc-uq").oninput=()=>{$("foc-uq-v").textContent=Number($("foc-uq").value).toFixed(2);clearTimeout(S._uq);S._uq=setTimeout(()=>{if(S.tele&&S.tele.ms==="FOC_RUN")cmd("uq "+$("foc-uq").value)},150)};
$("gt-start").onclick=()=>cmd("test gate "+$("gt-duty").value+" "+$("gt-ms").value,"Gate test started");
$("t-stop").onclick=()=>cmd("test stop","Test stopped");$("t-reset").onclick=()=>cmd("test reset").then(refreshTests);
$("dg-self").onclick=async()=>{const r=await cmd("selftest");if(r&&r.selftest)$("st-body").innerHTML=r.selftest.map(c=>'<tr><td>'+esc(c.name)+'</td><td><span class="badge '+(c.result==="pass"?"b-ok":c.result==="fail"?"b-fail":"b-run")+'">'+c.result+'</span></td><td class="mono small">'+esc(c.detail)+'</td></tr>').join("")};
$("dg-cal").onclick=()=>cmd("isen cal").then(r=>r&&r.ok&&toast("Current-sense zero "+(r.valid?"OK":"OUT OF RANGE"),r.valid?"ok":"e"));
$("dg-walk").onclick=()=>cmd("ledtest","LED walk done");
document.querySelectorAll(".ledb").forEach(b=>b.onclick=()=>{const i={red:0,bemf:1,enc:2}[b.dataset.l];const on=S.tele&&S.tele.leds[i]?0:1;cmd("led "+b.dataset.l+" "+on)});
$("dg-inj").onclick=()=>cmd("faults inject 1","Test fault injected (software only)");$("dg-clr").onclick=()=>cmd("faults clear","Faults cleared");
async function refreshTests(){try{const r=await send("test status");const h=r.test.history;
  $("th-body").innerHTML=h.length?h.map(x=>'<tr><td class="mono small">'+fmtUp(x.t)+'</td><td>'+x.k+(x.k==="phase"?" "+"ABC"[x.ph]:"")+'</td><td><span class="badge '+(x.s==="passed"?"b-ok":"b-fail")+'">'+x.s+'</span></td><td class="mono">'+(x.ran/1000).toFixed(1)+' s</td><td class="small">'+esc(x.res)+'</td></tr>').join(""):'<tr><td colspan="5" class="na">No tests yet.</td></tr>'}catch(e){}}

/* ---------------- home run control ---------------- */
$("run-start").onclick=()=>cmd("motor start","Motor start requested");$("run-stop").onclick=()=>cmd("motor stop","Motor stopped");
$("thr").oninput=()=>{$("thr-v").textContent=$("thr").value+" %";clearTimeout(S._thr);S._thr=setTimeout(()=>cmd("throttle "+$("thr").value),120)};
$("estop").onclick=()=>{if(S.ws&&S.ws.readyState===1){S.ws.send("estop");logLine("E-STOP sent","e")}else toast("Not connected: E-STOP could not be sent. Remove power.","e")};

/* ---------------- CLI ---------------- */
function termOut(text,cls){const t=$("term");const d=document.createElement("div");if(cls)d.className=cls;d.textContent=text;t.appendChild(d);while(t.childNodes.length>800)t.removeChild(t.firstChild);t.scrollTop=t.scrollHeight}
function pretty(o){delete o.id;
  if(o.test){const t=o.test;let s="test "+t.k+": "+t.s+"  "+(t.el/1000).toFixed(1)+" / "+(t.dur/1000).toFixed(1)+" s";if(t.history)s+="\n"+(t.history.length?t.history.map(h=>"  "+fmtUp(h.t)+"  "+h.k.padEnd(10)+h.s.padEnd(8)+(h.ran/1000).toFixed(1)+" s  "+h.res).join("\n"):"  (no history)");return s}
  if(o.faults){const f=o.faults;return"active: "+f.active+" "+f.name+(f.active?" - "+f.desc:"")+"\nwarnings: "+(f.warn.join(", ")||"none")+"\nlog:\n"+(f.log.map(e=>"  "+fmtUp(e.t)+"  "+e.code+" "+e.name+" ("+e.detail+")").join("\n")||"  (empty)")}
  if(o.selftest)return o.selftest.map(c=>c.result.toUpperCase().padEnd(6)+c.name.padEnd(16)+c.detail).join("\n");
  if(o.fault_table)return o.fault_table.map(f=>String(f.code).padEnd(4)+f.name.padEnd(16)+f.sev.padEnd(9)+f.desc).join("\n");
  if(o.help)return o.help.map(h=>h.cmd.padEnd(48)+h.use+"   ["+h.when+"]").join("\n");
  if(o.values)return Object.entries(o.values).map(([k,v])=>k.padEnd(18)+v).join("\n");
  if(o.diff)return Object.keys(o.diff).length?Object.entries(o.diff).map(([k,v])=>"set "+k+" "+v).join("\n"):"(all values are defaults)";
  if(o.status)return Object.entries(o.status).map(([k,v])=>k.padEnd(9)+JSON.stringify(v)).join("\n");
  if(o.ok===false)return"error: "+o.err;return JSON.stringify(o)}
async function runCli(line){line=line.trim();if(!line)return;S.cliHist.push(line);S.cliPos=S.cliHist.length;termOut("> "+line,"in");
  const l=line.toLowerCase();
  if(l==="clear"){$("term").innerHTML="";return}
  if(l==="config export"){await exportCfg();termOut("configuration downloaded","ok");return}
  if(l==="config import"){importCfg();return}
  if(l==="log"||l==="generate log"){try{const r=await send("log",10000);download("bldc_esc_log_"+stamp()+".json",r.log);termOut("debug log saved to Downloads ("+r.log.events.length+" events, "+r.log.faults.length+" faults)","ok")}catch(e){termOut(String(e),"err")}return}
  if(l==="configuration"){try{const r=await send("get");termOut(pretty(r));const d=await send("diff");termOut("\nchanged from defaults:\n"+pretty(d),"dim");download("bldc_esc_config_"+stamp()+".json",{fw:S.hello&&S.hello.ver,exported:new Date().toISOString(),values:r.values});termOut("configuration also downloaded as a file","ok")}catch(e){termOut(String(e),"err")}return}
  try{const r=await send(line,12000);termOut(pretty(r),r.ok===false?"err":"");if(/^(set|load|defaults|save)\b/.test(l)&&r.ok){if(/^set/.test(l))S.ramDirty=true;if(/^save/.test(l))S.ramDirty=false;readValues()}}catch(e){termOut(String(e),"err")}}
$("cli-send").onclick=()=>{runCli($("cli").value);$("cli").value=""};
$("cli").onkeydown=e=>{if(e.key==="Enter"){runCli($("cli").value);$("cli").value=""}
  else if(e.key==="ArrowUp"){if(S.cliPos>0)$("cli").value=S.cliHist[--S.cliPos];e.preventDefault()}
  else if(e.key==="ArrowDown"){S.cliPos=Math.min(S.cliHist.length,S.cliPos+1);$("cli").value=S.cliHist[S.cliPos]||"";e.preventDefault()}
  else if(e.key==="Tab"){e.preventDefault();const v=$("cli").value;const words=["help","hello","status","uptime","schema","get","diff","save","load","defaults","reboot","motor start","motor stop","motor status","throttle ","uq ","estop","faults","faults clear","faults table","test openloop","test closedloop","test foc","test phase a 1 50 confirm","test gate 10","test stop","test status","test reset","selftest","ledtest","led red 1","isen cal","log","generate log","configuration","config export","config import","clear"].concat(S.schema.map(p=>"set "+p.key+" "));
    const m=words.filter(w=>w.startsWith(v));if(m.length===1)$("cli").value=m[0];else if(m.length)termOut(m.join("   "),"dim")}};
termOut("BLDC ESC CLI — type help","dim");

/* ---------------- features ---------------- */
function renderDip(){const cur=S.tele?S.tele.dip:-1;$("dip-body").innerHTML=DIP.map(d=>'<tr class="'+(d[1]===cur?"cur":"")+'"><td class="mono">'+d[0]+'</td><td>'+d[1]+'</td><td><b>'+d[2]+'</b></td><td>'+d[3]+'</td><td>'+d[4]+'</td></tr>').join("")}
function renderFaultTable(){$("ft-body").innerHTML=S.ft.map(f=>'<tr><td class="mono">'+f.code+'</td><td><b>'+f.name+'</b></td><td>'+f.sev+'</td><td>'+esc(f.desc)+'</td><td class="small">'+esc(f.response)+'</td><td class="small">'+esc(f.recovery)+'</td></tr>').join("")}
setInterval(renderDip,1000);renderDip();

/* ---------------- tabs & start ---------------- */
function showTab(n){document.querySelectorAll("nav button").forEach(b=>b.classList.toggle("active",b.dataset.tab===n));document.querySelectorAll(".tab").forEach(s=>s.classList.toggle("active",s.id==="tab-"+n));
  $("toolbar").style.display=n==="settings"?"flex":"none";var mn=document.querySelector("main");if(mn)mn.scrollTop=0;var nv=document.querySelector("nav");if(nv&&window.scrollY>0){var top=nv.getBoundingClientRect().top+window.scrollY;if(window.scrollY>top)window.scrollTo(0,top)}if(n==="cli")$("cli").focus();setTimeout(drawAll,0)}
document.querySelectorAll("nav button").forEach(b=>b.onclick=()=>showTab(b.dataset.tab));
$("btn-conn").onclick=()=>{if(S.ws&&S.state!=="error"&&S.state!=="disconnected"){S.ws.close()}else connect()};
setLink("disconnected");
// On the real board the page connects to the board that served it; this demo connects to the simulator on load instead (see configurator-sim.js).
