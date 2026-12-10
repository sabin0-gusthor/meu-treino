/* Meu Treino — app (PWA) com Firebase */
import {EX,EQ,POOL,GRP,RUN,RUNT} from "./data.js";
import * as F from "./fb.js";

const DAYS=[["seg","Seg","Superiores A","Peito, costas, ombro e braços · o dia mais pesado",0],["ter","Ter","Inferiores A","Foco em quadríceps",-1],["qua","Qua","Push","Peito, ombro e tríceps",1],["qui","Qui","Pull","Costas, bíceps e antebraço",-1],["sex","Sex","Inferiores B","Foco em posterior de coxa",-1],["sab","Sáb","Longão","Só corrida hoje",2],["dom","Dom","Descanso","Recuperação total",-1]];
const WD=["seg","ter","qua","qui","sex"],WN={seg:"Segunda",ter:"Terça",qua:"Quarta",qui:"Quinta",sex:"Sexta",sab:"Sábado",dom:"Domingo",extra:"Extra"};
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
let ST={swap:{},custom:{},start:WK,load:{}},SES={},UID=null;
const STATUS={ok:"Sincronizado com a sua conta ✓",saving:"Salvando…",off:"Sem internet: fica salvo no aparelho e sincroniza quando a conexão voltar.",err:"Não consegui salvar agora. Tento de novo na próxima alteração."};
function setStatus(s){const el=$("status");if(el)el.textContent=STATUS[s]||""}
const stateBody=()=>({swap:ST.swap,custom:ST.custom,start:ST.start,load:ST.load,v:2});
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
const BASE={};for(const d in EX)BASE[d]=EX[d].map((e,i)=>({n:e[0],id:e[1],s:e[2],r:e[3],d:e[4],ds:e[5],c:e[6],t:e[7],ab:!!e[8],g:GRP[d][i]}));
const EQOF={};for(const g in POOL)POOL[g][1].forEach(x=>{EQOF[x[1]]=x[2]});
const items=d=>ST.custom[d]?ST.custom[d].items:(BASE[d]||[]);
const altOf=(d,i)=>{const id=ST.swap[d+"-"+i],it=items(d)[i];if(!id||!it)return null;const g=POOL[it.g];return g?g[1].find(x=>x[1]==id)||null:null};
const eff=(d,i)=>{const it=items(d)[i],al=altOf(d,i);return Object.assign({},it,al?{n:al[0],id:al[1],c:"",t:"No lugar de: "+it.n+(al[3]?" · "+al[3]:""),orig:it.n}:{})};
const yt=n=>"https://www.youtube.com/results?search_query="+encodeURIComponent(n+" execução correta");
const todayKey=["dom","seg","ter","qua","qui","sex","sab"][new Date().getDay()];
const dayList=()=>(ST.custom.extra?DAYS.concat([["extra","Extra",ST.custom.extra.name,"Treino gerado",-1]]):DAYS);
const titleOf=d=>ST.custom[d]?ST.custom[d].name:((DAYS.find(x=>x[0]==d)||[])[2]||d);
const runWeek=()=>{const n=Math.round((monday()-pd(ST.start))/864e5/7)+1;return ((Math.max(1,n)-1)%8)+1};
let day=dayList().some(d=>d[0]==location.hash.slice(1))||location.hash=="#historico"?location.hash.slice(1):todayKey;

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
function render(){syncTabs();
  const DL=dayList();if(day!="historico"&&!DL.some(d=>d[0]==day))day=todayKey;
  const n=Object.values(SES).filter(s=>s&&((s.ex||[]).some(e=>okSets(e).length)||(s.run&&s.run.ok))).length;
  $("days").innerHTML=DL.map(d=>`<button class="chip${d[0]==day?" on":""}${d[0]==todayKey?" today":""}" data-d="${d[0]}" aria-current="${d[0]==day}"><b>${d[1]}</b><small>${esc(ST.custom[d[0]]?ST.custom[d[0]].name:d[2])}</small></button>`).join("");
  if(day=="historico"){renderHist();return}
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
    run=`<article class="run"><svg viewBox="0 0 400 84" preserveAspectRatio="none" aria-hidden="true"><rect width="400" height="84" fill="#7a2416"/>${[0,1,2,3].map(j=>`<path d="M0 ${18+j*16} C120 ${4+j*16} 280 ${34+j*16} 400 ${16+j*16}" stroke="#f3f0ea" stroke-opacity=".55" stroke-width="2" fill="none"/>`).join("")}</svg><div class="body"><h3>${t[0]}</h3><p class="big">${RUN[w-1][D[4]]}</p><p class="tip">Semana ${w} do plano de corrida · ${t[1]}</p><label class="fl" for="rtime">Tempo / ritmo</label><input class="in" id="rtime" autocomplete="off" placeholder="Ex.: 31 min · 5:40/km" value="${esc(r.tempo||"")}"><button class="done${on?" on":""}" id="rdone" aria-pressed="${on}">${on?"Feito ✓":"Marcar como feito"}</button></div></article>`;
    if(D[4]==2){tot+=1;if(on)got+=1}}
  const series=ex.reduce((a,_,i)=>a+eff(day,i).s,0);
  const title=cu?cu.name:D[2],sub=cu?(day=="extra"?"Treino gerado":"Treino gerado no lugar de "+D[2]):D[3];
  const cbar=cu?`<div class="cust"><span>Gerado em ${esc(cu.date||"")}</span><button class="ghost" id="cdel">${day=="extra"?"Apagar treino extra":"Voltar ao treino do plano"}</button></div>`:"";
  const note=day!=todayKey&&day!="extra"?`<p class="tip">Registrando com a data de hoje (${dm(TODAY)}).</p>`:"";
  $("hero").innerHTML=`<h2>${esc(title)}</h2><p>${esc(sub)}</p><div class="meta">${ex.length?`<span>${ex.length} exercícios</span><span>${series} séries</span>`:""}${tot?`<span>${got}/${tot} feitas</span>`:""}</div>${tot?`<div class="bar"><i style="width:${Math.round(got/tot*100)}%"></i></div>`:""}${note}${cbar}`;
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
  const tile=(v,l,s)=>`<div class="kpi"><b>${v}</b><span>${l}</span>${s?`<small>${s}</small>`:""}</div>`;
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
  const done=new Set(all.map(s=>s.date)),cols=weekKeys(12);
  const heat=`<section class="card"><h3>Consistência</h3><p class="cap">Dias com treino registrado nas últimas 12 semanas.</p><div class="hm"><div class="hmd">${["S","T","Q","Q","S","S","D"].map(x=>`<span>${x}</span>`).join("")}</div><div class="hmg">${cols.map(k=>{const m=pd(k);return `<div class="hmc">${[0,1,2,3,4,5,6].map(o=>{const d=new Date(m);d.setDate(m.getDate()+o);const y=ymd(d),fut=y>TODAY;return `<i class="${done.has(y)?"on":""}${fut?" fu":""}${y==TODAY?" td":""}" title="${dm(y)}${done.has(y)?": treinou":""}"></i>`}).join("")}</div>`}).join("")}</div></div><p class="cap">${cols.map(k=>(wk[k]||[]).length).filter(x=>x>=3).length} das 12 semanas com 3 treinos ou mais.</p></section>`;
  /* recordes */
  const rec=`<section class="card"><h3>Recordes</h3><p class="cap">Melhor 1RM estimada de cada exercício (fórmula de Epley) e quanto subiu desde o primeiro registro.</p>${prList.length?prList.map(p=>`<div class="pr"><span><b>${esc(p.n)}</b><small>${fmt(p.best.mx)} kg × ${esc(p.best.sets.find(x=>num(x.kg)==p.best.mx)?.reps??"")} em ${dm(p.best.d)}</small></span><span class="pv"><b>${fmt(p.best.e1)} kg</b><small>${p.cnt>1?(p.gain>=0?"+":"")+fmt(p.gain)+" kg":"1º registro"}</small></span></div>`).join(""):`<p class="empty">Seus recordes aparecem aqui.</p>`}</section>`;
  /* histórico */
  const list=all.length?Object.keys(wk).sort().reverse().map(k=>`<h3 class="wh">Semana de ${dm(k)}</h3>`+wk[k].map(s=>{
    const exs=(s.ex||[]).filter(e=>okSets(e).length),d=pd(s.date);
    return `<details class="hs"><summary><span><b>${WDS[d.getDay()]}, ${dm(s.date)} · ${esc(s.title||WN[s.day]||"")}</b><small>${exs.length} ${exs.length==1?"exercício":"exercícios"} · ${Math.round(vol(s)).toLocaleString("pt-BR")} kg${s.run&&s.run.ok?" · corrida feita":""}</small></span></summary>${exs.map(e=>`<p class="hl"><b>${esc(e.n)}</b><span>${okSets(e).map(x=>(num(x.kg)!=null?fmt(x.kg)+" × ":"")+esc(x.reps??"")).join(" · ")}</span></p>`).join("")}${s.run&&(s.run.ok||s.run.tempo)?`<p class="hl"><b>Corrida</b><span>${esc(s.run.plano||"")}${s.run.tempo?" · "+esc(s.run.tempo):""}</span></p>`:""}<button class="ghost del" data-id="${esc(s.date+"-"+s.day)}">Apagar registro</button></details>`}).join("")).join(""):`<p class="empty">Nenhum treino registrado ainda. Conclua uma série com ✓ e ela aparece aqui.</p>`;
  $("list").innerHTML=`<div class="evo">${kpis}<div class="cards">${exCard}${vbars}${mus}${heat}${rec}</div><h2 class="hh">Histórico</h2>${list}</div>`;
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
function tick(){$("tt").textContent=Math.floor(left/60)+":"+String(left%60).padStart(2,"0");if(left<=0){$("timer").classList.add("end");$("tt").textContent="0:00";$("tn").textContent="Bora, próxima série!";clearInterval(T);T=null;try{navigator.vibrate&&navigator.vibrate([200,100,200])}catch(e){}setTimeout(()=>{if(!T)$("timer").classList.remove("show","end")},6000);return}left--}
function cancelBeep(){try{if(beep){beep.stop();beep=null}}catch(e){}}
function schedule(){cancelBeep();try{audio=audio||new (window.AudioContext||window.webkitAudioContext)();audio.resume();const o=audio.createOscillator(),g=audio.createGain();o.frequency.value=880;g.gain.value=.15;o.connect(g).connect(audio.destination);const at=audio.currentTime+left;o.start(at);o.stop(at+.6);beep=o}catch(e){}}
function startRest(sec,name){left=sec;$("timer").classList.remove("end");$("timer").classList.add("show");$("tn").innerHTML="Descanso<small></small>";$("tn").querySelector("small").textContent=name;schedule();clearInterval(T);tick();T=setInterval(tick,1000)}
$("tadd").onclick=()=>{if(!T){startRest(15,"Mais 15 s");return}left+=15;schedule();tick()};
$("tskip").onclick=()=>{clearInterval(T);T=null;cancelBeep();$("timer").classList.remove("show","end")};

