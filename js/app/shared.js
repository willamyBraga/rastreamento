function selecionar(seletor) {
  return document.querySelector(seletor);
}

function mostrarToast(mensagem, tipo = "success") {
  const toast = selecionar("#toast");
  if (!toast) return;
  toast.textContent = mensagem;
  toast.className = `toast ${tipo} show`;
  setTimeout(() => toast.classList.remove("show"), 2500);
}

function configurarTema() {
  const botaoTema = selecionar("#alternar-tema");
  document.body.dataset.theme = "light";
  if (!botaoTema) return;

  const atualizarIcone = () => {
    const escuro = document.body.dataset.theme === "dark";
    botaoTema.innerHTML = escuro
      ? '<i class="bi bi-moon-stars-fill" aria-hidden="true"></i>'
      : '<i class="bi bi-sun-fill" aria-hidden="true"></i>';
  };

  atualizarIcone();
  botaoTema.addEventListener("click", () => {
    document.body.dataset.theme = document.body.dataset.theme === "dark" ? "light" : "dark";
    atualizarIcone();
  });
}

function mensagemErroSupabase(erro) {
  if (!erro) return "Erro desconhecido.";
  const msg = erro.message || String(erro);
  if (msg.includes("perfis_admin")) return "Tabela perfis_admin ausente ou sem policy. Execute sql/admin_setup.sql.";
  if (msg.includes("Invalid login credentials")) return "Email ou senha invalidos.";
  if (msg.includes("Email not confirmed")) return "Email ainda nao confirmado no Supabase Auth.";
  if (msg.includes("Failed to fetch")) return "Falha de rede/CORS ao acessar Supabase. Se abriu via file://, rode em servidor local (ex: Live Server).";
  if (msg.includes("JWT")) return "Chave anon invalida ou expirou.";
  if (msg.includes("permission denied")) return "Sem permissao (RLS/policy). Verifique as policies da tabela.";
  if (msg.includes("relation") && msg.includes("does not exist")) return "Tabela nao existe no Supabase.";
  return msg;
}

function preencherModal(containerId, pares) {
  const container = selecionar(containerId);
  if (!container) return;
  container.innerHTML = pares
    .map(([rotulo, valor]) => `<div><strong>${rotulo}:</strong><p>${valor ?? "-"}</p></div>`)
    .join("");
}

function abrirModal(modalId) {
  const modal = selecionar(`#${modalId}`);
  if (!modal) return;
  modal.classList.remove("hidden");
}

function fecharModal(modalId) {
  const modal = selecionar(`#${modalId}`);
  if (!modal) return;
  modal.classList.add("hidden");
}

function configurarBotoesModal() {
  document.querySelectorAll("[data-fechar-modal]").forEach((botao) => {
    botao.addEventListener("click", () => fecharModal(botao.dataset.fecharModal));
  });
}

window.AppShared = {
  selecionar,
  mostrarToast,
  configurarTema,
  mensagemErroSupabase,
  preencherModal,
  abrirModal,
  fecharModal,
  configurarBotoesModal
};
