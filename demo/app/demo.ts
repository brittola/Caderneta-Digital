import {blank,Kind,State,Row,rooms,roles,types,slots,result} from "./academic";
import {scope,validate,studentContacts} from "./policy";

export const TODAY="2027-11-22";
export const KEY="opcao:demonstracao:2027:v3";
export const personas:Record<string,string>={coord:"Coordenação",teacher:"Professora",family:"Responsável",student:"Aluno",owner:"Administração"};
const labels:Record<string,string>={coord:"Luciana Torres",teacher:"Marina Lima",owner:"Daniel Campos",family:"Renata Andrade",student:"Alice Andrade"};
const names=["Alice","Arthur","Beatriz","Breno","Camila","Caio","Davi","Daniela","Elisa","Enzo","Felipe","Fernanda","Gabriel","Helena","Hugo","Isadora","Joana","Júlio","Larissa","Lucas","Luísa","Mariana","Mateus","Nicolas","Olívia","Pedro","Rafaela","Renan","Sofia","Tiago","Valentina","Yasmin"];
const surnames=["Andrade","Ramos","Cavalcanti","Tavares","Barros","Alves","Moura","Costa","Freitas","Sales","Martins","Vieira","Melo","Lopes","Lins","Nascimento","Brito","Duarte","Silva","Pereira","Araújo","Gomes","Ferreira","Mendes","Santos","Miranda","Rocha","Pires","Carvalho","Bezerra","Leite","Cruz"];
const parents=["Renata","José","Letícia","Paulo","Rita","Luciano","Eliane","Lúcia","Rosana","Cláudio","Sérgio","Marta"];
const subjects:Record<string,string[]>={
 "História":["Leitura de fontes históricas","Tempo e memória","Patrimônio e cultura material","História de Pernambuco","Análise de um mapa histórico","Debate sobre memória e identidade"],
 "Filosofia":["Ética e moral","Liberdade e responsabilidade","Filosofia e política","Argumentação e lógica"],
 "Sociologia":["Cultura e diversidade","Trabalho e sociedade","Movimentos sociais","Cidadania e participação"],
 "Matemática":["Proporcionalidade","Resolução de problemas","Análise de gráficos","Porcentagem"],
 "Língua Portuguesa":["Leitura e interpretação","Produção textual","Revisão de textos","Gêneros literários"]
};
const uid=(n:number)=>"00000000-0000-4000-8000-"+n.toString(16).padStart(12,"0");
export type Store={data:State,logs:Row[]};
export function seed():Store{
 const d=blank();let counter=1000;
 const add=(k:Kind,v:Record<string,unknown>)=>{const row={id:uid(++counter),...v,version:"seed"};d[k].push(row);return row};
 const courses:Record<string,string[]>={};
 const logs:Row[]=[];
 rooms.forEach((room,i)=>{
 const people:Row[]=[];
 for(let j=0;j<[20,22,19,21,20,18,16][i];j++){
 const number=i*100+j+1, surname=surnames[(j*7+4*i)%32],name=names[(j+i*3)%32]+" "+surname;
 const contact={name:parents[(i+j)%12]+" "+surname,email:"familia"+number+"@example.invalid",phone:"(00) 90000-"+String(number).padStart(4,"0")};
 const s=add("students",{id:uid(number),name,registration:"2027"+String(number).padStart(4,"0"),room,birth:(2016-i)+"-"+String((j%12)+1).padStart(2,"0")+"-"+String((j*7)%28+1).padStart(2,"0"),status:"Ativo",notes:"",contacts:[contact]});people.push(s);
 }
 const list=["História","Língua Portuguesa","Matemática",...(i>=4?["Sociologia","Filosofia"]:[])];
 list.forEach((subject,k)=>{
 const c=add("classes",{room,subject,mine:k!==1&&k!==2,shift:"Manhã"});
 (courses[subject]??=[]).push(c.id);
 const classId=c.id;
 const dates=["02-09","02-23","03-09","03-23","04-06","04-20","05-04","05-18","06-01","06-15","08-03","08-17","08-31","09-14","09-28","10-05","10-19","11-03","11-09","11-16","11-18","11-19"];
 dates.forEach((md,l)=>{
 const attendance:Record<string,string>={};
 people.forEach((s,j)=>{
 const r=(j*13+l*19+k*7+i*11)%59;
 attendance[s.id]=(k===0&&j===3&&i%2===0&&l%3===0)?"F":r<3?"F":r===5?"FJ":r===8?"A":"P";
 });
 add("lessons",{classId,date:"2027-"+md,topic:subjects[subject][l%subjects[subject].length],notes:l===20?"A turma trabalhou em duplas e apresentou as conclusões.":"",count:1,attendance});
 });
 people.forEach((s,j)=>{
 const values:Record<string,number>={};const waived:number[]=[];
 for(let t=1;t<=4;t++){
 const weak=(i*13+j*5+k*3+t)%17===0;
 const base=weak?4.5:6.5+((i+2*j+3*k+t)%6)/2;
 slots.forEach((slot,a)=>{
 if(t===4&&a===2&&((j+k+i)%5===0||j===0&&k===0))return;
 values[t+"-"+slot]=Math.min(10,base+(((a+t+j)%3)-1)*.5);
 });
 if(weak&&t<4)values[t+"-REC"]=8;
 }
 if(i===0&&k===0){
 if(j===0){values["4-AV1"]=4;values["4-AV2"]=5;delete values["4-AV3"];delete values["4-REC"]}
 if(j===1){values["4-AV1"]=4;values["4-AV2"]=5;values["4-AV3"]=6;delete values["4-REC"]}
 if(j===2){for(let t=1;t<=4;t++){for(const slot of slots)values[t+"-"+slot]=5;values[t+"-REC"]=6}}
 }
 add("scores",{classId,studentId:s.id,values,waived});
 });
 const schedule=[["02-23","03-23","04-20"],["05-04","06-01","06-15"],["08-17","08-31","09-28"],["10-19","11-09","11-19"]];
 schedule.forEach((days,b)=>days.forEach((day,a)=>b===3&&a===2&&k===0?null:add("evaluations",{classId,name:slots[a]+" · "+subject,type:["Atividade","Trabalho","Prova"][a],term:b+1,slot:slots[a],date:"2027-"+day})));
 if(k===0&&i<3)add("evaluations",{classId,name:"Recuperação de História",slot:"REC",term:4,type:"Prova",date:"2027-11-"+(24+i)});
 if(k===0)add("notes",{purpose:i===0?"team":i===2?"coord":"internal",author:labels.teacher,...(i===2?{stage:"new"}:{}),classId,studentId:people[0].id,date:"2027-11-18",category:"Evolução",body:"Na leitura coletiva, identificou a autoria e o público do documento. Na próxima atividade, vai comparar duas fontes sobre o mesmo tema."});
 if(k===0)add("notes",{classId,studentId:"",date:"2027-11-12",category:"Participação",body:"A turma participou do debate e trouxe exemplos do bairro para a discussão sobre patrimônio."});
 });
 });
 add("notes",{classId:courses.História[0],studentId:uid(4),date:TODAY,category:"Acompanhamento",body:"As faltas têm se repetido. Solicito à coordenação que verifique a situação com a família antes da próxima aula.",purpose:"urgent",stage:"new",author:labels.teacher});
 for(const [date,name,type] of [["11-23","Mostra de projetos","Atividade"],["11-29","Conselho de classe","Reunião"],["12-03","Encontro com as famílias","Evento"]])add("events",{date:"2027-"+date,name,type,classId:"",notes:""});
 add("settings",{minAttendance:75,justified:false});
 for(const [key,name,role,allowed,linked] of [
 ["teacher",labels.teacher,"teacher",[...courses.História,...courses.Filosofia,...courses.Sociologia],[]],
 ["coord",labels.coord,"coord",[],[]],["student",labels.student,"student",[],[uid(1)]],["family",labels.family,"family",[],[uid(1)]],
 ["math","Andrea Vieira","teacher",courses.Matemática,[]],["port","Lívia Bastos","teacher",courses["Língua Portuguesa"],[]]
 ] as const)add("members",{id:uid(800+["teacher","coord","student","family","math","port"].indexOf(key)),name,role,email:key==="family"?"familia1@example.invalid":key+"@example.invalid",classes:allowed,students:linked,active:true,canContact:role==="teacher"});
 for(const term of [0,1,4])add("plans",{classId:courses.História[0],term,
  contents:term===0?"História, memória e patrimônio cultural.":term===1?"Fontes históricas orais, escritas e visuais.":"Memórias do Recife e patrimônio local.",
  goals:term===1?"Distinguir tipos de fontes históricas.":"Relacionar experiências do cotidiano a fontes históricas.",
  assessment:term===1?"Análise de duas fotografias de épocas diferentes.":"Produção de um mapa comentado e apresentação oral.",author:labels.teacher});
 for(const student of [d.students[0],d.students[d.students.length-1]]){
  const last=student.id===uid(1)?5:11;
  for(let y=1;y<=last;y++)add("years",{studentId:student.id,year:2026-last+y,stage:y<=9?"EF":"EM",grade:(y<=9?y:y-9)+"º ano",school:"Escola de Demonstração",city:"Recife/PE",days:200,hours:800,attendance:96,outcome:"Aprovado",source:"Registro fictício",notes:"",entries:["Português","Matemática","História","Geografia","Ciências","Arte","Educação Física","Inglês"].map((subject,i)=>({subject,hours:"100",score:String(7+(y+i)%3),absences:"4"}))});
 }
 return {data:d,logs};
}

