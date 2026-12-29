async function carregarPix() {
  const { data, error } = await banco
    .from("configuracoes")
    .select("chave_pix, nome_recebedor, qr_code_pix")
    .eq("id", 1)
    .single();

  if (error) {
    console.error("Erro ao carregar Pix:", error);
    return null;
  }

  return data;
}
