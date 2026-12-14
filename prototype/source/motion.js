{
const AE=window.AE,{$,$$,RM}=AE,html=document.documentElement;
const V={gsap:'3.15.1',lenis:'1.3.30'},LOCAL='../node_modules/',CDN='https://cdn.jsdelivr.net/npm/';
const LIBS={gsap:['gsap/dist/gsap.min.js','gsap@'+V.gsap+'/dist/gsap.min.js'],st:['gsap/dist/ScrollTrigger.min.js','gsap@'+V.gsap+'/dist/ScrollTrigger.min.js'],split:['gsap/dist/SplitText.min.js','gsap@'+V.gsap+'/dist/SplitText.min.js'],lenis:['lenis/dist/lenis.min.js','lenis@'+V.lenis+'/dist/lenis.min.js']};
AE.libSource={};
const add=src=>new Promise((ok,no)=>{const s=document.createElement('script');s.src=src;s.onload=ok;s.onerror=()=>{s.remove();no()};document.head.appendChild(s)});
const load=k=>add(LOCAL+LIBS[k][0]).then(()=>AE.libSource[k]='local',()=>add(CDN+LIBS[k][1]).then(()=>AE.libSource[k]='cdn'));
const done=()=>html.classList.remove('m-pending');
if(RM){done();AE.motion='off: reduced motion'}
else load('gsap').then(()=>Promise.all([load('st'),load('split'),load('lenis')])).then(init).catch(e=>{done();AE.motion='off: libraries unavailable';console.warn('motion libraries unavailable',e)});

function init(){
  const gsap=window.gsap,ST=window.ScrollTrigger,Split=window.SplitText;gsap.registerPlugin(ST,Split);
  const fine=matchMedia('(pointer:fine)').matches;html.classList.add('gs');

  /* Lenis smooth scrolling, driven by the GSAP ticker so ScrollTrigger stays in sync */
  const lenis=new window.Lenis({lerp:.09,smoothWheel:true});AE.lenis=lenis;
  lenis.on('scroll',ST.update);gsap.ticker.add(t=>lenis.raf(t*1000));gsap.ticker.lagSmoothing(0);
  AE.scrollTo=el=>lenis.scrollTo(el,{offset:-90,duration:1.4});
  new MutationObserver(()=>{$$('dialog').some(d=>d.open)?lenis.stop():lenis.start()}).observe(document.body,{attributes:true,subtree:true,attributeFilter:['open']});
  AE.onRoute=()=>requestAnimationFrame(()=>ST.refresh());

  /* Hero intro: BlurText-style word reveal */
  const h1=$('#h1');const sh=new Split(h1,{type:'words'});done();
  gsap.timeline().from(sh.words,{autoAlpha:0,y:28,filter:'blur(14px)',stagger:.075,duration:1.1,ease:'power3.out',onComplete:()=>sh.revert()})
    .from('.hlead',{autoAlpha:0,y:18,duration:.8,ease:'power2.out'},'-=.7').from('.film .cta',{autoAlpha:0,y:14,duration:.7,ease:'power2.out'},'-=.55')
    .from('.cap,.rail',{autoAlpha:0,y:16,duration:.8,ease:'power2.out',stagger:.1,clearProps:'opacity,visibility,transform'},'-=.6');

  /* Pinned scroll film over real photographs */
  const shots=$$('.shot'),kbs=shots.map(s=>s.querySelector('.kb')),N=shots.length;
  shots.forEach((s,i)=>{s.style.transition='none';s.classList.add('on');gsap.set(s,{autoAlpha:1,zIndex:i,clipPath:i?'inset(0% 0% 0% 100%)':'inset(0% 0% 0% 0%)'})});
  const tl=gsap.timeline({defaults:{ease:'none'}});
  tl.fromTo(kbs[0],{scale:1.12},{scale:1,duration:1.35},0).to('.hcopy',{autoAlpha:0,y:-70,duration:.45,ease:'power1.in'},.2).to('#cue',{autoAlpha:0,duration:.2},0);
  for(let i=1;i<N;i++){const t=i-.65;
    tl.fromTo(shots[i],{clipPath:'inset(0% 0% 0% 100%)'},{clipPath:'inset(0% 0% 0% 0%)',duration:.8,ease:'power2.inOut'},t)
      .fromTo(kbs[i],{scale:1.18,xPercent:4},{scale:1.02,xPercent:0,duration:1.7},t)
      .to(kbs[i-1],{xPercent:-7,duration:.8,ease:'power2.inOut'},t);}
  tl.to({},{duration:.45});
  const idxAt=t=>t<.75?0:Math.min(N-1,Math.floor(t-.75)+1);
  const st=ST.create({trigger:'#pinbox',start:'top top',end:()=>'+='+Math.round(innerHeight*(N-1)*.8),pin:true,scrub:.8,anticipatePin:1,animation:tl,
    onUpdate:self=>{$('#barI').style.width=(self.progress*100).toFixed(2)+'%';AE.chapter(idxAt(tl.duration()*self.progress))}});
  AE.filmGoto=i=>{const t=i===0?0:i-.65+.85;lenis.scrollTo(st.start+t/tl.duration()*(st.end-st.start),{duration:1.6})};
  AE.filmST=st;AE.filmTL=tl;
  let capSplit=null;
  AE.beforeChapter=()=>{if(capSplit){capSplit.revert();capSplit=null}};
  AE.onChapter=()=>{capSplit=new Split(['#capT','#capD'],{type:'words'});gsap.from(capSplit.words,{autoAlpha:0,y:10,filter:'blur(6px)',stagger:.02,duration:.45,ease:'power2.out',overwrite:true})};

  /* Our sites: pinned horizontal rail on wide screens, native swipe on phones */
  const mm=gsap.matchMedia();
  mm.add('(min-width: 861px)',()=>{const tr=$('#track');if(!tr)return;
    const dist=()=>Math.max(0,tr.scrollWidth-innerWidth);
    gsap.to(tr,{x:()=>-dist(),ease:'none',scrollTrigger:{trigger:'#sitesPin',start:'top top',end:()=>'+='+dist(),pin:true,scrub:.7,invalidateOnRefresh:true,anticipatePin:1}});
    $$('.scard img',tr).forEach(img=>gsap.fromTo(img,{xPercent:6},{xPercent:-6,ease:'none',scrollTrigger:{trigger:'#sitesPin',start:'top top',end:()=>'+='+dist(),scrub:true}}));});

  /* CountUp */
  $$('.cnt').forEach(el=>{const to=+el.dataset.to;el.textContent='0';ST.create({trigger:el,start:'top 88%',once:true,onEnter:()=>{const o={v:0};gsap.to(o,{v:to,duration:1.8,ease:'power3.out',onUpdate:()=>{el.textContent=Math.round(o.v)}})}})});

  /* ScrollVelocity marquee */
  [['#mq1',-1,38],['#mq2',1,26]].forEach(([sel,dir,base])=>{const r=$(sel);if(!r)return;const c=r.firstElementChild.cloneNode(true);c.setAttribute('aria-hidden','true');r.appendChild(c);
    let x=0;const w=()=>r.scrollWidth/2;gsap.ticker.add((t,dt)=>{const v=Math.min(1800,Math.abs(lenis.velocity||0)*55);x+=dir*(base+v)*dt/1000;const W=w();if(W){x=((x%W)+W)%W-W;gsap.set(r,{x})}})});

  /* ScrollReveal: statement words brighten as they scroll through */
  $$('.srv').forEach(el=>{const sp=new Split(el,{type:'words'});gsap.fromTo(sp.words,{opacity:.14},{opacity:1,stagger:.06,ease:'none',scrollTrigger:{trigger:el,start:'top 82%',end:'bottom 42%',scrub:true}})});

  /* Batched reveals and photo parallax */
  const below=$$('[data-reveal]').filter(e=>e.getBoundingClientRect().top>innerHeight);gsap.set(below,{autoAlpha:0,y:46});
  ST.batch(below,{start:'top 90%',once:true,onEnter:b=>gsap.to(b,{autoAlpha:1,y:0,stagger:.09,duration:1,ease:'power3.out',overwrite:true})});
  $$('.par').forEach(img=>gsap.fromTo(img,{yPercent:-6},{yPercent:6,ease:'none',scrollTrigger:{trigger:img.parentElement,start:'top bottom',end:'bottom top',scrub:true}}));

  if(fine){
    /* Magnet buttons */
    $$('.mag,#cartOpen').forEach(b=>{const xT=gsap.quickTo(b,'x',{duration:.5,ease:'power3.out'}),yT=gsap.quickTo(b,'y',{duration:.5,ease:'power3.out'});
      b.addEventListener('pointermove',e=>{const r=b.getBoundingClientRect();xT((e.clientX-r.left-r.width/2)*.32);yT((e.clientY-r.top-r.height/2)*.4)});
      b.addEventListener('pointerleave',()=>{gsap.to(b,{x:0,y:0,duration:.9,ease:'elastic.out(1,.4)'})})});
    /* TiltedCard + SpotlightCard via delegation, so re-rendered lot cards keep working */
    let tiltEl=null;
    document.addEventListener('pointermove',e=>{
      const sp=e.target.closest&&e.target.closest('.spot');if(sp){const r=sp.getBoundingClientRect();sp.style.setProperty('--mx',(e.clientX-r.left)+'px');sp.style.setProperty('--my',(e.clientY-r.top)+'px')}
      const t=e.target.closest&&e.target.closest('.lot,.tilt');if(tiltEl&&tiltEl!==t){gsap.to(tiltEl,{rotateX:0,rotateY:0,duration:.7,ease:'power3.out'})}tiltEl=t;
      if(t){const r=t.getBoundingClientRect(),px=(e.clientX-r.left)/r.width-.5,py=(e.clientY-r.top)/r.height-.5;gsap.to(t,{rotateY:px*9,rotateX:-py*9,transformPerspective:900,duration:.5,ease:'power2.out'})}},{passive:true});
  }
  addEventListener('load',()=>ST.refresh());
  AE.motion='on';
}
}
