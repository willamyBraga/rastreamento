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

async function validarSessaoAdmin() {
  const pagina = document.body.dataset.page || "";
  if (!pagina.startsWith("admin-") || pagina === "admin-login") return true;

  try {
    const sessao = await window.APIAuth.sessaoAtual();
    const admin = sessao ? await window.APIAuth.ehAdmin() : false;
    if (!sessao || !admin) {
      window.location.href = "./index.html";
      return false;
    }
    document.body.classList.remove("admin-bloqueado");
    return true;
  } catch (erro) {
    console.error(erro);
    window.location.href = "./index.html";
    return false;
  }
}

function configurarLogoutAdmin() {
  const botaoSair = selecionar("#botao-sair");
  if (!botaoSair) return;
  botaoSair.addEventListener("click", async () => {
    try {
      await window.APIAuth.sairAdmin();
    } catch {}
    window.location.href = "./index.html";
  });
}

async function configurarLandingPlanos() {
  const gradePlanos = selecionar("#grade-planos");
  if (!gradePlanos) return;
  try {
    const planos = await window.APIPlanos.listarPlanos({ somenteAtivos: true });
    if (!planos.length) {
      gradePlanos.innerHTML = '<article class="plan-card"><h3>Sem planos ativos</h3><p>Ative os planos no dashboard.</p></article>';
      return;
    }
    gradePlanos.innerHTML = planos.map((plano) => window.ComponentesUI.cardPlano(plano)).join("");
  } catch (erro) {
    console.error(erro);
    gradePlanos.innerHTML = '<article class="plan-card"><h3>Erro ao carregar planos</h3><p>Verifique a conexao com o Supabase.</p></article>';
    mostrarToast("Nao foi possivel carregar os planos.", "error");
  }
}

async function configurarCheckout() {
  const formulario = selecionar("#form-checkout");
  if (!formulario) return;

  const parametros = new URLSearchParams(window.location.search);
  const planoId = parametros.get("plano_id");
  const nomePlanoAntigo = parametros.get("plano");
  const campoPlano = selecionar("#plano");
  const campoPlanoId = selecionar("#plano-id");
  const campoCpf = selecionar("#cpf");
  const campoTelefone = selecionar("#telefone");
  const campoPlaca = selecionar("#placa");
  let planoSelecionado = null;

  try {
    if (planoId) planoSelecionado = await window.APIPlanos.buscarPlanoPorId(planoId);
    if (!planoSelecionado && nomePlanoAntigo) {
      const todos = await window.APIPlanos.listarPlanos({ somenteAtivos: false });
      planoSelecionado = todos.find((plano) => plano.nome === nomePlanoAntigo) || null;
    }
    if (!planoSelecionado) {
      const ativos = await window.APIPlanos.listarPlanos({ somenteAtivos: true });
      planoSelecionado = ativos[0] || null;
    }
  } catch (erro) {
    console.error(erro);
  }

  if (!planoSelecionado) {
    mostrarToast("Nao foi possivel definir o plano.", "error");
    return;
  }

  const textoPlano = `Plano ${planoSelecionado.nome} - ${window.ComponentesUI.formatarMoeda(planoSelecionado.preco)}/${planoSelecionado.periodo}`;
  campoPlano.value = textoPlano;
  campoPlanoId.value = planoSelecionado.id;

  campoCpf?.addEventListener("input", () => {
    let v = campoCpf.value.replace(/\D/g, "").slice(0, 11);
    v = v.replace(/(\d{3})(\d)/, "$1.$2").replace(/(\d{3})(\d)/, "$1.$2").replace(/(\d{3})(\d{1,2})$/, "$1-$2");
    campoCpf.value = v;
  });
  campoTelefone?.addEventListener("input", () => {
    let v = campoTelefone.value.replace(/\D/g, "").slice(0, 11);
    v = v.replace(/^(\d{2})(\d)/, "($1) $2").replace(/(\d{5})(\d{1,4})$/, "$1-$2");
    campoTelefone.value = v;
  });
  campoPlaca?.addEventListener("input", () => {
    campoPlaca.value = campoPlaca.value.toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, 7);
  });

  formulario.addEventListener("submit", async (evento) => {
    evento.preventDefault();
    const campos = {
      nome: selecionar("#nome").value.trim(),
      cpf: selecionar("#cpf").value.trim(),
      email: selecionar("#email").value.trim(),
      telefone: selecionar("#telefone").value.trim(),
      placa: selecionar("#placa").value.trim(),
      plano: planoSelecionado.nome,
    };

    const erros = {};
    if (campos.nome.length < 3) erros.nome = "Informe o nome completo.";
    if (!/^\d{3}\.\d{3}\.\d{3}-\d{2}$/.test(campos.cpf)) erros.cpf = "CPF invalido.";
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(campos.email)) erros.email = "Email invalido.";
    if (!/^\(\d{2}\) \d{5}-\d{4}$/.test(campos.telefone)) erros.telefone = "Telefone invalido.";
    if (!/^[A-Z0-9]{7}$/.test(campos.placa)) erros.placa = "Placa invalida.";

    formulario.querySelectorAll(".field-group").forEach((grupo) => {
      const campo = grupo.querySelector("input");
      const erro = grupo.querySelector(".error");
      if (!campo || !erro) return;
      erro.textContent = erros[campo.name] || "";
      campo.style.borderColor = erros[campo.name] ? "var(--danger)" : "var(--line)";
    });
    if (Object.keys(erros).length) {
      mostrarToast("Revise os campos destacados.", "error");
      return;
    }

    const botao = selecionar("#botao-enviar");
    botao.disabled = true;
    botao.querySelector(".btn-text").classList.add("hidden");
    botao.querySelector(".btn-loader").classList.remove("hidden");

    try {
      await window.APIVendas.criarVenda(campos);
      formulario.reset();
      campoPlano.value = textoPlano;
      campoPlanoId.value = planoSelecionado.id;
      selecionar("#mensagem-sucesso").classList.remove("hidden");
      mostrarToast("Compra finalizada com sucesso.", "success");
    } catch (erro) {
      console.error(erro);
      mostrarToast("Erro ao finalizar compra.", "error");
    } finally {
      botao.disabled = false;
      botao.querySelector(".btn-text").classList.remove("hidden");
      botao.querySelector(".btn-loader").classList.add("hidden");
    }
  });
}

