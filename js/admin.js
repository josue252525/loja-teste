const aviso = t => $("aviso").textContent = t;


/* CARREGAR PRODUTOS E PEDIDOS */

async function carregar() {
  try {

    const p = await banco
      .from("produtos")
      .select("*")
      .order("nome");

    const v = await banco
      .from("pedidos")
      .select("*")
      .order("criado_em", { ascending: false })
      .limit(50);

    if (p.error) {
      throw new Error(
        "Erro ao carregar produtos: " + p.error.message
      );
    }

    if (v.error) {
      throw new Error(
        "Erro ao carregar pedidos: " + v.error.message
      );
    }

    $("lista").replaceChildren();
    $("pedidos").replaceChildren();


    /* PRODUTOS */

    (p.data || []).forEach(x => {

      const li = criar(
        "li",
        `${x.nome} - ${reais(x.preco)}${x.ativo ? "" : " (oculto)"}`,
        $("lista")
      );

      criar(
        "button",
        x.ativo ? "Ocultar" : "Mostrar",
        li
      ).onclick = async () => {

        const { error } = await banco
          .from("produtos")
          .update({
            ativo: !x.ativo
          })
          .eq("id", x.id);

        if (error) {
          aviso("Erro: " + error.message);
        } else {
          carregar();
        }

      };

    });


    /* PEDIDOS */

    (v.data || []).forEach(x => {

      const li = criar(
        "li",
        "",
        $("pedidos")
      );

      const pagamento =
        x.status_pagamento || "aguardando";

      const status =
        x.status_pedido || "aguardando";


      criar(
        "strong",
        `Cliente: ${x.cliente}`,
        li
      );

      criar(
        "p",
        x.itens
          .map(i => `${i.qtd}x ${i.nome}`)
          .join(", "),
        li
      );

      criar(
        "p",
        `Total: ${reais(x.total)}`,
        li
      );

      criar(
        "p",
        pagamento === "confirmado"
          ? "🟢 Pagamento confirmado"
          : "🟡 Aguardando pagamento",
        li
      );

      criar(
        "p",
        `Status: ${status}`,
        li
      );


      /* CONFIRMAR PAGAMENTO */

      if (pagamento !== "confirmado") {

        criar(
          "button",
          "✅ Confirmar pagamento",
          li
        ).onclick = async () => {

          await atualizarStatus(
            x.id,
            "preparando",
            "confirmado"
          );

        };

      } else {

        /* PREPARANDO */

        criar(
          "button",
          "📦 Preparando",
          li
        ).onclick = async () => {

          await atualizarStatus(
            x.id,
            "preparando",
            "confirmado"
          );

        };


        /* PRONTO */

        criar(
          "button",
          "📦 Pronto",
          li
        ).onclick = async () => {

          await atualizarStatus(
            x.id,
            "pronto",
            "confirmado"
          );

        };


        /* ENVIADO */

        criar(
          "button",
          "🚚 Enviado",
          li
        ).onclick = async () => {

          await atualizarStatus(
            x.id,
            "enviado",
            "confirmado"
          );

        };

      }

      criar("hr", "", li);

    });

  } catch (erro) {

    console.error(erro);

    aviso(
      erro.message ||
      "Erro ao carregar o painel."
    );

  }
}


/* ATUALIZAR STATUS DO PEDIDO */

async function atualizarStatus(
  id,
  statusPedido,
  statusPagamento
) {

  try {

    aviso("Atualizando pedido...");

    const dados = {
      status_pedido: statusPedido
    };

    if (statusPagamento) {
      dados.status_pagamento = statusPagamento;
    }

    const { error } = await banco
      .from("pedidos")
      .update(dados)
      .eq("id", id);

    if (error) {
      console.error(error);

      return aviso(
        "Erro ao atualizar pedido: " +
        error.message
      );
    }

    aviso("Pedido atualizado!");

    carregar();

  } catch (erro) {

    console.error(erro);

    aviso(
      "Erro: " +
      (erro.message || erro)
    );

  }

}


/* CARREGAR PIX */

async function carregarPix() {

  try {

    const { data, error } = await banco
      .from("configuracoes")
      .select(
        "chave_pix, nome_recebedor, qr_code_pix"
      )
      .eq("id", 1)
      .single();

    if (error) {
      console.error(
        "Erro ao carregar Pix:",
        error
      );
      return;
    }

    $("chavePix").value =
      data.chave_pix || "";

    $("nomeRecebedor").value =
      data.nome_recebedor || "";

  } catch (erro) {

    console.error(
      "Erro ao carregar configuração Pix:",
      erro
    );

  }

}


/* LOGIN */

