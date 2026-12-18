"use client";

import { useEffect, useMemo, useState } from "react";
import {
  BAIRROS, FORMAS_PAGAMENTO, LOJA, adicionarItem, categorias,
  clonarCatalogoInicial, criarProduto, definirQuantidade, desserializarCarrinho,
  economiaPromocoes, ehPromocao, filtrarProdutos, formatarBRL, linkWhatsApp,
  montarMensagemPedido, percentualDesconto, podeFecharPedido, removerItem,
  resumirPedido, serializarCarrinho, validarCupom,
  type DadosCliente, type ItemCarrinho, type Ordenacao, type Produto,
} from "@/lib/catalogo";
import {
  AuthError, agendarSalvarDados, buscarDados, coletarDadosLegados,
  criarConta, flushSalvarDados, login, logout, sessaoAtual,
  type LojistaPublico,
} from "@/lib/auth";

export default function Pagina() {
  const [lojista, setLojista] = useState<LojistaPublico | null>(null);
  const [conferiuSessao, setConferiuSessao] = useState(false);
  useEffect(() => {
    sessaoAtual()
      .then((l) => { if (l) setLojista(l); })
      .finally(() => setConferiuSessao(true));
  }, []);
  if (!conferiuSessao) return <main><p className="carregando">Abrindo a loja… 🛒</p></main>;
  if (!lojista) return <TelaConta onEntrar={setLojista} />;
  return (
    <Vitrine
      key={lojista.id}
      lojista={lojista}
      onSair={() => { void (async () => { try { await flushSalvarDados(); } catch { /* sai mesmo assim */ } await logout(); setLojista(null); })(); }}
    />
  );
}

function TelaConta({ onEntrar }: { onEntrar: (l: LojistaPublico) => void }) {
  const [modo, setModo] = useState<"login" | "criar">("login");
  const [nome, setNome] = useState("");
  const [nomeLoja, setNomeLoja] = useState("");
  const [email, setEmail] = useState("");
  const [senha, setSenha] = useState("");
  const [erro, setErro] = useState("");
  const [enviando, setEnviando] = useState(false);

  async function enviar(e: React.FormEvent) {
    e.preventDefault();
    setErro("");
    setEnviando(true);
    try {
      onEntrar(modo === "criar"
        ? await criarConta({ nome, email, senha, nomeLoja })
        : await login({ email, senha }));
    } catch (err) {
      setErro(err instanceof AuthError ? err.message : "Deu ruim aqui, tenta de novo.");
    } finally {
      setEnviando(false);
    }
  }

  return (
    <main>
      <div className="faixa-topo">
        <span>🛵 Catálogo digital da tua loja, com a tua conta</span>
        <span className="faixa-horario">{LOJA.horario}</span>
      </div>
      <header className="letreiro">
        <div className="letreiro-interno">
          <p className="letreiro-desde">ÁREA DO LOJISTA · DEMONSTRAÇÃO</p>
          <h1>{LOJA.nome}</h1>
          <p className="letreiro-slogan">Cada lojista com seu catálogo — entra ou cria tua conta</p>
        </div>
      </header>
      <form className="conta-card" onSubmit={enviar}>
        <div className="conta-abas" role="tablist" aria-label="Entrar ou criar conta">
          <button type="button" className={modo === "login" ? "conta-aba ativa" : "conta-aba"}
            onClick={() => { setModo("login"); setErro(""); }}>Entrar</button>
          <button type="button" className={modo === "criar" ? "conta-aba ativa" : "conta-aba"}
            onClick={() => { setModo("criar"); setErro(""); }}>Criar conta</button>
        </div>
        {modo === "criar" && (
          <>
            <label>Teu nome
              <input value={nome} onChange={(e) => setNome(e.target.value)} placeholder="Ex.: Victor" autoComplete="name" required />
            </label>
            <label>Nome da tua loja
              <input value={nomeLoja} onChange={(e) => setNomeLoja(e.target.value)} placeholder="Ex.: Mercadinho do Victor" required />
            </label>
          </>
        )}
        <label>E-mail
          <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="voce@exemplo.com" autoComplete="email" required />
        </label>
        <label>Senha
          <input type="password" value={senha} onChange={(e) => setSenha(e.target.value)}
            placeholder={modo === "criar" ? "Pelo menos 8 caracteres" : "Tua senha"}
            autoComplete={modo === "criar" ? "new-password" : "current-password"} required />
        </label>
        {erro && <p className="conta-erro" role="alert">⚠️ {erro}</p>}
        <button type="submit" className="botao-adicionar" disabled={enviando}>
          {enviando ? "Um segundinho…" : modo === "criar" ? "Criar minha conta de lojista" : "Entrar na minha loja"}
        </button>
        <p className="nota-demo">🔒 Conta no servidor: senha só como hash com salt, e teu catálogo, cesta e favoritos sincronizam entre celular e PC, isolados na tua conta.</p>
      </form>
      <footer>
        <p>Catálogo digital de demonstração (Next.js + TypeScript) · contas e catálogos por lojista, sincronizados entre aparelhos.</p>
      </footer>
    </main>
  );
}

