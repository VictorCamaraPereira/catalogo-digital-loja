# Catálogo Digital pra Loja — Mercearia Boa Praça (fictícia)

Projeto de portfólio em **Next.js + TypeScript**: catálogo digital de uma loja de bairro onde o cliente monta a cesta e fecha o pedido pelo WhatsApp, com a mensagem já pronta.

> ⚠️ Demonstração: loja, produtos, preços, bairros e telefone `(11) 90000-0000` são **100% fictícios**. Nenhum pedido real é enviado.

## Conta do lojista 🔐

- **Criar conta / entrar** (nome, e-mail, senha e nome da loja) antes da vitrine; o letreiro e a mensagem do pedido saem no nome da **tua** loja
- Senha só como **hash PBKDF2-HMAC-SHA256 com salt por conta** (WebCrypto) — nunca texto puro; sessão com token, 7 dias, botão **Sair**
- **Catálogo por lojista**: cada conta começa com uma cópia do catálogo de demonstração e tem produtos, cesta e favoritos isolados (`catalogo:u:<id>:...`) — produto de um lojista não aparece na vitrine do outro
- **Painel do lojista**: adicionar produto (nome, categoria, preço, estoque, emoji, descrição), aumentar estoque e remover do próprio catálogo
- Cesta/favoritos antigos (sem conta) migram pro primeiro lojista que entrar
- ⚠️ Limitação honesta: auth **local** de portfólio, sem servidor — quem acessa o navegador lê o `localStorage`. Produção pede backend

## O que tem aqui

- **Vitrine** com 20 produtos fictícios, categorias, busca sem acento (`acucar` encontra "Açúcar"), ordenação (preço, nome, avaliação), filtro de promoções e favoritos ❤️
- **Etiquetas de promoção** com percentual de desconto e preço antigo riscado; produto esgotado bloqueado
- **Cesta** com quantidades limitadas ao estoque, salva no navegador (localStorage)
- **Cupons** fictícios: `BEMVINDO10` (10%) e `FAMILIA15` (15%)
- **Frete por bairro** fictício, frete grátis acima de R$ 80 (após o cupom) e pedido mínimo de R$ 20 pra entrega
- **Fechamento validado** (nome, bairro, endereço, pagamento) e botão que abre o link `wa.me` com a mensagem do pedido montada
- **Identidade visual própria**: "vitrine de loja de bairro" — papel kraft, vermelho tijolo, verde folha, amarelo etiqueta de preço, letreiro serifado pintado e cesta em papel pautado. Nada de neon futurista.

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
app/globals.css     # identidade visual da loja de bairro
lib/catalogo.ts     # lógica pura: filtros, carrinho, cupom, frete, WhatsApp
tests/catalogo.test.ts
```

A regra de negócio fica toda em `lib/catalogo.ts`, separada da tela — por isso dá pra testar busca, carrinho, cupom, frete, validação, mensagem do WhatsApp e persistência sem abrir o navegador.

## O que isso demonstra

- Next.js (App Router) + TypeScript com tipos de domínio (`Produto`, `ItemCarrinho`, `ResumoPedido`)
- Estado de carrinho com regras reais: estoque, pedido mínimo, frete grátis condicional, cupom
- Integração com WhatsApp via link `wa.me` com mensagem codificada
- Testes automatizados cobrindo a lógica inteira
