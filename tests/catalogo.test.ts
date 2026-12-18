import { describe, expect, it } from "vitest";
import {
  BAIRROS, LOJA, PRODUTOS, adicionarItem, buscarProduto, categorias, criarProduto,
  definirQuantidade, desserializarCarrinho, economiaPromocoes, ehPromocao,
  filtrarProdutos, formatarBRL, linkWhatsApp, montarMensagemPedido,
  normalizarTexto, percentualDesconto, podeFecharPedido, quantidadeTotal,
  removerItem, resumirPedido, serializarCarrinho, subtotal, validarCliente,
  validarCupom, type DadosCliente, type Produto,
} from "../lib/catalogo";

const arroz = buscarProduto("arroz-5kg") as Produto;
const alface = buscarProduto("alface") as Produto; // estoque 0
const pao = buscarProduto("pao-frances") as Produto;
const clienteOk: DadosCliente = {
  nome: "Maria Exemplo", bairro: "Vila Exemplo",
  endereco: "Rua Teste, 100 — casa azul", pagamento: "Pix", observacao: "",
};

describe("catálogo fictício", () => {
  it("tem produtos com ids únicos e preços positivos", () => {
    expect(new Set(PRODUTOS.map((p) => p.id)).size).toBe(PRODUTOS.length);
    expect(PRODUTOS.every((p) => p.preco > 0)).toBe(true);
    expect(PRODUTOS.length).toBeGreaterThanOrEqual(18);
  });
  it("lista categorias sem repetir", () => {
    const cats = categorias();
    expect(new Set(cats).size).toBe(cats.length);
    expect(cats).toContain("Mercearia");
    expect(cats).toContain("Padaria");
  });
  it("telefone do WhatsApp é fictício (90000-0000)", () => {
    expect(LOJA.whatsappExibicao).toContain("90000-0000");
    expect(LOJA.whatsappNumero).toBe("5511900000000");
  });
});

describe("promoção", () => {
  it("detecta promoção só quando preço antigo é maior", () => {
    expect(ehPromocao(arroz)).toBe(true);
    expect(ehPromocao(pao)).toBe(false);
    expect(ehPromocao({ ...pao, precoAntigo: pao.preco })).toBe(false);
    expect(ehPromocao({ ...pao, precoAntigo: 0.5 })).toBe(false);
  });
  it("calcula percentual de desconto arredondado", () => {
    expect(percentualDesconto(arroz)).toBe(17); // 24,90 de 29,90
    expect(percentualDesconto(pao)).toBe(0);
  });
});

