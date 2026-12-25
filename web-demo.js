/**
 * LP Beatstation Studio — Clone Hardware 1:1 no Navegador (v37 • Web Audio API 48kHz)
 *
 * Espelhamento exato de:
 * - MainActivity / PadsPerformanceScreen (Left Drawer + 4×4 Q-Links + Mini XY + Unified Touch Strip + 8 Bancos / 128 Pads)
 * - SequencerArrangerScreen (DRAW / ERASE / SELECT + ARRANGER 8B + PADS 1–8 / 9–16 + Velocity Lane + Swing 50–75% + Quantize)
 * - SampleChopperScreen (Minimap + Waveform Peak/RMS 64× + Snap Zero-Cross + 5 sub-abas: CUT / PITCH / FX / GAIN / STEMS & SLICE)
 * - MixerSynthFxScreen (3 sub-abas: CONSOLE 8 Bus & 16 Pad Mix + VINTAGE 4 Unidades & 808 Synth + AIR FX & Master Limiter)
 * - XyFxPerformanceScreen (6 modos + Hold + 4 DJ Macros)
 * - FilesExportScreen (Backing Track + Export WAV 24-bit 48kHz Offline + REC ao vivo + Sessão + Restaurar Fábrica)
 *
 * Mantém 100%:
 * - Máquina de estados de teste (3 tentativas: 15m/10m/5m + espera 15m) iniciando APENAS no gesto do usuário
 * - ID único LPW-XXXX-XXXX + controle remoto via admin (window.LP_WEB_DEMO_CONTROLLER)
 * - Link externo direto (MediaFire) em siteDownloads.extraLinks[0].url
 * - Botão ✕ SAIR fixo + interceptação do botão Voltar do Android + Auto-DPI + rotação paisagem automática
 */
