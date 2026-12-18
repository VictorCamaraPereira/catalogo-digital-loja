// Conta do lojista — agora no servidor (banco em Blob privado),
// sincronizando catálogo/cesta/favoritos entre aparelhos.
// Cliente da API do banco (Blob privado no servidor — ver api/banco.ts
// ou lib/banco.ts). Conta, sessão e dados por conta moram no servidor
// e sincronizam entre aparelhos; o navegador só guarda o cookie
// HttpOnly da sessão (nem o JS lê) e, no máximo, preferência/rascunho
// no localStorage.

export interface RespostaApi<T> {
  ok: boolean;
  status: number;
  corpo: T & { erros?: string[] };
}

export async function chamarApi<T>(
  rota: string,
  metodo: string,
  corpo?: unknown,
): Promise<RespostaApi<T>> {
  const resposta = await fetch(`/api/${rota}`, {
    method: metodo,
    credentials: "same-origin",
    headers: corpo === undefined ? undefined : { "Content-Type": "application/json" },
    body: corpo === undefined ? undefined : JSON.stringify(corpo),
  });
  let dados: T & { erros?: string[] };
  try {
    dados = (await resposta.json()) as T & { erros?: string[] };
  } catch {
    dados = { erros: ["Resposta estranha do servidor. Tenta de novo, mano."] } as T & { erros?: string[] };
  }
  return { ok: resposta.ok, status: resposta.status, corpo: dados };
}

const ERRO_REDE = "Sem conexão com o servidor. Confere a internet e tenta de novo, mano.";

/** Dados da conta logada no banco (null = conta nova, ainda sem dados). */
export async function buscarDados<T>(): Promise<T | null> {
  const { ok, corpo } = await chamarApi<{ dados: T | null }>("dados", "GET");
  if (!ok) throw new Error(corpo.erros?.[0] ?? ERRO_REDE);
  return corpo.dados;
}

/** Grava os dados da conta logada no banco (sincroniza entre aparelhos). */
export async function salvarDadosRemotos(dados: unknown): Promise<void> {
  const { ok, corpo } = await chamarApi<{ ok: boolean }>("dados", "PUT", { dados });
  if (!ok) throw new Error(corpo.erros?.[0] ?? ERRO_REDE);
}

// Salvamento com debounce: digitar/mexer não vira uma gravação por
// tecla; flushSalvarDados() garante o envio antes de sair da conta.
let timerSalvar: ReturnType<typeof setTimeout> | null = null;
let dadosPendentes: unknown;
let temPendente = false;
let ultimoErroSalvar: Error | null = null;

export function agendarSalvarDados(dados: unknown): void {
  dadosPendentes = dados;
  temPendente = true;
  if (timerSalvar) clearTimeout(timerSalvar);
  timerSalvar = setTimeout(() => { void flushSalvarDados().catch(() => {}); }, 600);
}

export async function flushSalvarDados(): Promise<void> {
  if (timerSalvar) { clearTimeout(timerSalvar); timerSalvar = null; }
  if (!temPendente) {
    if (ultimoErroSalvar) { const e = ultimoErroSalvar; ultimoErroSalvar = null; throw e; }
    return;
  }
  const dados = dadosPendentes;
  temPendente = false;
  dadosPendentes = undefined;
  try {
    await salvarDadosRemotos(dados);
    ultimoErroSalvar = null;
  } catch (e) {
    ultimoErroSalvar = e instanceof Error ? e : new Error(ERRO_REDE);
    throw ultimoErroSalvar;
  }
}

export interface StorageLike {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
  removeItem(key: string): void;
}

export interface LojistaPublico {
  id: string;
  nome: string;
  email: string;
  nomeLoja: string;
}

export class AuthError extends Error {}

/** chaves antigas (antes das contas) — migradas pro primeiro lojista que entrar */
export const LEGACY_KEYS = {
  carrinho: "catalogo-boa-praca-carrinho",
  favoritos: "catalogo-boa-praca-favoritos",
} as const;

/** Chave legada (pré-banco) por lojista, ex.: catalogo:u:<id>:produtos */
export function chaveUsuario(userId: string, sufixo: string): string {
  return `catalogo:u:${userId}:${sufixo}`;
}

export function normalizarEmail(raw: string): string {
  return raw.trim().toLowerCase();
}

