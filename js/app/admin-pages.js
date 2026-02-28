(function initAdminPagesModule() {
  const shared = window.AppShared || {};
  const selecionar = shared.selecionar || ((seletor) => document.querySelector(seletor));
  const mostrarToast = shared.mostrarToast || ((mensagem) => console.warn(mensagem));
  const mensagemErroSupabase = shared.mensagemErroSupabase || ((erro) => (erro && (erro.message || String(erro))) || "Erro desconhecido.");
  const preencherModal = shared.preencherModal || (() => {});
  const abrirModal = shared.abrirModal || (() => {});
  const fecharModal = shared.fecharModal || (() => {});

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
      } catch (erro) {
        console.error(erro);
      }
      window.location.href = "./index.html";
    });
  }

  function calcularResumo(vendas, planos) {
    const total = vendas.length;
    const ativos = vendas.filter((item) => item.status === "ativo").length;
    const inativos = total - ativos;
    const receita = vendas.reduce((soma, item) => {
      const plano = planos.find((p) => p.nome === item.plano);
      return soma + Number((plano && plano.preco) || 0);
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
        window.APIPlanos.listarPlanos({ somenteAtivos: false })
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
        window.APIPlanos.listarPlanos({ somenteAtivos: false })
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
          ["Data da compra", new Date(venda.data_compra).toLocaleString("pt-BR")]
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
          ["Nome", plano ? plano.nome : "-"],
          ["Preco", window.ComponentesUI.formatarMoeda(plano ? plano.preco : 0)],
          ["Periodo", plano ? plano.periodo : "-"],
          ["Beneficios", (plano && plano.beneficios ? plano.beneficios : []).join(", ")],
          ["Mais popular", plano && plano.mais_popular ? "Sim" : "Nao"],
          ["Destaque", plano && plano.destaque ? "Sim" : "Nao"],
          ["Ativo", plano && plano.ativo ? "Sim" : "Nao"]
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
        campoNome.value = (plano && plano.nome) || "";
        campoPreco.value = Number((plano && plano.preco) || 0);
        campoPeriodo.value = (plano && plano.periodo) || "mes";
        campoBeneficios.value = ((plano && plano.beneficios) || []).join("\n");
        campoPopular.checked = Boolean(plano && plano.mais_popular);
        campoDestaque.checked = Boolean(plano && plano.destaque);
        campoAtivo.checked = Boolean(plano && plano.ativo);
        abrirModal("modal-form-plano");
      }
    });

    if (botaoNovoPlano) {
      botaoNovoPlano.addEventListener("click", () => {
        tituloModalPlano.textContent = "Novo plano";
        formPlanoModal.reset();
        campoPlanoId.value = "";
        campoPeriodo.value = "mes";
        campoAtivo.checked = true;
        abrirModal("modal-form-plano");
      });
    }

    if (formPlanoModal) {
      formPlanoModal.addEventListener("submit", async (evento) => {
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
          ordem: proximaOrdem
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
    }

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

  window.AppAdminPages = {
    validarSessaoAdmin,
    configurarLogoutAdmin,
    configurarPaginaDashboardAdmin,
    configurarPaginaClientes,
    configurarPaginaPlanos
  };
})();