interface DadosCatalogo {
  produtos: Produto[];
  carrinho: string; // serializado (mesmo formato de antes)
  favoritos: string[];
}

function Vitrine({ lojista, onSair }: { lojista: LojistaPublico; onSair: () => void }) {
  const [produtos, setProdutos] = useState<Produto[]>([]);
  const [carregou, setCarregou] = useState(false);
  const [busca, setBusca] = useState("");
  const [categoria, setCategoria] = useState("Todas");
  const [somentePromocoes, setSomentePromocoes] = useState(false);
  const [somenteFavoritos, setSomenteFavoritos] = useState(false);
  const [ordenacao, setOrdenacao] = useState<Ordenacao>("relevancia");
  const [carrinho, setCarrinho] = useState<ItemCarrinho[]>([]);
  const [favoritos, setFavoritos] = useState<string[]>([]);
  const [cupomDigitado, setCupomDigitado] = useState("");
  const [cupomAplicado, setCupomAplicado] = useState("");
  const [avisoCupom, setAvisoCupom] = useState("");
  const [cliente, setCliente] = useState<DadosCliente>({ nome: "", bairro: BAIRROS[0].nome, endereco: "", pagamento: "Pix", observacao: "" });
  const [erros, setErros] = useState<string[]>([]);
  const [mostrarCarrinhoMobile, setMostrarCarrinhoMobile] = useState(false);
  const [novo, setNovo] = useState({ nome: "", categoria: "Mercearia", preco: "", estoque: "10", emoji: "🛒", descricao: "" });
  const [avisoPainel, setAvisoPainel] = useState("");

  // Carrega catálogo/cesta/favoritos da conta do banco; conta nova
  // começa com o catálogo de exemplo, e dados legados deste aparelho
  // (localStorage, pré-banco) sobem pro banco na primeira entrada.
  useEffect(() => {
    let cancelado = false;
    (async () => {
      const legado = coletarDadosLegados(localStorage, lojista.email);
      let remoto: DadosCatalogo | null = null;
      try { remoto = await buscarDados<DadosCatalogo>(); } catch { remoto = null; }
      if (cancelado) return;
      const salvoProdutos: unknown = remoto?.produtos
        ?? (legado.produtos ? JSON.parse(legado.produtos) as unknown : null);
      // Array salvo vale mesmo vazio: se o lojista apagou tudo, o
      // catálogo de exemplo NÃO ressuscita no próximo login. Item
      // quebrado é descartado em vez de quebrar a vitrine.
      const catalogo: Produto[] = Array.isArray(salvoProdutos)
        ? salvoProdutos.filter((x): x is Produto =>
            typeof x === "object" && x !== null &&
            typeof (x as Produto).id === "string" && typeof (x as Produto).nome === "string" &&
            typeof (x as Produto).categoria === "string" &&
            Number.isFinite((x as Produto).preco) && Number.isFinite((x as Produto).estoque) &&
            Number.isFinite((x as Produto).avaliacao))
        : clonarCatalogoInicial();
      setProdutos(catalogo);
      setCarrinho(desserializarCarrinho(remoto?.carrinho ?? legado.carrinho, catalogo));
      const fav: unknown = remoto?.favoritos
        ?? (legado.favoritos ? JSON.parse(legado.favoritos) as unknown : []);
      setFavoritos(Array.isArray(fav) ? fav.filter((f): f is string => typeof f === "string") : []);
      setCarregou(true);
    })().catch(() => { if (!cancelado) { setProdutos(clonarCatalogoInicial()); setCarregou(true); } });
    return () => { cancelado = true; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Toda mudança salva no banco (debounce) — sincroniza entre aparelhos.
  useEffect(() => {
    if (!carregou) return;
    const dados: DadosCatalogo = { produtos, carrinho: serializarCarrinho(carrinho), favoritos };
    agendarSalvarDados(dados);
  }, [produtos, carrinho, favoritos, carregou]);

  const produtosVisiveis = useMemo(
    () => filtrarProdutos(produtos, { busca, categoria, somentePromocoes, somenteFavoritos, favoritos, ordenacao }),
    [busca, categoria, somentePromocoes, somenteFavoritos, favoritos, ordenacao],
  );
  const resumo = useMemo(
    () => resumirPedido(carrinho, { bairro: cliente.bairro, cupom: cupomAplicado }, produtos),
    [carrinho, cliente.bairro, cupomAplicado],
  );
  const economia = useMemo(() => economiaPromocoes(carrinho, produtos), [carrinho, produtos]);
  const qtdNoCarrinho = (id: string) => carrinho.find((i) => i.produtoId === id)?.quantidade ?? 0;

  function alternarFavorito(id: string) {
    setFavoritos((atual) => (atual.includes(id) ? atual.filter((f) => f !== id) : [...atual, id]));
  }

  function aplicarCupom() {
    const resultado = validarCupom(cupomDigitado);
    setAvisoCupom(resultado.mensagem);
    setCupomAplicado(resultado.valido ? cupomDigitado.trim().toUpperCase() : "");
  }

  function fecharPeloWhatsApp() {
    const checagem = podeFecharPedido(carrinho, cliente, produtos);
    setErros(checagem.erros);
    if (!checagem.ok) return;
    const mensagem = montarMensagemPedido(carrinho, cliente, { cupom: cupomAplicado, nomeLoja: lojista.nomeLoja }, produtos);
    window.open(linkWhatsApp(mensagem), "_blank", "noopener,noreferrer");
  }

  return (
    <main>
      <div className="faixa-topo">
        <span>🛵 Entrega no bairro · frete grátis acima de {formatarBRL(LOJA.freteGratisAcimaDe)}</span>
        <span className="faixa-horario">{LOJA.horario}</span>
      </div>

      <header className="letreiro">
        <div className="letreiro-interno">
          <p className="letreiro-desde">DESDE 1998 · LOJA DE BAIRRO (DEMONSTRAÇÃO)</p>
          <h1>{lojista.nomeLoja}</h1>
          <p className="letreiro-slogan">{LOJA.slogan}</p>
          <p className="letreiro-info">📍 {LOJA.endereco} · 📱 WhatsApp {LOJA.whatsappExibicao} (fictício)</p>
          <p className="letreiro-conta">👤 Lojista: {lojista.nome} ({lojista.email})
            <button type="button" className="botao-sair" onClick={onSair}>Sair</button></p>
        </div>
      </header>

      <div className="conteudo">
        <section className="vitrine" aria-label="Vitrine de produtos">
          <div className="controles">
            <input
              className="busca" type="search" placeholder="🔎 Buscar arroz, café, queijo…"
              value={busca} onChange={(e) => setBusca(e.target.value)} aria-label="Buscar produto"
            />
            <select value={ordenacao} onChange={(e) => setOrdenacao(e.target.value as Ordenacao)} aria-label="Ordenar produtos">
              <option value="relevancia">Mais pedidos</option>
              <option value="menor-preco">Menor preço</option>
              <option value="maior-preco">Maior preço</option>
              <option value="nome">Nome (A–Z)</option>
              <option value="avaliacao">Melhor avaliação</option>
            </select>
            <label className="interruptor">
              <input type="checkbox" checked={somentePromocoes} onChange={(e) => setSomentePromocoes(e.target.checked)} /> Só promoções
            </label>
            <label className="interruptor">
              <input type="checkbox" checked={somenteFavoritos} onChange={(e) => setSomenteFavoritos(e.target.checked)} /> Meus favoritos
            </label>
          </div>

          <nav className="categorias" aria-label="Categorias">
            {["Todas", ...categorias(produtos)].map((cat) => (
              <button key={cat} className={categoria === cat ? "categoria ativa" : "categoria"} onClick={() => setCategoria(cat)}>
                {cat}
              </button>
            ))}
          </nav>

          <p className="resultado-contagem">{produtosVisiveis.length} produto(s) na vitrine</p>

          {produtosVisiveis.length === 0 ? (
            <div className="vazio">🧺 Nada por aqui… tente outra busca ou categoria, vizinho(a).</div>
          ) : (
            <div className="grade">
              {produtosVisiveis.map((p) => {
                const qtd = qtdNoCarrinho(p.id);
                const esgotado = p.estoque === 0;
                return (
                  <article key={p.id} className={esgotado ? "produto esgotado" : "produto"}>
                    {ehPromocao(p) && <span className="etiqueta-promo">−{percentualDesconto(p)}%</span>}
                    <button
                      className="favorito" onClick={() => alternarFavorito(p.id)}
                      aria-label={favoritos.includes(p.id) ? `Desfavoritar ${p.nome}` : `Favoritar ${p.nome}`}
                    >
                      {favoritos.includes(p.id) ? "❤️" : "🤍"}
                    </button>
                    <div className="produto-emoji" aria-hidden>{p.emoji}</div>
                    <p className="produto-categoria">{p.categoria}</p>
                    <h2>{p.nome}</h2>
                    <p className="produto-descricao">{p.descricao}</p>
                    <p className="produto-avaliacao">★ {p.avaliacao.toFixed(1).replace(".", ",")} · {esgotado ? "esgotado hoje" : `${p.estoque} em estoque`}</p>
                    <div className="produto-preco">
                      {ehPromocao(p) && <s>{formatarBRL(p.precoAntigo as number)}</s>}
                      <strong>{formatarBRL(p.preco)}</strong>
                      <span>/{p.unidade}</span>
                    </div>
                    {esgotado ? (
                      <button className="botao-adicionar" disabled>Esgotado</button>
                    ) : qtd === 0 ? (
                      <button className="botao-adicionar" onClick={() => setCarrinho((c) => adicionarItem(c, p))}>
                        Adicionar à cesta
                      </button>
                    ) : (
                      <div className="stepper" aria-label={`Quantidade de ${p.nome}`}>
                        <button onClick={() => setCarrinho((c) => definirQuantidade(c, p, qtd - 1))} aria-label="Diminuir">−</button>
                        <span>{qtd}</span>
                        <button onClick={() => setCarrinho((c) => definirQuantidade(c, p, qtd + 1))} aria-label="Aumentar" disabled={qtd >= p.estoque}>+</button>
                      </div>
                    )}
                  </article>
                );
              })}
            </div>
          )}
          <section className="painel-lojista" aria-label="Painel do lojista">
            <h2>🧑‍🌾 Painel do lojista — teu catálogo, tuas regras</h2>
            <p className="painel-dica">Produto que tu adiciona aqui aparece só na vitrine da tua conta ({lojista.nomeLoja}).</p>
            <form className="painel-form" onSubmit={(e) => {
              e.preventDefault();
              try {
                const produto = criarProduto({
                  nome: novo.nome, categoria: novo.categoria,
                  // "1.234,56" (milhar + vírgula) e "9,90" e "9.90" valem.
                  preco: Number(novo.preco.trim().includes(",")
                    ? novo.preco.trim().replace(/\./g, "").replace(",", ".")
                    : novo.preco.trim()),
                  estoque: Number(novo.estoque), emoji: novo.emoji, descricao: novo.descricao,
                }, produtos);
                setProdutos((atual) => [produto, ...atual]);
                setNovo({ nome: "", categoria: "Mercearia", preco: "", estoque: "10", emoji: "🛒", descricao: "" });
                setAvisoPainel(`✅ ${produto.nome} entrou na tua vitrine!`);
              } catch (err) {
                setAvisoPainel(`⚠️ ${err instanceof Error ? err.message : "Confere os dados do produto."}`);
              }
            }}>
              <input placeholder="Nome do produto" value={novo.nome} onChange={(e) => setNovo({ ...novo, nome: e.target.value })} required aria-label="Nome do produto" />
              <input placeholder="Categoria" value={novo.categoria} onChange={(e) => setNovo({ ...novo, categoria: e.target.value })} required aria-label="Categoria" />
              <input placeholder="Preço (ex.: 9,90)" inputMode="decimal" value={novo.preco} onChange={(e) => setNovo({ ...novo, preco: e.target.value })} required aria-label="Preço" />
              <input placeholder="Estoque" inputMode="numeric" value={novo.estoque} onChange={(e) => setNovo({ ...novo, estoque: e.target.value })} required aria-label="Estoque" />
              <input placeholder="Emoji" maxLength={4} value={novo.emoji} onChange={(e) => setNovo({ ...novo, emoji: e.target.value })} aria-label="Emoji" />
              <input placeholder="Descrição curtinha" value={novo.descricao} onChange={(e) => setNovo({ ...novo, descricao: e.target.value })} aria-label="Descrição" />
              <button type="submit" className="botao-adicionar">Adicionar à minha vitrine</button>
            </form>
            {avisoPainel && <p className="aviso-cupom" role="status">{avisoPainel}</p>}
            <ul className="painel-lista">
              {produtos.map((p) => (
                <li key={p.id}>
                  <span>{p.emoji} {p.nome} — {formatarBRL(p.preco)} · estoque {p.estoque}</span>
                  <span className="painel-acoes">
                    <button type="button" onClick={() => setProdutos((atual) => atual.map((x) => x.id === p.id ? { ...x, estoque: x.estoque + 1 } : x))} aria-label={`Aumentar estoque de ${p.nome}`}>+ estoque</button>
                    <button type="button" className="remover" onClick={() => {
                      setProdutos((atual) => atual.filter((x) => x.id !== p.id));
                      setCarrinho((atual) => removerItem(atual, p.id));
                      setFavoritos((atual) => atual.filter((f) => f !== p.id));
                    }} aria-label={`Remover ${p.nome} do catálogo`}>remover</button>
                  </span>
                </li>
              ))}
            </ul>
          </section>
        </section>

        <aside className={mostrarCarrinhoMobile ? "cesta aberta" : "cesta"} aria-label="Sua cesta e fechamento do pedido">
          <h2>🧺 Sua cesta {resumo.itens > 0 && `(${resumo.itens})`}</h2>
          {carrinho.length === 0 ? (
            <p className="cesta-vazia">A cesta tá vazia. Que tal um cafezinho e um pão francês? ☕🥖</p>
          ) : (
            <>
              <ul className="cesta-itens">
                {carrinho.map((item) => {
                  const p = produtos.find((prod) => prod.id === item.produtoId);
                  if (!p) return null;
                  return (
                    <li key={item.produtoId}>
                      <span className="cesta-item-nome">{p.emoji} {p.nome}</span>
                      <span className="cesta-item-controles">
                        <button onClick={() => setCarrinho((c) => definirQuantidade(c, p, item.quantidade - 1))} aria-label="Diminuir">−</button>
                        {item.quantidade}
                        <button onClick={() => setCarrinho((c) => definirQuantidade(c, p, item.quantidade + 1))} aria-label="Aumentar">+</button>
                        <button className="remover" onClick={() => setCarrinho((c) => removerItem(c, p.id))} aria-label={`Remover ${p.nome}`}>✕</button>
                      </span>
                      <strong>{formatarBRL(p.preco * item.quantidade)}</strong>
                    </li>
                  );
                })}
              </ul>

              {resumo.faltaParaFreteGratis > 0 && cliente.bairro !== "Retirada na loja" ? (
                <p className="frete-dica">Faltam {formatarBRL(resumo.faltaParaFreteGratis)} pra frete grátis 🛵</p>
              ) : cliente.bairro !== "Retirada na loja" ? (
                <p className="frete-dica gratis">Frete grátis liberado! 🎉</p>
              ) : null}
              {economia > 0 && <p className="economia">Você economiza {formatarBRL(economia)} nas promoções 🏷️</p>}

              <div className="cupom">
                <input placeholder="Cupom (tente BEMVINDO10)" value={cupomDigitado} onChange={(e) => setCupomDigitado(e.target.value)} aria-label="Cupom de desconto" />
                <button onClick={aplicarCupom}>Aplicar</button>
              </div>
              {avisoCupom && <p className="aviso-cupom">{avisoCupom}</p>}

              <div className="resumo">
                <p><span>Subtotal</span><span>{formatarBRL(resumo.subtotal)}</span></p>
                {resumo.descontoCupom > 0 && <p className="desconto"><span>Cupom {cupomAplicado}</span><span>−{formatarBRL(resumo.descontoCupom)}</span></p>}
                <p><span>Frete</span><span>{resumo.frete === 0 ? "Grátis" : formatarBRL(resumo.frete)}</span></p>
                <p className="total"><span>Total</span><span>{formatarBRL(resumo.total)}</span></p>
              </div>

              <form className="fechamento" onSubmit={(e) => { e.preventDefault(); fecharPeloWhatsApp(); }}>
                <label>Seu nome
                  <input value={cliente.nome} onChange={(e) => setCliente({ ...cliente, nome: e.target.value })} placeholder="Como te chamamos?" />
                </label>
                <label>Bairro de entrega
                  <select value={cliente.bairro} onChange={(e) => setCliente({ ...cliente, bairro: e.target.value })}>
                    {BAIRROS.map((b) => (
                      <option key={b.nome} value={b.nome}>{b.nome} — {b.frete === 0 ? "grátis" : formatarBRL(b.frete)} · ~{b.prazoMin} min</option>
                    ))}
                  </select>
                </label>
                {cliente.bairro !== "Retirada na loja" && (
                  <label>Endereço completo
                    <input value={cliente.endereco} onChange={(e) => setCliente({ ...cliente, endereco: e.target.value })} placeholder="Rua, número, complemento, referência" />
                  </label>
                )}
                <label>Pagamento
                  <select value={cliente.pagamento} onChange={(e) => setCliente({ ...cliente, pagamento: e.target.value })}>
                    {FORMAS_PAGAMENTO.map((f) => <option key={f} value={f}>{f}</option>)}
                  </select>
                </label>
                <label>Observação (opcional)
                  <input value={cliente.observacao} onChange={(e) => setCliente({ ...cliente, observacao: e.target.value })} placeholder="Ex.: troco pra R$ 50, tocar a campainha" />
                </label>
                {erros.length > 0 && (
                  <ul className="erros">{erros.map((erro) => <li key={erro}>{erro}</li>)}</ul>
                )}
                <button type="submit" className="botao-whatsapp">Pedir pelo WhatsApp 💬</button>
                <p className="nota-demo">Demonstração de portfólio: produtos, preços e telefone são fictícios — nenhum pedido real é enviado.</p>
              </form>
            </>
          )}
        </aside>
      </div>

      <button className="botao-cesta-mobile" onClick={() => setMostrarCarrinhoMobile((v) => !v)}>
        🧺 Cesta · {resumo.itens} item(ns) · {formatarBRL(resumo.total)}
      </button>

      <footer>
        <p>{lojista.nomeLoja} — catálogo digital de demonstração (Next.js + TypeScript), isolado na conta do lojista. Dados 100% fictícios.</p>
      </footer>
    </main>
  );
}
