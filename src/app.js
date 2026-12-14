{
const $=(s,r=document)=>r.querySelector(s),$$=(s,r=document)=>[...r.querySelectorAll(s)];
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const RM=matchMedia('(prefers-reduced-motion: reduce)').matches;
const probe=$('#probe');
const col=n=>{probe.style.color='var('+n+')';return getComputedStyle(probe).color};
const AE=window.AE={$,$$,esc,RM,col,P:0,listeners:[]};
const store={get(k,d){try{const v=localStorage.getItem(k);return v==null?d:JSON.parse(v)}catch(e){return d}},set(k,v){try{localStorage.setItem(k,JSON.stringify(v))}catch(e){}}};

/* ---------- i18n: placeholder strings for glyph testing ---------- */
const I18N={en:{},
 am:{since:'ከ1972 ጀምሮ · አዲስ አበባ',n_about:'ስለ እኛ',n_services:'አገልግሎቶች',n_coffee:'ቡና',n_projects:'ፕሮጀክቶች',n_sites:'ሳይቶች',n_tools:'መሣሪያዎች',n_visits:'ጉብኝቶች',n_contact:'ያግኙን',box:'የናሙና ሳጥን',h1:'ከ1972 ጀምሮ፣ ሊረጋገጥ በሚችል መረጃ።',lead:'ከቡና ፍሬ እስከ ስኒ ያለውን ጉዞ ይከታተሉ፤ የወፍጮ፣ የላብራቶሪ ጥራት ቁጥጥር፣ የማሸጊያ እና የኮንቴይነር ክትትል አገልግሎቶች።',cta1:'ናሙና ሎቶችን ይመልከቱ',cta2:'የTrace IQ ማሳያ',model_h:'ሎቱ የአምራቹ ነው። እኛ አገልግሎቱን እንሰጣለን።',offer_h:'የሚቀርቡ ሎቶች',c0:'የቡና ደን',c1:'ለቀማ',c2:'የማድረቂያ አልጋዎች',c3:'ወፍጮ',c4:'የናሙና ከረጢት',c5:'ባሕር ላይ',c6:'ስኒ'},
 om:{since:'Bara 1972 irraa · Finfinnee',n_about:'Waa’ee keenya',n_services:'Tajaajila',n_coffee:'Buna',n_projects:'Pirojektoota',n_tools:'Meeshaalee',n_contact:'Nu qunnamaa',box:'Saanduqa fakkeenyaa',h1:'Bara 1972 irraa kaasee, ragaa mirkaneeffamuu danda’uun.',cta1:'Lootii fakkeenyaa ilaali',c0:'Bosona bunaa',c6:'Kubbaayyaa'}};
const EN={};$$('[data-i18n]').forEach(e=>EN[e.dataset.i18n]=e.textContent);
let LANG='en';const tr=k=>(I18N[LANG]&&I18N[LANG][k])||EN[k]||k;
function setLang(l){
  LANG=l;document.documentElement.lang=l;let miss=0;
  $$('[data-i18n]').forEach(e=>{const k=e.dataset.i18n,v=I18N[l][k];if(l!=='en'&&!v)miss++;e.textContent=v||EN[k];e.lang=v?l:'en'});
  $$('.lang button').forEach(b=>b.setAttribute('aria-pressed',b.dataset.lang===l));
  const bar=$('#i18nbar');
  if(l==='en')bar.hidden=true;else{bar.hidden=false;bar.textContent='Placeholder strings for glyph and layout testing, not final copy. Client translators supply all '+(l==='am'?'Amharic':'Afaan Oromoo')+' text.'+(miss?' '+miss+' strings here are not translated yet and fall back to English.':'')}
  renderChapters();caption();store.set('ae-lang',l);
}
$$('.lang button').forEach(b=>b.addEventListener('click',()=>setLang(b.dataset.lang)));

/* ---------- film controller (works without GSAP; motion.js upgrades it) ---------- */
const CH=[
 {k:'c0',en:'Shade-grown coffee',ph:'Origin',d:'Coffee grows under the forest canopy in the ADDIS Coffee Project landscape, where the stations buy cherry from outgrowers.'},
 {k:'c1',en:'Harvest',ph:'Cherry',d:'Only ripe red cherry goes into the basket. Tokuma producers keep ownership of their coffee and set their own prices.'},
 {k:'c2',en:'Drying beds',ph:'Processing',d:'Cherry dries on raised beds at the Atoma and Telila stations, which bring year-round jobs, compost delivery and pruning training.'},
 {k:'c3',en:'The Mill',ph:'Milling',d:'Hand picking, colour sorting and blending to grade, with storage and 4-colour jute bag printing.'},
 {k:'c4',en:'Sampler bags',ph:'Packing',d:'Samples travel sealed in Ecotact hermetic sampler bags that hold moisture and aroma in.'},
 {k:'c5',en:'At sea',ph:'Export',d:'From Djibouti, an Ecotact Trace IQ unit logs temperature, humidity and location every 30 minutes.'},
 {k:'c6',en:'Cup',ph:'Verification',d:'The buyer cups the lot against its contract specs and lot passport.'}];
CH.forEach(c=>{EN[c.k]=c.en});AE.CH=CH;AE.cur=0;
const shots=$$('.shot'),tv=$('#tiqV');if(RM&&tv)tv.controls=true;
function renderChapters(){$('#chapters').innerHTML=CH.map((c,i)=>'<button type="button" role="listitem" data-i="'+i+'">'+esc(tr(c.k))+'</button>').join('');caption()}
function caption(){const i=AE.cur;$('#capT').textContent=tr(CH[i].k);$('#capD').textContent=CH[i].d;$('#capPh').textContent=CH[i].ph;$('#capN').textContent='Chapter '+(i+1)+' of '+CH.length;
  $$('#chapters button').forEach((b,j)=>{if(j===i)b.setAttribute('aria-current','step');else b.removeAttribute('aria-current')})}
function video(i){if(!tv)return;if(i>=3&&tv.preload==='none'){tv.preload='auto';tv.load()}if(i===5&&!RM){const p=tv.play();if(p)p.catch(()=>{})}else if(!tv.paused)tv.pause()}
AE.chapter=i=>{if(i===AE.cur)return false;AE.beforeChapter&&AE.beforeChapter();AE.cur=i;caption();video(i);$('#film').dataset.ch=i;AE.onChapter&&AE.onChapter(i);return true};
function show(i){AE.chapter(i);shots.forEach((s,j)=>s.classList.toggle('on',j===i));$('#barI').style.width=(i/(CH.length-1)*100)+'%'}
AE.showShot=show;
$('#chapters').addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;const i=+b.dataset.i;if(AE.filmGoto)AE.filmGoto(i);else show(i)});

