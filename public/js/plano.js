/* Sola: monta o plano de cada conta a partir das respostas do cadastro */
import {POOL,RUN,RUNT} from "./data.js";

export const KEYS7=["seg","ter","qua","qui","sex","sab","dom"];
export const SHORT={seg:"Seg",ter:"Ter",qua:"Qua",qui:"Qui",sex:"Sex",sab:"Sáb",dom:"Dom"};

/* equipamento por local de treino (códigos de data.js: b barra, h halteres, p polia, m máquina, c peso do corpo, o bola) */
export const EQS={full:"bhpmco",pequena:"hcm",casa:"hc",corpo:"c"};

/* restrições por exercício: K joelho, L lombar, S ombro, W punho ou cotovelo, A pede experiência,
   X precisa de barra fixa ou paralelas, N precisa de banco, I exercício isolado */
const FL={};
const flag=(f,ids)=>ids.split(" ").forEach(id=>{FL[id]=(FL[id]||"")+f});
flag("K","Barbell_Full_Squat Hack_Squat Smith_Machine_Squat Goblet_Squat Dumbbell_Squat Bodyweight_Squat Dumbbell_Lunges Split_Squat_with_Dumbbells Dumbbell_Step_Ups Bodyweight_Walking_Lunge Natural_Glute_Ham_Raise Single-Leg_Leg_Extension");
flag("L","Bent_Over_Barbell_Row T-Bar_Row_with_Handle Bent_Over_Two-Dumbbell_Row Barbell_Deadlift Romanian_Deadlift Stiff-Legged_Barbell_Deadlift Stiff-Legged_Dumbbell_Deadlift Smith_Machine_Stiff-Legged_Deadlift Barbell_Full_Squat Standing_Military_Press Ab_Roller Russian_Twist Hanging_Leg_Raise");
flag("S","Standing_Military_Press Seated_Barbell_Military_Press Upright_Barbell_Row Dips_-_Chest_Version Dips_-_Triceps_Version Bench_Dips Arnold_Dumbbell_Press Decline_Push-Up");
flag("W","Barbell_Curl Preacher_Curl EZ-Bar_Skullcrusher Palms-Up_Barbell_Wrist_Curl_Over_A_Bench Palms-Up_Dumbbell_Wrist_Curl_Over_A_Bench Reverse_Barbell_Curl Cable_Wrist_Curl Push-Ups_-_Close_Triceps_Position Dips_-_Chest_Version Dips_-_Triceps_Version Bench_Dips");
flag("A","Barbell_Deadlift Natural_Glute_Ham_Raise Pullups Chin-Up Dips_-_Chest_Version Dips_-_Triceps_Version Hanging_Leg_Raise Ab_Roller");
flag("X","Pullups Chin-Up Band_Assisted_Pull-Up Dips_-_Chest_Version Dips_-_Triceps_Version Knee_Hip_Raise_On_Parallel_Bars Hanging_Leg_Raise");
flag("N","Dumbbell_Bench_Press Incline_Dumbbell_Press Incline_Dumbbell_Flyes Bent_Over_Dumbbell_Rear_Delt_Raise_With_Head_On_Bench Palms-Up_Dumbbell_Wrist_Curl_Over_A_Bench Flat_Bench_Lying_Leg_Raise Decline_Crunch");
flag("I","Butterfly Cable_Crossover Dumbbell_Flyes Incline_Dumbbell_Flyes Straight-Arm_Pulldown Leg_Extensions Single-Leg_Leg_Extension Lying_Leg_Curls Seated_Leg_Curl Standing_Leg_Curl Ball_Leg_Curl Thigh_Abductor Glute_Kickback One-Legged_Cable_Kickback");

