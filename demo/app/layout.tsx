import type { Metadata } from "next";
import "./globals.css";
export const metadata: Metadata = { title: "Caderneta Escolar Digital · Demonstração", description: "Experimente os diários, os registros e os boletins com dados fictícios." };
export default function RootLayout({children}: {children: React.ReactNode}) {
 return <html lang="pt-BR"><head><link rel="icon" type="image/png" sizes="64x64" href="/opcao-icone.png"/><meta name="theme-color" content="#1f367b"/></head><body>{children}</body></html>
}
