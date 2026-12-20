// EIDION Phase 9 — device-local profile & preferences. No account, no network.
export const PROFILE_KEY = 'eidion.profile.v1';
export const LANGUAGES = ['en','ml','ar','hi'];
export const THEMES = ['nexus','gold','cyan','violet','mono'];
export const DEFAULTS = Object.freeze({
  displayName:'', language:'en', theme:'nexus', reducedMotion:false,
  voiceRate:1, voicePitch:1, ambientMode:false, confirmBeforeSend:true,
  confirmBeforeSpend:true, confirmBeforeDelete:true, shareAnalytics:false,
});
const clamp=(v,lo,hi,d)=>{const n=Number(v);return Number.isFinite(n)?Math.min(hi,Math.max(lo,n)):d;};
export function sanitiseProfile(input){
  const p=(input&&typeof input==='object'&&!Array.isArray(input))?input:{};
  const name=typeof p.displayName==='string'?p.displayName.replace(/[\u0000-\u001f\u007f]/g,'').trim().slice(0,60):'';
  return {
    displayName:name,
    language:LANGUAGES.includes(p.language)?p.language:DEFAULTS.language,
    theme:THEMES.includes(p.theme)?p.theme:DEFAULTS.theme,
    reducedMotion:p.reducedMotion===true,
    voiceRate:clamp(p.voiceRate,0.5,2,1),
    voicePitch:clamp(p.voicePitch,0.5,2,1),
    ambientMode:p.ambientMode===true,
    // Safety gates default ON; only explicit false disables, never truthy junk.
    confirmBeforeSend:p.confirmBeforeSend!==false,
    confirmBeforeSpend:p.confirmBeforeSpend!==false,
    confirmBeforeDelete:p.confirmBeforeDelete!==false,
    shareAnalytics:p.shareAnalytics===true,
  };
}
export function loadProfile(storage){
  try{const raw=(storage||globalThis.localStorage)?.getItem(PROFILE_KEY);
    return sanitiseProfile(raw?JSON.parse(raw):null);}catch{return {...DEFAULTS};}
}
export function saveProfile(profile,storage){
  const clean=sanitiseProfile(profile);
  try{(storage||globalThis.localStorage)?.setItem(PROFILE_KEY,JSON.stringify(clean));return{ok:true,profile:clean};}
  catch{return{ok:false,profile:clean};}
}
export function greeting(profile,hour=new Date().getHours()){
  const p=sanitiseProfile(profile); const name=p.displayName?`, ${p.displayName}`:'';
  const part=hour<12?'morning':hour<17?'afternoon':'evening';
  const map={
    en:{morning:'Good morning',afternoon:'Good afternoon',evening:'Good evening'},
    ml:{morning:'സുപ്രഭാതം',afternoon:'ശുഭ ഉച്ച',evening:'ശുഭ സന്ധ്യ'},
    ar:{morning:'صباح الخير',afternoon:'طاب يومك',evening:'مساء الخير'},
    hi:{morning:'सुप्रभात',afternoon:'नमस्ते',evening:'शुभ संध्या'},
  };
  return `${map[p.language][part]}${name}`;
}
export function exportProfile(profile){
  return JSON.stringify({format:'eidion.profile',version:1,exportedAt:new Date().toISOString(),profile:sanitiseProfile(profile)},null,2);
}
export function importProfile(text){
  if(typeof text!=='string'||text.length>65536) return {ok:false,error:'Profile file too large or invalid.'};
  let data; try{data=JSON.parse(text);}catch{return{ok:false,error:'Not valid JSON.'};}
  if(!data||data.format!=='eidion.profile'||data.version!==1) return {ok:false,error:'Not an EIDION profile backup.'};
  return {ok:true,profile:sanitiseProfile(data.profile)};
}
export function needsConfirmation(profile,kind){
  const p=sanitiseProfile(profile);
  if(kind==='send')return p.confirmBeforeSend;
  if(kind==='spend')return p.confirmBeforeSpend;
  if(kind==='delete')return p.confirmBeforeDelete;
  return true; // unknown consequential kinds always ask (AEGIS)
}
