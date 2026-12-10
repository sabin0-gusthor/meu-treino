/* Sola: ritmos de corrida (fórmula de Daniels e Gilbert, VDOT) e roteiro da corrida guiada */

/* tempo digitado → segundos. Aceita 26:30, 26.30, 26,30, 2630, 26 (minutos) e 1:05:30 */
export function parseClock(s){
  s=String(s??"").trim();if(!s)return null;
  if(/^\d+$/.test(s)){const n=s.length;if(n<=2)return +s*60;const m=+s.slice(0,n-2),x=+s.slice(n-2);return x<60?m*60+x:null}
  const p=s.split(/[:.,\s]+/).filter(Boolean).map(Number);if(!p.length||p.some(isNaN))return null;
  if(p.length==2)return p[1]<60?p[0]*60+p[1]:null;
  if(p.length==3)return p[1]<60&&p[2]<60?p[0]*3600+p[1]*60+p[2]:null;
  return null;
}
export function clock(sec){sec=Math.max(0,Math.round(sec||0));const h=Math.floor(sec/3600),m=Math.floor(sec%3600/60),s=sec%60;
  return (h?h+":"+String(m).padStart(2,"0"):m)+":"+String(s).padStart(2,"0")}
export const paceTxt=spk=>clock(spk)+"/km";
export const kmTxt=km=>(Math.round(km*100)/100).toLocaleString("pt-BR",{maximumFractionDigits:2});

/* VDOT: custo de O2 da velocidade (m/min) dividido pela fração do VO2máx sustentável no tempo da prova */
const vo2=v=>-4.6+0.182258*v+0.000104*v*v;
const pmax=t=>0.8+0.1894393*Math.exp(-0.012778*t)+0.2989558*Math.exp(-0.1932605*t);
export function vdot(meters,sec){const t=sec/60;return vo2(meters/t)/pmax(t)}
const vAt=(V,pct)=>{const c=4.6+V*pct;return (-0.182258+Math.sqrt(0.182258*0.182258+4*0.000104*c))/(2*0.000104)};
const spk=(V,pct)=>Math.round(60000/vAt(V,pct));
/* E = leve (65–70%), I = tiros (97,5%), T = limiar (88%), J = trote de recuperação (60%) */
export function paces(k5){
  if(!k5||k5<720||k5>3600)return null;
  const V=vdot(5000,k5);
  return {V,E:[spk(V,.70),spk(V,.65)],I:spk(V,.975),T:spk(V,.88),J:spk(V,.60)};
}
export const easyTxt=P=>clock(P.E[0])+"–"+clock(P.E[1])+"/km";