(function () {
  "use strict";

  const overlay = document.getElementById("mpxOverlay");
  const chassis = document.getElementById("mpxChassis");
  if (!overlay || !chassis) return;

  const $ = (id) => document.getElementById(id);

  // =========================================================================
  // 1. CONSTANTS, STORAGE & EXACT APK METADATA
  // =========================================================================
  const STORAGE_KEY = "lp_web_demo_state_v2";
  const SESSION_KEY = "lp_web_demo_session_v37";
  const DEFAULT_DURATIONS = [900, 600, 300]; // 15m, 10m, 5m
  const DEFAULT_COOLDOWN = 900; // 15m wait
  const TARGET_SR = 48000;
  const MAX_VOICES = 32;

  const BANKS = ["A", "B", "C", "D", "E", "F", "G", "H"];
  const LAYOUTS = ["layout-4x4max", "layout-4x4", "layout-8x2"];
  const LAYOUT_LABELS = ["4×4 MAX", "4×4", "8×2"];
  // Exact MPC order: top row A13..A16, bottom row A01..A04
  const MPC_RENDER_ORDER = [12, 13, 14, 15, 8, 9, 10, 11, 4, 5, 6, 7, 0, 1, 2, 3];

  const EXTRA_COLORS = [
    "#E53935", "#FF1744", "#FF6D00", "#FF9800",
    "#FFD600", "#76FF03", "#00E676", "#00E5FF",
    "#00B8D4", "#2979FF", "#9E7BFF", "#E040FB",
    "#FF2DA6", "#FF3D57", "#B8C4D4", "#F97316"
  ];

  // Factory Bank A — mirrors FactorySampleSynthesizer.kt
  const BANK_A_SPECS = [
    { name: "KICK PUNCH",    cat: "DRUMS",  bus: 0, color: "#FF1744", type: "kick",      loop: false, choke: 0, note: "C1" },
    { name: "MANDELÃO KICK", cat: "DRUMS",  bus: 0, color: "#FF3D57", type: "mandelao",  loop: false, choke: 0, note: "D1" },
    { name: "TRAP SNARE",    cat: "SNARE",  bus: 3, color: "#FFD600", type: "snare",     loop: false, choke: 0, note: "E1" },
    { name: "CRISP CLAP",    cat: "CLAP",   bus: 3, color: "#FF9800", type: "clap",      loop: false, choke: 0, note: "F1" },
    { name: "CLSD HAT",      cat: "HAT",    bus: 2, color: "#00E5FF", type: "hat_c",     loop: false, choke: 1, note: "G1" },
    { name: "OPEN HAT",      cat: "HAT",    bus: 2, color: "#00B8D4", type: "hat_o",     loop: false, choke: 1, note: "A1" },
    { name: "RIM / PERC",    cat: "PERC",   bus: 2, color: "#2979FF", type: "rim",       loop: false, choke: 0, note: "B1" },
    { name: "TAMBORZÃO",     cat: "PERC",   bus: 2, color: "#76FF03", type: "tamborzao", loop: false, choke: 0, note: "C2" },
    { name: "808 SUB C",     cat: "808",    bus: 1, color: "#FF6D00", type: "sub808_c",  loop: false, choke: 2, note: "C1" },
    { name: "808 SUB G",     cat: "808",    bus: 1, color: "#F97316", type: "sub808_g",  loop: false, choke: 2, note: "G1" },
    { name: "808 SUB F",     cat: "808",    bus: 1, color: "#FF9800", type: "sub808_f",  loop: false, choke: 2, note: "F1" },
    { name: "SHAKER 16",     cat: "PERC",   bus: 2, color: "#00E676", type: "shaker",    loop: false, choke: 0, note: "D2" },
    { name: "VOX HEY!",      cat: "VOCAL",  bus: 4, color: "#FF2DA6", type: "vox_hey",   loop: false, choke: 3, note: "C3" },
    { name: "VOX CHOP",      cat: "VOCAL",  bus: 4, color: "#E040FB", type: "vox_chop",  loop: false, choke: 3, note: "D3" },
    { name: "BRASS STAB",    cat: "MELODY", bus: 5, color: "#E53935", type: "brass",     loop: false, choke: 4, note: "C3" },
    { name: "FX IMPACT",     cat: "FX",     bus: 6, color: "#9E7BFF", type: "impact",    loop: false, choke: 0, note: "C4" }
  ];

  // Factory Bank B — DJ Battle Kit mirroring FactorySampleSynthesizer.kt
  const BANK_B_SPECS = [
    { name: "BATTLE KICK",   cat: "DRUMS",  bus: 0, color: "#FF1744", type: "battle_kick",  loop: false, choke: 0, note: "C1" },
    { name: "BATTLE SNARE",  cat: "SNARE",  bus: 3, color: "#FFD600", type: "snare",        loop: false, choke: 0, note: "D1" },
    { name: "SNAP CLAP",     cat: "CLAP",   bus: 3, color: "#FF9800", type: "clap",         loop: false, choke: 0, note: "E1" },
    { name: "BAILE PERC",    cat: "PERC",   bus: 2, color: "#76FF03", type: "tamborzao",    loop: false, choke: 0, note: "F1" },
    { name: "TIGHT HAT",     cat: "HAT",    bus: 2, color: "#00E5FF", type: "hat_c",        loop: false, choke: 1, note: "G1" },
    { name: "OPEN HAT",      cat: "HAT",    bus: 2, color: "#00B8D4", type: "hat_o",        loop: false, choke: 1, note: "A1" },
    { name: "SCRATCH CHIRP", cat: "FX",     bus: 6, color: "#FF2DA6", type: "scratch",      loop: false, choke: 0, note: "C4" },
    { name: "WICKA SCRATCH", cat: "FX",     bus: 6, color: "#E040FB", type: "wicka",        loop: false, choke: 0, note: "D4" },
    { name: "808 BATTLE C",  cat: "808",    bus: 1, color: "#FF6D00", type: "sub808_c",     loop: false, choke: 2, note: "C1" },
    { name: "808 BATTLE G",  cat: "808",    bus: 1, color: "#F97316", type: "sub808_g",     loop: false, choke: 2, note: "G1" },
    { name: "808 BATTLE F",  cat: "808",    bus: 1, color: "#FF9800", type: "sub808_f",     loop: false, choke: 2, note: "F1" },
    { name: "VINYL SPIN",    cat: "FX",     bus: 6, color: "#2979FF", type: "vinyl_spin",   loop: false, choke: 0, note: "E4" },
    { name: "VOX YO DROP",   cat: "VOCAL",  bus: 4, color: "#FF2DA6", type: "vox_hey",      loop: false, choke: 3, note: "C3" },
    { name: "VOX HEY GO!",   cat: "VOCAL",  bus: 4, color: "#E040FB", type: "vox_chop",     loop: false, choke: 3, note: "D3" },
    { name: "BATTLE BRASS",  cat: "MELODY", bus: 5, color: "#E53935", type: "brass",        loop: false, choke: 4, note: "C3" },
    { name: "DJ AIRHORN",    cat: "FX",     bus: 6, color: "#FFD600", type: "airhorn",      loop: false, choke: 0, note: "G4" }
  ];

  const BUS_DEFS = [
    { name: "DRUMS",  gain: 0.98, pan: 0, mute: false, solo: false },
    { name: "808",    gain: 0.94, pan: 0, mute: false, solo: false },
    { name: "PERC",   gain: 0.85, pan: 0.08, mute: false, solo: false },
    { name: "SNARE",  gain: 0.92, pan: -0.05, mute: false, solo: false },
    { name: "VOCAL",  gain: 0.88, pan: 0, mute: false, solo: false },
    { name: "MELODY", gain: 0.80, pan: -0.06, mute: false, solo: false },
    { name: "FX",     gain: 0.78, pan: 0.1, mute: false, solo: false },
    { name: "TRACK",  gain: 0.85, pan: 0, mute: false, solo: false }
  ];

  const PIANO_NOTES_16 = [
    { n: "C3", b: false }, { n: "B2", b: false }, { n: "A#2", b: true }, { n: "A2", b: false },
    { n: "G#2", b: true }, { n: "G2", b: false }, { n: "F#2", b: true }, { n: "F2", b: false },
    { n: "E2", b: false }, { n: "D#2", b: true }, { n: "D2", b: false }, { n: "C#2", b: true },
    { n: "C2", b: false }, { n: "B1", b: false }, { n: "A1", b: false }, { n: "G1", b: false }
  ];

  const QUANTIZE_MODES = ["1/16", "1/16T", "1/8", "1/32"];

  const SEQ_PRESETS = {
    funk: {
      0: [1,0,0,1,0,0,1,0,1,0,0,1,0,0,1,0],
      1: [1,0,0,0,0,0,0,0,1,0,0,0,0,0,0,0],
      2: [0,0,0,0,1,0,0,0,0,0,0,0,1,0,0,0],
      3: [0,0,1,0,0,0,0,1,0,0,1,0,0,0,0,1],
      4: [1,0,1,0,1,0,1,0,1,0,1,0,1,0,1,1],
      7: [0,0,0,1,0,0,1,0,0,0,0,1,0,1,0,0],
      8: [1,0,0,0,0,0,1,0,0,0,1,0,0,0,0,0],
      12:[0,0,0,0,0,0,0,0,0,0,0,0,1,0,0,0]
    },
    trap: {
      0: [1,0,0,0,0,0,0,1,0,0,1,0,0,0,0,0],
      2: [0,0,0,0,1,0,0,0,0,0,0,0,1,0,0,0],
      3: [0,0,0,0,1,0,0,0,0,0,0,0,1,0,0,0],
      4: [1,1,1,1,1,0,1,1,1,1,1,1,1,1,0,1],
      5: [0,0,0,0,0,0,0,0,0,0,0,0,0,0,1,0],
      8: [1,0,0,0,0,0,0,1,0,0,1,0,0,1,0,0],
      14:[1,0,0,0,0,0,0,0,0,0,1,0,0,0,0,0]
    },
    house: {
      0: [1,0,0,0,1,0,0,0,1,0,0,0,1,0,0,0],
      2: [0,0,0,0,1,0,0,0,0,0,0,0,1,0,0,0],
      3: [0,0,0,0,1,0,0,0,0,0,0,0,1,0,0,0],
      4: [0,0,1,0,0,0,1,0,0,0,1,0,0,0,1,0],
      5: [0,0,1,0,0,0,1,0,0,0,1,0,0,0,1,0],
      8: [0,0,1,0,0,0,1,0,0,0,1,0,0,0,1,0],
      14:[1,0,0,1,0,0,1,0,0,1,0,0,1,0,0,0]
    }
  };

  // =========================================================================
  // 2. REMOTE CONFIG & TRIAL STATE MACHINE (100% PRESERVED)
  // =========================================================================
  let remoteCfg = {
    enabled: true,
    lockedMessage: "A demonstração interativa está temporariamente indisponível para manutenção. Baixe o aplicativo oficial para continuar produzindo!",
    globalResetVersion: 1,
    attemptDurationsSec: DEFAULT_DURATIONS.slice(),
    cooldownSec: DEFAULT_COOLDOWN,
    clientOverrides: []
  };
  let siteDownloads = {
    playStoreUrl: "https://play.google.com/store/apps/details?id=com.aistudio.beatstationxl.mpxkqt",
    directApkUrl: "https://www.mediafire.com/file/t0uc0fn4g147mgg/LPBeatstationStudio_v33.0_EXTERNO.apk/file",
    extraLinks: []
  };
  let siteContacts = {
    whatsappUrl: "https://wa.me/5521993038280?text=Ol%C3%A1!%20Vim%20pela%20Demo%20Web%20do%20LP%20Beatstation%20Studio."
  };

  function generateClientId() {
    const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
    const pick = () => chars[Math.floor(Math.random() * chars.length)];
    let a = "", b = "";
    for (let i = 0; i < 4; i++) { a += pick(); b += pick(); }
    return `LPW-${a}-${b}`;
  }

  function defaultTrialState(existingId) {
    return {
      clientId: existingId || generateClientId(),
      phase: "READY", // READY | ACTIVE | COOLDOWN | EXHAUSTED
      attemptIndex: 0,
      remainingSec: DEFAULT_DURATIONS[0],
      cooldownEndsAtMs: 0,
      seenGlobalResetVersion: 0,
      seenOverrideVersion: 0
    };
  }

  function loadTrialState() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && typeof parsed.clientId === "string" && parsed.clientId.startsWith("LPW-")) {
          return { ...defaultTrialState(parsed.clientId), ...parsed };
        }
      }
    } catch (_) {}
    return defaultTrialState();
  }

  let state = loadTrialState();
  function saveState() {
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(state)); } catch (_) {}
  }
  saveState();

  function getDurations() {
    return Array.isArray(remoteCfg.attemptDurationsSec) && remoteCfg.attemptDurationsSec.length === 3
      ? remoteCfg.attemptDurationsSec.map((n, i) => {
          const v = parseInt(n, 10);
          return Number.isFinite(v) && v >= 30 && v <= 3600 ? v : DEFAULT_DURATIONS[i];
        })
      : DEFAULT_DURATIONS;
  }

  function getCooldownSec() {
    const v = parseInt(remoteCfg.cooldownSec, 10);
    return Number.isFinite(v) && v >= 30 && v <= 7200 ? v : DEFAULT_COOLDOWN;
  }

  function findClientOverride() {
    const list = Array.isArray(remoteCfg.clientOverrides) ? remoteCfg.clientOverrides : [];
    const target = String(state.clientId || "").trim().toUpperCase();
    return list.find((item) => item && String(item.clientId || "").trim().toUpperCase() === target) || null;
  }

  function applyRemoteRules() {
    const durations = getDurations();
    const globalVer = parseInt(remoteCfg.globalResetVersion, 10) || 1;
    if (state.seenGlobalResetVersion === 0) {
      state.seenGlobalResetVersion = globalVer;
      saveState();
    } else if (globalVer > state.seenGlobalResetVersion) {
      state = {
        ...defaultTrialState(state.clientId),
        remainingSec: durations[0],
        seenGlobalResetVersion: globalVer,
        seenOverrideVersion: state.seenOverrideVersion
      };
      stopAllAudio(true);
      saveState();
      showToast("Suas 3 tentativas foram resetadas pelo administrador!");
    }
    const ov = findClientOverride();
    if (ov) {
      const ovVer = parseInt(ov.resetVersion, 10) || 1;
      const action = String(ov.action || "").toUpperCase();
      if (action === "RESET" && ovVer > (state.seenOverrideVersion || 0)) {
        state = {
          ...defaultTrialState(state.clientId),
          remainingSec: durations[0],
          seenGlobalResetVersion: globalVer,
          seenOverrideVersion: ovVer
        };
        stopAllAudio(true);
        saveState();
        showToast("Acesso demo resetado para o seu ID!");
      } else if (action === "ALLOW" && ovVer > (state.seenOverrideVersion || 0)) {
        if (state.phase === "COOLDOWN" || state.phase === "EXHAUSTED") {
          state.phase = "READY";
          state.attemptIndex = 0;
          state.remainingSec = durations[0];
          state.cooldownEndsAtMs = 0;
        }
        state.seenOverrideVersion = ovVer;
        saveState();
        showToast("Acesso demo liberado para o seu ID!");
      } else if (action === "LOCK" && ovVer > (state.seenOverrideVersion || 0)) {
        state.seenOverrideVersion = ovVer;
        stopAllAudio(true);
        saveState();
        showToast("Acesso demo bloqueado para o seu ID.");
      }
    }
    if (isGloballyLocked().locked && activeVoices.length > 0) {
      stopAllAudio(true);
    } else if (isGloballyLocked().locked && isPlayingSeq) {
      stopAllAudio(true);
    }
  }

  function isGloballyLocked() {
    const ov = findClientOverride();
    const ovAction = ov ? String(ov.action || "").toUpperCase() : "";
    if (ovAction === "ALLOW") return { locked: false, reason: "", msg: "" };
    if (ovAction === "LOCK") return { locked: true, reason: "CLIENT_LOCKED", msg: ov.note || "O acesso de demonstração foi bloqueado para este ID." };
    if (remoteCfg.enabled === false) return { locked: true, reason: "ADMIN_DISABLED", msg: remoteCfg.lockedMessage };
    return { locked: false, reason: "", msg: "" };
  }

  function canMakeSound() {
    return !isGloballyLocked().locked && state.phase === "ACTIVE";
  }

  function ensureStartedByUserGesture() {
    if (isGloballyLocked().locked) return false;
    if (state.phase === "COOLDOWN" || state.phase === "EXHAUSTED") return false;
    if (state.phase === "READY") startAttempt();
    return state.phase === "ACTIVE";
  }

  function getExternalApkUrl() {
    const extras = Array.isArray(siteDownloads?.extraLinks) ? siteDownloads.extraLinks : [];
    const first = extras.find((e) => e && e.url && /^https?:\/\//i.test(String(e.url).trim()));
    if (first) return String(first.url).trim();
    const d = String(siteDownloads?.directApkUrl || "").trim();
    return /^https?:\/\//i.test(d) ? d : "#download";
  }

  function showToast(msg) {
    const t = $("toast");
    if (!t) return;
    t.textContent = msg;
    t.classList.add("show");
    clearTimeout(t._tid);
    t._tid = setTimeout(() => t.classList.remove("show"), 2600);
  }

  function fmtMMSS(sec) {
    const s = Math.max(0, Math.ceil(sec));
    return `${String(Math.floor(s / 60)).padStart(2, "0")}:${String(s % 60).padStart(2, "0")}`;
  }

  function copyId() {
    const id = state.clientId;
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(id).then(() => showToast(`ID copiado: ${id}`)).catch(() => showToast(`Seu ID: ${id}`));
    } else {
      showToast(`Seu ID: ${id}`);
    }
  }

  function dbToLin(db) {
    return Math.pow(10, db / 20);
  }

  function clamp(v, lo, hi) {
    return Math.max(lo, Math.min(hi, v));
  }

  // =========================================================================
  // 3. REAL 48kHz PCM SYNTHESIZER (FactorySampleSynthesizer.kt)
  // =========================================================================
  function pseudoRand(seed) {
    let x = seed | 0;
    return () => {
      x ^= x << 13; x ^= x >>> 17; x ^= x << 5;
      return ((x >>> 0) / 4294967295) * 2 - 1;
    };
  }

  function normalizePcm(pcm, target = 0.90) {
    let peak = 0;
    for (let i = 0; i < pcm.length; i++) {
      const a = Math.abs(pcm[i]);
      if (a > peak) peak = a;
    }
    if (peak > 1e-4) {
      const g = target / peak;
      for (let i = 0; i < pcm.length; i++) pcm[i] *= g;
    }
    return pcm;
  }

  function synthesizePcm(type, sr = TARGET_SR) {
    const rng = pseudoRand(type.split("").reduce((a, c) => a * 31 + c.charCodeAt(0), 1337));
    const mk = (sec) => new Float32Array(Math.max(1024, Math.floor(sr * sec)));
    let d;

    switch (type) {
      case "kick":
      case "battle_kick": {
        d = mk(0.46);
        let ph = 0;
        const f0 = type === "battle_kick" ? 185 : 165;
        for (let i = 0; i < d.length; i++) {
          const t = i / sr;
          const freq = 48 + f0 * Math.exp(-t * 30);
          ph += (2 * Math.PI * freq) / sr;
          const env = Math.exp(-t * 7.5);
          const click = t < 0.009 ? rng() * Math.exp(-t * 420) * 0.45 : 0;
          d[i] = Math.tanh((Math.sin(ph) * env + click) * (type === "battle_kick" ? 1.8 : 1.45));
        }
        break;
      }
      case "mandelao": {
        d = mk(0.58);
        let ph = 0;
        for (let i = 0; i < d.length; i++) {
          const t = i / sr;
          const freq = 42 + 190 * Math.exp(-t * 24);
          ph += (2 * Math.PI * freq) / sr;
          const body = Math.sin(ph) + 0.35 * Math.sin(ph * 2);
          const env = Math.exp(-t * 4.4);
          const transient = t < 0.012 ? Math.sin(2 * Math.PI * 1900 * t) * Math.exp(-t * 280) * 0.4 : 0;
          d[i] = Math.tanh((body * env + transient) * 2.1);
        }
        break;
      }
      case "snare": {
        d = mk(0.32);
        let ph = 0, lp = 0;
        for (let i = 0; i < d.length; i++) {
          const t = i / sr;
          ph += (2 * Math.PI * (185 + 90 * Math.exp(-t * 45))) / sr;
          const tone = Math.sin(ph) * Math.exp(-t * 20) * 0.55;
          const n = rng();
          lp = lp * 0.25 + n * 0.75;
          const noise = (n - lp * 0.45) * Math.exp(-t * 14) * 0.82;
          d[i] = Math.tanh((tone + noise) * 1.4);
        }
        break;
      }
      case "clap": {
        d = mk(0.34);
        let lp = 0;
        for (let i = 0; i < d.length; i++) {
          const t = i / sr;
          const n = rng();
          lp = lp * 0.35 + n * 0.65;
          const hp = n - lp;
          const b1 = t >= 0 && t < 0.014 ? Math.exp(-t * 240) : 0;
          const b2 = t >= 0.011 && t < 0.028 ? Math.exp(-(t - 0.011) * 220) : 0;
          const b3 = t >= 0.022 && t < 0.042 ? Math.exp(-(t - 0.022) * 200) : 0;
          const tail = t >= 0.028 ? Math.exp(-(t - 0.028) * 11) * 0.62 : 0;
          d[i] = Math.tanh(hp * (b1 + b2 + b3 + tail) * 2.2);
        }
        break;
      }
      case "hat_c":
      case "hat_o": {
        const dur = type === "hat_o" ? 0.48 : 0.11;
        const dec = type === "hat_o" ? 6.8 : 42;
        d = mk(dur);
        let prev = 0;
        const freqs = [263, 400, 587, 845, 1140, 1520];
        for (let i = 0; i < d.length; i++) {
          const t = i / sr;
          let metal = 0;
          for (let k = 0; k < freqs.length; k++) metal += Math.sin(2 * Math.PI * freqs[k] * t) > 0 ? 1 : -1;
          metal /= freqs.length;
          const raw = rng() * 0.65 + metal * 0.35;
          const hp = raw - prev;
          prev = raw * 0.72;
          d[i] = hp * Math.exp(-t * dec) * 0.9;
        }
        break;
      }
      case "rim": {
        d = mk(0.14);
        for (let i = 0; i < d.length; i++) {
          const t = i / sr;
          const env = Math.exp(-t * 48);
          d[i] = Math.tanh((Math.sin(2 * Math.PI * 520 * t) * 0.7 + Math.sin(2 * Math.PI * 1680 * t) * 0.55) * env * 1.6);
        }
        break;
      }
      case "tamborzao": {
        d = mk(0.55);
        const hits = [0, 0.145, 0.29, 0.39];
        const pitches = [138, 172, 128, 156];
        for (let h = 0; h < hits.length; h++) {
          const st = Math.floor(hits[h] * sr);
          let ph = 0;
          for (let i = st; i < d.length; i++) {
            const t = (i - st) / sr;
            if (t > 0.24) break;
            ph += (2 * Math.PI * (pitches[h] * (1 + 1.1 * Math.exp(-t * 32)))) / sr;
            const slap = t < 0.01 ? rng() * 0.55 * Math.exp(-t * 320) : 0;
            d[i] += Math.tanh((Math.sin(ph) * Math.exp(-t * 14) + slap) * 1.25) * 0.85;
          }
        }
        break;
      }
      case "sub808_c":
      case "sub808_g":
      case "sub808_f": {
        const base = type === "sub808_g" ? 49.0 : type === "sub808_f" ? 43.65 : 65.41;
        d = mk(1.15);
        let ph = 0;
        for (let i = 0; i < d.length; i++) {
          const t = i / sr;
          const f = base + base * 2.2 * Math.exp(-t * 38);
          ph += (2 * Math.PI * f) / sr;
          const env = Math.min(1, t / 0.004) * Math.exp(-t * 2.5);
          d[i] = Math.tanh((Math.sin(ph) + 0.28 * Math.sin(ph * 2)) * env * 1.75);
        }
        break;
      }
      case "shaker": {
        d = mk(0.18);
        let prev = 0;
        for (let i = 0; i < d.length; i++) {
          const t = i / sr;
          const env = Math.sin(Math.min(1, t / 0.025) * Math.PI * 0.5) * Math.exp(-t * 22);
          const n = rng();
          const hp = n - prev;
          prev = n * 0.8;
          d[i] = hp * env * 0.88;
        }
        break;
      }
      case "vox_hey":
      case "vox_chop": {
        d = mk(type === "vox_hey" ? 0.38 : 0.26);
        let ph = 0;
        const baseF = type === "vox_hey" ? 210 : 320;
        for (let i = 0; i < d.length; i++) {
          const t = i / sr;
          const f = baseF * (1 + 0.14 * Math.sin(t * 20) - (type === "vox_hey" ? 0.16 * t : 0));
          ph += (2 * Math.PI * f) / sr;
          // Formant-like vowel stack
          const v = Math.sin(ph) * 0.5 + Math.sin(ph * 2) * 0.32 + Math.sin(ph * 3) * 0.24 + Math.sin(ph * 5) * 0.14 + rng() * 0.06;
          const env = Math.min(1, t / 0.015) * Math.exp(-t * (type === "vox_hey" ? 5.2 : 9.0));
          d[i] = Math.tanh(v * env * 1.7);
        }
        break;
      }
      case "brass": {
        d = mk(0.52);
        const notes = [261.63, 329.63, 392.0, 523.25];
        for (let i = 0; i < d.length; i++) {
          const t = i / sr;
          const env = Math.min(1, t / 0.012) * Math.exp(-t * 4.4);
          let sum = 0;
          for (let n = 0; n < notes.length; n++) {
            const p = notes[n] * t;
            const saw = 2 * (p - Math.floor(0.5 + p));
            sum += saw * 0.25;
          }
          d[i] = Math.tanh(sum * env * 1.9);
        }
        break;
      }
      case "impact": {
        d = mk(1.1);
        let ph = 0, lp = 0;
        for (let i = 0; i < d.length; i++) {
          const t = i / sr;
          ph += (2 * Math.PI * (34 + 95 * Math.exp(-t * 5))) / sr;
          lp = lp * 0.88 + rng() * 0.12;
          const env = Math.exp(-t * 2.2);
          d[i] = Math.tanh((Math.sin(ph) * 0.72 + lp * 1.1) * env * 1.7);
        }
        break;
      }
      case "scratch":
      case "wicka": {
        d = mk(type === "wicka" ? 0.36 : 0.24);
        let ph = 0;
        for (let i = 0; i < d.length; i++) {
          const t = i / sr;
          const sweep = type === "wicka"
            ? 240 + 620 * Math.abs(Math.sin(t * Math.PI * 6.5))
            : 280 + 960 * (t / 0.24);
          ph += (2 * Math.PI * sweep) / sr;
          const sig = Math.sin(ph) + 0.4 * Math.sin(ph * 2.01) + rng() * 0.15;
          const env = Math.sin(Math.min(1, t / 0.008) * Math.PI * 0.5) * (1 - t / (d.length / sr));
          d[i] = Math.tanh(sig * env * 1.6);
        }
        break;
      }
      case "vinyl_spin": {
        d = mk(0.65);
        let ph = 0;
        for (let i = 0; i < d.length; i++) {
          const t = i / sr;
          const r = Math.max(0.05, 1 - t / 0.65);
          ph += (2 * Math.PI * 440 * r) / sr;
          d[i] = Math.tanh((Math.sin(ph) * 0.55 + Math.sin(ph * 1.5) * 0.35 + rng() * 0.1) * r * 1.3);
        }
        break;
      }
      case "airhorn": {
        d = mk(0.68);
        const freqs = [440, 444.5, 554.37, 659.25];
        for (let i = 0; i < d.length; i++) {
          const t = i / sr;
          let sum = 0;
          for (let k = 0; k < freqs.length; k++) {
            const p = freqs[k] * t;
            sum += (2 * (p - Math.floor(0.5 + p))) * 0.25;
          }
          const env = Math.min(1, t / 0.01) * (t < 0.45 ? 1 : Math.exp(-(t - 0.45) * 14));
          d[i] = Math.tanh(sum * env * 2.2);
        }
        break;
      }
      case "acapella_loop": {
        d = mk(1.84); // 4 beats at 130 BPM
        const beat = 60 / 130;
        const notes = [261.6, 311.1, 349.2, 392.0];
        for (let i = 0; i < d.length; i++) {
          const t = i / sr;
          const step = Math.floor(t / (beat * 0.5));
          const lt = t % (beat * 0.5);
          const f = notes[step % notes.length];
          const env = Math.min(1, lt / 0.02) * Math.exp(-lt * 6.5);
          const v = Math.sin(2 * Math.PI * f * t) * 0.45 + Math.sin(2 * Math.PI * f * 2 * t) * 0.25 + rng() * 0.04;
          d[i] = v * env;
        }
        break;
      }
      default: {
        d = mk(0.25);
        for (let i = 0; i < d.length; i++) d[i] = Math.sin(2 * Math.PI * 220 * (i / sr)) * Math.exp(-(i / sr) * 10);
      }
    }
    return normalizePcm(d, 0.90);
  }

  function makeEmptyPcm() {
    return new Float32Array(128);
  }

  // =========================================================================
  // 4. PAD MODEL (128 PADS = 8 BANKS × 16) + SEQUENCER + ARRANGER
  // =========================================================================
  function createPad(spec, bankIdx, padIdx) {
    const isEmpty = !spec;
    const pcm = isEmpty ? makeEmptyPcm() : synthesizePcm(spec.type, TARGET_SR);
    return {
      id: `${BANKS[bankIdx]}${String(padIdx + 1).padStart(2, "0")}`,
      name: isEmpty ? "VAZIO" : spec.name,
      category: isEmpty ? "EMPTY" : spec.cat,
      bus: isEmpty ? 0 : spec.bus,
      color: isEmpty ? "#303646" : spec.color,
      type: isEmpty ? "empty" : spec.type,
      note: isEmpty ? "C5" : spec.note,
      loop: isEmpty ? false : !!spec.loop,
      playMode: isEmpty ? "oneshot" : (spec.loop ? "loop" : "oneshot"),
      choke: isEmpty ? 0 : (spec.choke || 0),
      monoRetrigger: true,
      volume: 1.0,
      gainDb: 0,
      pan: 0,
      pitch: 0,
      fine: 0,
      origBpm: 130,
      stretch: 100,
      keyLock: true,
      fadeInMs: 0,
      fadeOutMs: 0,
      decayMs: 1200,
      trimStart: 0,
      trimEnd: 1,
      muted: false,
      slices: [], // normalized positions [0..1]
      fx: { od: 0, del: 0, delFb: 0.35, echo: 0, rev: 0, cho: 0, cmp: 0, cut: 18000, res: 0.2 },
      pcm, // Float32Array @ TARGET_SR
      sampleRate: TARGET_SR,
      buffer: null // lazily built AudioBuffer for real audioCtx
    };
  }

  function createFactoryBank(bankIdx) {
    if (bankIdx === 0) return BANK_A_SPECS.map((s, i) => createPad(s, 0, i));
    if (bankIdx === 1) return BANK_B_SPECS.map((s, i) => createPad(s, 1, i));
    return Array.from({ length: 16 }, (_, i) => createPad(null, bankIdx, i));
  }

  let banks = BANKS.map((_, bi) => createFactoryBank(bi));
  const mixerChannels = BUS_DEFS.map((b) => ({ ...b }));
  const loadedLibrary = [
    {
      name: "ACAPELLA_GROOVE_130BPM.WAV",
      category: "VOCAL",
      pcm: synthesizePcm("acapella_loop", TARGET_SR),
      sampleRate: TARGET_SR,
      buffer: null
    }
  ];

  // 4 Patterns × 16 Pads × 16 Steps (each step stores velocity 0 = off, 1..127 = active)
  function emptyPattern() {
    return Array.from({ length: 16 }, () => Array(16).fill(0));
  }
  function makePresetPattern(presetObj) {
    const p = emptyPattern();
    Object.keys(presetObj).forEach((k) => {
      const idx = parseInt(k, 10);
      presetObj[k].forEach((v, s) => { p[idx][s] = v ? (s % 4 === 0 ? 118 : 96) : 0; });
    });
    return p;
  }

  const patterns = [
    makePresetPattern(SEQ_PRESETS.funk),
    makePresetPattern(SEQ_PRESETS.trap),
    makePresetPattern(SEQ_PRESETS.house),
    emptyPattern()
  ];
  // 8-Bar Arranger: row 0..3 selects which pattern plays per bar (0..7)
  const arrangerBars = [
    [1, 0, 1, 0, 0, 0, 1, 0], // P1 FUNK
    [0, 1, 0, 0, 1, 0, 0, 1], // P2 TRAP
    [0, 0, 0, 1, 0, 1, 0, 0], // P3 HOUSE
    [0, 0, 0, 0, 0, 0, 0, 0]  // P4 USER
  ];

  // =========================================================================
  // 5. STUDIO UI STATE
  // =========================================================================
  let activeTab = "MAIN";
  let currentBank = 0;
  let selectedPadIndex = 0;
  let layoutIdx = 0;
  let bpm = 130;
  let tapTimes = [];
  let swingPct = 54;
  let quantizeIdx = 0;
  let masterVol = 1.0;
  let lightTheme = false;
  let leftDrawerOpen = true;
  let rightDrawerOpen = false;
  let qlinkMode = "PAD"; // PAD | PROG | MIXER | AIR
  let stripMode = "RPT"; // RPT | PITCH | XYFX
  let mixerSubTab = "CONSOLE"; // CONSOLE | SYNTH | MASTER
  let mixerMode = "BUS"; // BUS | PAD
  let sampleSubTab = "CUT"; // CUT | PITCH | FX | GAIN | STEMS
  let gridTool = "DRAW"; // DRAW | ERASE | SELECT
  let gridPage = 0; // 0 = pads 0..7, 1 = pads 8..15
  let arrangerMode = false;
  let currentPattern = 0;
  let activeBar = 0;

  let padEditMode = false;
  let trkMuteMode = false;
  let swapSourceIdx = null;
  let clipboardPad = null;
  let slideEnabled = false;
  let selOnlyMode = false;
  let pad3dMode = false;
  let padMuteMode = false;
  let latchMode = false;
  let pitch16Mode = false;
  let ledsEnabled = true;
  let noticeHidden = false;
  let metroEnabled = false;
  let snapZeroCross = false;
  let waveZoom = 1;
  let wavePan = 0;
  let scaleMode = "auto";
  let pushedHistory = false;

  let isPlayingSeq = false;
  let seqStep = -1;
  let seqTimer = null;
  let repeatTimer = null;
  let macroTimer = null;
  let repeatDiv = 4;
  let stripPitchSemis = 0;

  let vintageMode = "MPC_XL_CLEAN";
  let synthMode = "SUB_808";
  let synth808Oct = 2;
  let synth808Sub = true;
  const synthCfg = { glide: 45, punch: 0.65, decay: 950, drive: 0.35, cutoff: 2600 };
  let lastSynthFreq = 65.41;

  const fxState = {
    filterType: "lowpass",
    filter24: false,
    cutoff: 18000,
    reso: 0.15,
    sidechain: 0,
    delayMix: 0,
    delayFb: 0.35,
    reverbMix: 0,
    crush: 0,
    drive: 0,
    ceiling: 0.96
  };
  let xyFxMode = "lowpass";
  let xyHold = false;

  const undoStack = [];
  const redoStack = [];
  function snapshotPads() {
    return banks[currentBank].map((p) => ({
      ...p,
      fx: { ...p.fx },
      slices: p.slices.slice(),
      pcm: p.pcm // keep Float32Array reference for instant lightweight undo
    }));
  }
  function pushUndo() {
    undoStack.push({ bank: currentBank, pads: snapshotPads() });
    if (undoStack.length > 20) undoStack.shift();
    redoStack.length = 0;
  }
  function doUndo() {
    const snap = undoStack.pop();
    if (!snap) return showToast("Nada para desfazer.");
    redoStack.push({ bank: currentBank, pads: snapshotPads() });
    currentBank = snap.bank;
    banks[currentBank] = snap.pads;
    renderAll();
    showToast("Desfeito.");
  }
  function doRedo() {
    const snap = redoStack.pop();
    if (!snap) return showToast("Nada para refazer.");
    undoStack.push({ bank: currentBank, pads: snapshotPads() });
    currentBank = snap.bank;
    banks[currentBank] = snap.pads;
    renderAll();
    showToast("Refeito.");
  }

  function getPad(bank = currentBank, idx = selectedPadIndex) {
    return banks[bank][idx];
  }

  // =========================================================================
  // 6. REAL 48kHz WEB AUDIO DSP ENGINE (RealTimeDspEngine.kt + MpcPadFxProcessor.kt)
  // =========================================================================
  let audioCtx = null;
  let masterFilterA = null;
  let masterFilterB = null; // 24dB cascaded stage
  let sidechainGain = null;
  let vintageFilter = null;
  let masterCrush = null;
  let masterDrive = null;
  let delayNodeL = null;
  let delayNodeR = null;
  let delayFbL = null;
  let delayFbR = null;
  let delayWet = null;
  let reverbNode = null;
  let reverbWet = null;
  let masterLimiter = null;
  let masterGain = null;
  let masterAnalyser = null;
  let masterAnalyserData = null;
  let recordDest = null;
  let mediaRecorder = null;
  let recChunks = [];
  let recBlobUrl = null;
  let isRecording = false;
  let isOverdub = false;

  const chNodes = [];
  const activeVoices = []; // { id, bank, padIdx, choke, src, outGain, startTime }
  let voiceIdSeq = 1;

  const trackAudio = new Audio();
  trackAudio.crossOrigin = "anonymous";
  let trackObjectUrl = null;
  let trackGainNode = null;
  let trackSourceNode = null;

  function makeDriveCurve(amount) {
    const k = amount * 65;
    const n = 512;
    const curve = new Float32Array(n);
    for (let i = 0; i < n; i++) {
      const x = (i * 2) / n - 1;
      curve[i] = k <= 0.01 ? x : ((3 + k) * x * 20 * (Math.PI / 180)) / (Math.PI + k * Math.abs(x));
    }
    return curve;
  }

  function makeCrushCurve(amount) {
    const n = 512;
    const curve = new Float32Array(n);
    if (amount <= 0.01) {
      for (let i = 0; i < n; i++) curve[i] = (i * 2) / n - 1;
      return curve;
    }
    const steps = Math.max(4, Math.round(64 - amount * 58));
    for (let i = 0; i < n; i++) {
      const x = (i * 2) / n - 1;
      curve[i] = Math.round(x * steps) / steps;
    }
    return curve;
  }

  // Zero-Ducking Analog Soft-Limiter (knee 0.78, ceiling 0.80..0.98)
  function makeSoftLimiterCurve(ceiling) {
    const knee = 0.78;
    const ceil = clamp(ceiling, 0.80, 0.98);
    const n = 1024;
    const curve = new Float32Array(n);
    for (let i = 0; i < n; i++) {
      const x = (i * 2) / (n - 1) - 1;
      const a = Math.abs(x);
      if (a <= knee) {
        curve[i] = x;
      } else {
        const excess = a - knee;
        const span = Math.max(0.01, ceil - knee);
        const soft = knee + span * Math.tanh(excess / span);
        curve[i] = Math.sign(x) * soft;
      }
    }
    return curve;
  }

  function makeReverbIR(ctx, seconds = 1.65, decay = 2.6) {
    const len = Math.floor(ctx.sampleRate * seconds);
    const buf = ctx.createBuffer(2, len, ctx.sampleRate);
    for (let c = 0; c < 2; c++) {
      const d = buf.getChannelData(c);
      for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, decay);
    }
    return buf;
  }

  function ensureAudio() {
    if (!audioCtx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      try {
        audioCtx = new AC({ sampleRate: TARGET_SR, latencyHint: "interactive" });
      } catch (_) {
        audioCtx = new AC();
      }

      sidechainGain = audioCtx.createGain();
      sidechainGain.gain.value = 1;

      vintageFilter = audioCtx.createBiquadFilter();
      vintageFilter.type = "lowpass";
      vintageFilter.frequency.value = 20000;
      vintageFilter.Q.value = 0.5;

      masterFilterA = audioCtx.createBiquadFilter();
      masterFilterA.type = fxState.filterType;
      masterFilterA.frequency.value = fxState.cutoff;
      masterFilterA.Q.value = 0.6 + fxState.reso * 11;

      masterFilterB = audioCtx.createBiquadFilter();
      masterFilterB.type = fxState.filterType;
      masterFilterB.frequency.value = fxState.filter24 ? fxState.cutoff : 20000;
      masterFilterB.Q.value = fxState.filter24 ? (0.6 + fxState.reso * 7) : 0.1;

      masterCrush = audioCtx.createWaveShaper();
      masterCrush.curve = makeCrushCurve(fxState.crush);

      masterDrive = audioCtx.createWaveShaper();
      masterDrive.curve = makeDriveCurve(fxState.drive);
      masterDrive.oversample = "2x";

      // Ping-pong tempo-synced delay
      delayNodeL = audioCtx.createDelay(1.6);
      delayNodeR = audioCtx.createDelay(1.6);
      delayFbL = audioCtx.createGain();
      delayFbR = audioCtx.createGain();
      const beatSec = 60 / Math.max(60, bpm);
      delayNodeL.delayTime.value = clamp(beatSec * 0.75, 0.05, 1.4);
      delayNodeR.delayTime.value = clamp(beatSec * 0.5, 0.05, 1.4);
      delayFbL.gain.value = fxState.delayFb;
      delayFbR.gain.value = fxState.delayFb;
      delayWet = audioCtx.createGain();
      delayWet.gain.value = fxState.delayMix;

      const delMerge = audioCtx.createChannelMerger(2);
      const delDampL = audioCtx.createBiquadFilter();
      const delDampR = audioCtx.createBiquadFilter();
      delDampL.type = "lowpass"; delDampL.frequency.value = 4200;
      delDampR.type = "lowpass"; delDampR.frequency.value = 4200;
      delayNodeL.connect(delDampL);
      delDampL.connect(delayFbL);
      delayFbL.connect(delayNodeR);
      delayNodeR.connect(delDampR);
      delDampR.connect(delayFbR);
      delayFbR.connect(delayNodeL);
      delayNodeL.connect(delMerge, 0, 0);
      delayNodeR.connect(delMerge, 0, 1);
      delMerge.connect(delayWet);

      reverbNode = audioCtx.createConvolver();
      reverbNode.buffer = makeReverbIR(audioCtx);
      reverbWet = audioCtx.createGain();
      reverbWet.gain.value = fxState.reverbMix;

      masterLimiter = audioCtx.createWaveShaper();
      masterLimiter.curve = makeSoftLimiterCurve(fxState.ceiling);
      masterLimiter.oversample = "4x";

      masterGain = audioCtx.createGain();
      masterGain.gain.value = masterVol;

      masterAnalyser = audioCtx.createAnalyser();
      masterAnalyser.fftSize = 64;
      masterAnalyserData = new Uint8Array(masterAnalyser.frequencyBinCount);

      sidechainGain.connect(vintageFilter);
      vintageFilter.connect(masterFilterA);
      masterFilterA.connect(masterFilterB);
      masterFilterB.connect(masterCrush);
      masterCrush.connect(masterDrive);

      masterDrive.connect(masterLimiter);
      masterDrive.connect(delayNodeL);
      delayWet.connect(masterLimiter);
      masterDrive.connect(reverbNode);
      reverbNode.connect(reverbWet);
      reverbWet.connect(masterLimiter);

      masterLimiter.connect(masterGain);
      masterGain.connect(masterAnalyser);
      masterAnalyser.connect(audioCtx.destination);

      if (audioCtx.createMediaStreamDestination) {
        recordDest = audioCtx.createMediaStreamDestination();
        masterGain.connect(recordDest);
      }

      mixerChannels.forEach((ch, idx) => {
        const g = audioCtx.createGain();
        g.gain.value = ch.gain;
        const p = audioCtx.createStereoPanner ? audioCtx.createStereoPanner() : null;
        if (p) p.pan.value = ch.pan;
        const an = audioCtx.createAnalyser();
        an.fftSize = 32;
        if (p) { g.connect(p); p.connect(an); } else { g.connect(an); }
        an.connect(sidechainGain);
        chNodes[idx] = { gain: g, panner: p, analyser: an, data: new Uint8Array(an.frequencyBinCount) };
      });
      applyVintageMode(vintageMode);
      updateBusGains();
    }
    if (audioCtx.state === "suspended") audioCtx.resume().catch(() => {});
    return audioCtx;
  }

  function applyVintageMode(mode) {
    vintageMode = mode;
    if (vintageFilter && masterCrush && audioCtx) {
      const now = audioCtx.currentTime;
      if (mode === "MPC60") {
        vintageFilter.frequency.setTargetAtTime(11800, now, 0.02);
        vintageFilter.Q.setTargetAtTime(1.1, now, 0.02);
        masterCrush.curve = makeCrushCurve(Math.max(fxState.crush, 0.35));
      } else if (mode === "MPC3000") {
        vintageFilter.frequency.setTargetAtTime(15500, now, 0.02);
        vintageFilter.Q.setTargetAtTime(0.85, now, 0.02);
        masterCrush.curve = makeCrushCurve(Math.max(fxState.crush, 0.14));
      } else if (mode === "SP1200") {
        vintageFilter.frequency.setTargetAtTime(8400, now, 0.02);
        vintageFilter.Q.setTargetAtTime(1.75, now, 0.02);
        masterCrush.curve = makeCrushCurve(Math.max(fxState.crush, 0.58));
      } else {
        vintageFilter.frequency.setTargetAtTime(20000, now, 0.02);
        vintageFilter.Q.setTargetAtTime(0.5, now, 0.02);
        masterCrush.curve = makeCrushCurve(fxState.crush);
      }
    }
    document.querySelectorAll("#mpxVintageRow [data-vintage]").forEach((el) => {
      el.classList.toggle("on", el.dataset.vintage === mode);
    });
  }

  function updateMasterFilterNodes() {
    if (!masterFilterA || !masterFilterB || !audioCtx) return;
    const now = audioCtx.currentTime;
    masterFilterA.type = fxState.filterType;
    masterFilterA.frequency.setTargetAtTime(fxState.cutoff, now, 0.015);
    masterFilterA.Q.setTargetAtTime(0.6 + fxState.reso * 11, now, 0.015);
    masterFilterB.type = fxState.filterType;
    if (fxState.filter24) {
      masterFilterB.frequency.setTargetAtTime(fxState.cutoff, now, 0.015);
      masterFilterB.Q.setTargetAtTime(0.5 + fxState.reso * 7, now, 0.015);
    } else {
      masterFilterB.type = "lowpass";
      masterFilterB.frequency.setTargetAtTime(20000, now, 0.015);
      masterFilterB.Q.setTargetAtTime(0.1, now, 0.015);
    }
  }

  function updateBusGains() {
    const anySolo = mixerChannels.some((c) => c.solo);
    mixerChannels.forEach((c, i) => {
      const node = chNodes[i];
      if (!node || !audioCtx) return;
      const audible = anySolo ? c.solo : !c.mute;
      node.gain.gain.setTargetAtTime(audible ? c.gain : 0, audioCtx.currentTime, 0.01);
      if (node.panner) node.panner.pan.setTargetAtTime(c.pan, audioCtx.currentTime, 0.01);
    });
  }

  function getOrBuildAudioBuffer(pad) {
    if (!audioCtx || !pad || pad.type === "empty" || !pad.pcm || pad.pcm.length === 0) return null;
    if (!pad.buffer || pad.buffer.sampleRate !== pad.sampleRate || pad.buffer.length !== pad.pcm.length) {
      const buf = audioCtx.createBuffer(1, pad.pcm.length, pad.sampleRate || TARGET_SR);
      buf.getChannelData(0).set(pad.pcm);
      pad.buffer = buf;
    }
    return pad.buffer;
  }

  function stopVoice(v, fast = true) {
    if (!v || v._stopped) return;
    v._stopped = true;
    try {
      const now = audioCtx ? audioCtx.currentTime : 0;
      if (v.outGain && audioCtx) {
        v.outGain.gain.cancelScheduledValues(now);
        v.outGain.gain.setValueAtTime(Math.max(0.0001, v.outGain.gain.value), now);
        v.outGain.gain.linearRampToValueAtTime(0.0001, now + (fast ? 0.006 : 0.04));
      }
      if (v.src && audioCtx) v.src.stop(now + (fast ? 0.01 : 0.05));
      if (Array.isArray(v.extraOscs)) {
        v.extraOscs.forEach((osc) => { try { osc.stop(now + (fast ? 0.01 : 0.05)); } catch (_) {} });
      }
    } catch (_) {}
    setTimeout(() => {
      try { v.src?.disconnect(); } catch (_) {}
      try { v.outGain?.disconnect(); } catch (_) {}
      if (Array.isArray(v.extraNodes)) {
        v.extraNodes.forEach((nd) => { try { nd.disconnect(); } catch (_) {} });
      }
    }, fast ? 40 : 90);
    if (v.isLoop) setTimeout(updatePadLoopIndicators, 15);
  }

  function stopPadVoices(bankIdx, padIdx, fast = true) {
    let stopped = false;
    for (let i = activeVoices.length - 1; i >= 0; i--) {
      const v = activeVoices[i];
      if (v.bank === bankIdx && v.padIdx === padIdx) {
        stopVoice(v, fast);
        activeVoices.splice(i, 1);
        stopped = true;
      }
    }
    if (stopped) updatePadLoopIndicators();
    return stopped;
  }

  function isPadLooping(bankIdx, padIdx) {
    return activeVoices.some((v) => !v._stopped && v.bank === bankIdx && v.padIdx === padIdx && v.isLoop);
  }

  function updatePadLoopIndicators() {
    document.querySelectorAll("#mpxPadGrid .mpx-pad").forEach((el) => {
      const pIdx = Number(el.dataset.idx);
      const pad = banks[currentBank]?.[pIdx];
      const armed = !!pad && pad.type !== "empty" && (pad.playMode === "loop" || !!pad.loop);
      const playingLoop = isPadLooping(currentBank, pIdx);
      el.classList.toggle("looping", playingLoop);
      el.classList.toggle("loop-armed", armed && !playingLoop);
    });
  }

  function pushLiveLoopUpdate(bankIdx, padIdx) {
    const pad = banks[bankIdx]?.[padIdx];
    if (!pad) return;
    const loopOn = pad.playMode === "loop" || !!pad.loop;
    activeVoices.forEach((v) => {
      if (!v._stopped && v.bank === bankIdx && v.padIdx === padIdx && v.src) {
        try {
          v.src.loop = loopOn;
          v.isLoop = loopOn;
          if (loopOn && v.src.buffer) {
            const dur = v.src.buffer.duration;
            const s = clamp(pad.trimStart, 0, 0.96) * dur;
            const e = clamp(Math.max(pad.trimStart + 0.02, pad.trimEnd), 0.02, 1.0) * dur;
            v.src.loopStart = s;
            v.src.loopEnd = e > s + 0.005 ? e : dur;
            v.startOffsetSec = s;
            v.endOffsetSec = v.src.loopEnd;
            v.bufDurSec = dur;
          }
        } catch (err) {
          console.warn("pushLiveLoopUpdate:", err);
        }
      }
    });
    updatePadLoopIndicators();
  }

  function stopAllAudio(clearSeq = true) {
    while (activeVoices.length) stopVoice(activeVoices.pop(), true);
    if (clearSeq) {
      if (seqTimer) { clearTimeout(seqTimer); seqTimer = null; }
      isPlayingSeq = false;
      seqStep = -1;
      highlightSeqPlayhead(-1);
    }
    if (repeatTimer) { clearInterval(repeatTimer); repeatTimer = null; }
    if (macroTimer) { clearInterval(macroTimer); macroTimer = null; }
    try { trackAudio.pause(); } catch (_) {}
    updatePadLoopIndicators();
    updateTransportUI();
  }

  function triggerSidechainDuck() {
    if (!sidechainGain || !audioCtx || fxState.sidechain <= 0.01) return;
    const now = audioCtx.currentTime;
    const depth = clamp(1 - fxState.sidechain * 0.86, 0.12, 1);
    sidechainGain.gain.cancelScheduledValues(now);
    sidechainGain.gain.setValueAtTime(depth, now);
    sidechainGain.gain.exponentialRampToValueAtTime(1, now + Math.max(0.08, (60 / Math.max(60, bpm)) * 0.45));
  }

  // Trigger pad with isolated per-pad FX rack (MpcPadFxProcessor.kt + RealTimeDspEngine.kt)
  function triggerPad(bankIdx, padIdx, extraSemis = 0, vel = 1.0, userGesture = false, forceLoop = false) {
    if (userGesture && !ensureStartedByUserGesture()) { renderTimerUI(); return; }
    if (!canMakeSound()) return;
    const ctx = ensureAudio();
    if (!ctx) return;

    const pad = banks[bankIdx]?.[padIdx];
    if (!pad || pad.type === "empty" || pad.muted) return;

    const buf = getOrBuildAudioBuffer(pad);
    if (!buf || buf.duration <= 0.001) return;

    const padOwnsLoop = pad.playMode === "loop" || !!pad.loop;
    const isLoop = !!forceLoop || padOwnsLoop;
    const isLatched = !!forceLoop && !padOwnsLoop;

    const startNow = () => {
      if (!canMakeSound()) return;
      // Enforce explicit choke group & mono/loop self-retrigger INSIDE startNow()
      // so rapid taps while AudioContext resumes never stack duplicate voices.
      for (let i = activeVoices.length - 1; i >= 0; i--) {
        const v = activeVoices[i];
        if ((pad.choke > 0 && v.choke === pad.choke) || ((pad.monoRetrigger || isLoop) && v.bank === bankIdx && v.padIdx === padIdx)) {
          stopVoice(v, true);
          activeVoices.splice(i, 1);
        }
      }
      // 32-voice cap
      while (activeVoices.length >= MAX_VOICES) {
        stopVoice(activeVoices.shift(), true);
      }

      const src = ctx.createBufferSource();
      src.buffer = buf;

      const totalSemis = (pad.pitch || 0) + (pad.fine || 0) / 100 + extraSemis + stripPitchSemis;
      const bpmRatio = pad.keyLock ? 1 : (bpm / Math.max(60, pad.origBpm || 130));
      const stretchRatio = (pad.stretch || 100) / 100;
      src.playbackRate.value = clamp(Math.pow(2, totalSemis / 12) * bpmRatio * stretchRatio, 0.25, 4.0);

      let startOffset = clamp(pad.trimStart || 0, 0, 0.96) * buf.duration;
      let endOffset = clamp(Math.max((pad.trimStart || 0) + 0.02, pad.trimEnd || 1), 0.02, 1.0) * buf.duration;
      if (endOffset <= startOffset + 0.005) {
        startOffset = 0;
        endOffset = buf.duration;
      }
      const regionDur = Math.max(0.01, endOffset - startOffset);

      if (isLoop) {
        src.loop = true;
        src.loopStart = startOffset;
        src.loopEnd = endOffset;
      }

      const now = ctx.currentTime;
      const outGain = ctx.createGain();
      const targetLevel = clamp(pad.volume * dbToLin(pad.gainDb) * vel, 0, 2.5);
      const fadeInSec = Math.max(0.002, (pad.fadeInMs || 0) / 1000);
      const playDur = regionDur / src.playbackRate.value;
      const fadeOutSec = Math.min(playDur * 0.6, Math.max(0.006, (pad.fadeOutMs || 0) / 1000));

      outGain.gain.setValueAtTime(0.0001, now);
      outGain.gain.linearRampToValueAtTime(Math.max(0.0001, targetLevel), now + Math.min(fadeInSec, isLoop ? 0.08 : fadeInSec));
      if (!isLoop) {
        const decaySec = Math.min(playDur, Math.max(0.04, (pad.decayMs || 1200) / 1000));
        if (fadeOutSec > 0.008 || decaySec < playDur) {
          outGain.gain.setValueAtTime(Math.max(0.0001, targetLevel), now + Math.max(fadeInSec, decaySec - fadeOutSec));
          outGain.gain.linearRampToValueAtTime(0.0001, now + decaySec);
        }
      }

      // Isolated per-pad DSP chain
      const extraNodes = [];
      const extraOscs = [];
      let tail = src;
      const fx = pad.fx;
      if (fx.cut < 17500 || fx.res > 0.22) {
        const pf = ctx.createBiquadFilter();
        pf.type = "lowpass";
        pf.frequency.value = clamp(fx.cut, 80, 18000);
        pf.Q.value = 0.6 + fx.res * 12;
        tail.connect(pf);
        tail = pf;
        extraNodes.push(pf);
      }
      if (fx.od > 0.02) {
        const od = ctx.createWaveShaper();
        od.curve = makeDriveCurve(fx.od);
        tail.connect(od);
        tail = od;
        extraNodes.push(od);
      }
      if (fx.cmp > 0.02) {
        const cp = ctx.createDynamicsCompressor();
        cp.threshold.value = -8 - fx.cmp * 22;
        cp.ratio.value = 2 + fx.cmp * 10;
        cp.attack.value = 0.004;
        cp.release.value = 0.1;
        tail.connect(cp);
        tail = cp;
        extraNodes.push(cp);
      }
      if (fx.cho > 0.02) {
        const chD = ctx.createDelay(0.05);
        chD.delayTime.value = 0.016;
        const chLfo = ctx.createOscillator();
        const chAmt = ctx.createGain();
        chLfo.frequency.value = 1.6;
        chAmt.gain.value = 0.004 * fx.cho;
        chLfo.connect(chAmt);
        chAmt.connect(chD.delayTime);
        chLfo.start(now);
        if (!isLoop) chLfo.stop(now + playDur + 0.5);
        const chMix = ctx.createGain();
        chMix.gain.value = fx.cho * 0.55;
        tail.connect(chD);
        chD.connect(chMix);
        chMix.connect(outGain);
        extraNodes.push(chD, chAmt, chMix);
        extraOscs.push(chLfo);
      }

      tail.connect(outGain);

      // Per-pad delay / echo / reverb sends (isolated wet paths!)
      const destNode = chNodes[pad.bus]?.gain || sidechainGain;
      if (fx.del > 0.02 || fx.echo > 0.02) {
        const pd = ctx.createDelay(1.2);
        const beatSec = 60 / Math.max(60, bpm);
        pd.delayTime.value = clamp(fx.echo > fx.del ? beatSec * 0.75 : beatSec * 0.375, 0.06, 1.1);
        const fb = ctx.createGain();
        fb.gain.value = clamp(Math.max(fx.delFb, fx.echo * 0.68), 0, 0.85);
        const wet = ctx.createGain();
        wet.gain.value = Math.max(fx.del, fx.echo) * 0.8;
        outGain.connect(pd);
        pd.connect(fb);
        fb.connect(pd);
        pd.connect(wet);
        wet.connect(destNode);
        extraNodes.push(pd, fb, wet);
      }
      if (fx.rev > 0.02 && reverbNode) {
        const rw = ctx.createGain();
        rw.gain.value = fx.rev * 0.75;
        outGain.connect(rw);
        rw.connect(reverbNode);
        extraNodes.push(rw);
      }

      if (ctx.createStereoPanner && Math.abs(pad.pan) > 0.01) {
        const pn = ctx.createStereoPanner();
        pn.pan.value = pad.pan;
        outGain.connect(pn);
        pn.connect(destNode);
        extraNodes.push(pn);
      } else {
        outGain.connect(destNode);
      }

      if (pad.bus === 0 && (pad.type === "kick" || pad.type === "mandelao" || pad.type === "battle_kick")) {
        triggerSidechainDuck();
      }

      const vid = voiceIdSeq++;
      const voice = {
        id: vid, bank: bankIdx, padIdx, choke: pad.choke, src, outGain, isLoop, isLatched,
        extraNodes, extraOscs, startTime: now, _stopped: false,
        startOffsetSec: startOffset, endOffsetSec: endOffset, bufDurSec: buf.duration,
        playbackRate: src.playbackRate.value
      };
      activeVoices.push(voice);

      src.onended = () => {
        const ix = activeVoices.findIndex((x) => x.id === vid);
        if (ix >= 0) activeVoices.splice(ix, 1);
        if (isLoop) updatePadLoopIndicators();
      };

      try {
        if (isLoop) src.start(now, startOffset);
        else src.start(now, startOffset, regionDur);
      } catch (err) {
        console.warn("triggerPad src.start failed:", err);
        showToast("Falha ao disparar áudio — toque novamente.");
      }

      // Live pad LED feedback + loop pulse indicator
      if (bankIdx === currentBank) {
        const el = document.querySelector(`.mpx-pad[data-idx="${padIdx}"]`);
        if (el) {
          el.classList.add("hit");
          clearTimeout(el._hitTid);
          el._hitTid = setTimeout(() => el.classList.remove("hit"), 120);
        }
        updatePadLoopIndicators();
      }
      if (isRecording && isOverdub && isPlayingSeq && seqStep >= 0) {
        patterns[currentPattern][padIdx][seqStep] = Math.round(clamp(vel * 127, 40, 127));
        if (activeTab === "GRID") renderSeqGrid();
      }
    };

    if (ctx.state === "suspended") {
      ctx.resume().then(startNow).catch((err) => {
        console.warn("AudioContext resume failed:", err);
        startNow();
      });
    } else {
      startNow();
    }
  }

  // Real 808 / Mandelão / Acid Lead / Poly Chord Synth
  function trigger808Note(noteIdx, userBtn) {
    if (!ensureStartedByUserGesture()) { renderTimerUI(); return; }
    const ctx = ensureAudio();
    if (!ctx) return;

    const midi = (synth808Oct + 1) * 12 + noteIdx - (synth808Sub ? 12 : 0);
    const freq = 440 * Math.pow(2, (midi - 69) / 12);
    const now = ctx.currentTime;
    const decSec = clamp(synthCfg.decay / 1000, 0.15, 2.5);
    const glideSec = clamp(synthCfg.glide / 1000, 0.002, 0.2);

    const oscs = synthMode === "POLY_CHORD"
      ? [freq, freq * Math.pow(2, 3 / 12), freq * Math.pow(2, 7 / 12)]
      : [freq];

    const flt = ctx.createBiquadFilter();
    flt.type = "lowpass";
    flt.frequency.value = synthCfg.cutoff;
    flt.Q.value = synthMode === "ACID_LEAD" ? 9 : 1.5;

    const drv = ctx.createWaveShaper();
    drv.curve = makeDriveCurve(synthCfg.drive);

    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, now);
    g.gain.linearRampToValueAtTime(0.75, now + 0.005);
    g.gain.exponentialRampToValueAtTime(0.0001, now + decSec);

    oscs.forEach((f) => {
      const o = ctx.createOscillator();
      o.type = synthMode === "ACID_LEAD" ? "sawtooth" : synthMode === "POLY_CHORD" ? "triangle" : "sine";
      const startF = synthMode === "ACID_LEAD" ? lastSynthFreq : f * (1 + synthCfg.punch * 2.2);
      o.frequency.setValueAtTime(startF, now);
      if (synthMode === "ACID_LEAD") o.frequency.exponentialRampToValueAtTime(f, now + glideSec);
      else o.frequency.exponentialRampToValueAtTime(f, now + 0.055);
      if (synthMode === "MANDELAO_BASS") {
        const sub = ctx.createOscillator();
        sub.type = "square";
        sub.frequency.setValueAtTime(f * 0.5, now);
        const sg = ctx.createGain(); sg.gain.value = 0.22;
        sub.connect(sg); sg.connect(flt);
        sub.start(now); sub.stop(now + decSec + 0.05);
      }
      o.connect(flt);
      o.start(now);
      o.stop(now + decSec + 0.05);
    });
    lastSynthFreq = freq;

    flt.connect(drv);
    drv.connect(g);
    g.connect(chNodes[1]?.gain || sidechainGain);

    if (userBtn) {
      userBtn.classList.add("active");
      setTimeout(() => userBtn.classList.remove("active"), 180);
    }
  }

  function playMetronomeClick(accent) {
    if (!audioCtx || !metroEnabled) return;
    const now = audioCtx.currentTime;
    const o = audioCtx.createOscillator();
    const g = audioCtx.createGain();
    o.type = "triangle";
    o.frequency.value = accent ? 1600 : 1080;
    g.gain.setValueAtTime(accent ? 0.16 : 0.09, now);
    g.gain.exponentialRampToValueAtTime(0.0001, now + 0.045);
    o.connect(g);
    g.connect(masterGain);
    o.start(now);
    o.stop(now + 0.05);
  }

  // =========================================================================
  // 7. SEQUENCER & 8-BAR ARRANGER ENGINE
  // =========================================================================
  function getStepDurationMs(stepIdx) {
    const q = QUANTIZE_MODES[quantizeIdx];
    const beatMs = (60 / Math.max(60, bpm)) * 1000;
    let base = beatMs / 4;
    if (q === "1/8") base = beatMs / 2;
    else if (q === "1/32") base = beatMs / 8;
    else if (q === "1/16T") base = beatMs / 3;
    const sw = (swingPct - 50) / 50; // 0..0.5
    return stepIdx % 2 === 0 ? base * (1 + sw * 0.4) : base * (1 - sw * 0.4);
  }

  function scheduleNextStep() {
    if (!isPlayingSeq) return;
    if (!canMakeSound()) { stopAllAudio(true); renderTimerUI(); return; }

    seqStep = (seqStep + 1) % 16;
    if (seqStep === 0 && arrangerMode) {
      activeBar = (activeBar + 1) % 8;
      for (let r = 0; r < 4; r++) {
        if (arrangerBars[r][activeBar]) { currentPattern = r; break; }
      }
      if (activeTab === "GRID") renderArranger();
    }

    const pat = patterns[currentPattern];
    if (seqStep % 4 === 0) playMetronomeClick(seqStep === 0);
    for (let p = 0; p < 16; p++) {
      const vel = pat[p][seqStep];
      if (vel > 0) triggerPad(currentBank, p, 0, vel / 127, false);
    }
    highlightSeqPlayhead(seqStep);
    seqTimer = setTimeout(scheduleNextStep, Math.max(30, getStepDurationMs(seqStep)));
  }

  function toggleSeq() {
    if (!ensureStartedByUserGesture()) { renderTimerUI(); return; }
    if (isPlayingSeq) {
      if (seqTimer) { clearTimeout(seqTimer); seqTimer = null; }
      isPlayingSeq = false;
      seqStep = -1;
      highlightSeqPlayhead(-1);
    } else {
      ensureAudio();
      isPlayingSeq = true;
      seqStep = -1;
      scheduleNextStep();
    }
    updateTransportUI();
  }

  function highlightSeqPlayhead(step) {
    document.querySelectorAll("#mpxSeqGrid .playhead").forEach((el) => el.classList.remove("playhead"));
    document.querySelectorAll("#mpxSeqGrid .mpx-seq-ruler .now").forEach((el) => el.classList.remove("now"));
    if (step < 0) return;
    const r = document.querySelector(`#mpxSeqGrid .mpx-seq-ruler span[data-step="${step}"]`);
    if (r) r.classList.add("now");
    document.querySelectorAll(`#mpxSeqGrid .mpx-seq-cell[data-step="${step}"]`).forEach((c) => c.classList.add("playhead"));
  }

  // =========================================================================
  // 8. LIVE RECORDER + REAL 48kHz 24-BIT OFFLINE .WAV EXPORT
  // =========================================================================
  function toggleRecording(overdub) {
    if (!ensureStartedByUserGesture()) { renderTimerUI(); return; }
    ensureAudio();
    if (isRecording) {
      isRecording = false;
      isOverdub = false;
      if (mediaRecorder && mediaRecorder.state !== "inactive") {
        try { mediaRecorder.stop(); } catch (_) {}
      }
      updateTransportUI();
      return;
    }
    if (overdub) {
      isRecording = true;
      isOverdub = true;
      if (!isPlayingSeq) toggleSeq();
      showToast("OVERDUB ativo: toque nos pads para gravar no sequenciador!");
      updateTransportUI();
      return;
    }
    if (!recordDest || typeof MediaRecorder === "undefined") {
      showToast("Gravador ao vivo não suportado neste navegador.");
      return;
    }
    try {
      recChunks = [];
      mediaRecorder = new MediaRecorder(recordDest.stream);
      mediaRecorder.ondataavailable = (ev) => { if (ev.data.size > 0) recChunks.push(ev.data); };
      mediaRecorder.onstop = () => {
        const blob = new Blob(recChunks, { type: mediaRecorder.mimeType || "audio/webm" });
        if (recBlobUrl) URL.revokeObjectURL(recBlobUrl);
        recBlobUrl = URL.createObjectURL(blob);
        const dl = $("mpxDownloadRecBtn"); if (dl) dl.disabled = false;
        const st = $("mpxRecStatus"); if (st) st.textContent = `Gravação pronta (${Math.round(blob.size / 1024)} KB)`;
        showToast("Gravação pronta para baixar!");
      };
      mediaRecorder.start();
      isRecording = true;
      isOverdub = false;
      const st = $("mpxRecStatus"); if (st) st.textContent = "● Gravando áudio Master em tempo real...";
      updateTransportUI();
    } catch (_) {
      showToast("Não foi possível iniciar a gravação.");
    }
  }

  // Genuine 24-bit Stereo RIFF/WAVE encoder
  function encodeWav24(audioBuffer) {
    const numCh = audioBuffer.numberOfChannels;
    const sr = audioBuffer.sampleRate;
    const numFrames = audioBuffer.length;
    const bytesPerSample = 3;
    const dataSize = numFrames * numCh * bytesPerSample;
    const buf = new ArrayBuffer(44 + dataSize);
    const view = new DataView(buf);
    const ws = (off, s) => { for (let i = 0; i < s.length; i++) view.setUint8(off + i, s.charCodeAt(i)); };

    ws(0, "RIFF");
    view.setUint32(4, 36 + dataSize, true);
    ws(8, "WAVE");
    ws(12, "fmt ");
    view.setUint32(16, 16, true);
    view.setUint16(20, 1, true); // PCM
    view.setUint16(22, numCh, true);
    view.setUint32(24, sr, true);
    view.setUint32(28, sr * numCh * bytesPerSample, true);
    view.setUint16(32, numCh * bytesPerSample, true);
    view.setUint16(34, 24, true);
    ws(36, "data");
    view.setUint32(40, dataSize, true);

    const chans = Array.from({ length: numCh }, (_, c) => audioBuffer.getChannelData(c));
    let ptr = 44;
    for (let i = 0; i < numFrames; i++) {
      for (let c = 0; c < numCh; c++) {
        let s = clamp(chans[c][i], -1, 1);
        let int24 = s < 0 ? Math.round(s * 8388608) : Math.round(s * 8388607);
        int24 = clamp(int24, -8388608, 8388607);
        view.setUint8(ptr++, int24 & 0xff);
        view.setUint8(ptr++, (int24 >> 8) & 0xff);
        view.setUint8(ptr++, (int24 >> 16) & 0xff);
      }
    }
    return new Blob([buf], { type: "audio/wav" });
  }

  async function exportOfflineWav24() {
    if (!ensureStartedByUserGesture()) { renderTimerUI(); return; }
    const st = $("mpxRecStatus");
    if (st) st.textContent = "Renderizando WAV 24-bit @ 48 kHz (2 compassos)...";
    try {
      const OAC = window.OfflineAudioContext || window.webkitOfflineAudioContext;
      const beatSec = 60 / Math.max(60, bpm);
      const stepSec = beatSec / 4;
      const totalBars = 2;
      const durSec = totalBars * 16 * stepSec + 1.2;
      const off = new OAC(2, Math.ceil(TARGET_SR * durSec), TARGET_SR);

      const lim = off.createWaveShaper();
      lim.curve = makeSoftLimiterCurve(fxState.ceiling);
      const mg = off.createGain();
      mg.gain.value = masterVol;
      lim.connect(mg);
      mg.connect(off.destination);

      const pat = patterns[currentPattern];
      const anySolo = mixerChannels.some((c) => c.solo);
      const sw = (swingPct - 50) / 50;
      for (let bar = 0; bar < totalBars; bar++) {
        for (let s = 0; s < 16; s++) {
          const swingOffset = s % 2 === 1 ? stepSec * sw * 0.4 : 0;
          const t0 = (bar * 16 + s) * stepSec + swingOffset;
          for (let p = 0; p < 16; p++) {
            const vel = pat[p][s];
            if (vel <= 0) continue;
            const pad = banks[currentBank][p];
            if (!pad || pad.type === "empty" || pad.muted || !pad.pcm || pad.pcm.length < 4) continue;
            const ch = mixerChannels[pad.bus] || { gain: 1, mute: false, solo: false, pan: 0 };
            if (anySolo ? !ch.solo : ch.mute) continue;
            const b = off.createBuffer(1, pad.pcm.length, pad.sampleRate || TARGET_SR);
            b.getChannelData(0).set(pad.pcm);
            const src = off.createBufferSource();
            src.buffer = b;
            src.playbackRate.value = clamp(Math.pow(2, ((pad.pitch || 0) + (pad.fine || 0) / 100) / 12) * ((pad.stretch || 100) / 100), 0.25, 4.0);
            const stOff = clamp(pad.trimStart, 0, 0.96) * b.duration;
            const enOff = clamp(Math.max(pad.trimStart + 0.02, pad.trimEnd), 0.02, 1.0) * b.duration;
            const regDur = Math.max(0.02, enOff - stOff);
            const g = off.createGain();
            g.gain.value = clamp(pad.volume * dbToLin(pad.gainDb) * ch.gain * (vel / 127) * 0.72, 0, 1.5);
            let node = src;
            if (pad.fx.cut < 17500) {
              const pf = off.createBiquadFilter();
              pf.type = "lowpass"; pf.frequency.value = clamp(pad.fx.cut, 80, 18000); pf.Q.value = 0.6 + pad.fx.res * 10;
              node.connect(pf); node = pf;
            }
            node.connect(g);
            if (off.createStereoPanner) {
              const pn = off.createStereoPanner();
              pn.pan.value = clamp((pad.pan || 0) + (ch.pan || 0), -1, 1);
              g.connect(pn); pn.connect(lim);
            } else {
              g.connect(lim);
            }
            src.start(t0, stOff, regDur);
          }
        }
      }

      const rendered = await off.startRendering();
      const wavBlob = encodeWav24(rendered);
      const url = URL.createObjectURL(wavBlob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `LP-Beatstation-${bpm}BPM-24bit-48kHz.wav`;
      a.click();
      setTimeout(() => URL.revokeObjectURL(url), 5000);
      if (st) st.textContent = `WAV 24-bit exportado (${(wavBlob.size / 1024 / 1024).toFixed(2)} MB)`;
      showToast("WAV 24-bit @ 48kHz baixado!");
    } catch (err) {
      console.warn("exportOfflineWav24:", err);
      if (st) st.textContent = "Falha ao exportar WAV offline.";
      showToast("Erro ao exportar WAV 24-bit.");
    }
  }

  // =========================================================================
  // 9. TRIAL TIMER, AUTO-DPI & BACK BUTTON INTERCEPTION (100% PRESERVED)
  // =========================================================================
  function startAttempt() {
    if (isGloballyLocked().locked) return;
    if (state.phase === "COOLDOWN" || state.phase === "EXHAUSTED") return;
    ensureAudio();
    const durations = getDurations();
    if (state.phase === "READY") {
      state.phase = "ACTIVE";
      state.remainingSec = durations[state.attemptIndex] || durations[0];
      saveState();
      showToast(`Tentativa ${state.attemptIndex + 1}/3 iniciada! Bom som!`);
    }
    renderTimerUI();
  }

  setInterval(() => {
    const locked = isGloballyLocked().locked;
    if (state.phase === "ACTIVE" && !locked) {
      state.remainingSec = Math.max(0, state.remainingSec - 1);
      if (state.remainingSec <= 0) {
        stopAllAudio(true);
        if (isRecording && mediaRecorder) try { mediaRecorder.stop(); } catch (_) {}
        if (state.attemptIndex >= 2) { state.phase = "EXHAUSTED"; state.cooldownEndsAtMs = 0; }
        else { state.phase = "COOLDOWN"; state.cooldownEndsAtMs = Date.now() + getCooldownSec() * 1000; }
        saveState();
      } else if (state.remainingSec % 5 === 0) {
        saveState();
      }
      renderTimerUI();
    } else if (state.phase === "COOLDOWN") {
      const left = Math.ceil((state.cooldownEndsAtMs - Date.now()) / 1000);
      if (left <= 0) {
        const durations = getDurations();
        state.attemptIndex = Math.min(2, state.attemptIndex + 1);
        state.phase = "READY";
        state.remainingSec = durations[state.attemptIndex] || 300;
        state.cooldownEndsAtMs = 0;
        saveState();
        showToast(`Tentativa ${state.attemptIndex + 1}/3 liberada!`);
      }
      renderTimerUI();
    }
  }, 1000);

  function applyAutoViewport() {
    const vw = window.visualViewport ? window.visualViewport.width : window.innerWidth;
    const vh = window.visualViewport ? window.visualViewport.height : window.innerHeight;
    overlay.style.setProperty("--vp-w", `${Math.round(vw)}px`);
    overlay.style.setProperty("--vp-h", `${Math.round(vh)}px`);
    if (scaleMode === "auto") {
      const minSide = Math.min(vw, vh);
      const autoScale = minSide < 380 ? 0.92 : minSide > 760 ? 1.04 : 1;
      chassis.style.setProperty("--mpx-scale", String(autoScale));
    } else {
      chassis.style.setProperty("--mpx-scale", scaleMode);
    }
    if (overlay.classList.contains("open")) {
      overlay.classList.toggle("force-rotate", vh > vw);
    } else {
      overlay.classList.remove("force-rotate");
    }
  }

  window.addEventListener("resize", applyAutoViewport);
  window.addEventListener("orientationchange", () => setTimeout(applyAutoViewport, 120));
  if (window.visualViewport) {
    window.visualViewport.addEventListener("resize", applyAutoViewport);
    window.visualViewport.addEventListener("scroll", applyAutoViewport);
  }

  function openStudio() {
    if (overlay.classList.contains("open")) return;
    overlay.classList.add("open");
    document.body.style.overflow = "hidden";
    applyAutoViewport();
    if (typeof window.LP_FORCE_CONFIG_SYNC === "function") {
      try { window.LP_FORCE_CONFIG_SYNC(); } catch (_) {}
    }
    try {
      if (!pushedHistory) {
        history.pushState({ lpDemoOpen: true }, "", "#demo-studio");
        pushedHistory = true;
      }
    } catch (_) {}
    try {
      if (overlay.requestFullscreen) {
        overlay.requestFullscreen().then(() => {
          try { if (screen.orientation && screen.orientation.lock) screen.orientation.lock("landscape").catch(() => {}); } catch (_) {}
          setTimeout(applyAutoViewport, 180);
        }).catch(() => { setTimeout(applyAutoViewport, 120); });
      }
    } catch (_) {}
    setTimeout(applyAutoViewport, 60);
    setTimeout(applyAutoViewport, 260);
    renderAll();
  }

  function closeStudio(opts = {}) {
    stopAllAudio(false);
    if (isRecording && mediaRecorder) try { mediaRecorder.stop(); } catch (_) {}
    overlay.classList.remove("open", "force-rotate");
    $("mpxConfigModal")?.classList.remove("open");
    document.body.style.overflow = "";
    try {
      if (screen.orientation && screen.orientation.unlock) screen.orientation.unlock();
      if (document.fullscreenElement && document.exitFullscreen) document.exitFullscreen().catch(() => {});
    } catch (_) {}
    if (!opts.fromHistory) {
      if (pushedHistory && history.state && history.state.lpDemoOpen) {
        pushedHistory = false;
        try { history.back(); } catch (_) {}
      } else {
        pushedHistory = false;
        if (location.hash === "#demo-studio") {
          try { history.replaceState(null, "", location.pathname + location.search); } catch (_) {}
        }
      }
    } else {
      pushedHistory = false;
    }
  }

  window.addEventListener("popstate", () => {
    if (overlay.classList.contains("open")) closeStudio({ fromHistory: true });
  });

  // =========================================================================
  // 10. WAVEFORM DRAWING HELPERS (REAL PCM PEAK / RMS)
  // =========================================================================
  function drawPcmWave(canvas, pcm, color, trimStart = 0, trimEnd = 1, zoom = 1, pan = 0, slices = []) {
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    const w = canvas.width;
    const h = canvas.height;
    ctx.clearRect(0, 0, w, h);

    if (!pcm || pcm.length < 4) return;
    const total = pcm.length;
    const spanNorm = 1 / Math.max(1, zoom);
    const maxPan = Math.max(0, 1 - spanNorm);
    const viewStartNorm = (pan / 100) * maxPan;
    const viewEndNorm = Math.min(1, viewStartNorm + spanNorm);

    const startIdx = Math.floor(viewStartNorm * total);
    const endIdx = Math.max(startIdx + 1, Math.floor(viewEndNorm * total));
    const samplesPerPx = Math.max(1, (endIdx - startIdx) / w);
    const midY = h * 0.5;

    // Subtle center line
    ctx.strokeStyle = "rgba(255,255,255,0.12)";
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(0, midY);
    ctx.lineTo(w, midY);
    ctx.stroke();

    // Dimmed region outside trim
    if (trimStart > viewStartNorm || trimEnd < viewEndNorm) {
      ctx.fillStyle = "rgba(0,0,0,0.48)";
      const sx = ((trimStart - viewStartNorm) / spanNorm) * w;
      const ex = ((trimEnd - viewStartNorm) / spanNorm) * w;
      if (sx > 0) ctx.fillRect(0, 0, sx, h);
      if (ex < w) ctx.fillRect(ex, 0, w - ex, h);
    }

    // Peak envelope
    ctx.fillStyle = color + "48";
    ctx.beginPath();
    for (let x = 0; x < w; x++) {
      const a = Math.floor(startIdx + x * samplesPerPx);
      const b = Math.min(total, Math.ceil(a + samplesPerPx));
      let pk = 0;
      const step = Math.max(1, Math.floor((b - a) / 8));
      for (let i = a; i < b; i += step) {
        const v = Math.abs(pcm[i]);
        if (v > pk) pk = v;
      }
      const py = pk * (h * 0.44);
      if (x === 0) ctx.moveTo(x, midY - py); else ctx.lineTo(x, midY - py);
    }
    for (let x = w - 1; x >= 0; x--) {
      const a = Math.floor(startIdx + x * samplesPerPx);
      const b = Math.min(total, Math.ceil(a + samplesPerPx));
      let pk = 0;
      const step = Math.max(1, Math.floor((b - a) / 8));
      for (let i = a; i < b; i += step) {
        const v = Math.abs(pcm[i]);
        if (v > pk) pk = v;
      }
      const py = pk * (h * 0.44);
      ctx.lineTo(x, midY + py);
    }
    ctx.closePath();
    ctx.fill();

    // Crisp RMS core
    ctx.strokeStyle = color;
    ctx.lineWidth = Math.max(1, h > 80 ? 1.5 : 1.1);
    ctx.beginPath();
    for (let x = 0; x < w; x++) {
      const a = Math.floor(startIdx + x * samplesPerPx);
      const b = Math.min(total, Math.ceil(a + samplesPerPx));
      let sum = 0, cnt = 0;
      const step = Math.max(1, Math.floor((b - a) / 6));
      for (let i = a; i < b; i += step) { sum += pcm[i] * pcm[i]; cnt++; }
      const rms = cnt ? Math.sqrt(sum / cnt) : 0;
      const py = rms * (h * 0.46);
      ctx.moveTo(x, midY - py);
      ctx.lineTo(x, midY + py);
    }
    ctx.stroke();

    // Slice markers
    if (slices && slices.length) {
      ctx.strokeStyle = "#FFD600";
      ctx.lineWidth = 1.2;
      slices.forEach((sn) => {
        if (sn >= viewStartNorm && sn <= viewEndNorm) {
          const sx = ((sn - viewStartNorm) / spanNorm) * w;
          ctx.beginPath();
          ctx.moveTo(sx, 0);
          ctx.lineTo(sx, h);
          ctx.stroke();
        }
      });
    }

    // Draggable START / END lines on editor canvas
    if (h > 80) {
      const sx = ((trimStart - viewStartNorm) / spanNorm) * w;
      const ex = ((trimEnd - viewStartNorm) / spanNorm) * w;
      if (sx >= 0 && sx <= w) {
        ctx.strokeStyle = "#00E676"; ctx.lineWidth = 2.5;
        ctx.beginPath(); ctx.moveTo(sx, 0); ctx.lineTo(sx, h); ctx.stroke();
        ctx.fillStyle = "#00E676"; ctx.fillRect(sx, 0, 10, 14);
      }
      if (ex >= 0 && ex <= w) {
        ctx.strokeStyle = "#FF9800"; ctx.lineWidth = 2.5;
        ctx.beginPath(); ctx.moveTo(ex, 0); ctx.lineTo(ex, h); ctx.stroke();
        ctx.fillStyle = "#FF9800"; ctx.fillRect(ex - 10, 0, 10, 14);
      }
    }
  }

  function getZoomWindow() {
    const span = 1 / Math.max(1, waveZoom);
    const start = (wavePan / 100) * Math.max(0, 1 - span);
    return { start, span };
  }

  function snapToZeroCross(pcm, normPos) {
    const idx = clamp(Math.floor(normPos * pcm.length), 1, pcm.length - 2);
    const win = Math.min(256, pcm.length >> 3);
    let best = idx, bestAbs = Math.abs(pcm[idx]);
    for (let i = Math.max(1, idx - win); i < Math.min(pcm.length - 1, idx + win); i++) {
      if ((pcm[i - 1] <= 0 && pcm[i] >= 0) || (pcm[i - 1] >= 0 && pcm[i] <= 0)) {
        return i / pcm.length;
      }
      const a = Math.abs(pcm[i]);
      if (a < bestAbs) { bestAbs = a; best = i; }
    }
    return best / pcm.length;
  }

  // =========================================================================
  // 11. RENDER FUNCTIONS FOR ALL 6 APK TABS
  // =========================================================================
  function renderTimerUI() {
    const lockInfo = isGloballyLocked();
    const tLabel = `T${Math.min(3, state.attemptIndex + 1)}/3`;
    let timeText = fmtMMSS(state.remainingSec);
    let badgeText = `${tLabel} • ${timeText}`;
    let badgeCls = "ready";

    if (lockInfo.locked) { badgeText = "TRAVADA"; badgeCls = "locked"; }
    else if (state.phase === "ACTIVE") { badgeText = `${tLabel} • ${timeText}`; badgeCls = "active"; }
    else if (state.phase === "COOLDOWN") {
      const left = Math.max(0, Math.ceil((state.cooldownEndsAtMs - Date.now()) / 1000));
      timeText = fmtMMSS(left); badgeText = `ESPERA ${timeText}`; badgeCls = "cooldown";
    } else if (state.phase === "EXHAUSTED") { timeText = "00:00"; badgeText = "ESGOTADO"; badgeCls = "locked"; }

    const prevTimer = $("demoPreviewTimer");
    const prevId = $("demoPreviewId");
    const prevBadge = $("demoPreviewBadge");
    if (prevTimer) prevTimer.textContent = timeText;
    if (prevId) prevId.textContent = state.clientId;
    if (prevBadge) { prevBadge.textContent = badgeText; prevBadge.className = `mpx-trial-pill ${badgeCls}`; }

    const trialBtn = $("mpxTrialBtn");
    if (trialBtn) { trialBtn.textContent = badgeText; trialBtn.className = `mpx-top-chip trial ${badgeCls}`; }
    const cfgId = $("mpxCfgId"); if (cfgId) cfgId.textContent = state.clientId;

    const noticeBar = $("mpxNoticeBar");
    const noticeText = $("mpxNoticeText");
    const noticeStart = $("mpxNoticeStartBtn");
    if (noticeBar && !noticeHidden) noticeBar.style.display = "flex";
    if (noticeText) {
      if (state.phase === "ACTIVE") {
        noticeText.textContent = `DEMO ATIVA — TENTATIVA ${state.attemptIndex + 1}/3 • RESTANTE: ${timeText} • ID: ${state.clientId}`;
        if (noticeStart) noticeStart.style.display = "none";
      } else if (state.phase === "READY") {
        const mins = Math.round((getDurations()[state.attemptIndex] || 900) / 60);
        noticeText.textContent = `PRONTO (${mins}m) — O TEMPO SÓ INICIA AO CLICAR EM INICIAR OU NOS PADS! • ID: ${state.clientId}`;
        if (noticeStart) { noticeStart.style.display = "inline-flex"; noticeStart.textContent = `▶ INICIAR (${mins}m)`; }
      } else if (state.phase === "COOLDOWN") {
        noticeText.textContent = `INTERVALO ENTRE TENTATIVAS • LIBERA EM ${timeText} • ID: ${state.clientId}`;
        if (noticeStart) noticeStart.style.display = "none";
      } else {
        noticeText.textContent = `3 TENTATIVAS CONCLUÍDAS • ID: ${state.clientId} — BAIXE O APP OFICIAL!`;
        if (noticeStart) noticeStart.style.display = "none";
      }
    }

    const lockOv = $("mpxLockOverlay");
    if (lockOv) {
      const showLock = lockInfo.locked || state.phase === "COOLDOWN" || state.phase === "EXHAUSTED";
      lockOv.classList.toggle("open", showLock);
      if (showLock) {
        const lTitle = $("mpxLockTitle"), lMsg = $("mpxLockMsg"), lTime = $("mpxLockTimer"), lId = $("mpxLockId");
        const lPlay = $("mpxLockPlay"), lExt = $("mpxLockExt"), lWa = $("mpxLockWa");
        if (lId) lId.textContent = state.clientId;
        if (lPlay) lPlay.href = siteDownloads?.playStoreUrl || "#download";
        if (lExt) lExt.href = getExternalApkUrl();
        if (lWa) lWa.href = siteContacts?.whatsappUrl || "#suporte";
        if (lockInfo.locked) {
          if (lTitle) lTitle.textContent = lockInfo.reason === "CLIENT_LOCKED" ? "Acesso bloqueado para este ID" : "Demo Web temporariamente travada";
          if (lMsg) lMsg.textContent = lockInfo.msg;
          if (lTime) lTime.textContent = "TRAVADO";
        } else if (state.phase === "COOLDOWN") {
          const nextMins = Math.round((getDurations()[Math.min(2, state.attemptIndex + 1)] || 300) / 60);
          if (lTitle) lTitle.textContent = `Tentativa ${state.attemptIndex + 1}/3 finalizada!`;
          if (lMsg) lMsg.textContent = `Aguarde o contador zerar para liberar a Tentativa ${state.attemptIndex + 2}/3 (${nextMins} min).`;
          if (lTime) lTime.textContent = timeText;
        } else {
          if (lTitle) lTitle.textContent = "Suas 3 tentativas acabaram!";
          if (lMsg) lMsg.textContent = "Baixe o LP Beatstation Studio oficial para liberar os 128 pads, Saída Dupla Bluetooth e uso ilimitado offline.";
          if (lTime) lTime.textContent = "00:00";
        }
      }
    }
  }

  function renderBanks() {
    const bar = $("mpxBankRow");
    if (!bar) return;
    bar.innerHTML = "";
    BANKS.forEach((b, i) => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "mpx-bank-btn" + (i === currentBank ? " active" : "");
      btn.textContent = b;
      btn.addEventListener("click", () => {
        currentBank = i;
        renderBanks();
        renderPadGrid();
        renderLeftDrawer();
        renderSampleEditor();
      });
      bar.appendChild(btn);
    });
  }

  function renderModeBanner() {
    const banner = $("mpxModeBanner");
    const txt = $("mpxModeText");
    const actions = $("mpxModeActions");
    if (!banner || !txt || !actions) return;
    actions.innerHTML = "";
    if (!padEditMode && !trkMuteMode) {
      banner.classList.remove("open");
      return;
    }
    banner.classList.add("open");
    if (trkMuteMode) {
      txt.textContent = "TRACK MUTE • TOQUE NO PAD PARA MUTAR/DESMUTAR";
      return;
    }
    txt.textContent = swapSourceIdx !== null
      ? `MODO EDIÇÃO • TROCAR [${BANKS[currentBank]}${String(swapSourceIdx + 1).padStart(2, "0")}] → TOQUE NO DESTINO`
      : `MODO EDIÇÃO • PAD [${BANKS[currentBank]}${String(selectedPadIndex + 1).padStart(2, "0")}]`;

    const mkBtn = (label, fn) => {
      const b = document.createElement("button");
      b.type = "button"; b.className = "mpx-chip cyan"; b.textContent = label;
      b.addEventListener("click", fn);
      actions.appendChild(b);
    };
    mkBtn("⇄ TROCAR", () => { swapSourceIdx = selectedPadIndex; renderModeBanner(); });
    mkBtn("⎘ COPIAR", () => {
      const p = getPad();
      clipboardPad = { ...p, fx: { ...p.fx }, slices: p.slices.slice(), pcm: p.pcm.slice(), buffer: null };
      showToast(`Copiado: ${p.name}`);
    });
    mkBtn("⎙ COLAR", () => {
      if (!clipboardPad) return showToast("Copie um pad primeiro.");
      pushUndo();
      banks[currentBank][selectedPadIndex] = {
        ...clipboardPad,
        id: `${BANKS[currentBank]}${String(selectedPadIndex + 1).padStart(2, "0")}`,
        fx: { ...clipboardPad.fx },
        slices: clipboardPad.slices.slice(),
        pcm: clipboardPad.pcm.slice(),
        buffer: null
      };
      renderPadGrid(); renderLeftDrawer(); renderSampleEditor();
      showToast("Pad colado (cópia independente)!");
    });
    mkBtn("✕ FECHAR", () => { padEditMode = false; swapSourceIdx = null; $("mpxChipEdit")?.classList.remove("on"); renderModeBanner(); });
  }

  function renderPadGrid() {
    const grid = $("mpxPadGrid");
    if (!grid) return;
    grid.className = `mpx-pad-grid ${LAYOUTS[layoutIdx]}`;
    grid.innerHTML = "";
    const list = banks[currentBank];

    MPC_RENDER_ORDER.forEach((padIdx) => {
      const pad = list[padIdx];
      const code = `${BANKS[currentBank]}${String(padIdx + 1).padStart(2, "0")}`;
      const el = document.createElement("button");
      el.type = "button";
      const padLoopArmed = pad.type !== "empty" && (pad.playMode === "loop" || !!pad.loop);
      const padLoopPlaying = isPadLooping(currentBank, padIdx);
      el.className = "mpx-pad" +
        (padIdx === selectedPadIndex ? " selected" : "") +
        (pad.muted ? " muted" : "") +
        (pad.type === "empty" ? " empty" : "") +
        (padLoopPlaying ? " looping" : (padLoopArmed ? " loop-armed" : ""));
      el.dataset.idx = String(padIdx);
      el.style.setProperty("--pad-color", pad.color);

      const top = document.createElement("div");
      top.className = "mpx-pad-top";
      const cd = document.createElement("span");
      cd.className = "mpx-pad-code";
      cd.textContent = code;
      const meta = document.createElement("span");
      meta.className = "mpx-pad-meta";
      meta.textContent = pitch16Mode ? `${padIdx - 7 >= 0 ? "+" : ""}${padIdx - 7}st` : (pad.muted ? "MUTE" : (pad.loop || pad.playMode === "loop" ? "LOOP" : pad.note));
      top.append(cd, meta);

      const nm = document.createElement("div");
      nm.className = "mpx-pad-name";
      nm.textContent = pad.name;

      const cv = document.createElement("canvas");
      cv.className = "mpx-pad-wave";
      cv.width = 128;
      cv.height = 28;
      if (pad.type !== "empty") drawPcmWave(cv, pad.pcm, pad.color, pad.trimStart, pad.trimEnd);

      el.append(top, nm, cv);

      let heldPointerId = null;
      el.addEventListener("pointerdown", (e) => {
        if (padEditMode) {
          if (swapSourceIdx !== null && swapSourceIdx !== padIdx) {
            pushUndo();
            const tmp = list[swapSourceIdx];
            list[swapSourceIdx] = list[padIdx];
            list[padIdx] = tmp;
            swapSourceIdx = null;
            selectedPadIndex = padIdx;
            renderPadGrid(); renderModeBanner();
            showToast("Pads trocados!");
          } else {
            selectedPadIndex = padIdx;
            updatePadSelectionIndicators();
            renderModeBanner();
          }
          return;
        }
        if (trkMuteMode || padMuteMode) {
          pad.muted = !pad.muted;
          if (pad.muted) stopPadVoices(currentBank, padIdx, true);
          renderPadGrid();
          return;
        }
        heldPointerId = e.pointerId ?? null;
        el.classList.add("pressed");
        selectedPadIndex = padIdx;
        updatePadSelectionIndicators();
        renderLeftDrawer();
        if (rightDrawerOpen) renderDrawer();
        if (selOnlyMode) return;

        let vel = 1.0;
        if (pad3dMode) {
          const r = el.getBoundingClientRect();
          vel = clamp(1.15 - ((e.clientY - r.top) / Math.max(1, r.height)) * 0.75, 0.35, 1.15);
        }
        const extraSemis = pitch16Mode ? (padIdx - 7) : 0;
        const target = pitch16Mode ? 0 : padIdx;
        const targetPad = banks[currentBank][target];
        const padOwnsLoop = targetPad.loop || targetPad.playMode === "loop";
        // Only global LATCH mode toggles non-LOOP pads ON/OFF on repeated taps.
        // Pads with LOOP enabled ALWAYS stay armed and retrigger cleanly when tapped/sampled (matching APK).
        if (latchMode && !padOwnsLoop) {
          const hasLatched = activeVoices.some((v) => !v._stopped && v.bank === currentBank && v.padIdx === target && v.isLatched);
          if (hasLatched) {
            stopPadVoices(currentBank, target, false);
            return;
          }
        }
        triggerPad(currentBank, target, extraSemis, vel, true, latchMode && !padOwnsLoop);
      });

      const releaseGate = (e) => {
        if (e && heldPointerId !== null && e.pointerId !== undefined && e.pointerId !== heldPointerId) return;
        const wasHeld = heldPointerId !== null;
        heldPointerId = null;
        el.classList.remove("pressed");
        if (!wasHeld) return;
        const target = pitch16Mode ? 0 : padIdx;
        const targetPad = banks[currentBank][target];
        if (targetPad && targetPad.playMode === "gate" && !latchMode && !targetPad.loop) {
          stopPadVoices(currentBank, target, false);
        }
      };
      el.addEventListener("pointerup", releaseGate);
      el.addEventListener("pointercancel", releaseGate);
      el.addEventListener("pointerleave", releaseGate);

      el.addEventListener("pointerenter", (e) => {
        if (!slideEnabled || e.buttons !== 1 || selOnlyMode || padEditMode) return;
        selectedPadIndex = padIdx;
        updatePadSelectionIndicators();
        const extraSemis = pitch16Mode ? (padIdx - 7) : 0;
        const target = pitch16Mode ? 0 : padIdx;
        const targetPad = banks[currentBank][target];
        const padOwnsLoop = targetPad && (targetPad.loop || targetPad.playMode === "loop");
        triggerPad(currentBank, target, extraSemis, 0.9, false, latchMode && !padOwnsLoop);
      });

      grid.appendChild(el);
    });
  }

  function updatePadSelectionIndicators() {
    document.querySelectorAll("#mpxPadGrid .mpx-pad").forEach((el) => {
      el.classList.toggle("selected", Number(el.dataset.idx) === selectedPadIndex);
    });
    const drawerTitle = $("mpxDrawerPadTitle");
    if (drawerTitle) {
      const p = getPad();
      drawerTitle.textContent = `[${BANKS[currentBank]}${String(selectedPadIndex + 1).padStart(2, "0")}] ${p.name}`;
    }
  }

  function renderLeftDrawer() {
    const ld = $("mpxLeftDrawer");
    if (ld) ld.classList.toggle("collapsed", !leftDrawerOpen);
    $("mpxChipLeftDrawer")?.classList.toggle("on", leftDrawerOpen);

    const pad = getPad();
    const ttl = $("mpxLdPadTitle");
    if (ttl) ttl.textContent = `${BANKS[currentBank]}${String(selectedPadIndex + 1).padStart(2, "0")} • ${pad.name}`;
    drawPcmWave($("mpxLdWaveCanvas"), pad.pcm, pad.color, pad.trimStart, pad.trimEnd);

    // Sync APK 2x2 quick grid inside Left Drawer (LOOP, CORTE, MONO/POLY, 0st)
    const ldLoop = $("mpxLdLoopBtn");
    if (ldLoop) {
      const lp = pad.playMode === "loop" || !!pad.loop;
      ldLoop.classList.toggle("on", lp);
      ldLoop.textContent = lp ? "LOOP ON" : "LOOP";
    }
    const ldChoke = $("mpxLdChokeBtn");
    if (ldChoke) {
      ldChoke.classList.toggle("on", pad.choke > 0);
      ldChoke.textContent = pad.choke > 0 ? `C:${pad.choke}` : "CORTE";
    }
    const ldMono = $("mpxLdMonoBtn");
    if (ldMono) {
      ldMono.classList.toggle("on", !!pad.monoRetrigger);
      ldMono.textContent = pad.monoRetrigger ? "MONO" : "POLY";
    }
    const ldZero = $("mpxLdZeroPitchBtn");
    if (ldZero) {
      ldZero.classList.toggle("on", pad.pitch === 0 && pad.fine === 0);
    }

    document.querySelectorAll("#mpxQLinkTabs button").forEach((b) => {
      b.classList.toggle("on", b.dataset.qmode === qlinkMode);
    });
    const grid = $("mpxQLinksGrid");
    if (!grid) return;
    grid.innerHTML = "";

    const fmtPan = (v) => Math.abs(v) < 0.05 ? "C" : (v < 0 ? `L${Math.round(-v * 100)}` : `R${Math.round(v * 100)}`);
    const fmtCut = (v) => v >= 1000 ? `${(v / 1000).toFixed(1)}k` : `${Math.round(v)}`;

    const defs = qlinkMode === "PAD" ? [
      { l: "LEVEL", fmt: () => `${Math.round(pad.volume * 100)}%`, min: 0, max: 1.4, step: 0.02, val: pad.volume, fn: (x) => { pad.volume = x; } },
      { l: "TUNE",  fmt: () => `${pad.pitch}st`, min: -24, max: 24, step: 1, val: pad.pitch, fn: (x) => { pad.pitch = x; if (ldZero) ldZero.classList.toggle("on", pad.pitch === 0 && pad.fine === 0); } },
      { l: "CUT",   fmt: () => fmtCut(pad.fx.cut), min: 120, max: 18000, step: 40, val: pad.fx.cut, fn: (x) => { pad.fx.cut = x; } },
      { l: "PAN",   fmt: () => fmtPan(pad.pan), min: -1, max: 1, step: 0.05, val: pad.pan, fn: (x) => { pad.pan = x; } }
    ] : qlinkMode === "PROG" ? [
      { l: "START", fmt: () => `${Math.round(pad.trimStart * 100)}%`, min: 0, max: 90, step: 1, val: pad.trimStart * 100, fn: (x) => { pad.trimStart = Math.min(pad.trimEnd - 0.02, x / 100); drawPcmWave($("mpxLdWaveCanvas"), pad.pcm, pad.color, pad.trimStart, pad.trimEnd); pushLiveLoopUpdate(currentBank, selectedPadIndex); } },
      { l: "END",   fmt: () => `${Math.round(pad.trimEnd * 100)}%`, min: 10, max: 100, step: 1, val: pad.trimEnd * 100, fn: (x) => { pad.trimEnd = Math.max(pad.trimStart + 0.02, x / 100); drawPcmWave($("mpxLdWaveCanvas"), pad.pcm, pad.color, pad.trimStart, pad.trimEnd); pushLiveLoopUpdate(currentBank, selectedPadIndex); } },
      { l: "DECAY", fmt: () => `${Math.round(pad.decayMs)}ms`, min: 60, max: 3000, step: 20, val: pad.decayMs, fn: (x) => { pad.decayMs = x; } },
      { l: "DRIVE", fmt: () => `${Math.round(pad.fx.od * 100)}%`, min: 0, max: 1, step: 0.02, val: pad.fx.od, fn: (x) => { pad.fx.od = x; } }
    ] : qlinkMode === "MIXER" ? [
      { l: "DRUM",  fmt: () => `${Math.round(mixerChannels[0].gain * 100)}%`, min: 0, max: 1.4, step: 0.02, val: mixerChannels[0].gain, fn: (x) => { mixerChannels[0].gain = x; updateBusGains(); } },
      { l: "808",   fmt: () => `${Math.round(mixerChannels[1].gain * 100)}%`, min: 0, max: 1.4, step: 0.02, val: mixerChannels[1].gain, fn: (x) => { mixerChannels[1].gain = x; updateBusGains(); } },
      { l: "VOX",   fmt: () => `${Math.round(mixerChannels[4].gain * 100)}%`, min: 0, max: 1.4, step: 0.02, val: mixerChannels[4].gain, fn: (x) => { mixerChannels[4].gain = x; updateBusGains(); } },
      { l: "MSTR",  fmt: () => `${Math.round(masterVol * 100)}%`, min: 0, max: 1.4, step: 0.02, val: masterVol, fn: (x) => { masterVol = x; if (masterGain) masterGain.gain.value = x; updateTransportUI(); } }
    ] : [
      { l: "LPF",   fmt: () => fmtCut(fxState.cutoff), min: 120, max: 18000, step: 40, val: fxState.cutoff, fn: (x) => { fxState.cutoff = x; updateMasterFilterNodes(); } },
      { l: "DELAY", fmt: () => `${Math.round(fxState.delayMix * 100)}%`, min: 0, max: 0.85, step: 0.02, val: fxState.delayMix, fn: (x) => { fxState.delayMix = x; if (delayWet) delayWet.gain.value = x; } },
      { l: "VERB",  fmt: () => `${Math.round(fxState.reverbMix * 100)}%`, min: 0, max: 0.85, step: 0.02, val: fxState.reverbMix, fn: (x) => { fxState.reverbMix = x; if (reverbWet) reverbWet.gain.value = x; } },
      { l: "CRUSH", fmt: () => `${Math.round(fxState.crush * 100)}%`, min: 0, max: 1, step: 0.02, val: fxState.crush, fn: (x) => { fxState.crush = x; if (masterCrush) masterCrush.curve = makeCrushCurve(x); } }
    ];

    defs.forEach((d) => {
      const cell = document.createElement("div");
      cell.className = "mpx-qlink-cell";
      const top = document.createElement("div");
      top.className = "mpx-qlink-top";
      const s1 = document.createElement("span"); s1.textContent = d.l;
      const s2 = document.createElement("strong"); s2.textContent = d.fmt();
      top.append(s1, s2);
      const inp = document.createElement("input");
      inp.type = "range";
      inp.min = String(d.min); inp.max = String(d.max); inp.step = String(d.step); inp.value = String(d.val);
      inp.addEventListener("input", () => {
        d.fn(parseFloat(inp.value));
        s2.textContent = d.fmt();
      });
      cell.append(top, inp);
      grid.appendChild(cell);
    });
  }

  function renderDrawer() {
    const dr = $("mpxRightDrawer");
    if (dr) dr.classList.toggle("open", rightDrawerOpen);
    updatePadSelectionIndicators();
    const list = $("mpxLibraryList");
    if (!list) return;
    list.innerHTML = "";
    loadedLibrary.forEach((item) => {
      const row = document.createElement("div");
      row.className = "mpx-lib-item";
      const nm = document.createElement("span");
      nm.textContent = item.name;
      nm.style.cssText = "flex:1;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;";
      const playB = document.createElement("strong");
      playB.textContent = "▶";
      playB.style.cssText = "cursor:pointer;padding:2px 6px;";
      playB.addEventListener("click", (ev) => {
        ev.stopPropagation();
        if (!ensureStartedByUserGesture()) return;
        const ctx = ensureAudio();
        if (!ctx) return;
        const b = ctx.createBuffer(1, item.pcm.length, item.sampleRate || TARGET_SR);
        b.getChannelData(0).set(item.pcm);
        const s = ctx.createBufferSource(); s.buffer = b;
        s.connect(masterGain); s.start();
      });
      const send = document.createElement("strong");
      send.textContent = "LOAD";
      send.style.cursor = "pointer";
      row.addEventListener("click", () => {
        pushUndo();
        const pad = getPad();
        pad.name = item.name.replace(/\.[^.]+$/, "").slice(0, 14).toUpperCase();
        pad.type = "sample";
        pad.pcm = item.pcm.slice();
        pad.sampleRate = item.sampleRate || TARGET_SR;
        pad.buffer = null;
        pad.trimStart = 0; pad.trimEnd = 1;
        pad.slices = [];
        renderPadGrid(); renderLeftDrawer(); renderSampleEditor();
        showToast(`Carregado em ${pad.id}: ${pad.name}`);
      });
      row.append(nm, playB, send);
      list.appendChild(row);
    });
  }

  function renderSeqGrid() {
    const mat = $("mpxSeqGrid");
    const velLane = $("mpxVelocityLane");
    const arr = $("mpxArrangerGrid");
    if (!mat) return;

    mat.style.display = arrangerMode ? "none" : "flex";
    if (velLane) velLane.style.display = arrangerMode ? "none" : "grid";
    if (arr) arr.style.display = arrangerMode ? "flex" : "none";
    $("mpxArrangerToggleBtn")?.classList.toggle("on", arrangerMode);
    $("mpxLanePage0")?.classList.toggle("on", gridPage === 0);
    $("mpxLanePage1")?.classList.toggle("on", gridPage === 1);

    if (arrangerMode) { renderArranger(); return; }

    mat.innerHTML = "";
    const ruler = document.createElement("div");
    ruler.className = "mpx-seq-ruler";
    const sp0 = document.createElement("span"); sp0.textContent = "";
    ruler.appendChild(sp0);
    for (let s = 0; s < 16; s++) {
      const sp = document.createElement("span");
      sp.dataset.step = String(s);
      sp.textContent = String(s + 1);
      if (s % 4 === 0) sp.classList.add("beat");
      if (s === seqStep) sp.classList.add("now");
      ruler.appendChild(sp);
    }
    mat.appendChild(ruler);

    const pat = patterns[currentPattern];
    const startPad = gridPage * 8;
    for (let r = 0; r < 8; r++) {
      const padIdx = startPad + r;
      const pad = banks[currentBank][padIdx];
      const keyInfo = PIANO_NOTES_16[(padIdx) % 16];
      const row = document.createElement("div");
      row.className = "mpx-seq-row";

      const trk = document.createElement("button");
      trk.type = "button";
      trk.className = "mpx-seq-track" + (padIdx === selectedPadIndex ? " sel" : "");
      const nm = document.createElement("span");
      nm.className = "mpx-seq-track-name";
      nm.textContent = `${BANKS[currentBank]}${String(padIdx + 1).padStart(2, "0")} ${pad.name}`;
      const pk = document.createElement("span");
      pk.className = "mpx-seq-key" + (keyInfo.b ? " black" : "");
      pk.textContent = keyInfo.n;
      trk.append(nm, pk);
      trk.addEventListener("click", () => {
        selectedPadIndex = padIdx;
        triggerPad(currentBank, padIdx, 0, 1, true);
        renderSeqGrid();
      });
      row.appendChild(trk);

      for (let s = 0; s < 16; s++) {
        const vel = pat[padIdx][s];
        const cell = document.createElement("button");
        cell.type = "button";
        cell.dataset.step = String(s);
        cell.className = "mpx-seq-cell" +
          (s % 4 === 0 ? " beat" : "") +
          (vel > 0 ? " on" : "") +
          (s === seqStep ? " playhead" : "");
        cell.style.setProperty("--cell-color", pad.color);
        if (vel > 0) cell.style.opacity = String(0.45 + (vel / 127) * 0.55);
        cell.addEventListener("click", () => {
          if (gridTool === "ERASE") pat[padIdx][s] = 0;
          else if (gridTool === "SELECT") { selectedPadIndex = padIdx; renderVelocityLane(); }
          else pat[padIdx][s] = pat[padIdx][s] > 0 ? 0 : (s % 4 === 0 ? 120 : 96);
          if (pat[padIdx][s] > 0) triggerPad(currentBank, padIdx, 0, pat[padIdx][s] / 127, true);
          renderSeqGrid();
        });
        row.appendChild(cell);
      }
      mat.appendChild(row);
    }
    renderVelocityLane();
  }

  function renderVelocityLane() {
    const lbl = $("mpxVelPadLabel");
    const bars = $("mpxVelBars");
    if (!bars) return;
    if (lbl) lbl.textContent = `VEL • ${BANKS[currentBank]}${String(selectedPadIndex + 1).padStart(2, "0")}`;
    bars.innerHTML = "";
    const row = patterns[currentPattern][selectedPadIndex];
    const pad = getPad();

    for (let s = 0; s < 16; s++) {
      const vel = row[s];
      const b = document.createElement("div");
      b.className = "mpx-vel-bar" + (vel > 0 ? "" : " inactive");
      const fill = document.createElement("i");
      fill.style.height = `${vel > 0 ? Math.round((vel / 127) * 100) : 18}%`;
      fill.style.background = pad.color;
      b.appendChild(fill);
      const setVel = (clientY) => {
        const rect = b.getBoundingClientRect();
        const norm = clamp(1 - (clientY - rect.top) / Math.max(1, rect.height), 0.12, 1);
        row[s] = Math.round(norm * 127);
        fill.style.height = `${Math.round(norm * 100)}%`;
        b.classList.remove("inactive");
      };
      b.addEventListener("pointerdown", (e) => {
        b.setPointerCapture(e.pointerId);
        setVel(e.clientY);
      });
      b.addEventListener("pointermove", (e) => { if (e.buttons === 1) setVel(e.clientY); });
      b.addEventListener("pointerup", () => renderSeqGrid());
      bars.appendChild(b);
    }
  }

  function renderArranger() {
    const arr = $("mpxArrangerGrid");
    if (!arr) return;
    arr.innerHTML = "";
    const labels = ["P1 FUNK", "P2 TRAP", "P3 HOUSE", "P4 USER"];
    const colors = ["#FF9800", "#E040FB", "#00E5FF", "#76FF03"];
    for (let r = 0; r < 4; r++) {
      const row = document.createElement("div");
      row.className = "mpx-arr-row";
      const lb = document.createElement("button");
      lb.type = "button";
      lb.className = "mpx-arr-label";
      lb.textContent = labels[r];
      lb.style.borderColor = r === currentPattern ? colors[r] : "";
      lb.addEventListener("click", () => { currentPattern = r; renderArranger(); });
      row.appendChild(lb);
      for (let c = 0; c < 8; c++) {
        const clip = document.createElement("button");
        clip.type = "button";
        clip.className = "mpx-arr-clip" + (arrangerBars[r][c] ? " on" : "");
        clip.style.setProperty("--clip-color", colors[r]);
        clip.textContent = arrangerBars[r][c] ? `BAR ${c + 1}` : "+";
        if (c === activeBar && isPlayingSeq) clip.style.outline = "2px solid #fff";
        clip.addEventListener("click", () => {
          arrangerBars[r][c] = arrangerBars[r][c] ? 0 : 1;
          renderArranger();
        });
        row.appendChild(clip);
      }
      arr.appendChild(row);
    }
  }

  function renderSampleEditor() {
    const pad = getPad();
    const code = `${BANKS[currentBank]}${String(selectedPadIndex + 1).padStart(2, "0")}`;
    if ($("mpxSampleTitle")) $("mpxSampleTitle").textContent = code;
    if ($("mpxSampleNameTag")) $("mpxSampleNameTag").textContent = pad.name;
    if ($("mpxWaveZoomLbl")) $("mpxWaveZoomLbl").textContent = `${waveZoom}×`;
    const loopIsOn = pad.playMode === "loop" || !!pad.loop;
    const lpBtn = $("mpxSampleLoopToggle");
    if (lpBtn) {
      lpBtn.classList.toggle("on", loopIsOn);
      lpBtn.textContent = loopIsOn ? "LOOP: ON" : "LOOP";
    }
    $("mpxSampleSnapBtn")?.classList.toggle("on", snapZeroCross);
    $("mpxSampleKeyLockBtn")?.classList.toggle("on", pad.keyLock);
    if ($("mpxSampleKeyLockBtn")) $("mpxSampleKeyLockBtn").textContent = pad.keyLock ? "KEY LOCK: ON" : "KEY LOCK: OFF";
    $("mpxSampleMonoBtn")?.classList.toggle("on", pad.monoRetrigger);
    if ($("mpxSampleMonoBtn")) $("mpxSampleMonoBtn").textContent = pad.monoRetrigger ? "MONO RETRIG: ON" : "MONO RETRIG: OFF";

    document.querySelectorAll("#mpxZoomBar [data-zoom]").forEach((b) => {
      b.classList.toggle("on", Number(b.dataset.zoom) === waveZoom);
    });
    document.querySelectorAll("#mpxSampleSubtabs button").forEach((b) => {
      b.classList.toggle("on", b.dataset.stab === sampleSubTab);
    });
    document.querySelectorAll(".mpx-spanel").forEach((p) => {
      p.classList.toggle("active", p.dataset.spanel === sampleSubTab);
    });

    // Waveforms
    drawPcmWave($("mpxWaveMinimap"), pad.pcm, pad.color, pad.trimStart, pad.trimEnd, 1, 0, pad.slices);
    drawPcmWave($("mpxWaveCanvas"), pad.pcm, pad.color, pad.trimStart, pad.trimEnd, waveZoom, wavePan, pad.slices);

    const durSec = pad.pcm.length / (pad.sampleRate || TARGET_SR);
    if ($("mpxWaveTimeReadout")) {
      $("mpxWaveTimeReadout").textContent = `START: ${(pad.trimStart * durSec).toFixed(3)}s • END: ${(pad.trimEnd * durSec).toFixed(3)}s • ${(durSec).toFixed(2)}s @ ${pad.sampleRate / 1000}kHz`;
    }

    // Sync sliders
    const sv = (id, v) => { const e = $(id); if (e) e.value = String(v); };
    const st = (id, t) => { const e = $(id); if (e) e.textContent = t; };
    sv("mpxSampleStart", Math.round(pad.trimStart * 1000) / 10); st("mpxSampleStartVal", `${Math.round(pad.trimStart * 100)}%`);
    sv("mpxSampleEnd", Math.round(pad.trimEnd * 1000) / 10); st("mpxSampleEndVal", `${Math.round(pad.trimEnd * 100)}%`);
    sv("mpxSampleFadeIn", pad.fadeInMs); st("mpxSampleFadeInVal", `${Math.round(pad.fadeInMs)}ms`);
    sv("mpxSampleFadeOut", pad.fadeOutMs); st("mpxSampleFadeOutVal", `${Math.round(pad.fadeOutMs)}ms`);
    sv("mpxSamplePlayMode", pad.playMode);

    sv("mpxSamplePitch", pad.pitch); st("mpxSamplePitchVal", `${pad.pitch > 0 ? "+" : ""}${pad.pitch} st`);
    sv("mpxSampleFine", pad.fine); st("mpxSampleFineVal", `${pad.fine > 0 ? "+" : ""}${pad.fine} ct`);
    sv("mpxSampleOrigBpm", pad.origBpm); st("mpxSampleOrigBpmVal", `${Math.round(pad.origBpm)}`);
    sv("mpxSampleStretch", pad.stretch); st("mpxSampleStretchVal", `${Math.round(pad.stretch)}%`);

    sv("mpxPadOd", pad.fx.od); st("mpxPadOdVal", `${Math.round(pad.fx.od * 100)}%`);
    sv("mpxPadDel", pad.fx.del); st("mpxPadDelVal", `${Math.round(pad.fx.del * 100)}%`);
    sv("mpxPadDelFb", pad.fx.delFb); st("mpxPadDelFbVal", `${Math.round(pad.fx.delFb * 100)}%`);
    sv("mpxPadEcho", pad.fx.echo); st("mpxPadEchoVal", `${Math.round(pad.fx.echo * 100)}%`);
    sv("mpxPadRev", pad.fx.rev); st("mpxPadRevVal", `${Math.round(pad.fx.rev * 100)}%`);
    sv("mpxPadCho", pad.fx.cho); st("mpxPadChoVal", `${Math.round(pad.fx.cho * 100)}%`);
    sv("mpxPadCmp", pad.fx.cmp); st("mpxPadCmpVal", `${Math.round(pad.fx.cmp * 100)}%`);
    sv("mpxPadCut", pad.fx.cut); st("mpxPadCutVal", pad.fx.cut >= 1000 ? `${(pad.fx.cut / 1000).toFixed(1)}k` : `${Math.round(pad.fx.cut)}`);
    sv("mpxPadRes", pad.fx.res); st("mpxPadResVal", `${Math.round(pad.fx.res * 100)}%`);

    sv("mpxSampleVol", pad.volume); st("mpxSampleVolVal", `${Math.round(pad.volume * 100)}%`);
    sv("mpxSampleGainDb", pad.gainDb); st("mpxSampleGainDbVal", `${pad.gainDb > 0 ? "+" : ""}${pad.gainDb} dB`);
    sv("mpxSamplePan", pad.pan); st("mpxSamplePanVal", Math.abs(pad.pan) < 0.05 ? "C" : (pad.pan < 0 ? `L${Math.round(-pad.pan * 100)}` : `R${Math.round(pad.pan * 100)}`));
    sv("mpxSampleDecay", pad.decayMs); st("mpxSampleDecayVal", `${Math.round(pad.decayMs)}ms`);
    sv("mpxSampleChoke", pad.choke);
    sv("mpxSampleColor", pad.color);
  }

  function renderMixer() {
    document.querySelectorAll("#mpxMixerSubtabs button").forEach((b) => {
      b.classList.toggle("on", b.dataset.mtab === mixerSubTab);
    });
    document.querySelectorAll(".mpx-mpanel").forEach((p) => {
      p.classList.toggle("active", p.dataset.mpanel === mixerSubTab);
    });
    $("mpxMixModeBusBtn")?.classList.toggle("on", mixerMode === "BUS");
    $("mpxMixModePadBtn")?.classList.toggle("on", mixerMode === "PAD");

    const grid = $("mpxMixerGrid");
    if (!grid) return;
    grid.innerHTML = "";

    const items = mixerMode === "BUS"
      ? mixerChannels.map((c, idx) => ({
          title: c.name, val: c.gain, pan: c.pan, mute: c.mute, solo: c.solo, vuId: `mpxVu${idx}`, isMaster: false,
          onGain: (v) => { c.gain = v; updateBusGains(); },
          onPan: (v) => { c.pan = v; updateBusGains(); },
          onMute: () => { c.mute = !c.mute; updateBusGains(); renderMixer(); },
          onSolo: () => { c.solo = !c.solo; updateBusGains(); renderMixer(); }
        }))
      : banks[currentBank].map((p, idx) => ({
          title: `${BANKS[currentBank]}${String(idx + 1).padStart(2, "0")}`, val: p.volume, pan: p.pan, mute: p.muted, solo: false, vuId: `mpxVuPad${idx}`, isMaster: false,
          onGain: (v) => { p.volume = v; },
          onPan: (v) => { p.pan = v; },
          onMute: () => { p.muted = !p.muted; renderMixer(); renderPadGrid(); },
          onSolo: () => { selectedPadIndex = idx; triggerPad(currentBank, idx, 0, 1, true); }
        }));

    // Append Master strip at the end in BUS mode
    if (mixerMode === "BUS") {
      items.push({
        title: "MASTER", val: masterVol, pan: 0, mute: false, solo: false, vuId: "mpxVuMaster", isMaster: true,
        onGain: (v) => { masterVol = v; if (masterGain) masterGain.gain.value = v; updateTransportUI(); },
        onPan: () => {}, onMute: () => {}, onSolo: () => {}
      });
    }

    items.forEach((it) => {
      const strip = document.createElement("div");
      strip.className = "mpx-vstrip" + (it.isMaster ? " master" : "");
      const ttl = document.createElement("div"); ttl.className = "mpx-vstrip-title"; ttl.textContent = it.title;
      const ms = document.createElement("div"); ms.className = "mpx-vstrip-ms";
      if (!it.isMaster) {
        const mb = document.createElement("button"); mb.type = "button"; mb.className = "m" + (it.mute ? " on" : ""); mb.textContent = "M";
        mb.addEventListener("click", it.onMute);
        const sb = document.createElement("button"); sb.type = "button"; sb.className = "s" + (it.solo ? " on" : ""); sb.textContent = mixerMode === "PAD" ? "▶" : "S";
        sb.addEventListener("click", it.onSolo);
        ms.append(mb, sb);
      } else {
        const lb = document.createElement("button"); lb.type = "button"; lb.className = "s on"; lb.textContent = "LIM"; lb.style.width = "38px";
        ms.append(lb);
      }

      const fa = document.createElement("div"); fa.className = "mpx-vstrip-fader-area";
      const vu = document.createElement("div"); vu.className = "mpx-vvu";
      const vuFill = document.createElement("i"); vuFill.id = it.vuId;
      vu.appendChild(vuFill);
      const fw = document.createElement("div"); fw.className = "mpx-vfader-wrap";
      const rng = document.createElement("input"); rng.type = "range"; rng.min = "0"; rng.max = "1.4"; rng.step = "0.02"; rng.value = String(it.val);
      const vl = document.createElement("div"); vl.className = "mpx-vstrip-val"; vl.textContent = `${Math.round(it.val * 100)}%`;
      rng.addEventListener("input", () => {
        const v = parseFloat(rng.value);
        it.onGain(v);
        vl.textContent = `${Math.round(v * 100)}%`;
      });
      fw.appendChild(rng);
      fa.append(vu, fw);

      strip.append(ttl, ms, fa);
      if (!it.isMaster) {
        const pan = document.createElement("input"); pan.type = "range"; pan.className = "mpx-vstrip-pan"; pan.min = "-1"; pan.max = "1"; pan.step = "0.05"; pan.value = String(it.pan);
        pan.addEventListener("input", () => it.onPan(parseFloat(pan.value)));
        strip.appendChild(pan);
      }
      strip.appendChild(vl);
      grid.appendChild(strip);
    });
  }

  function render808Keyboard() {
    const octLbl = $("mpx808OctLbl");
    if (octLbl) octLbl.textContent = `C${synth808Oct}`;
    $("mpx808SubBtn")?.classList.toggle("on", synth808Sub);
    const box = $("mpx808Keys");
    if (!box) return;
    box.innerHTML = "";
    const names = ["C", "C#", "D", "D#", "E", "F", "F#", "G", "G#", "A", "A#", "B", "C+"];
    names.forEach((nm, idx) => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "mpx-key " + (nm.includes("#") ? "black" : "white");
      btn.textContent = nm;
      btn.addEventListener("pointerdown", () => trigger808Note(idx, btn));
      box.appendChild(btn);
    });
  }

  function updateTransportUI() {
    if ($("mpxBpmVal")) $("mpxBpmVal").textContent = String(Math.round(bpm));
    $("mpxPlayBtn")?.classList.toggle("active", isPlayingSeq);
    $("mpxSeqPlayBtn")?.classList.toggle("on", isPlayingSeq);
    $("mpxClkBtn")?.classList.toggle("active", metroEnabled);
    $("mpxRecBtn")?.classList.toggle("active", isRecording && !isOverdub);
    $("mpxOvdBtn")?.classList.toggle("active", isRecording && isOverdub);
    $("mpxTopRecDot")?.classList.toggle("recording", isRecording);
    if ($("mpxMasterPct")) $("mpxMasterPct").textContent = `${Math.round(masterVol * 100)}%`;
    if ($("mpxMasterVolVal")) $("mpxMasterVolVal").textContent = `${Math.round(masterVol * 100)}%`;
    if ($("mpxMasterVolSlider")) $("mpxMasterVolSlider").value = String(masterVol);
  }

  function switchTab(tab) {
    activeTab = tab;
    document.querySelectorAll(".mpx-tab-btn").forEach((b) => b.classList.toggle("active", b.dataset.tab === tab));
    document.querySelectorAll(".mpx-view").forEach((v) => v.classList.toggle("active", v.dataset.view === tab));
    if (tab === "MAIN") { renderLeftDrawer(); renderPadGrid(); }
    if (tab === "SAMPLE") renderSampleEditor();
    if (tab === "MIXER") { renderMixer(); render808Keyboard(); }
    if (tab === "GRID") renderSeqGrid();
  }

  function renderAll() {
    chassis.classList.toggle("light-theme", lightTheme);
    chassis.classList.toggle("leds-off", !ledsEnabled);
    renderBanks();
    renderLeftDrawer();
    renderPadGrid();
    renderModeBanner();
    renderSeqGrid();
    renderSampleEditor();
    renderMixer();
    render808Keyboard();
    renderDrawer();
    updateTransportUI();
    renderTimerUI();
    switchTab(activeTab);
  }

  // =========================================================================
  // 12. AUDIO IMPORT & STEM / SLICE ENGINE
  // =========================================================================
  async function importFilesToBank(files, sendSequential) {
    const ctx = ensureAudio();
    if (!ctx || !files || files.length === 0) return;
    pushUndo();
    let targetPad = selectedPadIndex;
    for (const file of Array.from(files)) {
      try {
        const arr = await file.arrayBuffer();
        const buf = await ctx.decodeAudioData(arr.slice(0));
        const pcm = buf.getChannelData(0).slice();
        const cleanName = file.name.replace(/\.[^.]+$/, "").slice(0, 18);
        loadedLibrary.unshift({ name: cleanName, category: "USER", pcm, sampleRate: buf.sampleRate, buffer: null });
        if (sendSequential) {
          const pad = banks[currentBank][targetPad];
          pad.name = cleanName.slice(0, 13).toUpperCase();
          pad.type = "sample";
          pad.pcm = pcm.slice();
          pad.sampleRate = buf.sampleRate;
          pad.buffer = null;
          pad.trimStart = 0; pad.trimEnd = 1;
          pad.slices = [];
          targetPad = (targetPad + 1) % 16;
        }
      } catch (_) {
        showToast(`Não foi possível ler: ${file.name}`);
      }
    }
    renderPadGrid(); renderLeftDrawer(); renderDrawer(); renderSampleEditor();
    showToast(`${files.length} áudio(s) carregado(s) localmente!`);
  }

  function auditionStemBand(stem) {
    if (!ensureStartedByUserGesture()) { renderTimerUI(); return; }
    const ctx = ensureAudio();
    const pad = getPad();
    const buf = getOrBuildAudioBuffer(pad);
    if (!ctx || !buf) return;
    const src = ctx.createBufferSource(); src.buffer = buf;
    const flt = ctx.createBiquadFilter();
    if (stem === "BASS") { flt.type = "lowpass"; flt.frequency.value = 180; flt.Q.value = 1.2; }
    else if (stem === "VOCALS") { flt.type = "bandpass"; flt.frequency.value = 1400; flt.Q.value = 1.4; }
    else if (stem === "DRUMS") { flt.type = "highpass"; flt.frequency.value = 320; flt.Q.value = 0.8; }
    else { flt.type = "bandpass"; flt.frequency.value = 3600; flt.Q.value = 1.1; }
    src.connect(flt);
    flt.connect(masterGain);
    const st = clamp(pad.trimStart, 0, 0.96) * buf.duration;
    const en = clamp(pad.trimEnd, pad.trimStart + 0.02, 1.0) * buf.duration;
    src.start(0, st, Math.max(0.03, en - st));
    showToast(`Prévia EQ Stem: ${stem}`);
  }

  // =========================================================================
  // 13. LIVE VU METERS & TELEMETRY (60 FPS)
  // =========================================================================
  function animateMeters() {
    if (overlay.classList.contains("open")) {
      let masterLvl = 0;
      if (masterAnalyser && masterAnalyserData && (activeVoices.length > 0 || !trackAudio.paused || isPlayingSeq)) {
        masterAnalyser.getByteFrequencyData(masterAnalyserData);
        let sum = 0;
        for (let i = 0; i < masterAnalyserData.length; i++) sum += masterAnalyserData[i];
        masterLvl = Math.min(1, (sum / masterAnalyserData.length) / 132);
      }
      const leds = $("mpxAudioLeds");
      if (leds) {
        const lit = Math.round(masterLvl * leds.children.length);
        for (let i = 0; i < leds.children.length; i++) leds.children[i].classList.toggle("lit", i < lit);
      }
      const cpu = $("mpxCpuBar"); if (cpu) cpu.style.width = `${Math.min(92, 12 + activeVoices.length * 6 + (isPlayingSeq ? 12 : 0))}%`;
      const ram = $("mpxRamBar"); if (ram) ram.style.width = `${Math.min(88, 22 + loadedLibrary.length * 4)}%`;

      if (activeTab === "MIXER" && mixerSubTab === "CONSOLE") {
        if (mixerMode === "BUS") {
          chNodes.forEach((cn, i) => {
            const el = $(`mpxVu${i}`);
            if (!el || !cn) return;
            cn.analyser.getByteFrequencyData(cn.data);
            let s = 0; for (let k = 0; k < cn.data.length; k++) s += cn.data[k];
            el.style.height = `${Math.min(100, Math.round((s / cn.data.length) / 1.25))}%`;
          });
          const mEl = $("mpxVuMaster");
          if (mEl) mEl.style.height = `${Math.round(masterLvl * 100)}%`;
        } else {
          for (let i = 0; i < 16; i++) {
            const el = $(`mpxVuPad${i}`);
            if (!el) continue;
            const active = activeVoices.some((v) => !v._stopped && v.bank === currentBank && v.padIdx === i);
            el.style.height = active ? `${Math.min(100, Math.max(28, Math.round(masterLvl * 115)))}%` : "0%";
          }
        }
      }

      // 60 FPS moving playhead needle inside SAMPLE editor (main zoomed canvas + minimap)
      const wHead = $("mpxWavePlayhead");
      const mHead = $("mpxMiniPlayhead");
      if (activeTab === "SAMPLE" && (wHead || mHead)) {
        let activeV = null;
        for (let i = activeVoices.length - 1; i >= 0; i--) {
          const v = activeVoices[i];
          if (!v._stopped && v.bank === currentBank && v.padIdx === selectedPadIndex) {
            activeV = v;
            break;
          }
        }
        if (activeV && audioCtx && activeV.bufDurSec > 0.001) {
          const elapsed = Math.max(0, audioCtx.currentTime - activeV.startTime) * (activeV.playbackRate || 1);
          const sOff = Number.isFinite(activeV.startOffsetSec) ? activeV.startOffsetSec : 0;
          const eOff = Number.isFinite(activeV.endOffsetSec) && activeV.endOffsetSec > sOff ? activeV.endOffsetSec : activeV.bufDurSec;
          const regDur = Math.max(0.005, eOff - sOff);
          const posSec = activeV.isLoop
            ? sOff + (elapsed % regDur)
            : Math.min(eOff, sOff + elapsed);
          const norm = clamp(posSec / activeV.bufDurSec, 0, 1);
          if (mHead) {
            mHead.classList.add("visible");
            mHead.style.left = `${(norm * 100).toFixed(2)}%`;
          }
          if (wHead) {
            const zw = getZoomWindow();
            const local = (norm - zw.start) / Math.max(0.0001, zw.span);
            if (local >= -0.002 && local <= 1.002) {
              wHead.classList.add("visible");
              wHead.style.left = `${clamp(local * 100, 0, 100).toFixed(2)}%`;
            } else {
              wHead.classList.remove("visible");
            }
          }
        } else {
          if (mHead) mHead.classList.remove("visible");
          if (wHead) wHead.classList.remove("visible");
        }
      }
    }
    requestAnimationFrame(animateMeters);
  }
  requestAnimationFrame(animateMeters);

  // =========================================================================
  // 14. EVENT WIRING (EVERY SINGLE v37 DOM ID)
  // =========================================================================
  $("demoOpenStudioBtn")?.addEventListener("click", openStudio);
  $("demoPreviewCopyId")?.addEventListener("click", copyId);
  document.querySelectorAll('a[href="#demo"]').forEach((a) => {
    a.addEventListener("click", (e) => { e.preventDefault(); openStudio(); });
  });

  $("mpxExitBtn")?.addEventListener("click", () => closeStudio());
  $("mpxLockCloseX")?.addEventListener("click", () => closeStudio());
  $("mpxLockExitBtn")?.addEventListener("click", () => closeStudio());
  $("mpxRotateBtn")?.addEventListener("click", () => overlay.classList.toggle("force-rotate"));
  $("mpxNoticeCloseBtn")?.addEventListener("click", () => { noticeHidden = true; if ($("mpxNoticeBar")) $("mpxNoticeBar").style.display = "none"; });
  $("mpxTrialBtn")?.addEventListener("click", () => { noticeHidden = false; if ($("mpxNoticeBar")) $("mpxNoticeBar").style.display = "flex"; copyId(); });
  $("mpxNoticeCopyBtn")?.addEventListener("click", copyId);
  $("mpxNoticeStartBtn")?.addEventListener("click", startAttempt);
  $("mpxLockCopyId")?.addEventListener("click", copyId);

  $("mpxUndoBtn")?.addEventListener("click", doUndo);
  $("mpxRedoBtn")?.addEventListener("click", doRedo);
  $("mpxConfigBtn")?.addEventListener("click", () => $("mpxConfigModal")?.classList.add("open"));
  $("mpxConfigCloseBtn")?.addEventListener("click", () => $("mpxConfigModal")?.classList.remove("open"));
  document.querySelectorAll("#mpxScaleBtns [data-scale]").forEach((b) => {
    b.addEventListener("click", () => {
      scaleMode = b.dataset.scale;
      document.querySelectorAll("#mpxScaleBtns [data-scale]").forEach((x) => x.classList.toggle("on", x === b));
      applyAutoViewport();
    });
  });

  $("mpxMasterQuickBtn")?.addEventListener("click", () => { mixerSubTab = "CONSOLE"; switchTab("MIXER"); });

  // BPM + Tap Tempo
  const updateBpmNodes = () => {
    if (delayNodeL && delayNodeR) {
      const beatSec = 60 / Math.max(60, bpm);
      delayNodeL.delayTime.value = clamp(beatSec * 0.75, 0.05, 1.4);
      delayNodeR.delayTime.value = clamp(beatSec * 0.5, 0.05, 1.4);
    }
    updateTransportUI();
  };
  $("mpxBpmMinus")?.addEventListener("click", () => { bpm = Math.max(60, bpm - 1); updateBpmNodes(); });
  $("mpxBpmPlus")?.addEventListener("click", () => { bpm = Math.min(200, bpm + 1); updateBpmNodes(); });
  $("mpxTapTempoBtn")?.addEventListener("click", () => {
    const now = performance.now();
    tapTimes = tapTimes.filter((t) => now - t < 2200);
    tapTimes.push(now);
    if (tapTimes.length >= 2) {
      let sum = 0;
      for (let i = 1; i < tapTimes.length; i++) sum += tapTimes[i] - tapTimes[i - 1];
      bpm = clamp(Math.round(60000 / (sum / (tapTimes.length - 1))), 60, 200);
      updateBpmNodes();
      showToast(`BPM: ${bpm}`);
    }
  });

  $("mpxRecBtn")?.addEventListener("click", () => toggleRecording(false));
  $("mpxOvdBtn")?.addEventListener("click", () => toggleRecording(true));
  $("mpxPlayBtn")?.addEventListener("click", toggleSeq);
  $("mpxStopBtn")?.addEventListener("click", () => {
    if (seqTimer) { clearTimeout(seqTimer); seqTimer = null; }
    isPlayingSeq = false; seqStep = -1;
    highlightSeqPlayhead(-1); updateTransportUI();
  });
  $("mpxStopAllBtn")?.addEventListener("click", () => stopAllAudio(true));
  $("mpxClkBtn")?.addEventListener("click", () => { metroEnabled = !metroEnabled; updateTransportUI(); });
  $("mpxThemeBtn")?.addEventListener("click", (e) => {
    lightTheme = !lightTheme;
    chassis.classList.toggle("light-theme", lightTheme);
    e.currentTarget.textContent = lightTheme ? "☀" : "🌙";
  });

  // 6 Main Tabs
  document.querySelectorAll(".mpx-tab-btn").forEach((btn) => {
    btn.addEventListener("click", () => switchTab(btn.dataset.tab));
  });

  // MAIN Toolbar Chips
  const toggleSelectedPadLoop = (autoPlay = true) => {
    const p = getPad();
    const nextLoop = !(p.playMode === "loop" || p.loop);
    p.loop = nextLoop;
    p.playMode = nextLoop ? "loop" : "oneshot";
    if (nextLoop) {
      p.monoRetrigger = true;
    }
    pushLiveLoopUpdate(currentBank, selectedPadIndex);
    if (nextLoop && autoPlay && !isPadLooping(currentBank, selectedPadIndex)) {
      triggerPad(currentBank, selectedPadIndex, 0, 1, true, false);
    } else if (!nextLoop) {
      stopPadVoices(currentBank, selectedPadIndex, false);
    }
    renderSampleEditor();
    renderLeftDrawer();
    renderPadGrid();
    showToast(nextLoop ? `LOOP ATIVO: ${p.name} (toque p/ retrigger ou STOP p/ parar)` : `LOOP DESATIVADO: ${p.name}`);
  };

  $("mpxChipLeftDrawer")?.addEventListener("click", () => { leftDrawerOpen = !leftDrawerOpen; renderLeftDrawer(); });
  $("mpxLdEditSampleBtn")?.addEventListener("click", () => switchTab("SAMPLE"));
  $("mpxLdLoopBtn")?.addEventListener("click", () => toggleSelectedPadLoop(true));
  $("mpxLdChokeBtn")?.addEventListener("click", () => {
    const p = getPad();
    p.choke = (p.choke + 1) % 6;
    renderLeftDrawer(); renderSampleEditor();
    showToast(p.choke > 0 ? `Grupo de corte: C:${p.choke}` : "Corte: OFF");
  });
  $("mpxLdMonoBtn")?.addEventListener("click", () => {
    const p = getPad();
    p.monoRetrigger = !p.monoRetrigger;
    renderLeftDrawer(); renderSampleEditor();
    showToast(p.monoRetrigger ? "Modo: MONO" : "Modo: POLY");
  });
  $("mpxLdZeroPitchBtn")?.addEventListener("click", () => {
    const p = getPad(); p.pitch = 0; p.fine = 0;
    renderLeftDrawer(); renderSampleEditor();
    showToast("Afinação resetada: 0 st");
  });
  document.querySelectorAll("#mpxQLinkTabs button").forEach((b) => {
    b.addEventListener("click", () => { qlinkMode = b.dataset.qmode; renderLeftDrawer(); });
  });

  $("mpxChipEdit")?.addEventListener("click", (e) => {
    padEditMode = !padEditMode; trkMuteMode = false; swapSourceIdx = null;
    e.currentTarget.classList.toggle("on", padEditMode);
    $("mpxChipTrkMute")?.classList.remove("on");
    renderPadGrid(); renderModeBanner();
  });
  $("mpxChipTrkMute")?.addEventListener("click", (e) => {
    trkMuteMode = !trkMuteMode; padEditMode = false;
    e.currentTarget.classList.toggle("on", trkMuteMode);
    $("mpxChipEdit")?.classList.remove("on");
    renderModeBanner();
  });
  $("mpxChipFolders")?.addEventListener("click", () => { rightDrawerOpen = !rightDrawerOpen; renderDrawer(); });
  $("mpxDrawerHandle")?.addEventListener("click", () => { rightDrawerOpen = !rightDrawerOpen; renderDrawer(); });
  $("mpxDrawerClose")?.addEventListener("click", () => { rightDrawerOpen = false; renderDrawer(); });
  $("mpxDrawerEditSampleBtn")?.addEventListener("click", () => { rightDrawerOpen = false; renderDrawer(); switchTab("SAMPLE"); });
  $("mpxChipStop")?.addEventListener("click", () => stopAllAudio(true));
  $("mpxChipClear")?.addEventListener("click", () => {
    if (!confirm(`Limpar todos os pads do Banco ${BANKS[currentBank]}?`)) return;
    pushUndo();
    banks[currentBank].forEach((_, i) => { banks[currentBank][i] = createPad(null, currentBank, i); });
    renderPadGrid(); renderLeftDrawer(); renderSampleEditor();
    showToast(`Banco ${BANKS[currentBank]} limpo.`);
  });
  $("mpxChipColors")?.addEventListener("click", () => {
    pushUndo();
    const pad = getPad();
    pad.color = EXTRA_COLORS[(EXTRA_COLORS.indexOf(pad.color) + 1) % EXTRA_COLORS.length];
    renderPadGrid(); renderLeftDrawer(); renderSampleEditor();
  });
  $("mpxChipLeds")?.addEventListener("click", (e) => {
    ledsEnabled = !ledsEnabled;
    chassis.classList.toggle("leds-off", !ledsEnabled);
    e.currentTarget.classList.toggle("on", ledsEnabled);
  });
  $("mpxChipLayout")?.addEventListener("click", (e) => {
    layoutIdx = (layoutIdx + 1) % LAYOUTS.length;
    e.currentTarget.textContent = LAYOUT_LABELS[layoutIdx];
    renderPadGrid();
  });
  $("mpxChipSel")?.addEventListener("click", (e) => { selOnlyMode = !selOnlyMode; e.currentTarget.classList.toggle("on", selOnlyMode); });
  $("mpxChip3d")?.addEventListener("click", (e) => {
    pad3dMode = !pad3dMode;
    e.currentTarget.textContent = pad3dMode ? "3D:ON" : "3D:OFF";
    e.currentTarget.classList.toggle("on", pad3dMode);
  });
  $("mpxChipSlide")?.addEventListener("click", (e) => { slideEnabled = !slideEnabled; e.currentTarget.classList.toggle("on", slideEnabled); });
  $("mpxChipPitch16")?.addEventListener("click", (e) => { pitch16Mode = !pitch16Mode; e.currentTarget.classList.toggle("on", pitch16Mode); renderPadGrid(); });
  $("mpxChipPerform")?.addEventListener("click", () => switchTab("PERFORM"));
  $("mpxChipPadMute")?.addEventListener("click", (e) => { padMuteMode = !padMuteMode; e.currentTarget.classList.toggle("on", padMuteMode); });
  $("mpxChipLatch")?.addEventListener("click", (e) => {
    latchMode = !latchMode;
    e.currentTarget.classList.toggle("on", latchMode);
    e.currentTarget.textContent = latchMode ? "LATCH: ON" : "LATCH";
    showToast(latchMode ? "LATCH ON: toque um pad para ligar/parar o loop!" : "LATCH OFF");
  });

  // Mini XYFX Pad inside Left Drawer
  const miniXyPad = $("mpxMiniXyPad"), miniXyDot = $("mpxMiniXyDot");
  if (miniXyPad && miniXyDot) {
    let down = false;
    const upd = (e) => {
      const r = miniXyPad.getBoundingClientRect();
      const nx = clamp((e.clientX - r.left) / Math.max(1, r.width), 0, 1);
      const ny = clamp((e.clientY - r.top) / Math.max(1, r.height), 0, 1);
      miniXyDot.style.left = `${Math.round(nx * 100)}%`;
      miniXyDot.style.top = `${Math.round(ny * 100)}%`;
      if (masterFilterA && audioCtx) {
        const hz = 150 + Math.pow(nx, 2) * 17850;
        masterFilterA.frequency.setTargetAtTime(hz, audioCtx.currentTime, 0.015);
        masterFilterA.Q.setTargetAtTime(0.6 + (1 - ny) * 10, audioCtx.currentTime, 0.015);
        if ($("mpxMiniXyVal")) $("mpxMiniXyVal").textContent = hz >= 1000 ? `${(hz / 1000).toFixed(1)}k` : `${Math.round(hz)}Hz`;
      }
    };
    miniXyPad.addEventListener("pointerdown", (e) => { ensureStartedByUserGesture(); down = true; miniXyPad.setPointerCapture(e.pointerId); upd(e); });
    miniXyPad.addEventListener("pointermove", (e) => { if (down) upd(e); });
    miniXyPad.addEventListener("pointerup", () => { down = false; updateMasterFilterNodes(); if ($("mpxMiniXyVal")) $("mpxMiniXyVal").textContent = "LPF"; });
    miniXyPad.addEventListener("pointercancel", () => { down = false; updateMasterFilterNodes(); });
  }

  // Unified Vertical Touch Strip (RPT / PITCH / XYFX)
  let releaseUnifiedStrip = () => {};
  document.querySelectorAll("#mpxStripModes button").forEach((b) => {
    b.addEventListener("click", () => {
      releaseUnifiedStrip();
      stripMode = b.dataset.strip;
      document.querySelectorAll("#mpxStripModes button").forEach((x) => x.classList.toggle("on", x === b));
      const strip = $("mpxUnifiedStrip");
      if (strip) strip.className = "mpx-strip-single " + (stripMode === "RPT" ? "orange" : stripMode === "PITCH" ? "cyan" : "magenta");
      if ($("mpxStripBotLbl")) $("mpxStripBotLbl").textContent = stripMode === "RPT" ? "NOTE RPT" : stripMode === "PITCH" ? "PITCH" : "XYFX";
      if ($("mpxStripTopLbl")) $("mpxStripTopLbl").textContent = stripMode === "RPT" ? "1/16" : stripMode === "PITCH" ? "0 st" : "LPF";
      if ($("mpxStripThumb")) $("mpxStripThumb").style.top = "50%";
      stripPitchSemis = 0;
    });
  });

  const uStrip = $("mpxUnifiedStrip"), uThumb = $("mpxStripThumb");
  if (uStrip && uThumb) {
    let down = false;
    let activePointerId = null;
    const stopRepeat = () => {
      if (repeatTimer) { clearInterval(repeatTimer); repeatTimer = null; }
    };
    const apply = (clientY, isInitial = false) => {
      const r = uStrip.getBoundingClientRect();
      const norm = clamp((clientY - r.top) / Math.max(1, r.height), 0, 1);
      uThumb.style.top = `${Math.round(norm * 88 + 4)}%`;
      const val = 1 - norm;
      if (stripMode === "RPT") {
        const div = val > 0.72 ? 8 : val > 0.42 ? 4 : 2;
        if ($("mpxStripTopLbl")) $("mpxStripTopLbl").textContent = div === 8 ? "1/32" : div === 4 ? "1/16" : "1/8";
        if (div !== repeatDiv) stopRepeat();
        repeatDiv = div;
        if (isInitial && canMakeSound()) {
          triggerPad(currentBank, selectedPadIndex, 0, 1, true, false);
        }
        if (!repeatTimer && down && canMakeSound()) {
          const intervalMs = Math.max(45, (60 / Math.max(60, bpm) / repeatDiv) * 1000);
          repeatTimer = setInterval(() => {
            if (!down || stripMode !== "RPT" || activeTab !== "MAIN" || !overlay.classList.contains("open")) {
              stopRepeat();
              down = false;
              return;
            }
            triggerPad(currentBank, selectedPadIndex, 0, 1, false, false);
          }, intervalMs);
        }
      } else if (stripMode === "PITCH") {
        stopRepeat();
        stripPitchSemis = Math.round((val - 0.5) * 24);
        if ($("mpxStripTopLbl")) $("mpxStripTopLbl").textContent = `${stripPitchSemis > 0 ? "+" : ""}${stripPitchSemis} st`;
      } else {
        stopRepeat();
        const hz = 160 + Math.pow(val, 2) * 17840;
        if (masterFilterA && audioCtx) masterFilterA.frequency.setTargetAtTime(hz, audioCtx.currentTime, 0.015);
        if ($("mpxStripTopLbl")) $("mpxStripTopLbl").textContent = hz >= 1000 ? `${(hz / 1000).toFixed(1)}k` : `${Math.round(hz)}`;
      }
    };
    const release = (e) => {
      if (e && activePointerId !== null && e.pointerId !== undefined && e.pointerId !== activePointerId) return;
      down = false;
      const pid = activePointerId;
      activePointerId = null;
      uStrip.classList.remove("active");
      stopRepeat();
      if (pid !== null && uStrip.releasePointerCapture) {
        try { uStrip.releasePointerCapture(pid); } catch (_) {}
      }
      if (stripMode === "PITCH") {
        stripPitchSemis = 0;
        uThumb.style.top = "50%";
        if ($("mpxStripTopLbl")) $("mpxStripTopLbl").textContent = "0 st";
      }
      if (stripMode === "XYFX") {
        updateMasterFilterNodes();
        uThumb.style.top = "50%";
        if ($("mpxStripTopLbl")) $("mpxStripTopLbl").textContent = "LPF";
      }
    };
    releaseUnifiedStrip = () => release();

    uStrip.addEventListener("pointerdown", (e) => {
      if (e.preventDefault) e.preventDefault();
      ensureStartedByUserGesture();
      stopRepeat();
      down = true;
      activePointerId = e.pointerId ?? null;
      uStrip.classList.add("active");
      try { if (activePointerId !== null && uStrip.setPointerCapture) uStrip.setPointerCapture(activePointerId); } catch (_) {}
      apply(e.clientY, true);
    });
    uStrip.addEventListener("pointermove", (e) => {
      if (!down) return;
      if (activePointerId !== null && e.pointerId !== undefined && e.pointerId !== activePointerId) return;
      apply(e.clientY, false);
    });
    uStrip.addEventListener("pointerup", release);
    uStrip.addEventListener("pointercancel", release);
    uStrip.addEventListener("lostpointercapture", release);
    uStrip.addEventListener("pointerleave", release);
    window.addEventListener("pointerup", release);
    window.addEventListener("pointercancel", release);
    window.addEventListener("blur", () => release());
    document.addEventListener("visibilitychange", () => { if (document.hidden) release(); });
  }

  // GRID Controls
  document.querySelectorAll("[data-gtool]").forEach((b) => {
    b.addEventListener("click", () => {
      gridTool = b.dataset.gtool;
      document.querySelectorAll("[data-gtool]").forEach((x) => x.classList.toggle("on", x === b));
    });
  });
  $("mpxArrangerToggleBtn")?.addEventListener("click", () => { arrangerMode = !arrangerMode; renderSeqGrid(); });
  $("mpxLanePage0")?.addEventListener("click", () => { gridPage = 0; renderSeqGrid(); });
  $("mpxLanePage1")?.addEventListener("click", () => { gridPage = 1; renderSeqGrid(); });
  $("mpxQuantizeBtn")?.addEventListener("click", (e) => {
    quantizeIdx = (quantizeIdx + 1) % QUANTIZE_MODES.length;
    e.currentTarget.textContent = `Q: ${QUANTIZE_MODES[quantizeIdx]}`;
  });
  $("mpxSwingRange")?.addEventListener("input", (e) => {
    swingPct = parseInt(e.target.value, 10) || 54;
    if ($("mpxSwingVal")) $("mpxSwingVal").textContent = `${swingPct}%`;
  });
  document.querySelectorAll("[data-preset]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const k = btn.dataset.preset;
      if (k === "random") {
        const p = emptyPattern();
        [0, 2, 3, 4, 7, 8, 12].forEach((idx) => {
          for (let s = 0; s < 16; s++) p[idx][s] = Math.random() < (idx === 4 ? 0.55 : idx === 0 ? 0.3 : 0.16) ? 105 : 0;
        });
        patterns[currentPattern] = p;
      } else if (SEQ_PRESETS[k]) {
        patterns[currentPattern] = makePresetPattern(SEQ_PRESETS[k]);
      }
      renderSeqGrid();
      showToast(`Padrão ${k.toUpperCase()} carregado!`);
    });
  });
  $("mpxSeqPlayBtn")?.addEventListener("click", toggleSeq);
  $("mpxSeqClearBtn")?.addEventListener("click", () => { patterns[currentPattern] = emptyPattern(); renderSeqGrid(); });

  // SAMPLE Editor Controls (5 Sub-tabs)
  const sampleInput = $("mpxSampleImportInput");
  $("mpxImportSamplesBtn")?.addEventListener("click", () => sampleInput?.click());
  $("mpxDrawerImportBtn")?.addEventListener("click", () => sampleInput?.click());
  sampleInput?.addEventListener("change", (e) => {
    if (e.target.files?.length) importFilesToBank(e.target.files, true);
    e.target.value = "";
  });

  $("mpxSamplePrevPad")?.addEventListener("click", () => { selectedPadIndex = (selectedPadIndex + 15) % 16; renderPadGrid(); renderLeftDrawer(); renderSampleEditor(); });
  $("mpxSampleNextPad")?.addEventListener("click", () => { selectedPadIndex = (selectedPadIndex + 1) % 16; renderPadGrid(); renderLeftDrawer(); renderSampleEditor(); });
  $("mpxSamplePreviewBtn")?.addEventListener("click", () => {
    const p = getPad();
    if ((p.loop || p.playMode === "loop") && isPadLooping(currentBank, selectedPadIndex)) {
      stopPadVoices(currentBank, selectedPadIndex, false);
    } else {
      triggerPad(currentBank, selectedPadIndex, 0, 1, true);
    }
  });
  $("mpxSampleStopBtn")?.addEventListener("click", () => {
    stopPadVoices(currentBank, selectedPadIndex, false);
    stopAllAudio(false);
  });
  $("mpxSampleLoopToggle")?.addEventListener("click", () => toggleSelectedPadLoop(true));
  $("mpxSampleSnapBtn")?.addEventListener("click", () => { snapZeroCross = !snapZeroCross; renderSampleEditor(); });
  document.querySelectorAll("#mpxZoomBar [data-zoom]").forEach((b) => {
    b.addEventListener("click", () => {
      waveZoom = Number(b.dataset.zoom) || 1;
      if (waveZoom <= 1) { wavePan = 0; if ($("mpxWavePan")) $("mpxWavePan").value = "0"; }
      renderSampleEditor();
    });
  });
  $("mpxWavePan")?.addEventListener("input", (e) => { wavePan = parseFloat(e.target.value) || 0; renderSampleEditor(); });
  const waveMini = $("mpxWaveMinimap");
  if (waveMini) {
    const seekMini = (e) => {
      if (waveZoom <= 1) return;
      const r = waveMini.getBoundingClientRect();
      const pct = clamp(((e.clientX - r.left) / Math.max(1, r.width)) * 100, 0, 100);
      wavePan = pct;
      if ($("mpxWavePan")) $("mpxWavePan").value = String(Math.round(pct));
      renderSampleEditor();
    };
    waveMini.addEventListener("pointerdown", (e) => { waveMini.setPointerCapture(e.pointerId); seekMini(e); });
    waveMini.addEventListener("pointermove", (e) => { if (e.buttons === 1) seekMini(e); });
  }
  $("mpxSampleRenameBtn")?.addEventListener("click", () => {
    const nn = prompt("Novo nome do pad:", getPad().name);
    if (nn !== null && nn.trim()) { pushUndo(); getPad().name = nn.trim().slice(0, 14).toUpperCase(); renderPadGrid(); renderLeftDrawer(); renderSampleEditor(); }
  });
  $("mpxSampleReplaceBtn")?.addEventListener("click", () => $("mpxReplaceOneInput")?.click());
  $("mpxReplaceOneInput")?.addEventListener("change", (e) => {
    if (e.target.files?.length) importFilesToBank([e.target.files[0]], true);
    e.target.value = "";
  });
  document.querySelectorAll("#mpxSampleSubtabs button").forEach((b) => {
    b.addEventListener("click", () => { sampleSubTab = b.dataset.stab; renderSampleEditor(); });
  });

  // Draggable handles on Waveform Canvas
  const waveCanvas = $("mpxWaveCanvas");
  if (waveCanvas) {
    let dragHandle = null;
    const normFrom = (e) => {
      const r = waveCanvas.getBoundingClientRect();
      const zw = getZoomWindow();
      const local = clamp((e.clientX - r.left) / Math.max(1, r.width), 0, 1);
      let n = clamp(zw.start + local * zw.span, 0, 1);
      if (snapZeroCross) n = snapToZeroCross(getPad().pcm, n);
      return n;
    };
    waveCanvas.addEventListener("pointerdown", (e) => {
      const pad = getPad();
      const n = normFrom(e);
      dragHandle = Math.abs(n - pad.trimStart) <= Math.abs(n - pad.trimEnd) ? "start" : "end";
      waveCanvas.setPointerCapture(e.pointerId);
      if (dragHandle === "start") pad.trimStart = Math.min(pad.trimEnd - 0.02, n);
      else pad.trimEnd = Math.max(pad.trimStart + 0.02, n);
      renderSampleEditor();
    });
    waveCanvas.addEventListener("pointermove", (e) => {
      if (!dragHandle) return;
      const pad = getPad();
      const n = normFrom(e);
      if (dragHandle === "start") pad.trimStart = Math.min(pad.trimEnd - 0.02, n);
      else pad.trimEnd = Math.max(pad.trimStart + 0.02, n);
      pushLiveLoopUpdate(currentBank, selectedPadIndex);
      renderSampleEditor();
    });
    waveCanvas.addEventListener("pointerup", () => { dragHandle = null; renderPadGrid(); renderLeftDrawer(); });
    waveCanvas.addEventListener("pointercancel", () => { dragHandle = null; });
  }

  // Sub-tab 1: CUT / LOOP
  $("mpxSampleStart")?.addEventListener("input", (e) => {
    const p = getPad(); let n = parseFloat(e.target.value) / 100;
    if (snapZeroCross) n = snapToZeroCross(p.pcm, n);
    p.trimStart = Math.min(p.trimEnd - 0.02, n);
    pushLiveLoopUpdate(currentBank, selectedPadIndex);
    renderSampleEditor();
  });
  $("mpxSampleEnd")?.addEventListener("input", (e) => {
    const p = getPad(); let n = parseFloat(e.target.value) / 100;
    if (snapZeroCross) n = snapToZeroCross(p.pcm, n);
    p.trimEnd = Math.max(p.trimStart + 0.02, n);
    pushLiveLoopUpdate(currentBank, selectedPadIndex);
    renderSampleEditor();
  });
  $("mpxSampleFadeIn")?.addEventListener("input", (e) => { getPad().fadeInMs = parseFloat(e.target.value) || 0; renderSampleEditor(); });
  $("mpxSampleFadeOut")?.addEventListener("input", (e) => { getPad().fadeOutMs = parseFloat(e.target.value) || 0; renderSampleEditor(); });
  $("mpxSamplePlayMode")?.addEventListener("change", (e) => {
    const p = getPad();
    p.playMode = e.target.value;
    p.loop = e.target.value === "loop";
    if (p.loop) {
      p.monoRetrigger = true;
      pushLiveLoopUpdate(currentBank, selectedPadIndex);
      triggerPad(currentBank, selectedPadIndex, 0, 1, true, false);
    } else {
      stopPadVoices(currentBank, selectedPadIndex, false);
    }
    renderSampleEditor(); renderLeftDrawer(); renderPadGrid();
  });
  $("mpxSampleCropBtn")?.addEventListener("click", () => {
    const p = getPad();
    if (!p.pcm || p.pcm.length < 32) return;
    pushUndo();
    const s = Math.floor(p.trimStart * p.pcm.length);
    const e = Math.max(s + 32, Math.floor(p.trimEnd * p.pcm.length));
    p.pcm = p.pcm.slice(s, e);
    p.buffer = null; p.trimStart = 0; p.trimEnd = 1;
    renderSampleEditor(); renderPadGrid(); renderLeftDrawer();
    showToast("Região cortada!");
  });
  $("mpxSampleTrimBtn")?.addEventListener("click", () => {
    const p = getPad();
    const thr = 0.025;
    let s = 0, e = p.pcm.length - 1;
    while (s < e && Math.abs(p.pcm[s]) < thr) s++;
    while (e > s && Math.abs(p.pcm[e]) < thr) e--;
    p.trimStart = s / p.pcm.length;
    p.trimEnd = Math.max(p.trimStart + 0.02, e / p.pcm.length);
    renderSampleEditor();
    showToast("Auto-Trim aplicado!");
  });
  $("mpxSampleReverseBtn")?.addEventListener("click", () => {
    const p = getPad(); pushUndo();
    p.pcm = p.pcm.slice().reverse(); p.buffer = null;
    renderSampleEditor(); renderPadGrid(); renderLeftDrawer();
    showToast("Áudio invertido (Reverse)!");
  });
  $("mpxSampleNormBtn")?.addEventListener("click", () => {
    const p = getPad(); pushUndo();
    p.pcm = normalizePcm(p.pcm.slice(), 0.86); p.buffer = null;
    renderSampleEditor(); renderPadGrid(); renderLeftDrawer();
    showToast("Normalizado em 0.86!");
  });

  // Sub-tab 2: PITCH / BPM
  $("mpxSamplePitch")?.addEventListener("input", (e) => { getPad().pitch = parseInt(e.target.value, 10) || 0; renderSampleEditor(); });
  $("mpxSampleFine")?.addEventListener("input", (e) => { getPad().fine = parseInt(e.target.value, 10) || 0; renderSampleEditor(); });
  $("mpxSampleOrigBpm")?.addEventListener("input", (e) => { getPad().origBpm = parseInt(e.target.value, 10) || 130; renderSampleEditor(); });
  $("mpxSampleStretch")?.addEventListener("input", (e) => { getPad().stretch = parseInt(e.target.value, 10) || 100; renderSampleEditor(); });
  $("mpxSampleKeyLockBtn")?.addEventListener("click", () => { getPad().keyLock = !getPad().keyLock; renderSampleEditor(); });
  $("mpxSampleResetPitchBtn")?.addEventListener("click", () => { const p = getPad(); p.pitch = 0; p.fine = 0; p.stretch = 100; renderSampleEditor(); });

  // Sub-tab 3: FX RACK (per-pad isolated DSP)
  const bindPadFx = (id, key) => {
    $(id)?.addEventListener("input", (e) => { getPad().fx[key] = parseFloat(e.target.value) || 0; renderSampleEditor(); });
  };
  bindPadFx("mpxPadOd", "od");
  bindPadFx("mpxPadDel", "del");
  bindPadFx("mpxPadDelFb", "delFb");
  bindPadFx("mpxPadEcho", "echo");
  bindPadFx("mpxPadRev", "rev");
  bindPadFx("mpxPadCho", "cho");
  bindPadFx("mpxPadCmp", "cmp");
  bindPadFx("mpxPadCut", "cut");
  bindPadFx("mpxPadRes", "res");
  $("mpxPadResetFxBtn")?.addEventListener("click", () => {
    getPad().fx = { od: 0, del: 0, delFb: 0.35, echo: 0, rev: 0, cho: 0, cmp: 0, cut: 18000, res: 0.2 };
    renderSampleEditor();
    showToast("FX do pad resetado!");
  });

  // Sub-tab 4: GAIN / PAN
  $("mpxSampleVol")?.addEventListener("input", (e) => { getPad().volume = parseFloat(e.target.value) || 0; renderSampleEditor(); });
  $("mpxSampleGainDb")?.addEventListener("input", (e) => { getPad().gainDb = parseFloat(e.target.value) || 0; renderSampleEditor(); });
  $("mpxSamplePan")?.addEventListener("input", (e) => { getPad().pan = parseFloat(e.target.value) || 0; renderSampleEditor(); });
  $("mpxSampleDecay")?.addEventListener("input", (e) => { getPad().decayMs = parseFloat(e.target.value) || 1200; renderSampleEditor(); });
  $("mpxSampleChoke")?.addEventListener("change", (e) => { getPad().choke = parseInt(e.target.value, 10) || 0; });
  $("mpxSampleColor")?.addEventListener("input", (e) => { getPad().color = e.target.value; renderPadGrid(); renderLeftDrawer(); renderSampleEditor(); });
  $("mpxSampleMonoBtn")?.addEventListener("click", () => { getPad().monoRetrigger = !getPad().monoRetrigger; renderSampleEditor(); });

  // Sub-tab 5: STEMS / SLICE
  document.querySelectorAll("[data-stem]").forEach((b) => {
    b.addEventListener("click", () => auditionStemBand(b.dataset.stem));
  });
  document.querySelectorAll("[data-slice]").forEach((b) => {
    b.addEventListener("click", () => {
      const n = parseInt(b.dataset.slice, 10) || 4;
      const p = getPad();
      p.slices = [];
      for (let i = 1; i < n; i++) p.slices.push(i / n);
      renderSampleEditor();
      showToast(`${n} fatias criadas!`);
    });
  });
  $("mpxSliceToPadsBtn")?.addEventListener("click", () => {
    const p = getPad();
    if (!p.slices.length) return showToast("Crie fatias (SLICE 4/8/16) primeiro.");
    pushUndo();
    const srcPcm = p.pcm.slice();
    const srcSr = p.sampleRate;
    const srcColor = p.color;
    const srcBus = p.bus;
    const bounds = [0, ...p.slices, 1];
    for (let i = 0; i < bounds.length - 1 && i < 16; i++) {
      const s = Math.floor(bounds[i] * srcPcm.length);
      const e = Math.max(s + 32, Math.floor(bounds[i + 1] * srcPcm.length));
      const dst = banks[currentBank][i];
      dst.name = `SLICE ${i + 1}`;
      dst.type = "sample";
      dst.bus = srcBus;
      dst.pcm = srcPcm.slice(s, e);
      dst.sampleRate = srcSr;
      dst.buffer = null;
      dst.color = srcColor;
      dst.trimStart = 0; dst.trimEnd = 1; dst.slices = [];
    }
    renderPadGrid(); renderLeftDrawer(); renderSampleEditor();
    showToast(`${bounds.length - 1} fatias enviadas para os pads!`);
  });
  $("mpxSliceClearBtn")?.addEventListener("click", () => { getPad().slices = []; renderSampleEditor(); });

  // MIXER Controls (3 Sub-tabs)
  document.querySelectorAll("#mpxMixerSubtabs button").forEach((b) => {
    b.addEventListener("click", () => { mixerSubTab = b.dataset.mtab; renderMixer(); });
  });
  $("mpxMixModeBusBtn")?.addEventListener("click", () => { mixerMode = "BUS"; renderMixer(); });
  $("mpxMixModePadBtn")?.addEventListener("click", () => { mixerMode = "PAD"; renderMixer(); });
  document.querySelectorAll("#mpxVintageRow [data-vintage]").forEach((b) => {
    b.addEventListener("click", () => { ensureAudio(); applyVintageMode(b.dataset.vintage); showToast(`Unidade: ${b.dataset.vintage}`); });
  });
  document.querySelectorAll("#mpxSynthModeRow [data-smode]").forEach((b) => {
    b.addEventListener("click", () => {
      synthMode = b.dataset.smode;
      document.querySelectorAll("#mpxSynthModeRow [data-smode]").forEach((x) => x.classList.toggle("on", x === b));
    });
  });
  $("mpx808OctDown")?.addEventListener("click", () => { synth808Oct = Math.max(0, synth808Oct - 1); render808Keyboard(); });
  $("mpx808OctUp")?.addEventListener("click", () => { synth808Oct = Math.min(4, synth808Oct + 1); render808Keyboard(); });
  $("mpx808SubBtn")?.addEventListener("click", () => { synth808Sub = !synth808Sub; render808Keyboard(); });
  $("mpx808Glide")?.addEventListener("input", (e) => { synthCfg.glide = parseFloat(e.target.value); if ($("mpx808GlideVal")) $("mpx808GlideVal").textContent = `${Math.round(synthCfg.glide)}ms`; });
  $("mpx808Punch")?.addEventListener("input", (e) => { synthCfg.punch = parseFloat(e.target.value); if ($("mpx808PunchVal")) $("mpx808PunchVal").textContent = `${Math.round(synthCfg.punch * 100)}%`; });
  $("mpx808Dec")?.addEventListener("input", (e) => { synthCfg.decay = parseFloat(e.target.value); if ($("mpx808DecVal")) $("mpx808DecVal").textContent = `${Math.round(synthCfg.decay)}ms`; });
  $("mpx808Drv")?.addEventListener("input", (e) => { synthCfg.drive = parseFloat(e.target.value); if ($("mpx808DrvVal")) $("mpx808DrvVal").textContent = `${Math.round(synthCfg.drive * 100)}%`; });
  $("mpx808Cut")?.addEventListener("input", (e) => { synthCfg.cutoff = parseFloat(e.target.value); if ($("mpx808CutVal")) $("mpx808CutVal").textContent = synthCfg.cutoff >= 1000 ? `${(synthCfg.cutoff / 1000).toFixed(1)}k` : `${Math.round(synthCfg.cutoff)}`; });

  // MASTER Racks
  document.querySelectorAll("#mpxMasterFilterType [data-ftype]").forEach((b) => {
    b.addEventListener("click", () => {
      fxState.filterType = b.dataset.ftype;
      document.querySelectorAll("#mpxMasterFilterType [data-ftype]").forEach((x) => x.classList.toggle("on", x === b));
      updateMasterFilterNodes();
    });
  });
  $("mpxFilter24Btn")?.addEventListener("click", (e) => {
    fxState.filter24 = !fxState.filter24;
    e.currentTarget.classList.toggle("on", fxState.filter24);
    updateMasterFilterNodes();
  });
  $("mpxFxCut")?.addEventListener("input", (e) => {
    fxState.cutoff = parseFloat(e.target.value); updateMasterFilterNodes();
    if ($("mpxFxCutVal")) $("mpxFxCutVal").textContent = fxState.cutoff >= 1000 ? `${(fxState.cutoff / 1000).toFixed(1)} kHz` : `${Math.round(fxState.cutoff)} Hz`;
  });
  $("mpxFxRes")?.addEventListener("input", (e) => {
    fxState.reso = parseFloat(e.target.value); updateMasterFilterNodes();
    if ($("mpxFxResVal")) $("mpxFxResVal").textContent = `${Math.round(fxState.reso * 100)}%`;
  });
  $("mpxFxSc")?.addEventListener("input", (e) => {
    fxState.sidechain = parseFloat(e.target.value);
    if ($("mpxFxScVal")) $("mpxFxScVal").textContent = `${Math.round(fxState.sidechain * 100)}%`;
  });
  $("mpxFxDel")?.addEventListener("input", (e) => {
    fxState.delayMix = parseFloat(e.target.value); if (delayWet) delayWet.gain.value = fxState.delayMix;
    if ($("mpxFxDelVal")) $("mpxFxDelVal").textContent = `${Math.round((fxState.delayMix / 0.85) * 100)}%`;
  });
  $("mpxFxFb")?.addEventListener("input", (e) => {
    fxState.delayFb = parseFloat(e.target.value);
    if (delayFbL) delayFbL.gain.value = fxState.delayFb;
    if (delayFbR) delayFbR.gain.value = fxState.delayFb;
    if ($("mpxFxFbVal")) $("mpxFxFbVal").textContent = `${Math.round(fxState.delayFb * 100)}%`;
  });
  $("mpxFxRev")?.addEventListener("input", (e) => {
    fxState.reverbMix = parseFloat(e.target.value); if (reverbWet) reverbWet.gain.value = fxState.reverbMix;
    if ($("mpxFxRevVal")) $("mpxFxRevVal").textContent = `${Math.round((fxState.reverbMix / 0.85) * 100)}%`;
  });
  $("mpxFxCrush")?.addEventListener("input", (e) => {
    fxState.crush = parseFloat(e.target.value);
    if (masterCrush) masterCrush.curve = makeCrushCurve(fxState.crush);
    if ($("mpxFxCrushVal")) $("mpxFxCrushVal").textContent = `${Math.round(fxState.crush * 100)}%`;
  });
  $("mpxFxDrv")?.addEventListener("input", (e) => {
    fxState.drive = parseFloat(e.target.value);
    if (masterDrive) masterDrive.curve = makeDriveCurve(fxState.drive);
    if ($("mpxFxDrvVal")) $("mpxFxDrvVal").textContent = `${Math.round(fxState.drive * 100)}%`;
  });
  $("mpxFxCeil")?.addEventListener("input", (e) => {
    fxState.ceiling = parseFloat(e.target.value);
    if (masterLimiter) masterLimiter.curve = makeSoftLimiterCurve(fxState.ceiling);
    if ($("mpxFxCeilVal")) $("mpxFxCeilVal").textContent = fxState.ceiling.toFixed(2);
  });
  $("mpxMasterVolSlider")?.addEventListener("input", (e) => {
    masterVol = parseFloat(e.target.value);
    if (masterGain) masterGain.gain.value = masterVol;
    updateTransportUI();
  });

  // PERFORM (XYFX 6 Modes + Hold + 4 DJ Macros)
  const XY_CORNERS = {
    lowpass:    ["ABERTO + RES", "CUTOFF MÁX", "SUB GRAVE", "HP/LP SWEEP"],
    beatrepeat: ["ROLL 1/32", "ROLL 1/16", "ROLL 1/4", "ROLL 1/8"],
    tapestop:   ["STOP RÁPIDO", "FREIO SUAVE", "NORMAL", "TAPE BRAKE"],
    delay:      ["FEEDBK MÁX", "ECO LONGO", "SECO", "DELAY MIX"],
    reverb:     ["SALÃO LONGO", "ESPACIAL", "SECO", "REVERB MIX"],
    crush:      ["CRUSH + DRV", "LO-FI SUJO", "LIMPO", "BITCRUSH"]
  };
  document.querySelectorAll("#mpxXyModeBar [data-fx]").forEach((btn) => {
    btn.addEventListener("click", () => {
      xyFxMode = btn.dataset.fx;
      document.querySelectorAll("#mpxXyModeBar [data-fx]").forEach((b) => b.classList.toggle("on", b === btn));
      const c = XY_CORNERS[xyFxMode] || XY_CORNERS.lowpass;
      if ($("mpxXyTl")) $("mpxXyTl").textContent = c[0];
      if ($("mpxXyTr")) $("mpxXyTr").textContent = c[1];
      if ($("mpxXyBl")) $("mpxXyBl").textContent = c[2];
      if ($("mpxXyBr")) $("mpxXyBr").textContent = c[3];
    });
  });
  $("mpxXyHoldBtn")?.addEventListener("click", (e) => { xyHold = !xyHold; e.currentTarget.classList.toggle("on", xyHold); });

  const xyPad = $("mpxXyPad"), xyDot = $("mpxXyDot");
  if (xyPad && xyDot) {
    let down = false;
    let xyRollTimer = null;
    const stopXyRoll = () => { if (xyRollTimer) { clearInterval(xyRollTimer); xyRollTimer = null; } };
    const applyXy = (nx, ny) => {
      xyDot.style.left = `${Math.round(nx * 100)}%`;
      xyDot.style.top = `${Math.round(ny * 100)}%`;
      const ro = $("mpxXyReadout");
      if (!audioCtx) return;
      if (xyFxMode === "lowpass") {
        masterFilterA.type = ny < 0.3 ? "highpass" : "lowpass";
        const hz = 120 + Math.pow(nx, 2) * 17880;
        masterFilterA.frequency.setTargetAtTime(hz, audioCtx.currentTime, 0.015);
        masterFilterA.Q.setTargetAtTime(0.6 + (1 - ny) * 12, audioCtx.currentTime, 0.015);
        if (ro) ro.textContent = `${Math.round(hz)} Hz • RES: ${Math.round((1 - ny) * 100)}%`;
      } else if (xyFxMode === "beatrepeat") {
        const div = nx > 0.72 ? 8 : nx > 0.42 ? 4 : 2;
        stopXyRoll();
        xyRollTimer = setInterval(() => triggerPad(currentBank, selectedPadIndex, 0, 0.85 + (1 - ny) * 0.25, false), (60 / Math.max(60, bpm) / div) * 1000);
        if (ro) ro.textContent = `BEAT RPT: 1/${div * 4}`;
      } else if (xyFxMode === "tapestop") {
        const rate = clamp(1 - nx * 0.82, 0.18, 1);
        if (!trackAudio.paused) trackAudio.playbackRate = rate;
        masterFilterA.frequency.setTargetAtTime(220 + rate * 17780, audioCtx.currentTime, 0.06);
        if (ro) ro.textContent = `TAPE SPEED: ${Math.round(rate * 100)}%`;
      } else if (xyFxMode === "delay") {
        if (delayWet) delayWet.gain.value = nx * 0.85;
        if (delayFbL) delayFbL.gain.value = (1 - ny) * 0.82;
        if (delayFbR) delayFbR.gain.value = (1 - ny) * 0.82;
        if (ro) ro.textContent = `DELAY: ${Math.round(nx * 100)}% • FB: ${Math.round((1 - ny) * 100)}%`;
      } else if (xyFxMode === "reverb") {
        if (reverbWet) reverbWet.gain.value = nx * 0.88;
        if (ro) ro.textContent = `REVERB: ${Math.round(nx * 100)}%`;
      } else if (xyFxMode === "crush") {
        if (masterCrush) masterCrush.curve = makeCrushCurve(nx);
        if (masterDrive) masterDrive.curve = makeDriveCurve(1 - ny);
        if (ro) ro.textContent = `CRUSH: ${Math.round(nx * 100)}% • DRV: ${Math.round((1 - ny) * 100)}%`;
      }
    };
    const resetXy = () => {
      stopXyRoll();
      updateMasterFilterNodes();
      if (delayWet) delayWet.gain.value = fxState.delayMix;
      if (delayFbL) delayFbL.gain.value = fxState.delayFb;
      if (delayFbR) delayFbR.gain.value = fxState.delayFb;
      if (reverbWet) reverbWet.gain.value = fxState.reverbMix;
      if (masterCrush) masterCrush.curve = makeCrushCurve(fxState.crush);
      if (masterDrive) masterDrive.curve = makeDriveCurve(fxState.drive);
      trackAudio.playbackRate = parseFloat($("mpxTrackRate")?.value || "1");
    };
    xyPad.addEventListener("pointerdown", (e) => {
      ensureStartedByUserGesture(); ensureAudio();
      down = true; xyPad.setPointerCapture(e.pointerId);
      const r = xyPad.getBoundingClientRect();
      applyXy(clamp((e.clientX - r.left) / r.width, 0, 1), clamp((e.clientY - r.top) / r.height, 0, 1));
    });
    xyPad.addEventListener("pointermove", (e) => {
      if (!down) return;
      const r = xyPad.getBoundingClientRect();
      applyXy(clamp((e.clientX - r.left) / r.width, 0, 1), clamp((e.clientY - r.top) / r.height, 0, 1));
    });
    xyPad.addEventListener("pointerup", () => { down = false; stopXyRoll(); if (!xyHold) resetXy(); });
    xyPad.addEventListener("pointercancel", () => { down = false; stopXyRoll(); if (!xyHold) resetXy(); });
  }

  // 4 DJ Macros
  const bindHold = (id, onDown, onUp) => {
    const el = $(id); if (!el) return;
    el.addEventListener("pointerdown", (e) => { e.preventDefault(); el.classList.add("active"); onDown(); });
    const up = () => { el.classList.remove("active"); onUp(); };
    el.addEventListener("pointerup", up);
    el.addEventListener("pointercancel", up);
    el.addEventListener("pointerleave", up);
  };
  bindHold("mpxMacroRoll",
    () => {
      if (!ensureStartedByUserGesture()) return;
      if (macroTimer) clearInterval(macroTimer);
      macroTimer = setInterval(() => triggerPad(currentBank, selectedPadIndex, 0, 1, false), (60 / Math.max(60, bpm) / 4) * 1000);
    },
    () => { if (macroTimer) { clearInterval(macroTimer); macroTimer = null; } }
  );
  bindHold("mpxMacroFilter",
    () => { ensureAudio(); if (masterFilterA) masterFilterA.frequency.setTargetAtTime(240, audioCtx.currentTime, 0.08); },
    () => updateMasterFilterNodes()
  );
  bindHold("mpxMacroTape",
    () => {
      ensureAudio();
      if (!trackAudio.paused) trackAudio.playbackRate = 0.35;
      if (masterFilterA) masterFilterA.frequency.setTargetAtTime(320, audioCtx.currentTime, 0.14);
    },
    () => {
      trackAudio.playbackRate = parseFloat($("mpxTrackRate")?.value || "1");
      updateMasterFilterNodes();
    }
  );
  bindHold("mpxMacroEcho",
    () => {
      ensureAudio();
      if (delayWet) delayWet.gain.value = 0.78;
      if (delayFbL) delayFbL.gain.value = 0.84;
      if (delayFbR) delayFbR.gain.value = 0.84;
    },
    () => {
      if (delayWet) delayWet.gain.value = fxState.delayMix;
      if (delayFbL) delayFbL.gain.value = fxState.delayFb;
      if (delayFbR) delayFbR.gain.value = fxState.delayFb;
    }
  );

  // FILES Backing Track + WAV 24-bit Export + Recorder + Session + Restore Factory
  const trackInput = $("mpxTrackInput");
  $("mpxTrackLoadBtn")?.addEventListener("click", () => trackInput?.click());
  trackInput?.addEventListener("change", (e) => {
    const f = e.target.files?.[0];
    if (!f) return;
    if (trackObjectUrl) URL.revokeObjectURL(trackObjectUrl);
    trackObjectUrl = URL.createObjectURL(f);
    trackAudio.src = trackObjectUrl;
    if ($("mpxTrackName")) $("mpxTrackName").textContent = f.name;
    showToast("Faixa carregada do celular!");
  });
  $("mpxTrackPlayBtn")?.addEventListener("click", () => {
    if (!ensureStartedByUserGesture()) return;
    if (!trackAudio.src) return showToast("Carregue uma faixa do celular primeiro.");
    const ctx = ensureAudio();
    if (ctx && !trackSourceNode) {
      try {
        trackSourceNode = ctx.createMediaElementSource(trackAudio);
        trackGainNode = ctx.createGain();
        trackGainNode.gain.value = 0.85;
        trackSourceNode.connect(trackGainNode);
        trackGainNode.connect(chNodes[7]?.gain || sidechainGain);
      } catch (_) {}
    }
    if (trackAudio.paused) trackAudio.play().catch(() => {}); else trackAudio.pause();
  });
  $("mpxTrackStopBtn")?.addEventListener("click", () => { trackAudio.pause(); trackAudio.currentTime = 0; });
  $("mpxTrackLoopBtn")?.addEventListener("click", (e) => {
    trackAudio.loop = !trackAudio.loop;
    e.currentTarget.classList.toggle("on", trackAudio.loop);
    e.currentTarget.textContent = trackAudio.loop ? "LOOP: ON" : "LOOP";
    if (trackAudio.loop && trackAudio.src && trackAudio.paused && trackAudio.ended) {
      trackAudio.currentTime = 0;
      trackAudio.play().catch(() => {});
    }
    showToast(trackAudio.loop ? "Loop da faixa ON" : "Loop da faixa OFF");
  });
  $("mpxTrackVol")?.addEventListener("input", (e) => {
    const v = parseFloat(e.target.value);
    if (trackGainNode) trackGainNode.gain.value = v; else trackAudio.volume = Math.min(1, v);
    if ($("mpxTrackVolVal")) $("mpxTrackVolVal").textContent = `${Math.round(v * 100)}%`;
  });
  $("mpxTrackRate")?.addEventListener("input", (e) => {
    const r = parseFloat(e.target.value); trackAudio.playbackRate = r;
    if ($("mpxTrackRateVal")) $("mpxTrackRateVal").textContent = `${r.toFixed(2)}×`;
  });
  trackAudio.addEventListener("timeupdate", () => {
    if ($("mpxTrackTime")) $("mpxTrackTime").textContent = `${fmtMMSS(trackAudio.currentTime)} / ${fmtMMSS(trackAudio.duration || 0)}`;
    if ($("mpxTrackSeek") && trackAudio.duration) $("mpxTrackSeek").value = String(Math.round((trackAudio.currentTime / trackAudio.duration) * 1000));
  });
  $("mpxTrackSeek")?.addEventListener("input", (e) => {
    if (trackAudio.duration) trackAudio.currentTime = (parseInt(e.target.value, 10) / 1000) * trackAudio.duration;
  });

  $("mpxExportWavBtn")?.addEventListener("click", exportOfflineWav24);
  $("mpxFilesRecBtn")?.addEventListener("click", () => toggleRecording(false));
  $("mpxDownloadRecBtn")?.addEventListener("click", () => {
    if (!recBlobUrl) return;
    const a = document.createElement("a");
    a.href = recBlobUrl;
    a.download = `LP-Beatstation-Live-${state.clientId}.webm`;
    a.click();
  });

  $("mpxSaveSessionBtn")?.addEventListener("click", () => {
    try {
      const payload = { bpm, swingPct, masterVol, vintageMode, fxState, patterns, arrangerBars };
      localStorage.setItem(SESSION_KEY, JSON.stringify(payload));
      showToast("Sessão salva neste navegador!");
    } catch (_) {
      showToast("Não foi possível salvar a sessão.");
    }
  });
  $("mpxLoadSessionBtn")?.addEventListener("click", () => {
    try {
      const raw = localStorage.getItem(SESSION_KEY);
      if (!raw) return showToast("Nenhuma sessão salva encontrada.");
      const data = JSON.parse(raw);
      if (data.bpm) bpm = data.bpm;
      if (data.swingPct) swingPct = data.swingPct;
      if (typeof data.masterVol === "number") masterVol = data.masterVol;
      if (data.vintageMode) applyVintageMode(data.vintageMode);
      if (data.fxState) Object.assign(fxState, data.fxState);
      if (Array.isArray(data.patterns)) data.patterns.forEach((p, i) => { if (patterns[i]) patterns[i] = p; });
      if (Array.isArray(data.arrangerBars)) data.arrangerBars.forEach((r, i) => { if (arrangerBars[i]) arrangerBars[i] = r; });

      // Sync live DSP nodes + UI sliders
      updateMasterFilterNodes();
      if (masterGain) masterGain.gain.value = masterVol;
      if (delayWet) delayWet.gain.value = fxState.delayMix;
      if (delayFbL) delayFbL.gain.value = fxState.delayFb;
      if (delayFbR) delayFbR.gain.value = fxState.delayFb;
      if (reverbWet) reverbWet.gain.value = fxState.reverbMix;
      if (masterCrush) masterCrush.curve = makeCrushCurve(fxState.crush);
      if (masterDrive) masterDrive.curve = makeDriveCurve(fxState.drive);
      if (masterLimiter) masterLimiter.curve = makeSoftLimiterCurve(fxState.ceiling);

      const sv = (id, v) => { const e = $(id); if (e) e.value = String(v); };
      const st = (id, t) => { const e = $(id); if (e) e.textContent = t; };
      sv("mpxSwingRange", swingPct); st("mpxSwingVal", `${swingPct}%`);
      sv("mpxFxCut", fxState.cutoff); st("mpxFxCutVal", fxState.cutoff >= 1000 ? `${(fxState.cutoff / 1000).toFixed(1)} kHz` : `${Math.round(fxState.cutoff)} Hz`);
      sv("mpxFxRes", fxState.reso); st("mpxFxResVal", `${Math.round(fxState.reso * 100)}%`);
      sv("mpxFxSc", fxState.sidechain); st("mpxFxScVal", `${Math.round(fxState.sidechain * 100)}%`);
      sv("mpxFxDel", fxState.delayMix); st("mpxFxDelVal", `${Math.round((fxState.delayMix / 0.85) * 100)}%`);
      sv("mpxFxFb", fxState.delayFb); st("mpxFxFbVal", `${Math.round(fxState.delayFb * 100)}%`);
      sv("mpxFxRev", fxState.reverbMix); st("mpxFxRevVal", `${Math.round((fxState.reverbMix / 0.85) * 100)}%`);
      sv("mpxFxCrush", fxState.crush); st("mpxFxCrushVal", `${Math.round(fxState.crush * 100)}%`);
      sv("mpxFxDrv", fxState.drive); st("mpxFxDrvVal", `${Math.round(fxState.drive * 100)}%`);
      sv("mpxFxCeil", fxState.ceiling); st("mpxFxCeilVal", fxState.ceiling.toFixed(2));
      $("mpxFilter24Btn")?.classList.toggle("on", !!fxState.filter24);
      document.querySelectorAll("#mpxMasterFilterType [data-ftype]").forEach((x) => x.classList.toggle("on", x.dataset.ftype === fxState.filterType));

      renderAll();
      showToast("Sessão carregada!");
    } catch (_) {
      showToast("Erro ao carregar sessão.");
    }
  });
  // =========================================================================
  // 14. PERSISTENT PAD SAVE (IndexedDB + localStorage fallback)
  // =========================================================================
  const PAD_DB_NAME = "LP_BEATSTATION_PADS_DB";
  const PAD_STORE = "pads";
  const PAD_META_KEY = "LP_BEATSTATION_PADS_META_V1";

  function openPadDb() {
    return new Promise((resolve, reject) => {
      if (typeof indexedDB === "undefined") return reject(new Error("IndexedDB unavailable"));
      const req = indexedDB.open(PAD_DB_NAME, 1);
      req.onupgradeneeded = () => {
        const db = req.result;
        if (!db.objectStoreNames.contains(PAD_STORE)) db.createObjectStore(PAD_STORE);
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error || new Error("IndexedDB open error"));
    });
  }

  function serializePad(pad, includePcm = true) {
    return {
      name: pad.name,
      cat: pad.cat,
      bus: pad.bus,
      color: pad.color,
      type: pad.type,
      note: pad.note,
      sampleRate: pad.sampleRate || TARGET_SR,
      trimStart: pad.trimStart,
      trimEnd: pad.trimEnd,
      fadeInMs: pad.fadeInMs,
      fadeOutMs: pad.fadeOutMs,
      playMode: pad.playMode,
      loop: !!pad.loop,
      monoRetrigger: !!pad.monoRetrigger,
      choke: pad.choke || 0,
      pitch: pad.pitch || 0,
      fine: pad.fine || 0,
      origBpm: pad.origBpm || 130,
      stretch: pad.stretch || 100,
      keyLock: !!pad.keyLock,
      volume: pad.volume,
      gainDb: pad.gainDb || 0,
      pan: pad.pan || 0,
      decayMs: pad.decayMs || 1200,
      muted: !!pad.muted,
      fx: pad.fx ? { ...pad.fx } : undefined,
      slices: Array.isArray(pad.slices) ? pad.slices.slice() : [],
      pcm: includePcm && pad.pcm ? new Float32Array(pad.pcm) : null
    };
  }

  function applySavedPad(bankIdx, padIdx, saved) {
    const target = banks[bankIdx]?.[padIdx];
    if (!target || !saved) return;
    const fields = [
      "name", "cat", "bus", "color", "type", "note", "sampleRate",
      "trimStart", "trimEnd", "fadeInMs", "fadeOutMs", "playMode",
      "loop", "monoRetrigger", "choke", "pitch", "fine", "origBpm",
      "stretch", "keyLock", "volume", "gainDb", "pan", "decayMs", "muted"
    ];
    fields.forEach((f) => { if (saved[f] !== undefined) target[f] = saved[f]; });
    if (saved.fx && target.fx) Object.assign(target.fx, saved.fx);
    if (Array.isArray(saved.slices)) target.slices = saved.slices.slice();
    if (saved.pcm && saved.pcm.length) {
      target.pcm = saved.pcm instanceof Float32Array ? saved.pcm : new Float32Array(saved.pcm);
    }
    target.buffer = null;
  }

  async function savePadEdit(bankIdx, padIdx) {
    const pad = banks[bankIdx]?.[padIdx];
    if (!pad) return;
    const key = `${bankIdx}_${padIdx}`;
    const code = `${BANKS[bankIdx]}${String(padIdx + 1).padStart(2, "0")}`;
    // Always save lightweight metadata to localStorage as fallback
    try {
      const metaMap = JSON.parse(localStorage.getItem(PAD_META_KEY) || "{}");
      metaMap[key] = serializePad(pad, false);
      localStorage.setItem(PAD_META_KEY, JSON.stringify(metaMap));
    } catch (_) {}
    let savedFull = false;
    try {
      const db = await openPadDb();
      await new Promise((resolve, reject) => {
        const tx = db.transaction(PAD_STORE, "readwrite");
        tx.objectStore(PAD_STORE).put(serializePad(pad, true), key);
        tx.oncomplete = () => resolve();
        tx.onerror = () => reject(tx.error);
      });
      savedFull = true;
    } catch (err) {
      console.warn("savePadEdit IndexedDB fallback:", err);
    }
    const btn = $("mpxSampleSaveBtn");
    if (btn) {
      btn.classList.add("on");
      btn.textContent = "✓ SALVO";
      clearTimeout(btn._saveTid);
      btn._saveTid = setTimeout(() => {
        btn.classList.remove("on");
        btn.textContent = "💾 SALVAR";
      }, 1500);
    }
    showToast(savedFull
      ? `Pad ${code} salvo! Edições e áudio mantidos ao reabrir.`
      : `Configurações do pad ${code} salvas neste navegador.`);
  }

  async function restoreSavedPads() {
    let restored = 0;
    try {
      const metaMap = JSON.parse(localStorage.getItem(PAD_META_KEY) || "{}");
      Object.keys(metaMap).forEach((key) => {
        const [b, p] = key.split("_").map(Number);
        if (Number.isInteger(b) && Number.isInteger(p) && banks[b]?.[p]) {
          applySavedPad(b, p, metaMap[key]);
          restored++;
        }
      });
    } catch (_) {}
    try {
      const db = await openPadDb();
      await new Promise((resolve, reject) => {
        const tx = db.transaction(PAD_STORE, "readonly");
        const store = tx.objectStore(PAD_STORE);
        const req = store.openCursor();
        req.onsuccess = (ev) => {
          const cur = ev.target.result;
          if (!cur) return resolve();
          const [b, p] = String(cur.key).split("_").map(Number);
          if (Number.isInteger(b) && Number.isInteger(p) && banks[b]?.[p]) {
            applySavedPad(b, p, cur.value);
            restored++;
          }
          cur.continue();
        };
        req.onerror = () => reject(req.error);
      });
    } catch (_) {}
    if (restored > 0) {
      renderPadGrid();
      renderLeftDrawer();
      renderSampleEditor();
    }
  }

  async function clearSavedPadsForBanks(bankIndices) {
    try {
      const metaMap = JSON.parse(localStorage.getItem(PAD_META_KEY) || "{}");
      bankIndices.forEach((b) => { for (let i = 0; i < 16; i++) delete metaMap[`${b}_${i}`]; });
      localStorage.setItem(PAD_META_KEY, JSON.stringify(metaMap));
    } catch (_) {}
    try {
      const db = await openPadDb();
      await new Promise((resolve) => {
        const tx = db.transaction(PAD_STORE, "readwrite");
        const store = tx.objectStore(PAD_STORE);
        bankIndices.forEach((b) => { for (let i = 0; i < 16; i++) store.delete(`${b}_${i}`); });
        tx.oncomplete = resolve;
        tx.onerror = resolve;
      });
    } catch (_) {}
  }

  $("mpxSampleSaveBtn")?.addEventListener("click", () => savePadEdit(currentBank, selectedPadIndex));
  restoreSavedPads();

  $("mpxRestoreFactoryBtn")?.addEventListener("click", () => {
    if (!confirm("Restaurar os pads de fábrica dos Bancos A e B? (Edições salvas nesses bancos serão apagadas.)")) return;
    pushUndo();
    banks[0] = createFactoryBank(0);
    banks[1] = createFactoryBank(1);
    currentBank = 0;
    clearSavedPadsForBanks([0, 1]);
    renderAll();
    showToast("Bancos A e B restaurados!");
  });

  // Desktop Keyboard Shortcuts
  const KEY_TO_PAD = {
    "1": 12, "2": 13, "3": 14, "4": 15,
    "q": 8,  "w": 9,  "e": 10, "r": 11,
    "a": 4,  "s": 5,  "d": 6,  "f": 7,
    "z": 0,  "x": 1,  "c": 2,  "v": 3
  };
  document.addEventListener("keydown", (e) => {
    if (!overlay.classList.contains("open")) return;
    if (e.target && (e.target.tagName === "INPUT" || e.target.tagName === "TEXTAREA" || e.target.tagName === "SELECT")) return;
    if (e.key === "Escape") {
      if ($("mpxConfigModal")?.classList.contains("open")) $("mpxConfigModal").classList.remove("open");
      else closeStudio();
      return;
    }
    if (e.key === " ") { e.preventDefault(); toggleSeq(); return; }
    const padIdx = KEY_TO_PAD[String(e.key || "").toLowerCase()];
    if (padIdx !== undefined && !e.repeat) {
      selectedPadIndex = padIdx;
      triggerPad(currentBank, padIdx, pitch16Mode ? padIdx - 7 : 0, 1, true);
      updatePadSelectionIndicators();
      renderLeftDrawer();
    }
  });

  // =========================================================================
  // 15. REMOTE ADMIN CONTROLLER HOOK (called by app.js every 60s)
  // =========================================================================
  window.LP_WEB_DEMO_CONTROLLER = {
    applyConfig(cfg) {
      if (!cfg) return;
      if (cfg.webDemo && typeof cfg.webDemo === "object") {
        remoteCfg = {
          ...remoteCfg,
          ...cfg.webDemo,
          clientOverrides: Array.isArray(cfg.webDemo.clientOverrides) ? cfg.webDemo.clientOverrides : []
        };
      }
      if (cfg.downloads) siteDownloads = cfg.downloads;
      if (cfg.contacts) siteContacts = cfg.contacts;
      applyRemoteRules();
      renderTimerUI();
    },
    openStudio,
    closeStudio,
    stopAll() { stopAllAudio(true); },
    getClientId() { return state.clientId; }
  };
  // Consume any config fetched by app.js before web-demo.js finished initializing
  if (window.LP_LATEST_SITE_CONFIG) {
    window.LP_WEB_DEMO_CONTROLLER.applyConfig(window.LP_LATEST_SITE_CONFIG);
  }

  renderAll();
  // Auto-open Demo Web when accessed directly via #demo-studio
  if (location.hash === "#demo-studio") {
    setTimeout(openStudio, 80);
  }
})();
