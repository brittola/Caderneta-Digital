import { isOwner } from "../../owner";
import { env } from "cloudflare:workers";
import { getChatGPTUser } from "../../chatgpt-auth";
import { z } from "zod";
export const dynamic = "force-dynamic";
const str=z.string().max(5000), id=z.string().min(1).max(100), date=z.string().regex(/^\d{4}-\d{2}-\d{2}$/), year=z.number().int().min(2000).max(2200);
const stateSchema=z.object({
 settings:z.object({teacher:str,school:str,year,minGrade:z.number().min(0).max(10),minAttendance:z.number().min(0).max(100),recovery:z.enum(["replace","average","best"]),justified:z.enum(["absent","present"]),stage:str,defaults2027:z.boolean().optional()}),
 classes:z.array(z.object({id,name:str,series:str,shift:str,subject:str,year})).max(500),
 students:z.array(z.object({id,name:str,registration:str,birth:z.string().max(10),classId:id,status:z.enum(["Ativo","Transferido","Inativo"]),notes:str})).max(15000),
 lessons:z.array(z.object({id,classId:id,date,topic:str,notes:str,count:z.number().int().min(1).max(20),attendance:z.record(z.enum(["P","F","FJ","A"]))})).max(20000),
 evaluations:z.array(z.object({id,classId:id,name:str,date,type:str,max:z.number().positive().max(10000),weight:z.number().positive().max(10000),grades:z.record(z.number().min(0)),recovery:z.boolean()})).max(10000),
 notes:z.array(z.object({id,classId:id,studentId:z.string().max(100),date,category:str,body:str})).max(30000),
 events:z.array(z.object({id,classId:z.string().max(100),date,name:str,type:str,notes:str})).max(10000)
});
const json=(data:unknown,status=200)=>Response.json(data,{status,headers:{"Cache-Control":"private, no-store"}});
export async function GET(){
 const user=await getChatGPTUser(); if(!user||!(await isOwner(user.email)))return json({error:"Acesso não autorizado."},401);
 if(!env.DB)return json({error:"Banco de dados indisponível."},503);
 try{
 const row=await env.DB.prepare("SELECT payload, revision, updated_at FROM cadernetas WHERE owner = ?").bind(user.userId).first<{payload:string;revision:number;updated_at:string}>();
 const history=await env.DB.prepare("SELECT category, details, created_at FROM auditoria WHERE owner = ? ORDER BY created_at DESC LIMIT 250").bind(user.userId).all<{category:string;details:string;created_at:string}>();
 return json({data:row?JSON.parse(row.payload):null,revision:row?.revision||0,updatedAt:row?.updated_at,history:history.results});
 }catch(e){console.error(e);return json({error:"Não foi possível carregar a caderneta."},500)}
}
export async function PUT(request:Request){
 const user=await getChatGPTUser(); if(!user||!(await isOwner(user.email)))return json({error:"Acesso não autorizado."},401);
 if(!env.DB)return json({error:"Banco de dados indisponível."},503);
 try{
 const origin=request.headers.get("origin"); if(origin && origin!==new URL(request.url).origin)return json({error:"Origem inválida."},403);
 const body=await request.json() as any; const parsed=stateSchema.safeParse(body.data);
 if(!parsed.success || !Number.isInteger(body.revision)||body.revision<0)return json({error:"Dados inválidos."},400);
 const data=parsed.data; const payload=JSON.stringify(data); if(payload.length>1800000)return json({error:"Limite de armazenamento por caderneta atingido. Exporte um backup."},413);
 const cls=new Set(data.classes.map(x=>x.id)); const students=new Map(data.students.map(x=>[x.id,x]));
 const unique=(a:{id:string}[])=>new Set(a.map(x=>x.id)).size===a.length;
 if(![data.classes,data.students,data.lessons,data.evaluations,data.notes,data.events].every(unique)||data.students.some(x=>!cls.has(x.classId))||data.lessons.some(x=>!cls.has(x.classId)||Object.keys(x.attendance).some(s=>students.get(s)?.classId!==x.classId))||data.evaluations.some(x=>!cls.has(x.classId)||Object.entries(x.grades).some(([s,g])=>students.get(s)?.classId!==x.classId||g>x.max))||data.notes.some(x=>!cls.has(x.classId)||(x.studentId&&students.get(x.studentId)?.classId!==x.classId))||data.events.some(x=>x.classId&&!cls.has(x.classId)))return json({error:"Há registros incompatíveis com a turma ou a avaliação."},400);
 const row=await env.DB.prepare("SELECT payload, revision FROM cadernetas WHERE owner = ?").bind(user.userId).first<{payload:string;revision:number}>();
 if((row?.revision||0)!==body.revision)return json({error:"A caderneta foi alterada em outro dispositivo. Recarregue antes de continuar."},409);
 const old=row?JSON.parse(row.payload):null; const now=new Date().toISOString(); const next=body.revision+1;
 const audit:{category:string;details:string}[]=[];
 for(const [key,category,field] of [["lessons","Frequência","attendance"],["evaluations","Notas","grades"]]){
  const prev=new Map((old?.[key]||[]).map((x:any)=>[x.id,x]));
  for(const entry of (data as any)[key]){
   const prior:any=prev.get(entry.id); const before=prior?.[field]||{}; const after=entry[field];
   if(JSON.stringify(before)!==JSON.stringify(after))audit.push({category,details:JSON.stringify({recordId:entry.id,classId:entry.classId,date:entry.date,name:entry.name||entry.topic||"Chamada",before,after})});
   prev.delete(entry.id);
  }
  for(const prior of prev.values() as any)audit.push({category,details:JSON.stringify({recordId:prior.id,classId:prior.classId,date:prior.date,name:prior.name||prior.topic||"Chamada",before:prior[field],after:{},deleted:true})});
 }
 const save=row?env.DB.prepare("UPDATE cadernetas SET payload=?,revision=?,updated_at=? WHERE owner=? AND revision=?").bind(payload,next,now,user.userId,body.revision):env.DB.prepare("INSERT INTO cadernetas(owner,payload,revision,updated_at) VALUES(?,?,?,?) ON CONFLICT(owner) DO NOTHING").bind(user.userId,payload,next,now);
 // Audit statements are conditional on the exact revision and update timestamp from this write.
 const statements=[save,...audit.slice(0,1000).map(a=>env.DB!.prepare("INSERT INTO auditoria(id,owner,category,details,created_at) SELECT ?,?,?,?,? WHERE EXISTS (SELECT 1 FROM cadernetas WHERE owner=? AND revision=? AND updated_at=?)").bind(crypto.randomUUID(),user.userId,a.category,a.details,now,user.userId,next,now))];
 const result=await env.DB.batch(statements);
 if(!result[0].meta.changes)return json({error:"Alteração simultânea detectada. Recarregue a página."},409);
 return json({revision:next,updatedAt:now});
 }catch(e){console.error(e);return json({error:"Ocorreu um erro ao salvar. Tente novamente."},500)}
}
