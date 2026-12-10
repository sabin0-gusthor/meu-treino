/* Sola: cadastro inicial (perguntas) que gera o plano de cada conta */
import * as PL from "./plano.js";
import * as R from "./run.js";

const esc=v=>String(v??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));

const OBJ=[["hip","Ganhar massa muscular","Mais músculo, com as cargas subindo aos poucos."],
  ["emag","Perder gordura","Descansos mais curtos; a alimentação faz a maior parte."],
  ["forca","Ficar mais forte","Poucas repetições e cargas altas nos exercícios principais."],
  ["saude","Saúde e disposição","O corpo todo em movimento, sem exagero."],
  ["corrida","Correr melhor","Força nas pernas e no tronco para render e se machucar menos."]];
const LVL=[["ini","Nunca treinei ou parei há mais de 6 meses","Começa com menos séries para aprender os movimentos."],
  ["int","Treino há 6 meses a 2 anos, sem parar",""],
  ["ava","Treino há mais de 2 anos, sem parar",""]];
const LOC=[["full","Academia completa","Máquinas, polias, barras e halteres."],
  ["pequena","Academia pequena ou de condomínio","Halteres, banco e algumas máquinas."],
  ["casa","Em casa, com halteres","Halteres e um banco ou cadeira firme."],
  ["corpo","Em casa, sem equipamento","Só o peso do corpo."]];
const CORRE=[["nao","Não quero correr agora",""],
  ["ini","Quero começar do zero","Começa alternando corrida e caminhada."],
  ["5","Já corro até 5 km",""],
  ["10","Corro de 5 a 10 km",""],
  ["10+","Corro mais de 10 km",""]];
const MIN=[[30,"30 min"],[45,"45 min"],[60,"1 h"],[75,"1h15"],[90,"1h30+"]];
/* PAR-Q: questionário de prontidão para atividade física */
const PARQ=["Algum médico já disse que você tem um problema no coração e só deve fazer atividade física com orientação médica?",
  "Você sente dor no peito quando faz atividade física?",
  "No último mês, você sentiu dor no peito sem estar fazendo atividade física?",
  "Você perde o equilíbrio por tontura ou já desmaiou?",
  "Você tem algum problema nos ossos ou nas articulações que pode piorar com atividade física?",
  "Você toma remédio para pressão alta ou para o coração?",
  "Você sabe de algum outro motivo para não fazer atividade física?"];

const chk='<svg class="ob-ck" viewBox="0 0 20 20" aria-hidden="true"><path d="M4 10.5l4 4 8-9" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/></svg>';
const opt=(k,v,sel,t,d,run)=>`<button type="button" class="obo${run?" blu":""}" data-pick="${k}" data-v="${esc(v)}" aria-pressed="${sel}"><span><b>${esc(t)}</b>${d?`<small>${esc(d)}</small>`:""}</span>${chk}</button>`;
const pill=(k,v,on,t)=>`<button type="button" class="obp" data-tog="${k}" data-v="${esc(v)}" aria-pressed="${on}">${esc(t)}</button>`;