/* o que a pessoa pode marcar como "não gosto" */
export const DISLIKE={
  agach:["Agachamento","Barbell_Full_Squat Hack_Squat Smith_Machine_Squat Goblet_Squat Dumbbell_Squat Bodyweight_Squat Split_Squat_with_Dumbbells"],
  afundo:["Afundo e passada","Dumbbell_Lunges Split_Squat_with_Dumbbells Dumbbell_Step_Ups Bodyweight_Walking_Lunge"],
  gluteo:["Exercícios de glúteo","@gluteo"],
  terra:["Terra e stiff","Barbell_Deadlift Romanian_Deadlift Stiff-Legged_Barbell_Deadlift Stiff-Legged_Dumbbell_Deadlift Smith_Machine_Stiff-Legged_Deadlift"],
  barra:["Barra fixa","Pullups Chin-Up Band_Assisted_Pull-Up"],
  flexao:["Flexão e mergulho","Pushups Incline_Push-Up Decline_Push-Up Push-Ups_-_Close_Triceps_Position Dips_-_Chest_Version Dips_-_Triceps_Version Bench_Dips"]
};
export const PAIN={joelho:["Joelho","K"],lombar:["Lombar","L"],ombro:["Ombro","S"],punho:["Punho ou cotovelo","W"]};
export const PRIO={abd:["Abdômen",["abd"]],peito:["Peito",["peito"]],costas:["Costas",["puxada","remada"]],ombros:["Ombros",["lateral","press"]],bracos:["Braços",["biceps","triceps"]],pernas:["Pernas",["quad","post"]],gluteo:["Glúteo",["gluteo"]]};