/* interação */
const go=d=>{day=d;try{history.replaceState(null,"","#"+d)}catch(x){location.hash=d}render();window.scrollTo({top:0})};
$("days").onclick=e=>{const b=e.target.closest(".chip");if(b)go(b.dataset.d)};
let it2=null;
$("list").addEventListener("input",e=>{const t=e.target;
  if(t.id=="rtime"){const s=sess(day,true);s.run=Object.assign(s.run||{tipo:RUNT[(DAYS.find(x=>x[0]==day)||[])[4]]?.[0]||"",plano:""},{tempo:t.value.slice(0,60)});s.upd=Date.now();clearTimeout(it2);it2=setTimeout(()=>saveSes(sid(day)),600);return}
  if(!t.classList.contains("kg")&&!t.classList.contains("rp"))return;
  const i=+t.dataset.i,j=+t.dataset.j,s=sess(day,true),en=entry(s,i,eff(day,i));en.sets[j]=en.sets[j]||{kg:null,reps:null,ok:false};
  if(t.classList.contains("kg"))en.sets[j].kg=num(t.value);else en.sets[j].reps=num(t.value);
  s.upd=Date.now();clearTimeout(it2);it2=setTimeout(()=>saveSes(sid(day)),600)});
$("list").onclick=e=>{
  const ck=e.target.closest(".ck");
  if(ck){const i=+ck.dataset.i,j=+ck.dataset.j,it=eff(day,i),s=sess(day,true),en=entry(s,i,it),row=ck.closest(".sr");
    const x=en.sets[j]=en.sets[j]||{kg:null,reps:null,ok:false};
    if(!x.ok){const kgI=row.querySelector(".kg"),rpI=row.querySelector(".rp");x.kg=num(kgI.value)??num(kgI.placeholder);x.reps=num(rpI.value)??num(rpI.placeholder)}
    x.ok=!x.ok;s.upd=Date.now();saveSes(sid(day));render();if(x.ok)startRest(it.ds,it.n);return}
  const w=e.target.closest(".swap");if(w){openSwap(+w.dataset.i);return}
  if(e.target.closest("#rdone")){const D=DAYS.find(x=>x[0]==day),s=sess(day,true),r=s.run=s.run||{};r.tipo=RUNT[D[4]][0];r.plano=RUN[runWeek()-1][D[4]];r.ok=!r.ok;s.upd=Date.now();saveSes(sid(day));render();return}
  const dl=e.target.closest(".del");if(dl){if(dl.dataset.c!="1"){dl.dataset.c="1";dl.textContent="Toque de novo para apagar";return}delete SES[dl.dataset.id];saveSes(dl.dataset.id);render()}};