describe("busca e filtros", () => {
  it("normaliza acentos e caixa", () => {
    expect(normalizarTexto("  Açúcar ÇÃ ")).toBe("acucar ca");
  });
  it("busca sem acento encontra produto com acento", () => {
    const r = filtrarProdutos(PRODUTOS, { busca: "acucar" });
    expect(r.map((p) => p.id)).toContain("acucar-1kg");
  });
  it("busca com vários termos exige todos", () => {
    expect(filtrarProdutos(PRODUTOS, { busca: "bolo cenoura" }).map((p) => p.id)).toEqual(["bolo-cenoura"]);
    expect(filtrarProdutos(PRODUTOS, { busca: "bolo arroz" })).toEqual([]);
  });
  it("filtra por categoria e 'Todas' não filtra", () => {
    expect(filtrarProdutos(PRODUTOS, { categoria: "Padaria" }).every((p) => p.categoria === "Padaria")).toBe(true);
    expect(filtrarProdutos(PRODUTOS, { categoria: "Todas" })).toHaveLength(PRODUTOS.length);
    expect(filtrarProdutos(PRODUTOS, { categoria: "Inexistente" })).toEqual([]);
  });
  it("filtra só promoções", () => {
    const r = filtrarProdutos(PRODUTOS, { somentePromocoes: true });
    expect(r.length).toBeGreaterThan(0);
    expect(r.every(ehPromocao)).toBe(true);
  });
  it("filtra só favoritos", () => {
    const r = filtrarProdutos(PRODUTOS, { somenteFavoritos: true, favoritos: ["cafe-500g", "pao-frances"] });
    expect(r.map((p) => p.id).sort()).toEqual(["cafe-500g", "pao-frances"]);
    expect(filtrarProdutos(PRODUTOS, { somenteFavoritos: true, favoritos: [] })).toEqual([]);
  });
  it("ordena por menor e maior preço sem mutar o original", () => {
    const original = [...PRODUTOS];
    const menor = filtrarProdutos(PRODUTOS, { ordenacao: "menor-preco" });
    expect(menor[0].preco).toBeLessThanOrEqual(menor[1].preco);
    const maior = filtrarProdutos(PRODUTOS, { ordenacao: "maior-preco" });
    expect(maior[0].preco).toBeGreaterThanOrEqual(maior[1].preco);
    expect(PRODUTOS).toEqual(original);
  });
  it("ordena por nome e avaliação", () => {
    const porNome = filtrarProdutos(PRODUTOS, { ordenacao: "nome" });
    expect(porNome[0].nome.localeCompare(porNome[1].nome, "pt-BR")).toBeLessThanOrEqual(0);
    const porNota = filtrarProdutos(PRODUTOS, { ordenacao: "avaliacao" });
    expect(porNota[0].avaliacao).toBe(5);
  });
  it("combina busca + categoria + promoção", () => {
    const r = filtrarProdutos(PRODUTOS, { busca: "queijo", categoria: "Frios e laticínios", somentePromocoes: true });
    expect(r.map((p) => p.id)).toEqual(["queijo-minas"]);
  });
});

describe("carrinho", () => {
  it("adiciona, soma quantidade e respeita estoque", () => {
    let c = adicionarItem([], arroz);
    c = adicionarItem(c, arroz, 2);
    expect(c).toEqual([{ produtoId: "arroz-5kg", quantidade: 3 }]);
    const cheio = adicionarItem([], { ...pao, estoque: 2 }, 10);
    expect(cheio[0].quantidade).toBe(2);
  });
  it("não adiciona produto esgotado nem quantidade inválida", () => {
    expect(adicionarItem([], alface)).toEqual([]);
    expect(adicionarItem([], arroz, 0)).toEqual([]);
    expect(adicionarItem([], arroz, -3)).toEqual([]);
  });
  it("define quantidade, remove ao zerar e limita ao estoque", () => {
    let c = adicionarItem([], arroz);
    c = definirQuantidade(c, arroz, 5);
    expect(c[0].quantidade).toBe(5);
    c = definirQuantidade(c, arroz, 9999);
    expect(c[0].quantidade).toBe(arroz.estoque);
    c = definirQuantidade(c, arroz, 0);
    expect(c).toEqual([]);
  });
  it("remove item e conta total de unidades", () => {
    let c = adicionarItem(adicionarItem([], arroz, 2), pao, 6);
    expect(quantidadeTotal(c)).toBe(8);
    c = removerItem(c, "arroz-5kg");
    expect(c).toEqual([{ produtoId: "pao-frances", quantidade: 6 }]);
    expect(removerItem(c, "nao-existe")).toEqual(c);
  });
  it("não muta o carrinho original", () => {
    const original = adicionarItem([], arroz);
    adicionarItem(original, pao);
    expect(original).toHaveLength(1);
  });
  it("subtotal e economia das promoções", () => {
    const c = adicionarItem(adicionarItem([], arroz, 2), pao, 10);
    expect(subtotal(c)).toBe(61.8); // 2×24,90 + 10×1,20
    expect(economiaPromocoes(c)).toBe(10); // 2×(29,90−24,90)
    expect(subtotal([])).toBe(0);
    expect(subtotal([{ produtoId: "fantasma", quantidade: 3 }])).toBe(0);
  });
});

