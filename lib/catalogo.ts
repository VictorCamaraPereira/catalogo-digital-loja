// Lógica pura do catálogo digital — sem React, sem DOM. Tudo testável.
// Loja, produtos, bairros e telefone são 100% fictícios (demonstração).

export interface Produto {
  id: string;
  nome: string;
  categoria: string;
  preco: number; // em reais
  precoAntigo?: number; // se existir e for maior, é promoção
  unidade: string;
  descricao: string;
  emoji: string;
  estoque: number;
  avaliacao: number; // 0 a 5
}

export interface ItemCarrinho {
  produtoId: string;
  quantidade: number;
}

export interface BairroEntrega {
  nome: string;
  frete: number;
  prazoMin: number;
}

export const LOJA = {
  nome: "Mercearia Boa Praça",
  slogan: "O mercadinho da esquina, agora no seu celular",
  whatsappExibicao: "(11) 90000-0000",
  // Número fictício de demonstração — nenhum pedido real é enviado.
  whatsappNumero: "5511900000000",
  horario: "Seg a Sáb, 7h às 21h · Dom, 7h às 13h",
  endereco: "Rua das Flores, 123 — Vila Exemplo (endereço fictício)",
  pedidoMinimo: 20,
  freteGratisAcimaDe: 80,
} as const;

export const CUPONS: Record<string, { descontoPercentual: number; descricao: string }> = {
  BEMVINDO10: { descontoPercentual: 10, descricao: "10% de boas-vindas" },
  FAMILIA15: { descontoPercentual: 15, descricao: "15% pra família" },
};

export const BAIRROS: BairroEntrega[] = [
  { nome: "Vila Exemplo", frete: 4.9, prazoMin: 35 },
  { nome: "Jardim Modelo", frete: 6.9, prazoMin: 45 },
  { nome: "Centro Fictício", frete: 7.9, prazoMin: 50 },
  { nome: "Parque das Amostras", frete: 9.9, prazoMin: 60 },
  { nome: "Retirada na loja", frete: 0, prazoMin: 15 },
];