/* ordem de preferência por grupo e papel no treino: P principal, S secundário, I isolado */
const P=s=>s.split(" ");
const PREF={
  peito:{P:P("Barbell_Bench_Press_-_Medium_Grip Dumbbell_Bench_Press Machine_Bench_Press Dumbbell_Floor_Press Pushups Incline_Push-Up"),
         S:P("Incline_Dumbbell_Press Barbell_Incline_Bench_Press_-_Medium_Grip Machine_Bench_Press Dumbbell_Bench_Press Dips_-_Chest_Version Dumbbell_Floor_Press Pushups Incline_Push-Up"),
         I:P("Butterfly Cable_Crossover Dumbbell_Flyes Incline_Dumbbell_Flyes Incline_Push-Up Pushups")},
  remada:{P:P("Bent_Over_Barbell_Row Seated_Cable_Rows T-Bar_Row_with_Handle One-Arm_Dumbbell_Row Bent_Over_Two-Dumbbell_Row Leverage_High_Row Inverted_Row"),
          S:P("Seated_Cable_Rows One-Arm_Dumbbell_Row Leverage_High_Row Seated_One-arm_Cable_Pulley_Rows T-Bar_Row_with_Handle Bent_Over_Two-Dumbbell_Row Inverted_Row")},
  puxada:{P:P("Wide-Grip_Lat_Pulldown Pullups Chin-Up Close-Grip_Front_Lat_Pulldown Band_Assisted_Pull-Up"),
          S:P("Close-Grip_Front_Lat_Pulldown Wide-Grip_Lat_Pulldown Chin-Up Pullups Band_Assisted_Pull-Up"),
          I:P("Straight-Arm_Pulldown Close-Grip_Front_Lat_Pulldown")},
  press:{P:P("Seated_Dumbbell_Press Machine_Shoulder_Military_Press Standing_Military_Press Seated_Barbell_Military_Press Standing_Dumbbell_Press Decline_Push-Up"),
         S:P("Machine_Shoulder_Military_Press Seated_Dumbbell_Press Arnold_Dumbbell_Press Standing_Dumbbell_Press Decline_Push-Up")},
  lateral:{I:P("Side_Lateral_Raise Cable_Seated_Lateral_Raise Seated_Side_Lateral_Raise One-Arm_Side_Laterals Upright_Barbell_Row")},
  rear:{I:P("Reverse_Machine_Flyes Face_Pull Reverse_Flyes Bent_Over_Dumbbell_Rear_Delt_Raise_With_Head_On_Bench")},
  biceps:{I:P("Barbell_Curl Dumbbell_Alternate_Bicep_Curl Hammer_Curls Dumbbell_Bicep_Curl Standing_Biceps_Cable_Curl Preacher_Curl Concentration_Curls Cable_Hammer_Curls_-_Rope_Attachment")},
  triceps:{I:P("Triceps_Pushdown_-_Rope_Attachment EZ-Bar_Skullcrusher Cable_Rope_Overhead_Triceps_Extension Seated_Triceps_Press Triceps_Pushdown_-_V-Bar_Attachment Triceps_Pushdown Tricep_Dumbbell_Kickback Bench_Dips Push-Ups_-_Close_Triceps_Position Dips_-_Triceps_Version")},
  antebraco:{I:P("Palms-Up_Barbell_Wrist_Curl_Over_A_Bench Palms-Up_Dumbbell_Wrist_Curl_Over_A_Bench Reverse_Barbell_Curl Cable_Wrist_Curl")},
  quad:{P:P("Leg_Press Barbell_Full_Squat Hack_Squat Smith_Machine_Squat Goblet_Squat Dumbbell_Squat Split_Squat_with_Dumbbells Bodyweight_Squat"),
        S:P("Hack_Squat Leg_Press Goblet_Squat Smith_Machine_Squat Split_Squat_with_Dumbbells Dumbbell_Lunges Dumbbell_Step_Ups Narrow_Stance_Leg_Press Bodyweight_Walking_Lunge Bodyweight_Squat"),
        I:P("Leg_Extensions Single-Leg_Leg_Extension Dumbbell_Lunges Bodyweight_Walking_Lunge Dumbbell_Step_Ups")},
  post:{P:P("Romanian_Deadlift Stiff-Legged_Barbell_Deadlift Stiff-Legged_Dumbbell_Deadlift Lying_Leg_Curls Seated_Leg_Curl Smith_Machine_Stiff-Legged_Deadlift Natural_Glute_Ham_Raise Ball_Leg_Curl"),
        S:P("Lying_Leg_Curls Seated_Leg_Curl Stiff-Legged_Dumbbell_Deadlift Romanian_Deadlift Smith_Machine_Stiff-Legged_Deadlift Ball_Leg_Curl Natural_Glute_Ham_Raise"),
        I:P("Seated_Leg_Curl Lying_Leg_Curls Standing_Leg_Curl Ball_Leg_Curl Stiff-Legged_Dumbbell_Deadlift")},
  gluteo:{S:P("Barbell_Hip_Thrust Barbell_Glute_Bridge Single_Leg_Glute_Bridge Butt_Lift_Bridge"),
          I:P("Thigh_Abductor One-Legged_Cable_Kickback Glute_Kickback Single_Leg_Glute_Bridge Butt_Lift_Bridge")},
  adutor:{I:P("Thigh_Adductor Cable_Hip_Adduction")},
  pant:{I:P("Standing_Calf_Raises Seated_Calf_Raise Calf_Press_On_The_Leg_Press_Machine Smith_Machine_Calf_Raise Standing_Dumbbell_Calf_Raise Calf_Raise_On_A_Dumbbell Barbell_Seated_Calf_Raise")},
  abd:{I:P("Cable_Crunch Plank Knee_Hip_Raise_On_Parallel_Bars Ab_Roller Pallof_Press Side_Bridge Hanging_Leg_Raise Ab_Crunch_Machine Crunches Reverse_Crunch Dead_Bug Flat_Bench_Lying_Leg_Raise Decline_Crunch Cable_Reverse_Crunch Russian_Twist Mountain_Climbers")}
};
/* sem opção no grupo (equipamento, dor, gosto): tenta um grupo parecido */
const FALL={post:"gluteo",press:"peito",puxada:"remada",remada:"puxada",quad:"gluteo"};

