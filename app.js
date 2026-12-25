/**
 * LP Beatstation Studio — Official Website Interactive Engine
 * - Always fetches ./data/site-config.json?v=<timestamp> (no-store)
 * - Safe URL allowlist & DOM textContent rendering (no HTML injection)
 * - Strict STOP & zero infinite loop on BOTH Showcase (10 scenes) and Web Pad Groove
 * - Plan Activation Modal wired to every plan button
 */
(function () {
  const defaults = window.LP_SITE_CONFIG || {};

  const UNSAFE_SCHEMES = ["javascript:", "data:", "vbscript:", "file:", "content:", "intent:", "about:"];
  const BARE_DOMAIN_RE = /^[a-z0-9-]+(\.[a-z0-9-]+)+([:/?#].*)?$/i;

  function safeUrl(raw, fallback) {
    if (typeof raw !== "string") return fallback || "#";
    const trimmed = raw.trim();
    if (!trimmed) return fallback || "#";
    if (trimmed.startsWith("#") || trimmed.startsWith("./")) return trimmed;
    const lower = trimmed.toLowerCase();
    if (UNSAFE_SCHEMES.some((s) => lower.startsWith(s))) return fallback || "#";

    const fixed = trimmed
      .replace(/SEU-USUARIO/gi, "Luizfe224056")
      .replace(/SEU_USUARIO/gi, "Luizfe224056");

    let candidate = fixed;
    if (/^\/\//.test(fixed)) {
      candidate = "https:" + fixed;
    } else if (/^@[a-z0-9._-]+$/i.test(fixed)) {
      candidate = "https://www.instagram.com/" + fixed.slice(1);
    } else if (!/^(https?|mailto):/i.test(fixed) && !/\s/.test(fixed) && !fixed.includes("://") && BARE_DOMAIN_RE.test(fixed)) {
      candidate = "https://" + fixed;
    }

    try {
      const parsed = new URL(candidate);
      if (parsed.protocol === "https:" || parsed.protocol === "http:" || parsed.protocol === "mailto:") {
        return candidate;
      }
    } catch (_) {}
    return fallback || "#";
  }

  let liveConfig = {
    appName: defaults.appName || "LP Beatstation Studio",
    version: defaults.version || "33.0",
    versionCode: defaults.versionCode || 33,
    minAndroid: defaults.minAndroid || "Android 7.0+",
    architecture: defaults.architecture || "Modo Paisagem • Auto-DPI",
    engineSpec: defaults.engineSpec || "DSP 44.1 / 48 kHz • Saída Dupla Bluetooth",
    siteUrl: defaults.siteUrl || "https://luizfe224056.github.io/lp-beatstation/",
    shareMessage: defaults.shareMessage || "Baixe o LP Beatstation Studio para Android:",
    banner: {
      enabled: true,
      badge: "NOVIDADE",
      text: "Versão 33.0 disponível com Saída Dupla Bluetooth aprimorada!",
      linkText: "Baixar agora",
      linkUrl: "#download"
    },
    updateAlert: {
      enabled: true,
      title: "Nova atualização disponível!",
      message: "Confira as melhorias mais recentes do LP Beatstation Studio.",
      publishedAt: ""
    },
    contacts: {
      primaryEmail: defaults.primaryEmail || "lpbeatstation@gmail.com",
      secondaryEmail: defaults.secondaryEmail || "luuiz.amorim@gmail.com",
      whatsappNumber: defaults.whatsappNumber || "+55 21 993038280",
      whatsappUrl: defaults.whatsappUrl || "https://wa.me/5521993038280?text=Ol%C3%A1!%20Vim%20pelo%20site%20do%20LP%20Beatstation%20Studio.",
      instagramUrl: defaults.instagramUrl || "https://www.instagram.com/amorim.lipeh?cnvx=MTNxdWNkeGpsbXhi",
      telegramUrl: defaults.telegramUrl || "",
      youtubeUrl: "",
      tiktokUrl: ""
    },
    downloads: {
      playStoreUrl: defaults.playStoreUrl || "https://play.google.com/store/apps/details?id=com.aistudio.beatstationxl.mpxkqt",
      directApkUrl: defaults.directApkUrl || "https://github.com/Luizfe224056/lp-beatstation/releases/download/latest/LP-Beatstation-Studio-Oficial.apk",
      extraLinks: []
    },
    plans: [
      { id: "free", title: "Modo Grátis", duration: "Para Sempre", price: "R$ 0", billingType: "Kit de Fábrica", description: "Banco A (16 pads) + até 3 áudios próprios, layouts 4×4 / 4×4 MAX / 8×2, DESLIZE, PITCH 16, Tema Dia/Noite e Escala DPI.", ctaLabel: "Baixar Grátis", highlight: false, badge: "" },
      { id: "pass_48h", title: "Passe Baile", duration: "48 Horas", price: "R$ 12,90", billingType: "Compra avulsa • Sem renovação", description: "Ideal para shows e eventos no fim de semana. Libera todos os recursos PRO por 48 horas.", ctaLabel: "Ativar no App", highlight: false, badge: "" },
      { id: "pass_7d", title: "Passe Semana", duration: "7 Dias", price: "R$ 24,90", billingType: "Compra avulsa • Sem renovação", description: "Produção completa, Saída Dupla Bluetooth, Stems e exportação de Kits .ZIP por 7 dias.", ctaLabel: "Ativar no App", highlight: false, badge: "" },
      { id: "monthly", title: "Plano Mensal PRO", duration: "30 Dias", price: "R$ 44,90", billingType: "Assinatura mensal", description: "Todos os 8 bancos (128 pads), janela flutuante, skins, Kits .ZIP ilimitados, Saída Dupla Bluetooth e LP Studio IA.", ctaLabel: "Ativar no App", highlight: false, badge: "" },
      { id: "annual", title: "Plano Anual VIP", duration: "365 Dias", price: "R$ 249,90", billingType: "Assinatura anual", description: "Melhor custo-benefício (equivale a R$ 20,82/mês). Acesso VIP completo por 1 ano inteiro.", ctaLabel: "Quero VIP Anual", highlight: true, badge: "Mais Vendido" }
    ],
    changelog: []
  };

  // ---- Toast helper ----
  const toastEl = document.getElementById("toast");
  let toastTimer = null;
  function showToast(msg) {
    if (!toastEl) return;
    toastEl.textContent = msg;
    toastEl.classList.add("show");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toastEl.classList.remove("show"), 2600);
  }

  // ---- Mobile menu ----
  const navToggle = document.getElementById("navToggle");
  const navLinks = document.getElementById("navLinks");
  if (navToggle && navLinks) {
    navToggle.addEventListener("click", () => navLinks.classList.toggle("open"));
    navLinks.querySelectorAll("a").forEach((a) =>
      a.addEventListener("click", () => navLinks.classList.remove("open"))
    );
  }

  // ---- Plan Activation Modal ----
  const planModal = document.getElementById("planModal");
  const planModalClose = document.getElementById("planModalClose");
  const planModalDuration = document.getElementById("planModalDuration");
  const planModalTitle = document.getElementById("planModalTitle");
  const planModalPrice = document.getElementById("planModalPrice");
  const planModalDesc = document.getElementById("planModalDesc");
  const planModalPlayBtn = document.getElementById("planModalPlayBtn");
  const planModalApkBtn = document.getElementById("planModalApkBtn");
  const planModalWhatsappBtn = document.getElementById("planModalWhatsappBtn");

  function closePlanModal() {
    planModal?.classList.remove("open");
  }

  function openPlanModal(plan) {
    if (!planModal) return;
    if (planModalDuration) planModalDuration.textContent = (plan.duration || "PRO").toUpperCase();
    if (planModalTitle) planModalTitle.textContent = plan.title || "Plano PRO";
    if (planModalPrice) planModalPrice.textContent = plan.price || "Consulte no App";
    if (planModalDesc) planModalDesc.textContent = plan.description || "";
    if (planModalPlayBtn) {
      planModalPlayBtn.href = safeUrl(liveConfig.downloads?.playStoreUrl, "#download");
    }
    if (planModalApkBtn) {
      planModalApkBtn.href = safeUrl(liveConfig.downloads?.directApkUrl, "#download");
    }
    if (planModalWhatsappBtn) {
      const waBase = liveConfig.contacts?.whatsappUrl || "";
      if (waBase) {
        const cleanDigits = (liveConfig.contacts?.whatsappNumber || "").replace(/\D/g, "");
        const msg = `Olá! Quero saber mais sobre o ${plan.title || "Plano PRO"} (${plan.price || ""}) do LP Beatstation Studio.`;
        planModalWhatsappBtn.href = cleanDigits
          ? `https://wa.me/${cleanDigits}?text=${encodeURIComponent(msg)}`
          : safeUrl(waBase, "#suporte");
        planModalWhatsappBtn.style.display = "inline-flex";
      } else {
        planModalWhatsappBtn.style.display = "none";
      }
    }
    planModal.classList.add("open");
  }

  planModalClose?.addEventListener("click", closePlanModal);
  planModal?.addEventListener("click", (e) => {
    if (e.target === planModal) closePlanModal();
  });

  // ---- Dynamic Config Applier ----
  function setOptionalLink(elId, url, label) {
    const el = document.getElementById(elId);
    if (!el) return;
    const trimmed = typeof url === "string" ? url.trim() : "";
    if (!trimmed) {
      el.style.display = "none";
      return;
    }
    el.href = safeUrl(trimmed, "#");
    if (label) el.textContent = label;
    el.style.display = "inline-flex";
  }

  function renderPlans(plans) {
    const grid = document.getElementById("plansGrid");
    if (!grid || !Array.isArray(plans)) return;
    grid.innerHTML = "";
    plans.forEach((p) => {
      const card = document.createElement("article");
      const isFree = p.id === "free" || (p.price || "").trim() === "R$ 0";
      card.className = "plan-card" + (p.highlight ? " best" : "") + (isFree ? " free" : "");

      if (p.badge) {
        const badge = document.createElement("span");
        badge.className = "plan-badge";
        badge.textContent = p.badge;
        card.appendChild(badge);
      }

      const dur = document.createElement("span");
      dur.className = "plan-duration";
      if (isFree) dur.style.color = "var(--emerald)";
      else if (p.highlight) dur.style.color = "var(--magenta)";
      dur.textContent = p.duration || "";

      const title = document.createElement("h3");
      title.className = "plan-title";
      title.textContent = p.title || "";

      const price = document.createElement("div");
      price.className = "plan-price";
      price.textContent = p.price || "";

      const type = document.createElement("div");
      type.className = "plan-type";
      type.textContent = p.billingType || "";

      const desc = document.createElement("p");
      desc.className = "plan-desc";
      desc.textContent = p.description || "";

      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "btn " + (isFree ? "btn-secondary" : p.highlight ? "btn-primary" : "btn-ghost");
      btn.style.minHeight = "44px";
      btn.style.fontSize = "0.86rem";
      btn.textContent = p.ctaLabel || "Ativar no App";
      btn.addEventListener("click", () => openPlanModal(p));

      card.append(dur, title, price, type, desc, btn);
      grid.appendChild(card);
    });
  }

  function applyConfig(cfg) {
    liveConfig = cfg;

    // Text tokens
    document.querySelectorAll("[data-cfg]").forEach((el) => {
      const k = el.getAttribute("data-cfg");
      if (cfg[k] !== undefined && cfg[k] !== null && String(cfg[k]).length > 0) {
        el.textContent = String(cfg[k]);
      }
    });

    const navBrand = document.getElementById("navBrandName");
    if (navBrand && cfg.appName) navBrand.textContent = cfg.appName;

    // Download links
    const playUrl = safeUrl(cfg.downloads?.playStoreUrl, "#download");
    const apkUrl = safeUrl(cfg.downloads?.directApkUrl, "#download");
    document.querySelectorAll('[data-cfg-href="playStoreUrl"]').forEach((el) => el.setAttribute("href", playUrl));
    document.querySelectorAll('[data-cfg-href="directApkUrl"]').forEach((el) => el.setAttribute("href", apkUrl));

    // Extra external downloads
    const extraBox = document.getElementById("extraDownloads");
    if (extraBox) {
      extraBox.innerHTML = "";
      const extras = Array.isArray(cfg.downloads?.extraLinks) ? cfg.downloads.extraLinks : [];
      extras.forEach((item) => {
        if (!item || !item.url || !item.label) return;
        const a = document.createElement("a");
        a.href = safeUrl(item.url, "#download");
        a.target = "_blank";
        a.rel = "noopener";
        a.className = "btn btn-ghost";
        a.style.minHeight = "44px";
        a.style.fontSize = "0.88rem";
        a.textContent = `⬇ ${item.label}`;
        extraBox.appendChild(a);
      });
    }

    // Banner
    const banner = document.getElementById("siteBanner");
    if (banner) {
      if (cfg.banner && cfg.banner.enabled && cfg.banner.text) {
        banner.classList.remove("hidden");
        const bBadge = document.getElementById("bannerBadge");
        const bText = document.getElementById("bannerText");
        const bLink = document.getElementById("bannerLink");
        if (bBadge) bBadge.textContent = cfg.banner.badge || "AVISO";
        if (bText) bText.textContent = cfg.banner.text;
        if (bLink) {
          if (cfg.banner.linkText && cfg.banner.linkUrl) {
            bLink.textContent = cfg.banner.linkText;
            bLink.href = safeUrl(cfg.banner.linkUrl, "#download");
            bLink.style.display = "inline";
          } else {
            bLink.style.display = "none";
          }
        }
      } else {
        banner.classList.add("hidden");
      }
    }

    // Contacts & Socials
    const c = cfg.contacts || {};
    const waLabel = c.whatsappNumber ? `📱 WhatsApp (${c.whatsappNumber})` : "📱 WhatsApp";
    setOptionalLink("linkWhatsapp", c.whatsappUrl, waLabel);
    setOptionalLink("linkInstagram", c.instagramUrl, "📸 Instagram");
    setOptionalLink("linkTelegram", c.telegramUrl, "✈️ Telegram");
    setOptionalLink("linkYoutube", c.youtubeUrl, "▶ YouTube");
    setOptionalLink("linkTiktok", c.tiktokUrl, "🎵 TikTok");

    if (c.primaryEmail) {
      setOptionalLink("linkEmailPrimary", `mailto:${c.primaryEmail}?subject=${encodeURIComponent("Suporte LP Beatstation Studio")}`, c.primaryEmail);
    } else {
      setOptionalLink("linkEmailPrimary", "");
    }
    if (c.secondaryEmail) {
      setOptionalLink("linkEmailSecondary", `mailto:${c.secondaryEmail}?subject=${encodeURIComponent("Suporte LP Beatstation Studio")}`, c.secondaryEmail);
    } else {
      setOptionalLink("linkEmailSecondary", "");
    }

    // Changelog
    const clList = document.getElementById("changelogList");
    if (clList && Array.isArray(cfg.changelog) && cfg.changelog.length > 0) {
      clList.innerHTML = "";
      cfg.changelog.forEach((line) => {
        if (!line) return;
        const li = document.createElement("li");
        li.textContent = String(line);
        clList.appendChild(li);
      });
    }

    // Plans
    renderPlans(cfg.plans);
  }

  // ---- Automatic New-Version Alert (compares versionCode/publishedAt vs localStorage) ----
  const SEEN_UPDATE_STORAGE_KEY = "lp_seen_update_key_v1";
  const updateAlertEl = document.getElementById("updateAlert");
  const updateAlertTitle = document.getElementById("updateAlertTitle");
  const updateAlertMsg = document.getElementById("updateAlertMsg");
  const updateAlertMeta = document.getElementById("updateAlertMeta");
  const updateAlertDownloadBtn = document.getElementById("updateAlertDownloadBtn");
  const updateAlertNotesBtn = document.getElementById("updateAlertNotesBtn");
  const updateAlertClose = document.getElementById("updateAlertClose");
  const updateNotifyBtn = document.getElementById("updateNotifyBtn");
  let activeUpdateKey = "";
  let lastNotifiedKey = "";

  function buildUpdateKey(cfg) {
    const code = cfg.versionCode !== undefined ? String(cfg.versionCode) : String(cfg.version || "0");
    const pub = (cfg.updateAlert && cfg.updateAlert.publishedAt) ? String(cfg.updateAlert.publishedAt) : String(cfg.updatedAt || "");
    return `${code}|${cfg.version || ""}|${pub}`;
  }

  function refreshNotifyButtonState() {
    if (!updateNotifyBtn) return;
    if (!("Notification" in window)) {
      updateNotifyBtn.style.display = "none";
      return;
    }
    if (Notification.permission === "granted") {
      updateNotifyBtn.textContent = "✓ Alertas no navegador ativados";
      updateNotifyBtn.classList.add("enabled");
    } else if (Notification.permission === "denied") {
      updateNotifyBtn.textContent = "Alertas bloqueados pelo navegador";
      updateNotifyBtn.classList.remove("enabled");
    } else {
      updateNotifyBtn.textContent = "🔔 Ativar alertas no navegador";
      updateNotifyBtn.classList.remove("enabled");
    }
  }

  function dismissUpdateAlert() {
    updateAlertEl?.classList.remove("open");
    if (activeUpdateKey) {
      try {
        localStorage.setItem(SEEN_UPDATE_STORAGE_KEY, activeUpdateKey);
      } catch (_) {}
    }
  }

  function maybeFireBrowserNotification(cfg, title, message, key) {
    if (!("Notification" in window) || Notification.permission !== "granted") return;
    if (lastNotifiedKey === key) return;
    lastNotifiedKey = key;
    try {
      const n = new Notification(title, {
        body: message,
        icon: "./assets/icon-512.png",
        tag: "lp-beatstation-update"
      });
      n.onclick = () => {
        window.focus();
        const url = safeUrl(cfg.downloads?.directApkUrl, "#download");
        if (url.startsWith("http")) window.open(url, "_blank", "noopener");
        n.close();
      };
    } catch (_) {}
  }

  function checkAndShowUpdateAlert(cfg, isLivePoll) {
    if (!updateAlertEl) return;
    const alertCfg = cfg.updateAlert || {};
    if (alertCfg.enabled === false) {
      updateAlertEl.classList.remove("open");
      return;
    }
    const key = buildUpdateKey(cfg);
    let seenKey = "";
    try {
      seenKey = localStorage.getItem(SEEN_UPDATE_STORAGE_KEY) || "";
    } catch (_) {}

    if (seenKey === key) return;
    activeUpdateKey = key;

    const verLabel = cfg.version ? `v${cfg.version}` : "nova versão";
    const firstChangelog = Array.isArray(cfg.changelog) && cfg.changelog[0] ? String(cfg.changelog[0]) : "";
    const title = (alertCfg.title && String(alertCfg.title).trim()) || `Nova atualização ${verLabel}!`;
    const msg = (alertCfg.message && String(alertCfg.message).trim()) || firstChangelog || `A versão ${verLabel} do LP Beatstation Studio já está disponível para download.`;
    const datePart = cfg.updatedAt ? ` • ${cfg.updatedAt}` : "";
    const buildPart = cfg.versionCode ? ` • Build ${cfg.versionCode}` : "";

    if (updateAlertTitle) updateAlertTitle.textContent = title;
    if (updateAlertMsg) updateAlertMsg.textContent = msg;
    if (updateAlertMeta) updateAlertMeta.textContent = `Versão ${cfg.version || ""}${buildPart}${datePart}`.trim();
    if (updateAlertDownloadBtn) {
      updateAlertDownloadBtn.href = safeUrl(cfg.downloads?.directApkUrl, "#download");
    }

    refreshNotifyButtonState();
    updateAlertEl.classList.add("open");

    if (isLivePoll && seenKey && seenKey !== key) {
      showToast(`Nova atualização disponível (${verLabel})!`);
    }
    maybeFireBrowserNotification(cfg, `${cfg.appName || "LP Beatstation Studio"} — ${title}`, msg, key);
  }

  updateAlertClose?.addEventListener("click", dismissUpdateAlert);
  updateAlertNotesBtn?.addEventListener("click", () => dismissUpdateAlert());
  updateAlertDownloadBtn?.addEventListener("click", () => dismissUpdateAlert());
  updateNotifyBtn?.addEventListener("click", async () => {
    if (!("Notification" in window)) return;
    if (Notification.permission === "granted") return;
    try {
      const perm = await Notification.requestPermission();
      refreshNotifyButtonState();
      if (perm === "granted") {
        showToast("Alertas de atualização ativados!");
      }
    } catch (_) {}
  });
  refreshNotifyButtonState();

  function fetchLatestSiteConfig(isLivePoll) {
    return fetch(`./data/site-config.json?v=${Date.now()}`, { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : null))
      .then((remote) => {
        if (remote && typeof remote === "object") {
          const merged = {
            ...liveConfig,
            ...remote,
            banner: { ...liveConfig.banner, ...(remote.banner || {}) },
            updateAlert: { ...liveConfig.updateAlert, ...(remote.updateAlert || {}) },
            contacts: { ...liveConfig.contacts, ...(remote.contacts || {}) },
            downloads: { ...liveConfig.downloads, ...(remote.downloads || {}) },
            plans: Array.isArray(remote.plans) && remote.plans.length > 0 ? remote.plans : liveConfig.plans,
            changelog: Array.isArray(remote.changelog) && remote.changelog.length > 0 ? remote.changelog : liveConfig.changelog
          };
          applyConfig(merged);
          checkAndShowUpdateAlert(merged, isLivePoll);
        }
      })
      .catch(() => {});
  }

  // Render defaults immediately, then refresh live from data/site-config.json (always no-cache)
  applyConfig(liveConfig);
  fetchLatestSiteConfig(false);

  // Re-check automatically every 5 minutes and whenever the visitor returns to the tab
  setInterval(() => {
    if (!document.hidden) fetchLatestSiteConfig(true);
  }, 5 * 60 * 1000);
  document.addEventListener("visibilitychange", () => {
    if (!document.hidden) fetchLatestSiteConfig(true);
  });

  // ---- Web Audio API Drum Synth (Strict Stop, Zero Infinite Loop) ----
  let audioCtx = null;
  let masterGain = null;
  let activeNodes = new Set();

  function ensureAudio() {
    if (!audioCtx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (AC) {
        audioCtx = new AC();
        masterGain = audioCtx.createGain();
        masterGain.gain.value = 0.9;
        masterGain.connect(audioCtx.destination);
      }
    }
    if (audioCtx && audioCtx.state === "suspended") {
      audioCtx.resume().catch(() => {});
    }
    return audioCtx;
  }

  function registerNode(node) {
    activeNodes.add(node);
    node.onended = () => activeNodes.delete(node);
  }

  function killAllSynthAudio() {
    activeNodes.forEach((node) => {
      try {
        node.stop(0);
        node.disconnect();
      } catch (_) {}
    });
    activeNodes.clear();
  }

  function makeNoiseBuffer(ctx, durationSec) {
    const len = Math.floor(ctx.sampleRate * durationSec);
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
    return buf;
  }

  function playSynthSound(name) {
    const ctx = ensureAudio();
    if (!ctx || !masterGain) return;
    const now = ctx.currentTime;

    if (name === "kick") {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = "sine";
      osc.frequency.setValueAtTime(155, now);
      osc.frequency.exponentialRampToValueAtTime(42, now + 0.14);
      g.gain.setValueAtTime(0.95, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.28);
      osc.connect(g).connect(masterGain);
      registerNode(osc);
      osc.start(now);
      osc.stop(now + 0.29);
    } else if (name === "bass808") {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = "triangle";
      osc.frequency.setValueAtTime(68, now);
      osc.frequency.exponentialRampToValueAtTime(44, now + 0.45);
      g.gain.setValueAtTime(0.75, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.65);
      osc.connect(g).connect(masterGain);
      registerNode(osc);
      osc.start(now);
      osc.stop(now + 0.66);
    } else if (name === "snare") {
      const noise = ctx.createBufferSource();
      noise.buffer = makeNoiseBuffer(ctx, 0.18);
      const hp = ctx.createBiquadFilter();
      hp.type = "highpass";
      hp.frequency.setValueAtTime(1100, now);
      const ng = ctx.createGain();
      ng.gain.setValueAtTime(0.55, now);
      ng.gain.exponentialRampToValueAtTime(0.001, now + 0.17);
      noise.connect(hp).connect(ng).connect(masterGain);
      registerNode(noise);
      noise.start(now);

      const osc = ctx.createOscillator();
      const og = ctx.createGain();
      osc.type = "triangle";
      osc.frequency.setValueAtTime(195, now);
      osc.frequency.exponentialRampToValueAtTime(110, now + 0.08);
      og.gain.setValueAtTime(0.45, now);
      og.gain.exponentialRampToValueAtTime(0.001, now + 0.1);
      osc.connect(og).connect(masterGain);
      registerNode(osc);
      osc.start(now);
      osc.stop(now + 0.11);
    } else if (name === "clap") {
      [0, 0.012, 0.025].forEach((offset, idx) => {
        const src = ctx.createBufferSource();
        src.buffer = makeNoiseBuffer(ctx, 0.14);
        const bp = ctx.createBiquadFilter();
        bp.type = "bandpass";
        bp.frequency.setValueAtTime(1600, now + offset);
        bp.Q.setValueAtTime(1.8, now + offset);
        const g = ctx.createGain();
        g.gain.setValueAtTime(idx === 2 ? 0.55 : 0.35, now + offset);
        g.gain.exponentialRampToValueAtTime(0.001, now + offset + 0.13);
        src.connect(bp).connect(g).connect(masterGain);
        registerNode(src);
        src.start(now + offset);
      });
    } else if (name === "hihat" || name === "openhat") {
      const dur = name === "openhat" ? 0.24 : 0.055;
      const src = ctx.createBufferSource();
      src.buffer = makeNoiseBuffer(ctx, dur);
      const hp = ctx.createBiquadFilter();
      hp.type = "highpass";
      hp.frequency.setValueAtTime(6800, now);
      const g = ctx.createGain();
      g.gain.setValueAtTime(name === "openhat" ? 0.36 : 0.28, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + dur);
      src.connect(hp).connect(g).connect(masterGain);
      registerNode(src);
      src.start(now);
    } else if (name === "perc") {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = "sine";
      osc.frequency.setValueAtTime(340, now);
      osc.frequency.exponentialRampToValueAtTime(165, now + 0.12);
      g.gain.setValueAtTime(0.65, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.18);
      osc.connect(g).connect(masterGain);
      registerNode(osc);
      osc.start(now);
      osc.stop(now + 0.19);
    } else if (name === "vox") {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = "sawtooth";
      const lp = ctx.createBiquadFilter();
      lp.type = "lowpass";
      lp.frequency.setValueAtTime(3200, now);
      lp.frequency.exponentialRampToValueAtTime(380, now + 0.26);
      osc.frequency.setValueAtTime(1180, now);
      osc.frequency.exponentialRampToValueAtTime(220, now + 0.26);
      g.gain.setValueAtTime(0.28, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.28);
      osc.connect(lp).connect(g).connect(masterGain);
      registerNode(osc);
      osc.start(now);
      osc.stop(now + 0.29);
    }
  }

  function flashPad(soundName) {
    const pad = document.querySelector(`.drum-pad[data-sound="${soundName}"]`);
    if (!pad) return;
    pad.classList.add("hit");
    setTimeout(() => pad.classList.remove("hit"), 110);
  }

  document.querySelectorAll(".drum-pad").forEach((pad) => {
    const sound = pad.getAttribute("data-sound");
    pad.addEventListener("pointerdown", (e) => {
      e.preventDefault();
      playSynthSound(sound);
      flashPad(sound);
    });
  });

  window.addEventListener("keydown", (e) => {
    if (e.key === "Escape") {
      closeLightbox();
      closePlanModal();
      return;
    }
    if (e.repeat || ["INPUT", "TEXTAREA"].includes(document.activeElement?.tagName)) return;
    const key = e.key.toLowerCase();
    const pad = document.querySelector(`.drum-pad[data-key="${key}"]`);
    if (pad) {
      const sound = pad.getAttribute("data-sound");
      playSynthSound(sound);
      flashPad(sound);
    }
  });

  // 130 BPM 16-step demo — plays exactly 2 bars (32 steps) then STOPS cleanly (no infinite loop!)
  const pattern = [
    ["kick", "hihat"], [], ["hihat"], ["perc"],
    ["snare", "clap", "hihat"], [], ["hihat", "kick"], [],
    ["bass808", "hihat"], [], ["openhat"], ["perc"],
    ["snare", "clap", "hihat"], ["kick"], ["hihat"], ["perc"]
  ];
  const MAX_DEMO_STEPS = 32;
  let beatTimer = null;
  let stepIdx = 0;

  function stopDemoBeat(immediateSilence) {
    if (beatTimer) {
      clearInterval(beatTimer);
      beatTimer = null;
    }
    stepIdx = 0;
    if (immediateSilence) killAllSynthAudio();
    const btn = document.getElementById("demoBeatBtn");
    if (btn) btn.textContent = "▶ Tocar Groove Demo";
  }

  function startDemoBeat() {
    if (beatTimer) return;
    stopShowcase();
    ensureAudio();
    stepIdx = 0;
    const btn = document.getElementById("demoBeatBtn");
    if (btn) btn.textContent = "🔊 Groove Tocando (2 compassos)...";
    const stepMs = (60 / 130 / 4) * 1000;

    const tick = () => {
      if (stepIdx >= MAX_DEMO_STEPS) {
        stopDemoBeat(false);
        return;
      }
      const hits = pattern[stepIdx % 16];
      hits.forEach((s) => {
        playSynthSound(s);
        flashPad(s);
      });
      stepIdx++;
    };
    tick();
    beatTimer = setInterval(tick, stepMs);
  }

  document.getElementById("demoBeatBtn")?.addEventListener("click", startDemoBeat);
  document.getElementById("demoStopBtn")?.addEventListener("click", () => stopDemoBeat(true));

  // ---- Interactive 10-Scene Narrated Showcase (Stops cleanly at Scene 10, NO loop!) ----
  const showcaseScenes = [
    {
      badge: "CENA 1/10 • LP BEATSTATION STUDIO",
      title: "LP BEATSTATION STUDIO",
      sub: "128 Pads • Resposta Imediata • Saída Dupla Bluetooth + Celular • Tema Dia & Noite • Auto-DPI",
      narration: "Chegou o novo LP Beatstation Studio! Transforme qualquer celular em um estúdio de pads de palco sem atraso, com saída dupla Bluetooth mais celular e visual responsivo para toda tela!",
      img: "./assets/promo-cover-wide.jpg",
      ms: 6000
    },
    {
      badge: "CENA 2/10 • 128 PADS • BANCOS A–H",
      title: "RESPOSTA INSTANTÂNEA & CÓPIA INDEPENDENTE",
      sub: "Banco A + 3 áudios grátis, 8 bancos no PRO, Limitador anti-estouro, 4×4 MAX travado e cópia isolada por pad",
      narration: "Comece grátis no Banco A com até 3 áudios seus, ou libere os 128 pads de A a H no PRO com toque instantâneo, modo 3D e cópia independente entre pads.",
      img: "./assets/screenshots/01_pads_mixer_1920x1080.jpg",
      ms: 7500
    },
    {
      badge: "CENA 3/10 • TEMA DIA/NOITE & LETREIRO",
      title: "VISUAL DE PALCO & LETREIRO GIGANTE",
      sub: "Tema Dia de alto contraste, escala automática DPI, LEDs 60 FPS e letreiro nos 16 pads com modo DVD",
      narration: "Alterne entre o Tema Dia e o Tema Noite, ajuste a proporção perfeita em qualquer aparelho e acenda os LEDs e o letreiro gigante nos 16 pads!",
      img: "./assets/screenshots/08_skins_studio_ai_1920x1080.jpg",
      ms: 7000
    },
    {
      badge: "CENA 4/10 • PASTAS & PAD MIX",
      title: "OUÇA A PRÉVIA E CARREGUE EM 1 TOQUE",
      sub: "Navegue pelas pastas do celular, escute a prévia limpa antes de gravar e ajuste o volume individual",
      narration: "No painel de pastas, você ouve a prévia limpa antes de escolher, joga qualquer áudio no pad com um toque e ajusta o volume individual no Pad Mix.",
      img: "./assets/screenshots/04_sample_browser_1920x1080.jpg",
      ms: 7000
    },
    {
      badge: "CENA 5/10 • NOTE REPEAT • DESLIZE • PITCH 16",
      title: "VIRADAS AO VIVO & KEY LOCK NO BPM",
      sub: "Note Repeat sincronizado, modo Deslize, Pitch 16 melódico e Key Lock sem desafinar",
      narration: "Faça viradas perfeitas com o Note Repeat em qualquer sample, use o Pitch 16 melódico e controle a velocidade do BPM sem desafinar com o Key Lock.",
      img: "./assets/screenshots/01_pads_mixer_1920x1080.jpg",
      ms: 7500
    },
    {
      badge: "CENA 6/10 • WAVEFORM 64× & DELAY",
      title: "RECORTE MILIMÉTRICO & EFEITOS AO VIVO",
      sub: "Zoom até 64× não-destrutivo, knobs em tempo real na pré-escuta e Delay dedicado por pad",
      narration: "No editor Sample com zoom de 64 vezes, você marca o início exato sem cortar a música ao salvar, gira os knobs ouvindo na hora e ativa o Delay dedicado do pad!",
      img: "./assets/screenshots/02_sample_chopper_fx_1920x1080.jpg",
      ms: 7500
    },
    {
      badge: "CENA 7/10 • SEQUENCIADOR & MIXER 808",
      title: "SEQUENCIADOR, MIXER VINTAGE & STEMS",
      sub: "Monte batidas passo a passo, turbine com Drive Vintage e grave 808 e separe vocal e bateria",
      narration: "Monte batidas e faixas completas no sequenciador e arranjador, adicione pressão Vintage e grave 808 no Mixer e separe Stems!",
      img: "./assets/screenshots/03_step_sequencer_1920x1080.jpg",
      ms: 7500
    },
    {
      badge: "CENA 8/10 • EFEITOS DE DJ (XYFX)",
      title: "BEAT REPEAT, TAPE STOP, FLANGER & CRUSHER",
      sub: "Pad gigante de efeitos em tempo real com controle de intensidade e trava HOLD",
      narration: "Na aba Perform, arraste o dedo para mandar Beat Repeat, Tape Stop, Flanger e Bit Crusher ao vivo na pista!",
      img: "./assets/screenshots/05_live_xy_dj_fx_1920x1080.jpg",
      ms: 6500
    },
    {
      badge: "CENA 9/10 • SAÍDA DUPLA BT & KITS .ZIP",
      title: "SAÍDA DUPLA BT + CELULAR & EXPORTAÇÃO WAV",
      sub: "Caixa Bluetooth + retorno no alto-falante ou fone, gravação WAV 24-bit e Kits .ZIP completos",
      narration: "Toque na caixa Bluetooth ouvindo o retorno no alto-falante do celular com a Saída Dupla PRO, exporte em WAV 24-bit e compartilhe Kits ZIP completos!",
      img: "./assets/screenshots/06_audio_midi_engine_1920x1080.jpg",
      ms: 7000
    },
    {
      badge: "CENA 10/10 • GRÁTIS NO BANCO A",
      title: "BAIXE AGORA O LP BEATSTATION STUDIO",
      sub: "Banco A + 3 áudios grátis • PRO libera Bancos B–H, Saída Dupla BT, Kits .ZIP, Skins e IA 24h",
      narration: "Baixe grátis agora mesmo, mande ver no Banco A com seus 3 áudios e desbloqueie o plano PRO para liberar o estúdio completo!",
      img: "./assets/screenshots/07_master_eq_export_1920x1080.jpg",
      ms: 6500
    }
  ];

  const scImg = document.getElementById("showcaseImg");
  const scBadge = document.getElementById("showcaseBadge");
  const scHeadline = document.getElementById("showcaseHeadline");
  const scSubtitle = document.getElementById("showcaseSubtitle");
  const scProgress = document.getElementById("showcaseProgress");
  const scStage = document.getElementById("showcaseStage");
  const scPlayBtn = document.getElementById("showcasePlayBtn");
  const scStopBtn = document.getElementById("showcaseStopBtn");
  const scNextBtn = document.getElementById("showcaseNextBtn");
  const scVoiceToggle = document.getElementById("showcaseVoiceToggle");
  const scPills = document.getElementById("scenePills");

  let scIdx = 0;
  let scPlaying = false;
  let scTimer = null;
  let scRunToken = 0;

  if (scPills) {
    showcaseScenes.forEach((_, i) => {
      const b = document.createElement("button");
      b.type = "button";
      b.className = "scene-pill" + (i === 0 ? " active" : "");
      b.textContent = String(i + 1);
      b.setAttribute("aria-label", `Ir para cena ${i + 1}`);
      b.addEventListener("click", () => {
        scIdx = i;
        renderScene(scPlaying);
      });
      scPills.appendChild(b);
    });
  }

  function cancelSpeech() {
    try {
      if ("speechSynthesis" in window) window.speechSynthesis.cancel();
    } catch (_) {}
  }

  function stopShowcase(resetToFirst = false) {
    scPlaying = false;
    scRunToken++;
    clearTimeout(scTimer);
    scTimer = null;
    cancelSpeech();
    scStage?.classList.remove("playing");
    if (scPlayBtn) scPlayBtn.textContent = "▶ Assistir Apresentação";
    if (resetToFirst) {
      scIdx = 0;
      updateSceneVisual();
    }
  }

  function updateSceneVisual() {
    const s = showcaseScenes[scIdx];
    if (!s) return;
    if (scImg) scImg.src = s.img;
    if (scBadge) scBadge.textContent = s.badge;
    if (scHeadline) scHeadline.textContent = s.title;
    if (scSubtitle) scSubtitle.textContent = s.sub;
    if (scProgress) scProgress.style.width = `${((scIdx + 1) / showcaseScenes.length) * 100}%`;
    document.querySelectorAll(".scene-pill").forEach((el, i) =>
      el.classList.toggle("active", i === scIdx)
    );
  }

  function renderScene(autoAdvance) {
    updateSceneVisual();
    clearTimeout(scTimer);
    cancelSpeech();
    if (!autoAdvance) return;

    const myToken = ++scRunToken;
    const s = showcaseScenes[scIdx];
    const isLastScene = scIdx >= showcaseScenes.length - 1;
    let advanced = false;

    const finishOrAdvance = () => {
      if (!scPlaying || myToken !== scRunToken || advanced) return;
      advanced = true;
      if (isLastScene) {
        // Hard stop after final scene — NEVER loop!
        stopShowcase(false);
        showToast("Apresentação concluída.");
      } else {
        scIdx++;
        renderScene(true);
      }
    };

    if (scVoiceToggle?.checked && "speechSynthesis" in window) {
      try {
        const u = new SpeechSynthesisUtterance(s.narration);
        u.lang = "pt-BR";
        u.rate = 1.05;
        u.onend = () => {
          scTimer = setTimeout(finishOrAdvance, 600);
        };
        u.onerror = () => {
          scTimer = setTimeout(finishOrAdvance, s.ms);
        };
        window.speechSynthesis.speak(u);
      } catch (_) {}
    }

    // Safety ceiling timer so scene never stalls even if speechSynthesis never fires onend
    const maxWait = scVoiceToggle?.checked ? Math.max(s.ms, 14000) : s.ms;
    scTimer = setTimeout(finishOrAdvance, maxWait);
  }

  scPlayBtn?.addEventListener("click", () => {
    if (scPlaying) {
      stopShowcase(false);
      return;
    }
    stopDemoBeat(true);
    // If previously finished on scene 10, start again cleanly from scene 1
    if (scIdx >= showcaseScenes.length - 1) scIdx = 0;
    scPlaying = true;
    scStage?.classList.add("playing");
    scPlayBtn.textContent = "⏸ Pausar";
    renderScene(true);
  });

  scStopBtn?.addEventListener("click", () => stopShowcase(true));

  scNextBtn?.addEventListener("click", () => {
    if (scIdx >= showcaseScenes.length - 1) {
      stopShowcase(false);
      return;
    }
    scIdx++;
    renderScene(scPlaying);
  });

  // Always kill audio/speech when leaving or backgrounding the page
  window.addEventListener("pagehide", () => {
    stopShowcase(false);
    stopDemoBeat(true);
  });
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) {
      stopShowcase(false);
      stopDemoBeat(true);
    }
  });

  // ---- Tutorial Tabs ----
  document.querySelectorAll(".tab-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      const target = btn.getAttribute("data-tab");
      document.querySelectorAll(".tab-btn").forEach((b) => b.classList.toggle("active", b === btn));
      document.querySelectorAll(".tab-panel").forEach((p) => p.classList.toggle("active", p.id === target));
    });
  });

  // ---- Lightbox ----
  const lightbox = document.getElementById("lightbox");
  const lightboxImg = document.getElementById("lightboxImg");
  const lightboxCaption = document.getElementById("lightboxCaption");
  const closeLightbox = () => lightbox?.classList.remove("open");

  document.querySelectorAll(".shot-card").forEach((card) => {
    card.addEventListener("click", () => {
      if (!lightbox || !lightboxImg || !lightboxCaption) return;
      lightboxImg.src = card.getAttribute("data-full") || "";
      lightboxCaption.textContent = card.getAttribute("data-title") || "";
      lightbox.classList.add("open");
    });
  });
  document.getElementById("lightboxClose")?.addEventListener("click", closeLightbox);
  lightbox?.addEventListener("click", (e) => {
    if (e.target === lightbox) closeLightbox();
  });

  // ---- Viral Share Buttons ----
  function currentShareUrl() {
    return window.location.href.startsWith("http")
      ? window.location.href.split("#")[0]
      : (liveConfig.siteUrl || "https://luizfe224056.github.io/lp-beatstation/");
  }

  function currentShareText() {
    return `${liveConfig.shareMessage || "Baixe o LP Beatstation Studio:"} ${currentShareUrl()}`.trim();
  }

  document.getElementById("shareWhatsappBtn")?.addEventListener("click", () => {
    window.open(`https://api.whatsapp.com/send?text=${encodeURIComponent(currentShareText())}`, "_blank", "noopener");
  });
  document.getElementById("shareTelegramBtn")?.addEventListener("click", () => {
    window.open(`https://t.me/share/url?url=${encodeURIComponent(currentShareUrl())}&text=${encodeURIComponent(liveConfig.shareMessage || "")}`, "_blank", "noopener");
  });
  document.getElementById("shareCopyBtn")?.addEventListener("click", async () => {
    try {
      await navigator.clipboard.writeText(currentShareText());
      showToast("Link e mensagem copiados!");
    } catch (_) {
      showToast("Copie manualmente o endereço do site.");
    }
  });
})();