export const PRODUTOS: Produto[] = [
  { id: "arroz-5kg", nome: "Arroz branco tipo 1 — 5 kg", categoria: "Mercearia", preco: 24.9, precoAntigo: 29.9, unidade: "pacote", descricao: "Grão soltinho pra todo dia.", emoji: "🍚", estoque: 40, avaliacao: 4.8 },
  { id: "feijao-1kg", nome: "Feijão carioca — 1 kg", categoria: "Mercearia", preco: 8.49, unidade: "pacote", descricao: "Selecionado, cozinha rapidinho.", emoji: "🫘", estoque: 65, avaliacao: 4.7 },
  { id: "cafe-500g", nome: "Café torrado e moído — 500 g", categoria: "Mercearia", preco: 18.9, precoAntigo: 22.9, unidade: "pacote", descricao: "Torra média, cheiro de casa de vó.", emoji: "☕", estoque: 30, avaliacao: 4.9 },
  { id: "acucar-1kg", nome: "Açúcar cristal — 1 kg", categoria: "Mercearia", preco: 4.79, unidade: "pacote", descricao: "Pro café e pro bolo.", emoji: "🧂", estoque: 80, avaliacao: 4.5 },
  { id: "oleo-soja", nome: "Óleo de soja — 900 ml", categoria: "Mercearia", preco: 7.99, unidade: "garrafa", descricao: "Fritura sequinha.", emoji: "🫗", estoque: 50, avaliacao: 4.4 },
  { id: "leite-1l", nome: "Leite integral — 1 L", categoria: "Frios e laticínios", preco: 5.49, unidade: "caixa", descricao: "Geladinho, direto da fazenda fictícia.", emoji: "🥛", estoque: 72, avaliacao: 4.6 },
  { id: "queijo-minas", nome: "Queijo minas frescal — 400 g", categoria: "Frios e laticínios", preco: 16.9, precoAntigo: 19.9, unidade: "peça", descricao: "Macio, combina com goiabada.", emoji: "🧀", estoque: 18, avaliacao: 4.9 },
  { id: "presunto-200g", nome: "Presunto fatiado — 200 g", categoria: "Frios e laticínios", preco: 9.9, unidade: "pacote", descricao: "Fatia fina, sem desperdício.", emoji: "🥓", estoque: 25, avaliacao: 4.3 },
  { id: "pao-frances", nome: "Pão francês — unidade", categoria: "Padaria", preco: 1.2, unidade: "unidade", descricao: "Sai do forno às 6h e às 16h.", emoji: "🥖", estoque: 200, avaliacao: 5.0 },
  { id: "bolo-cenoura", nome: "Bolo de cenoura com chocolate", categoria: "Padaria", preco: 22.0, unidade: "forma", descricao: "Cobertura generosa, receita da casa.", emoji: "🍰", estoque: 8, avaliacao: 4.9 },
  { id: "banana-kg", nome: "Banana prata — kg", categoria: "Hortifruti", preco: 6.99, unidade: "kg", descricao: "No ponto, nem verde nem passada.", emoji: "🍌", estoque: 35, avaliacao: 4.6 },
  { id: "tomate-kg", nome: "Tomate italiano — kg", categoria: "Hortifruti", preco: 9.99, precoAntigo: 12.99, unidade: "kg", descricao: "Firme, bom pra molho e salada.", emoji: "🍅", estoque: 28, avaliacao: 4.5 },
  { id: "alface", nome: "Alface crespa — maço", categoria: "Hortifruti", preco: 3.5, unidade: "maço", descricao: "Folha crocante, colhida hoje.", emoji: "🥬", estoque: 0, avaliacao: 4.7 },
  { id: "frango-kg", nome: "Peito de frango — kg", categoria: "Açougue", preco: 19.9, unidade: "kg", descricao: "Sem osso, limpinho.", emoji: "🍗", estoque: 22, avaliacao: 4.6 },
  { id: "carne-moida-kg", nome: "Carne moída patinho — kg", categoria: "Açougue", preco: 39.9, precoAntigo: 44.9, unidade: "kg", descricao: "Moída na hora que você pede.", emoji: "🥩", estoque: 15, avaliacao: 4.8 },
  { id: "suco-laranja", nome: "Suco de laranja natural — 1 L", categoria: "Bebidas", preco: 12.9, unidade: "garrafa", descricao: "Sem açúcar, espremido no dia.", emoji: "🍊", estoque: 20, avaliacao: 4.8 },
  { id: "refrigerante-2l", nome: "Refrigerante cola — 2 L", categoria: "Bebidas", preco: 9.49, unidade: "garrafa", descricao: "Gelado, pra acompanhar o almoço.", emoji: "🥤", estoque: 48, avaliacao: 4.4 },
  { id: "detergente", nome: "Detergente neutro — 500 ml", categoria: "Limpeza", preco: 2.99, unidade: "frasco", descricao: "Rende e não resseca a mão.", emoji: "🧽", estoque: 90, avaliacao: 4.5 },
  { id: "sabao-po", nome: "Sabão em pó — 1,6 kg", categoria: "Limpeza", preco: 21.9, precoAntigo: 26.9, unidade: "caixa", descricao: "Roupa cheirosa a semana toda.", emoji: "🧺", estoque: 26, avaliacao: 4.7 },
  { id: "papel-higienico", nome: "Papel higiênico — 12 rolos", categoria: "Limpeza", preco: 17.9, unidade: "pacote", descricao: "Folha dupla, macio.", emoji: "🧻", estoque: 33, avaliacao: 4.6 },
];

export function categorias(produtos: Produto[] = PRODUTOS): string[] {
  return [...new Set(produtos.map((p) => p.categoria))];
}

export function ehPromocao(p: Produto): boolean {
  return p.precoAntigo !== undefined && p.precoAntigo > p.preco;
}

export function percentualDesconto(p: Produto): number {
  if (!ehPromocao(p)) return 0;
  return Math.round((1 - p.preco / (p.precoAntigo as number)) * 100);
}

export function normalizarTexto(s: string): string {
  return s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().trim();
}

export type Ordenacao = "relevancia" | "menor-preco" | "maior-preco" | "nome" | "avaliacao";

export interface Filtros {
  busca?: string;
  categoria?: string; // "Todas" ou vazio = todas
  somentePromocoes?: boolean;
  somenteFavoritos?: boolean;
  favoritos?: string[];
  ordenacao?: Ordenacao;
}

