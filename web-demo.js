/**
 * LP Beatstation Web Studio — Real Browser Sampler Demo
 * - Loads real audio samples & full backing tracks directly from the user's device (Web Audio API, 100% local)
 * - 16 MPC-style pads (Bank A: Factory Synth Kit, Bank B: User Samples) + 16-Step Sequencer + Waveform Canvas
 * - Per-pad Volume, Pitch (-12..+12 semitones), Trim Start/End, Loop, Cut/Choke, Master Filter & Volume
 * - Strict 3-Attempt Trial & Cooldown Engine:
 *     Attempt 1: 15 min -> 15 min cooldown
 *     Attempt 2: 10 min -> 15 min cooldown
 *     Attempt 3:  5 min -> Permanent lock (EXHAUSTED)
 * - Remotely controlled via data/site-config.json (webDemo):
 *     enabled (global on/off), lockedMessage, globalResetVersion, clientOverrides (ALLOW / LOCK / RESET by ID)
 */
(function () {
  const root = document.getElementById("webStudio");
  if (!root) return;

  const STORAGE_KEY = "lp_web_demo_state_v2";
  const DEFAULT_DURATIONS = [900, 600, 300]; // 15m, 10m, 5m
  const DEFAULT_COOLDOWN = 900; // 15m

  // ---------- Remote Config State ----------
  let remoteCfg = {
    enabled: true,
    lockedMessage: "A demonstração interativa está temporariamente desativada. Baixe o aplicativo oficial para continuar!",
    globalResetVersion: 1,
    attemptDurationsSec: DEFAULT_DURATIONS.slice(),
    cooldownSec: DEFAULT_COOLDOWN,
    clientOverrides: []
  };
  let siteDownloads = { playStoreUrl: "#download", directApkUrl: "#download", extraLinks: [] };
  let siteContacts = { whatsappNumber: "", whatsappUrl: "" };

  // ---------- Local Trial State Machine ----------
  function makeClientId() {
    const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
    let p1 = "", p2 = "";
    const bytes = new Uint8Array(8);
    if (window.crypto && window.crypto.getRandomValues) {
      window.crypto.getRandomValues(bytes);
    } else {
      for (let i = 0; i < 8; i++) bytes[i] = Math.floor(Math.random() * 256);
    }
    for (let i = 0; i < 4; i++) p1 += chars[bytes[i] % chars.length];
    for (let i = 4; i < 8; i++) p2 += chars[bytes[i] % chars.length];
    return `LPW-${p1}-${p2}`;
  }

  function defaultState(clientId) {
    return {
      clientId: clientId || makeClientId(),
      attemptIndex: 0, // 0 = 1st (15m), 1 = 2nd (10m), 2 = 3rd (5m)
      phase: "READY", // READY | ACTIVE | COOLDOWN | EXHAUSTED
      remainingSec: DEFAULT_DURATIONS[0],
      cooldownEndsAtMs: 0,
      lastTickAtMs: 0,
      seenGlobalResetVersion: 0,
      seenOverrideVersion: 0
    };
  }

  function loadState() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && typeof parsed === "object" && parsed.clientId) {
          return { ...defaultState(parsed.clientId), ...parsed };
        }
      }
    } catch (_) {}
    return defaultState();
  }

  let state = loadState();
  function saveState() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch (_) {}
  }
  saveState();

  function getDurations() {
    const arr = Array.isArray(remoteCfg.attemptDurationsSec) && remoteCfg.attemptDurationsSec.length === 3
      ? remoteCfg.attemptDurationsSec.map((n, i) => {
          const v = parseInt(n, 10);
          return Number.isFinite(v) && v >= 30 && v <= 3600 ? v : DEFAULT_DURATIONS[i];
        })
      : DEFAULT_DURATIONS;
    return arr;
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
        ...defaultState(state.clientId),
        remainingSec: durations[0],
        seenGlobalResetVersion: globalVer,
        seenOverrideVersion: state.seenOverrideVersion
      };
      stopAllAudio(true);
      saveState();
      showDemoToast("Suas 3 tentativas foram resetadas pelo administrador!");
    }

    const ov = findClientOverride();
    if (ov) {
      const ovVer = parseInt(ov.resetVersion, 10) || 1;
      const action = String(ov.action || "").toUpperCase();
      if (action === "RESET" && ovVer > (state.seenOverrideVersion || 0)) {
        state = {
          ...defaultState(state.clientId),
          remainingSec: durations[0],
          seenGlobalResetVersion: globalVer,
          seenOverrideVersion: ovVer
        };
        stopAllAudio(true);
        saveState();
        showDemoToast("Acesso demo resetado para o seu ID!");
      } else if (action === "ALLOW" && ovVer > (state.seenOverrideVersion || 0)) {
        if (state.phase === "COOLDOWN" || state.phase === "EXHAUSTED") {
          state.phase = "READY";
          state.attemptIndex = 0;
          state.remainingSec = durations[0];
          state.cooldownEndsAtMs = 0;
        }
        state.seenOverrideVersion = ovVer;
        saveState();
        showDemoToast("Acesso demo liberado para o seu ID!");
      }
    }
  }

  function isGloballyLocked() {
    const ov = findClientOverride();
    const ovAction = ov ? String(ov.action || "").toUpperCase() : "";
    if (ovAction === "ALLOW") return { locked: false, reason: "", msg: "" };
    if (ovAction === "LOCK") {
      return {
        locked: true,
        reason: "CLIENT_LOCKED",
        msg: ov.note || "O acesso de demonstração foi bloqueado para este ID."
      };
    }
    if (remoteCfg.enabled === false) {
      return { locked: true, reason: "ADMIN_DISABLED", msg: remoteCfg.lockedMessage };
    }
    return { locked: false, reason: "", msg: "" };
  }

  function canMakeSound() {
    if (isGloballyLocked().locked) return false;
    return state.phase === "ACTIVE";
  }

  // ---------- UI References ----------
  const elPhaseBadge = document.getElementById("wsPhaseBadge");
  const elTimer = document.getElementById("wsTimer");
  const elAttemptDots = document.getElementById("wsAttemptLabel");
  const elClientId = document.getElementById("wsClientId");
  const elCopyIdBtn = document.getElementById("wsCopyIdBtn");
  const elStartBtn = document.getElementById("wsStartBtn");
  const elStopAllBtn = document.getElementById("wsStopAllBtn");
  const elFullscreenBtn = document.getElementById("wsFullscreenBtn");
  const elLockOverlay = document.getElementById("wsLockOverlay");
  const elLockIcon = document.getElementById("wsLockIcon");
  const elLockTitle = document.getElementById("wsLockTitle");
  const elLockMsg = document.getElementById("wsLockMsg");
  const elLockTimer = document.getElementById("wsLockTimer");
  const elLockClientId = document.getElementById("wsLockClientId");
  const elLockCopyIdBtn = document.getElementById("wsLockCopyIdBtn");
  const elLockActionBtn = document.getElementById("wsLockActionBtn");
  const elLockPlayBtn = document.getElementById("wsLockPlayBtn");
  const elLockExtBtn = document.getElementById("wsLockExtBtn");
  const elLockWaBtn = document.getElementById("wsLockWaBtn");

  const elBankABtn = document.getElementById("wsBankABtn");
  const elBankBBtn = document.getElementById("wsBankBBtn");
  const elLoadSamplesInput = document.getElementById("wsLoadSamplesInput");
  const elLoadSamplesBtn = document.getElementById("wsLoadSamplesBtn");
  const elPadGrid = document.getElementById("wsPadGrid");

  const elSelPadName = document.getElementById("wsSelPadName");
  const elSelPadType = document.getElementById("wsSelPadType");
  const elPadVol = document.getElementById("wsPadVol");
  const elPadVolVal = document.getElementById("wsPadVolVal");
  const elPadPitch = document.getElementById("wsPadPitch");
  const elPadPitchVal = document.getElementById("wsPadPitchVal");
  const elPadStart = document.getElementById("wsPadStart");
  const elPadEnd = document.getElementById("wsPadEnd");
  const elPadLoop = document.getElementById("wsPadLoop");
  const elPadCut = document.getElementById("wsPadCut");
  const elReplacePadInput = document.getElementById("wsReplacePadInput");
  const elReplacePadBtn = document.getElementById("wsReplacePadBtn");
  const elClearPadBtn = document.getElementById("wsClearPadBtn");
  const elWaveCanvas = document.getElementById("wsWaveCanvas");

  const elTrackInput = document.getElementById("wsTrackInput");
  const elTrackLoadBtn = document.getElementById("wsTrackLoadBtn");
  const elTrackName = document.getElementById("wsTrackName");
  const elTrackPlayBtn = document.getElementById("wsTrackPlayBtn");
  const elTrackStopBtn = document.getElementById("wsTrackStopBtn");
  const elTrackSeek = document.getElementById("wsTrackSeek");
  const elTrackTime = document.getElementById("wsTrackTime");
  const elTrackVol = document.getElementById("wsTrackVol");
  const elTrackRate = document.getElementById("wsTrackRate");
  const elTrackRateVal = document.getElementById("wsTrackRateVal");

  const elSeqPlayBtn = document.getElementById("wsSeqPlayBtn");
  const elSeqClearBtn = document.getElementById("wsSeqClearBtn");
  const elSeqBpm = document.getElementById("wsSeqBpm");
  const elSeqBpmVal = document.getElementById("wsSeqBpmVal");
  const elSeqTapBtn = document.getElementById("wsSeqTapBtn");
  const elSeqGrid = document.getElementById("wsSeqGrid");
  const elMasterVol = document.getElementById("wsMasterVol");
  const elMasterFilter = document.getElementById("wsMasterFilter");

  function showDemoToast(msg) {
    const t = document.getElementById("toast");
    if (!t) return;
    t.textContent = msg;
    t.classList.add("show");
    clearTimeout(window.__lpDemoToastTimer);
    window.__lpDemoToastTimer = setTimeout(() => t.classList.remove("show"), 2600);
  }

  function formatMMSS(sec) {
    const s = Math.max(0, Math.ceil(sec));
    const m = Math.floor(s / 60);
    const r = s % 60;
    return `${String(m).padStart(2, "0")}:${String(r).padStart(2, "0")}`;
  }

  // ---------- Web Audio API Engine ----------
  let audioCtx = null;
  let masterGain = null;
  let masterFilter = null;
  let analyser = null;
  const activeVoices = new Map(); // padId -> Set<source>
  const activeAllNodes = new Set();

  function ensureAudio() {
    if (!audioCtx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      audioCtx = new AC();
      masterFilter = audioCtx.createBiquadFilter();
      masterFilter.type = "lowpass";
      masterFilter.frequency.value = 18000;
      masterFilter.Q.value = 0.7;

      masterGain = audioCtx.createGain();
      masterGain.gain.value = parseFloat(elMasterVol?.value || "0.9");

      analyser = audioCtx.createAnalyser();
      analyser.fftSize = 256;

      masterFilter.connect(masterGain);
      masterGain.connect(analyser);
      analyser.connect(audioCtx.destination);
    }
    if (audioCtx.state === "suspended") audioCtx.resume().catch(() => {});
    return audioCtx;
  }

  function makeNoiseBuffer(ctx, durationSec) {
    const len = Math.max(1, Math.floor(ctx.sampleRate * durationSec));
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
    return buf;
  }

  // ---------- Pads Definition (2 Banks × 16 Pads = 32 Pads in Browser) ----------
  const PAD_KEYS = ["1", "2", "3", "4", "q", "w", "e", "r", "a", "s", "d", "f", "z", "x", "c", "v"];
  const FACTORY_BANK_A = [
    { name: "BUMBO 808", sub: "KICK", synth: "kick", color: "#ff3b5c" },
    { name: "SUB GLIDE", sub: "BASS 808", synth: "bass808", color: "#e040fb" },
    { name: "CAIXA PRO", sub: "SNARE", synth: "snare", color: "#ffb300" },
    { name: "STAGE CLAP", sub: "CLAP", synth: "clap", color: "#00e5ff" },
    { name: "TRAP HAT", sub: "CHIMBAL", synth: "hihat", color: "#00e676" },
    { name: "OPEN HAT", sub: "ABERTO", synth: "openhat", color: "#00e5ff" },
    { name: "ATABAQUE", sub: "PERC", synth: "perc", color: "#ffb300" },
    { name: "TAMBORA", sub: "FUNK", synth: "tambora", color: "#ff3b5c" },
    { name: "LASER DROP", sub: "FX", synth: "laser", color: "#e040fb" },
    { name: "SIRENE DJ", sub: "FX", synth: "siren", color: "#ff3b5c" },
    { name: "CHORD STAB", sub: "SYNTH", synth: "stab", color: "#00e5ff" },
    { name: "PLUCK LEAD", sub: "MELODIA", synth: "pluck", color: "#00e676" },
    { name: "SUB HIT", sub: "IMPACTO", synth: "subhit", color: "#e040fb" },
    { name: "TOM BAILE", sub: "TOM", synth: "tom", color: "#ffb300" },
    { name: "RIM SHOT", sub: "CLICK", synth: "rim", color: "#00e676" },
    { name: "NOISE RISER", sub: "SUBIDA", synth: "riser", color: "#00e5ff" }
  ];

  function createPad(bank, index, def) {
    return {
      id: `${bank}${index}`,
      bank,
      index,
      code: `${bank}${String(index + 1).padStart(2, "0")}`,
      key: PAD_KEYS[index] || "",
      name: def?.name || `USER PAD ${index + 1}`,
      sub: def?.sub || "CARREGAR",
      color: def?.color || (bank === "A" ? "#00e5ff" : "#e040fb"),
      synth: def?.synth || null,
      buffer: null,
      fileName: "",
      volume: 1.0,
      pitch: 0, // semitones
      trimStart: 0.0,
      trimEnd: 1.0,
      loop: false,
      cut: true
    };
  }

  const banks = {
    A: FACTORY_BANK_A.map((d, i) => createPad("A", i, d)),
    B: Array.from({ length: 16 }, (_, i) => createPad("B", i, {
      name: `SAMPLE ${String(i + 1).padStart(2, "0")}`,
      sub: "VAZIO",
      synth: null,
      color: ["#00e5ff", "#e040fb", "#ffb300", "#00e676"][i % 4]
    }))
  };

  let currentBank = "A";
  let selectedPadIdx = 0;

  function getSelectedPad() {
    return banks[currentBank][selectedPadIdx];
  }

  function stopPadVoices(padId) {
    const set = activeVoices.get(padId);
    if (!set) return;
    set.forEach((n) => {
      try { n.stop(0); n.disconnect(); } catch (_) {}
      activeAllNodes.delete(n);
    });
    set.clear();
  }

  function registerVoice(padId, node) {
    if (!activeVoices.has(padId)) activeVoices.set(padId, new Set());
    activeVoices.get(padId).add(node);
    activeAllNodes.add(node);
    node.onended = () => {
      activeVoices.get(padId)?.delete(node);
      activeAllNodes.delete(node);
    };
  }

  function triggerSynth(ctx, pad, pitchMul, gainVal) {
    const now = ctx.currentTime;
    const dest = masterFilter || ctx.destination;
    const g = ctx.createGain();
    g.connect(dest);

    const reg = (src) => registerVoice(pad.id, src);

    switch (pad.synth) {
      case "kick": {
        const osc = ctx.createOscillator();
        osc.type = "sine";
        osc.frequency.setValueAtTime(160 * pitchMul, now);
        osc.frequency.exponentialRampToValueAtTime(40 * pitchMul, now + 0.14);
        g.gain.setValueAtTime(gainVal, now);
        g.gain.exponentialRampToValueAtTime(0.001, now + 0.3);
        osc.connect(g); reg(osc); osc.start(now); osc.stop(now + 0.31);
        break;
      }
      case "bass808": {
        const osc = ctx.createOscillator();
        osc.type = "triangle";
        osc.frequency.setValueAtTime(72 * pitchMul, now);
        osc.frequency.exponentialRampToValueAtTime(42 * pitchMul, now + 0.48);
        g.gain.setValueAtTime(gainVal * 0.85, now);
        g.gain.exponentialRampToValueAtTime(0.001, now + 0.7);
        osc.connect(g); reg(osc); osc.start(now); osc.stop(now + 0.72);
        break;
      }
      case "snare": {
        const noise = ctx.createBufferSource();
        noise.buffer = makeNoiseBuffer(ctx, 0.2);
        const hp = ctx.createBiquadFilter(); hp.type = "highpass"; hp.frequency.setValueAtTime(1100 * pitchMul, now);
        const ng = ctx.createGain();
        ng.gain.setValueAtTime(gainVal * 0.6, now);
        ng.gain.exponentialRampToValueAtTime(0.001, now + 0.18);
        noise.connect(hp).connect(ng).connect(dest); reg(noise); noise.start(now);

        const osc = ctx.createOscillator(); osc.type = "triangle";
        osc.frequency.setValueAtTime(200 * pitchMul, now);
        osc.frequency.exponentialRampToValueAtTime(105 * pitchMul, now + 0.08);
        g.gain.setValueAtTime(gainVal * 0.5, now);
        g.gain.exponentialRampToValueAtTime(0.001, now + 0.11);
        osc.connect(g); reg(osc); osc.start(now); osc.stop(now + 0.12);
        break;
      }
      case "clap": {
        [0, 0.012, 0.024].forEach((off, i) => {
          const src = ctx.createBufferSource();
          src.buffer = makeNoiseBuffer(ctx, 0.14);
          const bp = ctx.createBiquadFilter(); bp.type = "bandpass";
          bp.frequency.setValueAtTime(1600 * pitchMul, now + off); bp.Q.value = 1.8;
          const cg = ctx.createGain();
          cg.gain.setValueAtTime(gainVal * (i === 2 ? 0.58 : 0.36), now + off);
          cg.gain.exponentialRampToValueAtTime(0.001, now + off + 0.13);
          src.connect(bp).connect(cg).connect(dest); reg(src); src.start(now + off);
        });
        break;
      }
      case "hihat":
      case "openhat": {
        const dur = pad.synth === "openhat" ? 0.28 : 0.055;
        const src = ctx.createBufferSource(); src.buffer = makeNoiseBuffer(ctx, dur);
        const hp = ctx.createBiquadFilter(); hp.type = "highpass"; hp.frequency.setValueAtTime(6800 * pitchMul, now);
        g.gain.setValueAtTime(gainVal * (pad.synth === "openhat" ? 0.38 : 0.28), now);
        g.gain.exponentialRampToValueAtTime(0.001, now + dur);
        src.connect(hp).connect(g); reg(src); src.start(now);
        break;
      }
      case "perc":
      case "tambora": {
        const startF = pad.synth === "tambora" ? 260 : 350;
        const endF = pad.synth === "tambora" ? 115 : 160;
        const osc = ctx.createOscillator(); osc.type = "sine";
        osc.frequency.setValueAtTime(startF * pitchMul, now);
        osc.frequency.exponentialRampToValueAtTime(endF * pitchMul, now + 0.13);
        g.gain.setValueAtTime(gainVal * 0.72, now);
        g.gain.exponentialRampToValueAtTime(0.001, now + 0.2);
        osc.connect(g); reg(osc); osc.start(now); osc.stop(now + 0.21);
        break;
      }
      case "laser": {
        const osc = ctx.createOscillator(); osc.type = "sawtooth";
        const lp = ctx.createBiquadFilter(); lp.type = "lowpass";
        lp.frequency.setValueAtTime(3600, now); lp.frequency.exponentialRampToValueAtTime(350, now + 0.26);
        osc.frequency.setValueAtTime(1250 * pitchMul, now);
        osc.frequency.exponentialRampToValueAtTime(190 * pitchMul, now + 0.26);
        g.gain.setValueAtTime(gainVal * 0.32, now);
        g.gain.exponentialRampToValueAtTime(0.001, now + 0.28);
        osc.connect(lp).connect(g); reg(osc); osc.start(now); osc.stop(now + 0.29);
        break;
      }
      case "siren": {
        const osc = ctx.createOscillator(); osc.type = "square";
        const lp = ctx.createBiquadFilter(); lp.type = "lowpass"; lp.frequency.value = 1800;
        osc.frequency.setValueAtTime(620 * pitchMul, now);
        osc.frequency.linearRampToValueAtTime(980 * pitchMul, now + 0.16);
        osc.frequency.linearRampToValueAtTime(580 * pitchMul, now + 0.36);
        g.gain.setValueAtTime(gainVal * 0.2, now);
        g.gain.exponentialRampToValueAtTime(0.001, now + 0.38);
        osc.connect(lp).connect(g); reg(osc); osc.start(now); osc.stop(now + 0.4);
        break;
      }
      case "stab": {
        [1, 1.189, 1.498].forEach((ratio) => {
          const osc = ctx.createOscillator(); osc.type = "sawtooth";
          osc.frequency.setValueAtTime(220 * pitchMul * ratio, now);
          const lp = ctx.createBiquadFilter(); lp.type = "lowpass";
          lp.frequency.setValueAtTime(2400, now); lp.frequency.exponentialRampToValueAtTime(420, now + 0.25);
          const sg = ctx.createGain();
          sg.gain.setValueAtTime(gainVal * 0.16, now);
          sg.gain.exponentialRampToValueAtTime(0.001, now + 0.28);
          osc.connect(lp).connect(sg).connect(dest); reg(osc); osc.start(now); osc.stop(now + 0.3);
        });
        break;
      }
      case "pluck": {
        const osc = ctx.createOscillator(); osc.type = "triangle";
        osc.frequency.setValueAtTime(440 * pitchMul, now);
        g.gain.setValueAtTime(gainVal * 0.42, now);
        g.gain.exponentialRampToValueAtTime(0.001, now + 0.26);
        osc.connect(g); reg(osc); osc.start(now); osc.stop(now + 0.28);
        break;
      }
      case "subhit": {
        const osc = ctx.createOscillator(); osc.type = "sine";
        osc.frequency.setValueAtTime(95 * pitchMul, now);
        osc.frequency.exponentialRampToValueAtTime(28 * pitchMul, now + 0.8);
        g.gain.setValueAtTime(gainVal * 0.9, now);
        g.gain.exponentialRampToValueAtTime(0.001, now + 0.9);
        osc.connect(g); reg(osc); osc.start(now); osc.stop(now + 0.92);
        break;
      }
      case "tom": {
        const osc = ctx.createOscillator(); osc.type = "sine";
        osc.frequency.setValueAtTime(195 * pitchMul, now);
        osc.frequency.exponentialRampToValueAtTime(88 * pitchMul, now + 0.16);
        g.gain.setValueAtTime(gainVal * 0.72, now);
        g.gain.exponentialRampToValueAtTime(0.001, now + 0.22);
        osc.connect(g); reg(osc); osc.start(now); osc.stop(now + 0.23);
        break;
      }
      case "rim": {
        const osc = ctx.createOscillator(); osc.type = "square";
        osc.frequency.setValueAtTime(980 * pitchMul, now);
        g.gain.setValueAtTime(gainVal * 0.35, now);
        g.gain.exponentialRampToValueAtTime(0.001, now + 0.04);
        osc.connect(g); reg(osc); osc.start(now); osc.stop(now + 0.05);
        break;
      }
      case "riser": {
        const src = ctx.createBufferSource(); src.buffer = makeNoiseBuffer(ctx, 0.7);
        const bp = ctx.createBiquadFilter(); bp.type = "bandpass";
        bp.frequency.setValueAtTime(300, now); bp.frequency.exponentialRampToValueAtTime(5200, now + 0.65); bp.Q.value = 3;
        g.gain.setValueAtTime(0.02, now); g.gain.linearRampToValueAtTime(gainVal * 0.45, now + 0.55);
        g.gain.exponentialRampToValueAtTime(0.001, now + 0.68);
        src.connect(bp).connect(g); reg(src); src.start(now);
        break;
      }
    }
  }

  function triggerPad(bank, idx, fromUser) {
    if (!canMakeSound()) {
      if (fromUser && state.phase === "READY" && !isGloballyLocked().locked) {
        startSession();
      } else {
        return;
      }
    }
    const pad = banks[bank]?.[idx];
    if (!pad) return;
    const ctx = ensureAudio();
    if (!ctx) return;
    if (pad.cut) stopPadVoices(pad.id);

    const pitchMul = Math.pow(2, (pad.pitch || 0) / 12);
    const gainVal = Math.max(0.01, Math.min(1.5, pad.volume));

    if (pad.buffer) {
      const src = ctx.createBufferSource();
      src.buffer = pad.buffer;
      src.playbackRate.value = pitchMul;
      const g = ctx.createGain();
      g.gain.value = gainVal;
      const startSec = Math.max(0, Math.min(pad.buffer.duration - 0.01, pad.trimStart * pad.buffer.duration));
      const endSec = Math.max(startSec + 0.02, Math.min(pad.buffer.duration, pad.trimEnd * pad.buffer.duration));
      src.connect(g).connect(masterFilter || ctx.destination);
      registerVoice(pad.id, src);
      if (pad.loop) {
        src.loop = true;
        src.loopStart = startSec;
        src.loopEnd = endSec;
        src.start(0, startSec);
      } else {
        src.start(0, startSec, endSec - startSec);
      }
    } else if (pad.synth) {
      triggerSynth(ctx, pad, pitchMul, gainVal);
    } else if (fromUser) {
      selectPad(idx);
      showDemoToast(`Pad ${pad.code} vazio — toque em "Carregar Samples" para escolher um áudio do celular.`);
      return;
    }

    if (bank === currentBank) {
      const btn = elPadGrid?.querySelector(`[data-pad-idx="${idx}"]`);
      if (btn) {
        btn.classList.add("hit");
        setTimeout(() => btn.classList.remove("hit"), 110);
      }
    }
  }

  // ---------- Backing Track / Full Phone Song Deck ----------
  let trackBuffer = null;
  let trackSource = null;
  let trackGainNode = null;
  let trackPlaying = false;
  let trackStartedAtCtx = 0;
  let trackOffsetSec = 0;

  function stopTrack(resetPos) {
    if (trackSource) {
      try { trackSource.stop(0); trackSource.disconnect(); } catch (_) {}
      trackSource = null;
    }
    if (trackPlaying && audioCtx) {
      const rate = parseFloat(elTrackRate?.value || "1");
      trackOffsetSec = Math.min(trackBuffer?.duration || 0, trackOffsetSec + (audioCtx.currentTime - trackStartedAtCtx) * rate);
    }
    trackPlaying = false;
    if (resetPos) trackOffsetSec = 0;
    if (elTrackPlayBtn) elTrackPlayBtn.textContent = "▶ Tocar Faixa";
    updateTrackTimeUI();
  }

  function startTrack() {
    if (!canMakeSound()) {
      if (state.phase === "READY" && !isGloballyLocked().locked) startSession();
      else return;
    }
    if (!trackBuffer) {
      elTrackInput?.click();
      return;
    }
    const ctx = ensureAudio();
    if (!ctx) return;
    if (trackSource) {
      try { trackSource.stop(0); trackSource.disconnect(); } catch (_) {}
    }
    const rate = parseFloat(elTrackRate?.value || "1");
    const src = ctx.createBufferSource();
    src.buffer = trackBuffer;
    src.playbackRate.value = rate;
    trackGainNode = ctx.createGain();
    trackGainNode.gain.value = parseFloat(elTrackVol?.value || "0.8");
    src.connect(trackGainNode).connect(masterFilter || ctx.destination);
    src.onended = () => {
      if (trackSource === src) {
        trackSource = null;
        trackPlaying = false;
        trackOffsetSec = 0;
        if (elTrackPlayBtn) elTrackPlayBtn.textContent = "▶ Tocar Faixa";
        updateTrackTimeUI();
      }
    };
    const startAt = Math.max(0, Math.min(trackBuffer.duration - 0.05, trackOffsetSec));
    trackOffsetSec = startAt;
    trackStartedAtCtx = ctx.currentTime;
    src.start(0, startAt);
    trackSource = src;
    trackPlaying = true;
    if (elTrackPlayBtn) elTrackPlayBtn.textContent = "⏸ Pausar Faixa";
  }

  function updateTrackTimeUI() {
    if (!elTrackTime || !elTrackSeek) return;
    const dur = trackBuffer?.duration || 0;
    let cur = trackOffsetSec;
    if (trackPlaying && audioCtx) {
      const rate = parseFloat(elTrackRate?.value || "1");
      cur = Math.min(dur, trackOffsetSec + (audioCtx.currentTime - trackStartedAtCtx) * rate);
    }
    elTrackTime.textContent = `${formatMMSS(cur)} / ${formatMMSS(dur)}`;
    if (dur > 0) elTrackSeek.value = String(Math.round((cur / dur) * 1000));
  }

  // ---------- 16-Step Sequencer ----------
  const SEQ_ROWS = [
    { label: "KICK", padIdx: 0 },
    { label: "808", padIdx: 1 },
    { label: "SNARE", padIdx: 2 },
    { label: "CLAP", padIdx: 3 },
    { label: "HAT", padIdx: 4 }
  ];
  const seqSteps = [
    [1,0,0,0, 1,0,0,0, 1,0,0,0, 1,0,0,0],
    [0,0,0,0, 0,0,0,0, 1,0,0,0, 0,0,1,0],
    [0,0,0,0, 1,0,0,0, 0,0,0,0, 1,0,0,0],
    [0,0,0,0, 1,0,0,0, 0,0,0,0, 1,0,0,0],
    [1,0,1,0, 1,0,1,0, 1,0,1,0, 1,0,1,1]
  ];
  let seqTimer = null;
  let seqStep = 0;
  let tapTimes = [];

  function stopSeq() {
    if (seqTimer) {
      clearInterval(seqTimer);
      seqTimer = null;
    }
    seqStep = 0;
    elSeqGrid?.querySelectorAll(".ws-step.playhead").forEach((b) => b.classList.remove("playhead"));
    if (elSeqPlayBtn) elSeqPlayBtn.textContent = "▶ Sequenciador";
  }

  function startSeq() {
    if (!canMakeSound()) {
      if (state.phase === "READY" && !isGloballyLocked().locked) startSession();
      else return;
    }
    if (seqTimer) {
      stopSeq();
      return;
    }
    ensureAudio();
    const bpm = Math.max(60, Math.min(200, parseInt(elSeqBpm?.value || "130", 10)));
    const stepMs = (60 / bpm / 4) * 1000;
    seqStep = 0;
    if (elSeqPlayBtn) elSeqPlayBtn.textContent = "■ Parar Seq";
    const tick = () => {
      if (!canMakeSound()) {
        stopSeq();
        return;
      }
      elSeqGrid?.querySelectorAll(".ws-step.playhead").forEach((b) => b.classList.remove("playhead"));
      elSeqGrid?.querySelectorAll(`.ws-step[data-step="${seqStep}"]`).forEach((b) => b.classList.add("playhead"));
      SEQ_ROWS.forEach((row, rIdx) => {
        if (seqSteps[rIdx][seqStep]) triggerPad("A", row.padIdx, false);
      });
      seqStep = (seqStep + 1) % 16;
    };
    tick();
    seqTimer = setInterval(tick, stepMs);
  }

  function renderSeqGrid() {
    if (!elSeqGrid) return;
    elSeqGrid.innerHTML = "";
    SEQ_ROWS.forEach((row, rIdx) => {
      const line = document.createElement("div");
      line.className = "ws-seq-row";
      const lbl = document.createElement("span");
      lbl.className = "ws-seq-label";
      lbl.textContent = row.label;
      line.appendChild(lbl);
      const stepsWrap = document.createElement("div");
      stepsWrap.className = "ws-seq-steps";
      for (let s = 0; s < 16; s++) {
        const b = document.createElement("button");
        b.type = "button";
        b.className = "ws-step" + (seqSteps[rIdx][s] ? " on" : "") + (s % 4 === 0 ? " beat" : "");
        b.setAttribute("data-step", String(s));
        b.setAttribute("aria-label", `${row.label} passo ${s + 1}`);
        b.addEventListener("click", () => {
          seqSteps[rIdx][s] = seqSteps[rIdx][s] ? 0 : 1;
          b.classList.toggle("on", !!seqSteps[rIdx][s]);
        });
        stepsWrap.appendChild(b);
      }
      line.appendChild(stepsWrap);
      elSeqGrid.appendChild(line);
    });
  }

  // ---------- Stop All Audio ----------
  function stopAllAudio(silenceTrack) {
    stopSeq();
    if (silenceTrack) stopTrack(false);
    activeAllNodes.forEach((n) => {
      try { n.stop(0); n.disconnect(); } catch (_) {}
    });
    activeAllNodes.clear();
    activeVoices.forEach((set) => set.clear());
  }

  // ---------- Pad Grid & Inspector Rendering ----------
  function renderPadGrid() {
    if (!elPadGrid) return;
    elPadGrid.innerHTML = "";
    banks[currentBank].forEach((pad, idx) => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "drum-pad ws-pad" + (idx === selectedPadIdx ? " selected" : "") + (!pad.buffer && !pad.synth ? " empty" : "");
      btn.setAttribute("data-pad-idx", String(idx));
      btn.style.setProperty("--pad-color", pad.color);

      const code = document.createElement("span");
      code.className = "pad-code";
      code.textContent = `${pad.code} • ${pad.buffer ? "AUDIO" : pad.sub}`;

      const key = document.createElement("span");
      key.className = "pad-key";
      key.textContent = pad.key.toUpperCase();

      const name = document.createElement("span");
      name.className = "pad-name";
      name.textContent = pad.name;

      btn.append(code, key, name);
      btn.addEventListener("pointerdown", (e) => {
        e.preventDefault();
        selectPad(idx);
        triggerPad(currentBank, idx, true);
      });
      elPadGrid.appendChild(btn);
    });
  }

  function selectPad(idx) {
    selectedPadIdx = Math.max(0, Math.min(15, idx));
    elPadGrid?.querySelectorAll(".ws-pad").forEach((b, i) => b.classList.toggle("selected", i === selectedPadIdx));
    const pad = getSelectedPad();
    if (elSelPadName) elSelPadName.textContent = `${pad.code} • ${pad.name}`;
    if (elSelPadType) elSelPadType.textContent = pad.buffer ? `Arquivo: ${pad.fileName} (${pad.buffer.duration.toFixed(2)}s)` : (pad.synth ? "Kit de Fábrica (Sintetizado)" : "Pad vazio — carregue um áudio");
    if (elPadVol) elPadVol.value = String(pad.volume);
    if (elPadVolVal) elPadVolVal.textContent = `${Math.round(pad.volume * 100)}%`;
    if (elPadPitch) elPadPitch.value = String(pad.pitch);
    if (elPadPitchVal) elPadPitchVal.textContent = `${pad.pitch > 0 ? "+" : ""}${pad.pitch} st`;
    if (elPadStart) elPadStart.value = String(Math.round(pad.trimStart * 100));
    if (elPadEnd) elPadEnd.value = String(Math.round(pad.trimEnd * 100));
    if (elPadLoop) elPadLoop.checked = !!pad.loop;
    if (elPadCut) elPadCut.checked = !!pad.cut;
    drawWaveform();
  }

  function drawWaveform() {
    if (!elWaveCanvas) return;
    const ctx = elWaveCanvas.getContext("2d");
    const w = elWaveCanvas.width;
    const h = elWaveCanvas.height;
    ctx.clearRect(0, 0, w, h);
    ctx.fillStyle = "#060b14";
    ctx.fillRect(0, 0, w, h);

    const pad = getSelectedPad();
    if (pad.buffer) {
      const data = pad.buffer.getChannelData(0);
      const step = Math.max(1, Math.floor(data.length / w));
      const startX = Math.floor(pad.trimStart * w);
      const endX = Math.floor(pad.trimEnd * w);

      ctx.fillStyle = "rgba(0, 229, 255, 0.14)";
      ctx.fillRect(startX, 0, Math.max(2, endX - startX), h);

      ctx.strokeStyle = pad.color || "#00e5ff";
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      for (let x = 0; x < w; x++) {
        let min = 1, max = -1;
        for (let i = 0; i < step; i++) {
          const val = data[x * step + i] || 0;
          if (val < min) min = val;
          if (val > max) max = val;
        }
        ctx.moveTo(x, (1 + min) * (h / 2));
        ctx.lineTo(x, (1 + max) * (h / 2));
      }
      ctx.stroke();

      ctx.strokeStyle = "#ffb300";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(startX, 0); ctx.lineTo(startX, h);
      ctx.moveTo(endX, 0); ctx.lineTo(endX, h);
      ctx.stroke();
    } else if (analyser && state.phase === "ACTIVE") {
      const arr = new Uint8Array(analyser.frequencyBinCount);
      analyser.getByteTimeDomainData(arr);
      ctx.strokeStyle = "#00e5ff";
      ctx.lineWidth = 2;
      ctx.beginPath();
      for (let i = 0; i < arr.length; i++) {
        const x = (i / (arr.length - 1)) * w;
        const y = (arr[i] / 255) * h;
        if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
      }
      ctx.stroke();
    } else {
      ctx.strokeStyle = "rgba(148,179,219,0.28)";
      ctx.beginPath(); ctx.moveTo(0, h / 2); ctx.lineTo(w, h / 2); ctx.stroke();
      ctx.fillStyle = "rgba(162,177,201,0.75)";
      ctx.font = "12px Inter, sans-serif";
      ctx.textAlign = "center";
      ctx.fillText(pad.synth ? "Som de fábrica — carregue um áudio do celular para ver a onda" : "Carregue um sample do celular (MP3 / WAV / OGG / M4A)", w / 2, h / 2 - 8);
    }
  }

  let rafId = null;
  function visualLoop() {
    if (state.phase === "ACTIVE") {
      if (!getSelectedPad().buffer) drawWaveform();
      if (trackPlaying) updateTrackTimeUI();
    }
    rafId = requestAnimationFrame(visualLoop);
  }
  rafId = requestAnimationFrame(visualLoop);

  // ---------- File Loading (100% local via Web Audio decodeAudioData) ----------
  async function loadAudioFilesIntoPads(fileList, startAtSelected) {
    const ctx = ensureAudio();
    if (!ctx) {
      showDemoToast("Seu navegador não suporta reprodução de áudio.");
      return;
    }
    const files = Array.from(fileList || []).filter((f) => f && f.size > 0);
    if (!files.length) return;
    let loaded = 0;
    let idx = startAtSelected ? selectedPadIdx : 0;
    if (!startAtSelected && currentBank === "B") {
      const firstEmpty = banks.B.findIndex((p) => !p.buffer);
      if (firstEmpty >= 0) idx = firstEmpty;
    }
    for (const file of files) {
      if (idx >= 16) break;
      try {
        const ab = await file.arrayBuffer();
        const decoded = await ctx.decodeAudioData(ab.slice(0));
        const pad = banks[currentBank][idx];
        pad.buffer = decoded;
        pad.synth = null;
        pad.fileName = file.name;
        pad.name = file.name.replace(/\.[^.]+$/, "").slice(0, 14).toUpperCase();
        pad.sub = `${decoded.duration.toFixed(1)}s`;
        pad.trimStart = 0;
        pad.trimEnd = 1;
        loaded++;
        idx++;
      } catch (_) {
        showDemoToast(`Formato não suportado: ${file.name}`);
      }
    }
    renderPadGrid();
    selectPad(Math.max(0, Math.min(15, idx - 1)));
    if (loaded > 0) showDemoToast(`${loaded} áudio(s) carregado(s) no Banco ${currentBank}!`);
  }

  async function loadBackingTrack(file) {
    if (!file) return;
    const ctx = ensureAudio();
    if (!ctx) return;
    try {
      stopTrack(true);
      const ab = await file.arrayBuffer();
      trackBuffer = await ctx.decodeAudioData(ab.slice(0));
      trackOffsetSec = 0;
      if (elTrackName) elTrackName.textContent = `${file.name} (${formatMMSS(trackBuffer.duration)})`;
      updateTrackTimeUI();
      showDemoToast("Faixa carregada! Toque em 'Tocar Faixa'.");
    } catch (_) {
      showDemoToast("Não foi possível ler essa faixa de áudio.");
    }
  }

  // ---------- Trial Timer Loop ----------
  function renderTimerUI() {
    const durations = getDurations();
    const lockCheck = isGloballyLocked();
    if (elClientId) elClientId.textContent = state.clientId;
    if (elLockClientId) elLockClientId.textContent = state.clientId;

    if (elLockPlayBtn) elLockPlayBtn.href = siteDownloads.playStoreUrl || "#download";
    const extFirst = Array.isArray(siteDownloads.extraLinks) && siteDownloads.extraLinks[0]?.url
      ? siteDownloads.extraLinks[0]
      : null;
    if (elLockExtBtn) {
      if (extFirst) {
        elLockExtBtn.href = extFirst.url;
        elLockExtBtn.textContent = `⬇ ${extFirst.label || "Download Externo"}`;
      } else {
        elLockExtBtn.href = siteDownloads.directApkUrl || "#download";
        elLockExtBtn.textContent = "⬇ Baixar APK Oficial";
      }
    }
    if (elLockWaBtn) {
      const digits = String(siteContacts.whatsappNumber || "").replace(/\D/g, "");
      const msg = `Olá! Meu ID da Demo Web do LP Beatstation Studio é ${state.clientId}.`;
      if (digits) {
        elLockWaBtn.href = `https://wa.me/${digits}?text=${encodeURIComponent(msg)}`;
        elLockWaBtn.style.display = "inline-flex";
      } else if (siteContacts.whatsappUrl) {
        elLockWaBtn.href = siteContacts.whatsappUrl;
        elLockWaBtn.style.display = "inline-flex";
      } else {
        elLockWaBtn.style.display = "none";
      }
    }

    // Global Admin Lock / Client Lock
    if (lockCheck.locked) {
      if (elPhaseBadge) { elPhaseBadge.textContent = "DEMO BLOQUEADA"; elPhaseBadge.className = "ws-phase-badge locked"; }
      if (elTimer) elTimer.textContent = "00:00";
      if (elAttemptDots) elAttemptDots.textContent = lockCheck.reason === "CLIENT_LOCKED" ? "Bloqueado pelo ID" : "Desativada pelo Admin";
      if (elStartBtn) { elStartBtn.textContent = "🔒 Indisponível"; elStartBtn.disabled = true; }
      showOverlay("🔒", lockCheck.reason === "CLIENT_LOCKED" ? "Acesso Bloqueado para seu ID" : "Demo Web Temporariamente Travada", lockCheck.msg, "", false);
      return;
    }

    const attemptNum = Math.min(3, state.attemptIndex + 1);
    const attemptMin = Math.round((durations[state.attemptIndex] || 300) / 60);

    if (state.phase === "READY") {
      if (elPhaseBadge) { elPhaseBadge.textContent = `PRONTO • TENTATIVA ${attemptNum}/3`; elPhaseBadge.className = "ws-phase-badge ready"; }
      if (elTimer) elTimer.textContent = formatMMSS(state.remainingSec);
      if (elAttemptDots) elAttemptDots.textContent = `1ª: 15m • 2ª: 10m • 3ª: 5m (Atual: ${attemptMin}m)`;
      if (elStartBtn) { elStartBtn.textContent = `▶ Iniciar Tentativa ${attemptNum} (${attemptMin} min)`; elStartBtn.disabled = false; }
      showOverlay("🎛️", `Teste Real no Navegador — Tentativa ${attemptNum}/3`, `Você tem ${attemptMin} minutos nesta tentativa para tocar os 16 pads, carregar seus samples e faixas reais do celular. Ao terminar, aguarde 15 min para a próxima.`, formatMMSS(state.remainingSec), true);
    } else if (state.phase === "ACTIVE") {
      if (elPhaseBadge) { elPhaseBadge.textContent = `AO VIVO • TENTATIVA ${attemptNum}/3`; elPhaseBadge.className = "ws-phase-badge active"; }
      if (elTimer) elTimer.textContent = formatMMSS(state.remainingSec);
      if (elAttemptDots) elAttemptDots.textContent = `Tempo restante (${attemptNum}/3)`;
      if (elStartBtn) { elStartBtn.textContent = "⏸ Pausar Sessão"; elStartBtn.disabled = false; }
      hideOverlay();
    } else if (state.phase === "COOLDOWN") {
      const waitLeft = Math.max(0, Math.ceil((state.cooldownEndsAtMs - Date.now()) / 1000));
      const nextMin = Math.round((durations[state.attemptIndex] || 300) / 60);
      if (elPhaseBadge) { elPhaseBadge.textContent = "AGUARDANDO LIBERAÇÃO"; elPhaseBadge.className = "ws-phase-badge cooldown"; }
      if (elTimer) elTimer.textContent = formatMMSS(waitLeft);
      if (elAttemptDots) elAttemptDots.textContent = `Próxima: ${nextMin} min (Tentativa ${attemptNum}/3)`;
      if (elStartBtn) { elStartBtn.textContent = `⏳ Aguarde ${formatMMSS(waitLeft)}`; elStartBtn.disabled = true; }
      showOverlay("⏳", "Intervalo de 15 Minutos", `Sua tentativa anterior terminou! A próxima tentativa (${attemptNum}/3 — ${nextMin} minutos) será liberada automaticamente quando o contador zerar.`, formatMMSS(waitLeft), false);
    } else {
      if (elPhaseBadge) { elPhaseBadge.textContent = "3 TENTATIVAS ENCERRADAS"; elPhaseBadge.className = "ws-phase-badge locked"; }
      if (elTimer) elTimer.textContent = "00:00";
      if (elAttemptDots) elAttemptDots.textContent = "Tentativas 15m, 10m e 5m esgotadas";
      if (elStartBtn) { elStartBtn.textContent = "🔒 Teste Encerrado"; elStartBtn.disabled = true; }
      showOverlay("⛔", "Suas 3 Tentativas Gratuitas Terminaram", "Você usou as 3 sessões de teste no navegador (15m + 10m + 5m). Baixe o LP Beatstation Studio completo ou envie seu ID para o suporte.", "00:00", false);
    }
  }

  function showOverlay(icon, title, msg, timerText, showStartBtn) {
    if (!elLockOverlay) return;
    elLockOverlay.classList.add("open");
    if (elLockIcon) elLockIcon.textContent = icon;
    if (elLockTitle) elLockTitle.textContent = title;
    if (elLockMsg) elLockMsg.textContent = msg;
    if (elLockTimer) {
      elLockTimer.textContent = timerText;
      elLockTimer.style.display = timerText ? "block" : "none";
    }
    if (elLockActionBtn) {
      elLockActionBtn.style.display = showStartBtn ? "inline-flex" : "none";
      const num = Math.min(3, state.attemptIndex + 1);
      const mins = Math.round((getDurations()[state.attemptIndex] || 300) / 60);
      elLockActionBtn.textContent = `▶ Começar Agora (${mins} min — Tentativa ${num}/3)`;
    }
  }

  function hideOverlay() {
    elLockOverlay?.classList.remove("open");
  }

  function startSession() {
    if (isGloballyLocked().locked) { renderTimerUI(); return; }
    if (state.phase === "ACTIVE") {
      // Pause keeps remainingSec accurately
      stopAllAudio(true);
      state.phase = "READY";
      state.lastTickAtMs = 0;
      saveState();
      renderTimerUI();
      return;
    }
    if (state.phase !== "READY") { renderTimerUI(); return; }
    ensureAudio();
    state.phase = "ACTIVE";
    state.lastTickAtMs = Date.now();
    saveState();
    renderTimerUI();
  }

  function tickTrialTimer() {
    const now = Date.now();
    if (isGloballyLocked().locked) {
      if (state.phase === "ACTIVE") {
        stopAllAudio(true);
        state.phase = "READY";
        saveState();
      }
      renderTimerUI();
      return;
    }

    if (state.phase === "ACTIVE") {
      const elapsedSec = state.lastTickAtMs > 0 ? Math.min(5, (now - state.lastTickAtMs) / 1000) : 1;
      state.lastTickAtMs = now;
      state.remainingSec = Math.max(0, state.remainingSec - elapsedSec);
      if (state.remainingSec <= 0) {
        stopAllAudio(true);
        const durations = getDurations();
        if (state.attemptIndex >= 2) {
          state.phase = "EXHAUSTED";
          state.remainingSec = 0;
          state.cooldownEndsAtMs = 0;
          showDemoToast("Suas 3 tentativas gratuitas chegaram ao fim!");
        } else {
          state.attemptIndex += 1;
          state.phase = "COOLDOWN";
          state.remainingSec = durations[state.attemptIndex];
          state.cooldownEndsAtMs = now + getCooldownSec() * 1000;
          showDemoToast(`Tempo esgotado! Aguarde ${Math.round(getCooldownSec() / 60)} min para a tentativa ${state.attemptIndex + 1}/3.`);
        }
      }
      saveState();
      renderTimerUI();
    } else if (state.phase === "COOLDOWN") {
      if (now >= state.cooldownEndsAtMs) {
        const durations = getDurations();
        state.phase = "READY";
        state.remainingSec = durations[state.attemptIndex] || 300;
        state.cooldownEndsAtMs = 0;
        saveState();
        showDemoToast(`Tentativa ${state.attemptIndex + 1}/3 liberada!`);
      }
      renderTimerUI();
    }
  }

  setInterval(tickTrialTimer, 1000);

  // ---------- Event Wiring ----------
  elStartBtn?.addEventListener("click", startSession);
  elLockActionBtn?.addEventListener("click", startSession);
  elStopAllBtn?.addEventListener("click", () => { stopAllAudio(true); showDemoToast("Todo o áudio foi parado."); });

  async function copyClientId() {
    try {
      await navigator.clipboard.writeText(state.clientId);
      showDemoToast(`ID copiado: ${state.clientId}`);
    } catch (_) {
      showDemoToast(`Seu ID: ${state.clientId}`);
    }
  }
  elCopyIdBtn?.addEventListener("click", copyClientId);
  elLockCopyIdBtn?.addEventListener("click", copyClientId);

  elFullscreenBtn?.addEventListener("click", () => {
    root.classList.toggle("fullscreen");
    if (elFullscreenBtn) {
      elFullscreenBtn.textContent = root.classList.contains("fullscreen") ? "✕ Sair Tela Cheia" : "⛶ Tela Cheia";
    }
  });

  elBankABtn?.addEventListener("click", () => {
    currentBank = "A";
    elBankABtn.classList.add("active");
    elBankBBtn?.classList.remove("active");
    renderPadGrid();
    selectPad(0);
  });
  elBankBBtn?.addEventListener("click", () => {
    currentBank = "B";
    elBankBBtn.classList.add("active");
    elBankABtn?.classList.remove("active");
    renderPadGrid();
    selectPad(0);
  });

  elLoadSamplesBtn?.addEventListener("click", () => elLoadSamplesInput?.click());
  elLoadSamplesInput?.addEventListener("change", (e) => {
    loadAudioFilesIntoPads(e.target.files, false);
    e.target.value = "";
  });
  elReplacePadBtn?.addEventListener("click", () => elReplacePadInput?.click());
  elReplacePadInput?.addEventListener("change", (e) => {
    loadAudioFilesIntoPads(e.target.files, true);
    e.target.value = "";
  });
  elClearPadBtn?.addEventListener("click", () => {
    const pad = getSelectedPad();
    stopPadVoices(pad.id);
    if (currentBank === "A") {
      banks.A[selectedPadIdx] = createPad("A", selectedPadIdx, FACTORY_BANK_A[selectedPadIdx]);
    } else {
      banks.B[selectedPadIdx] = createPad("B", selectedPadIdx, {
        name: `SAMPLE ${String(selectedPadIdx + 1).padStart(2, "0")}`,
        sub: "VAZIO",
        color: ["#00e5ff", "#e040fb", "#ffb300", "#00e676"][selectedPadIdx % 4]
      });
    }
    renderPadGrid();
    selectPad(selectedPadIdx);
  });

  elPadVol?.addEventListener("input", () => {
    const pad = getSelectedPad();
    pad.volume = parseFloat(elPadVol.value);
    if (elPadVolVal) elPadVolVal.textContent = `${Math.round(pad.volume * 100)}%`;
  });
  elPadPitch?.addEventListener("input", () => {
    const pad = getSelectedPad();
    pad.pitch = parseInt(elPadPitch.value, 10);
    if (elPadPitchVal) elPadPitchVal.textContent = `${pad.pitch > 0 ? "+" : ""}${pad.pitch} st`;
  });
  elPadStart?.addEventListener("input", () => {
    const pad = getSelectedPad();
    const s = Math.min(parseInt(elPadStart.value, 10), parseInt(elPadEnd.value, 10) - 2);
    pad.trimStart = Math.max(0, s / 100);
    elPadStart.value = String(Math.round(pad.trimStart * 100));
    drawWaveform();
  });
  elPadEnd?.addEventListener("input", () => {
    const pad = getSelectedPad();
    const e = Math.max(parseInt(elPadEnd.value, 10), parseInt(elPadStart.value, 10) + 2);
    pad.trimEnd = Math.min(1, e / 100);
    elPadEnd.value = String(Math.round(pad.trimEnd * 100));
    drawWaveform();
  });
  elPadLoop?.addEventListener("change", () => { getSelectedPad().loop = elPadLoop.checked; });
  elPadCut?.addEventListener("change", () => { getSelectedPad().cut = elPadCut.checked; });

  elTrackLoadBtn?.addEventListener("click", () => elTrackInput?.click());
  elTrackInput?.addEventListener("change", (e) => {
    const f = e.target.files?.[0];
    if (f) loadBackingTrack(f);
    e.target.value = "";
  });
  elTrackPlayBtn?.addEventListener("click", () => {
    if (trackPlaying) stopTrack(false); else startTrack();
  });
  elTrackStopBtn?.addEventListener("click", () => stopTrack(true));
  elTrackSeek?.addEventListener("input", () => {
    if (!trackBuffer) return;
    trackOffsetSec = (parseInt(elTrackSeek.value, 10) / 1000) * trackBuffer.duration;
    if (trackPlaying) startTrack(); else updateTrackTimeUI();
  });
  elTrackVol?.addEventListener("input", () => {
    if (trackGainNode) trackGainNode.gain.value = parseFloat(elTrackVol.value);
  });
  elTrackRate?.addEventListener("input", () => {
    const r = parseFloat(elTrackRate.value);
    if (elTrackRateVal) elTrackRateVal.textContent = `${r.toFixed(2)}×`;
    if (trackSource) trackSource.playbackRate.value = r;
  });

  elSeqPlayBtn?.addEventListener("click", startSeq);
  elSeqClearBtn?.addEventListener("click", () => {
    seqSteps.forEach((r) => r.fill(0));
    renderSeqGrid();
  });
  elSeqBpm?.addEventListener("input", () => {
    const v = parseInt(elSeqBpm.value, 10);
    if (elSeqBpmVal) elSeqBpmVal.textContent = `${v} BPM`;
    if (seqTimer) { stopSeq(); startSeq(); }
  });
  elSeqTapBtn?.addEventListener("click", () => {
    const now = performance.now();
    if (tapTimes.length && now - tapTimes[tapTimes.length - 1] > 2000) tapTimes = [];
    tapTimes.push(now);
    if (tapTimes.length >= 2) {
      const diffs = [];
      for (let i = 1; i < tapTimes.length; i++) diffs.push(tapTimes[i] - tapTimes[i - 1]);
      const avg = diffs.reduce((a, b) => a + b, 0) / diffs.length;
      const bpm = Math.max(60, Math.min(200, Math.round(60000 / avg)));
      if (elSeqBpm) elSeqBpm.value = String(bpm);
      if (elSeqBpmVal) elSeqBpmVal.textContent = `${bpm} BPM`;
    }
    if (tapTimes.length > 5) tapTimes.shift();
  });

  elMasterVol?.addEventListener("input", () => {
    if (masterGain) masterGain.gain.value = parseFloat(elMasterVol.value);
  });
  elMasterFilter?.addEventListener("input", () => {
    if (masterFilter) masterFilter.frequency.value = parseFloat(elMasterFilter.value);
  });

  window.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && root.classList.contains("fullscreen")) {
      root.classList.remove("fullscreen");
      if (elFullscreenBtn) elFullscreenBtn.textContent = "⛶ Tela Cheia";
      return;
    }
    if (e.repeat || ["INPUT", "TEXTAREA", "SELECT"].includes(document.activeElement?.tagName)) return;
    if (state.phase !== "ACTIVE") return;
    const idx = PAD_KEYS.indexOf(e.key.toLowerCase());
    if (idx >= 0) triggerPad(currentBank, idx, true);
  });

  // Stop audio cleanly when leaving/hiding tab
  window.addEventListener("beforeunload", () => {
    if (state.phase === "ACTIVE") {
      state.phase = "READY";
      saveState();
    }
    stopAllAudio(true);
  });

  // ---------- Remote Hook called by app.js on config load/poll ----------
  window.LP_WEB_DEMO_CONTROLLER = {
    applyConfig(cfg) {
      if (!cfg) return;
      if (cfg.webDemo && typeof cfg.webDemo === "object") {
        remoteCfg = { ...remoteCfg, ...cfg.webDemo };
      }
      if (cfg.downloads) siteDownloads = cfg.downloads;
      if (cfg.contacts) siteContacts = cfg.contacts;
      applyRemoteRules();
      renderTimerUI();
    },
    stopAll() {
      stopAllAudio(true);
    },
    getClientId() {
      return state.clientId;
    }
  };

  // ---------- Initial Render ----------
  renderPadGrid();
  renderSeqGrid();
  selectPad(0);
  renderTimerUI();
})();
