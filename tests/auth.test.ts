import { describe, expect, it } from "vitest";
import {
  AuthError, LEGACY_KEYS, chaveUsuario, criarConta, login, logout, sessaoAtual,
  type StorageLike,
} from "../lib/auth";
import {
  PRODUTOS, clonarCatalogoInicial, criarProduto, montarMensagemPedido,
} from "../lib/catalogo";

const FAST = 1_000; // produção usa 100 mil iterações

function storageFake(): StorageLike & { dump: () => string } {
  const map = new Map<string, string>();
  return {
    getItem: (k) => map.get(k) ?? null,
    setItem: (k, v) => void map.set(k, v),
    removeItem: (k) => void map.delete(k),
    dump: () => [...map.entries()].map(([k, v]) => `${k}=${v}`).join("\n"),
  };
}

const victor = { nome: "Victor", email: "Victor@Exemplo.com", senha: "senha-forte-1", nomeLoja: "Mercadinho do Victor" };
const ana = { nome: "Ana", email: "ana@exemplo.com", senha: "outra-senha-2", nomeLoja: "Padaria da Ana" };

describe("conta do lojista", () => {
  it("cria conta com nome da loja, abre sessão e normaliza e-mail", async () => {
    const s = storageFake();
    const user = await criarConta(s, victor, FAST);
    expect(user.nomeLoja).toBe("Mercadinho do Victor");
    expect(user.email).toBe("victor@exemplo.com");
    expect(sessaoAtual(s)?.id).toBe(user.id);
  });

  it("senha nunca em texto puro: só salt + hash PBKDF2, salt por conta", async () => {
    const s = storageFake();
    await criarConta(s, { ...victor, senha: "mesma-senha-123" }, FAST);
    await criarConta(s, { ...ana, senha: "mesma-senha-123" }, FAST);
    expect(s.dump()).not.toContain("mesma-senha-123");
    const contas = JSON.parse(s.getItem("catalogo:contas")!);
    expect(contas[0].salt).toMatch(/^[0-9a-f]{32}$/);
    expect(contas[0].hash).toMatch(/^[0-9a-f]{64}$/);
    expect(contas[0].hash).not.toBe(contas[1].hash);
  });

  it("recusa duplicado, e-mail inválido, senha curta e loja sem nome", async () => {
    const s = storageFake();
    await criarConta(s, victor, FAST);
    await expect(criarConta(s, { ...ana, email: "VICTOR@exemplo.com" }, FAST)).rejects.toThrow(AuthError);
    await expect(criarConta(s, { ...ana, email: "quebrado" }, FAST)).rejects.toThrow(/e-mail/);
    await expect(criarConta(s, { ...ana, senha: "curta" }, FAST)).rejects.toThrow(/8 caracteres/);
    await expect(criarConta(s, { ...ana, nomeLoja: " " }, FAST)).rejects.toThrow(/loja/);
  });

  it("login certo entra; errado e inexistente dão o mesmo erro; logout encerra", async () => {
    const s = storageFake();
    const criado = await criarConta(s, victor, FAST);
    logout(s);
    expect(sessaoAtual(s)).toBeNull();
    expect((await login(s, { email: "victor@exemplo.com", senha: "senha-forte-1" })).id).toBe(criado.id);
    logout(s);
    await expect(login(s, { email: "victor@exemplo.com", senha: "senha-errada-9" }))
      .rejects.toThrow("E-mail ou senha não conferem.");
    await expect(login(s, { email: "ninguem@exemplo.com", senha: "senha-forte-1" }))
      .rejects.toThrow("E-mail ou senha não conferem.");
  });

  it("sessão expirada não vale", async () => {
    const s = storageFake();
    await criarConta(s, victor, FAST);
    expect(sessaoAtual(s, Date.now() + 8 * 24 * 60 * 60 * 1000)).toBeNull();
  });
});

describe("catálogo isolado por lojista", () => {
  it("produto criado por um lojista não aparece no catálogo do outro", async () => {
    const s = storageFake();
    const a = await criarConta(s, victor, FAST);
    const catalogoA = [...clonarCatalogoInicial()];
    catalogoA.push(criarProduto(
      { nome: "Coxinha da casa", categoria: "Padaria", preco: 6.5, estoque: 30 }, catalogoA));
    s.setItem(chaveUsuario(a.id, "produtos"), JSON.stringify(catalogoA));
    s.setItem(chaveUsuario(a.id, "carrinho"), JSON.stringify([{ produtoId: "coxinha-da-casa", quantidade: 2 }]));
    logout(s);

    const b = await criarConta(s, ana, FAST);
    // conta nova: nenhum dado do outro lojista nas chaves dela
    expect(s.getItem(chaveUsuario(b.id, "produtos"))).toBeNull();
    expect(s.getItem(chaveUsuario(b.id, "carrinho"))).toBeNull();
    const catalogoB = clonarCatalogoInicial();
    expect(catalogoB.some((p) => p.id === "coxinha-da-casa")).toBe(false);
    expect(catalogoB).toHaveLength(PRODUTOS.length);

    // e o do Victor continua lá, intacto
    const salvoA = JSON.parse(s.getItem(chaveUsuario(a.id, "produtos"))!);
    expect(salvoA.some((p: { id: string }) => p.id === "coxinha-da-casa")).toBe(true);
  });

  it("clonarCatalogoInicial não compartilha objetos com o original", () => {
    const copia = clonarCatalogoInicial();
    copia[0].preco = 999;
    expect(PRODUTOS[0].preco).not.toBe(999);
  });

  it("criarProduto valida e gera id único", () => {
    const existentes = clonarCatalogoInicial();
    const p = criarProduto({ nome: "Arroz branco tipo 1 — 5 kg", categoria: "Mercearia", preco: 10, estoque: 5 }, existentes);
    expect(p.id).not.toBe("arroz-5kg");
    expect(existentes.some((e) => e.id === p.id)).toBe(false);
    expect(() => criarProduto({ nome: "X", categoria: "Padaria", preco: 1, estoque: 1 }, existentes)).toThrow();
    expect(() => criarProduto({ nome: "Bolo", categoria: "Padaria", preco: 0, estoque: 1 }, existentes)).toThrow(/Preço/);
    expect(() => criarProduto({ nome: "Bolo", categoria: "Padaria", preco: 1, estoque: -1 }, existentes)).toThrow(/Estoque/);
  });

  it("cesta/favoritos legados migram só pro primeiro lojista", async () => {
    const s = storageFake();
    s.setItem(LEGACY_KEYS.carrinho, JSON.stringify([{ produtoId: "arroz-5kg", quantidade: 1 }]));
    const a = await criarConta(s, victor, FAST);
    expect(s.getItem(chaveUsuario(a.id, "carrinho"))).toContain("arroz-5kg");
    expect(s.getItem(LEGACY_KEYS.carrinho)).toBeNull();
    logout(s);
    const b = await criarConta(s, ana, FAST);
    expect(s.getItem(chaveUsuario(b.id, "carrinho"))).toBeNull();
  });

  it("mensagem do pedido sai no nome da loja do lojista logado", () => {
    const msg = montarMensagemPedido(
      [{ produtoId: "pao-frances", quantidade: 4 }],
      { nome: "Maria", bairro: "Retirada na loja", endereco: "", pagamento: "Pix" },
      { nomeLoja: "Padaria da Ana" },
    );
    expect(msg).toContain("Olá, Padaria da Ana!");
  });
});