/* modelos de treino. Cada vaga é "grupo:papel" */
const T={
  FA:["Corpo todo A","Pernas, peito e costas","quad:P peito:P remada:S post:S press:S biceps:I abd:I"],
  FB:["Corpo todo B","Posterior, costas e ombros","post:P puxada:P peito:S quad:S lateral:I triceps:I abd:I"],
  FC:["Corpo todo C","Pernas, ombros e costas","quad:P press:P remada:P gluteo:S peito:I rear:I pant:I abd:I"],
  UA:["Superiores A","Peito, costas, ombro e braços","peito:P remada:P press:S puxada:S biceps:I triceps:I abd:I"],
  LA:["Inferiores A","Foco em quadríceps","quad:P post:S quad:I gluteo:S pant:I abd:I"],
  UB:["Superiores B","Costas, peito e ombros","puxada:P peito:P remada:S lateral:I rear:I triceps:I biceps:I"],
  LB:["Inferiores B","Foco em posterior de coxa","post:P quad:S gluteo:S post:I adutor:I pant:I abd:I"],
  PU:["Push","Peito, ombro e tríceps","peito:P press:S peito:S lateral:I triceps:I triceps:I abd:I"],
  PL:["Pull","Costas, bíceps e antebraço","puxada:P remada:S remada:S rear:I lateral:I biceps:I biceps:I antebraco:I"],
  PU1:["Push A","Peito, ombro e tríceps","peito:P press:P peito:S lateral:I triceps:I triceps:I"],
  PL1:["Pull A","Costas e bíceps","puxada:P remada:P remada:S rear:I biceps:I biceps:I"],
  LG1:["Pernas A","Quadríceps, posterior e glúteo","quad:P post:S quad:I gluteo:S pant:I abd:I"],
  PU2:["Push B","Ombro, peito e tríceps","press:P peito:P peito:I lateral:I triceps:I abd:I"],
  PL2:["Pull B","Costas, ombro posterior e bíceps","remada:P puxada:S puxada:I rear:I biceps:I antebraco:I"],
  LG2:["Pernas B","Posterior, glúteo e quadríceps","post:P quad:S gluteo:S post:I adutor:I pant:I abd:I"]
};
const SPLIT={2:["FA","FB"],3:["FA","FB","FC"],4:["UA","LA","UB","LB"],5:["UA","LA","PU","PL","LB"],6:["PU1","PL1","LG1","PU2","PL2","LG2"]};
const LEGS={FA:1,FB:1,FC:1,LA:2,LB:2,LG1:2,LG2:2};

/* séries por papel e nível; repetições e descanso por objetivo */
const SETS={ini:{P:3,S:3,I:2},int:{P:4,S:3,I:3},ava:{P:4,S:4,I:3}};
const RX={
  hip:{P:["6–10","2–3 min",150],S:["8–12","2 min",120],I:["10–15","60–90 s",75]},
  forca:{P:["4–6","3 min",180],S:["6–8","2–3 min",150],I:["8–12","90 s",90]},
  emag:{P:["8–12","90 s",90],S:["10–12","75 s",75],I:["12–15","60 s",60]},
  saude:{P:["8–12","90 s",90],S:["10–15","75 s",75],I:["12–15","60 s",60]},
  corrida:{P:["6–10","2 min",120],S:["8–12","90 s",90],I:["12–15","60 s",60]}
};
const RX_INI={P:["8–12","2 min",120],S:["10–12","90 s",90],I:["12–15","60 s",60]};
const RX_INI_F={P:["6–8","2–3 min",150],S:["8–10","2 min",120],I:["10–12","90 s",90]};
const ABS_TIME={Plank:"30–60 s",Side_Bridge:"30–45 s cada lado",Mountain_Climbers:"30–45 s"};
const ABS_REPS={Pallof_Press:"12 cada lado",Dead_Bug:"10 cada lado",Russian_Twist:"20 no total"};
const UNI="Split_Squat_with_Dumbbells Dumbbell_Lunges Dumbbell_Step_Ups Bodyweight_Walking_Lunge Single_Leg_Glute_Bridge One-Legged_Cable_Kickback Glute_Kickback Calf_Raise_On_A_Dumbbell".split(" ");
const TIPS={Side_Lateral_Raise:"Sem balançar o tronco",Leg_Extensions:"Segure 1 s no alto",Standing_Calf_Raises:"Pausa de 1 s embaixo",Seated_Calf_Raise:"Pausa de 1 s embaixo",Reverse_Machine_Flyes:"Ombro posterior",Pallof_Press:"Antirrotação"};

