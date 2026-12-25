/**
 * LP Beatstation Studio — Interactive Website Engine
 * Includes:
 * 1. Config binding (config.js)
 * 2. Real-time Web Audio API 8-Pad Drum Synthesizer + 130 BPM Groove Demo
 * 3. Interactive 10-Scene Narrated Video Showcase (synced to real PromoShowcaseScript)
 * 4. 4-Tab Complete Manual Switcher
 * 5. Fullscreen Screenshot Lightbox
 * 6. Viral Share Kit (WhatsApp, Telegram, Native Share, Copy Link)
 */
(function () {
  const cfg = window.LP_SITE_CONFIG || {};

  // ---- Config binding ----
  document.querySelectorAll("[data-cfg]").forEach((el) => {
    const k = el.getAttribute("data-cfg");
    if (cfg[k] !== undefined) el.textContent = String(cfg[k]);
  });
  document.querySelectorAll("[data-cfg-href]").forEach((el) => {
    const k = el.getAttribute("data-cfg-href");
    if (cfg[k]) el.setAttribute("href", cfg[k]);
  });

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

  // ---- Web Audio API Drum Synth (Zero external audio downloads) ----
  let audioCtx = null;
  function ensureAudio() {
    if (!audioCtx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (AC) audioCtx = new AC();
    }
    if (audioCtx && audioCtx.state === "suspended") {
      audioCtx.resume().catch(() => {});
    }
    return audioCtx;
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
    if (!ctx) return;
    const now = ctx.currentTime;

    if (name === "kick") {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = "sine";
      osc.frequency.setValueAtTime(155, now);
      osc.frequency.exponentialRampToValueAtTime(42, now + 0.14);
      g.gain.setValueAtTime(0.95, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.28);
      osc.connect(g).connect(ctx.destination);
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
      osc.connect(g).connect(ctx.destination);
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
      noise.connect(hp).connect(ng).connect(ctx.destination);
      noise.start(now);

      const osc = ctx.createOscillator();
      const og = ctx.createGain();
      osc.type = "triangle";
      osc.frequency.setValueAtTime(195, now);
      osc.frequency.exponentialRampToValueAtTime(110, now + 0.08);
      og.gain.setValueAtTime(0.45, now);
      og.gain.exponentialRampToValueAtTime(0.001, now + 0.1);
      osc.connect(og).connect(ctx.destination);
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
        src.connect(bp).connect(g).connect(ctx.destination);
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
      src.connect(hp).connect(g).connect(ctx.destination);
      src.start(now);
    } else if (name === "perc") {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = "sine";
      osc.frequency.setValueAtTime(340, now);
      osc.frequency.exponentialRampToValueAtTime(165, now + 0.12);
      g.gain.setValueAtTime(0.65, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.18);
      osc.connect(g).connect(ctx.destination);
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
      osc.connect(lp).connect(g).connect(ctx.destination);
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
    if (e.repeat || ["INPUT", "TEXTAREA"].includes(document.activeElement?.tagName)) return;
    const key = e.key.toLowerCase();
    const pad = document.querySelector(`.drum-pad[data-key="${key}"]`);
    if (pad) {
      const sound = pad.getAttribute("data-sound");
      playSynthSound(sound);
      flashPad(sound);
    }
  });

  // 130 BPM 16-step live groove
  const pattern = [
    ["kick", "hihat"], [], ["hihat"], ["perc"],
    ["snare", "clap", "hihat"], [], ["hihat", "kick"], [],
    ["bass808", "hihat"], [], ["openhat"], ["perc"],
    ["snare", "clap", "hihat"], ["kick"], ["hihat"], ["perc"]
  ];
  let beatTimer = null;
  let stepIdx = 0;

  function startDemoBeat() {
    if (beatTimer) return;
    ensureAudio();
    const stepMs = (60 / 130 / 4) * 1000;
    beatTimer = setInterval(() => {
      const hits = pattern[stepIdx % 16];
      hits.forEach((s) => {
        playSynthSound(s);
        flashPad(s);
      });
      stepIdx++;
    }, stepMs);
    const btn = document.getElementById("demoBeatBtn");
    if (btn) btn.textContent = "🔊 Groove Tocando...";
  }

  function stopDemoBeat() {
    if (beatTimer) {
      clearInterval(beatTimer);
      beatTimer = null;
      stepIdx = 0;
    }
    const btn = document.getElementById("demoBeatBtn");
    if (btn) btn.textContent = "▶ Tocar Groove Demo";
  }

  document.getElementById("demoBeatBtn")?.addEventListener("click", startDemoBeat);
  document.getElementById("demoStopBtn")?.addEventListener("click", stopDemoBeat);

  // ---- Interactive 10-Scene Commercial Showcase ----
  const showcaseScenes = [
    {
      badge: "CENA 1/10 • LP BEATSTATION STUDIO",
      title: "LP BEATSTATION STUDIO",
      sub: "128 Pads • DSP Ultra-Baixa Latência • Saída Dupla BT + Celular • Tema Dia & Noite • Auto-DPI",
      narration: "Chegou o novo LP Beatstation Studio! Transforme qualquer celular em um estúdio de pads de palco sem atraso, com saída dupla Bluetooth mais celular e visual responsivo para toda tela!",
      img: "./assets/promo-cover-wide.jpg",
      ms: 6000
    },
    {
      badge: "CENA 2/10 • 128 PADS • BANCOS A–H",
      title: "RESPOSTA INSTANTÂNEA & CÓPIA INDEPENDENTE",
      sub: "Banco A + 3 áudios grátis, 8 bancos no PRO, Limiter anti-estouro, 4×4 MAX travado e cópia isolada por pad",
      narration: "Comece grátis no Banco A com até 3 áudios seus, ou libere os 128 pads de A a H no PRO com toque instantâneo, modo 3D e cópia independente entre pads.",
      img: "./assets/screenshots/01_pads_mixer_1920x1080.jpg",
      ms: 7500
    },
    {
      badge: "CENA 3/10 • TEMA DIA/NOITE & LETREIRO 450 SP",
      title: "VISUAL DE PALCO & LETREIRO GIGANTE",
      sub: "Novo Tema Dia de alto contraste, escala DPI 70–125%, LEDs 60 FPS e letreiro até 450 sp com modo DVD",
      narration: "Alterne entre o Tema Dia e o Tema Noite, ajuste a proporção perfeita em qualquer aparelho e acenda os LEDs e o letreiro gigante nos 16 pads!",
      img: "./assets/screenshots/08_skins_studio_ai_1920x1080.jpg",
      ms: 7000
    },
    {
      badge: "CENA 4/10 • PASTAS & PAD MIX",
      title: "OUÇA A PRÉVIA E CARREGUE EM 1 TOQUE",
      sub: "Navegue pelas pastas do celular, escute a prévia limpa sem gravar e ajuste o volume no PAD MIX",
      narration: "No painel de pastas, você ouve a prévia limpa antes de escolher, joga qualquer áudio no pad com um toque e ajusta o volume individual no Pad Mix.",
      img: "./assets/screenshots/04_sample_browser_1920x1080.jpg",
      ms: 7000
    },
    {
      badge: "CENA 5/10 • RPT • DESLIZE • PITCH 16 • KEY LOCK",
      title: "VIRADAS AO VIVO & KEY LOCK NO BPM",
      sub: "Note Repeat sincronizado em sons internos e locais, DESLIZE, PITCH 16 e Key Lock sem desafinar",
      narration: "Faça viradas perfeitas com o Note Repeat em qualquer sample, use o Pitch 16 melódico e controle a velocidade do BPM sem desafinar com o Key Lock.",
      img: "./assets/screenshots/01_pads_mixer_1920x1080.jpg",
      ms: 7500
    },
    {
      badge: "CENA 6/10 • WAVEFORM 64× & DELAY PRO",
      title: "RECORTE MILIMÉTRICO & KNOBS EM TEMPO REAL",
      sub: "Zoom até 64× não-destrutivo, knobs ao vivo na pré-escuta e Delay dedicado por pad com Bypass Estrito",
      narration: "No editor Sample com zoom de 64 vezes, você marca o início exato sem cortar a música ao salvar, gira os knobs ouvindo na hora e ativa o Delay dedicado do pad!",
      img: "./assets/screenshots/02_sample_chopper_fx_1920x1080.jpg",
      ms: 7500
    },
    {
      badge: "CENA 7/10 • GRID • ARRANGER • MIXER 808 • XYFX",
      title: "SEQUENCIADOR, MIXER VINTAGE, STEMS & XYFX",
      sub: "Monte batidas no Grid e Arranger, turbine com Drive Vintage e Bass 808, separe Stems e controle o XYFX gigante",
      narration: "Monte batidas e faixas completas no Grid e Arranger, adicione pressão Vintage e grave 808 no Mixer, separe Stems e comande o XYFX ao vivo no Perform!",
      img: "./assets/screenshots/03_step_sequencer_1920x1080.jpg",
      ms: 7500
    },
    {
      badge: "CENA 8/10 • PERFORM XYFX AO VIVO",
      title: "BEAT REPEAT, TAPE STOP, FLANGER & BIT CRUSHER",
      sub: "Pad gigante de efeitos de DJ em tempo real com controle WET e trava HOLD",
      narration: "Na aba Perform, arraste o dedo para mandar Beat Repeat, Tape Stop, Flanger e Bit Crusher ao vivo na pista!",
      img: "./assets/screenshots/05_live_xy_dj_fx_1920x1080.jpg",
      ms: 6500
    },
    {
      badge: "CENA 9/10 • DUAL AUDIO BT & KITS .ZIP",
      title: "SAÍDA DUPLA BT + CELULAR & EXPORTAÇÃO WAV/ZIP",
      sub: "Bluetooth A2DP + Monitor no alto-falante/fone, Bounce WAV 24-bit e Kits .ZIP completos",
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
  const scVoiceToggle = document.getElementById("showcaseVoiceToggle");
  const scPills = document.getElementById("scenePills");

  let scIdx = 0;
  let scPlaying = false;
  let scTimer = null;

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

  function speakNarration(text) {
    if (!scVoiceToggle?.checked || !("speechSynthesis" in window)) return;
    try {
      window.speechSynthesis.cancel();
      const u = new SpeechSynthesisUtterance(text);
      u.lang = "pt-BR";
      u.rate = 1.06;
      window.speechSynthesis.speak(u);
    } catch (_) {}
  }

  function renderScene(autoAdvance) {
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
    clearTimeout(scTimer);
    if (autoAdvance) {
      speakNarration(s.narration);
      scTimer = setTimeout(() => {
        if (!scPlaying) return;
        scIdx = (scIdx + 1) % showcaseScenes.length;
        renderScene(true);
      }, s.ms);
    }
  }

  scPlayBtn?.addEventListener("click", () => {
    scPlaying = !scPlaying;
    scStage?.classList.toggle("playing", scPlaying);
    if (scPlaying) {
      scPlayBtn.textContent = "⏸ Pausar";
      renderScene(true);
    } else {
      scPlayBtn.textContent = "▶ Assistir Apresentação";
      clearTimeout(scTimer);
      try { window.speechSynthesis?.cancel(); } catch (_) {}
    }
  });

  document.getElementById("showcaseNextBtn")?.addEventListener("click", () => {
    scIdx = (scIdx + 1) % showcaseScenes.length;
    renderScene(scPlaying);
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
  window.addEventListener("keydown", (e) => {
    if (e.key === "Escape") closeLightbox();
  });

  // ---- Viral Share Buttons ----
  function currentShareText() {
    const url = window.location.href.startsWith("http") ? window.location.href : (cfg.siteUrl || "");
    return `${cfg.shareMessage || "Baixe o LP Beatstation Studio:"} ${url}`.trim();
  }

  document.getElementById("shareWhatsappBtn")?.addEventListener("click", () => {
    window.open(`https://api.whatsapp.com/send?text=${encodeURIComponent(currentShareText())}`, "_blank", "noopener");
  });
  document.getElementById("shareTelegramBtn")?.addEventListener("click", () => {
    const url = window.location.href.startsWith("http") ? window.location.href : (cfg.siteUrl || "");
    window.open(`https://t.me/share/url?url=${encodeURIComponent(url)}&text=${encodeURIComponent(cfg.shareMessage || "")}`, "_blank", "noopener");
  });
  document.getElementById("shareCopyBtn")?.addEventListener("click", async () => {
    const txt = currentShareText();
    try {
      await navigator.clipboard.writeText(txt);
      showToast("Link e mensagem copiados!");
    } catch (_) {
      showToast("Copie manualmente o endereço do site.");
    }
  });
})();
