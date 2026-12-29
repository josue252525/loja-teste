const aviso = t => $("aviso").textContent = t;

async function carregar() {
  const p = await banco.from("produtos").select("*").order("nome");
  const v = await banco.from("pedidos").select("*").order("criado_em", {ascending: false}).limit(50);
  $("lista").replaceChildren(); $("pedidos").replaceChildren();
  (p.data || []).forEach(x => {
    const li = criar("li", `${x.nome} - ${reais(x.preco)}${x.ativo ? "" : " (oculto)"}`, $("lista"));
    criar("button", x.ativo ? "Ocultar" : "Mostrar", li).onclick = async () => {
      const {error} = await banco.from("produtos").update({ativo: !x.ativo}).eq("id", x.id);
      if (error) aviso(error.message); else carregar();
    };
  });
  (v.data || []).forEach(x => criar("li",
    `${x.cliente}: ${x.itens.map(i => i.qtd + "x " + i.nome).join(", ")} = ${reais(x.total)}`, $("pedidos")));
}

$("entrar").onclick = async () => {
  if (!banco) return aviso("Configure o Supabase em js/config.js");
  const {error} = await banco.auth.signInWithPassword({email: $("email").value, password: $("senha").value});
  if (error) return aviso("E-mail ou senha incorretos.");
  $("login").hidden = true; $("painel").hidden = false; aviso(""); carregar();
};

$("salvar").onclick = async () => {
  const nome = $("nome").value.trim(), preco = Number($("preco").value);
  if (!nome || !(preco > 0)) return aviso("Preencha nome e preço.");
  let imagem = null;
  const foto = $("foto").files[0];
  if (foto) {
    const caminho = crypto.randomUUID() + "." + foto.name.split(".").pop();
    const {error} = await banco.storage.from("fotos").upload(caminho, foto);
    if (error) return aviso(error.message);
    imagem = banco.storage.from("fotos").getPublicUrl(caminho).data.publicUrl;
  }
  const {error} = await banco.from("produtos").insert({nome, preco, imagem, categoria: $("categoria").value.trim() || "Outros"});
  if (error) return aviso(error.message);
  aviso("Produto salvo."); $("nome").value = $("preco").value = $("foto").value = ""; carregar();
};
