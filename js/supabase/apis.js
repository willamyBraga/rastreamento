(function initSupabaseApis() {
  const core = window.SupabaseCore;
  if (!core) {
    window.__supabaseBootError = "SupabaseCore nao inicializado.";
    console.error(window.__supabaseBootError);
    return;
  }

  const {
    clienteSupabase,
    garantirSupabaseConfigurado,
    normalizarListaBeneficios,
    normalizarPlano,
    normalizarVenda,
    temConfiguracaoSupabase
  } = core;

  const APIPlanos = {
    async listarPlanos(opcoes = {}) {
      garantirSupabaseConfigurado();
      const somenteAtivos = opcoes.somenteAtivos !== false;
      const { data, error } = await clienteSupabase.from("planos").select("*").order("ordem", { ascending: true });
      if (error) throw error;
      const planos = data.map(normalizarPlano);
      return somenteAtivos ? planos.filter((plano) => plano.ativo) : planos;
    },

    async buscarPlanoPorId(id) {
      garantirSupabaseConfigurado();
      const { data, error } = await clienteSupabase.from("planos").select("*").eq("id", id).single();
      if (error) throw error;
      return normalizarPlano(data);
    },

    async atualizarPlano(id, dadosPlano) {
      garantirSupabaseConfigurado();
      const payload = {
        nome: dadosPlano.nome,
        preco: Number(dadosPlano.preco),
        periodo: dadosPlano.periodo || "mes",
        beneficios: normalizarListaBeneficios(dadosPlano.beneficios),
        mais_popular: Boolean(dadosPlano.mais_popular),
        destaque: Boolean(dadosPlano.destaque),
        ativo: Boolean(dadosPlano.ativo)
      };
      const { data, error } = await clienteSupabase.from("planos").update(payload).eq("id", id).select().single();
      if (error) throw error;
      return normalizarPlano(data);
    },

    async criarPlano(dadosPlano) {
      garantirSupabaseConfigurado();
      const ordemSegura = Number.isFinite(Number(dadosPlano.ordem))
        ? Number(dadosPlano.ordem)
        : Math.floor(Date.now() / 1000);
      const payload = {
        nome: dadosPlano.nome,
        preco: Number(dadosPlano.preco),
        periodo: dadosPlano.periodo || "mes",
        beneficios: normalizarListaBeneficios(dadosPlano.beneficios),
        mais_popular: Boolean(dadosPlano.mais_popular),
        destaque: Boolean(dadosPlano.destaque),
        ativo: dadosPlano.ativo !== false,
        ordem: ordemSegura
      };
      const { data, error } = await clienteSupabase.from("planos").insert([payload]).select().single();
      if (error) throw error;
      return normalizarPlano(data);
    },

    async excluirPlano(id) {
      garantirSupabaseConfigurado();
      const { error } = await clienteSupabase.from("planos").delete().eq("id", id);
      if (error) throw error;
      return true;
    },

    inscreverMudancasPlanos(aoMudar) {
      if (!clienteSupabase) return () => {};
      const canal = clienteSupabase.channel("planos-realtime").on(
        "postgres_changes",
        { event: "*", schema: "public", table: "planos" },
        aoMudar
      ).subscribe();
      return () => clienteSupabase.removeChannel(canal);
    }
  };

  const APIVendas = {
    async criarVenda(dadosVenda) {
      garantirSupabaseConfigurado();
      const payload = { ...dadosVenda, status: "ativo", data_compra: new Date().toISOString() };
      const { data, error } = await clienteSupabase.from("vendas").insert([payload]).select().single();
      if (error) throw error;
      return normalizarVenda(data);
    },

    async listarVendas() {
      garantirSupabaseConfigurado();
      const { data, error } = await clienteSupabase.from("vendas").select("*").order("data_compra", { ascending: false });
      if (error) throw error;
      return data.map(normalizarVenda);
    },

    async atualizarStatus(id, status) {
      garantirSupabaseConfigurado();
      const { data, error } = await clienteSupabase.from("vendas").update({ status }).eq("id", id).select().single();
      if (error) throw error;
      return normalizarVenda(data);
    },

    inscreverMudancasVendas(aoMudar) {
      if (!clienteSupabase) return () => {};
      const canal = clienteSupabase.channel("vendas-realtime").on(
        "postgres_changes",
        { event: "*", schema: "public", table: "vendas" },
        aoMudar
      ).subscribe();
      return () => clienteSupabase.removeChannel(canal);
    }
  };

  const APIAuth = {
    async sessaoAtual() {
      garantirSupabaseConfigurado();
      const { data, error } = await clienteSupabase.auth.getSession();
      if (error) throw error;
      return data.session;
    },

    async entrarAdmin(email, senha) {
      garantirSupabaseConfigurado();
      const { data, error } = await clienteSupabase.auth.signInWithPassword({ email, password: senha });
      if (error) throw error;
      return data.session;
    },

    async sairAdmin() {
      garantirSupabaseConfigurado();
      const { error } = await clienteSupabase.auth.signOut();
      if (error) throw error;
      return true;
    },

    async ehAdmin() {
      garantirSupabaseConfigurado();
      const sessao = await this.sessaoAtual();
      if (!sessao?.user?.id) return false;
      const { data, error } = await clienteSupabase.from("perfis_admin").select("id").eq("user_id", sessao.user.id).maybeSingle();
      if (error) throw error;
      return Boolean(data?.id);
    },

    aoAlterarSessao(callback) {
      if (!clienteSupabase) return () => {};
      const { data } = clienteSupabase.auth.onAuthStateChange((_evento, sessao) => callback(sessao));
      return () => data.subscription.unsubscribe();
    }
  };

  window.APIPlanos = APIPlanos;
  window.APIVendas = APIVendas;
  window.APIAuth = APIAuth;
  window.temConfiguracaoSupabase = temConfiguracaoSupabase;
})();
