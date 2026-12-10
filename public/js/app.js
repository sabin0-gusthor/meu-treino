/* Sola — app (PWA) com Firebase */
import {EX,EQ,POOL,GRP,RUN as RUN0,RUNT as RUNT0} from "./data.js";
import * as F from "./fb.js";
import * as R from "./run.js";
import * as PL from "./plano.js";
import {startCadastro} from "./cadastro.js";

const DAYS0=[["seg","Seg","Superiores A","Peito, costas, ombro e braços · o dia mais pesado",0],["ter","Ter","Inferiores A","Foco em quadríceps",-1],["qua","Qua","Push","Peito, ombro e tríceps",1],["qui","Qui","Pull","Costas, bíceps e antebraço",-1],["sex","Sex","Inferiores B","Foco em posterior de coxa",-1],["sab","Sáb","Longão","Só corrida hoje",2],["dom","Dom","Descanso","Recuperação total",-1]];
const WD0=["seg","ter","qua","qui","sex"],WN={seg:"Segunda",ter:"Terça",qua:"Quarta",qui:"Quinta",sex:"Sexta",sab:"Sábado",dom:"Domingo",extra:"Extra"};
const $=id=>document.getElementById(id);
const esc=v=>String(v??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const ymd=d=>d.getFullYear()+"-"+String(d.getMonth()+1).padStart(2,"0")+"-"+String(d.getDate()).padStart(2,"0");
const monday=d=>{const x=d?new Date(d):new Date();x.setHours(12,0,0,0);x.setDate(x.getDate()-((x.getDay()+6)%7));return x};
const pd=s=>{const p=String(s).split("-").map(Number);return new Date(p[0],p[1]-1,p[2],12)};
const WK=ymd(monday()),TODAY=ymd(new Date());
const fmt=n=>{const v=Math.round(Number(n)*2)/2;return isFinite(v)?String(v).replace(".",","):""};
const num=v=>{const n=parseFloat(String(v??"").replace(",","."));return isFinite(n)?n:null};
const dm=s=>{const d=pd(s);return String(d.getDate()).padStart(2,"0")+"/"+String(d.getMonth()+1).padStart(2,"0")};
const WDS=["Dom","Seg","Ter","Qua","Qui","Sex","Sáb"];

/* dados do usuário: Firestore (users/{uid} e users/{uid}/sessions/{dia}) */
/* plano em uso: o original (fixo em data.js) ou o gerado pelo cadastro, salvo em users/{uid}.plan */
let DAYS=DAYS0,WD=WD0,RUN=RUN0,RUNT=RUNT0;
const ST0=()=>({swap:{},custom:{},start:WK,load:{},k5:null,plan:null,prev:null});
let ST=ST0(),SES={},UID=null;
const STATUS={ok:"Sincronizado com a sua conta ✓",saving:"Salvando…",off:"Sem internet: fica salvo no aparelho e sincroniza quando a conexão voltar.",err:"Não consegui salvar agora. Tento de novo na próxima alteração."};
function setStatus(s){const el=$("status");if(el)el.textContent=STATUS[s]||""}
const stateBody=()=>({swap:ST.swap,custom:ST.custom,start:ST.start,load:ST.load,k5:ST.k5??null,plan:ST.plan||null,prev:ST.prev||null,v:3});
const WT={};
function write(key,ref,body){if(WT[key])clearTimeout(WT[key].t);setStatus(navigator.onLine?"saving":"off");
  const run=async()=>{delete WT[key];try{if(body===null)await F.deleteDoc(ref);else await F.setDoc(ref,body);if(navigator.onLine)setStatus("ok")}catch(e){console.warn(e);setStatus("err")}};
  WT[key]={t:setTimeout(run,600),run}}
function flushAll(){Object.keys(WT).forEach(k=>{const w=WT[k];if(w){clearTimeout(w.t);w.run()}})}
document.addEventListener("visibilitychange",()=>{if(document.visibilityState=="hidden")flushAll()});
window.addEventListener("pagehide",flushAll);
function saveState(){if(!UID)return;write("u",F.doc(F.fs,"users",UID),Object.assign(JSON.parse(JSON.stringify(stateBody())),{upd:Date.now()}))}
function saveSes(id){if(!UID)return;const s=SES[id];write("s"+id,F.doc(F.fs,"users",UID,"sessions",id),s?JSON.parse(JSON.stringify(s)):null)}
window.addEventListener("online",()=>setStatus("ok"));
window.addEventListener("offline",()=>setStatus("off"));

/* dados do plano */
const BASE0={};for(const d in EX)BASE0[d]=EX[d].map((e,i)=>({n:e[0],id:e[1],s:e[2],r:e[3],d:e[4],ds:e[5],c:e[6],t:e[7],ab:!!e[8],g:GRP[d][i]}));
let BASE=BASE0;
function applyPlan(){
  const p=ST.plan;
  if(!p||!p.days){DAYS=DAYS0;WD=WD0;RUN=RUN0;RUNT=RUNT0;BASE=BASE0;return}
  const n=Math.round((monday()-pd(ST.start||WK))/864e5/7)+1,cyc=Math.floor((Math.max(1,n)-1)/8);
  const tb=p.run?PL.runTables(p.run.lv,cyc):{w:RUN0,t:RUNT0};RUN=tb.w;RUNT=tb.t;
  BASE={};DAYS=PL.KEYS7.map(k=>{const d=p.days[k]||{},it=(d.it||[]).map(x=>Object.assign({},x)),r=p.run&&d.r>=0&&d.r<3?d.r:-1;BASE[k]=it;
    return [k,PL.SHORT[k],it.length?d.t:(r>=0?RUNT[r][0]:"Descanso"),it.length?d.s:(r>=0?"Só corrida hoje":"Recuperação total"),r]});
  WD=PL.KEYS7.filter(k=>BASE[k].length);
}
const eqOK=()=>{const a=ST.plan&&ST.plan.ans;return a&&PL.EQS[a.local]||null};
const EQOF={};for(const g in POOL)POOL[g][1].forEach(x=>{EQOF[x[1]]=x[2]});
const items=d=>ST.custom[d]?ST.custom[d].items:(BASE[d]||[]);
const altOf=(d,i)=>{const id=ST.swap[d+"-"+i],it=items(d)[i];if(!id||!it)return null;const g=POOL[it.g];return g?g[1].find(x=>x[1]==id)||null:null};
const eff=(d,i)=>{const it=items(d)[i],al=altOf(d,i);return Object.assign({},it,al?{n:al[0],id:al[1],c:"",t:"No lugar de: "+it.n+(al[3]?" · "+al[3]:""),orig:it.n}:{})};
const yt=n=>"https://www.youtube.com/results?search_query="+encodeURIComponent(n+" execução correta");
const todayKey=["dom","seg","ter","qua","qui","sex","sab"][new Date().getDay()];
const dayList=()=>(ST.custom.extra?DAYS.concat([["extra","Extra",ST.custom.extra.name,"Treino gerado",-1]]):DAYS);
const titleOf=d=>ST.custom[d]?ST.custom[d].name:((DAYS.find(x=>x[0]==d)||[])[2]||d);
const runWeek=()=>{const n=Math.round((monday()-pd(ST.start))/864e5/7)+1;return ((Math.max(1,n)-1)%8)+1};
const VIEWS=["hoje","historico"];
const validView=h=>VIEWS.includes(h)||dayList().some(d=>d[0]==h);
let day=validView(location.hash.slice(1))?location.hash.slice(1):"hoje";
const KEYS=["dom","seg","ter","qua","qui","sex","sab"],ORDER=["seg","ter","qua","qui","sex","sab","dom"];
const MESES=["janeiro","fevereiro","março","abril","maio","junho","julho","agosto","setembro","outubro","novembro","dezembro"];
const DIAS=["Domingo","Segunda-feira","Terça-feira","Quarta-feira","Quinta-feira","Sexta-feira","Sábado"];
const kpiTile=(v,l,s)=>`<div class="kpi"><b>${v}</b><span>${l}</span>${s?`<small>${s}</small>`:""}</div>`;
/* arte da pista (identidade da corrida) */
const trackArt=cls=>`<svg class="${cls||"track"}" viewBox="0 0 400 84" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><rect width="400" height="84" fill="#123f78"/>${[0,1,2,3,4,5,6].map(j=>`<circle cx="70" cy="250" r="${190+j*26}" fill="none" stroke="#f3f0ea" stroke-opacity="${j==0||j==6?.85:.5}" stroke-width="${j==0||j==6?3:2}"/>`).join("")}</svg>`;
/* ===== corrida: ritmo-alvo e registro de distância e tempo ===== */
const runIdx=dk=>(DAYS.find(x=>x[0]==dk)||[])[4];
const runPlanOf=dk=>RUN[runWeek()-1][runIdx(dk)];
function paceLine(dk){const p=runPlanOf(dk),P=R.paces(ST.k5);
  if(/teste/i.test(p))return `<p class="pace">Vá no seu melhor ritmo. O tempo vira o seu novo 5 km.</p>`;
  if(/caminhada/.test(p))return `<p class="pace"><span>Correndo <b>${P?R.easyTxt(P):"ritmo de conversa"}</b></span><span>Caminhada <b>rápida</b></span></p>`;
  if(!P)return `<p class="pace off">Informe seu tempo de 5 km para ver o ritmo-alvo.</p><button class="lnk pk" data-prof="1">Informar tempo de 5 km</button>`;
  if(/forte/.test(p))return `<p class="pace"><span>Forte <b>${R.paceTxt(P.I)}</b></span><span>Trote <b>${R.paceTxt(P.J)}</b></span></p>`;
  return `<p class="pace"><span>Ritmo-alvo <b>${R.easyTxt(P)}</b></span></p>`}
const runSum=r=>r&&r.km&&r.sec?`${R.kmTxt(r.km)} km em ${R.clock(r.sec)} (${R.paceTxt(r.sec/r.km)})`:(r&&r.tempo)||"";
const rpaceTxt=r=>r.km&&r.sec?"Ritmo médio: "+R.paceTxt(r.sec/r.km):"Preencha distância e tempo para ver o ritmo médio.";
function runLog(dk,r){r=r||{};const sv=r.strava?`<p class="cap"><span class="strv">Strava</span> ${esc(r.nome||"Corrida importada")}</p>`:"";
  return `<div class="rlog"><div class="rfs"><label class="rf"><span>Distância (km)</span><input class="in rkm" data-day="${dk}" inputmode="decimal" autocomplete="off" placeholder="Ex.: 5,2" value="${r.km?esc(R.kmTxt(r.km)):""}"></label><label class="rf"><span>Tempo (min:seg)</span><input class="in rsec" data-day="${dk}" inputmode="decimal" autocomplete="off" placeholder="Ex.: 31:20" value="${r.sec?R.clock(r.sec):""}"></label></div><p class="rpace">${rpaceTxt(r)}</p>${sv}${r.tempo&&!(r.km&&r.sec)?`<p class="cap">Anotado antes: ${esc(r.tempo)}</p>`:""}</div>`}

/* sessões e progressão */
const sid=d=>TODAY+"-"+d;
function sess(d,create){let s=SES[sid(d)];if(!s&&create){s=SES[sid(d)]={date:TODAY,day:d,title:titleOf(d),ex:[],run:null,upd:Date.now()}}return s}
function entry(s,i,it){let e=s.ex.find(x=>x.i==i);if(!e){e={i,id:it.id,n:it.n,g:it.g,s:it.s,r:it.r,sets:[]};s.ex.push(e)}else if(e.id!=it.id){Object.assign(e,{id:it.id,n:it.n,g:it.g,s:it.s,r:it.r,sets:[]})}return e}
const sorted=()=>Object.values(SES).filter(s=>s&&s.date).sort((a,b)=>a.date<b.date?1:a.date>b.date?-1:(b.upd||0)-(a.upd||0));
const okSets=e=>(e&&e.sets||[]).filter(x=>x&&x.ok);
function perfs(id,before){const out=[];for(const s of sorted()){if(before&&s.date>=TODAY)continue;for(const e of s.ex||[]){if(e.id==id&&okSets(e).length)out.push({date:s.date,sets:okSets(e)})}}return out}
const isTime=r=>/\d\s?s\b/.test(r);
const rng=r=>{const n=(String(r).match(/\d+/g)||["10"]).map(Number);return [n[0],n[1]||n[0]]};
const planKg=it=>{const m=String(it.c||"").match(/\d+[.,]?\d*/);return m?num(m[0]):null};
function suggest(it,d,i){
  const [lo,hi]=rng(it.r),tm=isTime(it.r),ps=perfs(it.id,true),eq=EQOF[it.id]||"",big=["quad","post","pant","adutor"].includes(it.g);
  const inc=eq=="h"||eq=="b"?2:(eq=="m"||eq=="p")?(big?5:2.5):0;
  const legacy=num(ST.load[d+"-"+i+"-"+it.id]);
  if(!ps.length){const k=legacy??planKg(it);return {kg:k,reps:tm?lo:hi,txt:tm?"Primeira vez: segure "+lo+" s com boa postura.":k?"Primeira vez: comece com "+fmt(k)+" kg e anote o que fizer.":"Primeira vez: ache a carga em que a última repetição sai difícil, sobrando umas 2."}}
  const L=ps[0].sets,kgs=L.map(x=>num(x.kg)).filter(x=>x!=null),k0=kgs.length?Math.max(...kgs):null,reps=L.map(x=>num(x.reps)||0);
  const last=(k0!=null?fmt(k0)+" kg × ":"")+reps.join(", ")+(tm?" s":"")+" em "+dm(ps[0].date);
  const top=L.length>=it.s&&reps.every(r=>r>=hi),below=reps.filter(r=>r<lo).length;
  if(tm)return top?{kg:k0,reps:hi+5,txt:"Bateu "+hi+" s em todas! Tente "+(hi+5)+" s ou uma variação mais difícil. Última: "+last}:{kg:k0,reps:Math.min(hi,Math.max(...reps)+5),txt:"Busque +5 s. Última: "+last};
  if(top&&inc&&k0!=null){const k=k0+inc;return {kg:k,reps:lo,txt:"Hora de subir: "+fmt(k)+" kg. Você bateu "+hi+" repetições em todas as séries. Última: "+last,up:1}}
  if(top)return {kg:k0,reps:hi,txt:"Bateu o topo da faixa! Aumente a carga ou use uma variação mais difícil. Última: "+last,up:1};
  if(below>=2){const p2=ps[1];const was=p2&&p2.sets.map(x=>num(x.reps)||0).filter(r=>r<lo).length>=2;
    if(was&&k0){const k=Math.round(k0*.9*2)/2;return {kg:k,reps:lo,txt:"Duas vezes abaixo de "+lo+" repetições: reduza para "+fmt(k)+" kg e reconstrua. Última: "+last}}
    return {kg:k0,reps:lo,txt:"Mantenha "+(k0!=null?fmt(k0)+" kg":"a carga")+" e foque em chegar a "+lo+" repetições. Última: "+last}}
  const t=Math.min(hi,Math.max(lo,Math.min(...reps)+1));
  return {kg:k0,reps:t,txt:"Mantenha "+(k0!=null?fmt(k0)+" kg":"a carga")+" e tente "+t+" repetições em cada série. Última: "+last};
}
function spark(id){
  const pts=perfs(id,false).map(p=>({d:p.date,k:Math.max(...p.sets.map(x=>num(x.kg)||0))})).filter(p=>p.k>0).reverse().slice(-10);
  if(pts.length<2)return "";
  const mn=Math.min(...pts.map(p=>p.k)),mx=Math.max(...pts.map(p=>p.k)),sp=mx-mn||1;
  const xy=pts.map((p,j)=>[(j/(pts.length-1))*100,32-((p.k-mn)/sp)*26]);
  return `<div class="spark"><svg viewBox="0 0 100 36" preserveAspectRatio="none" aria-hidden="true"><polyline points="${xy.map(a=>a[0].toFixed(1)+","+a[1].toFixed(1)).join(" ")}" fill="none" stroke="#ff4d2e" stroke-width="2" vector-effect="non-scaling-stroke"/></svg><span>Evolução: ${fmt(pts[0].k)} → ${fmt(pts[pts.length-1].k)} kg em ${pts.length} treinos</span></div>`;
}

/* render */
function render(){
  const DL=dayList();if(!VIEWS.includes(day)&&!DL.some(d=>d[0]==day))day=todayKey;
  syncTabs();
  $("days").innerHTML=DL.map(d=>`<button class="chip${d[0]==day?" on":""}${d[0]==todayKey?" today":""}" data-d="${d[0]}" aria-current="${d[0]==day}"><b>${d[1]}</b><small>${esc(ST.custom[d[0]]?ST.custom[d[0]].name:d[2])}</small></button>`).join("")+`<button class="chip gen" data-gen="1"><b>+</b><small>Gerar treino</small></button>`;
  if(day=="historico"){renderHist();return}
  if(day=="hoje"){renderToday();return}
  const D=DL.find(d=>d[0]==day),ex=items(day),cu=ST.custom[day],S0=sess(day,false);
  let tot=0,got=0;
  const cards=ex.map((_,i)=>{
    const it=eff(day,i),e=S0?S0.ex.find(x=>x.i==i&&x.id==it.id):null,sg=suggest(it,day,i),tm=isTime(it.r);
    let c=0;const rows=Array.from({length:it.s},(_,j)=>{const x=e&&e.sets[j]||{},on=!!x.ok;if(on)c++;
      return `<div class="sr${on?" on":""}"><span class="sn">${j+1}</span><input class="kg" data-i="${i}" data-j="${j}" inputmode="decimal" autocomplete="off" aria-label="Carga da série ${j+1}" placeholder="${sg.kg!=null?fmt(sg.kg):"kg"}" value="${x.kg!=null&&x.kg!==""?esc(fmt(x.kg)):""}"><span class="u">kg ×</span><input class="rp" data-i="${i}" data-j="${j}" inputmode="numeric" autocomplete="off" aria-label="Repetições da série ${j+1}" placeholder="${sg.reps}" value="${x.reps!=null&&x.reps!==""?esc(x.reps):""}"><span class="u">${tm?"s":"reps"}</span><button class="ck" data-i="${i}" data-j="${j}" aria-pressed="${on}" aria-label="Concluir série ${j+1}">✓</button></div>`}).join("");
    tot+=it.s;got+=c;
    return `<article class="ex${c==it.s?" ok":""}"><div class="anim"><img src="img/${it.id}-0.jpg" alt="${esc(it.n)}, posição inicial" loading="lazy"><img class="b" src="img/${it.id}-1.jpg" alt="" loading="lazy"><span class="no">${i+1}</span>${it.ab?'<span class="tag">Abdômen</span>':""}</div><div class="body"><h3>${esc(it.n)}</h3><p class="rx"><b>${it.s} × ${it.r}</b><span>descanso ${it.d}</span></p><p class="sug${sg.up?" up":""}">${esc(sg.txt)}</p>${it.t?`<p class="tip">${esc(it.t)}</p>`:""}${spark(it.id)}<div class="sets2">${rows}</div><div class="acts"><a class="vid" href="${yt(it.n)}" target="_blank" rel="noopener">▶ Ver vídeo</a><button class="ghost swap" data-i="${i}">⇄ Trocar</button></div></div></article>`}).join("");
  let run="";
  if(D[4]>=0){const w=runWeek(),t=RUNT[D[4]],r=S0&&S0.run||{},on=!!r.ok;
    run=`<article class="run${on?" ok":""}">${trackArt()}<div class="body"><h3>${t[0]}</h3><p class="big">${RUN[w-1][D[4]]}</p>${paceLine(day)}<p class="tip">Semana ${w} de 8 do plano de corrida. ${t[1]}</p>${runLog(day,r)}<div class="acts"><button class="done${on?" on":""}" data-run="${day}" aria-pressed="${on}">${on?"Corrida feita ✓":"Marcar corrida como feita"}</button>${on?"":`<button class="lnk" data-frun="${day}">Corrida guiada</button>`}</div></div></article>`;
    if(D[4]==2){tot+=1;if(on)got+=1}}
  const series=ex.reduce((a,_,i)=>a+eff(day,i).s,0);
  const title=cu?cu.name:D[2],sub=cu?(day=="extra"?"Treino gerado":"Treino gerado no lugar de "+D[2]):D[3];
  const cbar=cu?`<div class="cust"><span>Gerado em ${esc(cu.date||"")}</span><button class="ghost" id="cdel">${day=="extra"?"Apagar treino extra":"Voltar ao treino do plano"}</button></div>`:"";
  const note=day!=todayKey&&day!="extra"?`<p class="tip">Registrando com a data de hoje (${dm(TODAY)}).</p>`:"";
  const hasRun=D[4]>=0,fin=tot&&got>=tot;
  const go1=ex.length||hasRun?`<button class="cta go${fin?" fin":ex.length?"":" blue"}" data-focus="${day}">${fin?"Ver resumo do treino":ex.length?(got?"Continuar treino":"Começar treino"):"Começar corrida"}</button>`:"";
  $("hero").innerHTML=`<h2>${esc(title)}</h2><p>${esc(sub)}</p><div class="meta">${ex.length?`<span>${ex.length} exercícios</span><span>${series} séries</span>`:""}${tot?`<span>${got}/${tot} feitas</span>`:""}</div>${tot?`<div class="bar"><i style="width:${Math.round(got/tot*100)}%"></i></div>`:""}${note}${cbar}${go1}`;
  $("list").innerHTML=(day=="dom"&&!ex.length?`<div class="rest"><p class="big">Dia de descanso</p><p class="tip">Durma bem, coma proteína e chegue inteiro na segunda.</p></div>`:"")+cards+run;
}
function vol(s){let v=0;(s.ex||[]).forEach(e=>okSets(e).forEach(x=>{v+=(num(x.kg)||0)*(num(x.reps)||0)}));return v}
function renderHist(){
  const all=sorted().filter(s=>(s.ex||[]).some(e=>okSets(e).length)||(s.run&&(s.run.ok||s.run.tempo)));
  const wk={};all.forEach(s=>{const k=ymd(monday(pd(s.date)));(wk[k]=wk[k]||[]).push(s)});
  const weekKeys=n=>{const a=[];for(let j=n-1;j>=0;j--){const m=monday();m.setDate(m.getDate()-7*j);a.push(ymd(m))}return a};
  const W12=weekKeys(12),volW=k=>(wk[k]||[]).reduce((a,s)=>a+vol(s),0);
  const vNow=volW(WK),vPrev=volW(W12[10]);
  const days=s=>(pd(TODAY)-pd(s.date))/864e5;
  const n30=all.filter(s=>days(s)<30).length,freq=(W12.slice(8).reduce((a,k)=>a+(wk[k]||[]).length,0)/4);
  /* por exercício */
  const EXS={};all.slice().reverse().forEach(s=>(s.ex||[]).forEach(e=>{const ok=okSets(e).filter(x=>num(x.kg)>0);if(!ok.length)return;
    const mx=Math.max(...ok.map(x=>num(x.kg))),e1=Math.max(...ok.map(x=>num(x.kg)*(1+Math.min(num(x.reps)||1,15)/30)));
    (EXS[e.id]=EXS[e.id]||{n:e.n,g:e.g,pts:[]}).pts.push({d:s.date,mx,e1,sets:ok})}));
  const ids=Object.keys(EXS).sort((a,b)=>EXS[b].pts.length-EXS[a].pts.length);
  if(!ids.includes(evoEx))evoEx=ids[0]||"";
  let prs=0;const prList=ids.map(id=>{const p=EXS[id].pts,best=p.reduce((a,x)=>x.e1>a.e1?x:a,p[0]),first=p[0];
    if(p.length>1&&best!==first&&days({date:best.d})<30)prs++;return {id,n:EXS[id].n,best,gain:best.e1-first.e1,cnt:p.length}}).sort((a,b)=>b.gain-a.gain).slice(0,8);
  const dv=vPrev?Math.round((vNow-vPrev)/vPrev*100):null;
  const lead=!all.length?"Registre o primeiro treino e a evolução aparece aqui.":`Volume desta semana: ${Math.round(vNow).toLocaleString("pt-BR")} kg${dv!=null?` (${dv>=0?"+":""}${dv}% sobre a semana passada)`:""}.`;
  $("hero").innerHTML=`<h2>Evolução</h2><p>${lead}</p>`;
  const tile=kpiTile;
  const kpis=`<div class="kpis">${tile(n30,"treinos em 30 dias")}${tile(freq.toLocaleString("pt-BR",{maximumFractionDigits:1}),"treinos por semana","média das últimas 4")}${tile(Math.round(vNow).toLocaleString("pt-BR")+" kg","volume nesta semana",dv!=null?(dv>=0?"+":"")+dv+"% vs anterior":"")}${tile(prs,"recordes em 30 dias","carga estimada máxima")}</div>`;
  /* volume semanal */
  const vmax=Math.max(1,...W12.map(volW));
  const vbars=`<section class="card"><h3>Volume por semana</h3><p class="cap">Soma de carga × repetições das séries concluídas, em kg.</p><div class="vb">${W12.map((k,j)=>{const v=volW(k),lab=j==11||v==vmax&&v>0;return `<div class="vc" title="Semana de ${dm(k)}: ${Math.round(v).toLocaleString("pt-BR")} kg"><span class="vv">${lab&&v?(v>=1000?(v/1000).toLocaleString("pt-BR",{maximumFractionDigits:1})+" t":Math.round(v)):""}</span><i style="height:${Math.max(v?4:0,Math.round(v/vmax*100))}%"></i><small>${j%2==1||j==11?dm(k):""}</small></div>`}).join("")}</div></section>`;
  /* exercício */
  const ex=EXS[evoEx];
  const exCard=`<section class="card wide"><h3>Evolução por exercício</h3>${ids.length?`<label class="fl" for="evsel">Exercício</label><select class="sel" id="evsel">${ids.map(id=>`<option value="${esc(id)}"${id==evoEx?" selected":""}>${esc(EXS[id].n)} (${EXS[id].pts.length})</option>`).join("")}</select><p class="cap">Carga máxima por treino, em kg. Toque num ponto para ver as séries.</p><div class="fig" id="lfig"><svg id="lsvg" role="img" aria-label="Carga máxima por treino"></svg></div><p class="lcap" id="lcap">${ex?lastCap(ex.pts[ex.pts.length-1]):""}</p>${ex?`<p class="cap">Primeiro registro: ${fmt(ex.pts[0].mx)} kg em ${dm(ex.pts[0].d)} · Melhor: ${fmt(Math.max(...ex.pts.map(p=>p.mx)))} kg · 1RM estimada: ${fmt(Math.max(...ex.pts.map(p=>p.e1)))} kg</p>`:""}`:`<p class="empty">Conclua séries com carga para ver a curva de cada exercício.</p>`}</section>`;
  /* séries por músculo na semana */
  const GS={};(wk[WK]||[]).forEach(s=>(s.ex||[]).forEach(e=>{const c=okSets(e).length;if(c&&e.g)GS[e.g]=(GS[e.g]||0)+c}));
  const groups=GORDER.filter(g=>GS[g]||["peito","remada","puxada","press","biceps","triceps","quad","post","abd"].includes(g));
  const gmax=Math.max(20,...groups.map(g=>GS[g]||0));
  const mus=`<section class="card"><h3>Séries por músculo nesta semana</h3><p class="cap">A linha marca 10 séries, o mínimo recomendado para hipertrofia.</p>${groups.map(g=>{const v=GS[g]||0;return `<div class="mr"><span class="ml">${POOL[g][0].replace("Costas · ","Costas: ").replace("Ombros · desenvolvimento","Ombros")}</span><span class="mt"><i style="width:${v/gmax*100}%"></i><em style="left:${10/gmax*100}%"></em></span><b>${v}</b></div>`}).join("")}</section>`;
  /* consistência */
  const gymD=new Set(all.filter(s=>(s.ex||[]).some(e=>okSets(e).length)).map(s=>s.date)),runD=new Set(all.filter(s=>s.run&&s.run.ok).map(s=>s.date)),cols=weekKeys(12);
  const heat=`<section class="card"><h3>Consistência</h3><p class="cap">Dias com treino nas últimas 12 semanas. Vermelho: musculação. Azul: só corrida.</p><div class="hm"><div class="hmd">${["S","T","Q","Q","S","S","D"].map(x=>`<span>${x}</span>`).join("")}</div><div class="hmg">${cols.map(k=>{const m=pd(k);return `<div class="hmc">${[0,1,2,3,4,5,6].map(o=>{const d=new Date(m);d.setDate(m.getDate()+o);const y=ymd(d),fut=y>TODAY,g=gymD.has(y),r=runD.has(y);return `<i class="${g?"on":r?"rn":""}${fut?" fu":""}${y==TODAY?" td":""}" title="${dm(y)}${g?": musculação":""}${r?(g?" e corrida":": corrida"):""}"></i>`}).join("")}</div>`}).join("")}</div></div><p class="cap">${cols.map(k=>(wk[k]||[]).length).filter(x=>x>=3).length} das 12 semanas com 3 treinos ou mais.</p></section>`;
  /* recordes */
  const rec=`<section class="card"><h3>Recordes</h3><p class="cap">Melhor 1RM estimada de cada exercício (fórmula de Epley) e quanto subiu desde o primeiro registro.</p>${prList.length?prList.map(p=>`<div class="pr"><span><b>${esc(p.n)}</b><small>${fmt(p.best.mx)} kg × ${esc(p.best.sets.find(x=>num(x.kg)==p.best.mx)?.reps??"")} em ${dm(p.best.d)}</small></span><span class="pv"><b>${fmt(p.best.e1)} kg</b><small>${p.cnt>1?(p.gain>=0?"+":"")+fmt(p.gain)+" kg":"1º registro"}</small></span></div>`).join(""):`<p class="empty">Seus recordes aparecem aqui.</p>`}</section>`;
  /* histórico */
  /* corrida */
  const runs=all.filter(s=>s.run&&s.run.ok),rk=k=>(wk[k]||[]).reduce((a,s)=>a+(s.run&&s.run.ok?(num(s.run.km)||0):0),0);
  const W8=W12.slice(4),kmW=W8.map(rk),kmax=Math.max(1,...kmW),km28=runs.filter(s=>days(s)<28).reduce((a,s)=>a+(num(s.run.km)||0),0);
  const wp=runs.filter(s=>s.run.km&&s.run.sec).slice(0,5),avgP=wp.length?wp.reduce((a,s)=>a+s.run.sec,0)/wp.reduce((a,s)=>a+s.run.km,0):null;
  const runC=`<section class="card"><h3>Corrida</h3><div class="rk"><div><b>${R.kmTxt(km28)} km</b><span>nas últimas 4 semanas</span></div><div><b>${avgP?R.paceTxt(avgP):"–"}</b><span>ritmo médio${wp.length?`, últimas ${wp.length}`:""}</span></div><div><b>${ST.k5?R.clock(ST.k5):"–"}</b><span>seu tempo de 5 km</span></div></div><p class="cap">Quilômetros por semana.</p><div class="vb run8">${W8.map((k,j)=>{const v=kmW[j];return `<div class="vc" title="Semana de ${dm(k)}: ${R.kmTxt(v)} km"><span class="vv">${v?R.kmTxt(v):""}</span><i style="height:${Math.max(v?4:0,Math.round(v/kmax*100))}%"></i><small>${j%2==1?dm(k):""}</small></div>`}).join("")}</div>${runs.length?runs.slice(0,5).map(s=>`<div class="pr"><span><b>${esc(s.run.tipo||"Corrida")}</b><small>${WDS[pd(s.date).getDay()]}, ${dm(s.date)}${s.run.km?`, ${R.kmTxt(s.run.km)} km`:""}${s.run.sec?` em ${R.clock(s.run.sec)}`:""}${s.run.strava?' <span class="strv">Strava</span>':""}</small></span><span class="pv"><b>${s.run.km&&s.run.sec?R.paceTxt(s.run.sec/s.run.km):"–"}</b><small>ritmo</small></span></div>`).join(""):`<p class="empty">Suas corridas com distância e tempo aparecem aqui.</p>`}</section>`;
  const list=all.length?Object.keys(wk).sort().reverse().map(k=>`<h3 class="wh">Semana de ${dm(k)}</h3>`+wk[k].map(s=>{
    const exs=(s.ex||[]).filter(e=>okSets(e).length),d=pd(s.date);
    return `<details class="hs"><summary><span><b>${WDS[d.getDay()]}, ${dm(s.date)} · ${esc(s.title||WN[s.day]||"")}</b><small>${exs.length} ${exs.length==1?"exercício":"exercícios"} · ${Math.round(vol(s)).toLocaleString("pt-BR")} kg${s.run&&s.run.ok?" · corrida feita":""}</small></span></summary>${exs.map(e=>`<p class="hl"><b>${esc(e.n)}</b><span>${okSets(e).map(x=>(num(x.kg)!=null?fmt(x.kg)+" × ":"")+esc(x.reps??"")).join(" · ")}</span></p>`).join("")}${s.run&&(s.run.ok||s.run.tempo)?`<p class="hl"><b>Corrida</b><span>${esc(s.run.plano||"")}${runSum(s.run)?" · "+esc(runSum(s.run)):""}</span></p>`:""}<button class="ghost del" data-id="${esc(s.date+"-"+s.day)}">Apagar registro</button></details>`}).join("")).join(""):`<p class="empty">Nenhum treino registrado ainda. Conclua uma série com ✓ e ela aparece aqui.</p>`;
  $("list").innerHTML=`<div class="evo">${kpis}<div class="cards">${exCard}${vbars}${runPlanCount()||runs.length?runC:""}${mus}${heat}${rec}</div><h2 class="hh">Histórico</h2>${list}</div>`;
  if(ex)drawLine(ex.pts);
}
let evoEx="",lro=null;
function lastCap(p){return p?`${dm(p.d)}: ${p.sets.map(x=>fmt(x.kg)+" × "+esc(x.reps??"")).join(" · ")}`:""}
function drawLine(pts){
  const s=$("lsvg"),f=$("lfig");if(!s||!f)return;
  const draw=()=>{const W=s.clientWidth,H=s.clientHeight;if(!W||!H)return;
    const L=44,R=20,T=24,B=30,vs=pts.map(p=>p.mx);let lo=Math.min(...vs),hi=Math.max(...vs);if(hi==lo){lo-=5;hi+=5}const pad=(hi-lo)*.15;lo=Math.max(0,lo-pad);hi+=pad;
    const x=j=>pts.length==1?L+(W-L-R)/2:L+j*(W-L-R)/(pts.length-1),y=v=>T+(hi-v)/(hi-lo)*(H-T-B);
    const ticks=[lo,(lo+hi)/2,hi].map(v=>Math.round(v));
    let g=ticks.map(v=>`<line x1="${L}" x2="${W-R}" y1="${y(v)}" y2="${y(v)}" stroke="#2b2b2f"/><text x="${L-8}" y="${y(v)+4}" text-anchor="end" fill="#a29e97" font-size="12">${v}</text>`).join("");
    g+=`<polyline points="${pts.map((p,j)=>x(j)+","+y(p.mx)).join(" ")}" fill="none" stroke="#ff4d2e" stroke-width="2" stroke-linejoin="round"/>`;
    g+=pts.map((p,j)=>`<g class="pt" data-j="${j}"><circle cx="${x(j)}" cy="${y(p.mx)}" r="14" fill="transparent"/><circle cx="${x(j)}" cy="${y(p.mx)}" r="${j==pts.length-1?5:4}" fill="#ff4d2e" stroke="#19191b" stroke-width="2"/><title>${dm(p.d)}: ${fmt(p.mx)} kg</title></g>`).join("");
    const lj=pts.length-1;g+=`<text x="${Math.min(x(lj),W-R)}" y="${y(pts[lj].mx)-12}" text-anchor="${pts.length>1?"end":"middle"}" fill="#f3f0ea" font-size="14" font-weight="600" paint-order="stroke" stroke="#19191b" stroke-width="4">${fmt(pts[lj].mx)} kg</text>`;
    const xl=[0,lj].filter((v,i,a)=>a.indexOf(v)==i);g+=xl.map(j=>`<text x="${x(j)}" y="${H-8}" text-anchor="${j==0&&pts.length>1?"start":j==lj&&pts.length>1?"end":"middle"}" fill="#a29e97" font-size="12">${dm(pts[j].d)}</text>`).join("");
    s.innerHTML=g};
  if(lro)lro.disconnect();lro=new ResizeObserver(draw);lro.observe(f);draw();
  s.onclick=e=>{const g=e.target.closest(".pt");if(g)$("lcap").innerHTML=lastCap(pts[+g.dataset.j])};
}

document.addEventListener("change",e=>{if(e.target&&e.target.id=="evsel"){evoEx=e.target.value;render()}});

/* descanso */
let T=null,left=0,audio=null,beep=null;
function tick(){const txt=Math.floor(left/60)+":"+String(left%60).padStart(2,"0");$("tt").textContent=txt;const fc=$("fclock");if(fc)fc.textContent=txt;
  if(left<=0){$("timer").classList.add("end");$("tt").textContent="0:00";$("tn").textContent="Bora, próxima série!";clearInterval(T);T=null;try{navigator.vibrate&&navigator.vibrate([200,100,200])}catch(e){}setTimeout(()=>{if(!T)$("timer").classList.remove("show","end")},6000);
    if(FO&&FO.phase=="rest"){FO.phase="set";renderFocus()}return}left--}
function cancelBeep(){try{if(beep){beep.stop();beep=null}}catch(e){}}
function schedule(){cancelBeep();try{audio=audio||new (window.AudioContext||window.webkitAudioContext)();audio.resume();const o=audio.createOscillator(),g=audio.createGain();o.frequency.value=880;g.gain.value=.15;o.connect(g).connect(audio.destination);const at=audio.currentTime+left;o.start(at);o.stop(at+.6);beep=o}catch(e){}}
function startRest(sec,name){left=sec;$("timer").classList.remove("end");$("timer").classList.add("show");$("tn").innerHTML="Descanso<small></small>";$("tn").querySelector("small").textContent=name;schedule();clearInterval(T);tick();T=setInterval(tick,1000)}
$("tadd").onclick=()=>{if(!T){startRest(15,"Mais 15 s");return}left+=15;schedule();tick()};
$("tskip").onclick=()=>{clearInterval(T);T=null;cancelBeep();$("timer").classList.remove("show","end")};

/* interação */
const go=d=>{day=d;try{history.replaceState(null,"","#"+d)}catch(x){location.hash=d}render();window.scrollTo({top:0})};
$("days").onclick=e=>{const b=e.target.closest(".chip");if(!b)return;if(b.dataset.gen){openSheet("gen");return}go(b.dataset.d)};
let it2=null;
/* corrida: marcar como feita e anotar tempo (Treino, Hoje e modo foco) */
function toggleRun(dk){const D=DAYS.find(x=>x[0]==dk);if(!D||D[4]<0)return false;const s=sess(dk,true),r=s.run=s.run||{};r.tipo=RUNT[D[4]][0];r.plano=RUN[runWeek()-1][D[4]];r.ok=!r.ok;s.upd=Date.now();saveSes(sid(dk));return r.ok}
document.addEventListener("input",e=>{const t=e.target;if(!t.classList||!t.classList.contains("rtime"))return;const dk=t.dataset.day,D=DAYS.find(x=>x[0]==dk);if(!D)return;
  const s=sess(dk,true);s.run=Object.assign(s.run||{tipo:RUNT[D[4]]?.[0]||"",plano:""},{tempo:t.value.slice(0,60)});s.upd=Date.now();clearTimeout(it2);it2=setTimeout(()=>saveSes(sid(dk)),600)});
document.addEventListener("click",e=>{
  const r=e.target.closest("[data-run]");if(r){const ok=toggleRun(r.dataset.run);if(FO){if(ok&&FO.steps.every(st=>fStepDone(FO.d,st)))FO.phase="sum";renderFocus()}else render();return}
  const fr=e.target.closest("[data-frun]");if(fr){openFocus(fr.dataset.frun,true);return}
  const pf=e.target.closest("[data-prof]");if(pf){openProfile();return}
  const f=e.target.closest("[data-focus]");if(f){openFocus(f.dataset.focus);return}
  const g=e.target.closest("[data-go]");if(g){if(!VIEWS.includes(g.dataset.go))lastDay=g.dataset.go;go(g.dataset.go)}});
document.addEventListener("input",e=>{const t=e.target;if(!t.classList||!(t.classList.contains("rkm")||t.classList.contains("rsec")))return;
  const dk=t.dataset.day,D=DAYS.find(x=>x[0]==dk);if(!D||D[4]<0)return;
  const s=sess(dk,true),r=s.run=s.run||{tipo:RUNT[D[4]][0],plano:runPlanOf(dk)};
  if(t.classList.contains("rkm")){const v=num(t.value);r.km=v&&v>0&&v<200?v:null}else r.sec=R.parseClock(t.value);
  if(r.km&&r.sec)r.tempo=runSum(r);s.upd=Date.now();
  const pc=t.closest(".rlog")&&t.closest(".rlog").querySelector(".rpace");if(pc)pc.textContent=rpaceTxt(r);
  clearTimeout(it2);it2=setTimeout(()=>saveSes(sid(dk)),600)});
$("list").addEventListener("input",e=>{const t=e.target;
  if(!t.classList.contains("kg")&&!t.classList.contains("rp"))return;
  const i=+t.dataset.i,j=+t.dataset.j,s=sess(day,true),en=entry(s,i,eff(day,i));en.sets[j]=en.sets[j]||{kg:null,reps:null,ok:false};
  if(t.classList.contains("kg"))en.sets[j].kg=num(t.value);else en.sets[j].reps=num(t.value);
  s.upd=Date.now();clearTimeout(it2);it2=setTimeout(()=>saveSes(sid(day)),600)});
$("list").onclick=e=>{
  const ck=e.target.closest(".ck");
  if(ck){const i=+ck.dataset.i,j=+ck.dataset.j,it=eff(day,i),s=sess(day,true),en=entry(s,i,it),row=ck.closest(".sr");
    const x=en.sets[j]=en.sets[j]||{kg:null,reps:null,ok:false};
    if(!x.ok){const kgI=row.querySelector(".kg"),rpI=row.querySelector(".rp");x.kg=num(kgI.value)??num(kgI.placeholder);x.reps=num(rpI.value)??num(rpI.placeholder)}
    x.ok=!x.ok;if(x.ok)x.at=Date.now();s.upd=Date.now();saveSes(sid(day));render();if(x.ok)startRest(it.ds,it.n);return}
  const w=e.target.closest(".swap");if(w){openSwap(+w.dataset.i);return}
  const dl=e.target.closest(".del");if(dl){if(dl.dataset.c!="1"){dl.dataset.c="1";dl.textContent="Toque de novo para apagar";return}delete SES[dl.dataset.id];saveSes(dl.dataset.id);render()}};
$("hero").onclick=e=>{if(!e.target.closest("#cdel"))return;delete ST.custom[day];Object.keys(ST.swap).forEach(k=>{if(k.startsWith(day+"-"))delete ST.swap[k]});saveState();if(day=="extra")day=todayKey;render()};
$("reset").onclick=()=>{if(VIEWS.includes(day))return;delete SES[sid(day)];saveSes(sid(day));render()};
$("rrun").onclick=()=>{ST.start=WK;applyPlan();saveState();render()};
window.addEventListener("hashchange",()=>{const h=location.hash.slice(1);if(validView(h)){day=h;render()}});

/* folhas */
let back=null;
function openSheet(id){back=document.activeElement;$(id).hidden=false;document.body.style.overflow="hidden";try{$(id).querySelector(".x").focus()}catch(x){}}
function closeSheets(){["sheet","gen","prof"].forEach(id=>$(id).hidden=true);document.body.style.overflow=FO?"hidden":"";try{back&&back.focus()}catch(x){}if(k5dirty){k5dirty=false;if(FO)renderFocus();else if(UID)render()}}
document.querySelectorAll("[data-close]").forEach(b=>b.onclick=closeSheets);
document.addEventListener("keydown",e=>{if(e.key!="Escape")return;if(![...document.querySelectorAll(".sheet")].every(s=>s.hidden)){closeSheets();return}if(FO)closeFocus()});
let swI=-1;
function openSwap(i){
  const e=items(day)[i],g=POOL[e.g];if(!g)return;const cur=ST.swap[day+"-"+i]||e.id;swI=i;
  const og=g[1].find(x=>x[1]==e.id);
  const opt=(x,tag,val)=>`<button class="opt${val==cur?" cur":""}" data-v="${val}"><img src="img/${x[1]}-0.jpg" alt="" loading="lazy"><span><b>${esc(x[0])}</b><small>${EQ[x[2]]||""}${x[3]?" · "+x[3]:""}</small>${tag?` <em>${tag}</em>`:""}${val==cur?" <em>· atual</em>":""}</span></button>`;
  $("shp").textContent="Mesmo músculo: "+g[0]+" · "+e.s+" × "+e.r+". A troca fica salva até você voltar ao do plano.";
  $("sht").textContent="Trocar "+eff(day,i).n;
  const eq=eqOK();
  $("opts").innerHTML=opt([e.n,e.id,og?og[2]:""],"Do plano",e.id)+g[1].filter(x=>x[1]!=e.id&&(!eq||eq.includes(x[2])||x[1]==cur)).map(x=>opt(x,"",x[1])).join("");
  openSheet("sheet");
}
$("opts").onclick=e=>{const b=e.target.closest(".opt");if(!b)return;const k=day+"-"+swI,v=b.dataset.v;if(v==items(day)[swI].id)delete ST.swap[k];else ST.swap[k]=v;saveState();
  const s=SES[sid(day)];if(s){const en=s.ex.find(x=>x.i==swI);if(en&&!okSets(en).length){s.ex=s.ex.filter(x=>x!==en);saveSes(sid(day))}}
  closeSheets();render()};

/* gerador */
const GORDER=["peito","remada","puxada","press","lateral","rear","biceps","triceps","antebraco","quad","post","gluteo","adutor","pant","abd"];
const BIG={peito:1,remada:1,puxada:1,press:1,quad:1,post:1};
const RX={h:[[3,"8–12","90 s",90],[3,"10–15","60 s",60]],f:[[4,"5–6","3 min",180],[3,"8–10","90 s",90]],r:[[3,"15–20","60 s",60],[3,"15–20","45 s",45]]};
$("gmus").innerHTML=GORDER.map(g=>`<button class="pill" data-g="${g}" aria-pressed="false">${POOL[g][0]}</button>`).join("");
const segPick=id=>$(id).onclick=e=>{const b=e.target.closest("button");if(!b)return;$(id).querySelectorAll("button").forEach(x=>x.setAttribute("aria-pressed",x==b))};
segPick("gtime");segPick("gobj");
$("gmus").onclick=e=>{const b=e.target.closest(".pill");if(b)b.setAttribute("aria-pressed",b.getAttribute("aria-pressed")!="true")};
const val=id=>($(id).querySelector('[aria-pressed="true"]')||{}).dataset?.v;
let draft=null;
function shuffle(a){const b=a.slice();for(let i=b.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[b[i],b[j]]=[b[j],b[i]]}return b}
function generate(){
  const gs=[...$("gmus").querySelectorAll('[aria-pressed="true"]')].map(b=>b.dataset.g);
  if(!gs.length){$("gout").innerHTML='<p class="msg">Escolha pelo menos um músculo.</p>';return}
  const min=+val("gtime")||60,obj=val("gobj")||"h",budget=(min-5)*60;
  const order=gs.filter(g=>g!="abd").sort((a,b)=>(BIG[b]||0)-(BIG[a]||0)).concat(gs.includes("abd")?["abd"]:[]);
  const eq=eqOK(),queues={};order.forEach(g=>{const l=POOL[g][1].filter(x=>!eq||eq.includes(x[2])),top=shuffle(l.slice(0,3));queues[g]=top.slice(0,1).concat(shuffle(l.filter(x=>x!=top[0])))});
  const out=[],used=new Set();let t=0,guard=0;
  while(out.length<10&&guard++<60){let added=false;
    for(const g of order){const q=queues[g];while(q.length&&used.has(q[0][1]))q.shift();if(!q.length)continue;
      const p=RX[obj][BIG[g]?0:1],tm=/Prancha|Dead bug/.test(q[0][0]),cost=p[0]*(p[3]+45);
      if(t+cost>budget&&out.length)continue;
      const x=q.shift();used.add(x[1]);t+=cost;added=true;
      out.push({n:x[0],id:x[1],s:p[0],r:g=="abd"?(tm?"30–60 s":"12–15"):p[1],d:g=="abd"?"45 s":p[2],ds:g=="abd"?45:p[3],c:"",t:x[3]||"",ab:g=="abd",g});
      if(out.length>=10)break}
    if(!added)break}
  draft=out.map((x,i)=>[x,i]).sort((p,q)=>order.indexOf(p[0].g)-order.indexOf(q[0].g)||p[1]-q[1]).map(p=>p[0]);
  draft.name=($("gname").value.trim()||gs.map(g=>POOL[g][0]).slice(0,3).join(" + ")).slice(0,40);
  $("gout").innerHTML=`<p class="fl">${draft.length} exercícios · cerca de ${Math.round(t/60)+5} min</p>${draft.map(x=>`<div class="row"><img src="img/${x.id}-0.jpg" alt="" loading="lazy"><span><b>${esc(x.n)}</b><small>${x.s} × ${x.r} · descanso ${x.d}</small></span></div>`).join("")}<label class="fl" for="gwhere">Salvar em</label><select class="sel" id="gwhere"><option value="extra">Aba Extra (treino novo)</option>${WD.map(d=>`<option value="${d}">No lugar do treino de ${WN[d]}</option>`).join("")}</select><div class="two"><button class="ghost" id="gagain">Gerar de novo</button><button class="cta" id="gsave">Salvar treino</button></div>`;
}
$("ggo").onclick=generate;
$("gout").onclick=e=>{
  if(e.target.closest("#gagain")){generate();return}
  if(e.target.closest("#gsave")&&draft){const w=$("gwhere").value;ST.custom[w]={name:draft.name,date:new Date().toLocaleDateString("pt-BR"),items:draft.slice()};Object.keys(ST.swap).forEach(k=>{if(k.startsWith(w+"-"))delete ST.swap[k]});saveState();closeSheets();go(w)}};

/* ===== tela Hoje ===== */
const setsOf=dk=>items(dk).reduce((a,_,i)=>a+eff(dk,i).s,0);
const runPlanCount=()=>DAYS.filter(d=>d[4]>=0).length;
function weekInfo(){
  const m=monday(),dates=[];for(let o=0;o<7;o++){const d=new Date(m);d.setDate(m.getDate()+o);dates.push(ymd(d))}
  let sets=0,runs=0,km=0;const gymD=new Set(),runD=new Set();
  Object.values(SES).filter(s=>s&&s.date>=dates[0]&&s.date<=dates[6]).forEach(s=>{const c=(s.ex||[]).reduce((a,e)=>a+okSets(e).length,0);sets+=c;if(c)gymD.add(s.date);if(s.run&&s.run.ok){runs++;runD.add(s.date);km+=num(s.run.km)||0}});
  return {dates,sets,km,plan:WD.reduce((a,d)=>a+setsOf(d),0),runs,days:new Set([...gymD,...runD]).size,dayPlan:DAYS.filter(d=>items(d[0]).length||d[4]>=0).length,gymD,runD};
}
function ringSvg(w){
  const C=r=>2*Math.PI*r,R1=52,R2=37,c1=C(R1),c2=C(R2),p=Math.min(1,w.plan?w.sets/w.plan:0);
  let g=`<circle cx="60" cy="60" r="${R1}" fill="none" style="stroke:var(--line)" stroke-width="11"/>`;
  if(p>0)g+=`<circle cx="60" cy="60" r="${R1}" fill="none" style="stroke:var(--gym)" stroke-width="11" stroke-linecap="round" stroke-dasharray="${(c1*p).toFixed(2)} ${c1.toFixed(2)}" transform="rotate(-90 60 60)"/>`;
  const n=runPlanCount(),gap=7,seg=n?c2/n-gap:0;
  for(let k=0;k<n;k++)g+=`<circle cx="60" cy="60" r="${R2}" fill="none" style="stroke:var(${k<w.runs?"--run":"--line"})" stroke-width="9" stroke-dasharray="${seg.toFixed(2)} ${(c2-seg).toFixed(2)}" stroke-dashoffset="${(-(k*c2/n)-gap/2).toFixed(2)}" transform="rotate(-90 60 60)"/>`;
  return `<svg viewBox="0 0 120 120" aria-hidden="true">${g}</svg>`;
}
function dayProgress(dk){const S0=sess(dk,false);let tot=0,got=0,first=-1;
  items(dk).forEach((_,i)=>{const it=eff(dk,i),e=S0?S0.ex.find(x=>x.i==i&&x.id==it.id):null,c=Math.min(it.s,e?okSets(e).length:0);tot+=it.s;got+=c;if(first<0&&c<it.s)first=i});
  return {tot,got,first}}
function runCard(dk,main){const D=DAYS.find(x=>x[0]==dk),w=runWeek(),t=RUNT[D[4]],S0=sess(dk,false),r=S0&&S0.run||{},on=!!r.ok;
  return `<article class="rc${on?" ok":""}${main?" main":""}">${trackArt()}<div class="body"><h3>${t[0]}</h3><p class="big">${RUN[w-1][D[4]]}</p>${paceLine(dk)}<p class="tip">${t[1]}</p>${runSum(r)?`<p class="cap">${r.strava?'<span class="strv">Strava</span> ':"Anotado: "}${esc(runSum(r))}</p>`:""}<div class="acts">${on?"":`<button class="cta blue gtrig" data-frun="${dk}">Corrida guiada</button>`}<button class="rbtn${on?" on":""}" data-run="${dk}" aria-pressed="${on}">${on?"Corrida feita ✓":"Marcar como feita"}</button></div></div></article>`}
function renderToday(){
  const now=new Date(),w=weekInfo(),dk=todayKey,D=DAYS.find(x=>x[0]==dk);
  const strip=`<div class="wstrip">${w.dates.map(y=>{const d=pd(y),k=KEYS[d.getDay()],g=w.gymD.has(y),r=w.runD.has(y);return `<button class="wd${y==TODAY?" td":""}${y>TODAY?" fu":""}" data-go="${k}" aria-label="${WN[k]}, ${dm(y)}${g?", musculação feita":""}${r?", corrida feita":""}"><small>${WDS[d.getDay()]}</small><b>${d.getDate()}</b><span class="mk">${g?'<i class="g"></i>':""}${r?'<i class="r"></i>':""}</span></button>`}).join("")}</div>`;
  $("hero").innerHTML=`<p class="tdate">${DIAS[now.getDay()]}, ${now.getDate()} de ${MESES[now.getMonth()]}</p><div class="wring"><div class="ring">${ringSvg(w)}<div class="ringc"><b>${w.days}</b><span>de ${w.dayPlan} dias</span></div></div><div class="rleg"><p><i class="swt gym"></i><span><b>${w.sets} de ${w.plan}</b>séries de musculação</span></p>${runPlanCount()?`<p><i class="swt run"></i><span><b>${w.runs} de ${runPlanCount()}</b>corridas${w.km?`, ${R.kmTxt(w.km)} km`:""}</span></p>`:w.runs?`<p><i class="swt run"></i><span><b>${w.runs}</b>${w.runs==1?"corrida":"corridas"}${w.km?`, ${R.kmTxt(w.km)} km`:""}</span></p>`:""}</div></div>${strip}`;
  const ex=items(dk);let main="";
  if(ex.length){const P=dayProgress(dk),mins=Math.round(ex.reduce((a,_,i)=>{const it=eff(dk,i);return a+it.s*(it.ds+45)},0)/300)*5;
    const cu=ST.custom[dk],title=titleOf(dk),sub=cu?"Treino gerado":D[3],fx=P.first>=0?eff(dk,P.first):null;
    const imgs=ex.slice(0,4).map((_,i)=>eff(dk,i).id);
    const cta=P.got>=P.tot?"Ver resumo do treino":P.got?"Continuar treino":"Começar treino";
    main=`<article class="tc"><div class="mos" style="--n:${imgs.length}">${imgs.map(id=>`<img src="img/${id}-0.jpg" alt="" loading="lazy">`).join("")}<div class="tch"><h2>${esc(title)}</h2><p>${esc(sub)}</p></div></div><div class="body"><div class="meta"><span>${ex.length} exercícios</span><span>${P.tot} séries</span><span>cerca de ${mins} min</span></div>${P.got?`<div class="bar"><i style="width:${Math.round(P.got/P.tot*100)}%"></i></div><p class="cap">${P.got} de ${P.tot} séries feitas</p>`:""}<p class="nx">${fx?`${P.got?"Próximo":"Começa com"}: <b>${esc(fx.n)}</b>, <span class="nw">${fx.s} × ${esc(fx.r)}</span>`:"Todas as séries de hoje estão feitas."}</p><button class="cta${P.got>=P.tot?" fin":""}" data-focus="${dk}">${cta}</button><button class="lnk" data-go="${dk}">Ver a ficha completa</button></div></article>`;
    if(D[4]>=0)main+=runCard(dk,false);
  }else if(D[4]>=0)main=runCard(dk,true);
  else{const nk=ORDER.slice(ORDER.indexOf(dk)+1).concat(ORDER).find(k=>items(k).length);
    main=`<article class="tc dayoff"><div class="body"><h2>Dia de descanso</h2><p class="tip">Durma bem e coma proteína. Amanhã: ${esc(titleOf(nk))}.</p><button class="ghost" data-go="${nk}">Ver o treino de amanhã</button></div></article>`}
  const nxt=Array.from({length:3},(_,o)=>ORDER[(ORDER.indexOf(dk)+1+o)%7]);
  const ups=`<section class="ups"><h3>Próximos dias</h3>${nxt.map(k=>{const d=DAYS.find(x=>x[0]==k),n=items(k).length;return `<button class="ud" data-go="${k}"><b>${d[1]}</b><span>${esc(titleOf(k))}${n?`<small>${n} exercícios, ${setsOf(k)} séries</small>`:""}</span>${d[4]>=0?`<em>${RUNT[d[4]][0]}</em>`:""}</button>`}).join("")}</section>`;
  $("list").innerHTML=`<div class="today">${main}${ups}</div>`;
}

/* ===== modo foco ===== */
let FO=null,WL=null;
const fIt=()=>eff(FO.d,FO.steps[FO.k].i);
function fSteps(dk){const D=DAYS.find(x=>x[0]==dk),st=items(dk).map((_,i)=>({k:"ex",i}));if(D&&D[4]>=0)st.push({k:"run"});return st}
function fEntry(dk,i){const s=SES[sid(dk)],it=eff(dk,i);return s?s.ex.find(x=>x.i==i&&x.id==it.id):null}
function fFirstOpen(dk,i){const it=eff(dk,i),e=fEntry(dk,i);for(let j=0;j<it.s;j++){if(!(e&&e.sets[j]&&e.sets[j].ok))return j}return it.s}
function fStepDone(dk,st){if(st.k=="run"){const s=SES[sid(dk)];return !!(s&&s.run&&s.run.ok)}return fFirstOpen(dk,st.i)>=eff(dk,st.i).s}
function fNextOpen(k){const n=FO.steps.length;for(let o=1;o<=n;o++){const kk=(k+o)%n;if(!fStepDone(FO.d,FO.steps[kk]))return kk}return -1}
function fVals(){const dk=FO.d,i=FO.steps[FO.k].i,it=eff(dk,i),e=fEntry(dk,i),x=e&&e.sets[FO.j],sg=suggest(it,dk,i);
  const prev=e?e.sets.slice(0,FO.j).filter(y=>y&&y.ok&&y.kg!=null).pop():null;
  FO.sg=sg;FO.kg=x&&x.ok&&x.kg!=null?num(x.kg):prev?num(prev.kg):sg.kg;FO.reps=x&&x.ok&&x.reps!=null?num(x.reps):sg.reps}
function fLoad(){const st=FO.steps[FO.k];if(st.k!="ex")return;FO.j=Math.min(fFirstOpen(FO.d,st.i),eff(FO.d,st.i).s);if(FO.j<eff(FO.d,st.i).s)fVals();else FO.sg=null}
function openFocus(dk,toRun){
  const steps=fSteps(dk);if(!steps.length)return;
  FO={d:dk,steps,k:0,phase:"set",j:0};const k=fNextOpen(-1),ri=steps.findIndex(x=>x.k=="run");
  if(toRun&&ri>=0)FO.k=ri;else if(k<0)FO.phase="sum";else{FO.k=k;fLoad()}
  closeSheets();$("focus").hidden=false;document.body.classList.add("focusing");document.body.style.overflow="hidden";
  try{history.pushState({f:1},"")}catch(e){}
  wake(true);renderFocus();$("focus").scrollTop=0;
}
function closeFocus(fromPop){if(!FO)return;gStop();FO=null;$("focus").classList.remove("hot");$("focus").hidden=true;document.body.classList.remove("focusing");document.body.style.overflow="";wake(false);
  if(!fromPop&&history.state&&history.state.f){try{history.back()}catch(e){}}
  render()}
window.addEventListener("popstate",()=>{if(FO)closeFocus(true)});
async function wake(on){try{if(on&&"wakeLock" in navigator){if(!WL||WL.released)WL=await navigator.wakeLock.request("screen")}else if(!on&&WL){const w=WL;WL=null;await w.release()}}catch(e){}}
document.addEventListener("visibilitychange",()=>{if(document.visibilityState=="visible"&&FO)wake(true)});
function fGo(k){FO.k=Math.max(0,Math.min(FO.steps.length-1,k));FO.phase="set";fLoad();renderFocus();$("focus").scrollTop=0}
function renderFocus(){
  if(!FO)return;const dk=FO.d,steps=FO.steps,st=steps[FO.k],sum=FO.phase=="sum";
  const seg=steps.map((s,k)=>`<i class="${s.k=="run"?"r":"g"}${fStepDone(dk,s)?" ok":""}${k==FO.k&&!sum?" cur":""}"></i>`).join("");
  const head=`<div class="fhd"><button class="x" id="fclose" aria-label="Sair do modo foco">×</button><div class="fsg" style="--n:${steps.length}" aria-hidden="true">${seg}</div><span class="fct">${sum?"Fim":(FO.k+1)+" de "+steps.length}</span></div>`;
  $("focus").classList.toggle("hot",FO.phase=="guide"&&!!G&&!G.pausedAt&&HOT((G.phs[G.idx]||{}).k));
  $("fbody").innerHTML=head+(sum?fSummary():FO.phase=="guide"?fGuide():FO.phase=="runend"?fRunEnd():st.k=="run"?fRun():FO.phase=="rest"?fRest():fSet());
  if(FO.phase=="guide")gPaint();
  const fc=$("fclock");if(fc)fc.textContent=Math.floor(left/60)+":"+String(left%60).padStart(2,"0");
}
function fSet(){const dk=FO.d,i=FO.steps[FO.k].i,it=eff(dk,i),e=fEntry(dk,i),tm=isTime(it.r),all=FO.j>=it.s,last=FO.k>=FO.steps.length-1;
  const editing=!all&&e&&e.sets[FO.j]&&e.sets[FO.j].ok;
  const pills=Array.from({length:it.s},(_,j)=>{const x=e&&e.sets[j],ok=x&&x.ok;return `<button class="fp${ok?" ok":""}${j==FO.j?" cur":""}" data-fj="${j}" aria-label="Série ${j+1}${ok?", feita":""}"><b>${j+1}</b><span>${ok?(num(x.kg)!=null?fmt(x.kg)+" × ":"")+esc(x.reps??""):"–"}</span></button>`}).join("");
  const stp=(id,lab,f,v,unit)=>`<div class="stp"><span class="sl" id="l${id}">${lab}</span><div class="swr"><button class="sb" data-f="${f}" data-v="-1" aria-label="Diminuir ${unit}">−</button><input class="sv" id="${id}" inputmode="${f=="kg"?"decimal":"numeric"}" autocomplete="off" aria-labelledby="l${id}" value="${v}" placeholder="–"><button class="sb" data-f="${f}" data-v="1" aria-label="Aumentar ${unit}">+</button></div></div>`;
  const ctrl=all?`<p class="fall">Todas as séries deste exercício estão feitas.</p><button class="cta fbig" id="fnext2">${last?"Ver resumo":"Próximo exercício"}</button>`
    :`<div class="fst">${stp("fkg","Carga em kg","kg",FO.kg!=null?fmt(FO.kg):"","carga")}${stp("frp",tm?"Segundos":"Repetições","reps",FO.reps??"",tm?"tempo":"repetições")}</div><button class="cta fbig" id="fdone">${editing?"Salvar série "+(FO.j+1):"Concluir série "+(FO.j+1)}</button>`;
  return `<div class="fmedia anim"><img src="img/${it.id}-0.jpg" alt="${esc(it.n)}, posição inicial"><img class="b" src="img/${it.id}-1.jpg" alt=""></div><div class="fmain"><h2 class="fn">${esc(it.n)}</h2><p class="fs">${all?it.s+" séries":"Série "+(FO.j+1)+" de "+it.s}<span>Faixa de ${esc(it.r)}, descanso de ${esc(it.d)}</span></p>${FO.sg&&!all?`<p class="sug${FO.sg.up?" up":""}">${esc(FO.sg.txt)}</p>`:""}<div class="fps">${pills}</div>${ctrl}<div class="fnav"><button class="ghost" id="fprev"${FO.k==0?" disabled":""}>Anterior</button><a class="vid" href="${yt(it.n)}" target="_blank" rel="noopener">Ver vídeo</a><button class="ghost" id="fskip">${last?"Encerrar":"Pular"}</button></div></div>`}
function fRest(){const st=FO.steps[FO.k],nx=st.k=="ex"?eff(FO.d,st.i):null;
  return `<div class="frest"><p class="flab">Descanso</p><p class="fclock" id="fclock" role="timer" aria-live="off">0:00</p>${nx?`<div class="fnext"><img src="img/${nx.id}-0.jpg" alt=""><span><small>${esc(FO.next||"A seguir")}</small><b>${esc(nx.n)}</b></span></div>`:""}<div class="two"><button class="ghost" id="fradd">+15 s</button><button class="cta" id="frskip">Pular descanso</button></div></div>`}
function fRun(){const dk=FO.d,D=DAYS.find(x=>x[0]==dk),w=runWeek(),t=RUNT[D[4]],s=SES[sid(dk)],r=s&&s.run||{},on=!!r.ok,last=FO.k>=FO.steps.length-1;
  return `<div class="frun">${trackArt()}<div class="fmain"><h2 class="fn">${t[0]}</h2><p class="big">${RUN[w-1][D[4]]}</p>${paceLine(dk)}<p class="tip">${t[1]}</p><p class="cap">Semana ${w} de 8 do plano de corrida.</p>${on?`<p class="fall">Corrida registrada${runSum(r)?": "+esc(runSum(r)):""}.</p>`:`<button class="cta blue fbig" id="fgo">Iniciar corrida guiada</button><p class="cap gnote">Com voz e bipes a cada fase. Deixe o app aberto, a tela acesa e o som ligado.</p>`}<h3 class="fsub">${on?"Distância e tempo":"Já correu? Anote aqui"}</h3>${runLog(dk,r)}<button class="ghost wide" data-run="${dk}" aria-pressed="${on}">${on?"Desmarcar corrida":"Marcar corrida como feita"}</button><div class="fnav"><button class="ghost" id="fprev"${FO.k==0?" disabled":""}>Anterior</button><button class="ghost" id="fskip">${last?"Ver resumo":"Pular"}</button></div></div></div>`}
function fSummary(){const dk=FO.d,s=SES[sid(dk)],exs=s?(s.ex||[]).filter(e=>okSets(e).length):[];
  const sets=exs.reduce((a,e)=>a+okSets(e).length,0),v=s?vol(s):0,tot=setsOf(dk),hasRun=FO.steps.some(x=>x.k=="run"),rok=!!(s&&s.run&&s.run.ok);
  const ats=exs.flatMap(e=>okSets(e).map(x=>x.at).filter(Boolean)),dur=ats.length>1?Math.round((Math.max(...ats)-Math.min(...ats))/60000):0;
  const complete=FO.steps.every(st=>fStepDone(dk,st));
  return `<div class="fsum"><h2 class="fn">${complete?"Treino concluído":"Resumo de hoje"}</h2><p class="tip">${complete?"Tudo registrado. Bom descanso!":"Ainda falta um pouco. Dá para voltar quando quiser."}</p><div class="kpis">${tot?kpiTile(sets+" de "+tot,"séries feitas"):""}${v?kpiTile(Math.round(v).toLocaleString("pt-BR")+" kg","de volume"):""}${dur?kpiTile(dur+" min","da 1ª à última série"):""}${hasRun?kpiTile(rok?"Feita":"Pendente","corrida"):""}</div>${exs.map(e=>`<p class="hl"><b>${esc(e.n)}</b><span>${okSets(e).map(x=>(num(x.kg)!=null?fmt(x.kg)+" × ":"")+esc(x.reps??"")).join(", ")}</span></p>`).join("")}${complete?"":`<button class="ghost wide" id="fresume">Voltar ao treino</button>`}<button class="cta fbig" id="fend">Fechar</button></div>`}
function fComplete(){
  const dk=FO.d,i=FO.steps[FO.k].i,it=eff(dk,i),s=sess(dk,true),en=entry(s,i,it);
  const x=en.sets[FO.j]=en.sets[FO.j]||{kg:null,reps:null,ok:false},was=x.ok;
  x.kg=FO.kg;x.reps=FO.reps;x.ok=true;if(!was)x.at=Date.now();s.upd=Date.now();saveSes(sid(dk));
  try{navigator.vibrate&&navigator.vibrate(30)}catch(e){}
  const nj=fFirstOpen(dk,i);
  if(was){FO.j=nj;if(nj<it.s)fVals();renderFocus();return}
  if(nj<it.s){FO.j=nj;fVals();FO.next="Série "+(nj+1)+" de "+it.s+(FO.kg!=null?", "+fmt(FO.kg)+" kg":"")}
  else{const k2=fNextOpen(FO.k);
    if(k2<0){FO.phase="sum";renderFocus();$("focus").scrollTop=0;return}
    FO.k=k2;fLoad();if(FO.steps[k2].k=="run"){FO.phase="set";renderFocus();$("focus").scrollTop=0;return}
    FO.next="Próximo exercício"}
  FO.phase="rest";startRest(it.ds,it.n);renderFocus();$("focus").scrollTop=0;
}
$("focus").addEventListener("click",e=>{const t=e.target;if(!FO)return;
  if(FO.phase=="guide"&&G&&(t.closest("#fclose")||t.closest("#gend"))){if(!G.endTap){G.endTap=1;renderFocus();return}gFinish();return}
  if(t.closest("#fclose")||t.closest("#fend")){closeFocus();return}
  if(t.closest("#fgo")){startGuide();return}
  if(t.closest("#gpause")&&G){if(G.pausedAt){G.pauseTot+=Date.now()-G.pausedAt;G.pausedAt=0;speak("Continuando.")}else{G.pausedAt=Date.now();speak("Pausado.")}G.endTap=0;renderFocus();return}
  if(t.closest("#gskip")&&G){gSkip();return}
  if(t.closest("#gdone")&&G){gFinish();return}
  if(t.closest("#gvoice")&&G){G.voice=!G.voice;try{localStorage.setItem("sola-voz",G.voice?"1":"0")}catch(x){}if(G.voice)speak("Voz ligada.");else try{speechSynthesis.cancel()}catch(x){}renderFocus();return}
  if(t.closest("#gsave")){gSave();return}
  if(t.closest("#gdiscard")){G=null;FO.phase="set";renderFocus();return}
  const sb=t.closest(".sb");if(sb){const it=fIt(),up=+sb.dataset.v;
    if(sb.dataset.f=="kg"){const stp=EQOF[it.id]=="h"?2:2.5;FO.kg=Math.max(0,Math.round(((FO.kg??0)+up*stp)*2)/2);$("fkg").value=fmt(FO.kg)}
    else{const stp=isTime(it.r)?5:1;FO.reps=Math.max(0,(FO.reps??0)+up*stp);$("frp").value=FO.reps}return}
  if(t.closest("#fdone")){fComplete();return}
  const fp=t.closest(".fp");if(fp){FO.j=+fp.dataset.fj;fVals();renderFocus();return}
  if(t.closest("#fprev")){fGo(FO.k-1);return}
  if(t.closest("#fskip")||t.closest("#fnext2")){if(FO.k<FO.steps.length-1)fGo(FO.k+1);else{FO.phase="sum";renderFocus();$("focus").scrollTop=0}return}
  if(t.closest("#fradd")){$("tadd").onclick();return}
  if(t.closest("#frskip")){$("tskip").onclick();FO.phase="set";renderFocus();return}
  if(t.closest("#fresume")){const k=fNextOpen(-1);if(k>=0)fGo(k);return}});
$("focus").addEventListener("input",e=>{if(!FO)return;if(e.target.id=="fkg")FO.kg=num(e.target.value);if(e.target.id=="frp")FO.reps=num(e.target.value)});

/* ===== corrida guiada: fases com voz, bipes e vibração ===== */
let G=null,VOZ=null;
/* voz: a escolhida no Perfil ou a mais natural do aparelho (as vozes chegam depois do carregamento) */
const VKEY="sola-voz-nome";
const vozes=()=>{try{return R.rankVoices(speechSynthesis.getVoices(),navigator.onLine)}catch(e){return []}};
function voz(){if(VOZ)return VOZ;const vs=vozes();let pref="";try{pref=localStorage.getItem(VKEY)||""}catch(e){}
  const pv=pref&&vs.find(v=>(v.voiceURI==pref||v.name==pref)&&!(navigator.onLine===false&&v.localService===false));VOZ=pv||vs[0]||null;return VOZ}
try{speechSynthesis.onvoiceschanged=()=>{VOZ=null;if(!$("prof").hidden)paintVoz()}}catch(e){}
window.addEventListener("online",()=>{VOZ=null});window.addEventListener("offline",()=>{VOZ=null});
function say(txt){try{const u=new SpeechSynthesisUtterance(txt);u.lang="pt-BR";const v=voz();if(v){u.voice=v;u.lang=v.lang}u.rate=1;u.pitch=1;speechSynthesis.cancel();speechSynthesis.speak(u)}catch(e){}}
function speak(txt){if(!G||!G.voice||!txt)return;say(txt)}
const vozNome=(v,net=true)=>v?v.name.replace(/^Microsoft\s+/i,"").replace(/\s+Online\b/i,"").replace(/\s+-\s+Portuguese \(Brazil\)/i,"").replace(/\s*\(Natural\)/i," (natural)")+(net&&v.localService===false?" · com internet":""):"";
function vozDica(){const ua=navigator.userAgent;
  if(/iphone|ipad|ipod/i.test(ua))return "No iPhone: Ajustes > Acessibilidade > Conteúdo Falado > Vozes > Português (Brasil) e baixe a Luciana aprimorada. Depois, escolha a voz aqui. Se ela não aparecer, o Safari não libera essa voz para o app.";
  if(/android/i.test(ua))return "No Android: nas configurações, procure “Conversão de texto em voz”, escolha o mecanismo do Google e instale a voz Português (Brasil). Depois, escolha a voz aqui.";
  if(/edg\//i.test(ua))return "No Edge, as vozes marcadas como natural soam bem melhores, mas precisam de internet.";
  return "Vozes marcadas como natural, aprimorada ou Google costumam soar melhor.";}
function paintVoz(){const el=$("pvoz");if(!el)return;let vs=[];try{vs=vozes()}catch(e){}
  if(!("speechSynthesis" in window)){el.innerHTML=`<h4>Voz da corrida guiada</h4><p class="pinst">Este navegador não fala. A corrida guiada usa só bipes e vibração.</p>`;return}
  let pref="";try{pref=localStorage.getItem(VKEY)||""}catch(e){}
  const best=vs[0],opts=vs.map(v=>`<option value="${esc(v.voiceURI||v.name)}"${(v.voiceURI||v.name)==pref?" selected":""}>${esc(vozNome(v))}</option>`).join("");
  el.innerHTML=`<h4>Voz da corrida guiada</h4>${vs.length?`<label class="fl" for="pvsel">Voz</label><select class="sel" id="pvsel"><option value="">Automática${best?": "+esc(vozNome(best,false)):""}</option>${opts}</select><button class="ghost wide" id="pvtest">Ouvir a voz</button>${vs.some(v=>v.localService===false)?`<p class="pinst">Vozes “com internet” só falam com sinal; sem sinal, o app usa a voz do aparelho.</p>`:""}`:`<p class="pinst">Nenhuma voz em português instalada neste aparelho.</p>`}<p class="pinst">${esc(vozDica())}</p>`}
$("pvoz").addEventListener("change",e=>{if(e.target.id!="pvsel")return;try{if(e.target.value)localStorage.setItem(VKEY,e.target.value);else localStorage.removeItem(VKEY)}catch(x){}VOZ=null;say("Forte! 1 minuto. Tiro 3 de 8.")});
$("pvoz").addEventListener("click",e=>{if(e.target.closest("#pvtest"))say("Forte! 1 minuto. Tiro 3 de 8.")});
function tone(f,d){try{audio=audio||new (window.AudioContext||window.webkitAudioContext)();audio.resume();const o=audio.createOscillator(),g=audio.createGain();o.frequency.value=f;g.gain.value=.2;o.connect(g).connect(audio.destination);o.start();o.stop(audio.currentTime+d)}catch(e){}}
const buzz=p=>{try{navigator.vibrate&&navigator.vibrate(p)}catch(e){}};
const gEl=()=>G?((G.pausedAt||Date.now())-G.t0-G.pauseTot):0;
const durShort=s=>{const m=Math.floor(s/60),r=s%60;return (m?m+" min":"")+(m&&r?" ":"")+(r?r+" s":"")};
function startGuide(){const dk=FO.d,phs=R.buildPlan(runPlanOf(dk));
  let v=true;try{v=localStorage.getItem("sola-voz")!="0"}catch(e){}
  G={dk,phs,idx:0,t0:Date.now(),pausedAt:0,pauseTot:0,phStart:0,fired:{},voice:v,endTap:0,iv:null};
  FO.phase="guide";tone(880,.15);speak(R.sayPhase(phs[0]));buzz(200);
  G.iv=setInterval(gTick,250);renderFocus();$("focus").scrollTop=0}
function gStop(){if(G&&G.iv)clearInterval(G.iv);if(G)G.iv=null;try{speechSynthesis.cancel()}catch(e){}}
const HOT=k=>k=="forte"||k=="corre";
function gAnnounce(){const ph=G.phs[G.idx];speak(R.sayPhase(ph));tone(HOT(ph.k)?988:784,.3);buzz(HOT(ph.k)?[400,120,400]:[250])}
function gOnce(key,at,now,fn){if(G.fired[key])return;if(now>=at){G.fired[key]=1;if(now-at<2)fn()}}
function gTick(){if(!G||G.pausedAt||!G.iv)return;const el=gEl();let ph=G.phs[G.idx],changed=false;
  while(ph&&ph.dur&&el-G.phStart>=ph.dur*1000){G.phStart+=ph.dur*1000;G.idx++;ph=G.phs[G.idx];changed=true}
  if(!ph){gFinish();return}
  if(changed){G.endTap=0;gAnnounce();renderFocus();return}
  const t=(el-G.phStart)/1000,k=G.idx+":";
  if(ph.dur){const d=ph.dur;
    if(d>=600)gOnce(k+"meio",d/2,t,()=>speak("Metade do tempo."));
    if(d>=240)gOnce(k+"1min",d-60,t,()=>speak("Falta 1 minuto."));
    if(ph.k=="forte"&&d>=120)gOnce(k+"30s",d-30,t,()=>speak("Últimos 30 segundos."));
    [3,2,1].forEach(c=>gOnce(k+"b"+c,d-c,t,()=>tone(660,.12)));
  }else{
    const m5=Math.floor(t/300);if(m5>0)gOnce(k+"m"+m5,m5*300,t,()=>speak(`${m5*5} minutos.`));
    const P=R.paces(ST.k5);if(ph.km&&P&&ph.k=="longo"){const est=ph.km*(P.E[0]+P.E[1])/2;gOnce(k+"est",est,t,()=>speak(`Pelo seu ritmo leve, você deve estar perto dos ${String(ph.km).replace(".",",")} quilômetros.`))}
  }
  gPaint()}
function gPaint(){if(!G)return;const el=gEl()/1000,ph=G.phs[G.idx];if(!ph)return;const t=el-G.phStart/1000;
  const c=$("gclk");if(c)c.textContent=R.clock(ph.dur?Math.ceil(ph.dur-t):t);
  const o=$("gtot");if(o)o.textContent=R.clock(el);
  const b=$("gfill");if(b&&ph.dur)b.style.width=Math.min(100,t/ph.dur*100)+"%"}
function gSkip(){const el=gEl();G.phStart=el;G.idx++;G.endTap=0;if(!G.phs[G.idx]){gFinish();return}gAnnounce();renderFocus()}
function gFinish(){if(!G)return;G.total=Math.round(gEl()/1000);gStop();const v=G.voice;G.voice=true;if(v)speak("Corrida concluída. Bom trabalho!");G.voice=v;tone(784,.2);setTimeout(()=>tone(988,.35),220);buzz([200,100,200,100,400]);FO.phase="runend";renderFocus();$("focus").scrollTop=0}
function fGuide(){const ph=G.phs[G.idx],P=R.paces(ST.k5),tot=R.totalPlanned(G.phs),nx=G.phs[G.idx+1];
  const segs=G.phs.map((p,i)=>`<i class="${HOT(p.k)?"f":""}${i<G.idx?" ok":""}${i==G.idx?" cur":""}" style="flex:${p.dur||420} 1 0"></i>`).join("");
  return `<div class="gd"><div class="gsegs" aria-hidden="true">${segs}</div><p class="gph">${R.PH[ph.k]}${ph.rep?` <span>${ph.rep} de ${ph.of}</span>`:""}</p><p class="gclk" id="gclk" role="timer" aria-live="off">0:00</p>${ph.dur?`<div class="gbar" aria-hidden="true"><i id="gfill"></i></div>`:""}<p class="gpace">${R.phasePace(ph,P)||"Ritmo de conversa"}</p><p class="gtot">Total <b id="gtot">0:00</b>${tot?` de ${R.clock(tot)}`:""}</p>${nx?`<p class="gnx">A seguir: ${R.PH[nx.k]}${nx.dur?", "+durShort(nx.dur):""}</p>`:""}${G.pausedAt?`<p class="gpaused">Pausado</p>`:""}<div class="gbtns"><button class="cta gbig" id="gpause">${G.pausedAt?"Continuar":"Pausar"}</button>${ph.dur?`<button class="ghost" id="gskip">Pular fase</button>`:`<button class="ghost" id="gdone">Terminei</button>`}<button class="ghost" id="gvoice" aria-pressed="${G.voice}">${G.voice?"Voz ligada":"Voz desligada"}</button><button class="ghost gend" id="gend">${G.endTap?"Toque de novo para encerrar":"Encerrar corrida"}</button></div></div>`}
function fRunEnd(){const dk=FO.d,isTest=/teste/i.test(runPlanOf(dk)),s=sess(dk,false),r=s&&s.run||{},sec=G?G.total:(r.sec||0),P=R.paces(ST.k5);
  const est=P&&sec?"≈ "+R.kmTxt(sec/((P.E[0]+P.E[1])/2))+" no ritmo leve":"Ex.: 5,2";
  return `<div class="frun rend"><div class="fmain"><p class="flab">Corrida concluída</p><p class="gclk">${R.clock(sec)}</p><p class="tip">Confira a distância no relógio ou no Strava e salve.</p><div class="rfs"><label class="rf"><span>Distância (km)</span><input class="in" id="gkm" inputmode="decimal" autocomplete="off" placeholder="${est}" value="${r.km?R.kmTxt(r.km):""}"></label><label class="rf"><span>Tempo (min:seg)</span><input class="in" id="gsec" inputmode="decimal" autocomplete="off" value="${R.clock(sec)}"></label></div>${isTest?`<label class="chk"><input type="checkbox" id="gk5" checked> Usar como meu novo tempo de 5 km</label>`:""}<p class="msg" id="gmsg"></p><button class="cta blue fbig" id="gsave">Salvar corrida</button><button class="ghost wide" id="gdiscard">Sair sem salvar</button></div></div>`}
function gSave(){const dk=FO.d,D=DAYS.find(x=>x[0]==dk),km=num($("gkm").value),sec=R.parseClock($("gsec").value)||(G&&G.total)||null;
  if(!km||km<=0||km>100){$("gmsg").textContent="Informe a distância em km para salvar.";$("gkm").focus();return}
  const pc=sec?sec/km:0;if(pc&&(pc<150||pc>1200)&&!FO.warned){FO.warned=1;$("gmsg").textContent=`Isso dá ${R.paceTxt(pc)}, o que parece fora do normal. Confira a distância e o tempo, ou toque em Salvar de novo.`;return}
  FO.warned=0;
  const s=sess(dk,true);s.run=Object.assign(s.run||{},{tipo:RUNT[D[4]][0],plano:runPlanOf(dk),ok:true,km,sec,guided:true});s.run.tempo=runSum(s.run);s.upd=Date.now();saveSes(sid(dk));
  const k5=$("gk5");if(k5&&k5.checked&&sec&&km>=4.8&&km<=5.3){ST.k5=Math.round(sec*5/km);saveState()}
  G=null;FO.phase="sum";renderFocus();$("focus").scrollTop=0}
document.addEventListener("visibilitychange",()=>{if(document.visibilityState=="visible"&&G)gTick()});

/* ===== Strava: conectar, buscar corridas e importar sem duplicar ===== */
let STV=null,SYNC=0,stOffTap=0,stPending=0,toastT=null;
function toast(m){const t=$("toast");if(!t)return;t.textContent=m;t.hidden=false;requestAnimationFrame(()=>t.classList.add("on"));clearTimeout(toastT);toastT=setTimeout(()=>{t.classList.remove("on");setTimeout(()=>{t.hidden=true},300)},3800)}
async function stravaLoad(){if(!UID)return;try{const d=await F.getDoc(F.doc(F.fs,"users",UID,"meta","strava"));STV=d.exists()?d.data():null}catch(e){STV=null}}
const stCall=(name,data)=>F.httpsCallable(F.fns,name)(data||{});
function stErr(e){const c=String(e&&e.code||""),m=String(e&&e.message||"");
  if(!navigator.onLine)return "Sem internet agora. Tente quando a conexão voltar.";
  if(/not-found/.test(c))return "A conexão com o Strava ainda não foi publicada (faltam as functions no Firebase).";
  if(m&&!/^(internal|INTERNAL)$/.test(m))return m;
  return "Não deu certo agora. Tente de novo."}
function paintStrava(msg){const el=$("pstrava");if(!el)return;const w=STV&&STV.last?new Date(STV.last):null;
  el.innerHTML=(STV?`<p class="fl">Strava</p><p class="stline">Conectado${STV.name?` como <b>${esc(STV.name)}</b>`:""}.${w?` Última busca em ${dm(ymd(w))}, ${String(w.getHours()).padStart(2,"0")}:${String(w.getMinutes()).padStart(2,"0")}.`:""}</p><div class="two"><button class="ghost" id="stsync"${SYNC?" disabled":""}>${SYNC?"Buscando…":"Buscar corridas"}</button><button class="ghost danger" id="stoff">${stOffTap?"Toque de novo":"Desconectar"}</button></div>`
    :`<p class="fl">Strava</p><p class="stline">Conecte para as corridas gravadas no Strava entrarem sozinhas no Sola, com distância, tempo e ritmo.</p><button class="stbtn" id="stconnect">Conectar com o Strava</button>`)
    +`<p class="pinst" id="stmsg" role="status">${esc(msg||"")}</p>`}
const runWeekAt=d=>{const n=Math.round((monday(pd(d))-pd(ST.start))/864e5/7)+1;return ((Math.max(1,n)-1)%8)+1};
function importRuns(list){let n=0;
  for(const a of list){if(!/^\d{4}-\d{2}-\d{2}$/.test(String(a.date||""))||!(a.km>0)||!(a.sec>0))continue;
    const dk=KEYS[pd(a.date).getDay()],id=a.date+"-"+dk,D=DAYS.find(x=>x[0]==dk),pl=D&&D[4]>=0;
    let s=SES[id];const r=s&&s.run;
    if(r&&r.strava==a.id&&r.km==a.km&&r.sec==a.sec)continue;
    if(r&&r.strava&&r.strava!=a.id&&(r.km||0)>=a.km)continue;
    if(!s)s=SES[id]={date:a.date,day:dk,title:pl?titleOf(dk):"Corrida",ex:[],run:null,upd:Date.now()};
    s.run=Object.assign({},r||{},{tipo:(r&&r.tipo)||(pl?RUNT[D[4]][0]:"Corrida"),plano:(r&&r.plano)||(pl?RUN[runWeekAt(a.date)-1][D[4]]:""),ok:true,km:a.km,sec:a.sec,strava:String(a.id),nome:String(a.name||"").slice(0,80)});
    s.run.tempo=runSum(s.run);s.upd=Date.now();saveSes(id);n++}
  return n}
async function stravaSync(auto){if(!STV||SYNC||!UID)return;SYNC=1;if(!auto)paintStrava("Buscando corridas no Strava…");let msg="";
  try{const after=STV.last?Math.floor(STV.last/1000)-3*86400:0,r=await stCall("stravaSync",{after}),n=importRuns((r.data&&r.data.runs)||[]);STV.last=Date.now();
    msg=n?`${n} ${n==1?"corrida importada":"corridas importadas"} do Strava.`:"Nenhuma corrida nova no Strava.";
    if(n){toast(msg);if(FO)renderFocus();else render()}}
  catch(x){msg=stErr(x);if(/permission-denied|failed-precondition/.test(String(x&&x.code)))STV=null;if(!auto)toast(msg)}
  finally{SYNC=0;if(!$("prof").hidden)paintStrava(msg)}}
$("pstrava").addEventListener("click",async e=>{
  if(e.target.closest("#stconnect")){paintStrava("Abrindo o Strava…");
    try{const r=await stCall("stravaStart",{origin:location.origin});
      if(r.data&&r.data.demo){await stravaLoad();paintStrava("Conectado (demonstração).");stravaSync(false);return}
      stPending=1;location.href=r.data.url}catch(x){paintStrava(stErr(x))}return}
  if(e.target.closest("#stsync")){stravaSync(false);return}
  if(e.target.closest("#stoff")){if(!stOffTap){stOffTap=1;paintStrava();setTimeout(()=>{if(stOffTap){stOffTap=0;if(!$("prof").hidden)paintStrava()}},4000);return}
    stOffTap=0;try{await stCall("stravaDisconnect");STV=null;paintStrava("Strava desconectado. As corridas já importadas continuam no Sola.")}catch(x){paintStrava(stErr(x))}}});
document.addEventListener("visibilitychange",async()=>{if(document.visibilityState!="visible"||!UID)return;
  if(stPending||!STV){const had=!!STV;await stravaLoad();if(STV&&!had){stPending=0;toast("Strava conectado.");if(!$("prof").hidden)paintStrava();stravaSync(true)}return}
  if(Date.now()-(STV.last||0)>3600e3)stravaSync(true)});

/* ===== abas ===== */
let lastDay=null;
function syncTabs(){const v=day=="historico"?"evolucao":day=="hoje"?"hoje":"treino";
  $("days").hidden=v!="treino";$("reset").hidden=v!="treino";
  document.querySelectorAll("#tabbar [data-tab]").forEach(b=>{const on=b.dataset.tab==v;b.classList.toggle("on",on);b.setAttribute("aria-current",String(on))})}
$("tabbar").addEventListener("click",e=>{const b=e.target.closest("[data-tab]");if(!b)return;const t=b.dataset.tab;
  if(!VIEWS.includes(day))lastDay=day;
  if(t=="hoje")go("hoje");
  else if(t=="treino")go(VIEWS.includes(day)?(lastDay||todayKey):day);
  else if(t=="evolucao")go("historico");
  else if(t=="perfil")openProfile()});
$("avatar").onclick=()=>openProfile();

/* ===== perfil ===== */
let USER=null,installEvt=null;
const standalone=()=>matchMedia("(display-mode: standalone)").matches||navigator.standalone===true;
window.addEventListener("beforeinstallprompt",e=>{e.preventDefault();installEvt=e});
function initials(n){return (n||"?").trim().split(/\s+/).slice(0,2).map(p=>p[0]||"").join("").toUpperCase()||"?"}
function paintAvatar(el,u){el.textContent="";if(u&&u.photoURL){const i=document.createElement("img");i.src=u.photoURL;i.alt="";i.referrerPolicy="no-referrer";i.onerror=()=>{el.textContent=initials(u.displayName||u.email)};el.appendChild(i)}else el.textContent=initials(u&&(u.displayName||u.email))}
function setUser(u){USER=u;const first=(u.displayName||"").trim().split(/\s+/)[0];$("hi").textContent=first?"Olá, "+first+"!":"Olá!";paintAvatar($("avatar"),u)}
function openProfile(){if(!USER)return;
  paintAvatar($("pav"),USER);$("pname").textContent=USER.displayName||"Sem nome";$("pmail").textContent=USER.email||"";
  const all=Object.values(SES).filter(s=>s&&(s.ex||[]).some(e=>okSets(e).length));
  const wkN=all.filter(s=>ymd(monday(pd(s.date)))==WK).length;
  $("pstats").innerHTML=`<div class="kpi"><b>${all.length}</b><span>treinos registrados</span></div><div class="kpi"><b>${wkN}</b><span>nesta semana</span></div>`;
  $("pk5").value=ST.k5?R.clock(ST.k5):"";k5txt();paintStrava();paintPlan();paintVoz();$("pvoz").hidden=!runPlanCount();
  const rn=runPlanCount()>0;[$("pk5"),$("pk5txt"),document.querySelector('label[for="pk5"]'),$("rrun")].forEach(el=>{if(el)el.hidden=!rn&&!(el.id!="rrun"&&ST.k5)});
  $("pinstall").hidden=standalone();$("pinsttxt").hidden=true;
  openSheet("prof")}
let k5dirty=false;
function k5txt(){const P=R.paces(ST.k5);$("pk5txt").textContent=P?`Leve ${R.easyTxt(P)}. Tiros ${R.paceTxt(P.I)}. Trote ${R.paceTxt(P.J)}.`:"Usado para calcular o ritmo-alvo das corridas. Use o seu melhor 5 km recente, por exemplo 26:30."}
$("pk5").addEventListener("input",e=>{const raw=e.target.value.trim(),v=R.parseClock(raw);if(v&&R.paces(v)){ST.k5=v;saveState();k5dirty=true}else if(!raw){ST.k5=null;saveState();k5dirty=true}k5txt()});
$("pinstall").onclick=async()=>{
  if(installEvt){installEvt.prompt();try{await installEvt.userChoice}catch(e){}installEvt=null;return}
  const ios=/iphone|ipad|ipod/i.test(navigator.userAgent);
  $("pinsttxt").textContent=ios?"No iPhone: abra este endereço no Safari, toque em Compartilhar e depois em “Adicionar à Tela de Início”.":"No Android: abra no Chrome, toque no menu ⋮ e depois em “Instalar app” ou “Adicionar à tela inicial”.";
  $("pinsttxt").hidden=false};
$("plogout").onclick=async()=>{closeSheets();flushAll();try{await F.signOut(F.auth)}catch(e){}};

/* ===== login ===== */
const AE={"auth/invalid-credential":"E-mail ou senha incorretos.","auth/wrong-password":"E-mail ou senha incorretos.","auth/user-not-found":"Não existe conta com esse e-mail.","auth/invalid-email":"Esse e-mail não parece válido.","auth/missing-password":"Digite a sua senha.","auth/email-already-in-use":"Já existe uma conta com esse e-mail. Tente entrar.","auth/weak-password":"A senha precisa ter pelo menos 6 caracteres.","auth/too-many-requests":"Muitas tentativas. Espere um pouco e tente de novo.","auth/network-request-failed":"Sem conexão com a internet.","auth/unauthorized-domain":"Este endereço não está autorizado no Firebase (Authentication > Configurações > Domínios autorizados).","auth/operation-not-allowed":"Esse tipo de login não está ativado no Firebase.","auth/account-exists-with-different-credential":"Esse e-mail já está ligado a outra forma de login.","x/name":"Digite o seu nome."};
function authErr(e,id){const c=e&&e.code||"";if(c=="auth/popup-closed-by-user"||c=="auth/cancelled-popup-request")return;const el=$(id);el.classList.remove("ok");el.textContent=AE[c]||("Não deu certo agora. Tente de novo."+(c?" ("+c+")":""))}
let mode="login";
function form(m){mode=m;$("awelcome").hidden=true;$("aform").hidden=false;$("ferr").textContent="";$("ferr").classList.remove("ok");
  const t={login:["Entrar","Use o e-mail e a senha da sua conta.","Entrar"],signup:["Criar conta","Leva menos de um minuto.","Criar conta"],reset:["Recuperar senha","Enviamos um link para criar uma senha nova.","Enviar link"]}[m];
  $("atitle").textContent=t[0];$("asub").textContent=t[1];$("asubmit").textContent=t[2];
  $("fname").hidden=$("lname").hidden=m!="signup";$("pwbox").hidden=$("lpass").hidden=m=="reset";$("aforgot").hidden=m!="login";
  $("fpass").autocomplete=m=="signup"?"new-password":"current-password";
  $("aswitch").innerHTML=m=="signup"?'Já tem conta? <button type="button" class="lnk" data-m="login">Entrar</button>':m=="login"?'Não tem conta? <button type="button" class="lnk" data-m="signup">Criar conta</button>':'<button type="button" class="lnk" data-m="login">Voltar para entrar</button>';
  setTimeout(()=>{try{$(m=="signup"?"fname":"femail").focus()}catch(e){}},60)}
function welcome(){$("awelcome").hidden=false;$("aform").hidden=true;$("aerr").textContent=""}
$("aemail").onclick=()=>form("login");$("asignup").onclick=()=>form("signup");$("aback").onclick=welcome;$("aforgot").onclick=()=>form("reset");
$("aswitch").onclick=e=>{const b=e.target.closest("[data-m]");if(b)form(b.dataset.m)};
$("feye").onclick=()=>{const p=$("fpass"),s=p.type=="password";p.type=s?"text":"password";$("feye").textContent=s?"Ocultar":"Mostrar"};
$("aform").onsubmit=async e=>{e.preventDefault();const em=$("femail").value.trim(),pw=$("fpass").value,nm=$("fname").value.trim();
  $("ferr").textContent="";$("ferr").classList.remove("ok");$("asubmit").disabled=true;
  try{
    if(mode=="login")await F.signInWithEmailAndPassword(F.auth,em,pw);
    else if(mode=="signup"){if(!nm)throw {code:"x/name"};const c=await F.createUserWithEmailAndPassword(F.auth,em,pw);await F.updateProfile(c.user,{displayName:nm});setUser(c.user)}
    else{await F.sendPasswordResetEmail(F.auth,em);$("ferr").textContent="Pronto! Se existir uma conta com esse e-mail, o link chega em instantes.";$("ferr").classList.add("ok")}
  }catch(x){authErr(x,"ferr")}finally{$("asubmit").disabled=false}};
let GP=null;
$("agoogle").onclick=async()=>{$("aerr").textContent="";GP=GP||new F.GoogleAuthProvider();GP.setCustomParameters({prompt:"select_account"});
  try{if(standalone())await F.signInWithRedirect(F.auth,GP);else await F.signInWithPopup(F.auth,GP)}
  catch(e){if(["auth/popup-blocked","auth/operation-not-supported-in-this-environment","auth/web-storage-unsupported"].includes(e&&e.code)){try{await F.signInWithRedirect(F.auth,GP)}catch(x){authErr(x,"aerr")}}else authErr(e,"aerr")}};

/* ===== carregar dados da conta ===== */
/* conta nova (sem documento) passa pelo cadastro; conta antiga sem "plan" continua no plano original */
let ONB=null;
async function loadUser(u){
  UID=u.uid;ONB=null;const ur=F.doc(F.fs,"users",UID);
  const [us,qs]=await Promise.all([F.getDoc(ur),F.getDocs(F.query(F.collection(F.fs,"users",UID,"sessions"),F.orderBy("date","desc"),F.limit(1000)))]);
  if(us.exists()){const b=us.data()||{};ST={swap:b.swap||{},custom:b.custom||{},start:b.start||WK,load:b.load||{},k5:b.k5??null,plan:b.plan||null,prev:b.prev||null}}
  else{ST=ST0();ONB=us.metadata.fromCache?"offline":"new"}
  applyPlan();
  SES={};qs.forEach(d=>{SES[d.id]=d.data()});
  await stravaLoad();
}
const show=id=>{["splash","auth","setup","appv","onb"].forEach(x=>{$(x).hidden=x!=id});$("tabbar").hidden=id!="appv"};
function enterApp(){
  show("appv");setStatus(navigator.onLine?"ok":"off");render();
  try{document.querySelector(".chip.on").scrollIntoView({inline:"center",block:"nearest"})}catch(e){}
  if(STV&&Date.now()-(STV.last||0)>3600e3)stravaSync(true);
}
/* ===== cadastro: gera o plano da conta ===== */
function openCadastro(redo){
  if(FO)closeFocus();closeSheets();show("onb");
  const first=USER&&(USER.displayName||"").trim().split(/\s+/)[0];
  startCadastro({root:$("onb"),name:first||"",redo,offline:!redo&&ONB=="offline",today:TODAY,ans:redo&&ST.plan?ST.plan.ans:null,k5:ST.k5||null,
    onRetry:async()=>{show("splash");try{await loadUser(USER)}catch(e){console.warn(e);ONB="offline"}if(ONB)openCadastro(false);else enterApp()},
    onCancel:()=>enterApp(),
    onDone:(plan,ans)=>finishCadastro(plan,ans,redo)});
}
function finishCadastro(plan,ans,redo){
  if(redo){ST.prev={plan:ST.plan||null,swap:ST.swap,custom:ST.custom,start:ST.start,at:TODAY};ST.swap={};ST.custom=ST.custom.extra?{extra:ST.custom.extra}:{}}
  ST.plan=plan;ST.start=WK;if(ans.k5)ST.k5=ans.k5;applyPlan();
  if(!redo&&ONB=="new"){setStatus("saving");F.setDoc(F.doc(F.fs,"users",UID),JSON.parse(JSON.stringify(Object.assign(stateBody(),{created:Date.now(),upd:Date.now()})))).then(()=>setStatus("ok")).catch(e=>{console.warn(e);setStatus("err")})}
  else saveState();
  ONB=null;day="hoje";enterApp();toast(redo?"Plano novo pronto. O histórico continua aqui.":"Seu plano está pronto. Bom treino!");
}
let undoArm=0;
function undoPlan(){const p=ST.prev;if(!p)return;ST.plan=p.plan||null;ST.swap=p.swap||{};ST.custom=p.custom||{};ST.start=p.start||WK;ST.prev=null;applyPlan();saveState();closeSheets();day="hoje";render();toast("Plano anterior de volta.")}
function planLine(){const g=WD.length,r=runPlanCount();return `${g} ${g==1?"dia":"dias"} de musculação${r?` e ${r} ${r==1?"corrida":"corridas"}`:""} por semana.`}
function paintPlan(){const p=ST.plan;undoArm=0;
  $("pplan").innerHTML=`<h4>Seu plano</h4><p>${p?`Gerado pelo cadastro${p.made?" em "+dm(p.made):""}. `:"Plano original, feito sob medida. "}${planLine()}</p>${p&&p.alert?`<p class="ob-warn">Você marcou um item do PAR-Q no cadastro: converse com um médico antes de treinar pesado.</p>`:""}<button class="ghost wide" id="predo">Refazer avaliação</button>${ST.prev?`<button class="ghost wide" id="pundo">Voltar ao plano anterior</button>`:""}`}
$("pplan").onclick=e=>{const b=e.target.closest("button");if(!b)return;
  if(b.id=="predo"){openCadastro(true);return}
  if(b.id=="pundo"){if(Date.now()-undoArm<4000){undoPlan();return}undoArm=Date.now();b.textContent="Toque de novo para voltar ao plano anterior"}};
if("serviceWorker" in navigator)window.addEventListener("load",()=>navigator.serviceWorker.register("/sw.js").catch(()=>{}));
if(!F.configured)show("setup");
else{
  F.getRedirectResult(F.auth).catch(e=>authErr(e,"aerr"));
  F.onAuthStateChanged(F.auth,async u=>{
    if(!u){if(FO)closeFocus();UID=null;USER=null;STV=null;ONB=null;ST=ST0();applyPlan();SES={};show("auth");welcome();return}
    show("splash");
    try{await loadUser(u)}catch(e){console.warn(e);ONB="offline"}
    setUser(u);
    if(ONB){openCadastro(false);return}
    enterApp();
  });
}