export function validarCadastro(nome: string, email: string, senha: string, nomeLoja: string): void {
  if (nome.trim().length < 2) throw new AuthError("Me fala teu nome (pelo menos 2 letras), vizinho(a).");
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(normalizarEmail(email)))
    throw new AuthError("Esse e-mail tá estranho — confere aí.");
  if (senha.length < 8) throw new AuthError("Senha precisa de pelo menos 8 caracteres.");
  if (nomeLoja.trim().length < 2) throw new AuthError("Qual o nome da tua loja? (pelo menos 2 letras)");
}

async function pedirConta(rota: string, corpo: unknown): Promise<LojistaPublico> {
  let resposta;
  try {
    resposta = await chamarApi<{ usuario: LojistaPublico }>(rota, "POST", corpo);
  } catch {
    throw new AuthError("Sem conexão com o servidor. Confere a internet e tenta de novo, mano.");
  }
  if (!resposta.ok) throw new AuthError(resposta.corpo.erros?.[0] ?? "Não deu pra entrar.");
  return resposta.corpo.usuario;
}

/** Cria a conta do lojista no servidor e já entra logado. */
export async function criarConta(dados: {
  nome: string;
  email: string;
  senha: string;
  nomeLoja: string;
}): Promise<LojistaPublico> {
  validarCadastro(dados.nome, dados.email, dados.senha, dados.nomeLoja);
  return pedirConta("auth/cadastro", {
    nome: dados.nome.trim(),
    email: normalizarEmail(dados.email),
    senha: dados.senha,
    nomeLoja: dados.nomeLoja.trim(),
  });
}

/** Login no servidor. Erro genérico: não entrega se o e-mail existe. */
export async function login(dados: { email: string; senha: string }): Promise<LojistaPublico> {
  return pedirConta("auth/login", { email: normalizarEmail(dados.email), senha: dados.senha });
}

/** Encerra a sessão no servidor (catálogo continua guardado na conta). */
export async function logout(): Promise<void> {
  try { await chamarApi("auth/sair", "POST", {}); } catch { /* sessão expira sozinha */ }
}

/** Lojista da sessão vigente (cookie conferido no servidor), ou null. */
export async function sessaoAtual(): Promise<LojistaPublico | null> {
  try {
    const { ok, corpo } = await chamarApi<{ usuario: LojistaPublico | null }>("auth/eu", "GET");
    return ok ? corpo.usuario : null;
  } catch {
    return null;
  }
}

export interface DadosLegadosCatalogo {
  produtos: string | null;
  carrinho: string | null;
  favoritos: string | null;
}

/**
 * Migração do aparelho: dados legados (localStorage, pré-banco) da
 * conta com este e-mail, pra subir pro banco na primeira entrada.
 * Apaga as chaves legadas de contas/sessão/dados depois de coletar.
 */
export function coletarDadosLegados(storage: StorageLike, email: string): DadosLegadosCatalogo {
  const vazio: DadosLegadosCatalogo = { produtos: null, carrinho: null, favoritos: null };
  try {
    const bruto = storage.getItem("catalogo:contas");
    const contas = bruto ? (JSON.parse(bruto) as unknown) : [];
    let achados = vazio;
    if (Array.isArray(contas)) {
      for (const c of contas as { id?: unknown; email?: unknown }[]) {
        if (typeof c?.id !== "string") continue;
        if (typeof c.email === "string" && normalizarEmail(c.email) === normalizarEmail(email)) {
          achados = {
            produtos: storage.getItem(chaveUsuario(c.id, "produtos")),
            carrinho: storage.getItem(chaveUsuario(c.id, "carrinho")),
            favoritos: storage.getItem(chaveUsuario(c.id, "favoritos")),
          };
        }
        for (const sufixo of ["produtos", "carrinho", "favoritos"]) {
          storage.removeItem(chaveUsuario(c.id, sufixo));
        }
      }
    }
    storage.removeItem("catalogo:contas");
    storage.removeItem("catalogo:sessao");
    // Pré-contas: cesta/favoritos soltos migram pra quem entrar primeiro.
    if (!achados.carrinho) achados.carrinho = storage.getItem(LEGACY_KEYS.carrinho);
    if (!achados.favoritos) achados.favoritos = storage.getItem(LEGACY_KEYS.favoritos);
    storage.removeItem(LEGACY_KEYS.carrinho);
    storage.removeItem(LEGACY_KEYS.favoritos);
    return achados;
  } catch {
    return vazio;
  }
}
