# Catálogo Digital pra Loja — Mercearia Boa Praça (fictícia)

Projeto de portfólio meu em **Next.js + TypeScript**: catálogo digital de uma loja
de bairro, onde o cliente monta a cesta e fecha o pedido pelo WhatsApp, com a
mensagem já pronta.

> ⚠️ Demonstração: loja, produtos, preços, bairros e telefone `(11) 90000-0000`
> são **100% fictícios**. Nenhum pedido real é enviado.

## Conta do lojista 🔐

- **Criar conta / entrar** (nome, e-mail, senha e nome da loja) antes da vitrine.
  O letreiro e a mensagem do pedido saem no nome da **tua** loja.
- Senha só como **hash scrypt com salt por conta** no servidor — nunca texto puro.
  Sessão em cookie HttpOnly, 7 dias, botão **Sair**.
- **Catálogo por lojista**: cada conta começa com uma cópia do catálogo de
  demonstração e tem produtos, cesta e favoritos isolados **no banco**. Produto de
  um lojista não aparece na vitrine do outro, e tudo sincroniza entre aparelhos.
- **Painel do lojista**: adicionar produto (nome, categoria, preço, estoque,
  emoji, descrição), aumentar estoque e remover do próprio catálogo.
- Dados legados deste aparelho (conta local antiga, cesta/favoritos pré-conta)
  migram pro banco na primeira entrada com o mesmo e-mail.

## O que tem aqui

- **Vitrine** com 20 produtos fictícios, categorias, busca sem acento (`acucar`
  encontra "Açúcar"), ordenação (preço, nome, avaliação), filtro de promoções e
  favoritos ❤️.
- **Etiquetas de promoção** com percentual de desconto e preço antigo riscado.
  Produto esgotado fica bloqueado.
- **Cesta** com quantidades limitadas ao estoque, salva na conta (banco) e
  sincronizada.
- **Cupons** fictícios: `BEMVINDO10` (10%) e `FAMILIA15` (15%).
- **Frete por bairro** fictício, frete grátis acima de R$ 80 (após o cupom) e
  pedido mínimo de R$ 20 pra entrega.
- **Fechamento validado** (nome, bairro, endereço, pagamento) e botão que abre o
  link `wa.me` com a mensagem do pedido montada.
- **Identidade visual própria**: "vitrine de loja de bairro" — papel kraft,
  vermelho tijolo, verde folha, amarelo etiqueta de preço, letreiro serifado
  pintado e cesta em papel pautado. Nada de neon futurista.

## Como rodar

```bash
npm install
npm run dev     # http://localhost:3000
npm test        # testes automatizados (Vitest)
npm run build   # build de produção
npm run typecheck
```

## Estrutura

```
app/page.tsx        # vitrine + cesta + fechamento (client component)
app/api/[...rota]/route.ts  # API da conta/dados (banco em Blob privado)
lib/banco.ts        # contas/sessões/dados no Blob privado (ETag+retry)
lib/auth.ts         # cliente da API (conta, sessão, sincronização)
app/globals.css     # identidade visual da loja de bairro
lib/catalogo.ts     # lógica pura: filtros, carrinho, cupom, frete, WhatsApp
tests/catalogo.test.ts
```

A regra de negócio fica toda em `lib/catalogo.ts`, separada da tela. Por isso dá
pra testar busca, carrinho, cupom, frete, validação, mensagem do WhatsApp e
persistência sem abrir o navegador.

## O que isso demonstra

- Next.js (App Router) + TypeScript com tipos de domínio (`Produto`,
  `ItemCarrinho`, `ResumoPedido`).
- Estado de carrinho com regras reais: estoque, pedido mínimo, frete grátis
  condicional e cupom.
- Integração com WhatsApp via link `wa.me` com mensagem codificada.
- Testes automatizados cobrindo a lógica inteira.

## Banco de dados (gratuito) e sincronização

Conta, sessão e dados por conta moram no servidor, num documento JSON em **Vercel
Blob privado** (mesmo padrão do mini-SIEM/encurtador/uptime): senha só como hash
scrypt com salt, sessão em cookie HttpOnly (no banco fica só o hash do token, 7
dias), escrita condicional por ETag com retry em conflito. É isso que sincroniza
entre celular e PC. O `localStorage` só guarda preferência/rascunho e, na
primeira entrada com o mesmo e-mail, os dados legados deste aparelho migram pro
banco (as chaves antigas são apagadas). Sem `BLOB_READ_WRITE_TOKEN` (dev local),
o banco cai pra arquivo em `/tmp` e o `GET /api/saude` avisa
(`armazenamento`/`persistente`). Limite honesto: Blob não é Postgres — é um
documento por projeto, ótimo pra escala de portfólio. Sem recuperação de senha
por e-mail.