$("hero").onclick=e=>{if(!e.target.closest("#cdel"))return;delete ST.custom[day];Object.keys(ST.swap).forEach(k=>{if(k.startsWith(day+"-"))delete ST.swap[k]});saveState();if(day=="extra")day=todayKey;render()};
$("reset").onclick=()=>{if(day=="historico")return;delete SES[sid(day)];saveSes(sid(day));render()};
$("rrun").onclick=()=>{ST.start=WK;saveState();render()};
window.addEventListener("hashchange",()=>{const h=location.hash.slice(1);if(h=="historico"||dayList().some(d=>d[0]==h)){day=h;render()}});

/* folhas */
let back=null;
function openSheet(id){back=document.activeElement;$(id).hidden=false;document.body.style.overflow="hidden";try{$(id).querySelector(".x").focus()}catch(x){}}
function closeSheets(){["sheet","gen","prof"].forEach(id=>$(id).hidden=true);document.body.style.overflow="";try{back&&back.focus()}catch(x){}}
document.querySelectorAll("[data-close]").forEach(b=>b.onclick=closeSheets);
document.addEventListener("keydown",e=>{if(e.key=="Escape")closeSheets()});
let swI=-1;
function openSwap(i){
  const e=items(day)[i],g=POOL[e.g];if(!g)return;const cur=ST.swap[day+"-"+i]||e.id;swI=i;
  const og=g[1].find(x=>x[1]==e.id);
  const opt=(x,tag,val)=>`<button class="opt${val==cur?" cur":""}" data-v="${val}"><img src="img/${x[1]}-0.jpg" alt="" loading="lazy"><span><b>${esc(x[0])}</b><small>${EQ[x[2]]||""}${x[3]?" · "+x[3]:""}</small>${tag?` <em>${tag}</em>`:""}${val==cur?" <em>· atual</em>":""}</span></button>`;
  $("shp").textContent="Mesmo músculo: "+g[0]+" · "+e.s+" × "+e.r+". A troca fica salva até você voltar ao do plano.";
  $("sht").textContent="Trocar "+eff(day,i).n;
  $("opts").innerHTML=opt([e.n,e.id,og?og[2]:""],"Do plano",e.id)+g[1].filter(x=>x[1]!=e.id).map(x=>opt(x,"",x[1])).join("");
  openSheet("sheet");
}
$("opts").onclick=e=>{const b=e.target.closest(".opt");if(!b)return;const k=day+"-"+swI,v=b.dataset.v;if(v==items(day)[swI].id)delete ST.swap[k];else ST.swap[k]=v;saveState();
  const s=SES[sid(day)];if(s){const en=s.ex.find(x=>x.i==swI);if(en&&!okSets(en).length){s.ex=s.ex.filter(x=>x!==en);saveSes(sid(day))}}
  closeSheets();render()};