export function filtrarProdutos(produtos: Produto[], filtros: Filtros = {}): Produto[] {
  const busca = normalizarTexto(filtros.busca ?? "");
  let resultado = produtos.filter((p) => {
    if (filtros.categoria && filtros.categoria !== "Todas" && p.categoria !== filtros.categoria) return false;
    if (filtros.somentePromocoes && !ehPromocao(p)) return false;
    if (filtros.somenteFavoritos && !(filtros.favoritos ?? []).includes(p.id)) return false;
    if (busca) {
      const alvo = normalizarTexto(`${p.nome} ${p.categoria} ${p.descricao}`);
      if (!busca.split(/\s+/).every((termo) => alvo.includes(termo))) return false;
    }
    return true;
  });
  switch (filtros.ordenacao ?? "relevancia") {
    case "menor-preco": resultado = [...resultado].sort((a, b) => a.preco - b.preco); break;
    case "maior-preco": resultado = [...resultado].sort((a, b) => b.preco - a.preco); break;
    case "nome": resultado = [...resultado].sort((a, b) => a.nome.localeCompare(b.nome, "pt-BR")); break;
    case "avaliacao": resultado = [...resultado].sort((a, b) => b.avaliacao - a.avaliacao); break;
    default: break; // relevância = ordem do catálogo
  }
  return resultado;
}

export function buscarProduto(id: string, produtos: Produto[] = PRODUTOS): Produto | undefined {
  return produtos.find((p) => p.id === id);
}

// ---------- Carrinho ----------

export function adicionarItem(carrinho: ItemCarrinho[], produto: Produto, quantidade = 1): ItemCarrinho[] {
  quantidade = Math.floor(quantidade);
  if (produto.estoque <= 0 || !Number.isFinite(quantidade) || quantidade <= 0) return carrinho;
  const existente = carrinho.find((i) => i.produtoId === produto.id);
  const novaQtd = Math.min((existente?.quantidade ?? 0) + quantidade, produto.estoque);
  if (existente) return carrinho.map((i) => (i.produtoId === produto.id ? { ...i, quantidade: novaQtd } : i));
  return [...carrinho, { produtoId: produto.id, quantidade: novaQtd }];
}

export function definirQuantidade(carrinho: ItemCarrinho[], produto: Produto, quantidade: number): ItemCarrinho[] {
  quantidade = Math.floor(quantidade);
  if (!Number.isFinite(quantidade) || quantidade <= 0) return carrinho.filter((i) => i.produtoId !== produto.id);
  const qtd = Math.min(quantidade, produto.estoque);
  if (qtd <= 0) return carrinho.filter((i) => i.produtoId !== produto.id);
  if (carrinho.some((i) => i.produtoId === produto.id)) {
    return carrinho.map((i) => (i.produtoId === produto.id ? { ...i, quantidade: qtd } : i));
  }
  return [...carrinho, { produtoId: produto.id, quantidade: qtd }];
}

export function removerItem(carrinho: ItemCarrinho[], produtoId: string): ItemCarrinho[] {
  return carrinho.filter((i) => i.produtoId !== produtoId);
}

export function quantidadeTotal(carrinho: ItemCarrinho[]): number {
  return carrinho.reduce((soma, i) => soma + i.quantidade, 0);
}

export function arredondar(valor: number): number {
  return Math.round(valor * 100) / 100;
}

export function subtotal(carrinho: ItemCarrinho[], produtos: Produto[] = PRODUTOS): number {
  return arredondar(carrinho.reduce((soma, item) => {
    const p = buscarProduto(item.produtoId, produtos);
    return soma + (p ? p.preco * item.quantidade : 0);
  }, 0));
}

export function economiaPromocoes(carrinho: ItemCarrinho[], produtos: Produto[] = PRODUTOS): number {
  return arredondar(carrinho.reduce((soma, item) => {
    const p = buscarProduto(item.produtoId, produtos);
    return soma + (p && ehPromocao(p) ? ((p.precoAntigo as number) - p.preco) * item.quantidade : 0);
  }, 0));
}

export function validarCupom(codigo: string): { valido: boolean; descontoPercentual: number; mensagem: string } {
  const chave = codigo.trim().toUpperCase();
  if (!chave) return { valido: false, descontoPercentual: 0, mensagem: "Digite um cupom." };
  const cupom = CUPONS[chave];
  if (!cupom) return { valido: false, descontoPercentual: 0, mensagem: "Cupom não encontrado. Tente BEMVINDO10." };
  return { valido: true, descontoPercentual: cupom.descontoPercentual, mensagem: `Cupom aplicado: ${cupom.descricao}.` };
}

