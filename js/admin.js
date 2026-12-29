const aviso = t => $("aviso").textContent = t;

async function carregar() {
  try {
    const p = await banco.from("produtos").select("*").order("nome");
    const v = await banco.from("pedidos").select("*").order("criado_em", { ascending: false }).limit(50);

    if (p.error) throw new Error("Erro ao carregar produtos: " + p.error.message);
    if (v.error) throw new Error("Erro ao carregar pedidos: " + v.error.message);

    $("lista").replaceChildren();
    $("pedidos").replaceChildren();

    (p.data || []).forEach(x => {
      const li = criar(
        "li",
        `${x.nome} - ${reais(x.preco)}${x.ativo ? "" : " (oculto)"}`,
        $("lista")
      );

      criar("button", x.ativo ? "Ocultar" : "Mostrar", li).onclick = async () => {
        const { error } = await banco
          .from("produtos")
          .update({ ativo: !x.ativo })
          .eq("id", x.id);

        if (error) aviso("Erro: " + error.message);
        else carregar();
      };
    });

    (v.data || []).forEach(x => {
      criar(
        "li",
        `${x.cliente}: ${x.itens.map(i => i.qtd + "x " + i.nome).join(", ")} = ${reais(x.total)}`,
        $("pedidos")
      );
    });

  } catch (erro) {
    console.error(erro);
    aviso(erro.message || "Erro ao carregar o painel.");
  }
}

$("entrar").onclick = async () => {
  try {
    if (!banco) return aviso("Configure o Supabase em js/config.js");

    const { error } = await banco.auth.signInWithPassword({
      email: $("email").value,
      password: $("senha").value
    });

    if (error) return aviso("Erro no login: " + error.message);

    $("login").hidden = true;
    $("painel").hidden = false;
    aviso("");
    carregar();

  } catch (erro) {
    console.error(erro);
    aviso("Erro no login: " + erro.message);
  }
};

$("salvar").onclick = async () => {
  try {
    aviso("Salvando produto...");

    const nome = $("nome").value.trim();
    const preco = Number($("preco").value);
    const categoria = $("categoria").value.trim() || "Outros";

    if (!nome) return aviso("Preencha o nome do produto.");
    if (!(preco > 0)) return aviso("Digite um preço maior que zero.");

    let imagem = null;
    const foto = $("foto").files[0];

    if (foto) {
      aviso("Enviando imagem...");

      const extensao = foto.name.includes(".")
        ? foto.name.split(".").pop().toLowerCase()
        : "jpg";

      const caminho = crypto.randomUUID() + "." + extensao;

      const { error: uploadError } = await banco.storage
        .from("fotos")
        .upload(caminho, foto);

      if (uploadError) {
        console.error("Erro no upload:", uploadError);
        return aviso("Erro ao enviar imagem: " + uploadError.message);
      }

      imagem = banco.storage
        .from("fotos")
        .getPublicUrl(caminho).data.publicUrl;
    }

    aviso("Salvando produto no banco...");

    const { data, error } = await banco
      .from("produtos")
      .insert({
        nome,
        preco,
        imagem,
        categoria
      })
      .select()
      .single();

    if (error) {
      console.error("Erro ao salvar produto:", error);
      return aviso("Erro ao salvar produto: " + error.message);
    }

    console.log("Produto salvo:", data);

    aviso("Produto salvo com sucesso!");

    $("nome").value = "";
    $("preco").value = "";
    $("categoria").value = "";
    $("foto").value = "";

    carregar();

  } catch (erro) {
    console.error("Erro inesperado:", erro);
    aviso("Erro inesperado: " + (erro.message || erro));
  }
};
