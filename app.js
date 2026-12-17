{
/* ================= helpers ================= */
const $=s=>document.querySelector(s),$$=s=>[...document.querySelectorAll(s)];
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const LS={get(k,d){try{const v=localStorage.getItem(k);return v==null?d:JSON.parse(v)}catch(e){return d}},set(k,v){try{localStorage.setItem(k,JSON.stringify(v))}catch(e){}}};
const pad=n=>String(n).padStart(2,'0'),hm=m=>pad(Math.floor(m/60)%24)+':'+pad(m%60);
const dkey=(d=new Date())=>d.getFullYear()+'-'+pad(d.getMonth()+1)+'-'+pad(d.getDate());
const rid=()=>Math.random().toString(36).slice(2,9)+Date.now().toString(36);
const okId=id=>/^[A-Za-z0-9_-]+$/.test(id||'')||/^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/.test(id||'');
const imgSrc=id=>String(id).startsWith('data:')?id:'/_blob/'+id;
const guessLang=()=>{const n=(navigator.language||'').slice(0,2);return n==='ru'||n==='uk'?'ru':n==='de'?'de':'ar'};
let L=LS.get('fam-lang',guessLang());if(!['ar','ru','de'].includes(L))L='ar';
const t=k=>(I[L]&&I[L][k]!=null)?I[L][k]:(I.ar[k]!=null?I.ar[k]:k);
const tf=(k,...a)=>t(k).replace(/\{(\d)\}/g,(_,i)=>a[i]);
const LOC={ar:'ar-EG-u-nu-latn',ru:'ru-RU',de:'de-DE'};
const PALS={emerald:'#175c46',navy:'#1d3a5f',burgundy:'#6e2233',olive:'#4c5c1e',coffee:'#5d3a1e',muse:'#9c4a24'};
let PAL=LS.get('fam-palette','emerald');if(!PALS[PAL])PAL='emerald';
let MODE=LS.get('fam-mode','auto');if(!['auto','light','dark'].includes(MODE))MODE='auto';
function applyLook(){document.documentElement.dataset.palette=PAL;if(MODE==='auto')delete document.documentElement.dataset.theme;else document.documentElement.dataset.theme=MODE;const m=document.querySelector('meta[name=theme-color]');if(m)m.content=PALS[PAL];$$('[data-pal]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.pal===PAL));$$('[data-mode]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.mode===MODE));drawSky()}

const fmtD=(s,o={day:'numeric',month:'short',year:'numeric'})=>{if(!s)return'';const d=new Date(s+'T12:00');return isNaN(d)?s:new Intl.DateTimeFormat(LOC[L],o).format(d)};
const daysTo=s=>{const a=new Date(dkey()+'T12:00'),b=new Date(s+'T12:00');return Math.round((b-a)/864e5)};
const fmtEur=n=>new Intl.NumberFormat(LOC[L],{style:'currency',currency:'EUR'}).format(n||0);

/* ================= constants ================= */
const DEF={members:['عرفات','Yelyzaveta'],locs:[{id:'l1',name:'Lenting',lat:48.81,lon:11.46,tz:'Europe/Berlin',m:'mwl'}],memberLoc:{}};
const PRESETS=[['Lenting',48.81,11.46,'Europe/Berlin','mwl'],['Ingolstadt',48.766,11.426,'Europe/Berlin','mwl'],['Ottobrunn',48.064,11.665,'Europe/Berlin','mwl'],['München',48.137,11.575,'Europe/Berlin','mwl'],['مكة المكرمة',21.4225,39.8262,'Asia/Riyadh','uaq'],['المدينة المنورة',24.467,39.611,'Asia/Riyadh','uaq'],['جدة',21.543,39.172,'Asia/Riyadh','uaq'],['الرياض',24.7136,46.6753,'Asia/Riyadh','uaq'],['صنعاء',15.369,44.191,'Asia/Aden','mwl'],['عدن',12.785,45.019,'Asia/Aden','mwl'],['تعز',13.579,44.021,'Asia/Aden','mwl'],['إب',13.967,44.183,'Asia/Aden','mwl'],['Kyiv',50.45,30.523,'Europe/Kyiv','mwl'],['Kharkiv',49.993,36.231,'Europe/Kyiv','mwl']];
const TZS=['Europe/Berlin','Asia/Riyadh','Asia/Aden','Europe/Kyiv'];
const PK=['fajr','sunrise','dhuhr','asr','maghrib','isha'],FIVE=['fajr','dhuhr','asr','maghrib','isha'];
const COLS=['shop','tasks','appts','meds','mem','quran','dates','exp','rem'];
const CATS=['food','rent','bills','transport','phone','health','clothes','family','other'];
const S={settings:{...DEF},day:{meds:{},quran:{}},priv:[]};COLS.forEach(c=>S[c]=[]);
let UID=null,TT=null,privOn=false,DB=null,ASSETS=null,DESK=null,DL=null,live=false,today=dkey(),PT={};
let me=LS.get('fam-me',''),FLT=LS.get('fam-flt','all');
let R={p:true,pre:10,d:60,m:true,q:'',tp:'bell',to:'soft',voice:false,rec:'basit',fast:true,fastT:'21:00',rem:true,...LS.get('fam-rem',{})};