/* gerador */
const GORDER=["peito","remada","puxada","press","lateral","rear","biceps","triceps","antebraco","quad","post","adutor","pant","abd"];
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
  const queues={};order.forEach(g=>{const l=POOL[g][1],top=shuffle(l.slice(0,3));queues[g]=top.slice(0,1).concat(shuffle(l.filter(x=>x!=top[0])))});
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
$("gopen").onclick=()=>openSheet("gen");
$("ggo").onclick=generate;
$("gout").onclick=e=>{
  if(e.target.closest("#gagain")){generate();return}
  if(e.target.closest("#gsave")&&draft){const w=$("gwhere").value;ST.custom[w]={name:draft.name,date:new Date().toLocaleDateString("pt-BR"),items:draft.slice()};Object.keys(ST.swap).forEach(k=>{if(k.startsWith(w+"-"))delete ST.swap[k]});saveState();closeSheets();go(w)}};


/* ===== abas ===== */
let lastDay=null;
function syncTabs(){const ev=day=="historico";const d=$("days");if(d)d.hidden=ev;
  document.querySelectorAll("#tabbar [data-tab]").forEach(b=>{const t=b.dataset.tab,on=(t=="evolucao"&&ev)||(t=="treino"&&!ev);b.classList.toggle("on",on);b.setAttribute("aria-current",String(on))})}