export interface ResumoPedido {
  subtotal: number;
  descontoCupom: number;
  frete: number;
  freteGratis: boolean;
  total: number;
  itens: number;
  atingePedidoMinimo: boolean;
  faltaParaFreteGratis: number;
}

export function resumirPedido(
  carrinho: ItemCarrinho[],
  opcoes: { bairro?: string; cupom?: string } = {},
  produtos: Produto[] = PRODUTOS,
): ResumoPedido {
  const sub = subtotal(carrinho, produtos);
  const cupom = opcoes.cupom ? validarCupom(opcoes.cupom) : null;
  const desconto = cupom?.valido ? arredondar((sub * cupom.descontoPercentual) / 100) : 0;
  const bairro = BAIRROS.find((b) => b.nome === opcoes.bairro);
  const baseFreteGratis = sub - desconto;
  const freteGratis = bairro !== undefined && bairro.frete > 0 && baseFreteGratis >= LOJA.freteGratisAcimaDe;
  const frete = carrinho.length === 0 || !bairro ? 0 : freteGratis ? 0 : bairro.frete;
  return {
    subtotal: sub,
    descontoCupom: desconto,
    frete,
    freteGratis,
    total: arredondar(sub - desconto + frete),
    itens: quantidadeTotal(carrinho),
    atingePedidoMinimo: sub >= LOJA.pedidoMinimo || bairro?.nome === "Retirada na loja",
    faltaParaFreteGratis: Math.max(0, arredondar(LOJA.freteGratisAcimaDe - baseFreteGratis)),
  };
}

// ---------- Fechamento / WhatsApp ----------

export interface DadosCliente {
  nome: string;
  bairro: string;
  endereco: string;
  pagamento: string;
  observacao?: string;
}

export const FORMAS_PAGAMENTO = ["Pix", "Cartão na entrega", "Dinheiro"] as const;

export function validarCliente(dados: DadosCliente): string[] {
  const erros: string[] = [];
  if (dados.nome.trim().length < 2) erros.push("Informe seu nome.");
  if (!BAIRROS.some((b) => b.nome === dados.bairro)) erros.push("Escolha o bairro de entrega.");
  if (dados.bairro !== "Retirada na loja" && dados.endereco.trim().length < 8) {
    erros.push("Informe o endereço completo (rua, número e referência).");
  }
  if (!(FORMAS_PAGAMENTO as readonly string[]).includes(dados.pagamento)) erros.push("Escolha a forma de pagamento.");
  return erros;
}

export function formatarBRL(valor: number): string {
  return valor.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
}

export function montarMensagemPedido(
  carrinho: ItemCarrinho[],
  dados: DadosCliente,
  opcoes: { cupom?: string; nomeLoja?: string } = {},
  produtos: Produto[] = PRODUTOS,
): string {
  const resumo = resumirPedido(carrinho, { bairro: dados.bairro, cupom: opcoes.cupom }, produtos);
  const linhas: string[] = [
    `Olá, ${opcoes.nomeLoja?.trim() || LOJA.nome}! Quero fazer um pedido pelo catálogo digital:`,
    "",
  ];
  for (const item of carrinho) {
    const p = buscarProduto(item.produtoId, produtos);
    if (!p) continue;
    linhas.push(`• ${item.quantidade}x ${p.nome} — ${formatarBRL(p.preco * item.quantidade)}`);
  }
  linhas.push("", `Subtotal: ${formatarBRL(resumo.subtotal)}`);
  if (resumo.descontoCupom > 0) linhas.push(`Desconto do cupom ${opcoes.cupom?.trim().toUpperCase()}: −${formatarBRL(resumo.descontoCupom)}`);
  linhas.push(resumo.freteGratis ? "Frete: grátis 🎉" : `Frete (${dados.bairro}): ${formatarBRL(resumo.frete)}`);
  linhas.push(`*Total: ${formatarBRL(resumo.total)}*`, "");
  linhas.push(`Nome: ${dados.nome.trim()}`);
  if (dados.bairro === "Retirada na loja") linhas.push("Vou retirar na loja.");
  else linhas.push(`Entrega: ${dados.endereco.trim()} — ${dados.bairro}`);
  linhas.push(`Pagamento: ${dados.pagamento}`);
  if (dados.observacao?.trim()) linhas.push(`Observação: ${dados.observacao.trim()}`);
  return linhas.join("\n");
}

