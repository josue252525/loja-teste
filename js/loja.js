let produtos = [
  {id:"1", nome:"Batom rosado", preco:19.9, categoria:"Maquiagem"},
  {id:"2", nome:"Perfume capilar", preco:34.9, categoria:"Cabelo"},
  {id:"3", nome:"Tiara com flor", preco:15, categoria:"Acessórios"}
];

let categoria = "Todos";

const ler = k => {
  try {
    return JSON.parse(localStorage.getItem(k)) || {};
  } catch {
    return {};
  }
};

const salvar = (k, v) => {
  try {
    localStorage.setItem(k, JSON.stringify(v));
  } catch {}
};

let sacola = ler("sacola");
const favoritos = ler("favoritos");

let pix = {
  chave_pix: "",
  nome_recebedor: "",
  qr_code_pix: ""
};

function vitrine() {
  $("categorias").replaceChildren();

  ["Todos", "Favoritos", ...new Set(produtos.map(p => p.categoria))].forEach(c => {
    const b = criar("button", c, $("categorias"));

    b.setAttribute("aria-pressed", c === categoria);

    b.onclick = () => {
      categoria = c;
      vitrine();
    };
  });

  const termo = $("busca").value.toLowerCase();

  const lista = produtos.filter(p =>
    p.nome.toLowerCase().includes(termo) &&
    (
      categoria === "Todos" ||
      (
        categoria === "Favoritos"
          ? favoritos[p.id]
          : p.categoria === categoria
      )
    )
  );

  $("vitrine").replaceChildren();

  if (!lista.length) {
    criar("p", "Nenhum produto aqui ainda.", $("vitrine"));
  }

  lista.forEach(p => {
    const a = criar("article", "", $("vitrine"));

    const img = criar("img", "", a);
    img.src = p.imagem || "/img/banner.svg";
    img.alt = p.nome;

    criar("p", p.nome, a);

    const preco = criar("strong", reais(p.preco), a);

    const f = criar(
      "button",
      favoritos[p.id] ? "♥" : "♡",
      preco
    );

    f.className = "fav";
    f.setAttribute("aria-label", "Favoritar");

    f.onclick = () => {
      favoritos[p.id] = !favoritos[p.id];
      salvar("favoritos", favoritos);
      vitrine();
    };

    criar("button", "Adicionar", a).onclick = () => {
      sacola[p.id] = (sacola[p.id] || 0) + 1;
      carrinho();
    };
  });
}

const linhas = () =>
  produtos
    .filter(p => sacola[p.id])
    .map(p => ({
      ...p,
      qtd: sacola[p.id]
    }));

function carrinho() {
  salvar("sacola", sacola);

  $("itens").replaceChildren();

  linhas().forEach(l => {
    const li = criar(
      "li",
      `${l.qtd}x ${l.nome}`,
      $("itens")
    );

    criar("button", "−", li).onclick = () => {
      if (--sacola[l.id] < 1) {
        delete sacola[l.id];
      }

      carrinho();
    };
  });

  const total = linhas().reduce(
    (s, l) => s + l.qtd * l.preco,
    0
  );

  $("total").textContent =
    total
      ? "Total: " + reais(total)
      : "Sua sacola está vazia";

  $("qtd").textContent =
    linhas().reduce((s, l) => s + l.qtd, 0);

  $("enviar").disabled = !total;
}

/* CARREGAR CONFIGURAÇÃO PIX */

async function carregarPix() {
  if (!banco) return;

  try {
    const { data, error } = await banco
      .from("configuracoes")
      .select("chave_pix, nome_recebedor, qr_code_pix")
      .eq("id", 1)
      .single();

    if (error) {
      console.error("Erro ao carregar Pix:", error);
      return;
    }

    pix = data || {
      chave_pix: "",
      nome_recebedor: "",
      qr_code_pix: ""
    };

  } catch (erro) {
    console.error("Erro ao carregar configuração Pix:", erro);
  }
}

/* MOSTRAR PIX */

function mostrarPix(total) {
  let area = $("pagamentoPix");

  if (!area) {
    area = document.createElement("section");
    area.id = "pagamentoPix";
    area.className = "caixa";

    $("sacola").appendChild(area);
  }

  area.replaceChildren();

  criar("h2", "Pagamento por Pix", area);

  if (!pix.chave_pix) {
    criar(
      "p",
      "O pagamento por Pix ainda não foi configurado.",
      area
    );
    return;
  }

  criar(
    "p",
    "Faça o pagamento usando os dados abaixo:",
    area
  );

  criar(
    "p",
    "Valor: " + reais(total),
    area
  );

  criar(
    "p",
    "Recebedor: " + pix.nome_recebedor,
    area
  );

  const chave = criar(
    "p",
    "Chave Pix: " + pix.chave_pix,
    area
  );

  chave.style.wordBreak = "break-all";

  if (pix.qr_code_pix) {
    criar("p", "QR Code Pix:", area);

    const qr = document.createElement("img");

    qr.src = pix.qr_code_pix;
    qr.alt = "QR Code para pagamento por Pix";
    qr.style.maxWidth = "280px";
    qr.style.width = "100%";
    qr.style.display = "block";
    qr.style.margin = "12px auto";

    area.appendChild(qr);
  }

  criar(
    "p",
    "Depois de realizar o pagamento, envie o pedido pelo WhatsApp.",
    area
  );
}

/* ENVIAR PEDIDO */

$("enviar").onclick = async () => {
  const nome = $("cliente").value.trim();

  if (!nome) {
    return alert("Escreva seu nome.");
  }

  if (!CONFIG.WHATSAPP) {
    return alert(
      "Falta configurar o WhatsApp em js/config.js"
    );
  }

  const itens = linhas();

  if (!itens.length) {
    return alert("Sua sacola está vazia.");
  }

  const total = itens.reduce(
    (s, l) => s + l.qtd * l.preco,
    0
  );

  mostrarPix(total);

  const texto =
    `Olá! Sou ${nome} e quero pedir:\n` +
    itens
      .map(l => `${l.qtd}x ${l.nome}`)
      .join("\n") +
    `\nTotal: ${reais(total)}` +
    `\nPagamento: Pix`;

  if (banco) {
    $("enviar").disabled = true;

    const { error } = await banco.rpc(
      "criar_pedido",
      {
        p_cliente: nome,
        p_itens: itens.map(l => ({
          id: l.id,
          qtd: l.qtd
        }))
      }
    );

    $("enviar").disabled = false;

    if (error) {
      console.error(error);

      return alert(
        "Não foi possível salvar o pedido. Tente de novo."
      );
    }
  }

  location.href =
    `https://wa.me/${CONFIG.WHATSAPP}?text=${encodeURIComponent(texto)}`;
};

async function iniciar() {
  if (banco) {
    const { data, error } = await banco
      .from("produtos")
      .select("*")
      .eq("ativo", true)
      .order("criado_em", {
        ascending: false
      });

    produtos = data || [];

    if (error) {
      $("aviso").textContent =
        "Não foi possível carregar os produtos.";
    }

    await carregarPix();
  }

  vitrine();
  carrinho();
}

$("busca").oninput = vitrine;

iniciar();
