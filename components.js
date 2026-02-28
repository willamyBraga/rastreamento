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

(function loadComponentsModules() {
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

  const basePrincipal = localizarBaseScript("components.js");
  const baseAlternativa = new URL("../", basePrincipal);

  window.__appLoaders = window.__appLoaders || {};
  window.__appLoaders.components = window.__appScriptLoader.loadRelative([
    "js/components/helpers.js",
    "js/components/ui.js"
  ], [basePrincipal, baseAlternativa]);
})();