const byId={};for(const g in POOL)POOL[g][1].forEach(x=>{byId[x[1]]={x,g}});
const has=(id,f)=>(FL[id]||"").includes(f);

/* nível que manda no volume: PAR-Q com algum "sim" ou 60+ anos deixam o plano mais leve */
export function volLevel(a){
  if((a.parq||[]).length)return "ini";
  if(a.idade>=60&&a.lvl=="ava")return "int";
  return a.lvl||"ini";
}

function ctxOf(a){
  const eq=EQS[a.local]||EQS.full,home=a.local=="casa"||a.local=="corpo";
  const ban=new Set(),groupBan=new Set(),painF=(a.dor||[]).map(k=>PAIN[k]&&PAIN[k][1]).filter(Boolean);
  (a.nao||[]).forEach(k=>{const d=DISLIKE[k];if(!d)return;d[1].split(" ").forEach(v=>v[0]=="@"?groupBan.add(v.slice(1)):ban.add(v))});
  const lv=volLevel(a),noAdv=lv=="ini"||a.idade>=60;
  if(!(a.obj=="forca"&&lv!="ini"))ban.add("Barbell_Deadlift");
  return {a,eq,home,ban,groupBan,painF,lv,noAdv,used:{}};
}
function okFor(id,c){
  const it=byId[id];if(!it)return false;
  if(!c.eq.includes(it.x[2])||c.ban.has(id))return false;
  if(c.painF.some(f=>has(id,f)))return false;
  if(c.home&&has(id,"X"))return false;
  return true;
}
function pickIn(g,role,c,dayIds){
  if(c.groupBan.has(g)||!POOL[g])return null;
  const pr=PREF[g]||{},list=(pr[role]||pr.S||pr.I||[]).concat(pr.P||[],pr.S||[],pr.I||[],POOL[g][1].map(x=>x[1]));
  const seen=new Set(),cand=[];
  list.forEach((id,k)=>{if(seen.has(id))return;seen.add(id);if(!okFor(id,c)||dayIds.has(id))return;if(c.noAdv&&has(id,"A"))return;cand.push({id,k})});
  if(!cand.length)return null;
  const score=o=>{let s=o.k;
    if(c.home&&has(o.id,"N"))s+=60;
    if(role!="I"&&has(o.id,"I"))s+=40;
    if(role=="I"&&!has(o.id,"I")&&["quad","post","gluteo","peito","puxada"].includes(g))s+=8;
    s+=(c.used[o.id]||0)*(role=="P"?6:12);
    return s};
  cand.sort((p,q)=>score(p)-score(q));
  return cand[0].id;
}
function rxOf(id,g,role,c){
  const a=c.a,base=c.lv=="ini"?(a.obj=="forca"?RX_INI_F:RX_INI):(RX[a.obj]||RX.hip);
  let [r,d,ds]=base[role];
  if(g=="abd"){r=ABS_TIME[id]||ABS_REPS[id]||(c.lv=="ini"?"10–15":"12–15");d="45 s";ds=45;if(c.lv=="ini"&&id=="Plank")r="20–40 s"}
  else if(g=="pant"){r="10–15";d="60 s";ds=60}
  else if(byId[id].x[2]=="c"&&["quad","post","gluteo"].includes(g)&&id!="Natural_Glute_Ham_Raise")r="12–20";
  if(UNI.includes(id))r+=" cada perna";
  return [r,d,ds];
}
function tipOf(id,g,c,role){
  const x=byId[id].x,t=[];if(x[3])t.push(x[3]);if(TIPS[id])t.push(TIPS[id]);
  const d=role=="I"?[]:c.a.dor||[];
  if(d.includes("joelho")&&["quad","post","gluteo","adutor"].includes(g))t.push("Amplitude que não doa no joelho");
  if(d.includes("ombro")&&["press","lateral","peito","triceps"].includes(g))t.push("Pare antes de doer o ombro");
  if(d.includes("lombar")&&["remada","post","quad","gluteo"].includes(g))t.push("Coluna neutra; sem dor na lombar");
  if(d.includes("punho")&&["biceps","triceps","antebraco","peito"].includes(g))t.push("Punho reto; pare se doer");
  return t.slice(0,2).join(" · ");
}
const est=list=>300+list.reduce((s,x)=>s+x.s*(x.ds+40),0);
export const estMin=list=>Math.round(est(list)/60);