/* header */
const hdr=$('#site-h');const solid=()=>hdr.classList.toggle('solid',scrollY>40||(location.hash&&location.hash!=='#site'));addEventListener('scroll',solid,{passive:true});

/* ---------- lots ---------- */
const LOTS=[
 {id:'TKM-AK-N-01',tok:true,producer:'Abrar Keno',name:'Natural',process:'Natural',elev:'1,900–2,100 m',harvest:'2025/26',grade:'G1',score:87.25,notes:['Blueberry','Cacao nib','Jasmine'],moist:10.4,aw:.55,bags:40,status:'available',sample:true,prof:[7,8.5,7,7.5,9,8],img:'l-tokuma',a:'linear-gradient(135deg,#3E0A15,#B3122E)'},
 {id:'TKM-NAN-W-01',tok:true,producer:'Nesru Aba Nura',name:'Washed',process:'Washed',elev:'1,950–2,150 m',harvest:'2025/26',grade:'G1',score:86.5,notes:['Bergamot','Lemon zest','Black tea'],moist:10.1,aw:.53,bags:32,status:'available',sample:true,prof:[9,7,6,9,7.5,7.5],img:'l-tokuma',a:'linear-gradient(135deg,#0C2621,#2E6A55)'},
 {id:'ATM-G1-W-01',tok:false,producer:'Atoma Station',name:'G1 Washed',process:'Washed',elev:'To verify',harvest:'2025/26',grade:'G1',score:86,notes:['Peach','Honeysuckle','Cane sugar'],moist:10.6,aw:.56,bags:120,status:'reserved',sample:true,prof:[8,8,6.5,8.5,7,7],img:'l-atm',a:'linear-gradient(135deg,#123A32,#8A9C66)'},
 {id:'TLL-N-01',tok:false,producer:'Telila Station',name:'Natural',process:'Natural',elev:'To verify',harvest:'2025/26',grade:'G1',score:85.25,notes:['Strawberry','Dark chocolate','Red wine'],moist:10.8,aw:.57,bags:90,status:'available',sample:false,prof:[6.5,8,8,6,8.5,7.5],img:'l-tll',a:'linear-gradient(135deg,#2B0E16,#8A3A2A)'}];