$("entrar").onclick = async () => {

  try {

    if (!banco) {
      return aviso(
        "Configure o Supabase em js/config.js"
      );
    }

    aviso("Entrando...");

    const email =
      $("email").value.trim();

    const senha =
      $("senha").value;

    if (!email || !senha) {
      return aviso(
        "Digite o e-mail e a senha."
      );
    }

    const { error } =
      await banco.auth.signInWithPassword({
        email,
        password: senha
      });

    if (error) {

      console.error(error);

      return aviso(
        "Erro no login: " +
        error.message
      );

    }

    $("login").hidden = true;
    $("painel").hidden = false;

    aviso("");

    await carregarPix();
    await carregar();

  } catch (erro) {

    console.error(erro);

    aviso(
      "Erro no login: " +
      (erro.message || erro)
    );

  }

};


/* SALVAR PRODUTO */

$("salvar").onclick = async () => {

  try {

    aviso("Salvando produto...");

    const nome =
      $("nome").value.trim();

    const preco =
      Number($("preco").value);

    const categoria =
      $("categoria").value.trim() ||
      "Outros";

    if (!nome) {
      return aviso(
        "Preencha o nome do produto."
      );
    }

    if (!(preco > 0)) {
      return aviso(
        "Digite um preço maior que zero."
      );
    }

    let imagem = null;

    const foto =
      $("foto").files[0];

    if (foto) {

      aviso("Enviando imagem...");

      const extensao =
        foto.name.includes(".")
          ? foto.name.split(".").pop().toLowerCase()
          : "jpg";

      const caminho =
        crypto.randomUUID() +
        "." +
        extensao;

      const { error: uploadError } =
        await banco.storage
          .from("fotos")
          .upload(caminho, foto);

      if (uploadError) {

        console.error(
          "Erro no upload:",
          uploadError
        );

        return aviso(
          "Erro ao enviar imagem: " +
          uploadError.message
        );

      }

      imagem =
        banco.storage
          .from("fotos")
          .getPublicUrl(caminho)
          .data.publicUrl;

    }

    aviso(
      "Salvando produto no banco..."
    );

    const { data, error } =
      await banco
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

      console.error(
        "Erro ao salvar produto:",
        error
      );

      return aviso(
        "Erro ao salvar produto: " +
        error.message
      );

    }

    console.log(
      "Produto salvo:",
      data
    );

    aviso(
      "Produto salvo com sucesso!"
    );

    $("nome").value = "";
    $("preco").value = "";
    $("categoria").value = "";
    $("foto").value = "";

    carregar();

  } catch (erro) {

    console.error(
      "Erro inesperado:",
      erro
    );

    aviso(
      "Erro inesperado: " +
      (erro.message || erro)
    );

  }

};


/* SALVAR CONFIGURAÇÃO PIX */

$("salvarPix").onclick = async () => {

  try {

    $("avisoPix").textContent =
      "Salvando configuração Pix...";

    const chavePix =
      $("chavePix").value.trim();

    const nomeRecebedor =
      $("nomeRecebedor").value.trim();

    const qrCode =
      $("qrCodePix").files[0];

    if (!chavePix) {

      return $("avisoPix").textContent =
        "Digite a chave Pix.";

    }

    if (!nomeRecebedor) {

      return $("avisoPix").textContent =
        "Digite o nome do recebedor.";

    }

    let qrCodeUrl = null;

    if (qrCode) {

      $("avisoPix").textContent =
        "Enviando QR Code...";

      const extensao =
        qrCode.name.includes(".")
          ? qrCode.name.split(".").pop().toLowerCase()
          : "png";

      const caminho =
        "pix/" +
        crypto.randomUUID() +
        "." +
        extensao;

      const { error: uploadError } =
        await banco.storage
          .from("fotos")
          .upload(caminho, qrCode);

      if (uploadError) {

        console.error(
          uploadError
        );

        return $("avisoPix").textContent =
          "Erro ao enviar QR Code: " +
          uploadError.message;

      }

      qrCodeUrl =
        banco.storage
          .from("fotos")
          .getPublicUrl(caminho)
          .data.publicUrl;

    }

    const dados = {

      chave_pix: chavePix,

      nome_recebedor:
        nomeRecebedor,

      atualizado_em:
        new Date().toISOString()

    };

    if (qrCodeUrl) {

      dados.qr_code_pix =
        qrCodeUrl;

    }

    const { error } =
      await banco
        .from("configuracoes")
        .update(dados)
        .eq("id", 1);

    if (error) {

      console.error(error);

      return $("avisoPix").textContent =
        "Erro ao salvar Pix: " +
        error.message;

    }

    $("avisoPix").textContent =
      "Pix salvo com sucesso!";

    $("qrCodePix").value = "";

  } catch (erro) {

    console.error(erro);

    $("avisoPix").textContent =
      "Erro inesperado: " +
      (erro.message || erro);

  }

};
