// Conta do lojista — local, sem servidor e sem serviço pago (Next só no front).
// Senha nunca em texto puro: PBKDF2-HMAC-SHA256 (WebCrypto) com salt por conta.
// Cada lojista tem catálogo, cesta e favoritos em chaves próprias do
// localStorage (catalogo:u:<id>:...): a vitrine de um não aparece na do outro.
//
// Limitação honesta: auth local de portfólio — quem acessa o navegador lê o
// localStorage. Produção de verdade pede backend (igual ao chat-tempo-real).

export interface StorageLike {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
  removeItem(key: string): void;
}

export interface ContaLojista {
  id: string;
  nome: string;
  email: string;
  nomeLoja: string;
  salt: string; // hex
  hash: string; // hex (PBKDF2) — a senha nunca é persistida
  iterations: number;
  criadoEm: string;
}

export interface LojistaPublico {
  id: string;
  nome: string;
  email: string;
  nomeLoja: string;
}

interface Sessao {
  token: string;
  userId: string;
  expiraEm: number;
}

export class AuthError extends Error {}

const CONTAS_KEY = "catalogo:contas";
const SESSAO_KEY = "catalogo:sessao";
export const ITERATIONS = 100_000;
export const SESSAO_DIAS = 7;
/** chaves antigas (antes das contas) — migradas pro primeiro lojista que entrar */
export const LEGACY_KEYS = {
  carrinho: "catalogo-boa-praca-carrinho",
  favoritos: "catalogo-boa-praca-favoritos",
} as const;

/** Chave isolada por lojista, ex.: catalogo:u:<id>:produtos */
export function chaveUsuario(userId: string, sufixo: string): string {
  return `catalogo:u:${userId}:${sufixo}`;
}

function bytesParaHex(bytes: Uint8Array): string {
  return [...bytes].map((b) => b.toString(16).padStart(2, "0")).join("");
}

function hexParaBytes(hex: string): Uint8Array {
  const out = new Uint8Array(hex.length / 2);
  for (let i = 0; i < out.length; i++) out[i] = parseInt(hex.slice(i * 2, i * 2 + 2), 16);
  return out;
}

function aleatorioHex(bytes: number): string {
  return bytesParaHex(crypto.getRandomValues(new Uint8Array(bytes)));
}

async function derivarHash(senha: string, saltHex: string, iterations: number): Promise<string> {
  const material = await crypto.subtle.importKey(
    "raw", new TextEncoder().encode(senha), "PBKDF2", false, ["deriveBits"],
  );
  const bits = await crypto.subtle.deriveBits(
    { name: "PBKDF2", hash: "SHA-256", salt: hexParaBytes(saltHex) as BufferSource, iterations },
    material, 256,
  );
  return bytesParaHex(new Uint8Array(bits));
}

export function comparacaoSegura(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return diff === 0;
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

function lerContas(storage: StorageLike): ContaLojista[] {
  try {
    const raw = storage.getItem(CONTAS_KEY);
    const dados = raw ? (JSON.parse(raw) as unknown) : [];
    return Array.isArray(dados) ? (dados as ContaLojista[]) : [];
  } catch {
    return [];
  }
}

function publico(conta: ContaLojista): LojistaPublico {
  return { id: conta.id, nome: conta.nome, email: conta.email, nomeLoja: conta.nomeLoja };
}

function abrirSessao(storage: StorageLike, userId: string): void {
  const sessao: Sessao = {
    token: aleatorioHex(32),
    userId,
    expiraEm: Date.now() + SESSAO_DIAS * 24 * 60 * 60 * 1000,
  };
  storage.setItem(SESSAO_KEY, JSON.stringify(sessao));
}

/** Cesta/favoritos antigos (sem conta) vão pro primeiro lojista; depois somem. */
export function migrarDadosLegados(storage: StorageLike, userId: string): boolean {
  let migrou = false;
  for (const [sufixo, chaveAntiga] of Object.entries(LEGACY_KEYS)) {
    const antigo = storage.getItem(chaveAntiga);
    if (antigo === null) continue;
    const destino = chaveUsuario(userId, sufixo);
    if (storage.getItem(destino) === null) {
      storage.setItem(destino, antigo);
      migrou = true;
    }
    storage.removeItem(chaveAntiga);
  }
  return migrou;
}

export async function criarConta(
  storage: StorageLike,
  dados: { nome: string; email: string; senha: string; nomeLoja: string },
  iterations = ITERATIONS,
): Promise<LojistaPublico> {
  validarCadastro(dados.nome, dados.email, dados.senha, dados.nomeLoja);
  const email = normalizarEmail(dados.email);
  const contas = lerContas(storage);
  if (contas.some((c) => c.email === email))
    throw new AuthError("Já tem conta com esse e-mail. Faz login, vizinho(a).");
  const salt = aleatorioHex(16);
  const conta: ContaLojista = {
    id: aleatorioHex(8),
    nome: dados.nome.trim(),
    email,
    nomeLoja: dados.nomeLoja.trim(),
    salt,
    hash: await derivarHash(dados.senha, salt, iterations),
    iterations,
    criadoEm: new Date().toISOString(),
  };
  contas.push(conta);
  storage.setItem(CONTAS_KEY, JSON.stringify(contas));
  migrarDadosLegados(storage, conta.id);
  abrirSessao(storage, conta.id);
  return publico(conta);
}

export async function login(
  storage: StorageLike,
  dados: { email: string; senha: string },
): Promise<LojistaPublico> {
  const conta = lerContas(storage).find((c) => c.email === normalizarEmail(dados.email));
  if (!conta) throw new AuthError("E-mail ou senha não conferem.");
  const hash = await derivarHash(dados.senha, conta.salt, conta.iterations);
  if (!comparacaoSegura(hash, conta.hash)) throw new AuthError("E-mail ou senha não conferem.");
  migrarDadosLegados(storage, conta.id);
  abrirSessao(storage, conta.id);
  return publico(conta);
}

export function logout(storage: StorageLike): void {
  storage.removeItem(SESSAO_KEY);
}

export function sessaoAtual(storage: StorageLike, agora = Date.now()): LojistaPublico | null {
  try {
    const raw = storage.getItem(SESSAO_KEY);
    if (!raw) return null;
    const sessao = JSON.parse(raw) as Sessao;
    if (!sessao.token || sessao.expiraEm <= agora) {
      storage.removeItem(SESSAO_KEY);
      return null;
    }
    const conta = lerContas(storage).find((c) => c.id === sessao.userId);
    return conta ? publico(conta) : null;
  } catch {
    return null;
  }
}
