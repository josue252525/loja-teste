const CONFIG = {
  SUPABASE_URL: "https://ffczdzymzwqhfznmsxmu.supabase.co",
  SUPABASE_KEY: "sb_publishable_p5Ch5CmRRX2WVgekCTEVPA_Gc86d9jr",
  WHATSAPP: "5598984109284"
};
const banco = CONFIG.SUPABASE_URL ? supabase.createClient(CONFIG.SUPABASE_URL, CONFIG.SUPABASE_KEY) : null;
const reais = v => Number(v).toLocaleString("pt-BR", {style:"currency", currency:"BRL"});
const $ = id => document.getElementById(id);
function criar(tag, texto, pai) {
  const e = document.createElement(tag);
  if (texto) e.textContent = texto;
  if (pai) pai.append(e);
  return e;
}