describe("cupom, frete e resumo", () => {
  it("valida cupons conhecidos ignorando caixa/espaço", () => {
    expect(validarCupom(" bemvindo10 ")).toMatchObject({ valido: true, descontoPercentual: 10 });
    expect(validarCupom("FAMILIA15").descontoPercentual).toBe(15);
    expect(validarCupom("XPTO").valido).toBe(false);
    expect(validarCupom("").valido).toBe(false);
  });
  it("aplica frete do bairro e desconto do cupom", () => {
    const c = adicionarItem([], arroz, 2); // 49,80
    const r = resumirPedido(c, { bairro: "Vila Exemplo", cupom: "BEMVINDO10" });
    expect(r.subtotal).toBe(49.8);
    expect(r.descontoCupom).toBe(4.98);
    expect(r.frete).toBe(4.9);
    expect(r.total).toBe(49.72);
  });
  it("frete grátis acima do limite, calculado após o cupom", () => {
    const c = adicionarItem([], arroz, 4); // 99,60
    expect(resumirPedido(c, { bairro: "Vila Exemplo" })).toMatchObject({ frete: 0, freteGratis: true });
    const comCupom = resumirPedido(adicionarItem([], arroz, 3), { bairro: "Vila Exemplo", cupom: "FAMILIA15" });
    expect(comCupom.subtotal).toBe(74.7);
    expect(comCupom.freteGratis).toBe(false); // 74,70 − 15% < 80
  });
  it("retirada na loja tem frete zero e dispensa pedido mínimo", () => {
    const r = resumirPedido(adicionarItem([], pao, 2), { bairro: "Retirada na loja" });
    expect(r.frete).toBe(0);
    expect(r.atingePedidoMinimo).toBe(true);
  });
  it("pedido mínimo e falta para frete grátis", () => {
    const r = resumirPedido(adicionarItem([], pao, 2), { bairro: "Vila Exemplo" });
    expect(r.atingePedidoMinimo).toBe(false);
    expect(r.faltaParaFreteGratis).toBe(77.6);
  });
  it("carrinho vazio zera tudo e bairro desconhecido não cobra frete", () => {
    expect(resumirPedido([], { bairro: "Vila Exemplo" })).toMatchObject({ subtotal: 0, frete: 0, total: 0, itens: 0 });
    expect(resumirPedido(adicionarItem([], arroz), { bairro: "Bairro Inventado" }).frete).toBe(0);
  });
  it("todos os bairros têm frete e prazo coerentes", () => {
    expect(BAIRROS.every((b) => b.frete >= 0 && b.prazoMin > 0)).toBe(true);
  });
});

describe("cliente e fechamento", () => {
  it("aceita cliente válido", () => {
    expect(validarCliente(clienteOk)).toEqual([]);
  });
  it("aponta cada erro de validação", () => {
    const erros = validarCliente({ nome: " ", bairro: "Nárnia", endereco: "x", pagamento: "Cheque" });
    expect(erros).toHaveLength(4);
  });
  it("retirada na loja não exige endereço", () => {
    expect(validarCliente({ ...clienteOk, bairro: "Retirada na loja", endereco: "" })).toEqual([]);
  });
  it("podeFecharPedido exige carrinho e pedido mínimo", () => {
    expect(podeFecharPedido([], clienteOk).ok).toBe(false);
    expect(podeFecharPedido(adicionarItem([], pao, 2), clienteOk).erros.join(" ")).toContain("Pedido mínimo");
    expect(podeFecharPedido(adicionarItem([], arroz), clienteOk)).toEqual({ ok: true, erros: [] });
  });
});