/* ================= prayer times ================= */
const rad=d=>d*Math.PI/180,deg=r=>r*180/Math.PI,fix=(a,b)=>{a=a-b*Math.floor(a/b);return a<0?a+b:a};
function julian(y,m,d){if(m<=2){y--;m+=12}const A=Math.floor(y/100),B=2-A+Math.floor(A/4);return Math.floor(365.25*(y+4716))+Math.floor(30.6001*(m+1))+d+B-1524.5}
function sunPos(jd){const D=jd-2451545,g=fix(357.529+0.98560028*D,360),q=fix(280.459+0.98564736*D,360),Lg=fix(q+1.915*Math.sin(rad(g))+0.020*Math.sin(rad(2*g)),360),e=23.439-0.00000036*D;const RA=fix(deg(Math.atan2(Math.cos(rad(e))*Math.sin(rad(Lg)),Math.cos(rad(Lg))))/15,24);return{decl:deg(Math.asin(Math.sin(rad(e))*Math.sin(rad(Lg)))),eqt:q/15-RA}}
function zparts(tz,d=new Date()){try{const o={};new Intl.DateTimeFormat('en-US',{timeZone:tz,hourCycle:'h23',year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',second:'2-digit'}).formatToParts(d).forEach(p=>o[p.type]=p.value);return{y:+o.year,mo:+o.month,d:+o.day,h:+o.hour%24,mi:+o.minute,s:+o.second}}catch(e){return{y:d.getFullYear(),mo:d.getMonth()+1,d:d.getDate(),h:d.getHours(),mi:d.getMinutes(),s:d.getSeconds()}}}
function tzOff(tz,y,mo,d){const g=Date.UTC(y,mo-1,d,12),p=zparts(tz,new Date(g));return(Date.UTC(p.y,p.mo-1,p.d,p.h,p.mi)-g)/3600000}
function hij(d){try{const o={};new Intl.DateTimeFormat('en-u-ca-islamic-umalqura-nu-latn',{day:'numeric',month:'numeric',year:'numeric'}).formatToParts(d).forEach(x=>o[x.type]=x.value);return{d:+o.day,m:+o.month,y:parseInt(o.year)}}catch(e){return null}}
function prayerTimes(y,mo,d,lat,lon,tz,meth){const uaq=meth==='uaq',fa=uaq?18.5:18,jd=julian(y,mo,d)-lon/(15*24);
const mid=t=>fix(12-sunPos(jd+t).eqt,24);
const ang=(a,t,ccw)=>{const dc=sunPos(jd+t).decl,n=mid(t),c=(-Math.sin(rad(a))-Math.sin(rad(dc))*Math.sin(rad(lat)))/(Math.cos(rad(dc))*Math.cos(rad(lat)));if(c<-1||c>1)return NaN;const T=deg(Math.acos(c))/15;return n+(ccw?-T:T)};
const asr=t=>{const dc=sunPos(jd+t).decl;return ang(-deg(Math.atan(1/(1+Math.tan(rad(Math.abs(lat-dc)))))),t)};
let x={fajr:5,sunrise:6,dhuhr:12,asr:13,maghrib:18,isha:18};
for(let i=0;i<2;i++){const f=k=>(x[k]||12)/24;x={fajr:ang(fa,f('fajr'),true),sunrise:ang(0.833,f('sunrise'),true),dhuhr:mid(f('dhuhr')),asr:asr(f('asr')),maghrib:ang(0.833,f('maghrib')),isha:uaq?0:ang(17,f('isha'))}}
for(const k in x)x[k]+=tz-lon/15;
if(uaq){const h=hij(new Date(Date.UTC(y,mo-1,d,12)));x.isha=x.maghrib+(h&&h.m===9?2:1.5)}
const night=24-(x.maghrib-x.sunrise);
if(isNaN(x.fajr)||x.sunrise-x.fajr>fa/60*night)x.fajr=x.sunrise-fa/60*night;
if(!uaq&&(isNaN(x.isha)||x.isha-x.maghrib>17/60*night))x.isha=x.maghrib+17/60*night;
const o={};for(const k in x)o[k]=Math.round(x[k]*60);return o}
const members=()=>(S.settings.members&&S.settings.members.length?S.settings.members:DEF.members).map(String);
const myName=()=>members().includes(me)?me:members()[0];
const locs=()=>Array.isArray(S.settings.locs)&&S.settings.locs.length?S.settings.locs:DEF.locs;
const locOf=m=>{const Ls=locs(),id=(S.settings.memberLoc||{})[m];return Ls.find(l=>l.id===id)||Ls[0]};
const myLoc=()=>locOf(myName());
function ptFor(l,off=0){const z=zparts(l.tz,new Date(Date.now()+off*864e5));return prayerTimes(z.y,z.mo,z.d,+l.lat,+l.lon,tzOff(l.tz,z.y,z.mo,z.d),l.m)}
const nowMin=()=>{const z=zparts(myLoc().tz);return z.h*60+z.mi};
function calcPT(){PT=ptFor(myLoc())}
function nextPrayer(){const nm=nowMin();for(const k of FIVE)if(PT[k]>nm)return{k,m:PT[k],tomorrow:false};return{k:'fajr',m:PT.fajr+1440,tomorrow:true}}

/* ================= storage ================= */
const ALL=c=>S[c].concat(S.priv.filter(x=>x.col===c));
const mine=x=>!x.who||x.who===myName();
function loadLocal(){const Lc=LS.get('fam-local',null);if(!Lc)return;if(Lc.settings)S.settings={...DEF,...Lc.settings};COLS.forEach(c=>S[c]=Array.isArray(Lc[c])?Lc[c]:[]);S.priv=Array.isArray(Lc.priv)?Lc.priv:[];S.day=normDay((Lc.days||{})[today])}
function saveLocal(){if(live)return;const Lc=LS.get('fam-local',{})||{};const days=Lc.days||{};days[today]=S.day;const keep=Object.keys(days).sort().slice(-14);const o={settings:S.settings,days:Object.fromEntries(keep.map(k=>[k,days[k]])),priv:S.priv};COLS.forEach(c=>o[c]=S[c]);LS.set('fam-local',o)}
function fail(e){const c=e&&e.code;toast(c==='invalid_argument'||c==='permission-denied'?t('errPerm'):c==='quota_exceeded'?t('errFull'):t('errSave'))}
async function add(col,o,priv){o.at=Date.now();if(priv){o.who=myName();if(live&&!UID){toast(t('errPriv'));return}}
if(live){try{if(priv)await DB.collection('data/users/'+UID).add({...o,col});else await DB.collection(col).add(o)}catch(e){fail(e)}}
else{o.id=rid();if(priv){o.col=col;o._p=1;S.priv.push(o)}else S[col].push(o);saveLocal();render()}}
async function upd(col,id,p){const pv=S.priv.find(x=>x.id===id);if(live){try{await DB.doc(pv?'data/users/'+UID+'/'+id:col+'/'+id).update(p)}catch(e){fail(e)}}else{const x=pv||S[col].find(i=>i.id===id);if(x)Object.assign(x,p);saveLocal();render()}}
async function del(col,id){const pv=S.priv.find(x=>x.id===id);if(live){try{await DB.doc(pv?'data/users/'+UID+'/'+id:col+'/'+id).delete()}catch(e){fail(e)}}else{if(pv)S.priv=S.priv.filter(i=>i.id!==id);else S[col]=S[col].filter(i=>i.id!==id);saveLocal();render()}}
let setQ=Promise.resolve(),dayQ=Promise.resolve();
function saveSettings(){calcPT();render();if(live){const b=JSON.parse(JSON.stringify(S.settings));setQ=setQ.then(()=>DB.doc('family/settings').set(b)).catch(fail)}else saveLocal()}
function saveDay(){render();if(live){const b=JSON.parse(JSON.stringify(S.day)),k=today;dayQ=dayQ.then(()=>DB.doc('days/'+k).set(b)).catch(fail)}else saveLocal()}
function normDay(d){return{...(d||{}),meds:{...(d&&d.meds||{})},quran:{...(d&&d.quran||{})}}}
let unDay=null;
function subDay(){if(unDay)unDay();unDay=DB.doc('days/'+today).onSnapshot(s=>{S.day=normDay(s.exists?s.data():null);render()},()=>{})}
function subPriv(){if(!live||!UID||privOn)return;privOn=true;DB.collection('data/users/'+UID).onSnapshot(s=>{S.priv=s.docs.map(d=>({...d.data(),id:d.id,_p:1}));render()},()=>{privOn=false})}
function goLive(){live=true;let ok=false;const tm=setTimeout(()=>{if(!ok)note('noData')},10000);
COLS.forEach(c=>DB.collection(c).onSnapshot(s=>{S[c]=s.docs.map(d=>({...d.data(),id:d.id}));if(!s.metadata.fromCache&&!ok){ok=true;clearTimeout(tm);note('')}render()},()=>{clearTimeout(tm);note('lost')}));
DB.doc('family/settings').onSnapshot(s=>{S.settings=JSON.parse(JSON.stringify({...DEF,...(s.exists?s.data():{})}));calcPT();render()},()=>{});
subDay();subPriv()}

/* ================= notify ================= */
let noteK='';function note(k){noteK=k;$('#note').textContent=k?t(k):''}
function toast(x){const d=document.createElement('div');d.className='toast';d.textContent=x;$('#toasts').appendChild(d);setTimeout(()=>d.remove(),7000)}
const TONES={soft:[[659,0],[784,.18]],bell:[[880,0,2.2],[1320,0,1.2]],rise:[[523,0],[659,.16],[784,.32],[1047,.48]],deep:[[392,0,1.6],[523,.45,1.6]],tri:[[988,0,.3],[988,.4,.3],[988,.8,.3]]};
let AC=null;function chime(kind){try{AC=AC||new (window.AudioContext||window.webkitAudioContext)();(TONES[kind]||TONES.soft).forEach(([f,o,d=.9])=>{const g=AC.createGain(),os=AC.createOscillator();os.frequency.value=f;os.connect(g);g.connect(AC.destination);const s=AC.currentTime+o;g.gain.setValueAtTime(.0001,s);g.gain.exponentialRampToValueAtTime(.3,s+.03);g.gain.exponentialRampToValueAtTime(.0001,s+d);os.start(s);os.stop(s+d+.05)})}catch(e){}}
function speak(x,lang){if(TT)TT.speak(String(x).replace(/[^\p{L}\p{N}\p{M}\s،,:.?!\-]/gu,'').slice(0,1900),{language:lang||L}).catch(()=>{})}
function notify(x,kind,tab){toast(x);chime(kind==='p'?R.tp:R.to);if(R.voice)setTimeout(()=>speak(x),kind==='p'?1600:900);if(DESK&&DESK.notification)DESK.notification.show({body:x.slice(0,300),tab:tab||'today'}).catch(()=>{})}
function paintPerm(){const el=$('#rPermSt');if(!el)return;let st='unsupported';try{if(DESK&&DESK.permissions&&DESK.permissions.state)st=DESK.permissions.state()}catch(e){}
const ios=/iPhone|iPad|iPod/.test(navigator.userAgent)&&!(matchMedia('(display-mode: standalone)').matches||navigator.standalone);
el.textContent=t(st==='granted'?'permOn':st==='denied'?'permDenied':st==='default'?'permDefault':'permUnsupported')+(st==='unsupported'&&ios?' '+t('permIOS'):'')}
function paintIcsExp(){const el=$('#icsExp');if(!el)return;const last=LS.get('fam-ics',null);if(!last||!(+last.at>0)){el.textContent='';return}
const exp=last.at+30*864e5,days=Math.ceil((exp-Date.now())/864e5);
el.textContent=days<=0?t('icsExpired'):days<=7?tf('icsExpSoon',days):tf('icsExpOk',fmtD(dkey(new Date(exp))))}

/* ================= icons / figures ================= */
const ICON_Q='<svg class="qi" viewBox="0 0 48 48" aria-hidden="true"><path d="M24 12c-5-4-12-4-18-2v28c6-2 13-2 18 2 5-4 12-4 18-2V10c-6-2-13-2-18 2z" fill="#178f62"/><path d="M24 12v28" stroke="#fff" stroke-width="2"/><path d="M10 15c4-1 8-1 11 1M10 20c4-1 8-1 11 1M27 16c3-2 7-2 11-1M27 21c3-2 7-2 11-1" stroke="#f3e7bd" stroke-width="1.6" fill="none"/><path d="M24 3l2.4 3.4L24 9.8l-2.4-3.4z" fill="#f2a516"/></svg>';
const G=(b,hi='')=>`<svg viewBox="0 0 120 120" class="svgf" aria-hidden="true"><rect x="8" y="104" width="104" height="7" rx="3" fill="#178f62" opacity=".35"/><g fill="none" stroke="var(--ink)" stroke-width="5" stroke-linecap="round" stroke-linejoin="round">${b}</g>${hi}</svg>`;
const HD=(x,y)=>`<circle cx="${x}" cy="${y}" r="9" fill="var(--ink)" stroke="none"/>`;
const POSE={qiyam:G(`${HD(60,20)}<path d="M60 31V70M60 70L53 104M60 70L67 104M60 40L49 50L62 53M60 40L71 50L62 53"/>`),takbir:G(`${HD(60,20)}<path d="M60 31V70M60 70L53 104M60 70L67 104M60 38L46 34L47 18M60 38L74 34L73 18"/>`),ruku:G(`${HD(24,60)}<path d="M66 66H34M66 66V104M38 66L58 86"/>`),itidal:G(`${HD(60,20)}<path d="M60 31V70M60 70L53 104M60 70L67 104M60 38L53 66M60 38L67 66"/>`),sujud:G(`${HD(30,97)}<path d="M94 104H74L80 80L44 92M50 92L44 104"/>`),julus:G(`${HD(64,46)}<path d="M66 57L68 94M68 98L40 104M67 64L48 92"/>`),tasleem:G(`${HD(70,46)}<path d="M66 57L68 94M68 98L40 104M67 64L48 92"/><path d="M84 40l10-6M84 46h12" stroke="var(--sky)" stroke-width="3"/>`)};
const DROP='<path d="M0 -7C3 -2 5 1 5 3A5 5 0 0 1 -5 3C-5 1 -3 -2 0 -7Z" fill="#2f6fdc"/>',drops=p=>p.map(([x,y])=>`<g transform="translate(${x} ${y})">${DROP}</g>`).join('');
const BODY=`${HD(60,20)}<path d="M60 31V70M60 70L53 104M60 70L67 104M60 40L44 62M60 40L76 62"/>`;
const WFIG={niya:G(BODY,'<circle cx="90" cy="20" r="8" fill="none" stroke="#f2a516" stroke-width="3"/>'),basm:G(BODY),hands:G(BODY,'<circle cx="44" cy="63" r="6" fill="#2f6fdc"/><circle cx="76" cy="63" r="6" fill="#2f6fdc"/>'+drops([[36,74],[84,74]])),mouth:G(BODY,'<circle cx="60" cy="22" r="11" fill="none" stroke="#2f6fdc" stroke-width="3"/>'+drops([[48,8],[72,8]])),face:G(BODY,'<circle cx="60" cy="20" r="12" fill="#2f6fdc" opacity=".55"/>'+drops([[44,14],[76,14]])),arms:G(BODY,'<path d="M60 40L44 62M60 40L76 62" stroke="#2f6fdc" stroke-width="8" stroke-linecap="round"/>'+drops([[38,52],[82,52]])),head:G(BODY,'<path d="M50 14a10 10 0 0 1 20 0" fill="none" stroke="#2f6fdc" stroke-width="5" stroke-linecap="round"/><circle cx="50" cy="21" r="3" fill="#2f6fdc"/><circle cx="70" cy="21" r="3" fill="#2f6fdc"/>'),feet:G(BODY,'<path d="M53 104h-8M67 104h8" stroke="#2f6fdc" stroke-width="7" stroke-linecap="round"/>'+drops([[40,92],[80,92]])),dua:G(`${HD(60,20)}<path d="M60 31V70M60 70L53 104M60 70L67 104M60 40L50 50M60 40L70 50"/>`)};

/* ================= section templates ================= */
const TABS=['today','pray','quran','ibada','tasks','home','more'];
const U=v=>v?`<span class="ut" dir="auto">${esc(v)}</span>`:'';
const opt=(v,lbl,sel)=>`<option value="${esc(v)}" ${sel?'selected':''}>${esc(lbl)}</option>`;
const PRIV=()=>`<label class="pv"><input type="checkbox" name="p"> ${t('private')}</label>`;
const MEMSEL=()=>`<select name="who" class="mem" aria-label="${t('forWhom')}"></select>`;
const FLTB='<div class="seg flt"></div>';
function build(){
$('#nav').innerHTML=TABS.map(k=>`<a href="#${k}">${t('tab_'+k)}</a>`).join('');
$('#main').innerHTML=`
<section data-tab="today">
<div class="sky"><div class="fig"><svg id="skysvg" aria-label="${t('skyLbl')}"></svg></div><div class="next"><div><span class="tag">${t('nextPrayer')}</span><b id="nxN">—</b></div><div style="text-align:end"><span class="tag">${t('inTime')}</span><div class="cd" id="nxT">--:--:--</div></div></div></div>
<div class="grid" style="margin-top:14px">
<div class="card"><h3>${t('myTasks')}</h3><div id="tTasks"></div><a class="lnk" href="#tasks" style="margin-top:8px">${t('tab_tasks')}</a></div>
<div class="card"><h3>${t('soon')}</h3><div id="tSoon"></div></div>
<div class="card"><h3>${t('myMeds')}</h3><div id="tMeds"></div></div>
<div id="tQuran"></div>
<div class="card"><h3>${t('fasting')}</h3><p id="tFast" style="margin:4px 0;font-size:18px"></p><a class="lnk" href="#ibada">${t('tab_ibada')}</a></div>
<div class="card"><h3>${t('dhikr')}</h3><p id="tDhikr" class="am" style="font:700 22px/1.7 Amiri,serif;margin:4px 0;direction:rtl"></p><p id="tDhikrM" class="note" style="font-size:15px"></p><button id="tNext">${t('another')}</button></div>
</div></section>

<section data-tab="pray">
<div class="grid">
<div class="card times"><h3>${t('timesIn')} <span id="cityN"></span></h3><div id="times"></div><div class="note" id="mNote"></div></div>
<div class="card tas"><h3>${t('tasbih')}</h3><div class="seg" id="tasT"></div><button class="big" id="tasB">0</button><button id="tasR">${t('reset')}</button></div>
<div class="card"><h3>${t('qibla')}</h3><svg id="qib" viewBox="0 0 200 200" width="170" height="170" style="display:block;margin:auto" aria-label="${t('qibla')}"></svg><p id="qibT" style="text-align:center;margin:6px 0 0"></p></div>
</div>
<h2>${t('famTimes')}</h2><div class="grid" id="famTimes"></div>
<h2>${t('adhkar')}</h2><div class="seg" id="dkTabs"></div><div id="dkList"></div>
</section>

<section data-tab="quran">
<div class="top"><h2 style="margin-top:4px">${t('tab_quran')}</h2><button class="p" id="openMushaf" style="font-size:18px">${ICON_Q} ${t('mushaf')}</button></div>
<div class="card" style="margin-bottom:14px"><h3>${t('listen')}</h3><div class="seg" id="recSeg"></div><div class="slist" id="surList"></div><div class="note">${t('listenNote')}</div></div>
<h2>${t('wird')}</h2><div class="grid" id="lQuran"></div>
<div class="note">${t('quranNote')}</div>
</section>

<section data-tab="ibada">
<div class="grid">
<div class="card" id="ramadan"></div>
<div class="card"><h3>${t('volFast')}</h3><div id="fastInfo"></div>
<label class="row"><input type="checkbox" class="chk" id="rF"><span class="g">${t('fastRemind')}</span></label>
<label class="row"><span class="g">${t('remTime')}</span><input id="rFT" type="time" style="width:130px" dir="ltr"></label>
<div class="note">${t('fastNote')}</div></div></div>
<div class="top"><h2>${t('learnWudu')}</h2><button class="p" data-guide="wudu">${t('stepByStep')}</button></div><div class="steps" id="wuduSteps"></div><div class="note">${t('wuduNote')}</div>
<div class="top"><h2>${t('learnSalah')}</h2><button class="p" data-guide="salah">${t('stepByStep')}</button></div>
<div class="card" style="margin-bottom:12px"><h3>${t('rakat')}</h3><div class="ft">${FIVE.map((k,i)=>`<div><span>${t('p_'+k)}</span><b>${[2,4,4,3,4][i]}</b></div>`).join('')}</div><p class="note" style="margin-top:10px">${t('rakatNote')}</p></div>
<div class="steps" id="salahSteps"></div>
</section>

<section data-tab="tasks">
${FLTB}
<div class="grid">
<div class="card"><h3><span aria-hidden="true">⭐</span> ${t('impTasks')}</h3><form class="add" id="fTask"><input name="t" placeholder="${t('taskPh')}" required aria-label="${t('task')}">${MEMSEL()}<select name="pri" aria-label="${t('priority')}">${opt('n',t('pri_n'))}${opt('i',t('pri_i'),1)}${opt('u',t('pri_u'))}</select><input name="due" type="date" aria-label="${t('due')}">${PRIV()}<button class="p">${t('add')}</button></form><div id="lTask"></div></div>
<div class="card"><h3>${t('appts')}</h3><form class="add" id="fAppt"><input name="t" placeholder="${t('apptPh')}" required aria-label="${t('appt')}"><input name="date" type="date" required aria-label="${t('date')}"><input name="time" type="time" aria-label="${t('time')}">${MEMSEL()}${PRIV()}<button class="p">${t('add')}</button></form><div id="lAppt"></div></div>
<div class="card"><h3>${t('dates')}</h3><form class="add" id="fDate"><input name="t" placeholder="${t('datePh')}" required aria-label="${t('title')}"><input name="date" type="date" required aria-label="${t('date')}"><select name="kind" aria-label="${t('kind')}">${['doc','bday','anniv','other'].map(k=>opt(k,t('k_'+k))).join('')}</select><select name="rem" aria-label="${t('remindBefore')}">${[1,7,14,30,60,90].map(n=>opt(n,tf('daysBefore',n),n===30)).join('')}</select>${MEMSEL()}${PRIV()}<button class="p">${t('add')}</button></form><div id="lDates"></div></div>
<div class="card"><h3>${t('meds')}</h3><form class="add" id="fMed">${MEMSEL()}<input name="name" placeholder="${t('medName')}" required aria-label="${t('medName')}"><input name="dose" placeholder="${t('dosePh')}" aria-label="${t('dose')}"><input name="times" placeholder="08:00, 20:00" required aria-label="${t('times')}" dir="ltr"><input name="img" type="file" accept="image/jpeg,image/png,image/webp" aria-label="${t('medPhoto')}" title="${t('medPhoto')}">${PRIV()}<button class="p">${t('add')}</button></form><div id="lMeds"></div><h3 style="margin-top:12px">${t('dosesToday')}</h3><div id="lDoses"></div><div class="note">${t('medNote')}</div></div>
<div class="card"><h3><span aria-hidden="true">🔔</span> ${t('reminders')}</h3><form class="add" id="fRem"><input name="t" placeholder="${t('remPh')}" required aria-label="${t('title')}"><input name="time" type="time" required aria-label="${t('time')}" dir="ltr">${MEMSEL()}<div class="days">${[1,2,3,4,5,6,0].map(d=>`<label><input type="checkbox" name="d${d}" checked> ${wdName(d)}</label>`).join('')}</div>${PRIV()}<button class="p">${t('add')}</button></form><div id="lRem"></div></div>
</div></section>

<section data-tab="home">
<div class="grid">
<div class="card"><h3><span aria-hidden="true">🛒</span> ${t('shopping')}</h3><form class="add" id="fShop"><input name="t" placeholder="${t('shopPh')}" required aria-label="${t('item')}"><button class="p">${t('add')}</button></form><div id="lShop"></div><button id="clrShop" style="margin-top:8px">${t('clearDone')}</button></div>
<div class="card"><h3><span aria-hidden="true">💶</span> ${t('expenses')}</h3><form class="add" id="fExp"><input name="amount" inputmode="decimal" placeholder="${t('amount')} €" required aria-label="${t('amount')}" dir="ltr"><select name="cat" aria-label="${t('category')}">${CATS.map(c=>opt(c,t('c_'+c))).join('')}</select>${MEMSEL()}<input name="date" type="date" aria-label="${t('date')}"><input name="note" placeholder="${t('noteOpt')}" aria-label="${t('note')}"><button class="p">${t('add')}</button></form>
<div class="top"><button id="mPrev" aria-label="prev">‹</button><b id="mName"></b><button id="mNext" aria-label="next">›</button></div><div class="big num" id="mTotal" style="text-align:center;margin:6px 0"></div><div id="mCats"></div><details style="margin-top:8px"><summary>${t('entries')}</summary><div id="lExp"></div></details></div>
</div></section>



<section data-tab="more">
<div class="grid">
<div class="card"><h3>${t('appLang')}</h3><div class="seg" id="langSeg"></div><label style="display:block">${t('meDevice')}<select id="me" class="mem"></select></label><div class="note">${t('meNote')}</div></div>
<div class="card"><h3><span aria-hidden="true">🎨</span> ${t('appearance')}</h3><div class="note" style="margin:0">${t('palette')}</div><div class="pal">${[['emerald','#175c46'],['navy','#1d3a5f'],['burgundy','#6e2233'],['olive','#4c5c1e'],['coffee','#5d3a1e'],['muse','#9c4a24']].map(([k,c])=>`<button data-pal="${k}" aria-pressed="${PAL===k}"><span class="sw" style="background:${c}"></span>${t('pal_'+k)}</button>`).join('')}</div><div class="note">${t('mode')}</div><div class="seg" style="margin-top:6px">${['auto','light','dark'].map(k=>`<button data-mode="${k}" aria-pressed="${MODE===k}">${t('mode_'+k)}</button>`).join('')}</div><div class="note">${t('appearanceNote')}</div></div>
<div class="card"><h3><span aria-hidden="true">🔔</span> ${t('notifSet')}</h3>
<label class="row"><input type="checkbox" class="chk" id="rP"><span class="g">${t('rPrayer')}</span></label>
<label class="row"><span class="g">${t('rPre')}</span><input id="rPre" type="number" min="0" max="60" style="width:90px" dir="ltr"></label>
<label class="row"><span class="g">${t('rDhikr')}</span><input id="rD" type="number" min="0" max="600" style="width:90px" dir="ltr"></label>
<label class="row"><span class="g">${t('rWird')}</span><input id="rQ" type="time" style="width:130px" dir="ltr"></label>
<label class="row"><input type="checkbox" class="chk" id="rM"><span class="g">${t('rMeds')}</span></label>
<label class="row"><input type="checkbox" class="chk" id="rR"><span class="g">${t('rOther')}</span></label>
<label class="row"><span class="g">${t('tonePrayer')}</span><select id="rTp" style="width:auto"></select></label>
<label class="row"><span class="g">${t('toneOther')}</span><select id="rTo" style="width:auto"></select></label>
<label class="row"><input type="checkbox" class="chk" id="rV"><span class="g">${t('readAloud')}</span></label>
<button id="rPerm" style="margin-top:10px">${t('permBtn')}</button><div class="note" id="rPermSt"></div>
<button id="rTest" style="margin-top:10px">${t('testNotif')}</button>
<div class="note">${t('notifNote')}</div></div>
<div class="card"><h3><span aria-hidden="true">📅</span> ${t('icsTitle')}</h3><p style="margin:0 0 8px">${t('icsIntro')}</p>
<label class="row"><input type="checkbox" class="chk" name="ix" value="pray" checked><span class="g">${t('ixPray')}</span></label>
<label class="row"><input type="checkbox" class="chk" name="ix" value="meds" checked><span class="g">${t('ixMeds')}</span></label>
<label class="row"><input type="checkbox" class="chk" name="ix" value="rem" checked><span class="g">${t('ixRem')}</span></label>
<label class="row"><input type="checkbox" class="chk" name="ix" value="tasks" checked><span class="g">${t('ixTasks')}</span></label>
<label class="row"><input type="checkbox" class="chk" name="ix" value="fast" checked><span class="g">${t('ixFast')}</span></label>
<button class="p" id="icsBtn" style="margin-top:8px">${t('icsBtn')}</button><div class="note">${t('icsNote')}</div><div class="note" id="icsExp"></div></div>
<div class="card"><h3>${t('membersT')}</h3><form class="add" id="fMember"><input name="n" placeholder="${t('name')}" required aria-label="${t('name')}"><button class="p">${t('add')}</button></form><div id="lMembers"></div></div>
<div class="card"><h3>${t('locsT')}</h3><div id="lLocs"></div>
<form class="add" id="fLoc" style="margin-top:10px"><select name="pre" id="locPre" aria-label="${t('city')}"></select><input name="name" placeholder="${t('placeName')}" required aria-label="${t('placeName')}"><input name="lat" inputmode="decimal" dir="ltr" placeholder="lat" required aria-label="lat"><input name="lon" inputmode="decimal" dir="ltr" placeholder="lon" required aria-label="lon"><select name="tz" aria-label="tz">${TZS.map(z=>opt(z,t('tz_'+z))).join('')}</select><select name="m" aria-label="${t('method')}">${opt('mwl',t('m_mwl'))}${opt('uaq',t('m_uaq'))}</select><button class="p">${t('add')}</button></form></div>
<div class="card" id="acct" hidden></div>
<div class="card"><h3><span aria-hidden="true">💾</span> ${t('backupT')}</h3><p style="margin:0 0 8px">${t('backupNote')}</p><button class="p" id="backupBtn">${t('backupBtn')}</button></div>
<div class="card"><h3>${t('privacyT')}</h3><p style="margin:0">${t('privacyTxt')}</p><button id="install" hidden style="margin-top:10px">${t('install')}</button></div>
</div></section>`;
bindForms();applyStatic();if(window.platformHook)window.platformHook({t,L})}
const wdName=d=>new Intl.DateTimeFormat(LOC[L],{weekday:'short'}).format(new Date(2026,0,4+d));
function applyStatic(){document.documentElement.lang=L;document.documentElement.dir=L==='ar'?'rtl':'ltr';document.title=t('app');$$('[data-t]').forEach(e=>e.textContent=t(e.dataset.t));$$('.lsw button').forEach(b=>b.setAttribute('aria-pressed',b.dataset.lang===L));
$('#rdPrev').textContent=L==='ar'?'→ '+t('prev'):'← '+t('prev');$('#rdNext').textContent=L==='ar'?t('next')+' ←':t('next')+' →';$('#gdPrev').textContent=$('#rdPrev').textContent;$('#gdNext').textContent=$('#rdNext').textContent;$('#plPrev').textContent=L==='ar'?'→':'←';$('#plNext').textContent=L==='ar'?'←':'→';
$('#rdT').innerHTML=opt('none',t('noTr'))+opt('ru-kuliev',t('trKuliev'))+opt('ru-abuadel',t('trAbuAdel'))+opt('de','Deutsch');const savedTr=LS.get('fam-tr',L==='ar'?'none':L==='ru'?'ru-kuliev':L);$('#rdT').value=savedTr==='ru'?'ru-kuliev':savedTr;
$('#rdHifz').textContent='🧠 '+t('hifz');$('#rdHideAll').textContent=t('hideAll');$('#rdShowAll').textContent=t('showAll');$('#rdHifzNote').textContent=t('hifzNote');paintHifz();$('#mPrev').textContent=L==='ar'?'›':'‹';$('#mNext').textContent=L==='ar'?'‹':'›';note(noteK);route();dateLine()}

/* ================= render ================= */
const thumb=id=>okId(id)?`<img class="th" src="${imgSrc(id)}" alt="">`:'';
const priTag=p=>p==='u'?`<span class="pri u">${t('pri_u')}</span>`:p==='i'?`<span class="pri i">${t('pri_i')}</span>`:'';
const lock=x=>x._p?'🔒 ':'';
const whoTag=x=>`<span class="tag">${esc(x.who||t('both'))}</span>`;
const PRI={u:0,i:1,n:2};
function render(){if(!$('#main section'))return;
const ms=members(),me_=myName();
$$('select.mem').forEach(sel=>{const v=sel.value;sel.innerHTML=(sel.id==='me'?'':opt('',t('both')))+ms.map(m=>opt(m,m)).join('');sel.value=sel.id==='me'?me_:(ms.includes(v)?v:'')});
$$('.flt').forEach(el=>el.innerHTML=`<button data-flt="all" aria-pressed="${FLT==='all'}">${t('fAll')}</button><button data-flt="me" aria-pressed="${FLT==='me'}">${tf('fMine',esc(me_))}</button>`);
const F=x=>FLT==='all'||mine(x);
// prayer
const ml=myLoc(),nx=nextPrayer();$('#cityN').textContent=ml.name;
$('#times').innerHTML=PK.map(k=>`<div class="row${nx.k===k&&!nx.tomorrow?' now':''}"><span class="g">${t('p_'+k)}</span><span class="t">${hm(PT[k])}</span></div>`).join('');
$('#mNote').textContent=t('tz_'+ml.tz)+' · '+t('m_'+ml.m)+' · '+t('approx');
$('#famTimes').innerHTML=famTimes();
// tasks
const tasks=ALL('tasks').filter(F).sort((a,b)=>(!!a.done-!!b.done)||(PRI[a.pri||'n']-PRI[b.pri||'n'])||(a.due||'9').localeCompare(b.due||'9'));
$('#lTask').innerHTML=tasks.map(taskRow).join('')||`<div class="empty">${t('noTasks')}</div>`;
const myT=ALL('tasks').filter(x=>mine(x)&&!x.done&&((x.due&&x.due<=today)||x.pri==='u'||(x.pri==='i'&&(!x.due||daysTo(x.due)<=2)))).sort((a,b)=>PRI[a.pri||'n']-PRI[b.pri||'n']);
$('#tTasks').innerHTML=myT.map(taskRow).join('')||`<div class="empty">${t('noTodayTasks')}</div>`;
$('#lAppt').innerHTML=ALL('appts').filter(x=>x.date>=today&&F(x)).sort((a,b)=>(a.date+(a.time||'')).localeCompare(b.date+(b.time||''))).map(x=>`<div class="row"><span class="g">${lock(x)}${U(x.t)}</span>${whoTag(x)}<span class="tag">${esc(fmtD(x.date,{day:'numeric',month:'short'}))} <span class="num">${esc(x.time||'')}</span></span><button class="x" data-del="appts" data-id="${esc(x.id)}" aria-label="${t('del')}">×</button></div>`).join('')||`<div class="empty">${t('noAppts')}</div>`;
const dl=ALL('dates').filter(F).map(x=>({x,n:nextOcc(x)})).sort((a,b)=>a.n.days-b.n.days);
$('#lDates').innerHTML=dl.map(dateRow).join('')||`<div class="empty">${t('noDates')}</div>`;
const soon=[...ALL('appts').filter(x=>mine(x)&&x.date>=today&&daysTo(x.date)<=7).map(x=>({d:daysTo(x.date),h:`📅 ${U(x.t)} <span class="num tag">${esc(x.time||'')}</span>`})),...dl.filter(o=>mine(o.x)&&o.n.days<=(+o.x.rem||30)).map(o=>({d:o.n.days,h:`${o.x.kind==='doc'?'📄':o.x.kind==='bday'?'🎂':o.x.kind==='anniv'?'💍':'📌'} ${U(o.x.t)}`}))].sort((a,b)=>a.d-b.d);
$('#tSoon').innerHTML=soon.map(o=>`<div class="row"><span class="g">${o.h}</span><span class="tag">${o.d===0?t('today'):o.d===1?t('tomorrow'):tf('inDays',o.d)}</span></div>`).join('')||`<div class="empty">${t('nothingSoon')}</div>`;
// meds
$('#lMeds').innerHTML=ALL('meds').filter(F).map(x=>`<div class="row">${thumb(x.img)}<span class="g"><b>${lock(x)}${U(x.name)}</b> ${U(x.dose)}<br>${whoTag(x)} · <span class="num tag">${esc((x.times||[]).join(', '))}</span></span><button class="x" data-del="meds" data-id="${esc(x.id)}" aria-label="${t('del')}">×</button></div>`).join('');
const doses=todayDoses();
$('#lDoses').innerHTML=doses.filter(d=>F(d.x)).map(doseRow).join('')||`<div class="empty">${t('noDoses')}</div>`;
const myD=doses.filter(d=>mine(d.x));$('#tMeds').innerHTML=myD.map(doseRow).join('')||`<div class="empty">${t('noMyMeds')}</div>`;
$('#lRem').innerHTML=ALL('rem').filter(F).sort((a,b)=>(a.time||'').localeCompare(b.time||'')).map(x=>`<div class="row"><span class="g">${lock(x)}${U(x.t)}<br><span class="tag">${(x.days||[]).length===7?t('everyDay'):(x.days||[]).map(wdName).join(' ')}</span></span>${whoTag(x)}<b class="num">${esc(x.time)}</b><button class="x" data-del="rem" data-id="${esc(x.id)}" aria-label="${t('del')}">×</button></div>`).join('')||`<div class="empty">${t('noRem')}</div>`;
// home
$('#lShop').innerHTML=S.shop.slice().sort((a,b)=>(!!a.done-!!b.done)||(a.at-b.at)).map(x=>`<div class="row${x.done?' done':''}"><input type="checkbox" class="chk" data-a="shop" data-id="${esc(x.id)}" ${x.done?'checked':''} aria-label="${t('bought')}"><span class="g">${U(x.t)}</span><span class="tag">${esc(x.by||'')}</span><button class="x" data-del="shop" data-id="${esc(x.id)}" aria-label="${t('del')}">×</button></div>`).join('')||`<div class="empty">${t('emptyList')}</div>`;
renderExp();
// quran
$('#lQuran').innerHTML=ms.map(m=>quranCard(m)).join('');$('#tQuran').innerHTML=quranCard(me_,true);
// memories
if($('#lMem'))$('#lMem').innerHTML=S.mem.slice().sort((a,b)=>(b.date||'').localeCompare(a.date||'')).map(x=>`<div class="mc">${okId(x.img)?`<img src="${imgSrc(x.img)}" alt="${esc(x.title)}" loading="lazy">`:''}<div class="b"><h3>${U(x.title)}</h3><div class="tag">${esc(fmtD(x.date))}</div><p style="margin:6px 0">${U(x.text)}</p><button class="x" style="width:auto;padding:0 8px;font-size:14px" data-del="mem" data-id="${esc(x.id)}">${t('del')}</button></div></div>`).join('')||`<div class="empty">${t('noMem')}</div>`;
// more
$('#langSeg').innerHTML=['ar','ru','de'].map(l=>`<button data-lang="${l}" aria-pressed="${l===L}" lang="${l}">${{ar:'العربية',ru:'Русский',de:'Deutsch'}[l]}</button>`).join('');
$('#lMembers').innerHTML=ms.map((m,i)=>`<div class="row"><span class="g">${esc(m)}</span><select data-ml="${esc(m)}" style="width:auto;max-width:50%" aria-label="${t('placeName')}">${locs().map(l=>opt(l.id,l.name,locOf(m).id===l.id)).join('')}</select>${ms.length>1?`<button class="x" data-rmm="${i}" aria-label="${t('del')}">×</button>`:''}</div>`).join('');
$('#lLocs').innerHTML=locs().map(l=>`<div class="row"><span class="g"><b>${esc(l.name)}</b><br><span class="tag">${esc(t('tz_'+l.tz))}</span></span><select data-lm="${esc(l.id)}" style="width:auto" aria-label="${t('method')}">${opt('mwl',t('m_mwl'),l.m==='mwl')}${opt('uaq',t('m_uaq'),l.m==='uaq')}</select>${locs().length>1?`<button class="x" data-rml="${esc(l.id)}" aria-label="${t('del')}">×</button>`:''}</div>`).join('');
renderDk();renderFast();renderListen();renderPhrase();drawSky();drawQibla();tickCountdown()}
function taskRow(x){const late=x.due&&x.due<today&&!x.done;return `<div class="row${x.done?' done':''}"><input type="checkbox" class="chk" data-a="task" data-id="${esc(x.id)}" ${x.done?'checked':''} aria-label="${t('done')}"><span class="g">${lock(x)}${U(x.t)} ${priTag(x.pri)}<br><span class="tag" style="${late?'color:var(--rose)':''}">${x.due?esc(fmtD(x.due,{day:'numeric',month:'short'}))+(late?' · '+t('late'):''):''}</span></span>${whoTag(x)}<button class="x" data-del="tasks" data-id="${esc(x.id)}" aria-label="${t('del')}">×</button></div>`}
function nextOcc(x){if(x.kind==='bday'||x.kind==='anniv'){const [,mo,d]=String(x.date).split('-');let y=new Date().getFullYear(),s=`${y}-${mo}-${d}`;if(daysTo(s)<0)s=`${y+1}-${mo}-${d}`;return{date:s,days:daysTo(s)}}return{date:x.date,days:daysTo(x.date)}}
function dateRow(o){const x=o.x,n=o.n,ic={doc:'📄',bday:'🎂',anniv:'💍',other:'📌'}[x.kind]||'📌',warn=n.days<=(+x.rem||30);return `<div class="row"><span class="g">${lock(x)}${ic} ${U(x.t)}<br><span class="tag">${t('k_'+x.kind)} · ${esc(fmtD(n.date))}</span></span><b class="tag" style="${n.days<0?'color:var(--rose)':warn?'color:var(--warn)':''}">${n.days<0?t('expired'):n.days===0?t('today'):tf('inDays',n.days)}</b><button class="x" data-del="dates" data-id="${esc(x.id)}" aria-label="${t('del')}">×</button></div>`}
function todayDoses(){const out=[];ALL('meds').forEach(x=>(x.times||[]).forEach(tm=>out.push({x,t:tm,k:x.id+'@'+tm})));return out.sort((a,b)=>a.t.localeCompare(b.t))}
function doseRow(d){const on=!!S.day.meds[d.k];return `<div class="row${on?' done':''}"><input type="checkbox" class="chk" data-dose="${esc(d.k)}" ${on?'checked':''} aria-label="${t('taken')}">${thumb(d.x.img)}<span class="g">${U(d.x.name)} <span class="tag">${esc(d.x.dose||'')}</span></span>${whoTag(d.x)}<b class="num tag">${esc(d.t)}</b></div>`}
function famTimes(){const ms=members();return locs().map(l=>{const who=ms.filter(m=>locOf(m).id===l.id),pt=ptFor(l),z=zparts(l.tz),nm=z.h*60+z.mi,nx=FIVE.find(k=>pt[k]>nm);return `<div class="card"><h3>${esc(l.name)} <span class="tag">${who.map(esc).join(', ')||'—'}</span></h3><div class="tag">${t('localNow')} <b class="num">${pad(z.h)}:${pad(z.mi)}</b> · ${esc(t('m_'+l.m))}</div><div class="ft">${FIVE.map(k=>`<div class="${k===nx?'now':''}"><span>${t('p_'+k)}</span><b class="num">${hm(pt[k])}</b></div>`).join('')}</div></div>`}).join('')}

/* ---------- adhkar ---------- */
let dkTab=new Date().getHours()<14?'morning':'evening',shortI=Math.floor(Math.random()*C.SHORT.length);
let dkC=LS.get('fam-dk',{});if(dkC.d!==today)dkC={d:today};
let tas=LS.get('fam-tas',{n:0,t:33});
function renderDk(){$('#dkTabs').innerHTML=['morning','evening','after'].map(k=>`<button aria-pressed="${k===dkTab}" data-dkt="${k}">${t('dk_'+k)}</button>`).join('');
$('#dkList').innerHTML=C.DK[dkTab].map((z,i)=>{const id=dkTab+i,c=dkC[id]||0,ok=c>=z[1];return `<div class="dk${ok?' ok':''}"><p class="a">${esc(z[0])}</p>${L!=='ar'?`<p class="m">${esc(L==='ru'?z[3]:z[4])}</p>`:''}<div class="f"><span class="tag">${esc(z[2])}</span><button class="cnt${ok?'':' p'}" data-dk="${id}" data-max="${z[1]}">${ok?t('doneMark'):c+' / '+z[1]}</button></div></div>`}).join('');
$('#tasT').innerHTML=[33,100,1000].map(n=>`<button aria-pressed="${tas.t===n}" data-tt="${n}">${n}</button>`).join('');$('#tasB').textContent=tas.n;
const s=C.SHORT[shortI];$('#tDhikr').textContent=s[0];$('#tDhikrM').textContent=L==='ru'?s[1]:L==='de'?s[2]:''}

/* ---------- sky ---------- */
function tickCountdown(){const n=nextPrayer(),z=zparts(myLoc().tz),secs=Math.max(0,n.m*60-(z.h*3600+z.mi*60+z.s));const a=$('#nxN');if(!a)return;a.textContent=t('p_'+n.k);$('#nxT').textContent=pad(Math.floor(secs/3600))+':'+pad(Math.floor(secs%3600/60))+':'+pad(secs%60)}
function drawSky(){const sv=$('#skysvg');if(!sv)return;const W=sv.clientWidth,H=sv.clientHeight;if(!W)return;const rtl=L==='ar';
const narrow=W<520,base=narrow?H-80:H-46,top=narrow?96:90,xa=narrow?44:24,s0=PT.fajr-40,s1=PT.isha+40;
const X=m=>{const f=(m-s0)/(s1-s0);return rtl?W-xa-f*(W-2*xa):xa+f*(W-2*xa)};
const rise=PT.sunrise,set=PT.maghrib,Y=m=>{if(m<=rise||m>=set)return base+Math.min(1,Math.min(Math.abs(m-rise),Math.abs(m-set))/90)*20;return base-Math.sin(Math.PI*(m-rise)/(set-rise))*(base-top)};
let path='';for(let m=s0;m<=s1;m+=4)path+=(path?'L':'M')+X(m).toFixed(1)+','+Y(m).toFixed(1);
const now=nowMin(),nm=Math.min(Math.max(now,s0),s1),day=now>rise&&now<set,nx=nextPrayer();
let g=`<line x1="0" x2="${W}" y1="${base}" y2="${base}" stroke="var(--line)" stroke-width="2"/><path d="${path}" fill="none" stroke="var(--sky)" stroke-width="3" stroke-dasharray="2 7" stroke-linecap="round"/>`;
const sx=X(nm),sy=Y(nm);g+=day?`<circle cx="${sx}" cy="${sy}" r="26" fill="var(--sun)" opacity=".18"/><circle cx="${sx}" cy="${sy}" r="15" fill="var(--sun)"/><circle cx="${sx-4}" cy="${sy-4}" r="5" fill="#fff" opacity=".5"/>`:`<circle cx="${sx}" cy="${sy}" r="13" fill="#e8dfc8"/><circle cx="${sx+6}" cy="${sy-4}" r="11" fill="var(--sky2)"/>`;
PK.forEach(k=>{const x=X(PT[k]),y=Y(PT[k]),hi=nx.k===k&&!nx.tomorrow,up=narrow&&(k==='asr'||k==='isha'),ly=up?base+24:H-24,lx=Math.min(Math.max(x,34),W-34);g+=`<circle cx="${x}" cy="${y}" r="${hi?8:6}" fill="${hi?'var(--sky)':'var(--bg)'}" stroke="var(--sky)" stroke-width="3"/>`;
if(!narrow||k!=='sunrise')g+=`<text x="${lx}" y="${ly}" text-anchor="middle" font-size="${narrow?12:14}" font-weight="700" fill="var(--ink)" stroke="var(--card)" stroke-width="5" stroke-linejoin="round" paint-order="stroke">${esc(t('p_'+k))}</text><text x="${lx}" y="${ly+16}" text-anchor="middle" font-size="${narrow?11:13}" fill="var(--mut)" stroke="var(--card)" stroke-width="4" stroke-linejoin="round" paint-order="stroke">${hm(PT[k])}</text>`});
sv.innerHTML=g}
function drawQibla(){const l=myLoc(),la=rad(+l.lat),lo=rad(+l.lon),ka=rad(21.4225),kl=rad(39.8262);const q=fix(deg(Math.atan2(Math.sin(kl-lo),Math.cos(la)*Math.tan(ka)-Math.sin(la)*Math.cos(kl-lo))),360);
$('#qib').innerHTML=`<circle cx="100" cy="100" r="90" fill="var(--card)" stroke="var(--line)" stroke-width="3"/><text x="100" y="28" text-anchor="middle" font-weight="800" fill="var(--rose)" font-size="16">N</text><g transform="rotate(${q.toFixed(1)} 100 100)"><line x1="100" y1="100" x2="100" y2="30" stroke="var(--sky)" stroke-width="6" stroke-linecap="round"/><rect x="91" y="22" width="18" height="18" rx="2" fill="var(--ink)"/></g><circle cx="100" cy="100" r="6" fill="var(--ink)"/>`;$('#qibT').textContent=tf('qiblaDeg',q.toFixed(0))}

/* ---------- quran wird + reader ---------- */
function quranCard(m,compact){const q=S.quran.find(x=>x.who===m),read=+((S.day.quran||{})[m]||0);
if(!q)return `<div class="card"><h3>${ICON_Q} ${tf('wirdOf',esc(m))}</h3><div class="empty">${t('wirdNot')}</div><button class="p" data-qstart="${esc(m)}">${t('wirdStart')}</button></div>`;
const p=Math.min(604,Math.max(1,+q.page||1)),g=+q.goal||4,juz=p<22?1:Math.min(30,Math.floor((p-2)/20)+1),pct=((p-1)/604*100).toFixed(1),left=Math.ceil((605-p)/g);
return `<div class="card"><h3>${ICON_Q} ${tf('wirdOf',esc(m))} <span class="tag">${+q.khatmat?tf('khatmat',+q.khatmat):''}</span></h3><div style="font-size:26px;font-weight:800">${tf('pageN',p)} <span class="tag">· ${tf('juzN',juz)}</span></div><div class="bar"><i style="width:${pct}%"></i></div><div class="tag" style="white-space:normal">${tf('wirdToday',read,g,left)}</div>
<div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:10px"><button class="p" data-qread="${esc(m)}">${t('read')}</button><button data-qadd="1" data-m="${esc(m)}">${t('readPage')}</button><button data-qadd="${g}" data-m="${esc(m)}">${t('wirdDone')}</button></div>
${compact?'':`<div style="display:flex;gap:8px;margin-top:10px"><label style="flex:1">${t('dailyWird')}<select data-qgoal="${esc(q.id)}">${[1,2,4,5,10,20,40].map(n=>opt(n,n===20?t('oneJuz'):n===40?t('twoJuz'):tf('nPages',n),n===g)).join('')}</select></label><label style="flex:1">${t('goPage')}<input type="number" min="1" max="604" dir="ltr" data-qpage="${esc(q.id)}" placeholder="${p}"></label></div>`}</div>`}
function qAdvance(m,n,base){const q=S.quran.find(x=>x.who===m);if(!q)return;let np=(base??(+q.page||1))+n,k=+q.khatmat||0;if(np>604){np=np-604;k++;notify(t('khatmaDone'))}upd('quran',q.id,{page:np,khatmat:k});S.day.quran=S.day.quran||{};S.day.quran[m]=(+S.day.quran[m]||0)+n;saveDay();return np}
let QD=null,QP=null,TR={},rdPage=1,rdWho=null;
let hifz=!!LS.get('fam-hifz',0),hardSet=new Set(LS.get('fam-hard',[])),revealed=new Set(),repN=1,repLeft=0;
const TRFILE={'ru-kuliev':'tr_ru.json','ru-abuadel':'tr_ru_abuadel.json',de:'tr_de.json'};
function paintHifz(){const b=$('#rdHifz');if(!b)return;b.setAttribute('aria-pressed',hifz);b.classList.toggle('p',hifz);$('#rdHifzBar').hidden=!hifz;$('#rdHardGo').textContent='★ '+tf('hardGo',hardSet.size);const r=$('#rdRep');r.textContent='🔁 '+tf('repeatSurah',repN);r.setAttribute('aria-pressed',repN>1)}
const AR=n=>String(n).replace(/\d/g,d=>'٠١٢٣٤٥٦٧٨٩'[d]);
function loadQ(){if(QP)return QP;QP=fetch('quran.json').then(r=>{if(!r.ok)throw 0;return r.json()}).then(d=>{QD=d;fillSur();return d});QP.catch(()=>{QP=null});return QP}
function fillSur(){if(QD)$('#rdS').innerHTML=QD.n.map((n,i)=>opt(i,(i+1)+'. '+(L==='ar'?n:QD.t[i]))).join('')}
function loadTr(l){if(TR[l])return Promise.resolve(TR[l]);return fetch(TRFILE[l]).then(r=>{if(!r.ok)throw 0;return r.json()}).then(d=>TR[l]=d)}
const surahOf=gi=>{let s=0;while(s<113&&QD.s[s+1]<=gi)s++;return s};
const pageOf=gi=>{let p=0;while(p<603&&QD.p[p+1]-1<=gi)p++;return p+1};
async function showPage(pg){rdPage=Math.min(604,Math.max(1,pg));LS.set('fam-lastpage',rdPage);const tl=$('#rdT').value;let tr=null;if(tl!=='none'){try{tr=await loadTr(tl)}catch(e){toast(t('errLoad'))}}
$('#rdTrName').textContent=tl==='ru-kuliev'?tf('trBy',t('trKulievName')):tl==='ru-abuadel'?tf('trBy',t('trAbuAdelName')):'';
const a=QD.p[rdPage-1]-1,b=rdPage<604?QD.p[rdPage]-1:QD.v.length;let h='',run='';const flush=()=>{if(run){h+=`<p class="qt">${run}</p>`;run=''}};
for(let i=a;i<b;i++){const su=surahOf(i),n=i-QD.s[su]+1;if(n===1){flush();h+=`<div class="sh">سورة ${esc(QD.n[su])}${L!=='ar'?' · '+esc(QD.t[su]):''}</div>`;if(su!==0&&su!==8)h+='<div class="bs">بِسۡمِ ٱللَّهِ ٱلرَّحۡمَٰنِ ٱلرَّحِيمِ</div>'}
let v;
if(hifz){v=QD.v[i].split(' ').map((w,j)=>`<span class="qw${j>0&&!revealed.has(i)?' hid':''}" data-qw="${i}" tabindex="0" role="button" aria-label="${esc(w)}">${esc(w)}</span>`).join(' ')+` <span class="an">﴿${AR(n)}﴾</span> `}
else v=`${esc(QD.v[i])} <span class="an">﴿${AR(n)}﴾</span> `;
if(tr||hifz)h+=`<div class="qv${hardSet.has(i)?' hard':''}">${hifz?`<button class="hardB" data-hard="${i}" aria-pressed="${hardSet.has(i)}" aria-label="${t('hardAyah')}" title="${t('hardAyah')}">${hardSet.has(i)?'★':'☆'}</button>`:''}<p class="qt">${v}</p>${tr?`<p class="qtr" dir="ltr" lang="${tl==='de'?'de':'ru'}">${n}. ${esc(tr[i])}</p>`:''}</div>`;else run+=v}flush();
$('#rdP').innerHTML=h;const su=surahOf(a),juz=rdPage<22?1:Math.min(30,Math.floor((rdPage-2)/20)+1);$('#rdS').value=su;$('#rdInfo').textContent=tf('pageN',rdPage)+' · '+tf('juzN',juz);$('.rdbody').scrollTop=0;$('#rdPrev').disabled=rdPage<=1;$('#rdNext').disabled=rdPage>=604;paintHifz()}
function openReader(m){rdWho=m||null;$('#rd').hidden=false;document.body.style.overflow='hidden';$('#rdDone').hidden=!rdWho;$('#rdDone').textContent=t('finishedPage');$('#rdP').textContent=t('loadingQ');
loadQ().then(()=>{const q=rdWho&&S.quran.find(x=>x.who===rdWho);showPage(q?+q.page||1:LS.get('fam-lastpage',1))}).catch(()=>{$('#rdP').textContent=t('errLoad')})}
function closeReader(){$('#rd').hidden=true;document.body.style.overflow=''}

/* ---------- recitations ---------- */
const RECS=['basit','minshawi','ajamy','ghamdi'];
const SAR={1:'الفاتحة',18:'الكهف',36:'يس',55:'الرحمن',56:'الواقعة',67:'الملك',78:'النبأ',79:'النازعات',80:'عبس',81:'التكوير',82:'الانفطار',83:'المطففين',84:'الانشقاق',85:'البروج',86:'الطارق',87:'الأعلى',88:'الغاشية',89:'الفجر',90:'البلد',91:'الشمس',92:'الليل',93:'الضحى',94:'الشرح',95:'التين',96:'العلق',97:'القدر',98:'البينة',99:'الزلزلة',100:'العاديات',101:'القارعة',102:'التكاثر',103:'العصر',104:'الهمزة',105:'الفيل',106:'قريش',107:'الماعون',108:'الكوثر',109:'الكافرون',110:'النصر',111:'المسد',112:'الإخلاص',113:'الفلق',114:'الناس'};
const SLA={1:'Al-Fatiha',18:'Al-Kahf',36:'Ya-Sin',55:'Ar-Rahman',56:"Al-Waqi'a",67:'Al-Mulk',78:"An-Naba'",79:"An-Nazi'at",80:"'Abasa",81:'At-Takwir',82:'Al-Infitar',83:'Al-Mutaffifin',84:'Al-Inshiqaq',85:'Al-Buruj',86:'At-Tariq',87:"Al-A'la",88:'Al-Ghashiya',89:'Al-Fajr',90:'Al-Balad',91:'Ash-Shams',92:'Al-Layl',93:'Ad-Duha',94:'Ash-Sharh',95:'At-Tin',96:"Al-'Alaq",97:'Al-Qadr',98:'Al-Bayyina',99:'Az-Zalzala',100:"Al-'Adiyat",101:"Al-Qari'a",102:'At-Takathur',103:"Al-'Asr",104:'Al-Humaza',105:'Al-Fil',106:'Quraysh',107:"Al-Ma'un",108:'Al-Kawthar',109:'Al-Kafirun',110:'An-Nasr',111:'Al-Masad',112:'Al-Ikhlas',113:'Al-Falaq',114:'An-Nas'};
const AVS=Object.keys(SAR).map(Number),sname=n=>L==='ar'?SAR[n]:SLA[n];
let curS=null;const au=$('#au');
const rec=()=>RECS.includes(R.rec)?R.rec:'basit';
function play(n){if(!SAR[n]){toast(t('noAudio'));return}curS=n;au.src=`audio/${rec()}/${String(n).padStart(3,'0')}.mp3`;au.play().catch(()=>{});showPl();renderListen()}
function showPl(){$('#pl').hidden=!curS;if(!curS)return;$('#plT').textContent=sname(curS);$('#plR').textContent=t('r_'+rec());$('#plPlay').textContent=au.paused?'▶':'❚❚'}
function step(d){if(!curS)return;const i=AVS.indexOf(curS)+d;if(i>=0&&i<AVS.length)play(AVS[i])}
au.addEventListener('play',showPl);au.addEventListener('pause',showPl);
au.addEventListener('timeupdate',()=>{if(au.duration)$('#plSeek').value=Math.round(au.currentTime/au.duration*1000)});
au.addEventListener('ended',()=>{if(repLeft>1&&curS){repLeft--;play(curS);return}repLeft=0;const i=AVS.indexOf(curS);if(i>=0&&i<AVS.length-1&&curS>=78)play(AVS[i+1]);else showPl()});
au.addEventListener('error',()=>{if(curS)toast(t('errAudio'))});
$('#plSeek').oninput=e=>{if(au.duration)au.currentTime=e.target.value/1000*au.duration};
$('#plPlay').onclick=()=>{au.paused?au.play().catch(()=>{}):au.pause()};$('#plPrev').onclick=()=>step(-1);$('#plNext').onclick=()=>step(1);
$('#plX').onclick=()=>{au.pause();curS=null;showPl();renderListen()};
function renderListen(){const a=$('#recSeg');if(!a)return;a.innerHTML=RECS.map(k=>`<button data-rec="${k}" aria-pressed="${k===rec()}">${t('r_'+k)}</button>`).join('');$('#surList').innerHTML=AVS.map(n=>`<button data-play="${n}" class="${n===curS?'p':''}">${esc(sname(n))}</button>`).join('')}

/* ---------- guides ---------- */
let GK='salah',GI=0;const GL=()=>GK==='wudu'?C.WUDU:C.SALAH;
const stepCard=(s,i,fig)=>{const x=s[L]||s.ar;return `<div class="card stp"><div class="sf">${fig}</div><div><span class="tag">${i+1}</span><h3>${esc(x[0])}</h3><p>${esc(x[1])}</p>${s.d?`<p class="dua">${esc(s.d)}</p>`:''}${s.d&&L!=='ar'?`<p class="tr">${esc(s.l)}</p><p>${esc(s.m[L])}</p>`:''}${s.s?`<span class="tag">${esc(s.s)}</span>`:''}</div></div>`};
function renderGuides(){$('#wuduSteps').innerHTML=C.WUDU.map((s,i)=>stepCard(s,i,WFIG[s.f])).join('');$('#salahSteps').innerHTML=C.SALAH.map((s,i)=>stepCard(s,i,POSE[s.f])).join('')}
function openGuide(k){GK=k;GI=0;$('#gd').hidden=false;document.body.style.overflow='hidden';showStep()}
function showStep(){const Ls=GL(),s=Ls[GI],x=s[L]||s.ar;$('#gdT').textContent=GK==='wudu'?t('learnWudu'):t('learnSalah');$('#gdN').textContent=(GI+1)+' / '+Ls.length;$('#gdFig').innerHTML=(GK==='wudu'?WFIG:POSE)[s.f];$('#gdH').textContent=x[0];$('#gdTx').textContent=x[1];$('#gdD').textContent=s.d||'';$('#gdL').textContent=s.d&&L!=='ar'?s.l:'';$('#gdM').textContent=s.d&&L!=='ar'?s.m[L]:'';$('#gdS').textContent=s.s||'';$('#gdSay').textContent=s.fat?'▶ '+t('listenFatiha'):'🔊 '+t('listenBtn');$('#gdPrev').disabled=GI===0;$('#gdNext').disabled=GI===Ls.length-1}
$('#gdSay').onclick=()=>{const s=GL()[GI],x=s[L]||s.ar;if(s.fat){play(1);return}speak(x[0]+'. '+x[1]);if(s.d)setTimeout(()=>speak(s.d,'ar'),200)};
$('#gdPrev').onclick=()=>{if(GI>0){GI--;showStep()}};$('#gdNext').onclick=()=>{if(GI<GL().length-1){GI++;showStep()}};
$('#gdX').onclick=()=>{$('#gd').hidden=true;document.body.style.overflow='';if(TT)TT.stop()};

/* ---------- fasting ---------- */
const noon=(off=0)=>{const d=new Date();d.setHours(12,0,0,0);d.setDate(d.getDate()+off);return d};
const forbidden=h=>(h.m===10&&h.d===1)||(h.m===12&&h.d>=10&&h.d<=13);
const gdate=d=>new Intl.DateTimeFormat(LOC[L],{weekday:'long',day:'numeric',month:'long'}).format(d);
function ramadanInfo(){const h0=hij(noon());if(!h0)return null;if(h0.m===9)return{inRam:true,day:h0.d};for(let i=1;i<400;i++){const h=hij(noon(i));if(h&&h.m===9&&h.d===1)return{days:i,date:noon(i),year:h.y}}return null}
function fastNotes(off){const d=noon(off),h=hij(d),n=[];if(!h||forbidden(h)||h.m===9)return n;const w=d.getDay();if(w===1)n.push(t('fMon'));if(w===4)n.push(t('fThu'));if(h.d>=13&&h.d<=15)n.push(tf('fWhite',h.d));return n}
function nextFast(){for(let i=1;i<40;i++){const n=fastNotes(i);if(n.length)return{i,n,d:noon(i)}}return null}
function renderFast(){const r=ramadanInfo(),el=$('#ramadan');if(!el)return;
el.innerHTML=`<h3>${t('ramadan')}</h3>`+(!r?`<div class="empty">—</div>`:r.inRam?`<div class="big" style="color:var(--ok)">${t('ramMub')}</div><div class="tag">${tf('ramDay',r.day)}</div>`:`<div class="tag">${tf('ramLeft',r.year)}</div><div class="big" style="color:var(--ok)">${r.days} <small style="font-size:20px">${t('days')}</small></div><div class="tag" style="white-space:normal">${tf('ramStarts',gdate(r.date))}</div>`);
const td=fastNotes(0),nf=nextFast();
$('#fastInfo').innerHTML=(td.length?`<div class="row"><span class="g"><b>${t('today')}:</b> ${td.join(', ')}</span></div>`:'')+(nf?`<div class="row"><span class="g"><b>${nf.i===1?t('tomorrow'):esc(gdate(nf.d))}:</b> ${nf.n.join(', ')}</span></div>`:'');
$('#tFast').innerHTML=r?(r.inRam?tf('ramDay',r.day):tf('ramLeftShort',`<b>${r.days}</b>`))+(nf&&nf.i===1?'<br>'+t('tomorrow')+': '+nf.n.join(', '):''):''}

/* ---------- language learning ---------- */
const COURSES={de:{idx:4,tts:'de'},ar:{idx:0,tts:'ar'},ru:{idx:2,tts:'ru'}};
let course=LS.get('fam-course',L==='de'?'ru':'de'),topic=null,lmode='cards',lq=[],li=0,reveal=false,qa=null,score=[0,0];
const meanIdx=()=>{const m={ar:0,ru:2,de:4}[L];return m===COURSES[course].idx?(L==='ar'?2:0):m};
const translit=w=>course==='ar'&&L==='ru'?w[1]:course==='ru'?w[3]:'';
const known=()=>new Set(LS.get('fam-known-'+course,[]));
function setKnown(k,on){const s=known();on?s.add(k):s.delete(k);LS.set('fam-known-'+course,[...s])}
function renderLang(){const c=$('#courses');if(!c)return;
c.innerHTML=Object.keys(COURSES).map(k=>`<button class="course" data-course="${k}" aria-pressed="${k===course}"><b>${t('learn_'+k)}</b><span class="tag" style="white-space:normal">${t('learnD_'+k)}</span></button>`).join('');
const body=$('#langBody'),kn=known();
if(topic==null){body.innerHTML=`<h2>${t('topics')}</h2><div class="topics">${C.TOPICS.map((tp,i)=>{const n=tp.w.filter((_,j)=>kn.has(i+'-'+j)).length;return `<button class="topic" data-topic="${i}"><b>${t('tp_'+tp.k)}</b><div class="bar"><i style="width:${n/tp.w.length*100}%"></i></div><span class="tag">${n} / ${tp.w.length}</span></button>`}).join('')}</div><div class="note">${t('langNote')}</div>`;return}
const tp=C.TOPICS[topic];
body.innerHTML=`<div class="top" style="margin-top:14px"><button data-ltop="back">${L==='ar'?'→':'←'} ${t('topics')}</button><h2 style="margin:0">${t('tp_'+tp.k)}</h2><div class="seg" style="margin:0"><button data-lmode="cards" aria-pressed="${lmode==='cards'}">${t('cards')}</button><button data-lmode="quiz" aria-pressed="${lmode==='quiz'}">${t('quiz')}</button><button data-lmode="list" aria-pressed="${lmode==='list'}">${t('list')}</button></div></div><div id="study"></div>`;
renderStudy()}
const ttsC=()=>COURSES[course].tts;
function startTopic(i){topic=i;const kn=known(),ws=C.TOPICS[i].w.map((w,j)=>j);lq=[...ws.filter(j=>!kn.has(i+'-'+j)),...ws.filter(j=>kn.has(i+'-'+j))];li=0;reveal=false;score=[0,0];qa=null;renderLang()}
function renderStudy(){const st=$('#study'),tp=C.TOPICS[topic],ix=COURSES[course].idx,mi=meanIdx(),kn=known();
const isAr=course==='ar';
if(lmode==='list'){st.innerHTML=`<div class="card" style="margin-top:12px">${tp.w.map((w,j)=>`<div class="row"><button class="x" data-say="${j}" aria-label="${t('listenBtn')}">🔊</button><span class="g"><b class="${isAr?'am':''}" style="${isAr?'font-size:22px':''}" dir="auto">${esc(w[ix])}</b>${translit(w)?`<br><span class="tag">${esc(translit(w))}</span>`:''}</span><span dir="auto">${esc(w[mi])}</span>${kn.has(topic+'-'+j)?'<span class="tag">✓</span>':''}</div>`).join('')}</div>`;return}
if(li>=lq.length){st.innerHTML=`<div class="flash"><div class="w">🎉</div><div class="mean">${lmode==='quiz'?tf('score',score[0],score[1]):t('topicDone')}</div><div class="fctl"><button class="p" data-ltop="again">${t('again')}</button><button data-ltop="back">${t('topics')}</button></div></div>`;return}
const j=lq[li],w=tp.w[j];
if(lmode==='cards'){st.innerHTML=`<div class="flash"><span class="tag">${li+1} / ${lq.length}</span><div class="w ${isAr?'arw':''}" dir="auto">${esc(w[ix])}</div>${translit(w)?`<div class="tl">${esc(translit(w))}</div>`:''}<div><button data-say="${j}">🔊 ${t('listenBtn')}</button></div>${reveal?`<div class="mean" dir="auto">${esc(w[mi])}</div>`:`<button data-lc="show">${t('showMeaning')}</button>`}</div><div class="fctl"><button data-lc="again">${t('notYet')}</button><button class="p" data-lc="know">${t('iKnow')} ✓</button></div>`;return}
if(!qa||qa.j!==j){const others=tp.w.map((_,k)=>k).filter(k=>k!==j).sort(()=>Math.random()-.5).slice(0,3);qa={j,opts:[j,...others].sort(()=>Math.random()-.5),ans:null}}
st.innerHTML=`<div class="flash" style="min-height:180px"><span class="tag">${li+1} / ${lq.length} · ${tf('score',score[0],score[1])}</span><div class="w ${isAr?'arw':''}" dir="auto">${esc(w[ix])}</div>${translit(w)?`<div class="tl">${esc(translit(w))}</div>`:''}<div><button data-say="${j}">🔊</button></div></div><div class="qopt">${qa.opts.map(k=>`<button data-qo="${k}" class="${qa.ans!=null?(k===j?'r':k===qa.ans?'w':''):''}" ${qa.ans!=null?'disabled':''} dir="auto">${esc(tp.w[k][mi])}</button>`).join('')}</div>${qa.ans!=null?`<div class="fctl"><button class="p" data-lc="nextq">${t('next')}</button></div>`:''}`}
function sayWord(j){const w=C.TOPICS[topic].w[j];speak(w[COURSES[course].idx].replace(/\s*\/\s*/g,'، '),ttsC())}
function renderPhrase(){const el=$('#tPhrase');if(!el)return;const all=C.TOPICS.flatMap((tp,i)=>tp.w.map((w,j)=>[i,j]));const n=Math.floor(new Date(today+'T12:00')/864e5)%all.length;const [i,j]=all[n],w=C.TOPICS[i].w[j],ix=COURSES[course].idx;
el.innerHTML=`<div class="pod ${course==='ar'?'am':''}" dir="auto">${esc(w[ix])}</div>${translit(w)?`<div class="tag">${esc(translit(w))}</div>`:''}<div dir="auto">${esc(w[meanIdx()])}</div><div style="display:flex;gap:8px;margin-top:8px"><button data-pod="${i}-${j}">🔊</button><a class="lnk" href="#lang">${t('learn_'+course)}</a></div>`}

/* ---------- expenses ---------- */
let mOff=0;
function renderExp(){const d=new Date();d.setDate(1);d.setMonth(d.getMonth()+mOff);const ym=d.getFullYear()+'-'+pad(d.getMonth()+1);
$('#mName').textContent=new Intl.DateTimeFormat(LOC[L],{month:'long',year:'numeric'}).format(d);
const list=S.exp.filter(x=>(x.date||'').slice(0,7)===ym).sort((a,b)=>(b.date||'').localeCompare(a.date||''));
const tot=list.reduce((s,x)=>s+(+x.amount||0),0);$('#mTotal').textContent=fmtEur(tot);
const by={};list.forEach(x=>by[x.cat]=(by[x.cat]||0)+(+x.amount||0));const mx=Math.max(1,...Object.values(by));
$('#mCats').innerHTML=Object.keys(by).sort((a,b)=>by[b]-by[a]).map(c=>`<div class="cat"><span>${t('c_'+c)}</span><div class="b"><i style="width:${by[c]/mx*100}%"></i></div><b class="num">${fmtEur(by[c])}</b></div>`).join('')||`<div class="empty">${t('noExp')}</div>`;
$('#lExp').innerHTML=list.map(x=>`<div class="row"><span class="g">${t('c_'+x.cat)}${x.note?' · '+U(x.note):''}<br><span class="tag">${esc(fmtD(x.date,{day:'numeric',month:'short'}))} · ${esc(x.who||t('both'))}</span></span><b class="num">${fmtEur(+x.amount)}</b><button class="x" data-del="exp" data-id="${esc(x.id)}" aria-label="${t('del')}">×</button></div>`).join('')}

/* ---------- ICS export ---------- */
const icsEsc=s=>String(s).replace(/\\/g,'\\\\').replace(/;/g,'\\;').replace(/,/g,'\\,').replace(/\n/g,'\\n');
const fold=l=>{const enc=new TextEncoder();let o='',cur='',bytes=0;for(const ch of l){const b=enc.encode(ch).length;if(bytes+b>(o?74:75)){o+=cur+'\r\n ';cur='';bytes=1}cur+=ch;bytes+=b}return o+cur};
const dt=(d,hhmm)=>d.replace(/-/g,'')+'T'+hhmm.replace(':','')+'00';
const utc=ms=>new Date(ms).toISOString().replace(/[-:]/g,'').slice(0,15)+'Z';
const BYD=['SU','MO','TU','WE','TH','FR','SA'];
const dtAdd=(d,hhmm,mins)=>{const x=new Date(d+'T'+hhmm+':00');x.setMinutes(x.getMinutes()+mins);return dt(dkey(x),pad(x.getHours())+':'+pad(x.getMinutes()))};
const dtUtc=(d,hhmm,mins=0)=>utc(new Date(d+'T'+hhmm+':00').getTime()+mins*6e4);
function ev({uid,start,end,title,rrule,alarm='PT0M',allday}){const a=['BEGIN:VEVENT','UID:'+uid+'@baytuna','DTSTAMP:'+utc(Date.now()),allday?'DTSTART;VALUE=DATE:'+start:'DTSTART:'+start];if(end)a.push((allday?'DTEND;VALUE=DATE:':'DTEND:')+end);a.push('SUMMARY:'+icsEsc(title));if(rrule)a.push('RRULE:'+rrule);[alarm].flat().filter(Boolean).forEach(al=>a.push('BEGIN:VALARM','ACTION:DISPLAY','DESCRIPTION:'+icsEsc(title),'TRIGGER:'+al,'END:VALARM'));a.push('END:VEVENT');return a.map(fold).join('\r\n')}
function buildICS(sel){const out=[],my=myName(),l=myLoc();
if(sel.has('pray')){for(let off=0;off<30;off++){const z=zparts(l.tz,new Date(Date.now()+off*864e5)),pt=prayerTimes(z.y,z.mo,z.d,+l.lat,+l.lon,tzOff(l.tz,z.y,z.mo,z.d),l.m),offH=tzOff(l.tz,z.y,z.mo,z.d),ds=z.y+'-'+pad(z.mo)+'-'+pad(z.d);
const alarms=[...(R.p?['PT0M']:[]),...(R.pre>0?['-PT'+R.pre+'M']:[])];if(alarms.length)FIVE.forEach(k=>{const ms=Date.UTC(z.y,z.mo-1,z.d,0,pt[k])-offH*36e5;out.push(ev({uid:'p-'+k+'-'+ds,start:utc(ms),end:utc(ms+10*6e4),title:'🕌 '+t('p_'+k),alarm:alarms}))})}}
if(sel.has('meds')&&R.m)ALL('meds').filter(mine).forEach(x=>(x.times||[]).forEach(tm=>out.push(ev({uid:'m-'+x.id+'-'+tm.replace(':',''),start:dt(today,tm),end:dtAdd(today,tm,10),title:'💊 '+x.name+(x.dose?' – '+x.dose:''),rrule:'FREQ=DAILY'}))));
if(sel.has('rem')&&R.rem!==false){ALL('rem').filter(mine).forEach(x=>{const days=(x.days||[]).map(d=>BYD[d]).join(',');out.push(ev({uid:'r-'+x.id,start:dt(today,x.time),end:dtAdd(today,x.time,10),title:'🔔 '+x.t,rrule:'FREQ=WEEKLY;BYDAY='+(days||BYD.join(','))}))});if(R.q)out.push(ev({uid:'wird',start:dt(today,R.q),end:dtAdd(today,R.q,10),title:'📖 '+t('wirdTime'),rrule:'FREQ=DAILY'}))}
if(sel.has('tasks')&&R.rem!==false){ALL('tasks').filter(x=>mine(x)&&!x.done&&x.due&&x.due>=today).forEach(x=>out.push(ev({uid:'t-'+x.id,start:dtUtc(x.due,'09:00'),end:dtUtc(x.due,'09:00',30),title:'⭐ '+x.t})));
ALL('appts').filter(x=>mine(x)&&x.date>=today).forEach(x=>out.push(ev({uid:'a-'+x.id,start:dtUtc(x.date,x.time||'09:00'),end:dtUtc(x.date,x.time||'09:00',60),title:'📅 '+x.t,alarm:x.time?'-PT1H':'PT0M'})));
ALL('dates').filter(mine).forEach(x=>{const yr=x.kind==='bday'||x.kind==='anniv',ds=yr?nextOcc(x).date:x.date;if(!yr&&x.date<today)return;const ed=new Date(ds+'T12:00');ed.setDate(ed.getDate()+1);out.push(ev({uid:'d-'+x.id,start:ds.replace(/-/g,''),end:dkey(ed).replace(/-/g,''),allday:true,title:({doc:'📄',bday:'🎂',anniv:'💍'}[x.kind]||'📌')+' '+x.t,rrule:yr?'FREQ=YEARLY':null,alarm:'-P'+(+x.rem||30)+'D'}))})}
if(sel.has('fast')&&R.fast){for(let i=1;i<=180;i++){const n=fastNotes(i);if(!n.length)continue;out.push(ev({uid:'f-'+dkey(noon(i)),start:dtUtc(dkey(noon(i-1)),R.fastT||'21:00'),end:dtUtc(dkey(noon(i-1)),R.fastT||'21:00',10),title:'🌙 '+t('tomorrow')+': '+n.join(', ')}))}}
return ['BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//Baytuna//Family//AR','CALSCALE:GREGORIAN','X-WR-CALNAME:'+icsEsc(t('app')),...out,'END:VCALENDAR'].join('\r\n')}

/* ================= reminders tick ================= */
const firedKeep=()=>dkey(new Date(Date.now()-2*864e5));
const fired=new Set((Array.isArray(LS.get('fam-fired',[]))?LS.get('fam-fired',[]):[]).filter(k=>typeof k==='string'&&k.slice(0,10)>=firedKeep()));
const saveFired=()=>LS.set('fam-fired',[...fired].filter(k=>k.slice(0,10)>=firedKeep()));
let lastD=Date.now();
function tick(){if(dkey()!==today){today=dkey();dkC={d:today};LS.set('fam-dk',dkC);if(live)subDay();else{const Lc=LS.get('fam-local',{})||{};S.day=normDay((Lc.days||{})[today])}render()}
calcPT();const nm=nowMin(),h=Math.floor(nm/60),my=myName(),due=m=>nm-m>=0&&nm-m<=15,once=(k,x,kind,tab)=>{if(!fired.has(k)){fired.add(k);saveFired();notify(x,kind,tab)}};
FIVE.forEach(k=>{if(R.p&&due(PT[k]))once(today+k,tf('nPrayer',t('p_'+k)),'p','pray');if(R.pre>0&&nm<PT[k]&&due(PT[k]-R.pre))once(today+k+'pre',tf('nPre',R.pre,t('p_'+k)),'p','pray')});
if(R.d>0&&h>=7&&h<22&&Date.now()-lastD>=R.d*60000){lastD=Date.now();shortI=(shortI+1)%C.SHORT.length;const s=C.SHORT[shortI];renderDk();notify(t('nDhikr')+' '+s[0]+(L!=='ar'?' — '+(L==='ru'?s[1]:s[2]):''))}
if(R.q){const[a,b]=R.q.split(':').map(Number);if(due(a*60+b))once(today+'q',t('wirdTime')+' 📖',null,'quran')}
if(R.m)ALL('meds').forEach(x=>{if(!mine(x))return;(x.times||[]).forEach(tm=>{const[a,b]=tm.split(':').map(Number);if(due(a*60+b)&&!S.day.meds[x.id+'@'+tm])once(today+x.id+tm,tf('nMed',x.name+(x.dose?' – '+x.dose:'')),null,'tasks')})});
if(R.rem!==false){const wd=new Date().getDay();
ALL('rem').forEach(x=>{if(!mine(x)||!(x.days||[]).includes(wd))return;const[a,b]=(x.time||'').split(':').map(Number);if(due(a*60+b))once(today+'r'+x.id,'🔔 '+x.t,null,'tasks')});
ALL('appts').forEach(x=>{if(!mine(x)||x.date!==today||!x.time)return;const[a,b]=x.time.split(':').map(Number);if(due(a*60+b-60))once(today+'a'+x.id,tf('nAppt',x.t,x.time),null,'tasks')});
if(due(9*60)){const n=ALL('tasks').filter(x=>mine(x)&&!x.done&&((x.due&&x.due<=today)||x.pri==='u')).length;if(n)once(today+'tasks',tf('nTasks',n),null,'tasks')}
if(due(10*60))ALL('dates').forEach(x=>{if(!mine(x))return;const d=nextOcc(x).days,r=+x.rem||30;if(d===r||d===7||d===1||d===0)once(today+'d'+x.id,(d===0?t('today'):tf('inDays',d))+': '+x.t,null,'tasks')})}
if(R.fast&&R.fastT){const[a,b]=R.fastT.split(':').map(Number);if(due(a*60+b)){const n=fastNotes(1);if(n.length)once(today+'fast',tf('nFast',n.join(', ')),null,'ibada')}}
drawSky()}

/* ================= events ================= */
const fd=f=>Object.fromEntries(new FormData(f));
function bindForms(){
$('#fShop').onsubmit=e=>{e.preventDefault();const v=fd(e.target);if(v.t.trim())add('shop',{t:v.t.trim(),done:false,by:myName()});e.target.reset()};
$('#fTask').onsubmit=e=>{e.preventDefault();const v=fd(e.target);add('tasks',{t:v.t.trim(),who:v.who,pri:v.pri,due:v.due,done:false},!!v.p);e.target.reset();render()};
$('#fAppt').onsubmit=e=>{e.preventDefault();const v=fd(e.target);add('appts',{t:v.t.trim(),date:v.date,time:v.time,who:v.who},!!v.p);e.target.reset();render()};
$('#fDate').onsubmit=e=>{e.preventDefault();const v=fd(e.target);add('dates',{t:v.t.trim(),date:v.date,kind:v.kind,rem:+v.rem,who:v.who},!!v.p);e.target.reset();render()};
$('#fRem').onsubmit=e=>{e.preventDefault();const v=fd(e.target),days=[0,1,2,3,4,5,6].filter(d=>v['d'+d]);if(!days.length){toast(t('pickDay'));return}add('rem',{t:v.t.trim(),time:v.time,days,who:v.who},!!v.p);e.target.reset();render()};
$('#fExp').onsubmit=e=>{e.preventDefault();const v=fd(e.target),a=parseFloat(String(v.amount).replace(',','.'));if(!(a>0)){toast(t('badAmount'));return}add('exp',{amount:Math.round(a*100)/100,cat:v.cat,who:v.who,date:v.date||today,note:(v.note||'').trim()});e.target.reset();render()};
$('#fMed').onsubmit=async e=>{e.preventDefault();const f=e.target,v=fd(f),file=f.img.files[0];const times=v.times.split(/[,،\s]+/).map(x=>{const m=x.match(/^(\d{1,2})[:.](\d{2})$/);return m&&+m[1]<24&&+m[2]<60?pad(+m[1])+':'+m[2]:null}).filter(Boolean);if(!times.length){toast(t('badTimes'));return}
let img='';if(file&&ASSETS){try{img=(await ASSETS.upload(file)).id}catch(err){toast(t('errUpload'))}}add('meds',{who:v.who,name:v.name.trim(),dose:(v.dose||'').trim(),times,img},!!v.p);f.reset();render()};
const _fm=$('#fMem');if(_fm)_fm.onsubmit=async e=>{e.preventDefault();const f=e.target,v=fd(f),file=$('#memImg').files[0];let img='';if(file){if(!ASSETS)toast(t('noUpload'));else{const b=f.querySelector('button');b.disabled=true;try{img=(await ASSETS.upload(file)).id}catch(err){toast(t('errUpload'))}b.disabled=false}}add('mem',{title:v.title.trim(),date:v.date||today,text:(v.text||'').trim(),img,by:myName()});f.reset()};
$('#fMember').onsubmit=e=>{e.preventDefault();const n=fd(e.target).n.trim();if(n&&!members().includes(n)){S.settings.members=[...members(),n];saveSettings()}e.target.reset()};
$('#clrShop').onclick=()=>S.shop.filter(x=>x.done).forEach(x=>del('shop',x.id));
$('#me').onchange=e=>{me=e.target.value;LS.set('fam-me',me);calcPT();render()};
$('#locPre').innerHTML=opt('','—')+PRESETS.map((p,i)=>opt(i,p[0])).join('');
$('#locPre').onchange=e=>{const p=PRESETS[e.target.value],f=$('#fLoc');if(!p)return;f.name.value=p[0];f.lat.value=p[1];f.lon.value=p[2];f.tz.value=p[3];f.m.value=p[4]};
$('#fLoc').onsubmit=e=>{e.preventDefault();const v=fd(e.target),la=parseFloat(v.lat),lo=parseFloat(v.lon);if(!(Math.abs(la)<=66&&Math.abs(lo)<=180)){toast(t('badCoords'));return}S.settings.locs=[...locs(),{id:'l'+rid(),name:v.name.trim(),lat:la,lon:lo,tz:v.tz,m:v.m}];saveSettings();e.target.reset()};
$('#mPrev').onclick=()=>{mOff--;renderExp()};$('#mNext').onclick=()=>{mOff++;renderExp()};
$('#tNext').onclick=()=>{shortI=(shortI+1)%C.SHORT.length;renderDk()};
$('#tasB').onclick=()=>{tas.n++;if(tas.n%tas.t===0){toast(tf('tasDone',tas.n));chime('rise')}LS.set('fam-tas',tas);$('#tasB').textContent=tas.n};
$('#tasR').onclick=()=>{tas.n=0;LS.set('fam-tas',tas);renderDk()};
$('#openMushaf').onclick=()=>openReader(null);
$$('[data-guide]').forEach(b=>b.onclick=()=>openGuide(b.dataset.guide));
// reminder settings
const RS=()=>{R={...R,p:$('#rP').checked,pre:+$('#rPre').value||0,d:+$('#rD').value||0,q:$('#rQ').value||'',m:$('#rM').checked,rem:$('#rR').checked,tp:$('#rTp').value,to:$('#rTo').value,voice:$('#rV').checked,fast:$('#rF').checked,fastT:$('#rFT').value||'21:00'};LS.set('fam-rem',R)};
const toneOpts=Object.keys(TONES).map(k=>opt(k,t('tone_'+k))).join('');$('#rTp').innerHTML=toneOpts;$('#rTo').innerHTML=toneOpts;
$('#rP').checked=R.p;$('#rPre').value=R.pre;$('#rD').value=R.d;$('#rQ').value=R.q;$('#rM').checked=R.m;$('#rR').checked=R.rem!==false;$('#rTp').value=R.tp;$('#rTo').value=R.to;$('#rV').checked=R.voice;$('#rF').checked=R.fast;$('#rFT').value=R.fastT||'21:00';
['#rP','#rPre','#rD','#rQ','#rM','#rR','#rTp','#rTo','#rV','#rF','#rFT'].forEach(s=>$(s).addEventListener('change',RS));
$('#rTp').addEventListener('change',e=>chime(e.target.value));$('#rTo').addEventListener('change',e=>chime(e.target.value));
$('#rPerm').onclick=async()=>{if(!DESK||!DESK.permissions){paintPerm();toast(t('permUnsupported'));return}try{await DESK.permissions.request(['notifications'])}catch(e){}paintPerm()};
paintPerm();paintIcsExp();
$('#rTest').onclick=async()=>{if(DESK&&DESK.permissions){try{await DESK.permissions.request(['notifications'])}catch(e){}paintPerm()}notify(tf('nPrayer',t('p_asr')),'p','more')};
$('#icsBtn').onclick=async()=>{if(!DL){toast(t('noDl'));return}const sel=new Set($$('[name=ix]:checked').map(i=>i.value));if(!sel.size){toast(t('pickOne'));return}try{await DL.save({filename:'baytuna-'+myName().replace(/[^\p{L}\p{N}]+/gu,'')+'.ics',data:buildICS(sel)});if(sel.has('pray')){LS.set('fam-ics',{at:Date.now()});paintIcsExp()}toast(t('icsSaved'))}catch(e){if(e&&e.code==='host_unavailable')toast(t('icsHost'));else if(!(e&&e.code==='declined'))toast(t('noDl'))}};
$('#backupBtn').onclick=async()=>{const data=JSON.stringify({app:'baytuna',exportedAt:new Date().toISOString(),settings:S.settings,day:S.day,collections:Object.fromEntries(COLS.map(c=>[c,S[c]])),private:S.priv},null,2);const fn='baytuna-backup-'+today+'.json';try{if(DL&&DL.save)await DL.save({filename:fn,data});else{const u=URL.createObjectURL(new Blob([data],{type:'application/json'}));const l=document.createElement('a');l.href=u;l.download=fn;l.click();setTimeout(()=>URL.revokeObjectURL(u),4000)}toast(t('backupDone'))}catch(e){if(!(e&&e.code==='declined'))toast(t('noDl'))}};
renderGuides();setupInstall()}
document.addEventListener('click',e=>{const b=e.target.closest('button,input,[data-pod]');if(!b)return;const d=b.dataset;
if(d.pal){PAL=d.pal;LS.set('fam-palette',PAL);applyLook();return}
if(d.mode){MODE=d.mode;LS.set('fam-mode',MODE);applyLook();return}
if(d.lang){if(d.lang!==L){L=d.lang;LS.set('fam-lang',L);build();fillSur();render()}return}
if(d.del)del(d.del,d.id);
else if(d.a==='shop'){const x=S.shop.find(i=>i.id===d.id);if(x)upd('shop',d.id,{done:!x.done})}
else if(d.a==='task'){const x=ALL('tasks').find(i=>i.id===d.id);if(x)upd('tasks',d.id,{done:!x.done})}
else if(d.dose){if(S.day.meds[d.dose])delete S.day.meds[d.dose];else S.day.meds[d.dose]=true;saveDay()}
else if(d.rmm){const ms=members();ms.splice(+d.rmm,1);S.settings.members=ms;saveSettings()}
else if(d.rml){S.settings.locs=locs().filter(l=>l.id!==d.rml);saveSettings()}
else if(d.flt){FLT=d.flt;LS.set('fam-flt',FLT);render()}
else if(d.qstart)add('quran',{who:d.qstart,page:1,goal:4,khatmat:0});
else if(d.qadd)qAdvance(d.m,+d.qadd);
else if(d.qread)openReader(d.qread);
else if(d.play)play(+d.play);
else if(d.rec){R.rec=d.rec;LS.set('fam-rem',R);if(curS)play(curS);renderListen()}
else if(d.dkt){dkTab=d.dkt;renderDk()}
else if(d.dk){dkC[d.dk]=Math.min(+d.max,(dkC[d.dk]||0)+1);LS.set('fam-dk',dkC);renderDk()}
else if(d.tt){tas.t=+d.tt;LS.set('fam-tas',tas);renderDk()}
else if(d.course){course=d.course;LS.set('fam-course',course);topic=null;renderLang();renderPhrase()}
else if(d.topic)startTopic(+d.topic);
else if(d.ltop==='back'){topic=null;renderLang()}
else if(d.ltop==='again')startTopic(topic);
else if(d.lmode){lmode=d.lmode;li=0;reveal=false;score=[0,0];qa=null;renderLang()}
else if(d.say!=null&&d.say!=='')sayWord(+d.say);
else if(d.pod){const[i,j]=d.pod.split('-').map(Number),w=C.TOPICS[i].w[j];speak(w[COURSES[course].idx],ttsC())}
else if(d.lc==='show'){reveal=true;sayWord(lq[li]);renderStudy()}
else if(d.lc==='know'){setKnown(topic+'-'+lq[li],true);li++;reveal=false;renderStudy()}
else if(d.lc==='again'){lq.push(lq[li]);li++;reveal=false;if(lq.length>40)lq.length=40;renderStudy()}
else if(d.lc==='nextq'){li++;qa=null;renderStudy()}
else if(d.qo!=null&&qa&&qa.ans==null){qa.ans=+d.qo;score[1]++;if(qa.ans===qa.j){score[0]++;setKnown(topic+'-'+qa.j,true);chime('soft')}renderStudy()}});
document.addEventListener('change',e=>{const x=e.target,d=x.dataset;
if(d.ml!==undefined){S.settings.locs=locs();S.settings.memberLoc={...(S.settings.memberLoc||{}),[d.ml]:x.value};saveSettings()}
else if(d.lm){S.settings.locs=locs().map(l=>l.id===d.lm?{...l,m:x.value}:l);saveSettings()}
else if(d.qgoal)upd('quran',d.qgoal,{goal:+x.value});
else if(d.qpage)upd('quran',d.qpage,{page:Math.min(604,Math.max(1,parseInt(x.value)||1))})});
$('#rdX').onclick=closeReader;$('#rdPrev').onclick=()=>showPage(rdPage-1);$('#rdNext').onclick=()=>showPage(rdPage+1);
$('#rdS').onchange=e=>showPage(pageOf(QD.s[+e.target.value]));$('#rdT').onchange=e=>{LS.set('fam-tr',e.target.value);if(QD)showPage(rdPage)};
$('#rdDone').onclick=()=>{if(!rdWho)return;const np=qAdvance(rdWho,1,rdPage);if(np)showPage(np)};
$('#rdAudio').onclick=()=>{if(QD){repLeft=repN;play(surahOf(QD.p[rdPage-1]-1)+1)}};
$('#rdHifz').onclick=()=>{hifz=!hifz;LS.set('fam-hifz',hifz?1:0);paintHifz();if(QD)showPage(rdPage)};
$('#rdHideAll').onclick=()=>{if(!QD)return;for(let i=QD.p[rdPage-1]-1;i<(rdPage<604?QD.p[rdPage]-1:QD.v.length);i++)revealed.delete(i);showPage(rdPage)};
$('#rdShowAll').onclick=()=>{if(!QD)return;for(let i=QD.p[rdPage-1]-1;i<(rdPage<604?QD.p[rdPage]-1:QD.v.length);i++)revealed.add(i);showPage(rdPage)};
$('#rdRep').onclick=()=>{repN=repN>=10?1:repN===1?3:repN===3?5:10;paintHifz()};
let hardIx=-1;$('#rdHardGo').onclick=()=>{if(!QD||!hardSet.size)return;const arr=[...hardSet].sort((x,y)=>x-y);hardIx=(hardIx+1)%arr.length;showPage(pageOf(arr[hardIx]))};
$('#rdP').addEventListener('click',e=>{const hb=e.target.closest('[data-hard]');if(hb){const i=+hb.dataset.hard;hardSet.has(i)?hardSet.delete(i):hardSet.add(i);LS.set('fam-hard',[...hardSet]);showPage(rdPage);return}
const w=e.target.closest('.qw');if(w&&w.classList.contains('hid')){w.classList.remove('hid');const i=+w.dataset.qw;if(![...w.parentNode.querySelectorAll('.qw.hid')].length)revealed.add(i)}});
$('#rdP').addEventListener('keydown',e=>{const w=e.target.closest&&e.target.closest('.qw');if(w&&(e.key==='Enter'||e.key===' ')){e.preventDefault();w.click()}});
addEventListener('keydown',e=>{if($('#rd').hidden)return;const fwd=L==='ar'?'ArrowLeft':'ArrowRight',bk=L==='ar'?'ArrowRight':'ArrowLeft';if(e.key==='Escape')closeReader();else if(e.key===fwd)showPage(rdPage+1);else if(e.key===bk)showPage(rdPage-1)});

/* ================= routing / start ================= */
function route(){const h=location.hash.slice(1),tb=TABS.includes(h)?h:'today';$$('section[data-tab]').forEach(s=>s.classList.toggle('on',s.dataset.tab===tb));$$('nav a').forEach(a=>{if(a.getAttribute('href')==='#'+tb)a.setAttribute('aria-current','page');else a.removeAttribute('aria-current')});if(tb==='today')requestAnimationFrame(drawSky);if(tb==='lang')renderLang()}
addEventListener('hashchange',route);
function dateLine(){const d=new Date();let hj='';try{hj=new Intl.DateTimeFormat((L==='ar'?'ar-SA':L)+'-u-ca-islamic-umalqura-nu-latn',{day:'numeric',month:'long',year:'numeric'}).format(d)}catch(e){}$('#dt').textContent=new Intl.DateTimeFormat(LOC[L],{weekday:'long',day:'numeric',month:'long',year:'numeric'}).format(d)+(hj?' · '+hj:'')}
function setupInstall(){if(!DESK||DESK.notification)return;const d=DESK;Promise.resolve(d.install?d.install.state():'unavailable').catch(()=>'unavailable').then(st=>{const b=$('#install');if(!b)return;if(st==='available'||(st==='installed'&&d.install.open)){b.hidden=false;b.onclick=()=>d.install[st==='installed'?'open':'request']().catch(()=>{})}})}
const skyRO=new ResizeObserver(()=>drawSky());
loadLocal();calcPT();build();render();skyRO.observe(document.body);
setInterval(tickCountdown,1000);setInterval(()=>{tick();dateLine()},20000);setInterval(renderFast,600000);
document.addEventListener('visibilitychange',()=>{if(!document.hidden){tick();dateLine();paintPerm();paintIcsExp()}});
tick();
const use=n=>(window.claude&&window.claude.use)?window.claude.use(n).catch(()=>null):Promise.resolve(null);
use('db').then(db=>{if(db){DB=db;goLive()}else note('localOnly')});
use('user').then(async u=>{try{UID=u&&u.id?await u.id():null}catch(e){UID=null}subPriv()});
use('assets').then(a=>{ASSETS=a;if(!a&&$('#memNote'))$('#memNote').textContent=t('uploadEditors')});
use('tts').then(x=>{TT=x});use('downloads').then(x=>{DL=x});
use('desktop').then(async d=>{DESK=d;paintPerm();if(d&&d.notification){try{const c=document.createElement('canvas');c.width=c.height=256;const x=c.getContext('2d');x.fillStyle='#2f6fdc';x.beginPath();x.roundRect(0,0,256,256,56);x.fill();x.fillStyle='#f2a516';x.beginPath();x.arc(128,150,52,Math.PI,0);x.fill();x.fillStyle='#fff';x.fillRect(40,150,176,10);await d.app.dock.setIcon(c.toDataURL('image/png'))}catch(e){}}else setupInstall()});
}