export function startCadastro(o){
  const root=o.root,body=root.querySelector("#obbody"),foot=root.querySelector("#obfoot"),prog=root.querySelector("#obprog"),back=root.querySelector("#obback");
  const A=Object.assign({obj:"",lvl:"",dias:["seg","qua","sex"],min:60,local:"",corre:"",rdias:3,k5:null,prio:[],nao:[],dor:null,parq:null,idade:null},o.ans?JSON.parse(JSON.stringify(o.ans)):{});
  if(!A.k5&&o.k5)A.k5=o.k5;
  let i=0,plan=null,k5raw=A.k5?R.clock(A.k5):"",ageRaw=A.idade?String(A.idade):"";

  const S=[
    {id:"intro",h:()=>o.offline?`<h2 tabindex="-1">Sem conexão</h2><p class="ob-lead">Para criar o seu plano, o Sola precisa de internet na primeira vez.</p>`
      :`<p class="ob-k">${o.redo?"Refazer avaliação":"Bem-vindo ao Sola"+(o.name?", "+esc(o.name):"")}</p><h2 tabindex="-1">Vamos montar o seu plano.</h2><p class="ob-lead">São 10 perguntas rápidas sobre objetivo, rotina e saúde. A musculação e a corrida da semana saem das suas respostas.</p>${o.redo?`<p class="ob-note">O plano novo substitui o atual. Seu histórico de treinos e cargas continua salvo, e dá para voltar ao plano anterior pelo Perfil.</p>`:""}<p class="ob-fine">O Sola sugere treinos e não substitui um profissional de educação física nem uma avaliação médica.</p>`,
      next:()=>o.offline?"Tentar de novo":"Começar"},
    {id:"obj",q:1,auto:1,h:()=>`<h2 tabindex="-1">Qual é o seu objetivo principal?</h2><div class="obl">${OBJ.map(x=>opt("obj",x[0],A.obj==x[0],x[1],x[2])).join("")}</div>`,ok:()=>A.obj?"":"Escolha um objetivo."},
    {id:"lvl",q:2,auto:1,h:()=>`<h2 tabindex="-1">Há quanto tempo você treina musculação?</h2><div class="obl">${LVL.map(x=>opt("lvl",x[0],A.lvl==x[0],x[1],x[2])).join("")}</div>`,ok:()=>A.lvl?"":"Escolha uma opção."},
    {id:"local",q:3,auto:1,h:()=>`<h2 tabindex="-1">Onde você vai treinar?</h2><div class="obl">${LOC.map(x=>opt("local",x[0],A.local==x[0],x[1],x[2])).join("")}</div>`,ok:()=>A.local?"":"Escolha onde vai treinar."},
    {id:"semana",q:4,h:()=>`<h2 tabindex="-1">Em quais dias dá para treinar musculação?</h2><p class="ob-lead">De 2 a 6 dias. Deixe pelo menos um dia de folga na semana.</p><div class="obdays" role="group" aria-label="Dias de musculação">${PL.KEYS7.map(k=>pill("dias",k,A.dias.includes(k),PL.SHORT[k])).join("")}</div><p class="ob-cnt" id="obcnt">${cnt()}</p><h3 class="ob-h3">Quanto tempo por treino?</h3><div class="obseg five" role="group" aria-label="Tempo por treino">${MIN.map(m=>`<button type="button" data-pick="min" data-v="${m[0]}" aria-pressed="${A.min==m[0]}">${m[1]}</button>`).join("")}</div>`,
      ok:()=>A.dias.length<2?"Escolha pelo menos 2 dias.":A.dias.length>6?"No máximo 6 dias: o corpo precisa de um dia de folga.":""},
    {id:"corre",q:5,h:()=>{const on=A.corre&&A.corre!="nao",P=R.paces(A.k5);
      return `<h2 tabindex="-1">E a corrida?</h2><div class="obl">${CORRE.map(x=>opt("corre",x[0],A.corre==x[0],x[1],x[2],x[0]!="nao")).join("")}</div>${on?`<h3 class="ob-h3">Quantos dias por semana?</h3><div class="obseg blu" role="group" aria-label="Dias de corrida">${[1,2,3].map(n=>`<button type="button" data-pick="rdias" data-v="${n}" aria-pressed="${A.rdias==n}">${n} ${n==1?"dia":"dias"}</button>`).join("")}</div>${A.corre!="ini"?`<label class="ob-h3" for="obk5">Seu tempo nos 5 km <small>opcional</small></label><input class="in" id="obk5" inputmode="decimal" autocomplete="off" placeholder="Ex.: 28:00" value="${esc(k5raw)}"><p class="ob-cnt" id="obk5t">${P?`Ritmo leve ${R.easyTxt(P)}. Tiros ${R.paceTxt(P.I)}.`:"Com ele, o Sola calcula o ritmo de cada corrida."}</p>`:""}`:""}`},
      ok:()=>!A.corre?"Escolha uma opção.":(A.corre!="nao"&&k5raw&&!R.paces(R.parseClock(k5raw)))?"Esse tempo de 5 km não parece certo. Use minutos e segundos, por exemplo 28:00.":""},
    {id:"prio",q:6,h:()=>`<h2 tabindex="-1">Quer dar prioridade a algum músculo?</h2><p class="ob-lead">Até 2. Ele ganha mais exercícios na semana. Se não quiser, é só continuar.</p><div class="obpills">${Object.keys(PL.PRIO).map(k=>pill("prio",k,A.prio.includes(k),PL.PRIO[k][0])).join("")}</div>`},
    {id:"nao",q:7,h:()=>`<h2 tabindex="-1">Algum exercício que você não curte?</h2><p class="ob-lead">O plano evita esses. Depois dá para trocar qualquer exercício por outro do mesmo músculo.</p><div class="obpills">${Object.keys(PL.DISLIKE).map(k=>pill("nao",k,A.nao.includes(k),PL.DISLIKE[k][0])).join("")}</div>`},
    {id:"dor",q:8,h:()=>`<h2 tabindex="-1">Sente dor ou tem lesão em alguma destas regiões?</h2><p class="ob-lead">O plano tira os exercícios que mais forçam a região.</p><div class="obpills">${Object.keys(PL.PAIN).map(k=>pill("dor",k,(A.dor||[]).includes(k),PL.PAIN[k][0])).join("")}${pill("dor","nenhuma",Array.isArray(A.dor)&&!A.dor.length,"Nenhuma")}</div>${(A.dor||[]).length?`<p class="ob-note">Se a dor for forte ou recente, passe por um médico ou fisioterapeuta antes de começar.</p>`:""}`,
      ok:()=>A.dor?"":"Marque as regiões ou toque em Nenhuma."},
    {id:"saude",q:9,h:()=>`<h2 tabindex="-1">Antes de começar</h2><p class="ob-lead">Marque o que vale para você. São as perguntas do PAR-Q, usadas antes de começar qualquer atividade física.</p><div class="obq">${PARQ.map((t,k)=>`<button type="button" class="obc" data-tog="parq" data-v="${k}" aria-pressed="${(A.parq||[]).includes(k)}"><i aria-hidden="true">${chk}</i><span>${esc(t)}</span></button>`).join("")}<button type="button" class="obc none" data-tog="parq" data-v="nenhuma" aria-pressed="${Array.isArray(A.parq)&&!A.parq.length}"><i aria-hidden="true">${chk}</i><span>Nenhuma vale para mim</span></button></div>${(A.parq||[]).length?`<p class="ob-warn">Converse com um médico antes de começar. O plano vem mais leve, e vale mostrar a ele.</p>`:""}`,
      ok:()=>A.parq?"":"Marque o que vale para você ou toque em “Nenhuma vale para mim”."},
    {id:"voce",q:10,h:()=>{const n=+ageRaw;return `<h2 tabindex="-1">Quantos anos você tem?</h2><p class="ob-lead">A partir dos 60, o plano usa menos volume e evita os exercícios mais técnicos.</p><input class="in ob-age" id="obage" inputmode="numeric" autocomplete="off" maxlength="2" placeholder="Idade" value="${esc(ageRaw)}" aria-label="Idade em anos"><p class="ob-cnt" id="obaget">${n>=14&&n<18?"Menores de 18 anos: treine com acompanhamento de um profissional.":""}</p>`},
      ok:()=>{const n=+ageRaw;return !ageRaw?"Digite a sua idade.":!(n>=14&&n<=99)?"O Sola é para quem tem 14 anos ou mais.":""}},
    {id:"pronto",h:()=>poster(),next:()=>"Começar a treinar"}
  ];
  const NQ=S.filter(s=>s.q).length;
  function cnt(){const n=A.dias.length;return n?`${n} ${n==1?"dia":"dias"} por semana`:"Nenhum dia escolhido"}

  function poster(){
    plan=PL.makePlan(A,o.today);const sm=PL.summary(plan),run=plan.run?PL.runTables(plan.run.lv,0):null;
    const rows=sm.days.map(d=>{const rn=d.r>=0&&run?run.t[d.r][0]:"";
      return `<li class="${d.n?"g":""}${rn?" r":""}"><b>${d.short}</b><span><em>${esc(d.n?d.t:rn||"Descanso")}</em>${d.n?`<small>${d.n} exercícios, ${d.sets} séries, cerca de ${Math.round(d.min/5)*5} min</small>`:""}${d.n&&rn?`<small class="rr">+ ${esc(rn)}</small>`:""}</span></li>`}).join("");
    const notes=[];
    if(plan.alert)notes.push(`<p class="ob-warn">Você marcou um item do PAR-Q: converse com um médico antes de começar. O plano veio mais leve.</p>`);
    if((A.dor||[]).length)notes.push(`<p class="ob-note">Sem os exercícios que mais forçam ${(A.dor||[]).map(k=>PL.PAIN[k][0].toLowerCase()).join(" e ")}. Se algum doer, troque por outro no botão Trocar.</p>`);
    if(A.lvl=="ini")notes.push(`<p class="ob-note">Nas duas primeiras semanas, escolha cargas que deixem umas 3 repetições sobrando. O app sugere quando subir.</p>`);
    if(plan.run&&plan.run.lv=="ini")notes.push(`<p class="ob-note">A corrida começa alternando corrida e caminhada e chega a 30 minutos sem parar em 8 semanas.</p>`);
    return `<div class="ob-wall"><article class="obposter"><i class="tape" aria-hidden="true"></i><h2 tabindex="-1">SEU PLANO</h2><ul class="obweek">${rows}</ul><p class="obtot">${sm.sets} séries de musculação${sm.runN?` e ${sm.runN} ${sm.runN==1?"corrida":"corridas"}`:""} por semana</p></article>${notes.join("")}<button type="button" class="ghost wide" id="obadj">Voltar e ajustar</button></div>`;
  }

  function paint(focus){
    const s=S[i];root.classList.toggle("wall",s.id=="pronto");
    body.innerHTML=s.h()+`<p class="ob-err" id="oberr" role="alert"></p>`;
    const q=s.q||0;
    prog.innerHTML=q?Array.from({length:NQ},(_,k)=>`<i class="${k<q-1?"ok":k==q-1?"cur":""}"></i>`).join("")+`<span>${q} de ${NQ}</span>`:"";
    prog.hidden=!q;back.hidden=i==0||(o.offline&&i==0);
    root.querySelector("#obcancel").hidden=!(o.redo&&i==0);
    foot.querySelector("#obnext").textContent=s.next?s.next():"Continuar";
    if(focus!==false){const h=body.querySelector("h2");try{h&&h.focus({preventScroll:true})}catch(e){}try{window.scrollTo(0,0)}catch(e){}}
  }
  const err=t=>{const e=root.querySelector("#oberr");if(e)e.textContent=t||""};
  function go(d){
    if(d>0){if(i==0&&o.offline){o.onRetry&&o.onRetry();return}
      const m=S[i].ok?S[i].ok():"";if(m){err(m);return}
      if(S[i].id=="corre"){A.k5=A.corre!="nao"&&k5raw?R.parseClock(k5raw):A.k5&&A.corre!="nao"?A.k5:null;if(A.corre=="nao")A.rdias=0;else if(!A.rdias)A.rdias=2}
      if(S[i].id=="voce")A.idade=+ageRaw;
      if(S[i].id=="pronto"){o.onDone(plan,JSON.parse(JSON.stringify(A)));return}
    }
    i=Math.max(0,Math.min(S.length-1,i+d));paint();
  }
  let autoT=null;
  root.onclick=e=>{
    const b=e.target.closest("button");if(!b||!root.contains(b))return;
    if(b.id=="obnext"){go(1);return}
    if(b.id=="obback"||b.id=="obadj"){go(-1);return}
    if(b.id=="obcancel"){o.onCancel&&o.onCancel();return}
    if(b.dataset.pick){const k=b.dataset.pick,v=b.dataset.v;
      A[k]=k=="min"||k=="rdias"?+v:v;
      if(k=="corre"&&v!="nao"&&!A.rdias)A.rdias=v=="ini"?2:3;
      err("");
      if(S[i].auto){b.parentNode.querySelectorAll("[data-pick]").forEach(x=>x.setAttribute("aria-pressed",x==b));clearTimeout(autoT);autoT=setTimeout(()=>go(1),240);return}
      paint(false);return}
    if(b.dataset.tog){const k=b.dataset.tog,v=b.dataset.v;err("");
      if(k=="dias"){A.dias=A.dias.includes(v)?A.dias.filter(x=>x!=v):A.dias.concat(v);b.setAttribute("aria-pressed",A.dias.includes(v));root.querySelector("#obcnt").textContent=cnt();return}
      if(k=="prio"){if(A.prio.includes(v))A.prio=A.prio.filter(x=>x!=v);else{if(A.prio.length>=2){err("Escolha no máximo 2. Desmarque um para trocar.");return}A.prio=A.prio.concat(v)}b.setAttribute("aria-pressed",A.prio.includes(v));return}
      if(k=="nao"){A.nao=A.nao.includes(v)?A.nao.filter(x=>x!=v):A.nao.concat(v);b.setAttribute("aria-pressed",A.nao.includes(v));return}
      if(k=="dor"){A.dor=v=="nenhuma"?[]:((A.dor||[]).includes(v)?A.dor.filter(x=>x!=v):(A.dor||[]).concat(v));paint(false);return}
      if(k=="parq"){const n=+v;A.parq=v=="nenhuma"?[]:((A.parq||[]).includes(n)?A.parq.filter(x=>x!=n):(A.parq||[]).concat(n));paint(false);return}
    }
  };
  root.oninput=e=>{const t=e.target;
    if(t.id=="obk5"){k5raw=t.value.trim();const P=R.paces(R.parseClock(k5raw));root.querySelector("#obk5t").textContent=P?`Ritmo leve ${R.easyTxt(P)}. Tiros ${R.paceTxt(P.I)}.`:"Com ele, o Sola calcula o ritmo de cada corrida.";err("")}
    if(t.id=="obage"){t.value=t.value.replace(/\D/g,"").slice(0,2);ageRaw=t.value;const n=+ageRaw;root.querySelector("#obaget").textContent=n>=14&&n<18?"Menores de 18 anos: treine com acompanhamento de um profissional.":"";err("")}};
  root.onkeydown=e=>{if(e.key=="Enter"&&e.target.matches&&e.target.matches("input")){e.preventDefault();go(1)}};
  paint();
}
