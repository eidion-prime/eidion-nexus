
import './premium.css'
/* Living Neural OS: free, on-device. Emotion chat/voice, gesture+voice, orbit cards, predictive orb, ambient. */
try{
 const root=document.documentElement;root.dataset.emotion='calm';
 const lex={joy:/happy|great|love|awesome|amazing|thanks|excited|win/i,calm:/calm|relax|peace|breathe|quiet|sleep/i,focus:/work|code|build|plan|focus|task|study|create/i,stress:/stress|angry|sad|tired|worried|bad|hate|urgent/i};
 const setEmotion=t=>{for(const k in lex)if(lex[k].test(t||'')){root.dataset.emotion=k;const c=document.querySelector('.emotion-chip');if(c)c.textContent='◉ '+k+' · neural sync';return}};
 const save=t=>{try{const a=JSON.parse(localStorage.getItem('eidion-cmds')||'[]');a.unshift(t);localStorage.setItem('eidion-cmds',JSON.stringify([...new Set(a)].slice(0,5)))}catch(e){}};
 const fillChat=t=>{const i=document.querySelector('textarea,input[type=text],input:not([type])');if(i){i.focus();i.value=t;i.dispatchEvent(new Event('input',{bubbles:true}))}setEmotion(t)};
 const voice=()=>{const R=window.SpeechRecognition||window.webkitSpeechRecognition;if(!R)return;const r=new R();r.lang=navigator.language||'en-US';r.onresult=e=>{const t=e.results[0][0].transcript;fillChat(t);save(t)};r.start()};
 let idle;const arm=()=>{root.dataset.ambient='false';clearTimeout(idle);idle=setTimeout(()=>root.dataset.ambient='true',45000)};
 ['pointerdown','keydown','touchstart'].forEach(e=>addEventListener(e,arm,{passive:true}));arm();
 document.addEventListener('input',e=>{if(e.target.matches('input,textarea'))setEmotion(e.target.value)});
 let sx=0,sy=0;addEventListener('touchstart',e=>{sx=e.touches[0].clientX;sy=e.touches[0].clientY},{passive:true});
 addEventListener('touchend',e=>{const dx=e.changedTouches[0].clientX-sx,dy=e.changedTouches[0].clientY-sy;if(Math.abs(dx)>90&&Math.abs(dx)>Math.abs(dy)){const o=['calm','focus','joy','stress'];root.dataset.emotion=o[(o.indexOf(root.dataset.emotion)+(dx>0?1:3))%4]}else if(dy<-110)voice();else if(dy>110)root.dataset.ambient=root.dataset.ambient==='true'?'false':'true'},{passive:true});
 const mount=()=>{const hero=document.querySelector('.hero');if(!hero||document.querySelector('.predict-orb'))return;
  const chip=document.createElement('div');chip.className='emotion-chip';chip.textContent='◉ calm · neural sync';hero.appendChild(chip);
  const clock=document.createElement('div');clock.className='ambient-clock';const tick=()=>clock.textContent=new Date().toLocaleTimeString([],{hour:'2-digit',minute:'2-digit'})+' · AMBIENT';tick();setInterval(tick,30000);hero.appendChild(clock);
  const orbit=document.createElement('div');orbit.className='orbit-wrap';
  [['✦ Ask EIDION','Help me plan my day'],['🎙 Voice',''],['◐ Ambient','']].forEach(([label,cmd],idx)=>{const b=document.createElement('button');b.className='orbit-card';b.textContent=label;b.onclick=()=>idx===1?voice():idx===2?(root.dataset.ambient='true'):fillChat(cmd);orbit.appendChild(b)});
  hero.after(orbit);
  const brain=document.querySelector('.brain-stage');if(brain)brain.addEventListener('dblclick',()=>root.dataset.ambient=root.dataset.ambient==='true'?'false':'true');
  const orb=document.createElement('button');orb.className='predict-orb';orb.textContent='✦';orb.setAttribute('aria-label','Predictive commands');
  const menu=document.createElement('div');menu.className='predict-menu';
  const h=new Date().getHours();const base=h<12?['Plan my morning','Summarize today']:h<18?['Focus session','What should I do next?']:['Reflect on today','Plan tomorrow'];
  let past=[];try{past=JSON.parse(localStorage.getItem('eidion-cmds')||'[]')}catch(e){}
  [...new Set([...past,...base,'🎙 Speak to EIDION'])].slice(0,5).forEach(t=>{const b=document.createElement('button');b.textContent=t;b.onclick=()=>{menu.classList.remove('open');t.startsWith('🎙')?voice():(fillChat(t),save(t))};menu.appendChild(b)});
  orb.onclick=()=>menu.classList.toggle('open');document.body.append(orb,menu)};
 new MutationObserver(mount).observe(document.body,{childList:true,subtree:true});mount();
 setInterval(()=>{try{root.dataset.speaking=speechSynthesis.speaking?'true':'false'}catch(e){}},600);
}catch(e){}
import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.jsx'

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <App />
  </StrictMode>,
)

if (import.meta.env.PROD && "serviceWorker" in navigator) { window.addEventListener("load", () => { navigator.serviceWorker.register(import.meta.env.BASE_URL + "sw.js").catch(() => {}); }); }