const slotsOf=tk=>T[tk][2].split(" ").map(s=>{const [g,r]=s.split(":");return {g,r}});
function buildDay(tk,c,prioG,extra){
  const tpl=T[tk];let slots=slotsOf(tk).concat(extra||[]);
  /* abdômen sempre no fim */
  slots.sort((p,q)=>(p.g=="abd")-(q.g=="abd"));
  const flatPrio=prioG.flat(),dayIds=new Set(),out=[];
  slots.forEach(sl=>{
    let g=sl.g,id=pickIn(g,sl.r,c,dayIds);
    if(!id&&FALL[g]&&!slots.some(s=>s.g==FALL[g]&&s!==sl&&s.r==sl.r)){g=FALL[g];id=pickIn(g,sl.r,c,dayIds)}
    if(!id)return;
    dayIds.add(id);c.used[id]=(c.used[id]||0)+1;
    const S=SETS[c.lv],isP=flatPrio.includes(g);
    let s=S[sl.r];if(isP&&sl.r!="I")s=Math.min(5,s+1);
    const [r,d,ds]=rxOf(id,g,sl.r,c),x=byId[id].x;
    out.push({n:x[0],id,s,r,d,ds,c:"",t:tipOf(id,g,c,sl.r),ab:g=="abd",g,_r:sl.r,_p:isP?1:0});
  });
  /* cabe no tempo disponível? Tira primeiro os isolados que não são prioridade */
  const budget=(c.a.min>=90?105:c.a.min||60)*60*1.05;
  let guard=0;
  while(est(out)>budget&&guard++<40){
    const rm=out.map((x,i)=>({x,i})).filter(o=>o.x._r!="P").sort((p,q)=>(p.x._p-q.x._p)||((p.x._r=="I"?0:1)-(q.x._r=="I"?0:1))||(q.i-p.i));
    if(rm.length&&out.length>4){out.splice(rm[0].i,1);continue}
    const big=out.filter(x=>x.s>2).sort((p,q)=>((p._r=="P")-(q._r=="P"))||(q.s-p.s))[0];if(!big)break;big.s--;
  }
  return {t:tpl[0],s:tpl[1],it:out.map(({_r,_p,...k})=>k)};
}

/* corrida: tabelas de 8 semanas por nível (longão sempre no 3º tipo) */
const RUN_INI=[
  ["8 × 1 min corrida / 2 min caminhada","8 × 1 min corrida / 2 min caminhada","10 × 1 min corrida / 1 min 30 s caminhada"],
  ["6 × 2 min corrida / 2 min caminhada","6 × 2 min corrida / 2 min caminhada","7 × 2 min corrida / 1 min 30 s caminhada"],
  ["5 × 3 min corrida / 1 min 30 s caminhada","5 × 3 min corrida / 1 min 30 s caminhada","6 × 3 min corrida / 1 min 30 s caminhada"],
  ["4 × 5 min corrida / 2 min caminhada","4 × 5 min corrida / 2 min caminhada","3 × 8 min corrida / 2 min caminhada"],
  ["3 × 8 min corrida / 2 min caminhada","3 × 8 min corrida / 2 min caminhada","2 × 12 min corrida / 2 min caminhada"],
  ["2 × 12 min corrida / 2 min caminhada","20 min","2 × 15 min corrida / 2 min caminhada"],
  ["20 min","25 min","30 min"],
  ["25 min","20 min","Teste: 5 km no seu ritmo"]];