/* roteiro: o texto do plano vira fases com duração (s) ou abertas (null) */
const secOf=(m,s)=>(+m||0)*60+(+s||0);
export function buildPlan(plan){
  const p=String(plan||"");
  let m=p.match(/(\d+)\s*[×x]\s*(\d+)\s*min(?:\s*(\d+)\s*s)?\s*forte\s*\/\s*(\d+)\s*min(?:\s*(\d+)\s*s)?\s*trote/i);
  if(m){const n=+m[1],f=secOf(m[2],m[3]),r=secOf(m[4],m[5]),ph=[{k:"aq",dur:600}];
    for(let i=1;i<=n;i++){ph.push({k:"forte",dur:f,rep:i,of:n});if(i<n)ph.push({k:"trote",dur:r,rep:i,of:n})}
    ph.push({k:"des",dur:300});return ph}
  m=p.match(/(\d+)\s*[×x]\s*(\d+)\s*min(?:\s*(\d+)\s*s)?\s*corrida\s*\/\s*(\d+)\s*min(?:\s*(\d+)\s*s)?\s*caminhada/i);
  if(m){const n=+m[1],f=secOf(m[2],m[3]),r=secOf(m[4],m[5]),ph=[{k:"aqc",dur:300}];
    for(let i=1;i<=n;i++){ph.push({k:"corre",dur:f,rep:i,of:n});if(i<n)ph.push({k:"caminha",dur:r,rep:i,of:n})}
    ph.push({k:"desc",dur:300});return ph}
  if(/teste/i.test(p)){const km=+((p.match(/(\d+(?:[.,]\d+)?)\s*km/)||[0,"5"])[1].replace(",","."));return [{k:"aq",dur:600},{k:"teste",dur:null,km}]}
  m=p.match(/(\d+)\s*min/);if(m)return [{k:"leve",dur:+m[1]*60}];
  m=p.match(/(\d+(?:[.,]\d+)?)\s*km/);if(m)return [{k:"longo",dur:null,km:+m[1].replace(",",".")}];
  return [{k:"leve",dur:null}];
}
export const PH={aq:"Aquecimento",forte:"Forte",trote:"Trote",des:"Desaquecimento",leve:"Corrida leve",longo:"Longão leve",teste:"Teste de 5 km",aqc:"Caminhada de aquecimento",corre:"Correndo",caminha:"Caminhada",desc:"Caminhada final"};
export function phasePace(ph,P){
  if(ph.k=="teste")return "No seu melhor ritmo";
  if(ph.k=="aqc"||ph.k=="caminha"||ph.k=="desc")return "Caminhada rápida";
  if(ph.k=="corre")return P?easyTxt(P):"Ritmo de conversa";
  if(!P)return "";
  if(ph.k=="forte")return paceTxt(P.I);
  if(ph.k=="trote"||ph.k=="aq"||ph.k=="des")return paceTxt(P.J)+" ou mais lento";
  return easyTxt(P);
}
const durTxt=s=>{const m=Math.floor(s/60),r=s%60;return (m?m+(m==1?" minuto":" minutos"):"")+(m&&r?" e ":"")+(r?r+" segundos":"")};
export function sayPhase(ph){
  const d=ph.dur?durTxt(ph.dur):"";
  switch(ph.k){
    case "aq":return `Aquecimento. ${d}, trote bem leve.`;
    case "forte":return `Forte! ${d}. Tiro ${ph.rep} de ${ph.of}.`;
    case "trote":return `Trote. ${d}. Recupera o fôlego.`;
    case "des":return `Desaquecimento. ${d}, bem leve.`;
    case "leve":return `Corrida leve${d?", "+d:""}. Ritmo de conversa.`;
    case "longo":return `Longão leve de ${String(ph.km).replace(".",",")} quilômetros. Ritmo de conversa.`;
    case "aqc":return `Aquecimento. ${d} de caminhada rápida.`;
    case "corre":return `Corre! ${d}, ritmo de conversa. Bloco ${ph.rep} de ${ph.of}.`;
    case "caminha":return `Caminha. ${d}. Recupera o fôlego.`;
    case "desc":return `Caminhada final. ${d}, bem tranquilo.`;
    case "teste":return `Teste de ${String(ph.km).replace(".",",")} quilômetros. Vai no seu melhor ritmo e toca em terminei quando completar.`;
  }
  return "";
}
/* vozes do aparelho: português do Brasil primeiro e, entre elas, as naturais (neurais, aprimoradas, do Google) */
export function voiceScore(v,online){
  const n=(v.name||"")+" "+(v.voiceURI||""),l=String(v.lang||"").replace("_","-");
  if(!/^pt/i.test(l))return -1;
  let s=/^pt-BR/i.test(l)?100:20;
  if(/natural|neural|online|premium|enhanced|aprimorad|melhorad|wavenet|studio|chirp/i.test(n))s+=40;
  if(/google/i.test(n))s+=25;
  if(/luciana|francisca|thalita|antonio|felipe|fernanda/i.test(n))s+=8;
  if(/desktop|compact|espeak|\bmaria\b|\bdaniel\b/i.test(n))s-=30;
  if(online===false&&v.localService===false)s-=100;
  return s;
}
export function rankVoices(list,online){return (list||[]).map(v=>({v,s:voiceScore(v,online)})).filter(o=>o.s>=0).sort((a,b)=>b.s-a.s).map(o=>o.v)}
export const totalPlanned=phs=>phs.every(p=>p.dur)?phs.reduce((a,p)=>a+p.dur,0):null;