AE.LOTS=LOTS;
const saved=store.get('ae-proto2',{});const consent=saved.consent||{};const cart=saved.cart||{};let cmp=saved.cmp||[];
const persist=()=>store.set('ae-proto2',{consent,cart,cmp});
const F={p:'all',score:84,status:'all',sample:false};
const title=l=>l.tok?(consent[l.id]?'Tokuma · '+l.producer+' '+l.name:'Tokuma smallholder lot · '+l.name):l.producer+' '+l.name;
const eor=l=>l.tok?(consent[l.id]?'<b>'+esc(l.producer)+'</b> · Tokuma Coffee Farmers':'<b>Producer</b> · name shown once consent is on file'):'<span class="ph">To verify</span>';
const ST={available:'Available',reserved:'Reserved',sold:'Sold'};
function contour(seed){let s=seed,r=()=>(s=s*16807%2147483647)/2147483647,g='';for(let k=0;k<9;k++){let d='M-10 '+(20+k*14);for(let x=0;x<=420;x+=30)d+=' Q'+(x+15)+' '+(14+k*14+r()*16-8).toFixed(1)+' '+(x+30)+' '+(20+k*14+r()*10-5).toFixed(1);g+='<path d="'+d+'" fill="none" stroke="#F4F2EA" stroke-opacity="'+(.08+k*.015).toFixed(3)+'"/>'}return g}
function card(l,i){
  const can=l.sample&&l.status!=='sold',on=cmp.includes(l.id),full=cmp.length>=3&&!on;
  return '<article class="lot" aria-labelledby="t-'+esc(l.id)+'"><div class="art" style="--a:'+l.a+'"><img src="media/'+l.img+'.webp" width="800" height="235" alt="" loading="lazy" decoding="async"><span class="stamp s-'+l.status+'"><i></i>'+ST[l.status]+'</span><span class="lid">'+esc(l.id)+'</span></div><div class="bd">'+
  '<h3 id="t-'+esc(l.id)+'">'+esc(title(l))+'</h3><p class="eor">Exporter of record: '+eor(l)+'</p>'+
  '<dl class="ledger"><div><dt>Process</dt><dd>'+l.process+'</dd></div><div><dt>SCA score</dt><dd>'+l.score.toFixed(2)+'</dd></div><div><dt>Elevation</dt><dd>'+esc(l.elev)+'</dd></div><div><dt>Grade</dt><dd>'+l.grade+'</dd></div><div><dt>Harvest</dt><dd>'+l.harvest+'</dd></div><div><dt>Bags</dt><dd>'+l.bags+' × 60 kg</dd></div></dl>'+
  '<div class="tags">'+l.notes.map(n=>'<span>'+esc(n)+'</span>').join('')+'</div><p class="price">Set by producer · Price on request</p>'+
  '<footer><label class="cmp"><input type="checkbox" data-cmp="'+esc(l.id)+'"'+(on?' checked':'')+(full?' disabled':'')+'> Compare'+(full?' (3 max)':'')+'</label><button class="btn" type="button" data-pp="'+esc(l.id)+'">Lot passport</button><button class="btn pri" type="button" data-add="'+esc(l.id)+'"'+(can?'':' disabled')+'>'+(can?'Add sample':'No sample')+'</button></footer></div></article>';
}
function renderLots(){
  const list=LOTS.filter(l=>(F.p==='all'||l.process===F.p)&&l.score>=F.score&&(F.status==='all'||l.status===F.status)&&(!F.sample||l.sample));
  $('#lotGrid').innerHTML=list.length?list.map(l=>card(l,LOTS.indexOf(l))).join(''):'<p class="empty">No lots match. Lower the minimum score or clear a filter.</p>';
  $('#count').textContent=list.length+' of '+LOTS.length+' lots';
  const q=new URLSearchParams();if(F.p!=='all')q.set('process',F.p.toLowerCase());if(F.score>84)q.set('score_min',F.score);if(F.status!=='all')q.set('status',F.status);if(F.sample)q.set('sample','1');
  $('#qs').textContent='/en/coffee'+(q.toString()?'?'+q:'');renderTray();
}
$$('.seg button').forEach(b=>b.addEventListener('click',()=>{F.p=b.dataset.p;$$('.seg button').forEach(x=>x.setAttribute('aria-pressed',x===b));renderLots()}));
$('#fScore').addEventListener('input',e=>{F.score=+e.target.value;$('#fScoreO').textContent=F.score.toFixed(2);renderLots()});
$('#fStatus').addEventListener('change',e=>{F.status=e.target.value;renderLots()});
$('#fSample').addEventListener('change',e=>{F.sample=e.target.checked;renderLots()});
$('#lotGrid').addEventListener('click',e=>{const a=e.target.closest('[data-add]'),p=e.target.closest('[data-pp]');if(a)addSample(a.dataset.add,a);if(p)openPP(p.dataset.pp)});
$('#lotGrid').addEventListener('change',e=>{const c=e.target.closest('[data-cmp]');if(!c)return;const id=c.dataset.cmp;cmp=c.checked?[...new Set([...cmp,id])].slice(0,3):cmp.filter(x=>x!==id);persist();renderLots();const n=$('[data-cmp="'+id+'"]');if(n)n.focus()});

/* compare */
function renderTray(){const t=$('#tray');t.classList.toggle('on',cmp.length>0);$('#trayT').textContent=cmp.length+(cmp.length===1?' lot':' lots')+' selected'+(cmp.length<2?' · pick 2 or 3':'');$('#cmpOpen').disabled=cmp.length<2}
$('#cmpClear').addEventListener('click',()=>{cmp=[];persist();renderLots()});
const CC=['#B3122E','#276E50','#C9A45C'];
function radar(sets,size){
  const ax=['Acidity','Sweetness','Body','Florals','Fruit','Finish'],cx=150,cy=128,r=90;
  const pt=(i,s)=>{const a=-Math.PI/2+i*Math.PI*2/6;return[cx+Math.cos(a)*r*s,cy+Math.sin(a)*r*s]};
  let g='';[.25,.5,.75,1].forEach(s=>{g+='<polygon points="'+ax.map((_,i)=>pt(i,s).join(',')).join(' ')+'" fill="none" stroke="var(--line)"/>'});
  ax.forEach((a,i)=>{const[x,y]=pt(i,1),[lx,ly]=pt(i,1.22);g+='<line x1="'+cx+'" y1="'+cy+'" x2="'+x+'" y2="'+y+'" stroke="var(--line)"/><text x="'+lx.toFixed(1)+'" y="'+(ly+4).toFixed(1)+'" text-anchor="middle">'+a+'</text>'});
  sets.forEach((v,k)=>{g+='<polygon points="'+v.map((s,i)=>pt(i,s/10).join(',')).join(' ')+'" fill="'+CC[k]+'" fill-opacity="'+(sets.length>1?.12:.22)+'" stroke="'+CC[k]+'" stroke-width="2"/>'});
  return '<svg class="radar" viewBox="0 0 300 256" width="100%" style="max-width:'+(size||340)+'px" role="img" aria-label="Flavor profile chart">'+g+'</svg>';
}
$('#cmpOpen').addEventListener('click',()=>{
  const ls=cmp.map(id=>LOTS.find(l=>l.id===id)).filter(Boolean);const best=Math.max(...ls.map(l=>l.score));
  const rows=[['Exporter of record',l=>l.tok?(consent[l.id]?esc(l.producer):'Producer (consent pending)'):'To verify'],['Process',l=>l.process],['SCA score',l=>l.score.toFixed(2),l=>l.score===best],['Grade',l=>l.grade],['Elevation',l=>esc(l.elev)],['Harvest',l=>l.harvest],['Moisture',l=>l.moist+' %'],['Water activity',l=>l.aw.toFixed(2)],['Bags',l=>l.bags+' × 60 kg'],['Status',l=>ST[l.status]],['Sample',l=>l.sample?'In stock':'None'],['Tasting notes',l=>l.notes.map(esc).join(', ')],['Price',()=>'Set by producer · on request']];
  $('#cmpIn').innerHTML='<div class="scroll"><table class="cmpt"><thead><tr><th scope="col"><span class="note">Sample data</span></th>'+ls.map((l,k)=>'<th scope="col"><span style="display:inline-block;width:10px;height:10px;border-radius:50%;background:'+CC[k]+';margin-right:8px"></span>'+esc(title(l))+'</th>').join('')+'</tr></thead><tbody>'+rows.map(r=>'<tr><th scope="row" class="note">'+r[0]+'</th>'+ls.map(l=>'<td'+(r[2]&&r[2](l)?' class="best"':'')+'>'+r[1](l)+'</td>').join('')+'</tr>').join('')+'</tbody></table></div><div style="display:grid;place-items:center;margin-top:18px">'+radar(ls.map(l=>l.prof),420)+'</div>';
  $('#cmpD').showModal();
});