export function linkWhatsApp(mensagem: string, numero: string = LOJA.whatsappNumero): string {
  const digitos = numero.replace(/\D/g, "");
  return `https://wa.me/${digitos}?text=${encodeURIComponent(mensagem)}`;
}

export function podeFecharPedido(carrinho: ItemCarrinho[], dados: DadosCliente, produtos: Produto[] = PRODUTOS): { ok: boolean; erros: string[] } {
  const erros = validarCliente(dados);
  if (carrinho.length === 0) erros.push("Seu carrinho está vazio.");
  const resumo = resumirPedido(carrinho, { bairro: dados.bairro }, produtos);
  if (carrinho.length > 0 && !resumo.atingePedidoMinimo) {
    erros.push(`Pedido mínimo de ${formatarBRL(LOJA.pedidoMinimo)} para entrega.`);
  }
  return { ok: erros.length === 0, erros };
}

// Persistência (serialização pura, testável sem navegador)
export function serializarCarrinho(carrinho: ItemCarrinho[]): string {
  return JSON.stringify(carrinho);
}

export function desserializarCarrinho(json: string | null, produtos: Produto[] = PRODUTOS): ItemCarrinho[] {
  if (!json) return [];
  try {
    const dados = JSON.parse(json) as unknown;
    if (!Array.isArray(dados)) return [];
    return dados
      .filter((i): i is ItemCarrinho => typeof i === "object" && i !== null && typeof (i as ItemCarrinho).produtoId === "string" && typeof (i as ItemCarrinho).quantidade === "number")
      .map((i) => {
        const p = buscarProduto(i.produtoId, produtos);
        return p ? { produtoId: i.produtoId, quantidade: Math.max(0, Math.min(Math.floor(i.quantidade), p.estoque)) } : null;
      })
      .filter((i): i is ItemCarrinho => i !== null && i.quantidade > 0);
  } catch {
    return [];
  }
}

// ---------- Catálogo por lojista ----------

/** Cópia independente do catálogo de demonstração pra conta nova começar. */
export function clonarCatalogoInicial(): Produto[] {
  return PRODUTOS.map((p) => ({ ...p }));
}

export interface NovoProduto {
  nome: string;
  categoria: string;
  preco: number;
  unidade?: string;
  descricao?: string;
  emoji?: string;
  estoque: number;
}

function slug(texto: string): string {
  return normalizarTexto(texto).replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "") || "produto";
}

/** Valida e cria produto do lojista, com id único dentro do catálogo dele. */
export function criarProduto(dados: NovoProduto, existentes: Produto[]): Produto {
  const nome = dados.nome.trim();
  if (nome.length < 2 || nome.length > 80) throw new Error("Nome do produto precisa de 2 a 80 letras.");
  if (!dados.categoria.trim() || dados.categoria.trim().length > 40) throw new Error("Escolhe uma categoria pro produto (máx. 40 letras).");
  if ((dados.descricao?.trim().length ?? 0) > 160) throw new Error("Descrição longa demais (máx. 160 letras).");
  // Teto de sanidade: sem ele, preço gigante estoura o arredondamento
  // (Math.round(1e308 * 100) vira Infinity) e o total da cesta quebra.
  if (!Number.isFinite(dados.preco) || dados.preco <= 0 || dados.preco > 1_000_000)
    throw new Error("Preço precisa ser maior que zero (e até R$ 1.000.000).");
  if (!Number.isFinite(dados.estoque) || dados.estoque < 0 || dados.estoque > 1_000_000)
    throw new Error("Estoque precisa ficar entre 0 e 1.000.000.");
  const base = slug(nome);
  let id = base;
  let n = 2;
  while (existentes.some((p) => p.id === id)) id = `${base}-${n++}`;
  return {
    id,
    nome,
    categoria: dados.categoria.trim(),
    preco: arredondar(dados.preco),
    unidade: dados.unidade?.trim() || "unidade",
    descricao: dados.descricao?.trim() || "Produto da casa.",
    emoji: dados.emoji?.trim() || "🛒",
    estoque: Math.floor(dados.estoque),
    avaliacao: 5.0,
  };
}