async function configurarLoginAdmin() {
  const formulario = selecionar("#form-login-admin");
  if (!formulario) return;

  try {
    const sessao = await window.APIAuth.sessaoAtual();
    if (sessao && (await window.APIAuth.ehAdmin())) {
      window.location.href = "./dashboard.html";
      return;
    }
  } catch (erro) {
    console.error(erro);
    mostrarToast(mensagemErroSupabase(erro), "error");
  }

  formulario.addEventListener("submit", async (evento) => {
    evento.preventDefault();
    const email = selecionar("#email-login").value.trim();
    const senha = selecionar("#senha-login").value.trim();
    const botao = selecionar("#botao-login-admin");

    if (!email || !senha) {
      mostrarToast("Informe email e senha.", "error");
      return;
    }

    botao.disabled = true;
    try {
      await window.APIAuth.entrarAdmin(email, senha);
      const admin = await window.APIAuth.ehAdmin();
      if (!admin) {
        await window.APIAuth.sairAdmin();
        mostrarToast("Usuario sem permissao de administrador.", "error");
        return;
      }
      window.location.href = "./dashboard.html";
    } catch (erro) {
      console.error(erro);
      mostrarToast(mensagemErroSupabase(erro), "error");
    } finally {
      botao.disabled = false;
    }
  });
}

function calcularResumo(vendas, planos) {
  const total = vendas.length;
  const ativos = vendas.filter((item) => item.status === "ativo").length;
  const inativos = total - ativos;
  const receita = vendas.reduce((soma, item) => {
    const plano = planos.find((p) => p.nome === item.plano);
    return soma + Number(plano?.preco || 0);
  }, 0);
  return { total, ativos, inativos, receita };
}

function renderizarResumo(vendas, planos) {
  const metricVendas = selecionar("#metric-vendas");
  const metricAtivos = selecionar("#metric-ativos");
  const metricInativos = selecionar("#metric-inativos");
  const metricReceita = selecionar("#metric-receita");
  if (!metricVendas || !metricAtivos || !metricInativos || !metricReceita) return;

  const resumo = calcularResumo(vendas, planos);
  metricVendas.textContent = String(resumo.total);
  metricAtivos.textContent = String(resumo.ativos);
  metricInativos.textContent = String(resumo.inativos);
  metricReceita.textContent = window.ComponentesUI.formatarMoeda(resumo.receita);
}

async function configurarPaginaDashboardAdmin() {
  if (document.body.dataset.page !== "admin-dashboard") return;
  if (!(await validarSessaoAdmin())) return;
  configurarLogoutAdmin();

  try {
    const [vendas, planos] = await Promise.all([
      window.APIVendas.listarVendas(),
      window.APIPlanos.listarPlanos({ somenteAtivos: false }),
    ]);
    renderizarResumo(vendas, planos);
  } catch (erro) {
    console.error(erro);
    mostrarToast("Falha ao carregar resumo.", "error");
  }
}