/* passport */
let ppId=null;
function openPP(id){ppId=id;renderPP();const d=$('#pp');if(!d.open)d.showModal()}
function renderPP(){
  const l=LOTS.find(x=>x.id===ppId),can=l.sample&&l.status!=='sold';
  $('#ppIn').innerHTML='<div class="dhead"><div><span class="lid">Lot passport · '+esc(l.id)+'</span><h2 id="ppT" style="margin-top:6px">'+esc(title(l))+'</h2><p class="eor" style="margin-top:8px">Exporter of record: '+eor(l)+'</p></div><button class="x" type="button" data-close aria-label="Close passport">×</button></div>'+
  '<div class="ppgrid"><div><dl class="ledger">'+[['Process',l.process],['SCA score',l.score.toFixed(2)],['Grade',l.grade],['Harvest',l.harvest],['Elevation',l.elev],['Moisture',l.moist+' %'],['Water activity',l.aw.toFixed(2)+' aw'],['Bags',l.bags+' × 60 kg'],['Bag type','Jute + Ecotact liner'],['Status',ST[l.status]],['Region','To verify'],['Zone','To verify']].map(([a,b])=>'<div><dt>'+a+'</dt><dd>'+esc(b)+'</dd></div>').join('')+
  '</dl><div class="tags" style="margin-top:14px">'+l.notes.map(n=>'<span>'+esc(n)+'</span>').join('')+'</div><p class="price" style="margin-top:14px">Set by producer · Price on request</p>'+
  (l.tok?'<label class="consent" for="cons"><input type="checkbox" id="cons"'+(consent[l.id]?' checked':'')+'> Written consent on file (admin toggle): show producer name and photos</label>':'')+
  '<div class="pin"><svg width="28" height="28" viewBox="0 0 28 28" aria-hidden="true"><path d="M14 26s9-8 9-14a9 9 0 0 0-18 0c0 6 9 14 9 14z" fill="var(--cherry)"/><circle cx="14" cy="12" r="3.5" fill="var(--card)"/></svg><span>Map pin at '+(l.tok?'zone':'station')+' level, never farm level. Location to verify.</span></div></div>'+
  '<div style="display:grid;justify-items:center">'+radar([l.prof])+'<p class="note">Illustrative flavor profile from sample data.</p></div></div>'+
  '<div class="ppact"><button class="btn pri" type="button" data-add="'+esc(l.id)+'"'+(can?'':' disabled')+'>'+(can?'Add sample to box':'No sample available')+'</button><button class="btn" type="button" id="pdfB">Spec sheet (PDF)</button><span class="note" id="pdfN" aria-live="polite"></span></div>';
}
$('#pp').addEventListener('click',e=>{const a=e.target.closest('[data-add]');if(a)addSample(a.dataset.add,a);if(e.target.id==='pdfB')$('#pdfN').textContent='In production the server renders this PDF from the lot record.'});
$('#pp').addEventListener('change',e=>{if(e.target.id==='cons'){consent[ppId]=e.target.checked;persist();renderPP();renderLots()}});
$$('dialog').forEach(d=>d.addEventListener('click',e=>{if(e.target===d||e.target.closest('[data-close]'))d.close()}));

