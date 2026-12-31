(function iniciarVersao() {
  const build = window.INCLUSAO_BUILD || {};
  const script = document.querySelector("script[src*='versao.js'], script[src*='versao-build.js']");
  const raiz = script?.getAttribute("src")?.includes("../") ? "../" : "";

  function textoVersao(versao) {
    return versao ? `Versão ${versao}` : "Versão indisponível";
  }

  function pintar(versao) {
    document.querySelectorAll("[data-versao]").forEach((alvo) => {
      alvo.textContent = textoVersao(versao);
    });
  }

  function navegador() {
    const ua = navigator.userAgent || "";
    if (/Edg\//.test(ua)) return "Microsoft Edge";
    if (/SamsungBrowser\//.test(ua)) return "Samsung Internet";
    if (/CriOS\//.test(ua)) return "Chrome no iPhone";
    if (/FxiOS\//.test(ua)) return "Firefox no iPhone";
    if (/Chrome\//.test(ua) && /Android/.test(ua)) return "Chrome no Android";
    if (/Chrome\//.test(ua)) return "Chrome";
    if (/Safari\//.test(ua) && /iPhone|iPad/.test(ua)) return "Safari no iPhone ou iPad";
    if (/Safari\//.test(ua)) return "Safari";
    if (/Firefox\//.test(ua)) return "Firefox";
    return "Navegador não identificado";
  }

  function plataforma() {
    const ua = navigator.userAgent || "";
    if (/iPhone/.test(ua)) return "iPhone";
    if (/iPad/.test(ua)) return "iPad";
    if (/Android/.test(ua)) return "Android";
    if (/Mac OS X/.test(ua)) return "macOS";
    if (/Windows/.test(ua)) return "Windows";
    return navigator.platform || "Não identificada";
  }

  function pagamentoEmAndamento() {
    const pix = document.querySelector("#pix");
    return Boolean(pix && pix.open);
  }

  function carrinhoComItens() {
    try {
      const itens = JSON.parse(sessionStorage.getItem("carrinho") || "[]");
      return Array.isArray(itens) && itens.length > 0;
    } catch {
      return false;
    }
  }

  function mostrarAtualizacao(remota) {
    const existente = document.querySelector("#aviso-atualizacao");
    const bloqueado = pagamentoEmAndamento();
    if (existente) {
      if (bloqueado || existente.querySelector("button")) return;
      existente.remove();
    }
    const aviso = document.createElement("p");
    aviso.id = "aviso-atualizacao";
    aviso.className = "aviso-atualizacao";
    aviso.setAttribute("role", "status");
    aviso.textContent = bloqueado
      ? `Há uma versão mais recente (${remota.versao}). Ela será oferecida quando o pagamento terminar.`
      : `Há uma versão mais recente (${remota.versao}). `;
    if (!bloqueado) {
      const botao = document.createElement("button");
      botao.type = "button";
      botao.className = "botao botao-secundario";
      botao.textContent = carrinhoComItens() ? "Atualizar e manter o carrinho" : "Atualizar agora";
      botao.addEventListener("click", () => {
        if (pagamentoEmAndamento()) return;
        location.reload();
      });
      aviso.append(botao);
    }
    document.body.prepend(aviso);
  }

  async function lerRemota() {
    const resposta = await fetch(`${raiz}version.json?agora=${Date.now()}`, { cache: "no-store" });
    if (!resposta.ok) throw new Error("versao");
    return resposta.json();
  }

  function preencherSistema(dados) {
    const lista = document.querySelector("#info-sistema");
    if (!lista) return;
    const linhas = [
      ["Nome do sistema", dados.nome || "Inclusão no Cotidiano"],
      ["Versão em execução", dados.versao || build.versao || "Não disponível"],
      ["Identificador do build", dados.buildId || build.buildId || "Não disponível"],
      ["Commit da publicação", dados.commit || build.commit || "Não disponível"],
      ["Data e hora do deploy", dados.publicadoEm || "Ainda não publicado"],
      ["Ambiente", dados.ambiente || build.ambiente || "Não disponível"],
      ["Plataforma", `${dados.plataforma || "GitHub Pages"} · ${plataforma()}`],
      ["Navegador", navegador()],
    ];
    lista.replaceChildren();
    linhas.forEach(([rotulo, valor]) => {
      const item = document.createElement("div");
      const dt = document.createElement("dt");
      const dd = document.createElement("dd");
      dt.textContent = rotulo;
      dd.textContent = valor;
      item.append(dt, dd);
      lista.append(item);
    });
    const copiar = document.querySelector("#copiar-info-sistema");
    if (copiar && !copiar.dataset.pronto) {
      copiar.dataset.pronto = "sim";
      copiar.addEventListener("click", async () => {
        const texto = linhas.map(([rotulo, valor]) => `${rotulo}: ${valor}`).join("\n");
        let ok = false;
        try {
          await navigator.clipboard.writeText(texto);
          ok = true;
        } catch {
          const area = document.createElement("textarea");
          area.value = texto;
          area.setAttribute("readonly", "");
          area.style.position = "fixed";
          area.style.left = "-9999px";
          document.body.append(area);
          area.select();
          ok = document.execCommand("copy");
          area.remove();
        }
        copiar.textContent = ok ? "Informações copiadas" : "Não foi possível copiar";
        let areaManual = document.querySelector("#info-sistema-copia");
        if (!ok) {
          if (!areaManual) {
            areaManual = document.createElement("textarea");
            areaManual.id = "info-sistema-copia";
            areaManual.className = "info-sistema-copia";
            areaManual.setAttribute("readonly", "");
            areaManual.setAttribute("aria-label", "Informações do sistema para copiar manualmente");
            copiar.after(areaManual);
          }
          areaManual.value = texto;
          areaManual.hidden = false;
          areaManual.focus();
          areaManual.select();
        } else if (areaManual) {
          areaManual.hidden = true;
        }
      });
    }
  }

  pintar(build.versao);
  preencherSistema({
    nome: "Inclusão no Cotidiano",
    versao: build.versao,
    buildId: build.buildId,
    commit: build.commit,
    ambiente: build.ambiente,
    publicadoEm: null,
    plataforma: "GitHub Pages",
  });

  lerRemota().then((remota) => {
    const carregada = build.buildId || build.versao;
    if (remota.buildId && carregada && remota.buildId !== carregada) {
      pintar(carregada);
      mostrarAtualizacao(remota);
    } else {
      pintar(remota.versao || build.versao);
    }
    preencherSistema(remota);
  }).catch(() => {
    pintar(build.versao);
  });

  document.addEventListener("visibilitychange", () => {
    if (document.visibilityState !== "visible") return;
    lerRemota().then((remota) => {
      const carregada = build.buildId || build.versao;
      if (remota.buildId && carregada && remota.buildId !== carregada) mostrarAtualizacao(remota);
    }).catch(() => {});
  });

  document.querySelector("#pix")?.addEventListener("close", () => {
    lerRemota().then((remota) => {
      const carregada = build.buildId || build.versao;
      if (remota.buildId && carregada && remota.buildId !== carregada) mostrarAtualizacao(remota);
    }).catch(() => {});
  });
})();