async function configurarPaginaClientes() {
  if (document.body.dataset.page !== "admin-clientes") return;
  if (!(await validarSessaoAdmin())) return;
  configurarLogoutAdmin();

  const corpoTabelaVendas = selecionar("#corpo-tabela-vendas");
  const entradaBusca = selecionar("#entrada-busca");
  const filtroPlano = selecionar("#filtro-plano");
  let vendas = [];
  let planos = [];

  const renderTabela = () => {
    const busca = (entradaBusca.value || "").toLowerCase();
    const plano = filtroPlano.value;
    const filtradas = vendas.filter((venda) => {
      const okBusca = !busca || venda.nome.toLowerCase().includes(busca) || venda.email.toLowerCase().includes(busca);
      const okPlano = !plano || venda.plano === plano;
      return okBusca && okPlano;
    });

    corpoTabelaVendas.innerHTML = filtradas.length
      ? filtradas.map((venda) => window.ComponentesUI.linhaVenda(venda)).join("")
      : '<tr><td colspan="8">Nenhuma venda encontrada.</td></tr>';
  };

  const carregar = async () => {
    const [v, p] = await Promise.all([
      window.APIVendas.listarVendas(),
      window.APIPlanos.listarPlanos({ somenteAtivos: false }),
    ]);
    vendas = v;
    planos = p;
    filtroPlano.innerHTML = `<option value="">Todos os planos</option>${planos.map((plano) => `<option value="${plano.nome}">${plano.nome}</option>`).join("")}`;
    renderTabela();
  };

  corpoTabelaVendas.addEventListener("click", async (evento) => {
    const botao = evento.target.closest("button[data-acao]");
    if (!botao) return;

    const id = botao.dataset.id;
    const venda = vendas.find((item) => item.id === id);
    if (!venda) return;

    if (botao.dataset.acao === "detalhes-cliente") {
      preencherModal("#conteudo-modal-cliente", [
        ["Nome", venda.nome],
        ["CPF", venda.cpf],
        ["Email", venda.email],
        ["Telefone", venda.telefone],
        ["Placa", venda.placa],
        ["Plano", venda.plano],
        ["Status", venda.status],
        ["Data da compra", new Date(venda.data_compra).toLocaleString("pt-BR")],
      ]);
      abrirModal("modal-cliente");
      return;
    }

    if (botao.dataset.acao === "trocar-status") {
      try {
        await window.APIVendas.atualizarStatus(id, botao.dataset.status);
        await carregar();
        mostrarToast("Status atualizado.", "success");
      } catch (erro) {
        console.error(erro);
        mostrarToast("Erro ao atualizar status.", "error");
      }
    }
  });

  entradaBusca.addEventListener("input", renderTabela);
  filtroPlano.addEventListener("change", renderTabela);

  const offVendas = window.APIVendas.inscreverMudancasVendas(carregar);
  const offSessao = window.APIAuth.aoAlterarSessao((sessao) => {
    if (!sessao) window.location.href = "./index.html";
  });
  window.addEventListener("beforeunload", () => {
    offVendas();
    offSessao();
  });

  try {
    await carregar();
  } catch (erro) {
    console.error(erro);
    mostrarToast("Falha ao carregar clientes.", "error");
  }
}

