const produtos = [
  {
    id: 1,
    nome: "Produto 1",
    preco: 29.90,
    imagem: "https://images.unsplash.com/photo-1523275335684-37898b6baf30"
  },
  {
    id: 2,
    nome: "Produto 2",
    preco: 49.90,
    imagem: "https://images.unsplash.com/photo-1542291026-7eec264c27ff"
  },
  {
    id: 3,
    nome: "Produto 3",
    preco: 79.90,
    imagem: "https://images.unsplash.com/photo-1526170375885-4d8ecf77b99f"
  },
  {
    id: 4,
    nome: "Produto 4",
    preco: 39.90,
    imagem: "https://images.unsplash.com/photo-1529139574466-a303027c1d8b"
  }
];

let carrinho = [];

function mostrarProdutos() {
  const areaProdutos = document.getElementById("produtos");

  areaProdutos.innerHTML = "";

  produtos.forEach(produto => {
    areaProdutos.innerHTML += `
      <div class="produto">

        <img src="${produto.imagem}" alt="${produto.nome}">

        <h3>${produto.nome}</h3>

        <p class="preco">
          R$ ${produto.preco.toFixed(2).replace(".", ",")}
        </p>

        <button onclick="adicionarAoCarrinho(${produto.id})">
          Adicionar ao carrinho
        </button>

      </div>
    `;
  });
}

function adicionarAoCarrinho(id) {
  const produto = produtos.find(item => item.id === id);

  carrinho.push(produto);

  atualizarCarrinho();
}

function removerDoCarrinho(index) {
  carrinho.splice(index, 1);

  atualizarCarrinho();
}

function atualizarCarrinho() {
  const areaItens = document.getElementById("itensCarrinho");
  const quantidade = document.getElementById("quantidadeCarrinho");
  const total = document.getElementById("totalCarrinho");

  areaItens.innerHTML = "";

  let valorTotal = 0;

  carrinho.forEach((produto, index) => {

    valorTotal += produto.preco;

    areaItens.innerHTML += `
      <div class="item-carrinho">

        <strong>${produto.nome}</strong>

        <p>
          R$ ${produto.preco.toFixed(2).replace(".", ",")}
        </p>

        <button onclick="removerDoCarrinho(${index})">
          Remover
        </button>

      </div>
    `;
  });

  quantidade.textContent = carrinho.length;

  total.textContent = valorTotal
    .toFixed(2)
    .replace(".", ",");
}

function abrirCarrinho() {
  document.getElementById("carrinho").style.display = "flex";
}

function fecharCarrinho() {
  document.getElementById("carrinho").style.display = "none";
}

function finalizarCompra() {

  if (carrinho.length === 0) {
    alert("Seu carrinho está vazio.");
    return;
  }

  alert("Compra de teste realizada com sucesso!");

  carrinho = [];

  atualizarCarrinho();

  fecharCarrinho();
}

mostrarProdutos();
