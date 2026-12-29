import { getChatGPTUser, chatGPTSignInPath } from "./chatgpt-auth";
import Escola from "./escola";
export const dynamic = "force-dynamic";
export default async function Home() {
 const user = await getChatGPTUser();
 if (!user) return <main className="login"><img className="opcao-welcome" src="/opcao.webp" alt="Colégio e Curso Opção" width="132" height="132"/><h1>Caderneta Escolar Digital</h1><p>Colégio e Curso Opção</p><a className="btn primary" href={chatGPTSignInPath("/")} target="_top">Entrar com ChatGPT</a></main>;
 return <Escola name={user.fullName || user.displayName}/>;
}