describe("mensagem e link do WhatsApp", () => {
  const carrinho = adicionarItem(adicionarItem([], arroz, 2), pao, 6);
  it("monta mensagem completa com itens, total e dados", () => {
    const msg = montarMensagemPedido(carrinho, { ...clienteOk, observacao: "Troco pra R$ 100" }, { cupom: "BEMVINDO10" });
    expect(msg).toContain("2x Arroz branco tipo 1 — 5 kg");
    expect(msg).toContain("6x Pão francês — unidade");
    expect(msg).toContain("Desconto do cupom BEMVINDO10");
    expect(msg).toContain("*Total:");
    expect(msg).toContain("Maria Exemplo");
    expect(msg).toContain("Rua Teste, 100");
    expect(msg).toContain("Pagamento: Pix");
    expect(msg).toContain("Observação: Troco pra R$ 100");
  });
  it("mensagem de retirada não pede endereço e sem cupom não mostra desconto", () => {
    const msg = montarMensagemPedido(carrinho, { ...clienteOk, bairro: "Retirada na loja", endereco: "" });
    expect(msg).toContain("Vou retirar na loja.");
    expect(msg).not.toContain("Desconto do cupom");
  });
  it("ignora item fantasma na mensagem", () => {
    const msg = montarMensagemPedido([{ produtoId: "fantasma", quantidade: 1 }], clienteOk);
    expect(msg).not.toContain("fantasma");
  });
  it("link wa.me codifica a mensagem e limpa o número", () => {
    const link = linkWhatsApp("Olá! Quero pão & café", "+55 (11) 90000-0000");
    expect(link.startsWith("https://wa.me/5511900000000?text=")).toBe(true);
    expect(decodeURIComponent(link.split("text=")[1])).toBe("Olá! Quero pão & café");
  });
  it("formata moeda em pt-BR", () => {
    expect(formatarBRL(24.9)).toContain("24,90");
    expect(formatarBRL(0)).toContain("0,00");
  });
});

describe("persistência do carrinho", () => {
  it("serializa e desserializa ida e volta", () => {
    const c = adicionarItem(adicionarItem([], arroz, 2), pao, 3);
    expect(desserializarCarrinho(serializarCarrinho(c))).toEqual(c);
  });
  it("descarta lixo, produto inexistente e limita ao estoque", () => {
    expect(desserializarCarrinho(null)).toEqual([]);
    expect(desserializarCarrinho("não é json")).toEqual([]);
    expect(desserializarCarrinho('{"a":1}')).toEqual([]);
    expect(desserializarCarrinho(JSON.stringify([
      { produtoId: "fantasma", quantidade: 2 },
      { produtoId: "pao-frances", quantidade: 99999 },
      { produtoId: "arroz-5kg", quantidade: -1 },
      { produtoId: "cafe-500g", quantidade: 2.7 },
      "lixo",
    ]))).toEqual([
      { produtoId: "pao-frances", quantidade: pao.estoque },
      { produtoId: "cafe-500g", quantidade: 2 },
    ]);
  });
});

describe("regressões QA 18/12 (entradas quebradas)", () => {
  it("quantidade fracionada/infinita não entra na cesta", () => {
    expect(adicionarItem([], arroz, 1.5)).toEqual([{ produtoId: "arroz-5kg", quantidade: 1 }]);
    expect(adicionarItem([], arroz, Number.POSITIVE_INFINITY)).toEqual([]);
    expect(definirQuantidade([], arroz, 2.7)).toEqual([{ produtoId: "arroz-5kg", quantidade: 2 }]);
    expect(definirQuantidade([{ produtoId: "arroz-5kg", quantidade: 1 }], arroz, Number.NaN)).toEqual([]);
  });
  it("preço/estoque gigantes são recusados (não viram Infinity)", () => {
    expect(() => criarProduto({ nome: "Xis", categoria: "C", preco: 1e308, estoque: 1 }, [])).toThrow();
    expect(() => criarProduto({ nome: "Xis", categoria: "C", preco: 10, estoque: 1e308 }, [])).toThrow();
  });
});
