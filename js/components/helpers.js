(function initComponentesHelpers() {
  function paraListaBeneficios(beneficios) {
    if (Array.isArray(beneficios)) return beneficios.filter(Boolean);
    if (typeof beneficios === "string") {
      return beneficios
        .split("\n")
        .map((item) => item.trim())
        .filter(Boolean);
    }
    return [];
  }

  window.ComponentesHelpers = {
    paraListaBeneficios
  };
})();
