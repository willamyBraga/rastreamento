const SUPABASE_URL = "https://fqjswxmunguuseoptujq.supabase.co";
const SUPABASE_ANON_KEY = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImZxanN3eG11bmd1dXNlb3B0dWpxIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzIyMDA5MzIsImV4cCI6MjA4Nzc3NjkzMn0.BpDsIShzSpPemYNCl4vBkVt280OXDTUTQ-UKTA724fg";

const temConfiguracaoSupabase =
  SUPABASE_URL.startsWith("https://") &&
  !SUPABASE_URL.includes("YOUR_PROJECT") &&
  SUPABASE_ANON_KEY !== "YOUR_SUPABASE_ANON_KEY";

const clienteSupabase = temConfiguracaoSupabase && window.supabase
  ? window.supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY)
  : null;

function garantirSupabaseConfigurado() {
  if (!clienteSupabase) {
    if (!window.supabase) {
      throw new Error("Supabase nao carregou.");
    }
    throw new Error("Supabase nao configurado.");
  }
}

function normalizarListaBeneficios(valor) {
  if (Array.isArray(valor)) return valor.filter(Boolean);
  if (typeof valor === "string") {
    return valor.split("\n").map((item) => item.trim()).filter(Boolean);
  }
  return [];
}

function normalizarPlano(plano) {
  return {
    id: String(plano.id),
    nome: plano.nome || "Plano",
    preco: Number(plano.preco ?? 0),
    periodo: plano.periodo || "mes",
    beneficios: normalizarListaBeneficios(plano.beneficios),
    mais_popular: Boolean(plano.mais_popular),
    destaque: Boolean(plano.destaque),
    ativo: plano.ativo !== false,
    ordem: Number(plano.ordem ?? 999)
  };
}

function normalizarVenda(venda) {
  return {
    id: venda.id,
    nome: venda.nome,
    cpf: venda.cpf,
    email: venda.email,
    telefone: venda.telefone,
    placa: venda.placa,
    plano: venda.plano,
    status: venda.status || "ativo",
    data_compra: venda.data_compra
  };
}

window.SupabaseCore = {
  clienteSupabase,
  garantirSupabaseConfigurado,
  normalizarListaBeneficios,
  normalizarPlano,
  normalizarVenda,
  temConfiguracaoSupabase
};