let fallback:Store|undefined;
export let temporary=false;
export function readStore():Store{
 if(!temporary)try{const text=localStorage.getItem(KEY);if(text){const saved=JSON.parse(text);if(saved?.data)for(const k of ["plans","years","files","issuer"])saved.data[k]??=[];if(types.every(k=>Array.isArray(saved?.data?.[k])))return saved}}catch{temporary=true}
 return fallback??=seed();
}
function persist(s:Store){
 fallback=s;
 if(!temporary)try{localStorage.setItem(KEY,JSON.stringify(s))}catch{temporary=true}
}
export function reset(){try{localStorage.removeItem(KEY)}catch{}fallback=seed();persist(fallback)}
export function actor(state:State,id:string){
 if(id==="owner")return {name:labels.owner,role:"owner",active:true,id,email:"direcao@example.invalid"};
 return state.members.find(m=>m.id===id&&m.active);
}
export function users(state:State){
 const admin=actor(state,"owner")!;
 const records=[...state.members.filter(x=>x.active),admin];
 return records.sort((a,b)=>Object.keys(personas).indexOf(a.role)-Object.keys(personas).indexOf(b.role));
}
export function getProfile(id:string){
 const s=readStore(),u=actor(s.data,id);
 if(!u)throw new Error("O perfil foi desativado. Escolha outro perfil.");
 return {...scope(s.data,u),name:u.name};
}
export function commit(userId:string,kind:Kind,raw:Row,remove=false){
 const snapshot=readStore(),d=snapshot.data,u=actor(d,userId);
 if(!u)throw Error("Perfil desativado.");
 const v=validate(d,u,kind,raw,remove);
 if(kind==="notes"){
  const stamp=TODAY+"T"+new Date().toTimeString().slice(0,8);
  const prev=d.notes.find(n=>n.id===v.id);
  if(v.updated!==prev?.updated)v.updated=stamp;
  if(raw.transition)v.handledAt=stamp;
 }
 const row={...v,version:crypto.randomUUID()};
 const prev=d[kind].find(x=>x.id===v.id);
 const detail={kind,stage:v.stage,action:remove?"Exclusão":prev?"Alteração":"Cadastro",id:v.id,studentId:v.studentId,date:v.date,before:prev?.values??prev?.attendance,after:remove?undefined:v.values??v.attendance};
 d[kind]=remove?d[kind].filter(x=>x.id!==v.id):prev?d[kind].map(r=>r.id===row.id?row:r):[...d[kind],row];
 snapshot.logs.unshift({id:row.version,actor:u.name,course:v.classId||"",created:new Date().toISOString(),detail:JSON.stringify(detail)});
 snapshot.logs=snapshot.logs.slice(0,300);
 persist(snapshot);return row;
}

export async function demoContacts(userId:string,id:string){
 const d=readStore().data,u=actor(d,userId);
 if(!u)throw Error("Perfil desativado.");
 // Seeded profiles already stored in an earlier demo did not have the toggle.
 return studentContacts(d,{...u,canContact:u.canContact??(u.version==="seed")},id);
}