const RUNT_INI=[["Corre e caminha","Alterne corrida leve e caminhada rápida. Correndo, ainda dá para conversar."],["Corre e caminha","Se a semana pesou, repita a anterior. Ritmo de conversa."],["Mais longa","A sessão maior da semana, sempre em ritmo de conversa."]];
const RUN_INT2=[["30 min","6 × 1 min forte / 2 min trote","7 km"],["30 min","7 × 1 min forte / 2 min trote","7 km"],["35 min","8 × 1 min forte / 1 min 30 s trote","8 km"],["35 min","5 × 2 min forte / 2 min trote","8 km"],["35 min","6 × 2 min forte / 1 min 30 s trote","9 km"],["40 min","5 × 3 min forte / 2 min trote","10 km"],["30 min","3 × 3 min forte / 2 min trote","7 km"],["30 min","20 min leve, sem tiros","Teste: 5 km no seu melhor ritmo"]];
const RUN_AVA=[["40 min","5 × 3 min forte / 2 min trote","10 km"],["40 min","6 × 3 min forte / 2 min trote","11 km"],["45 min","4 × 4 min forte / 2 min trote","12 km"],["45 min","5 × 4 min forte / 2 min trote","12 km"],["45 min","6 × 4 min forte / 2 min trote","13 km"],["50 min","4 × 5 min forte / 2 min 30 s trote","14 km"],["35 min","3 × 4 min forte / 2 min trote","10 km"],["35 min","20 min leve, sem tiros","Teste: 5 km no seu melhor ritmo"]];
/* quem começou do zero passa para o plano de até 5 km depois das primeiras 8 semanas */
export function runTables(lv,cycle){
  if(lv=="ini"&&!cycle)return {w:RUN_INI,t:RUNT_INI};
  if(lv=="int2")return {w:RUN_INT2,t:RUNT};
  if(lv=="ava")return {w:RUN_AVA,t:RUNT};
  return {w:RUN,t:RUNT};
}
const RLV={ini:"ini","5":"int","10":"int2","10+":"ava"};

/* dias de corrida: testa todas as combinações e fica com a de menor custo */
function runDays(a,gym){
  const n=Math.max(0,Math.min(3,+a.rdias||0));if(!n||!RLV[a.corre])return {};
  const types=n==1?[2]:n==2?(a.corre=="ini"?[0,2]:[1,2]):[0,1,2];
  const legs=k=>LEGS[gym[k]]||0,isGym=k=>!!gym[k],idx=k=>KEYS7.indexOf(k);
  const near=(x,y)=>{const d=Math.abs(idx(x)-idx(y));return d==1||d==6};
  const next=k=>KEYS7[(idx(k)+1)%7];
  let best=null;
  const rec=(i,used,asg)=>{
    if(i==types.length){
      let c=0;const days=Object.keys(asg);
      days.forEach(k=>{const t=asg[k],L=legs(k);
        if(t==2)c+=L*3+(isGym(k)?2:0)+(k=="sab"||k=="dom"?0:3)+(legs(next(k))?1:0);
        if(t==1)c+=L*3+(isGym(k)?.5:0)+(legs(next(k))?1:0);
        if(t==0)c+=L*1.5+(isGym(k)?.5:0)});
      for(let p=0;p<days.length;p++)for(let q=p+1;q<days.length;q++){const x=days[p],y=days[q];
        if(near(x,y))c+=1.5;
        const tt=[asg[x],asg[y]].sort().join("");if(tt=="12"&&near(x,y))c+=3}
      const act=new Set(Object.keys(gym).concat(days)).size;if(act>=7)c+=2;
      if(!best||c<best.c-1e-9)best={c,asg:Object.assign({},asg)};
      return}
    for(const k of KEYS7){if(used.has(k))continue;used.add(k);asg[k]=types[i];rec(i+1,used,asg);delete asg[k];used.delete(k)}
  };
  rec(0,new Set(),{});
  return best?best.asg:{};
}

