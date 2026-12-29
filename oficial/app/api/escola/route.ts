import {env} from "cloudflare:workers";
import {getChatGPTUser} from "../../chatgpt-auth";
import {isOwner} from "../../owner";
import {blank,Kind,Row} from "../../academic";
import {Denied,identity,scope,validate,studentContacts} from "../../policy";
export const dynamic="force-dynamic";
const reply=(v:unknown,s=200)=>Response.json(v,{status:s,headers:{"Cache-Control":"private, no-store","X-Content-Type-Options":"nosniff"}});
async function run(request:Request,write:boolean){
 try{
 const auth=await getChatGPTUser();if(!auth)return reply({error:"Entre com a conta convidada."},401);
 const db=env.DB;if(!db)return reply({error:"Banco indisponível."},503);
 if(write&&(request.headers.get("sec-fetch-site")==="cross-site"||request.headers.get("x-caderneta")!=="1"||!request.headers.get("content-type")?.startsWith("application/json")))return reply({error:"Solicitação inválida."},403);
 const owner=await isOwner(auth.email);
 const change=write?await request.json() as {kind:Kind;row:Row;remove?:boolean}:null;
 for(let attempt=0;attempt<3;attempt++){
 const notesOnly=!write&&new URL(request.url).searchParams.has("observations");
 const dbRows=await db.prepare(notesOnly?
  "SELECT key,kind,body,version FROM school_entries WHERE kind IN ('members','classes','notes','students')":
  "SELECT key,kind,body,version FROM school_entries").all<{key:string,kind:Kind,body:string,version:string}>();
 const d=blank();let clock="";
 for(const r of dbRows.results){if(r.key==="clock"){clock=r.version;continue}d[r.kind].push({...JSON.parse(r.body),version:r.version})}
 const u=identity(d,owner,auth.email,auth.displayName);
 if(!write){
 const contactId=new URL(request.url).searchParams.get("contact");
 if(contactId!==null)return reply({contacts:studentContacts(d,u,contactId)});
 const view=scope(d,u);
 if(notesOnly){
  if(!view.data)throw new Denied("Acesso restrito.",403);
  const versions=(rows:Row[])=>rows.map(x=>[x.id,x.version]);
  return reply({role:view.role,notes:view.data.notes,classes:versions(view.data.classes),students:versions(view.data.students)});
 }
 if(!view.data)return reply(view);
 const history=new URL(request.url).searchParams.has("history");
 if(history){
 if(!owner&&u.role!=="coord")throw new Denied("Acesso restrito.",403);
 const logs=await db.prepare("SELECT actor,course,detail,created FROM school_history ORDER BY created DESC LIMIT 300").all();
 return reply({logs:logs.results});
 }
 return reply(view);
 }
 if(!change)throw new Denied("Registro incompleto.");
 const {kind,remove}=change;
 const row=validate(d,u,kind,change.row,!!remove);
 const prior=d[kind].find(x=>x.id===row.id);
 const token=crypto.randomUUID(),key=kind+":"+row.id;
 const guard=" EXISTS(SELECT 1 FROM school_entries WHERE key='clock' AND version=?)";
 const lock=clock?db.prepare("UPDATE school_entries SET version=? WHERE key='clock' AND version=?").bind(token,clock):db.prepare("INSERT OR IGNORE INTO school_entries(key,kind,body,version) VALUES('clock','clock','{}',?)").bind(token);
 const save=remove?db.prepare("DELETE FROM school_entries WHERE key=? AND"+guard).bind(key,token):
 db.prepare("INSERT OR REPLACE INTO school_entries(key,kind,body,version) SELECT ?,?,?,? WHERE"+guard).bind(key,kind,JSON.stringify(row),token,token);
 const statements=[lock,save];
 const detail={kind,stage:row.stage,action:remove?"Exclusão":prior?"Alteração":"Cadastro",id:row.id,studentId:row.studentId,date:row.date,before:prior?.values??prior?.attendance,after:remove?undefined:row.values??row.attendance,waived:remove?undefined:row.waived,previousWaived:prior?.waived,count:row.count,previousCount:prior?.count};
 statements.push(db.prepare("INSERT INTO school_history(id,actor,course,detail,created) SELECT ?,?,?,?,? WHERE"+guard).bind(token,u.name+" · "+u.email,row.classId||"",JSON.stringify(detail),new Date().toISOString(),token));
 const saved=await db.batch(statements);
 if(saved[0].meta.changes)return reply({row:{...row,version:token}});
 }
 return reply({error:"Houve outra alteração. Tente salvar novamente."},409);
 }catch(e){if(e instanceof Denied)return reply({error:e.message},e.status);return reply({error:"Não foi possível concluir a operação. Tente novamente."},500)}
}
export function GET(req:Request){return run(req,false)}
export function PUT(req:Request){return run(req,true)}
