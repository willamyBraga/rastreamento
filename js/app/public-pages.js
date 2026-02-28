(function initPublicPagesModule() {
  const shared = window.AppShared || {};
  const selecionar = shared.selecionar || ((seletor) => document.querySelector(seletor));
  const mostrarToast = shared.mostrarToast || ((mensagem) => console.warn(mensagem));
  const mensagemErroSupabase = shared.mensagemErroSupabase || ((erro) => (erro && (erro.message || String(erro))) || "Erro desconhecido.");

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
      const detalhe = mensagemErroSupabase(erro);
      gradePlanos.innerHTML = `<article class="plan-card"><h3>Erro ao carregar planos</h3><p>${detalhe}</p></article>`;
      mostrarToast(`Falha ao carregar planos: ${detalhe}`, "error");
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

    if (campoCpf) {
      campoCpf.addEventListener("input", () => {
        let v = campoCpf.value.replace(/\D/g, "").slice(0, 11);
        v = v.replace(/(\d{3})(\d)/, "$1.$2").replace(/(\d{3})(\d)/, "$1.$2").replace(/(\d{3})(\d{1,2})$/, "$1-$2");
        campoCpf.value = v;
      });
    }

    if (campoTelefone) {
      campoTelefone.addEventListener("input", () => {
        let v = campoTelefone.value.replace(/\D/g, "").slice(0, 11);
        v = v.replace(/^(\d{2})(\d)/, "($1) $2").replace(/(\d{5})(\d{1,4})$/, "$1-$2");
        campoTelefone.value = v;
      });
    }

    if (campoPlaca) {
      campoPlaca.addEventListener("input", () => {
        campoPlaca.value = campoPlaca.value.toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, 7);
      });
    }

    formulario.addEventListener("submit", async (evento) => {
      evento.preventDefault();
      const campos = {
        nome: selecionar("#nome").value.trim(),
        cpf: selecionar("#cpf").value.trim(),
        email: selecionar("#email").value.trim(),
        telefone: selecionar("#telefone").value.trim(),
        placa: selecionar("#placa").value.trim(),
        plano: planoSelecionado.nome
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

  window.AppPublicPages = {
    configurarLandingPlanos,
    configurarCheckout,
    configurarLoginAdmin
  };
})();
