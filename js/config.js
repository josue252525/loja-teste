// PREENCHA com os dados do seu projeto
const CONFIG = {
  SUPABASE_URL: "",   // Project URL
  SUPABASE_KEY: "",   // chave "anon" ou "publishable". NUNCA a secret/service_role
  WHATSAPP: ""        // 55 + DDD + número, só dígitos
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
