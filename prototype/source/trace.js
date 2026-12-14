{
const AE=window.AE,{$,$$,esc,col}=AE;
const INL=[[38.75,9.03,'Addis Ababa → Djibouti, rail and road'],[41.86,9.6,'Addis Ababa → Djibouti, rail and road'],[43.15,11.6,'Djibouti']];
const EU=[[43.15,11.6,'Gulf of Aden'],[43.4,12.6,'Red Sea'],[38.5,20,'Red Sea'],[32.55,29.95,'Suez Canal'],[32.3,31.3,'Mediterranean'],[24,34,'Mediterranean'],[12,37.2,'Mediterranean'],[-5.6,36,'Atlantic'],[-9.5,37,'Atlantic'],[-9.8,43.5,'Bay of Biscay'],[-5.5,48.5,'English Channel'],[1.5,51,'North Sea']];
const AS=[[43.15,11.6,'Gulf of Aden'],[50,12.5,'Arabian Sea'],[65,10,'Indian Ocean'],[80.5,5.6,'Indian Ocean'],[95.5,5.8,'Strait of Malacca'],[103.8,1.25,'South China Sea'],[110,8,'South China Sea'],[117,18,'South China Sea'],[123,25,'East China Sea'],[132,31,'Pacific coast']];
const ROUTES={Hamburg:[...EU,[6,53.8,'North Sea'],[8.3,54,'Elbe'],[9.97,53.55,'Hamburg']],Antwerp:[...EU,[3.4,51.5,'Scheldt'],[4.4,51.25,'Antwerp']],Yokohama:[...AS,[139.65,35.45,'Yokohama']],Oakland:[...AS,[142,36,'North Pacific'],[180,42,'North Pacific'],[210,42,'North Pacific'],[232,38.5,'North Pacific'],[237.7,37.8,'Oakland']]};
const mul=a=>()=>{a|=0;a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296};
const hsh=s=>{let h=2166136261;for(const c of s)h=Math.imul(h^c.charCodeAt(0),16777619);return h>>>0};
function along(poly,f){const d=[0];for(let i=1;i<poly.length;i++)d.push(d[i-1]+Math.hypot(poly[i][0]-poly[i-1][0],poly[i][1]-poly[i-1][1]));
  const t=f*d[d.length-1];let i=1;while(i<poly.length-1&&d[i]<t)i++;const g=(t-d[i-1])/((d[i]-d[i-1])||1);
  return[poly[i-1][0]+(poly[i][0]-poly[i-1][0])*g,poly[i-1][1]+(poly[i][1]-poly[i-1][1])*g,poly[i-1][2]]}
const START=Date.UTC(2026,2,1,21,0);
const fEAT=new Intl.DateTimeFormat('en-GB',{timeZone:'Africa/Addis_Ababa',weekday:'short',day:'2-digit',month:'short',hour:'2-digit',minute:'2-digit'});
const fLoc=new Intl.DateTimeFormat(undefined,{weekday:'short',day:'2-digit',month:'short',hour:'2-digit',minute:'2-digit',timeZoneName:'short'});
const fDay=new Intl.DateTimeFormat('en-GB',{timeZone:'Africa/Addis_Ababa',day:'2-digit',month:'short'});
const fIso=t=>{const d=new Date(t+3*36e5);return d.getUTCFullYear()+'-'+String(d.getUTCMonth()+1).padStart(2,'0')+'-'+String(d.getUTCDate()).padStart(2,'0')+' '+String(d.getUTCHours()).padStart(2,'0')+':'+String(d.getUTCMinutes()).padStart(2,'0')};
const SC={
 typical:{dwell:[26.6,3.0],events:[{at:'dwell',day:2.5,len:7,dT:3.4}],rh:[{frac:.55,len:12,dH:12}],walk:.22},
 clean:{dwell:[25.4,2.6],events:[],rh:[],walk:.16},
 stress:{dwell:[30.4,3.8],events:[],rh:[{frac:.2,len:16,dH:13},{frac:.45,len:12,dH:12},{frac:.78,len:20,dH:14}],walk:.3}};
const TQ={port:'Hamburg',days:60,i:400,sc:'typical',limT:30,limH:70,D:null};
function gen(){
  const {port,days,sc}=TQ,S=SC[sc],N=days*48,r=mul(hsh(port+days+sc)),sea=ROUTES[port],dest=sea[sea.length-1];
  const d1=Math.round(2.5*48),d2=d1+5*48,d3=N-3*48;
  const T=new Float32Array(N),H=new Float32Array(N),lon=new Float32Array(N),lat=new Float32Array(N),leg=new Array(N);
  let wT=0,wH=0;
  for(let i=0;i<N;i++){
    const hr=(i%48)/2,di=Math.sin((hr-9)/24*Math.PI*2);let p,base,rh;
    if(i<d1){p=along(INL,i/d1);base=20.5+4.5*di;rh=56-7*di}
    else if(i<d2){p=[INL[2][0],INL[2][1],'Djibouti port dwell'];base=S.dwell[0]+S.dwell[1]*di;rh=60-8*di}
    else if(i<d3){p=along(sea,(i-d2)/(d3-d2));base=27.2-.32*Math.max(0,Math.abs(p[1])-12)+1.1*di;rh=62}
    else{p=[dest[0],dest[1],port+' terminal dwell'];base=27.2-.32*Math.max(0,Math.abs(dest[1])-12)+2.4*di;rh=60-6*di}
    wT=(wT+(r()-.5)*S.walk)*.985;wH=(wH+(r()-.5)*.8)*.97;
    let eT=0,eH=0;
    S.events.forEach(e=>{const s=d1+Math.round(e.day*48)+26;if(i>=s&&i<s+e.len*2)eT+=e.dT*Math.sin((i-s)/(e.len*2)*Math.PI)});
    S.rh.forEach(e=>{const s=d2+Math.round(e.frac*(d3-d2));if(i>=s&&i<s+e.len*2)eH+=e.dH*Math.sin((i-s)/(e.len*2)*Math.PI)**.5});
    T[i]=base+wT+eT+(r()-.5)*.35;H[i]=Math.max(25,Math.min(96,rh+wH+eH+(r()-.5)*1.1));lon[i]=p[0];lat[i]=p[1];leg[i]=p[2];
  }
  return{N,T,H,lon,lat,leg,sea,dest,d1,d2,d3,ev:[]};
}
function breaches(){const D=TQ.D,ev=[];let cur=null;
  for(let i=0;i<D.N;i++){const bT=D.T[i]>TQ.limT,bH=D.H[i]>TQ.limH,b=bT?'Temperature':bH?'Humidity':null;
    if(b&&(!cur||cur.type!==b)){if(cur)ev.push(cur);cur={type:b,s:i,e:i,peak:bT?D.T[i]:D.H[i],leg:D.leg[i]}}
    else if(b&&cur){cur.e=i;cur.peak=Math.max(cur.peak,bT?D.T[i]:D.H[i])}
    else if(!b&&cur){ev.push(cur);cur=null}}
  if(cur)ev.push(cur);D.ev=ev;
  $('#evN').textContent=ev.length+(ev.length===1?' event':' events');
  $('#ev').innerHTML=ev.length?ev.map(e=>'<li><b>'+fEAT.format(START+e.s*18e5)+'</b><span>'+e.type+' above limit for '+((e.e-e.s+1)/2)+' h, peak '+e.peak.toFixed(1)+(e.type==='Temperature'?' °C':' %')+' · '+esc(e.leg)+' · <button type="button" data-ev="'+e.s+'">Jump to reading</button></span></li>').join(''):'<li><span>No breaches at these limits.</span></li>';
  $('#cTL').textContent='limit '+TQ.limT.toFixed(1)+' °C';$('#cHL').textContent='limit '+TQ.limH+' %';
  if($('#tqDet').open)table();
}
const tqI=$('#tqI');
function rebuild(){TQ.D=gen();tqI.max=TQ.D.N-1;TQ.i=Math.min(TQ.i,TQ.D.N-1);tqI.value=TQ.i;breaches();draw()}
function table(){const D=TQ.D;let h='';
  for(let d=0;d<TQ.days;d++){let mn=99,mx=-99,mh=0,b=0;const a=d*48;for(let i=a;i<a+48;i++){mn=Math.min(mn,D.T[i]);mx=Math.max(mx,D.T[i]);mh=Math.max(mh,D.H[i]);if(D.T[i]>TQ.limT||D.H[i]>TQ.limH)b++}
    h+='<tr><td>'+(d+1)+'</td><td>'+fDay.format(START+a*18e5)+'</td><td>'+esc(D.leg[a+24])+'</td><td>'+mn.toFixed(1)+'</td><td'+(mx>TQ.limT?' class="b"':'')+'>'+mx.toFixed(1)+'</td><td'+(mh>TQ.limH?' class="b"':'')+'>'+mh.toFixed(1)+'</td><td>'+b+'</td></tr>'}
  $('#tqBody').innerHTML=h}
$('#tqDet').addEventListener('toggle',()=>{if($('#tqDet').open)table()});
function proj(W,H){const D=TQ.D,all=[...INL,...D.sea];let x0=1e9,x1=-1e9,y0=1e9,y1=-1e9;all.forEach(([a,b])=>{x0=Math.min(x0,a);x1=Math.max(x1,a);y0=Math.min(y0,b);y1=Math.max(y1,b)});
  x0-=6;x1+=6;y0-=5;y1+=6;const k=Math.min((W-24)/(x1-x0),(H-24)/(y1-y0)),ox=(W-(x1-x0)*k)/2,oy=(H-(y1-y0)*k)/2;return{f:(a,b)=>[ox+(a-x0)*k,oy+(y1-b)*k],x0,x1,y0,y1}}
function map(){const s=$('#tqMap'),W=s.clientWidth,H=s.clientHeight;if(!W)return;const D=TQ.D,P=proj(W,H),f=P.f;let g='';
  for(let a=Math.ceil(P.x0/10)*10;a<=P.x1;a+=10){const[x1,y1]=f(a,P.y1),[x2,y2]=f(a,P.y0);g+='<line x1="'+x1+'" y1="'+y1+'" x2="'+x2+'" y2="'+y2+'" stroke="var(--i-grid)"/>'}
  for(let b=Math.ceil(P.y0/10)*10;b<=P.y1;b+=10){const[x1,y1]=f(P.x0,b),[x2,y2]=f(P.x1,b);g+='<line x1="'+x1+'" y1="'+y1+'" x2="'+x2+'" y2="'+y2+'" stroke="var(--i-grid)"/><text x="'+(x1+4)+'" y="'+(y1-4)+'" font-size="12" fill="var(--i-mut)">'+(b>=0?b+'°N':(-b)+'°S')+'</text>'}
  const path=[...INL,...D.sea.slice(1)].map(p=>f(p[0],p[1]).map(v=>v.toFixed(1)).join(',')).join(' ');
  g+='<polyline points="'+path+'" fill="none" stroke="var(--i-mut)" stroke-width="2" stroke-dasharray="4 5"/>';
  const tr=[];const st=Math.max(1,Math.floor(TQ.i/300));for(let i=0;i<=TQ.i;i+=st)tr.push(f(D.lon[i],D.lat[i]).map(v=>v.toFixed(1)).join(','));tr.push(f(D.lon[TQ.i],D.lat[TQ.i]).join(','));
  g+='<polyline points="'+tr.join(' ')+'" fill="none" stroke="var(--sig)" stroke-width="3" stroke-linejoin="round"/>';
  D.ev.forEach(e=>{const[x,y]=f(D.lon[e.s],D.lat[e.s]);g+='<circle cx="'+x.toFixed(1)+'" cy="'+y.toFixed(1)+'" r="4" fill="var(--flare)"/>'});
  const lab=(p,t,anc,dy)=>{const[x,y]=f(p[0],p[1]);return '<circle cx="'+x+'" cy="'+y+'" r="5" fill="var(--i-bg)" stroke="var(--i-ink)" stroke-width="2"/><text x="'+(x+(anc==='end'?-9:9))+'" y="'+(y+dy)+'" text-anchor="'+anc+'" font-size="13" font-weight="600" fill="var(--i-ink)" style="paint-order:stroke;stroke:var(--i-bg);stroke-width:4px">'+t+'</text>'};
  g+=lab(INL[0],'Addis Ababa','end',14)+lab(INL[2],'Djibouti','start',-6)+lab(D.dest,esc(TQ.port),TQ.port==='Oakland'?'end':'start',-8);
  const[cx,cy]=f(D.lon[TQ.i],D.lat[TQ.i]);const bad=D.T[TQ.i]>TQ.limT||D.H[TQ.i]>TQ.limH;
  g+='<circle cx="'+cx+'" cy="'+cy+'" r="12" fill="none" stroke="'+(bad?'var(--flare)':'var(--sig)')+'" stroke-opacity=".45" stroke-width="2"/><circle cx="'+cx+'" cy="'+cy+'" r="6" fill="'+(bad?'var(--flare)':'var(--sig)')+'"/>';
  s.innerHTML=g}
function chart(cv,arr,thr,lo,hi,isT){const fig=cv.parentElement,W=fig.clientWidth,H=fig.clientHeight;if(!W)return;const dpr=devicePixelRatio||1;
  cv.width=W*dpr;cv.height=H*dpr;const c=cv.getContext('2d');c.setTransform(dpr,0,0,dpr,0,0);
  const D=TQ.D,N=D.N,m={l:42,r:12,t:12,b:24},iw=W-m.l-m.r,ih=H-m.t-m.b,X=i=>m.l+i/(N-1)*iw,Y=v=>m.t+(1-(v-lo)/(hi-lo))*ih;
  const ink=col('--i-ink'),mut=col('--i-mut'),grid=col('--i-grid'),fl=col('--flare'),sig=col('--sig'),amb=col('--amb');
  c.font='12px "IBM Plex Sans",sans-serif';c.fillStyle=mut;c.strokeStyle=grid;c.lineWidth=1;
  for(let k=0;k<=4;k++){const v=lo+k*(hi-lo)/4,y=Y(v);c.beginPath();c.moveTo(m.l,y);c.lineTo(W-m.r,y);c.stroke();c.textAlign='right';c.fillText(Math.round(v),m.l-6,y+4)}
  const ds=TQ.days<=30?5:10;for(let d=0;d<=TQ.days;d+=ds){if(W<520&&d%(ds*2)&&d!==TQ.days)continue;const x=X(Math.min(N-1,d*48));c.textAlign=d===0?'left':d===TQ.days?'right':'center';c.fillText('Day '+d,x,H-6)}
  [[D.d1,'Djibouti'],[D.d3,'Arrive']].forEach(([i,t])=>{const x=X(i);c.strokeStyle=grid;c.setLineDash([2,3]);c.beginPath();c.moveTo(x,m.t);c.lineTo(x,m.t+ih);c.stroke();c.setLineDash([]);if(W>=520){c.textAlign='left';c.fillStyle=mut;c.fillText(t,x+4,m.t+12)}});
  const gr=c.createLinearGradient(0,m.t,0,m.t+ih);gr.addColorStop(0,'rgba(14,122,85,.14)');gr.addColorStop(1,'rgba(14,122,85,0)');c.fillStyle=gr;c.beginPath();c.moveTo(X(0),m.t+ih);for(let i=0;i<N;i+=2)c.lineTo(X(i),Y(arr[i]));c.lineTo(X(N-1),m.t+ih);c.fill();
  c.strokeStyle=amb;c.setLineDash([6,4]);c.beginPath();c.moveTo(m.l,Y(thr));c.lineTo(W-m.r,Y(thr));c.stroke();c.setLineDash([]);
  c.lineWidth=1.4;c.strokeStyle=ink;c.beginPath();for(let i=0;i<N;i++){const x=X(i),y=Y(arr[i]);i?c.lineTo(x,y):c.moveTo(x,y)}c.stroke();
  c.strokeStyle=fl;c.lineWidth=2.4;c.beginPath();let on=false;for(let i=0;i<N;i++){if(arr[i]>thr){const x=X(i),y=Y(arr[i]);on?c.lineTo(x,y):c.moveTo(x,y);on=true}else on=false}c.stroke();
  c.fillStyle=fl;D.ev.forEach(e=>{if(isT===(e.type==='Temperature')){const x=X(e.s);c.beginPath();c.moveTo(x-5,m.t);c.lineTo(x+5,m.t);c.lineTo(x,m.t+7);c.fill()}});
  const x=X(TQ.i),y=Y(arr[TQ.i]);c.strokeStyle=sig;c.lineWidth=1.5;c.beginPath();c.moveTo(x,m.t);c.lineTo(x,m.t+ih);c.stroke();c.fillStyle=arr[TQ.i]>thr?fl:sig;c.beginPath();c.arc(x,y,4.5,0,7);c.fill()}
function draw(){const D=TQ.D,i=TQ.i;if(!D||AE.view!=='trace-iq')return;
  map();chart($('#cT'),D.T,TQ.limT,14,38,true);chart($('#cH'),D.H,TQ.limH,30,95,false);
  $('#rT').textContent=D.T[i].toFixed(1)+' °C';$('#rH').textContent=D.H[i].toFixed(1)+' %';
  const t=START+i*18e5;$('#rEAT').textContent=fEAT.format(t)+' EAT';$('#rLoc').textContent=fLoc.format(t);
  $('#rLeg').textContent=D.leg[i];const ln=((D.lon[i]+540)%360)-180;$('#rPos').textContent=Math.abs(D.lat[i]).toFixed(2)+'°'+(D.lat[i]>=0?'N':'S')+', '+Math.abs(ln).toFixed(2)+'°'+(ln>=0?'E':'W');
  $('#tqN').textContent=(i+1).toLocaleString('en')+' of '+D.N.toLocaleString('en')+' · day '+(Math.floor(i/48)+1);
  const bT=D.T[i]>TQ.limT,bH=D.H[i]>TQ.limH,st=$('#rStat');st.className='stat '+(bT||bH?'bad':'ok');st.textContent=bT?'Breach: temperature above '+TQ.limT.toFixed(1)+' °C':bH?'Breach: humidity above '+TQ.limH+' %':'Within limits · next cloud upload in 30 min';
  $('#tqLegH').textContent='Schematic, not to scale · '+D.leg[i];
  tqI.setAttribute('aria-valuetext','Day '+(Math.floor(i/48)+1)+', '+D.T[i].toFixed(1)+' degrees, '+D.H[i].toFixed(0)+' percent humidity')}
let raf=0;const set=i=>{TQ.i=Math.max(0,Math.min(TQ.D.N-1,Math.round(i)));tqI.value=TQ.i;if(!raf)raf=requestAnimationFrame(()=>{raf=0;draw()})};
tqI.addEventListener('input',()=>{stop();set(+tqI.value)});
$('#tqPort').addEventListener('change',e=>{TQ.port=e.target.value;rebuild()});
$('#tqDays').addEventListener('change',e=>{TQ.days=+e.target.value;rebuild()});
$$('.scen button').forEach(b=>b.addEventListener('click',()=>{TQ.sc=b.dataset.sc;$$('.scen button').forEach(x=>x.setAttribute('aria-pressed',x===b));rebuild()}));
$('#limT').addEventListener('input',e=>{TQ.limT=+e.target.value;$('#limTO').textContent=TQ.limT.toFixed(1)+' °C';breaches();draw()});
$('#limH').addEventListener('input',e=>{TQ.limH=+e.target.value;$('#limHO').textContent=TQ.limH+' %';breaches();draw()});
$('#ev').addEventListener('click',e=>{const b=e.target.closest('[data-ev]');if(b){stop();set(+b.dataset.ev)}});
['cTF','cHF'].forEach(id=>{const f=$('#'+id);const h=e=>{const r=f.getBoundingClientRect();stop();set((e.clientX-r.left-42)/(r.width-54)*(TQ.D.N-1))};f.addEventListener('pointerdown',e=>{f.setPointerCapture(e.pointerId);h(e)});f.addEventListener('pointermove',e=>{if(e.buttons)h(e)})});
$('#csv').addEventListener('click',()=>{const D=TQ.D;let s='reading,time_eat,leg,lat,lon,temp_c,rh_pct,breach\n';for(let i=0;i<D.N;i++)s+=(i+1)+','+fIso(START+i*18e5)+',"'+D.leg[i]+'",'+D.lat[i].toFixed(3)+','+(((D.lon[i]+540)%360)-180).toFixed(3)+','+D.T[i].toFixed(2)+','+D.H[i].toFixed(2)+','+(D.T[i]>TQ.limT||D.H[i]>TQ.limH?1:0)+'\n';
  const m=$('#csvMsg');if(navigator.clipboard&&navigator.clipboard.writeText)navigator.clipboard.writeText(s).then(()=>m.textContent='Copied '+D.N.toLocaleString('en')+' simulated rows.',()=>m.textContent='Copy was blocked by the browser.');else m.textContent='Clipboard unavailable here.'});
let playing=false,last=0;const pb=$('#tqPlay');
function stop(){playing=false;pb.textContent='Play';pb.setAttribute('aria-pressed','false')}
function step(t){if(!playing)return;const dt=last?(t-last)/1000:0;last=t;set(TQ.i+dt*TQ.D.N/24);if(TQ.i>=TQ.D.N-1){stop();return}requestAnimationFrame(step)}
pb.addEventListener('click',()=>{if(playing){stop();return}if(TQ.i>=TQ.D.N-1)TQ.i=0;playing=true;last=0;pb.textContent='Pause';pb.setAttribute('aria-pressed','true');requestAnimationFrame(step)});
const ro=new ResizeObserver(()=>draw());['tqMapF','cTF','cHF'].forEach(id=>ro.observe($('#'+id)));
AE.trace={show(){if(!TQ.D)rebuild();else draw()},TQ};
AE.route();
}