/* sample box */
const MAX=5;const total=()=>Object.values(cart).reduce((a,b)=>a+b,0);
function addSample(id,btn){if(total()>=MAX){openCart();$('#fErr').textContent='The box holds 5 samples per request. Remove one to add another.';return}cart[id]=(cart[id]||0)+1;persist();renderCart();if(btn){const t=btn.textContent;btn.textContent='Added ✓';setTimeout(()=>{btn.textContent=t},1000)}}
function renderCart(){
  const n=total();$('#cartN').textContent=n;$('#mI').style.width=(n/MAX*100)+'%';$('#mT').textContent=n+' of '+MAX+' samples'+(n>=MAX?' · box full':'');
  const ids=Object.keys(cart).filter(k=>cart[k]>0&&LOTS.some(l=>l.id===k));
  $('#cartItems').innerHTML=ids.length?ids.map(id=>{const l=LOTS.find(x=>x.id===id);return '<div class="ci"><b>'+esc(title(l))+'</b><div class="qty"><button type="button" data-dec="'+esc(id)+'" aria-label="Remove one">−</button><output>'+cart[id]+'</output><button type="button" data-inc="'+esc(id)+'" aria-label="Add one"'+(n>=MAX?' disabled':'')+'>+</button></div><span class="note">'+esc(id)+' · Ecotact sampler bag</span></div>'}).join(''):'<p class="note">Your box is empty. Add samples from the offer list.</p>';
  $('#reqB').disabled=!n;
}
$('#cartItems').addEventListener('click',e=>{const d=e.target.closest('[data-dec]'),i=e.target.closest('[data-inc]');if(d){cart[d.dataset.dec]--;if(cart[d.dataset.dec]<=0)delete cart[d.dataset.dec]}if(i&&total()<MAX)cart[i.dataset.inc]++;$('#fErr').textContent='';persist();renderCart()});
function openCart(){renderCart();const d=$('#cartD');if(!d.open)d.showModal()}
$('#cartOpen').addEventListener('click',openCart);
const EM=/^[^@\s]+@[^@\s]+\.[^@\s]+$/;
$('#reqF').addEventListener('submit',e=>{e.preventDefault();const bad=[];
  [['fN','name'],['fC','company'],['fE','email'],['fK','country']].forEach(([id,n])=>{const el=$('#'+id),v=el.value.trim(),ok=id==='fE'?EM.test(v):v.length>1;el.setAttribute('aria-invalid',!ok);if(!ok)bad.push(n)});
  if(bad.length){$('#fErr').textContent='Check: '+bad.join(', ')+'.';return}
  $('#fErr').textContent='';$('#reqF').hidden=true;const ok=$('#reqOk');ok.hidden=false;
  ok.innerHTML='<div class="okbox">Request for '+total()+' samples recorded in this prototype. Nothing was sent. In production, confirmation emails go to <b>'+esc($('#fE').value.trim())+'</b> and coffee@addisexporter.com, and staff confirm courier details.</div><button class="btn" type="button" id="again" style="margin-top:12px">Start a new request</button>';
  $('#again').addEventListener('click',()=>{for(const k in cart)delete cart[k];persist();ok.hidden=true;$('#reqF').hidden=false;renderCart()});});
$('#nl').addEventListener('submit',e=>{e.preventDefault();const v=$('#nlE').value.trim();$('#nlMsg').textContent=EM.test(v)?'Prototype: in production we would email '+v+' a confirmation link. Nothing was sent.':'Enter a valid email address.'});

/* ---------- jute bag designer ---------- */
const bc=$('#bagC'),bx=bc.getContext('2d');let logoImg=null;
const weave=(()=>{const c=document.createElement('canvas');c.width=c.height=48;const g=c.getContext('2d');g.fillStyle='#B48E57';g.fillRect(0,0,48,48);let s=5;const r=()=>(s=s*16807%2147483647)/2147483647;
  for(let y=0;y<48;y+=4)for(let x=0;x<48;x+=4){const over=((x+y)/4)%2===0;const t=150+r()*45;g.fillStyle='rgb('+(t+28|0)+','+(t+2|0)+','+(t-48|0)+')';if(over)g.fillRect(x,y+.5,4,3);else g.fillRect(x+.5,y,3,4);g.fillStyle='rgba(60,38,14,.35)';g.fillRect(x+(over?0:3.5),y+(over?3.5:0),over?4:.5,over?.5:4)}
  for(let i=0;i<70;i++){g.strokeStyle='rgba(230,200,140,'+(r()*.25).toFixed(2)+')';g.beginPath();const x=r()*48,y=r()*48;g.moveTo(x,y);g.lineTo(x+r()*8-4,y+r()*8-4);g.stroke()}return c})();
