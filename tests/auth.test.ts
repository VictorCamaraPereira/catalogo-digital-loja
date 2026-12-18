import { describe, expect, it } from "vitest";
import {
  AuthError, buscarDados, chaveUsuario, coletarDadosLegados, criarConta,
  login, logout, salvarDadosRemotos, sessaoAtual, type StorageLike,
} from "../lib/auth";
import {
  clonarCatalogoInicial, criarProduto, montarMensagemPedido,
} from "../lib/catalogo";

// API de mentirinha fiel: o fetch do cliente cai direto no núcleo do
// banco (mesmo código da Vercel) com backend em memória e jar de
// cookie — dá pra simular cold start e troca de aparelho.
import { CONFIG_BANCO, criarBanco, type BackendBanco, type EstadoBanco } from "../lib/banco";

class BackendMemoria implements BackendBanco {
  nome = "memoria";
  persistente = true;
  documento: string | null = null;
  seq = 0;
  async carregar() {
    return this.documento === null
      ? null
      : { estado: JSON.parse(this.documento) as EstadoBanco, etag: `etag-${this.seq}` };
  }
  async salvar(estado: EstadoBanco) {
    this.documento = JSON.stringify(estado);
    this.seq++;
  }
}

function instalarApi() {
  const backend = new BackendMemoria();
  const banco = criarBanco(CONFIG_BANCO, backend);
  let cookie = "";
  globalThis.fetch = (async (url: string, init?: RequestInit) => {
    const resposta = await banco.processar({
      metodo: init?.method ?? "GET",
      rota: String(url).replace(/^\/api\//, ""),
      corpo: init?.body ? JSON.parse(String(init.body)) : undefined,
      cookie: cookie || null,
    });
    if (resposta.setCookie) {
      cookie = resposta.setCookie.includes("Max-Age=0") ? "" : resposta.setCookie.split(";")[0];
    }
    return {
      ok: resposta.status >= 200 && resposta.status < 300,
      status: resposta.status,
      json: async () => resposta.corpo,
    } as Response;
  }) as typeof fetch;
  return { backend, trocarAparelho: () => { cookie = ""; } };
}

const victor = { nome: "Victor", email: "Victor@Exemplo.com", senha: "senha-forte-1", nomeLoja: "Mercadinho do Victor" };
const ana = { nome: "Ana", email: "ana@exemplo.com", senha: "outra-senha-2", nomeLoja: "Padaria da Ana" };

describe("conta do lojista (servidor)", () => {
  it("cria conta com nome da loja, abre sessão e normaliza e-mail", async () => {
    instalarApi();
    const user = await criarConta(victor);
    expect(user.nomeLoja).toBe("Mercadinho do Victor");
    expect(user.email).toBe("victor@exemplo.com");
    expect((await sessaoAtual())?.id).toBe(user.id);
  });

  it("senha nunca em texto puro no banco: só salt + hash, salt por conta", async () => {
    const { backend } = instalarApi();
    await criarConta(victor);
    await criarConta({ ...ana, senha: victor.senha });
    expect(backend.documento).not.toContain(victor.senha);
    const estado = JSON.parse(backend.documento!) as EstadoBanco;
    expect(estado.usuarios[0].salt).not.toBe(estado.usuarios[1].salt);
    expect(estado.usuarios[0].hash).not.toBe(estado.usuarios[1].hash);
  });

  it("recusa duplicado, e-mail inválido, senha curta e loja sem nome", async () => {
    instalarApi();
    await criarConta(victor);
    await expect(criarConta(victor)).rejects.toThrow(AuthError);
    await expect(criarConta({ ...ana, email: "sem-arroba" })).rejects.toThrow(AuthError);
    await expect(criarConta({ ...ana, senha: "curta" })).rejects.toThrow(AuthError);
    await expect(criarConta({ ...ana, nomeLoja: "x" })).rejects.toThrow(AuthError);
  });

  it("login em outro aparelho vê o mesmo catálogo; errado e inexistente, mesmo erro", async () => {
    const { trocarAparelho } = instalarApi();
    await criarConta(victor);
    await salvarDadosRemotos({ produtos: [{ id: "p1", nome: "Arroz" }], carrinho: "[]", favoritos: ["p1"] });
    await logout();
    expect(await sessaoAtual()).toBeNull();
    trocarAparelho();
    await expect(login({ email: victor.email, senha: "senha-errada-1" })).rejects.toThrow("E-mail ou senha não conferem.");
    await expect(login({ email: "ninguem@exemplo.com", senha: "senha-errada-1" })).rejects.toThrow("E-mail ou senha não conferem.");
    await login({ email: victor.email, senha: victor.senha });
    expect(await buscarDados()).toEqual({ produtos: [{ id: "p1", nome: "Arroz" }], carrinho: "[]", favoritos: ["p1"] });
  });

  it("catálogo de um lojista não aparece no do outro", async () => {
    instalarApi();
    await criarConta(victor);
    await salvarDadosRemotos({ produtos: [{ id: "p1" }], carrinho: "[]", favoritos: [] });
    await logout();
    await criarConta(ana);
    expect(await buscarDados()).toBeNull();
  });

  it("migra legado deste aparelho (conta + pré-contas) e apaga as chaves", () => {
    const mapa = new Map<string, string>([
      ["catalogo:contas", JSON.stringify([{ id: "velho1", email: "victor@exemplo.com" }])],
      ["catalogo:sessao", "{}"],
      [chaveUsuario("velho1", "produtos"), '[{"id":"p1"}]'],
      ["catalogo-boa-praca-favoritos", '["p1"]'],
    ]);
    const storage: StorageLike = {
      getItem: (k) => mapa.get(k) ?? null,
      setItem: (k, v) => void mapa.set(k, v),
      removeItem: (k) => void mapa.delete(k),
    };
    const legado = coletarDadosLegados(storage, "Victor@Exemplo.com");
    expect(legado.produtos).toBe('[{"id":"p1"}]');
    expect(legado.favoritos).toBe('["p1"]');
    expect(mapa.size).toBe(0);
  });
});

describe("catálogo (domínio)", () => {
  it("clonarCatalogoInicial não compartilha objetos com o original", () => {
    const copia = clonarCatalogoInicial();
    copia[0].nome = "Mudou";
    expect(clonarCatalogoInicial()[0].nome).not.toBe("Mudou");
  });

  it("criarProduto valida e gera id único", () => {
    const base = clonarCatalogoInicial();
    const novo = criarProduto(
      { nome: "Café torrado", categoria: "Mercearia", preco: 18.9, estoque: 5, emoji: "☕", descricao: "Pacote 500g" },
      base,
    );
    expect(base.some((p) => p.id === novo.id)).toBe(false);
  });

  it("mensagem do pedido sai no nome da loja do lojista logado", () => {
    const produtos = clonarCatalogoInicial();
    const mensagem = montarMensagemPedido(
      [{ produtoId: produtos[0].id, quantidade: 1 }],
      { nome: "Cliente", bairro: "Centro", endereco: "Rua A, 1", pagamento: "Pix", observacao: "" },
      { nomeLoja: "Mercadinho do Victor" },
      produtos,
    );
    expect(mensagem).toContain("Mercadinho do Victor");
  });
});
