(function initComponentesUi() {
  const helpers = window.ComponentesHelpers || {};
  const paraListaBeneficios = helpers.paraListaBeneficios || (() => []);

  const ComponentesUI = {
    formatarMoeda(valor) {
      return Number(valor || 0).toLocaleString("pt-BR", {
        style: "currency",
        currency: "BRL"
      });
    },

    cardPlano(plano) {
      const classe = `${plano.mais_popular ? "popular" : ""} ${plano.destaque ? "premium" : ""}`.trim();
      const beneficios = paraListaBeneficios(plano.beneficios)
        .map((item) => `<li>${item}</li>`)
        .join("");
      const badge = plano.mais_popular ? '<span class="badge">Mais popular</span>' : "";
      const estiloBotao = plano.mais_popular ? "btn-accent" : "btn-primary";

      return `
        <article class="plan-card reveal ${classe}">
          ${badge}
          <h3>Plano ${plano.nome}</h3>
          <p class="price">${this.formatarMoeda(plano.preco)}<span>/${plano.periodo || "mes"}</span></p>
          <ul>${beneficios || "<li>Sem beneficios cadastrados</li>"}</ul>
          <a class="btn ${estiloBotao}" href="checkout.html?plano_id=${encodeURIComponent(plano.id)}">Contratar</a>
        </article>
      `;
    },

    linhaVenda(venda) {
      const dataCompra = new Date(venda.data_compra).toLocaleString("pt-BR");
      const proximoStatus = venda.status === "ativo" ? "inativo" : "ativo";
      return `
        <tr>
          <td>${venda.nome}</td>
          <td>${venda.email}</td>
          <td>${venda.telefone}</td>
          <td>${venda.placa}</td>
          <td>${venda.plano}</td>
          <td><span class="status-pill status-${venda.status}">${venda.status}</span></td>
          <td>${dataCompra}</td>
          <td class="acoes-planos">
            <button class="btn btn-ghost" data-acao="detalhes-cliente" data-id="${venda.id}">Detalhes</button>
            <button class="btn btn-ghost" data-acao="trocar-status" data-id="${venda.id}" data-status="${proximoStatus}">Marcar ${proximoStatus}</button>
          </td>
        </tr>
      `;
    },

    linhaPlano(plano) {
      const iconeBooleano = (valor) =>
        valor
          ? '<i class="bi bi-check-lg" aria-hidden="true"></i>'
          : '<i class="bi bi-x-lg" aria-hidden="true"></i>';

      return `
        <tr data-id="${plano.id}">
          <td><strong>${plano.nome || "-"}</strong></td>
          <td>${this.formatarMoeda(plano.preco)}</td>
          <td>${plano.periodo || "mes"}</td>
          <td>${paraListaBeneficios(plano.beneficios).slice(0, 2).join(", ")}${paraListaBeneficios(plano.beneficios).length > 2 ? "..." : ""}</td>
          <td><span class="status-pill ${plano.mais_popular ? "status-ativo" : "status-inativo"}" title="${plano.mais_popular ? "Sim" : "Nao"}">${iconeBooleano(plano.mais_popular)}</span></td>
          <td><span class="status-pill ${plano.destaque ? "status-ativo" : "status-inativo"}" title="${plano.destaque ? "Sim" : "Nao"}">${iconeBooleano(plano.destaque)}</span></td>
          <td><span class="status-pill ${plano.ativo ? "status-ativo" : "status-inativo"}" title="${plano.ativo ? "Sim" : "Nao"}">${iconeBooleano(plano.ativo)}</span></td>
          <td class="acoes-planos">
            <button class="btn btn-ghost btn-icon" data-acao="detalhes-plano" title="Detalhes" aria-label="Detalhes">
              <i class="bi bi-eye"></i>
            </button>
            <button class="btn btn-primary btn-icon" data-acao="editar-plano" title="Editar" aria-label="Editar">
              <i class="bi bi-pencil-square"></i>
            </button>
            <button class="btn btn-ghost btn-icon" data-acao="excluir-plano" title="Excluir" aria-label="Excluir">
              <i class="bi bi-trash"></i>
            </button>
          </td>
        </tr>
      `;
    }
  };

  window.ComponentesUI = ComponentesUI;
})();