function bagPath(g){g.beginPath();g.moveTo(92,118);g.bezierCurveTo(200,96,400,96,508,118);g.bezierCurveTo(540,260,548,470,520,640);g.bezierCurveTo(420,676,180,676,80,640);g.bezierCurveTo(52,470,60,260,92,118);g.closePath()}
function drawBag(){
  const g=bx,W=600,H=700,ink=($('input[name=ink]:checked')||{}).value||'#1B1A17',liner=$('#bLiner').checked;g.clearRect(0,0,W,H);
  if(liner){g.save();const lg=g.createLinearGradient(120,60,480,110);lg.addColorStop(0,'#8E8A7E');lg.addColorStop(.35,'#E9E4D4');lg.addColorStop(.6,'#B9B3A2');lg.addColorStop(1,'#F2EEE2');g.fillStyle=lg;g.beginPath();g.moveTo(120,124);g.bezierCurveTo(170,52,250,84,300,60);g.bezierCurveTo(360,86,430,48,482,124);g.closePath();g.fill();g.strokeStyle='rgba(60,60,50,.35)';g.stroke();g.restore()}
  g.save();bagPath(g);g.clip();g.fillStyle=g.createPattern(weave,'repeat');g.fillRect(0,0,W,H);
  /* print layer */
  const pc=document.createElement('canvas');pc.width=W;pc.height=H;const p=pc.getContext('2d');p.fillStyle=ink;p.strokeStyle=ink;p.textAlign='center';
  p.lineWidth=5;p.strokeRect(128,178,344,404);p.lineWidth=1.5;p.strokeRect(140,190,320,380);
  if(logoImg){const s=Math.min(220/logoImg.width,130/logoImg.height);const w=logoImg.width*s,h=logoImg.height*s;p.drawImage(logoImg,300-w/2,215+(130-h)/2,w,h);p.globalCompositeOperation='source-atop';p.fillRect(0,200,W,160);p.globalCompositeOperation='source-over'}
  else{p.beginPath();p.arc(300,280,58,0,7);p.lineWidth=3;p.stroke();p.font='italic 300 24px Fraunces, Georgia, serif';p.fillText('your logo',300,288)}
  const l1=$('#bL1').value.toUpperCase().slice(0,24),l2=$('#bL2').value.toUpperCase().slice(0,24),ico=$('#bIco').value.trim();
  let fs=58;p.font='600 '+fs+'px Inter, Arial, sans-serif';while(p.measureText(l1).width>300&&fs>26){fs-=2;p.font='600 '+fs+'px Inter, Arial, sans-serif'}p.fillText(l1,300,410);
  p.font='500 26px Inter, Arial, sans-serif';p.fillText(l2,300,456);p.fillRect(190,478,220,3);
  p.font='500 24px "IBM Plex Mono", monospace';p.fillText(ico?'ICO '+ico:'',300,522);p.font='600 22px Inter, Arial, sans-serif';p.fillText('60 KG',300,556);
  p.globalCompositeOperation='destination-out';let s=3;const r=()=>(s=s*16807%2147483647)/2147483647;for(let i=0;i<5200;i++){p.fillStyle='rgba(0,0,0,'+(r()*.55).toFixed(2)+')';p.fillRect(r()*W,r()*H,1+r()*2.4,1+r()*2.4)}
  g.globalCompositeOperation='multiply';g.globalAlpha=.92;g.drawImage(pc,0,0);g.globalAlpha=1;
  /* volume shading */
  const sh=g.createLinearGradient(60,0,540,0);sh.addColorStop(0,'rgba(40,24,8,.55)');sh.addColorStop(.25,'rgba(255,255,255,0)');sh.addColorStop(.55,'rgba(255,255,255,0)');sh.addColorStop(1,'rgba(40,24,8,.6)');g.fillStyle=sh;g.fillRect(0,0,W,H);
  const sv=g.createLinearGradient(0,100,0,670);sv.addColorStop(0,'rgba(40,24,8,.35)');sv.addColorStop(.2,'rgba(255,255,255,0)');sv.addColorStop(.85,'rgba(40,24,8,.05)');sv.addColorStop(1,'rgba(40,24,8,.5)');g.fillStyle=sv;g.fillRect(0,0,W,H);
  g.globalCompositeOperation='screen';const hl=g.createRadialGradient(230,300,10,230,300,260);hl.addColorStop(0,'rgba(255,236,200,.22)');hl.addColorStop(1,'rgba(255,236,200,0)');g.fillStyle=hl;g.fillRect(0,0,W,H);
  g.restore();g.globalCompositeOperation='source-over';
  g.save();g.strokeStyle='rgba(70,45,15,.75)';g.lineWidth=2;g.setLineDash([9,7]);g.beginPath();g.moveTo(100,140);g.bezierCurveTo(200,118,400,118,500,140);g.stroke();g.restore();
  g.save();bagPath(g);g.strokeStyle='rgba(60,38,14,.5)';g.lineWidth=2;g.stroke();g.restore();
}
AE.drawBag=drawBag;
['bL1','bL2','bIco','bLiner'].forEach(id=>$('#'+id).addEventListener('input',drawBag));$$('input[name=ink]').forEach(r=>r.addEventListener('change',drawBag));
$('#bIco').addEventListener('blur',()=>{const v=$('#bIco').value.trim(),ok=!v||/^\d{3}\/\d{4}\/\d{4}$/.test(v);$('#bIco').setAttribute('aria-invalid',!ok);$('#icoE').textContent=ok?'':'Use the pattern NNN/NNNN/NNNN, digits only.'});
function takeFile(f){const E=$('#logoE');E.textContent='';if(!f)return;
  const isSvg=/svg/.test(f.type)||/\.svg$/i.test(f.name),isPng=f.type==='image/png'||/\.png$/i.test(f.name);
  if(!isSvg&&!isPng){E.textContent='Only SVG or PNG files.';return}if(f.size>2*1024*1024){E.textContent='File is over 2 MB.';return}
  const load=url=>{const im=new Image();im.onload=()=>{if(isPng&&(im.width<300||im.height<150))E.textContent='Low resolution ('+im.width+'×'+im.height+'). Print needs a larger file.';logoImg=im;$('#logoT').textContent=f.name;drawBag()};im.onerror=()=>{E.textContent='This file could not be read as an image.'};im.src=url};
  if(isSvg){f.text().then(t=>{if(/<script|\son\w+\s*=|javascript:/i.test(t)){E.textContent='This SVG contains scripts. Export a plain SVG and try again.';return}load(URL.createObjectURL(new Blob([t],{type:'image/svg+xml'})))})}else load(URL.createObjectURL(f));
}
$('#logo').addEventListener('change',e=>takeFile(e.target.files[0]));
const drop=$('#drop');['dragenter','dragover'].forEach(t=>drop.addEventListener(t,e=>{e.preventDefault();drop.classList.add('over')}));['dragleave','drop'].forEach(t=>drop.addEventListener(t,e=>{e.preventDefault();drop.classList.remove('over')}));drop.addEventListener('drop',e=>takeFile(e.dataTransfer.files[0]));
const stage=$('#bagStage');
stage.addEventListener('pointermove',e=>{if(RM||spinning)return;const r=stage.getBoundingClientRect();bc.style.setProperty('--ry',((e.clientX-r.left)/r.width*24-12).toFixed(1)+'deg');bc.style.setProperty('--rx',(-(e.clientY-r.top)/r.height*12+6).toFixed(1)+'deg')});
stage.addEventListener('pointerleave',()=>{if(!spinning){bc.style.setProperty('--ry','0deg');bc.style.setProperty('--rx','0deg')}});
let spinning=false,spinT=0;
$('#bagSpin').addEventListener('click',e=>{spinning=!spinning;e.currentTarget.setAttribute('aria-pressed',spinning);if(spinning){bc.style.transition='none';const t0=performance.now();const tick=t=>{if(!spinning){bc.style.transition='';bc.style.setProperty('--ry','0deg');return}bc.style.setProperty('--ry',(Math.sin((t-t0)/1100)*28).toFixed(2)+'deg');spinT=requestAnimationFrame(tick)};spinT=requestAnimationFrame(tick)}});
$('#bagPng').addEventListener('click',()=>{$('#pngI').src=bc.toDataURL('image/png');$('#pngD').showModal()});
$('#bagF').addEventListener('submit',e=>{e.preventDefault();const bad=[];const ico=$('#bIco').value.trim(),q=$('#bQty').value.trim(),m=$('#bMail').value.trim();
  if(!/^\d{3}\/\d{4}\/\d{4}$/.test(ico)){bad.push('ICO mark');$('#bIco').setAttribute('aria-invalid','true')}
  if(!/^\d{1,6}$/.test(q)||+q<1){bad.push('number of bags');$('#bQty').setAttribute('aria-invalid','true')}else $('#bQty').setAttribute('aria-invalid','false');
  if(!EM.test(m)){bad.push('email');$('#bMail').setAttribute('aria-invalid','true')}else $('#bMail').setAttribute('aria-invalid','false');
  if(bad.length){$('#bagE').textContent='Check: '+bad.join(', ')+'.';return}$('#bagE').textContent='';
  const ok=$('#bagOk');ok.hidden=false;ok.innerHTML='<div class="okbox">Quote request for '+(+q).toLocaleString('en')+' bags recorded in this prototype. Nothing was sent. In production The Mill receives your design PNG and spec, and replies to '+esc(m)+'.</div>'});

