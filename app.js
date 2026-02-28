(function ensureScriptLoader() {
  if (window.__appScriptLoader) return;

  const cache = new Map();

  function load(url) {
    if (cache.has(url)) return cache.get(url);

    const promise = new Promise((resolve, reject) => {
      const script = document.createElement("script");
      script.src = url;
      script.async = false;
      script.onload = () => resolve();
      script.onerror = () => reject(new Error(`Falha ao carregar script: ${url}`));
      document.head.appendChild(script);
    });

    cache.set(url, promise);
    return promise;
  }

  function baseList(baseCandidates) {
    const input = Array.isArray(baseCandidates) ? baseCandidates : [baseCandidates];
    return input.filter(Boolean).map((base) => new URL(".", base));
  }

  async function loadRelative(paths, baseCandidates) {
    const bases = baseList(baseCandidates);
    for (const path of paths) {
      let loaded = false;
      let lastError = null;
      for (const base of bases) {
        const url = new URL(path, base).toString();
        try {
          await load(url);
          loaded = true;
          break;
        } catch (erro) {
          lastError = erro;
        }
      }
      if (!loaded) {
        throw lastError || new Error(`Falha ao carregar script: ${path}`);
      }
    }
  }

  window.__appScriptLoader = { loadRelative };
})();

(function loadAppModules() {
  const localizarBaseScript = (nomeArquivo) => {
    const scripts = Array.from(document.scripts || []);
    const alvo = scripts.find((script) => {
      if (!script.src) return false;
      try {
        return new URL(script.src, window.location.href).pathname.endsWith(`/${nomeArquivo}`);
      } catch {
        return false;
      }
    });
    return new URL(".", (alvo && alvo.src) || window.location.href);
  };

  const basePrincipal = localizarBaseScript("app.js");
  const baseAlternativa = new URL("../", basePrincipal);

  window.__appLoaders = window.__appLoaders || {};

  window.__appLoaders.app = window.__appScriptLoader.loadRelative([
    "js/app/shared.js",
    "js/app/public-pages.js",
    "js/app/admin-pages.js",
    "js/app/main.js"
  ], [basePrincipal, baseAlternativa]);

  const waitDom = new Promise((resolve) => {
    if (document.readyState === "loading") {
      document.addEventListener("DOMContentLoaded", resolve, { once: true });
      return;
    }
    resolve();
  });

  Promise.all([
    window.__appLoaders.supabase || Promise.resolve(),
    window.__appLoaders.components || Promise.resolve(),
    window.__appLoaders.app,
    waitDom
  ])
    .then(() => {
      const faltando = [];
      if (!window.AppShared) faltando.push("AppShared");
      if (!window.AppPublicPages) faltando.push("AppPublicPages");
      if (!window.AppAdminPages) faltando.push("AppAdminPages");
      if (!window.AppMain) faltando.push("AppMain");
      if (!window.APIPlanos) faltando.push("APIPlanos");
      if (!window.APIVendas) faltando.push("APIVendas");
      if (!window.APIAuth) faltando.push("APIAuth");
      if (window.__supabaseBootError) faltando.push(window.__supabaseBootError);
      if (faltando.length) {
        throw new Error(`Modulos nao inicializados: ${faltando.join(", ")}`);
      }
      if (window.AppMain && typeof window.AppMain.iniciarAplicacao === "function") {
        window.AppMain.iniciarAplicacao();
      }
    })
    .catch((erro) => {
      console.error("Falha ao iniciar app:", erro);
      const toast = document.querySelector("#toast");
      if (toast) {
        toast.textContent = `Falha ao iniciar app: ${erro.message || erro}`;
        toast.className = "toast error show";
      }
    });
})();
