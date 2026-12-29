"use client";
import React,{useState,useEffect} from 'react';
import {Bell,CircleHelp,RotateCcw,ChevronDown,X,BookOpen,UsersRound,ClipboardCheck,GraduationCap,Menu,Eye,Check,Shield,School,Users} from 'lucide-react';
import {Row} from './academic';
import Escola from './escola';
import {readStore,users,reset,personas,temporary} from './demo';

export type Start={profile:Row,page:string,key:number};
const aliases:Record<string,string>={professora:"teacher",professor:"teacher",coordenacao:"coord",boletim:"family",aluno:"student",administracao:"owner"};
const icons:Record<string,any>={coord:School,teacher:BookOpen,owner:Shield,family:Users,student:GraduationCap};
export default function Demo(){
 const [start,set]=useState<Start>(),[panel,open]=useState(""),[list,options]=useState<Row[]>([]);
 const [busy,saving]=useState(false);
 function change(profile:Row,page="Dashboard"){
 set(s=>({profile,page,key:(s?.key||0)+1}));open("");window.scrollTo(0,0);
 }
 function begin(){const all=users(readStore().data);options(all);const role=aliases[location.hash.slice(1).toLowerCase()]||"coord";change(all.find(x=>x.role===role)||all[0])}
 useEffect(()=>{begin();window.addEventListener("hashchange",begin);const handle=(e:KeyboardEvent)=>{if(e.key==="Escape")open("")};window.addEventListener("keydown",handle);return()=>{window.removeEventListener("hashchange",begin);window.removeEventListener("keydown",handle)}},[]);
 if(!start)return <main className="login"><img className="opcao-welcome" src="/opcao.webp" alt="Colégio e Curso Opção" width="132" height="132"/><h2>Preparando a demonstração…</h2></main>;
 const profile=start.profile,Icon=icons[profile.role];
 const show=(key:string)=>{options(users(readStore().data));open(key)};
 const bar=(menu?:()=>void,bell?:React.ReactNode)=><header className="testbar">
 <div className="demo-id">{menu&&<button className="icon-btn mobile-menu" onClick={menu} aria-label="Abrir menu"><Menu size={21}/></button>}{menu&&<img className="opcao-mobile" src="/opcao-marca.jpg" width="52" height="37" alt="Colégio e Curso Opção"/>}<span className="test-label"><span/>Demonstração</span><span className="only-demo">{temporary?"Sessão temporária":"Dados fictícios"}</span></div>
 <div className="demo-controls">{bell}
 <button disabled={busy} className="demo-switch" onClick={()=>show("users")} aria-label={"Trocar perfil · "+personas[profile.role]}><Icon size={17}/>{personas[profile.role]}<ChevronDown size={16}/></button>
 <button className="demo-act" aria-label="Guia da demonstração" title="Guia da demonstração" onClick={()=>show("help")}><CircleHelp size={18}/><span>Guia</span></button>
 <button className="demo-act" disabled={busy} aria-label="Restaurar exemplos" title="Restaurar exemplos" onClick={()=>show("reset")}><RotateCcw size={17}/><span>Restaurar</span></button>
 </div></header>;
 return <>
 <Escola key={start.key} start={start} bar={bar} onBusy={saving} viewProfile={()=>show("users")} />
 {panel&&<div className="modal-backdrop demo-shade" onMouseDown={()=>open("")}><section className="demo-dialog" role="dialog" aria-modal="true" aria-label="Demonstração" onMouseDown={e=>e.stopPropagation()}><div className="dialog-intro"><h2>{panel==="users"?"Trocar perfil":panel==="help"?"Experimente a caderneta":"Restaurar exemplos?"}</h2><button className="icon-btn" aria-label="Fechar" onClick={()=>open("")}><X size={19}/></button></div>
 {panel==="users"?<><p>As alterações aparecem nos outros perfis deste navegador.</p><div className="demo-list">{list.map(u=>{const I=icons[u.role];return <button key={u.id} className={u.id===profile.id?"picked":""} onClick={()=>change(u)}><div className="demo-glyph"><I size={20}/></div><div><strong>{personas[u.role]} · {u.name}</strong><small>{u.role==="teacher"?u.classes.length+" diários · "+[...new Set(readStore().data.classes.filter(c=>u.classes.includes(c.id)).map(c=>c.subject))].join(", "):u.role==="coord"?"Todas as salas, alunos, contatos e relatórios":u.role==="owner"?"Acessos, vínculos e configurações":"Somente consulta do boletim"}</small></div>{u.id===profile.id&&<Check size={18}/>}</button>})}</div></>:panel==="help"?<><p>Hoje é 22 de novembro de 2027 na simulação. Use apenas dados fictícios. Os registros ficam neste navegador e nenhum convite é enviado.</p><div className="demo-list">{[
 ["teacher","Observações","Envie uma ocorrência","Registre uma ocorrência urgente e troque para Coordenação para conferir o sino.",Bell],
 ["teacher","Frequência / Chamada","Faça uma chamada","Marque todos presentes e altere a situação de um aluno.",ClipboardCheck],
 ["teacher","Notas e Avaliações","Teste uma recuperação","Em História do 6º ano, digite 6 na AV3 de Alice e 8 na recuperação. A média do 4º bimestre ficará em 6,5.",GraduationCap],
 ["family","Dashboard","Confira o boletim da família","Veja como a alteração aparece para a responsável por Alice.",Eye],
 ["coord","Relatórios","Explore os relatórios","Filtre por aluno ou disciplina e teste a exportação.",UsersRound]
 ].map(([role,page,title,caption,I]:any)=>{const user=list.find(u=>u.role===role);return user?<button key={title} onClick={()=>change(user,page)}><div className="demo-glyph"><I size={21}/></div><div><strong>{title}</strong><small>{caption}</small></div></button>:null})}</div></>:<><p>Esta ação descarta as alterações da demonstração neste navegador e recupera as turmas, notas e chamadas de exemplo.</p><div className="dialog-actions"><button className="btn secondary" onClick={()=>open("")}>Cancelar</button><button className="btn primary" onClick={()=>{reset();begin()}}>Restaurar exemplos</button></div></>}
 </section></div>}
 </>
}