/* ---------- visit planner ---------- */
const pad=n=>String(n).padStart(2,'0');
const ymd=d=>d.getFullYear()+'-'+pad(d.getMonth()+1)+'-'+pad(d.getDate());
const parseD=s=>{const m=/^(\d{4})-(\d{2})-(\d{2})$/.exec(s);return m?{y:+m[1],m:+m[2],d:+m[3]}:null};
{const t=new Date();const a=new Date(t.getFullYear(),t.getMonth(),t.getDate()+28),b=new Date(t.getFullYear(),t.getMonth(),t.getDate()+40);$('#vFrom').value=ymd(a);$('#vTo').value=ymd(b);$('#vFrom').min=ymd(new Date(t.getFullYear(),t.getMonth(),t.getDate()+1))}
let grp=2;const fW=new Intl.DateTimeFormat('en-GB',{weekday:'short',day:'numeric',month:'short',timeZone:'UTC'}),fL=new Intl.DateTimeFormat(undefined,{weekday:'short',day:'numeric',month:'short',hour:'2-digit',minute:'2-digit',timeZoneName:'short'});
const uid='req-'+Math.random().toString(36).slice(2,10);
function ics(){const s=($('input[name=sess]:checked')||{}).value||'',a=parseD($('#vFrom').value),h=+$('#vSlot').value;if(!a)return'';
  const now=new Date(),st=now.getUTCFullYear()+pad(now.getUTCMonth()+1)+pad(now.getUTCDate())+'T'+pad(now.getUTCHours())+pad(now.getUTCMinutes())+'00Z';
  const loc=/Atoma/.test(s)?'Atoma washing station, Ethiopia':/Telila/.test(s)?'Telila washing station, Ethiopia':'Addis Ababa, Ethiopia';
  return ['BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//Addis Exporter//Visit request prototype//EN','BEGIN:VTIMEZONE','TZID:Africa/Addis_Ababa','BEGIN:STANDARD','DTSTART:19700101T000000','TZOFFSETFROM:+0300','TZOFFSETTO:+0300','TZNAME:EAT','END:STANDARD','END:VTIMEZONE','BEGIN:VEVENT','UID:'+uid+'@addisexporter.com','DTSTAMP:'+st,'DTSTART;TZID=Africa/Addis_Ababa:'+a.y+pad(a.m)+pad(a.d)+'T'+pad(h)+'0000','DURATION:PT3H','STATUS:TENTATIVE','SUMMARY:HOLD - '+s+' (pending approval)','LOCATION:'+loc,'DESCRIPTION:Request for '+grp+' people. Not confirmed until Addis Exporter staff approve.','END:VEVENT','END:VCALENDAR'].join('\r\n')}
function ticket(){const s=($('input[name=sess]:checked')||{}).value,a=parseD($('#vFrom').value),b=parseD($('#vTo').value),h=+$('#vSlot').value;
  $('#tSess').textContent=s;$('#tGrp').textContent=grp+(grp===1?' person':' people');$('#tEAT').textContent=pad(h)+':00 EAT';
  if(a&&b){$('#tWin').textContent=fW.format(Date.UTC(a.y,a.m-1,a.d))+' – '+fW.format(Date.UTC(b.y,b.m-1,b.d));$('#tLoc').textContent=fL.format(Date.UTC(a.y,a.m-1,a.d,h-3))}else{$('#tWin').textContent='Choose dates';$('#tLoc').textContent=''}
  $('#ics').textContent=ics()}