$("tabbar").addEventListener("click",e=>{const b=e.target.closest("[data-tab]");if(!b)return;const t=b.dataset.tab;
  if(t=="treino")go(day=="historico"?(lastDay||todayKey):day);
  else if(t=="evolucao"){if(day!="historico")lastDay=day;go("historico")}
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
  $("pinstall").hidden=standalone();$("pinsttxt").hidden=true;
  openSheet("prof")}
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
async function loadUser(u){
  UID=u.uid;const ur=F.doc(F.fs,"users",UID);
  const [us,qs]=await Promise.all([F.getDoc(ur),F.getDocs(F.query(F.collection(F.fs,"users",UID,"sessions"),F.orderBy("date","desc"),F.limit(1000)))]);
  if(us.exists()){const b=us.data()||{};ST={swap:b.swap||{},custom:b.custom||{},start:b.start||WK,load:b.load||{}}}
  else{ST={swap:{},custom:{},start:WK,load:{}};if(!us.metadata.fromCache)F.setDoc(ur,Object.assign(stateBody(),{created:Date.now(),upd:Date.now()})).catch(()=>{})}
  SES={};qs.forEach(d=>{SES[d.id]=d.data()});
}
const show=id=>{["splash","auth","setup","appv"].forEach(x=>{$(x).hidden=x!=id});$("tabbar").hidden=id!="appv"};
if("serviceWorker" in navigator)window.addEventListener("load",()=>navigator.serviceWorker.register("/sw.js").catch(()=>{}));
if(!F.configured)show("setup");
else{
  F.getRedirectResult(F.auth).catch(e=>authErr(e,"aerr"));
  F.onAuthStateChanged(F.auth,async u=>{
    if(!u){UID=null;USER=null;ST={swap:{},custom:{},start:WK,load:{}};SES={};show("auth");welcome();return}
    show("splash");
    try{await loadUser(u)}catch(e){console.warn(e)}
    setUser(u);show("appv");setStatus(navigator.onLine?"ok":"off");render();
    try{document.querySelector(".chip.on").scrollIntoView({inline:"center",block:"nearest"})}catch(e){}
  });
}
