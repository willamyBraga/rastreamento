function iniciarAplicacao() {
  const appShared = window.AppShared || {};
  const appPublic = window.AppPublicPages || {};
  const appAdmin = window.AppAdminPages || {};

  const configurarTema = appShared.configurarTema || (() => {});
  const configurarBotoesModal = appShared.configurarBotoesModal || (() => {});
  const configurarLandingPlanos = appPublic.configurarLandingPlanos || (() => {});
  const configurarCheckout = appPublic.configurarCheckout || (() => {});
  const configurarLoginAdmin = appPublic.configurarLoginAdmin || (() => {});
  const configurarPaginaDashboardAdmin = appAdmin.configurarPaginaDashboardAdmin || (() => {});
  const configurarPaginaClientes = appAdmin.configurarPaginaClientes || (() => {});
  const configurarPaginaPlanos = appAdmin.configurarPaginaPlanos || (() => {});

  configurarTema();
  configurarBotoesModal();
  configurarLandingPlanos();
  configurarCheckout();
  configurarLoginAdmin();
  configurarPaginaDashboardAdmin();
  configurarPaginaClientes();
  configurarPaginaPlanos();
}

window.AppMain = {
  iniciarAplicacao
};