['vFrom','vTo','vSlot'].forEach(id=>$('#'+id).addEventListener('input',ticket));$$('input[name=sess]').forEach(r=>r.addEventListener('change',ticket));
$('#gMinus').addEventListener('click',()=>{grp=Math.max(1,grp-1);$('#gN').textContent=grp;ticket()});$('#gPlus').addEventListener('click',()=>{grp=Math.min(12,grp+1);$('#gN').textContent=grp;ticket()});
$('#icsCopy').addEventListener('click',()=>{const t=ics();const done=m=>$('#icsMsg').textContent=m;if(navigator.clipboard&&navigator.clipboard.writeText)navigator.clipboard.writeText(t).then(()=>done('Copied. Paste into a .ics file or your calendar.'),()=>{selectPre();done('Copy was blocked; the text is selected, press Ctrl+C.')});else{selectPre();done('Text selected, press Ctrl+C.')}});
function selectPre(){const r=document.createRange();r.selectNodeContents($('#ics'));const s=getSelection();s.removeAllRanges();s.addRange(r)}
$('#visF').addEventListener('submit',e=>{e.preventDefault();const bad=[];const a=$('#vFrom').value,b=$('#vTo').value;
  if(!a||!b||a>b){bad.push('dates (earliest must be on or before latest)')}
  if(a&&a<$('#vFrom').min)bad.push('earliest date must be in the future');
  if($('#vName').value.trim().length<2){bad.push('name');$('#vName').setAttribute('aria-invalid','true')}else $('#vName').setAttribute('aria-invalid','false');
  if(!EM.test($('#vMail').value.trim())){bad.push('email');$('#vMail').setAttribute('aria-invalid','true')}else $('#vMail').setAttribute('aria-invalid','false');
  if(bad.length){$('#visE').textContent='Check: '+bad.join(', ')+'.';return}
  $('#visE').textContent='';$('#tStat').textContent='submitted · pending approval';$('#icsMsg').textContent='Request recorded in this prototype. Nothing was sent. In production staff review it and email you.'});
ticket();

/* ---------- tokens ---------- */
const lum=rgb=>{const v=rgb.match(/[\d.]+/g).slice(0,3).map(n=>{n/=255;return n<=.03928?n/12.92:((n+.055)/1.055)**2.4});return .2126*v[0]+.7152*v[1]+.0722*v[2]};
const ratio=(a,b)=>{const x=lum(a),y=lum(b);return(Math.max(x,y)+.05)/(Math.min(x,y)+.05)};
function renderTokens(){const bg=col('--bean');const T=[['Green bean','--bean','Ground'],['Ink','--ink','Text'],['Muted','--muted','Secondary text'],['Ripe cherry','--cherry','Action'],['Coffee leaf','--leaf','Verified, status'],['Parchment gold text','--goldt','Labels on light'],['Canopy','--cn','Dark fields'],['Parchment gold','--goldd','Hairlines, labels on canopy'],['Signal','--sig','Instrument: live'],['Amber','--amb','Instrument: limit'],['Flare','--flare','Instrument: breach']];
  $('#sw').innerHTML=T.map(([n,v,u])=>{const c=col(v),onCn=v==='--goldd'||v==='--cn';const ref=v==='--goldd'?col('--cn'):bg;const r=ratio(c,ref);const pass=r>=4.5?'AA text':r>=3?'AA large only':'Not for text';return '<div><i style="background:var('+v+')"></i><p><b>'+n+'</b> · '+u+'<br><code>'+c+'</code><br>'+(v==='--bean'||v==='--cn'?'Ground':r.toFixed(1)+':1'+(v==='--goldd'?' on canopy':'')+' · '+pass)+'</p></div>'}).join('')}

/* ---------- routing & boot ---------- */
const VIEWS=['site','trace-iq','tokens'];
function route(){const h=location.hash.slice(1),v=VIEWS.includes(h)?h:'site';AE.view=v;
  $$('[data-view]').forEach(s=>s.hidden=s.dataset.view!==v);
  $$('.vt').forEach(a=>{if(a.getAttribute('href')==='#'+v)a.setAttribute('aria-current','page');else a.removeAttribute('aria-current')});
  if(v==='trace-iq'&&AE.trace)AE.trace.show();if(v==='tokens')renderTokens();if(v==='site')drawBag();
  AE.listeners.forEach(f=>f(AE.P));solid();AE.onRoute&&AE.onRoute(v)}
AE.route=route;
addEventListener('hashchange',()=>{if(AE.lenis)AE.lenis.scrollTo(0,{immediate:true});else scrollTo(0,0);route()});
document.addEventListener('click',e=>{const a=e.target.closest('[data-go]');if(!a)return;e.preventDefault();const go=()=>{const t=document.getElementById(a.dataset.go);if(!t)return;if(AE.scrollTo)AE.scrollTo(t);else t.scrollIntoView({behavior:RM?'auto':'smooth'})};if(location.hash&&location.hash!=='#site'){location.hash='site';setTimeout(go,80)}else go()});
renderChapters();renderLots();renderCart();
const L0=store.get('ae-lang','en');if(L0!=='en'&&I18N[L0])setLang(L0);
if(document.fonts)document.fonts.ready.then(drawBag);
}
