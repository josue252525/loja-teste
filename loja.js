let produtos = [
  {id:"1", nome:"Batom rosado", preco:19.9, categoria:"Maquiagem"},
  {id:"2", nome:"Perfume capilar", preco:34.9, categoria:"Cabelo"},
  {id:"3", nome:"Tiara com flor", preco:15, categoria:"Acessórios"}
];
let categoria = "Todos";
const ler = k => { try { return JSON.parse(localStorage.getItem(k)) || {}; } catch { return {}; } };
const salvar = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} };
let sacola = ler("sacola");
const favoritos = ler("favoritos");

function vitrine() {
  $("categorias").replaceChildren();
  ["Todos", "Favoritos", ...new Set(produtos.map(p => p.categoria))].forEach(c => {
    const b = criar("button", c, $("categorias"));
    b.setAttribute("aria-pressed", c === categoria);
    b.onclick = () => { categoria = c; vitrine(); };
  });
  const termo = $("busca").value.toLowerCase();
  const lista = produtos.filter(p => p.nome.toLowerCase().includes(termo) &&
    (categoria === "Todos" || (categoria === "Favoritos" ? favoritos[p.id] : p.categoria === categoria)));
  $("vitrine").replaceChildren();
  if (!lista.length) criar("p", "Nenhum produto aqui ainda.", $("vitrine"));
  lista.forEach(p => {
    const a = criar("article", "", $("vitrine"));
    const img = criar("img", "", a);
    img.src = p.imagem || "/img/banner.svg"; img.alt = p.nome;
    criar("p", p.nome, a);
    const preco = criar("strong", reais(p.preco), a);
    const f = criar("button", favoritos[p.id] ? "♥" : "♡", preco);
    f.className = "fav"; f.setAttribute("aria-label", "Favoritar");
    f.onclick = () => { favoritos[p.id] = !favoritos[p.id]; salvar("favoritos", favoritos); vitrine(); };
    criar("button", "Adicionar", a).onclick = () => { sacola[p.id] = (sacola[p.id] || 0) + 1; carrinho(); };
  });
}

const linhas = () => produtos.filter(p => sacola[p.id]).map(p => ({...p, qtd: sacola[p.id]}));
function carrinho() {
  salvar("sacola", sacola);
  $("itens").replaceChildren();
  linhas().forEach(l => {
    const li = criar("li", `${l.qtd}x ${l.nome}`, $("itens"));
    criar("button", "−", li).onclick = () => { if (--sacola[l.id] < 1) delete sacola[l.id]; carrinho(); };
  });
  const total = linhas().reduce((s, l) => s + l.qtd * l.preco, 0);
  $("total").textContent = total ? "Total: " + reais(total) : "Sua sacola está vazia";
  $("qtd").textContent = linhas().reduce((s, l) => s + l.qtd, 0);
  $("enviar").disabled = !total;
}

$("enviar").onclick = async () => {
  const nome = $("cliente").value.trim();
  if (!nome) return alert("Escreva seu nome.");
  if (!CONFIG.WHATSAPP) return alert("Falta configurar o WhatsApp em js/config.js");
  const itens = linhas();
  const texto = `Olá! Sou ${nome} e quero pedir:\n` + itens.map(l => `${l.qtd}x ${l.nome}`).join("\n") + `\n${$("total").textContent}`;
  if (banco) {
    $("enviar").disabled = true;
    const {error} = await banco.rpc("criar_pedido", {p_cliente: nome, p_itens: itens.map(l => ({id: l.id, qtd: l.qtd}))});
    $("enviar").disabled = false;
    if (error) return alert("Não foi possível salvar o pedido. Tente de novo.");
  }
  location.href = `https://wa.me/${CONFIG.WHATSAPP}?text=${encodeURIComponent(texto)}`;
};

async function iniciar() {
  if (banco) {
    const {data, error} = await banco.from("produtos").select("*").eq("ativo", true).order("criado_em", {ascending: false});
    produtos = data || [];
    if (error) $("aviso").textContent = "Não foi possível carregar os produtos.";
  }
  vitrine(); carrinho();
}
$("busca").oninput = vitrine;
iniciar();