async function configurarPaginaPlanos() {
  if (document.body.dataset.page !== "admin-planos") return;
  if (!(await validarSessaoAdmin())) return;
  configurarLogoutAdmin();

  const corpoTabelaPlanos = selecionar("#corpo-tabela-planos");
  const botaoNovoPlano = selecionar("#abrir-modal-novo-plano");
  const formPlanoModal = selecionar("#form-plano-modal");
  const tituloModalPlano = selecionar("#titulo-modal-plano");
  const campoPlanoId = selecionar("#plano-modal-id");
  const campoNome = selecionar("#plano-modal-nome");
  const campoPreco = selecionar("#plano-modal-preco");
  const campoPeriodo = selecionar("#plano-modal-periodo");
  const campoBeneficios = selecionar("#plano-modal-beneficios");
  const campoPopular = selecionar("#plano-modal-popular");
  const campoDestaque = selecionar("#plano-modal-destaque");
  const campoAtivo = selecionar("#plano-modal-ativo");
  let planos = [];

  const carregar = async () => {
    planos = await window.APIPlanos.listarPlanos({ somenteAtivos: false });
    corpoTabelaPlanos.innerHTML = planos.map((plano) => window.ComponentesUI.linhaPlano(plano)).join("");
  };

  corpoTabelaPlanos.addEventListener("click", async (evento) => {
    const botao = evento.target.closest("button[data-acao]");
    if (!botao) return;

    const linha = evento.target.closest("tr");
    const id = linha.dataset.id;
    const plano = planos.find((item) => item.id === id);

    if (botao.dataset.acao === "detalhes-plano") {
      preencherModal("#conteudo-modal-plano", [
        ["Nome", plano?.nome],
        ["Preco", window.ComponentesUI.formatarMoeda(plano?.preco)],
        ["Periodo", plano?.periodo],
        ["Beneficios", (plano?.beneficios || []).join(", ")],
        ["Mais popular", plano?.mais_popular ? "Sim" : "Nao"],
        ["Destaque", plano?.destaque ? "Sim" : "Nao"],
        ["Ativo", plano?.ativo ? "Sim" : "Nao"],
      ]);
      abrirModal("modal-plano");
      return;
    }

    if (botao.dataset.acao === "excluir-plano") {
      if (!window.confirm("Deseja realmente excluir este plano?")) return;
      try {
        await window.APIPlanos.excluirPlano(id);
        await carregar();
        mostrarToast("Plano excluido com sucesso.", "success");
      } catch (erro) {
        console.error(erro);
        mostrarToast("Erro ao excluir plano.", "error");
      }
      return;
    }

    if (botao.dataset.acao === "editar-plano") {
      tituloModalPlano.textContent = "Editar plano";
      campoPlanoId.value = id;
      campoNome.value = plano?.nome || "";
      campoPreco.value = Number(plano?.preco || 0);
      campoPeriodo.value = plano?.periodo || "mes";
      campoBeneficios.value = (plano?.beneficios || []).join("\n");
      campoPopular.checked = Boolean(plano?.mais_popular);
      campoDestaque.checked = Boolean(plano?.destaque);
      campoAtivo.checked = Boolean(plano?.ativo);
      abrirModal("modal-form-plano");
    }
  });

  botaoNovoPlano?.addEventListener("click", () => {
    tituloModalPlano.textContent = "Novo plano";
    formPlanoModal.reset();
    campoPlanoId.value = "";
    campoPeriodo.value = "mes";
    campoAtivo.checked = true;
    abrirModal("modal-form-plano");
  });

  formPlanoModal?.addEventListener("submit", async (evento) => {
    evento.preventDefault();
    const proximaOrdem = planos.reduce((max, item) => Math.max(max, Number(item.ordem || 0)), 0) + 1;
    const payload = {
      nome: campoNome.value.trim(),
      preco: Number(campoPreco.value),
      periodo: campoPeriodo.value.trim() || "mes",
      beneficios: campoBeneficios.value,
      mais_popular: campoPopular.checked,
      destaque: campoDestaque.checked,
      ativo: campoAtivo.checked,
      ordem: proximaOrdem,
    };

    if (!payload.nome || Number.isNaN(payload.preco)) {
      mostrarToast("Preencha nome e preco do novo plano.", "error");
      return;
    }

    try {
      if (campoPlanoId.value) {
        await window.APIPlanos.atualizarPlano(campoPlanoId.value, payload);
        mostrarToast("Plano atualizado com sucesso.", "success");
      } else {
        await window.APIPlanos.criarPlano(payload);
        mostrarToast("Plano criado com sucesso.", "success");
      }
      fecharModal("modal-form-plano");
      await carregar();
    } catch (erro) {
      console.error(erro);
      mostrarToast(mensagemErroSupabase(erro), "error");
    }
  });

  const offPlanos = window.APIPlanos.inscreverMudancasPlanos(carregar);
  const offSessao = window.APIAuth.aoAlterarSessao((sessao) => {
    if (!sessao) window.location.href = "./index.html";
  });
  window.addEventListener("beforeunload", () => {
    offPlanos();
    offSessao();
  });

  try {
    await carregar();
  } catch (erro) {
    console.error(erro);
    mostrarToast("Falha ao carregar planos.", "error");
  }
}

function iniciarAplicacao() {
  configurarTema();
  configurarBotoesModal();
  configurarLandingPlanos();
  configurarCheckout();
  configurarLoginAdmin();
  configurarPaginaDashboardAdmin();
  configurarPaginaClientes();
  configurarPaginaPlanos();
}

document.addEventListener("DOMContentLoaded", iniciarAplicacao);