/* respostas → plano salvo na conta (sem listas dentro de listas, por causa do Firestore) */
export function makePlan(a,today){
  const c=ctxOf(a),dias=KEYS7.filter(k=>(a.dias||[]).includes(k));
  const n=Math.max(2,Math.min(6,dias.length)),split=SPLIT[n],gym={};
  dias.slice(0,6).forEach((k,i)=>{gym[k]=split[i%split.length]});
  const prioG=(a.prio||[]).slice(0,2).map(k=>PRIO[k]&&PRIO[k][1]).filter(Boolean).filter(gs=>!gs.every(g=>c.groupBan.has(g)));
  /* prioridade: uma vaga a mais do grupo em até metade dos dias em que ele já aparece */
  const extra={},gk=Object.keys(gym);
  prioG.forEach(gs=>{const on=gk.map(k=>({k,g:gs.find(g=>slotsOf(gym[k]).some(s=>s.g==g))})).filter(o=>o.g);
    const lim=Math.min(on.length,Math.ceil(gk.length/2));
    for(let i=0;i<lim;i++){const o=on[lim==1?0:Math.round(i*(on.length-1)/(lim-1))];(extra[o.k]=extra[o.k]||[]).push({g:o.g,r:"I"})}});
  const runs=runDays(a,gym),lv=RLV[a.corre]&&+a.rdias?RLV[a.corre]:null,tb=lv?runTables(lv,0):null;
  const days={};
  KEYS7.forEach(k=>{
    const r=runs[k]??-1;
    if(gym[k]){const d=buildDay(gym[k],c,prioG,extra[k]);d.r=r;days[k]=d}
    else if(r>=0)days[k]={t:tb.t[r][0],s:"Só corrida hoje",r,it:[]};
    else days[k]={t:"Descanso",s:"Recuperação total",r:-1,it:[]};
  });
  /* prioridade que ficou fraca na semana: garante o grupo em pelo menos 2 dias */
  prioG.forEach(gs=>{
    const on=KEYS7.filter(k=>days[k].it.some(x=>gs.includes(x.g)));
    const cand=Object.keys(gym).filter(k=>!on.includes(k)).sort((p,q)=>days[p].it.length-days[q].it.length);
    for(const k of cand){if(on.length>=2)break;
      const ids=new Set(days[k].it.map(x=>x.id)),g=gs[0],id=pickIn(g,"I",c,ids);if(!id)continue;
      c.used[id]=(c.used[id]||0)+1;const [r,d,ds]=rxOf(id,g,"I",c),x=byId[id].x;
      const item={n:x[0],id,s:SETS[c.lv].I,r,d,ds,c:"",t:tipOf(id,g,c,"I"),ab:g=="abd",g};
      if(g=="abd")days[k].it.push(item);else{const ai=days[k].it.findIndex(z=>z.g=="abd");days[k].it.splice(ai<0?days[k].it.length:ai,0,item)}
      on.push(k)}
  });
  return {v:1,made:today||"",ans:JSON.parse(JSON.stringify(a)),days,run:lv?{lv}:null,alert:!!(a.parq||[]).length};
}

/* resumo para a tela final */
export function summary(plan){
  const out=[];let sets=0,gymN=0,runN=0;
  KEYS7.forEach(k=>{const d=plan.days[k],s=d.it.reduce((a,x)=>a+x.s,0);sets+=s;if(d.it.length)gymN++;if(d.r>=0)runN++;
    out.push({k,short:SHORT[k],t:d.t,n:d.it.length,sets:s,min:d.it.length?estMin(d.it):0,r:d.r})});
  return {days:out,sets,gymN,runN};
}
