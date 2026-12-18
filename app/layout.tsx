import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Mercearia Boa Praça — Catálogo digital",
  description: "Catálogo digital de loja de bairro (demonstração com produtos fictícios): monte o carrinho e peça pelo WhatsApp.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="pt-BR">
      <body>{children}</body>
    </html>
  );
}
