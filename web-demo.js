/**
 * LP Beatstation Studio — Clone Hardware 1:1 no Navegador (Web Audio API 48kHz-friendly)
 * - Mesma estética, ordem MPC dos 16 pads (A13..A16 / A01..A04), 6 abas e 3 touch strips do APK real.
 * - Botão ✕ SAIR fixo (nunca sai da tela) + interceptação do botão Voltar do Android (history.pushState/popstate).
 * - Contagem da Demo só inicia quando o visitante clicar em Iniciar Teste ou tocar em um pad/play/tecla.
 * - Auto-DPI com visualViewport + safe-area + rotação paisagem automática em todos os dispositivos.
 * - Funções completas: 8 Bancos (128 pads), Layouts 4x4 MAX / 4x4 / 8x2, 3D X/Y, Deslize, Pitch 16, Latch,
 *   Pad Edit (Trocar/Copiar/Colar/Renomear/Cor), Sequenciador 4 padrões + Swing + Presets, Waveform Chopper Zoom 64×
 *   (Reverse/Normalize/Pan/Choke/Gate), Mixer 4 canais + VU real + Solo/Mute + Air FX + Reverb/Delay/Drive + Synth 808,
 *   Backing Track Deck, Gravador Master ao vivo com download, Perform XYFX 6 modos + DJ Macros e Undo/Redo.
 */
(function () {
  "use strict";

  const overlay = document.getElementById("mpxOverlay");
  const chassis = document.getElementById("mpxChassis");
  if (!overlay || !chassis) return;

  const $ = (id) => document.getElementById(id);

  // ---------- Constants & Storage ----------
  const STORAGE_KEY = "lp_web_demo_state_v2";
  const DEFAULT_DURATIONS = [900, 600, 300]; // 15m, 10m, 5m
  const DEFAULT_COOLDOWN = 900; // 15m wait
  const BANKS = ["A", "B", "C", "D", "E", "F", "G", "H"];
  const LAYOUTS = ["layout-4x4max", "layout-4x4", "layout-8x2"];
  const LAYOUT_LABELS = ["PAD: 4×4 MAX", "PAD: 4×4", "PAD: 8×2"];
  // MPC exact order: top row A13..A16, bottom row A01..A04
  const MPC_RENDER_ORDER = [12, 13, 14, 15, 8, 9, 10, 11, 4, 5, 6, 7, 0, 1, 2, 3];

  const FACTORY_PADS = [
    { name: "BATTLE KICK",   note: "C5", color: "#FF1744", type: "kick",     loop: false, bars: [0.35,0.52,0.78,0.96,0.88,0.64,0.48,0.42,0.34,0.28,0.24,0.20], choke: 0 },
    { name: "GRAVE BOMMMM",  note: "C5", color: "#FF9800", type: "bass808",  loop: false, bars: [0.24,0.42,0.75,0.95,0.92,0.85,0.74,0.65,0.55,0.42,0.32,0.24], choke: 1 },
    { name: "GRAVE BOMMMM",  note: "C5", color: "#FF6D00", type: "sub",      loop: false, bars: [0.32,0.58,0.88,0.96,0.80,0.68,0.56,0.45,0.38,0.30,0.25,0.20], choke: 1 },
    { name: "BEAU LATA -",   note: "C5", color: "#FFD600", type: "perc",     loop: false, bars: [0.58,0.82,0.76,0.68,0.72,0.86,0.64,0.55,0.70,0.62,0.52,0.44], choke: 0 },
    { name: "BEAT - CATRA",  note: "C5", color: "#00E5FF", type: "beat1",    loop: false, bars: [0.76,0.62,0.88,0.54,0.84,0.66,0.90,0.58,0.78,0.60,0.72,0.48], choke: 2 },
    { name: "BEAT - CONFL",  note: "C5", color: "#00B8D4", type: "beat2",    loop: false, bars: [0.46,0.52,0.44,0.60,0.48,0.54,0.42,0.58,0.46,0.50,0.92,0.88], choke: 2 },
    { name: "BEAT - FAVEL",  note: "C5", color: "#E040FB", type: "snare",    loop: false, bars: [0.55,0.72,0.64,0.78,0.68,0.75,0.60,0.70,0.62,0.58,0.48,0.40], choke: 0 },
    { name: "WICKA SCRATCH", note: "C4", color: "#FF2DA6", type: "scratch",  loop: false, bars: [0.48,0.86,0.62,0.92,0.54,0.88,0.46,0.82,0.52,0.76,0.40,0.58], choke: 0 },
    { name: "BASE OLODUN",   note: "C5", color: "#76FF03", type: "olodun",   loop: false, bars: [0.42,0.48,0.44,0.52,0.46,0.50,0.42,0.48,0.92,0.88,0.95,0.82], choke: 2 },
    { name: "ATABAK MASCO",  note: "C5", color: "#00E676", type: "atabaque", loop: false, bars: [0.64,0.78,0.58,0.72,0.66,0.82,0.60,0.74,0.62,0.70,0.54,0.48], choke: 0 },
    { name: "BATIDINHA DE",  note: "C5", color: "#00E5FF", type: "hat",      loop: false, bars: [0.72,0.84,0.68,0.88,0.74,0.86,0.70,0.82,0.68,0.76,0.64,0.58], choke: 3 },
    { name: "BEAT - POUC",   note: "C5", color: "#2979FF", type: "rim",      loop: false, bars: [0.44,0.62,0.52,0.78,0.46,0.64,0.94,0.72,0.48,0.58,0.44,0.38], choke: 0 },
    { name: "2 BEAT BIRIM",  note: "C5", color: "#00E5FF", type: "clap",     loop: true,  bars: [0.62,0.74,0.68,0.78,0.64,0.72,0.66,0.76,0.60,0.70,0.58,0.52], choke: 0 },
    { name: "BASE - KITD",   note: "C5", color: "#FFD600", type: "chord",    loop: true,  bars: [0.80,0.66,0.84,0.72,0.88,0.70,0.82,0.68,0.78,0.64,0.74,0.60], choke: 0 },
    { name: "BATTLE BRASS",  note: "C3", color: "#E53935", type: "brass",    loop: false, bars: [0.40,0.56,0.68,0.74,0.70,0.64,0.58,0.52,0.46,0.42,0.36,0.30], choke: 0 },
    { name: "BEAT - AFIAD",  note: "C5", color: "#FF3D57", type: "riser",    loop: false, bars: [0.22,0.28,0.36,0.44,0.54,0.64,0.74,0.84,0.92,0.96,0.88,0.76], choke: 0 }
  ];

  const EXTRA_COLORS = ["#00E5FF","#FFD600","#E53935","#FF2DA6","#76FF03","#00E676","#2979FF","#FF9800","#E040FB","#FF1744","#00B8D4","#FF6D00","#00E5FF","#FFD600","#E53935","#9E7BFF"];

  const SEQ_DEFS = [
    { label: "KICK",   padIdx: 0,  color: "#FF1744" },
    { label: "808",    padIdx: 1,  color: "#FF9800" },
    { label: "SNARE",  padIdx: 6,  color: "#FFD600" },
    { label: "CLAP",   padIdx: 12, color: "#E040FB" },
    { label: "HI-HAT", padIdx: 10, color: "#00E5FF" },
    { label: "SYNTH",  padIdx: 13, color: "#00E676" }
  ];

  const PRESETS = {
    funk: [
      [1,0,0,1,0,0,1,0,1,0,0,1,0,0,1,0],
      [1,0,0,0,0,0,1,0,0,0,1,0,0,0,0,0],
      [0,0,0,0,1,0,0,0,0,0,0,0,1,0,0,0],
      [0,0,1,0,0,0,0,1,0,0,1,0,0,0,0,1],
      [1,0,1,0,1,0,1,0,1,0,1,0,1,0,1,1],
      [0,0,0,1,0,0,0,0,0,0,0,1,0,0,0,0]
    ],
    trap: [
      [1,0,0,0,0,0,0,1,0,0,1,0,0,0,0,0],
      [1,0,0,0,0,0,0,1,0,0,1,0,0,1,0,0],
      [0,0,0,0,1,0,0,0,0,0,0,0,1,0,0,0],
      [0,0,0,0,1,0,0,0,0,0,0,0,1,0,0,1],
      [1,1,1,1,1,0,1,1,1,1,1,1,1,1,0,1],
      [1,0,0,0,0,0,0,0,0,0,1,0,0,0,0,0]
    ],
    house: [
      [1,0,0,0,1,0,0,0,1,0,0,0,1,0,0,0],
      [0,0,1,0,0,0,1,0,0,0,1,0,0,0,1,0],
      [0,0,0,0,1,0,0,0,0,0,0,0,1,0,0,0],
      [0,0,0,0,1,0,0,0,0,0,0,0,1,0,0,0],
      [0,0,1,0,0,0,1,0,0,0,1,0,0,0,1,0],
      [1,0,0,1,0,0,1,0,0,1,0,0,1,0,0,0]
    ]
  };

  const patterns = [
    PRESETS.funk.map((r) => r.slice()),
    PRESETS.trap.map((r) => r.slice()),
    PRESETS.house.map((r) => r.slice()),
    Array.from({ length: 6 }, () => Array(16).fill(0))
  ];
  let currentPattern = 0;

  // ---------- Remote Config & Trial State Machine ----------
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

  function defaultState(existingId) {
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

  function loadState() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && typeof parsed.clientId === "string" && parsed.clientId.startsWith("LPW-")) {
          return { ...defaultState(parsed.clientId), ...parsed };
        }
      }
    } catch (_) {}
    return defaultState();
  }

  let state = loadState();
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
      state = { ...defaultState(state.clientId), remainingSec: durations[0], seenGlobalResetVersion: globalVer, seenOverrideVersion: state.seenOverrideVersion };
      stopAllAudio(true);
      saveState();
      showToast("Suas 3 tentativas foram resetadas pelo administrador!");
    }
    const ov = findClientOverride();
    if (ov) {
      const ovVer = parseInt(ov.resetVersion, 10) || 1;
      const action = String(ov.action || "").toUpperCase();
      if (action === "RESET" && ovVer > (state.seenOverrideVersion || 0)) {
        state = { ...defaultState(state.clientId), remainingSec: durations[0], seenGlobalResetVersion: globalVer, seenOverrideVersion: ovVer };
        stopAllAudio(true);
        saveState();
        showToast("Acesso demo resetado para o seu ID!");
      } else if (action === "ALLOW" && ovVer > (state.seenOverrideVersion || 0)) {
        if (state.phase === "COOLDOWN" || state.phase === "EXHAUSTED") {
          state.phase = "READY"; state.attemptIndex = 0; state.remainingSec = durations[0]; state.cooldownEndsAtMs = 0;
        }
        state.seenOverrideVersion = ovVer;
        saveState();
        showToast("Acesso demo liberado para o seu ID!");
      }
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

  // ---------- Toast & Format ----------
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

  // ---------- Audio DSP Graph (Web Audio API) ----------
  let audioCtx = null;
  let masterFilter = null;
  let masterDrive = null;
  let masterGain = null;
  let masterCompressor = null;
  let masterAnalyser = null;
  let masterAnalyserData = null;
  let delayNode = null;
  let delayFeedback = null;
  let delayWet = null;
  let reverbNode = null;
  let reverbWet = null;
  let recordDest = null;
  let mediaRecorder = null;
  let recChunks = [];
  let recBlobUrl = null;
  let isRecording = false;
  let isOverdub = false;

  const chNodes = []; // { gain, panner, analyser, data }
  const activeVoices = new Map();
  const trackAudio = new Audio();
  trackAudio.crossOrigin = "anonymous";
  let trackObjectUrl = null;
  let trackGainNode = null;
  let trackSourceNode = null;

  function makeDriveCurve(amount) {
    const k = amount * 60;
    const n = 256;
    const curve = new Float32Array(n);
    for (let i = 0; i < n; i++) {
      const x = (i * 2) / n - 1;
      curve[i] = k <= 0.01 ? x : ((3 + k) * x * 20 * (Math.PI / 180)) / (Math.PI + k * Math.abs(x));
    }
    return curve;
  }

  function makeReverbIR(ctx, seconds = 1.6, decay = 2.6) {
    const len = Math.floor(ctx.sampleRate * seconds);
    const buf = ctx.createBuffer(2, len, ctx.sampleRate);
    for (let c = 0; c < 2; c++) {
      const d = buf.getChannelData(c);
      for (let i = 0; i < len; i++) {
        d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, decay);
      }
    }
    return buf;
  }

  function ensureAudio() {
    if (!audioCtx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      audioCtx = new AC();

      masterFilter = audioCtx.createBiquadFilter();
      masterFilter.type = "lowpass";
      masterFilter.frequency.value = fxState.cutoff;
      masterFilter.Q.value = fxState.reso;

      masterDrive = audioCtx.createWaveShaper();
      masterDrive.curve = makeDriveCurve(fxState.drive);
      masterDrive.oversample = "2x";

      delayNode = audioCtx.createDelay(1.5);
      delayNode.delayTime.value = Math.min(1.2, (60 / bpm) * 0.75);
      delayFeedback = audioCtx.createGain();
      delayFeedback.gain.value = fxState.delayFb;
      delayWet = audioCtx.createGain();
      delayWet.gain.value = fxState.delayMix;

      reverbNode = audioCtx.createConvolver();
      reverbNode.buffer = makeReverbIR(audioCtx);
      reverbWet = audioCtx.createGain();
      reverbWet.gain.value = fxState.reverbMix;

      masterCompressor = audioCtx.createDynamicsCompressor();
      masterCompressor.threshold.value = -10;
      masterCompressor.ratio.value = 6;
      masterCompressor.attack.value = 0.004;
      masterCompressor.release.value = 0.14;

      masterGain = audioCtx.createGain();
      masterGain.gain.value = masterVol;

      masterAnalyser = audioCtx.createAnalyser();
      masterAnalyser.fftSize = 64;
      masterAnalyserData = new Uint8Array(masterAnalyser.frequencyBinCount);

      masterFilter.connect(masterDrive);
      masterDrive.connect(masterCompressor);

      masterDrive.connect(delayNode);
      delayNode.connect(delayFeedback);
      delayFeedback.connect(delayNode);
      delayNode.connect(delayWet);
      delayWet.connect(masterCompressor);

      masterDrive.connect(reverbNode);
      reverbNode.connect(reverbWet);
      reverbWet.connect(masterCompressor);

      masterCompressor.connect(masterGain);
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
        if (p) { g.connect(p); p.connect(an); }
        else { g.connect(an); }
        an.connect(masterFilter);
        chNodes[idx] = { gain: g, panner: p, analyser: an, data: new Uint8Array(an.frequencyBinCount) };
      });
    }
    if (audioCtx.state === "suspended") audioCtx.resume().catch(() => {});
    return audioCtx;
  }

  function createNoiseBuffer(ctx, duration = 0.6) {
    const len = Math.floor(ctx.sampleRate * duration);
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
    return buf;
  }

  function computeBarsFromBuffer(buffer) {
    if (!buffer) return [0.2,0.4,0.6,0.8,0.5,0.7,0.4,0.6,0.3,0.5,0.3,0.2];
    const ch = buffer.getChannelData(0);
    const seg = Math.max(1, Math.floor(ch.length / 12));
    const bars = [];
    for (let i = 0; i < 12; i++) {
      let peak = 0.08;
      const start = i * seg;
      const end = Math.min(ch.length, start + seg);
      const step = Math.max(1, Math.floor((end - start) / 60));
      for (let j = start; j < end; j += step) {
        const v = Math.abs(ch[j]);
        if (v > peak) peak = v;
      }
      bars.push(Math.min(0.98, Math.max(0.14, peak)));
    }
    return bars;
  }

  function clonePad(p) {
    return { ...p, bars: (p.bars || []).slice() };
  }

  // ---------- Studio State ----------
  let activeTab = "MAIN";
  let currentBank = 0;
  let selectedPadIndex = 0;
  let layoutIdx = 0;
  let bpm = 130;
  let tapTimes = [];
  let swingPct = 0;
  let masterVol = 1.0;
  let lightTheme = false;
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
  let rightDrawerOpen = false;
  let ledsEnabled = true;
  let noticeHidden = false;
  let metroEnabled = false;
  let isPlayingSeq = false;
  let seqStep = -1;
  let seqTimer = null;
  let repeatTimer = null;
  let macroTimer = null;
  let repeatDiv = 4;
  let stripPitchSemis = 0;
  let waveZoom = 1;
  let wavePan = 0;
  let xyFxMode = "lowpass";
  let xyHold = false;
  let synth808Oct = 2;
  let synth808Sub = true;
  let scaleMode = "auto";
  let loadedLibrary = [];
  let undoStack = [];
  let redoStack = [];
  let mutedPads = new Set();
  let pushedHistory = false;

  const fxState = {
    cutoff: 18000,
    reso: 0.7,
    delayMix: 0,
    delayFb: 0.32,
    reverbMix: 0.12,
    drive: 0
  };

  const mixerChannels = [
    { name: "DRUMS", gain: 0.95, pan: 0, mute: false, solo: false },
    { name: "BASS",  gain: 0.90, pan: 0, mute: false, solo: false },
    { name: "PERC",  gain: 0.85, pan: 0, mute: false, solo: false },
    { name: "SYNTH", gain: 0.80, pan: 0, mute: false, solo: false }
  ];

  function createFactoryBankA() {
    return Array.from({ length: 16 }, (_, pIdx) => {
      const fp = FACTORY_PADS[pIdx];
      return {
        name: fp.name,
        note: fp.note,
        color: fp.color,
        type: fp.type,
        buffer: null,
        bars: fp.bars.slice(),
        volume: 0.92,
        pitch: 0,
        pan: 0,
        trimStart: 0,
        trimEnd: 1,
        playMode: fp.loop ? "loop" : "oneshot",
        loop: fp.loop,
        choke: fp.choke
      };
    });
  }

  const banks = BANKS.map((_, bIdx) => {
    if (bIdx === 0) return createFactoryBankA();
    return Array.from({ length: 16 }, (_, pIdx) => ({
      name: "VAZIO",
      note: "C5",
      color: EXTRA_COLORS[pIdx],
      type: "empty",
      buffer: null,
      bars: [0.12,0.12,0.12,0.12,0.12,0.12,0.12,0.12,0.12,0.12,0.12,0.12],
      volume: 0.92,
      pitch: 0,
      pan: 0,
      trimStart: 0,
      trimEnd: 1,
      playMode: "oneshot",
      loop: false,
      choke: 0
    }));
  });

  function getPad(bIdx = currentBank, pIdx = selectedPadIndex) {
    return banks[bIdx][pIdx];
  }

  function pushUndo() {
    try {
      undoStack.push({
        bank: currentBank,
        pads: banks[currentBank].map(clonePad)
      });
      if (undoStack.length > 20) undoStack.shift();
      redoStack.length = 0;
    } catch (_) {}
  }

  function doUndo() {
    const snap = undoStack.pop();
    if (!snap) { showToast("Nada para desfazer."); return; }
    redoStack.push({ bank: snap.bank, pads: banks[snap.bank].map(clonePad) });
    banks[snap.bank] = snap.pads.map(clonePad);
    renderPadGrid();
    renderSampleEditor();
    showToast("Ação desfeita!");
  }

  function doRedo() {
    const snap = redoStack.pop();
    if (!snap) { showToast("Nada para refazer."); return; }
    undoStack.push({ bank: snap.bank, pads: banks[snap.bank].map(clonePad) });
    banks[snap.bank] = snap.pads.map(clonePad);
    renderPadGrid();
    renderSampleEditor();
    showToast("Ação refeita!");
  }

  function channelForPad(pIdx) {
    if (pIdx === 0 || pIdx === 6 || pIdx === 12) return 0; // DRUMS
    if (pIdx === 1 || pIdx === 2 || pIdx === 14) return 1; // BASS
    if (pIdx === 3 || pIdx === 8 || pIdx === 9 || pIdx === 10 || pIdx === 11) return 2; // PERC
    return 3; // SYNTH
  }

  function isChannelAudible(chIdx) {
    const anySolo = mixerChannels.some((c) => c.solo);
    if (anySolo) return mixerChannels[chIdx].solo && !mixerChannels[chIdx].mute;
    return !mixerChannels[chIdx].mute;
  }

  function stopPadVoice(key) {
    const v = activeVoices.get(key);
    if (v) {
      try { v.stop(); } catch (_) {}
      activeVoices.delete(key);
    }
  }

  function stopAllAudio(alsoStopTrack = true) {
    activeVoices.forEach((v) => { try { v.stop(); } catch (_) {} });
    activeVoices.clear();
    if (seqTimer) { clearTimeout(seqTimer); seqTimer = null; }
    if (repeatTimer) { clearInterval(repeatTimer); repeatTimer = null; }
    if (macroTimer) { clearInterval(macroTimer); macroTimer = null; }
    isPlayingSeq = false;
    seqStep = -1;
    if (alsoStopTrack) {
      try { trackAudio.pause(); } catch (_) {}
    }
    updateTransportUI();
    highlightSeqPlayhead(-1);
  }

  // Synth engine for Bank A factory pads
  function playFactorySynth(ctx, pad, dest, pitchOffsetSemis = 0, vel = 1) {
    const now = ctx.currentTime;
    const rate = Math.pow(2, (pad.pitch + pitchOffsetSemis) / 12);
    const vol = Math.max(0.01, Math.min(1.4, pad.volume * vel));
    const g = ctx.createGain();
    g.connect(dest);
    let stopFn = () => { try { g.disconnect(); } catch (_) {} };

    if (pad.type === "kick" || pad.type === "bass808" || pad.type === "sub") {
      const osc = ctx.createOscillator();
      osc.type = pad.type === "sub" ? "triangle" : "sine";
      const baseF = pad.type === "kick" ? 158 : pad.type === "bass808" ? 115 : 78;
      osc.frequency.setValueAtTime(baseF * rate, now);
      osc.frequency.exponentialRampToValueAtTime((pad.type === "kick" ? 42 : 34) * rate, now + (pad.type === "kick" ? 0.16 : 0.36));
      const dur = pad.type === "kick" ? 0.32 : 0.68;
      g.gain.setValueAtTime(vol * 0.95, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + dur);
      osc.connect(g);
      osc.start(now);
      osc.stop(now + dur + 0.04);
      stopFn = () => { try { osc.stop(); osc.disconnect(); } catch (_) {} };
    } else if (pad.type === "snare" || pad.type === "clap" || pad.type === "hat" || pad.type === "scratch") {
      const src = ctx.createBufferSource();
      src.buffer = createNoiseBuffer(ctx, pad.type === "hat" ? 0.12 : 0.28);
      src.playbackRate.value = Math.max(0.4, Math.min(2.2, rate));
      const f = ctx.createBiquadFilter();
      f.type = pad.type === "hat" ? "highpass" : "bandpass";
      f.frequency.value = (pad.type === "hat" ? 7200 : pad.type === "clap" ? 1600 : pad.type === "scratch" ? 2100 : 1200) * rate;
      f.Q.value = pad.type === "scratch" ? 4.5 : 1.2;
      const dur = pad.type === "hat" ? 0.09 : 0.22;
      g.gain.setValueAtTime(vol * 0.65, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + dur);
      src.connect(f); f.connect(g);
      src.start(now); src.stop(now + dur + 0.03);
      stopFn = () => { try { src.stop(); src.disconnect(); } catch (_) {} };
    } else if (pad.type === "atabaque" || pad.type === "perc" || pad.type === "olodun" || pad.type === "rim") {
      const osc = ctx.createOscillator();
      osc.type = pad.type === "rim" ? "square" : "triangle";
      const baseF = pad.type === "atabaque" ? 220 : pad.type === "olodun" ? 165 : pad.type === "rim" ? 520 : 310;
      osc.frequency.setValueAtTime(baseF * rate, now);
      osc.frequency.exponentialRampToValueAtTime(baseF * 0.45 * rate, now + 0.18);
      g.gain.setValueAtTime(vol * 0.72, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.22);
      osc.connect(g); osc.start(now); osc.stop(now + 0.25);
      stopFn = () => { try { osc.stop(); osc.disconnect(); } catch (_) {} };
    } else {
      const osc1 = ctx.createOscillator();
      const osc2 = ctx.createOscillator();
      osc1.type = pad.type === "brass" || pad.type === "riser" ? "sawtooth" : "triangle";
      osc2.type = "sawtooth";
      const baseF = pad.type === "brass" ? 196 : pad.type === "riser" ? 260 : 220;
      osc1.frequency.setValueAtTime(baseF * rate, now);
      osc2.frequency.setValueAtTime(baseF * 1.25 * rate, now);
      if (pad.type === "riser") {
        osc1.frequency.exponentialRampToValueAtTime(baseF * 2.4 * rate, now + 0.45);
        osc2.frequency.exponentialRampToValueAtTime(baseF * 3.0 * rate, now + 0.45);
      }
      const f = ctx.createBiquadFilter();
      f.type = "lowpass";
      f.frequency.setValueAtTime(pad.type === "brass" ? 1400 : 2400, now);
      const dur = pad.type === "riser" ? 0.52 : 0.36;
      g.gain.setValueAtTime(vol * 0.46, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + dur);
      osc1.connect(f); osc2.connect(f); f.connect(g);
      osc1.start(now); osc2.start(now);
      osc1.stop(now + dur + 0.04); osc2.stop(now + dur + 0.04);
      stopFn = () => { try { osc1.stop(); osc2.stop(); } catch (_) {} };
    }
    return { stop: stopFn };
  }

  function triggerPad(bIdx, pIdx, pitchOverrideSemis = 0, vel = 1, fromGesture = false) {
    if (fromGesture) {
      if (!ensureStartedByUserGesture()) return;
    } else if (!canMakeSound()) {
      return;
    }
    const padKey = `${bIdx}-${pIdx}`;
    if (mutedPads.has(padKey)) return;
    const chIdx = channelForPad(pIdx);
    if (!isChannelAudible(chIdx)) return;

    const ctx = ensureAudio();
    const chNode = chNodes[chIdx];
    if (!ctx || !chNode) return;
    const pad = banks[bIdx][pIdx];
    if (pad.type === "empty" && !pad.buffer) return;

    if (latchMode && activeVoices.has(padKey)) {
      stopPadVoice(padKey);
      return;
    }

    if (pad.choke > 0) {
      banks[bIdx].forEach((other, oi) => {
        if (other.choke === pad.choke) stopPadVoice(`${bIdx}-${oi}`);
      });
    }

    const flashEl = document.querySelector(`.mpx-pad[data-idx="${pIdx}"]`);
    if (flashEl && bIdx === currentBank) {
      flashEl.classList.add("hit");
      setTimeout(() => flashEl.classList.remove("hit"), 120);
    }

    const dest = chNode.gain;
    let outNode = dest;
    if (ctx.createStereoPanner && pad.pan) {
      const p = ctx.createStereoPanner();
      p.pan.value = pad.pan;
      p.connect(dest);
      outNode = p;
    }

    const totalPitch = pitchOverrideSemis + stripPitchSemis;
    if (pad.buffer) {
      const src = ctx.createBufferSource();
      src.buffer = pad.buffer;
      src.playbackRate.value = Math.pow(2, (pad.pitch + totalPitch) / 12);
      src.loop = pad.playMode === "loop" || latchMode || !!pad.loop;
      const startSec = pad.buffer.duration * Math.max(0, Math.min(0.95, pad.trimStart));
      const endSec = pad.buffer.duration * Math.max(pad.trimStart + 0.02, Math.min(1, pad.trimEnd));
      const dur = Math.max(0.04, endSec - startSec);
      if (src.loop) { src.loopStart = startSec; src.loopEnd = endSec; }
      const g = ctx.createGain();
      g.gain.value = pad.volume * vel;
      src.connect(g); g.connect(outNode);
      if (src.loop) src.start(0, startSec);
      else src.start(0, startSec, dur);
      const voice = { stop: () => { try { src.stop(); src.disconnect(); } catch (_) {} } };
      activeVoices.set(padKey, voice);
      src.onended = () => { if (activeVoices.get(padKey) === voice) activeVoices.delete(padKey); };
    } else {
      const voice = playFactorySynth(ctx, pad, outNode, totalPitch, vel);
      activeVoices.set(padKey, voice);
    }
  }

  function play808Note(midi) {
    if (!ensureStartedByUserGesture()) return;
    const ctx = ensureAudio();
    const chNode = chNodes[1];
    if (!ctx || !chNode) return;
    const now = ctx.currentTime;
    const freq = 440 * Math.pow(2, (midi - 69) / 12);
    const osc = ctx.createOscillator();
    osc.type = "sine";
    osc.frequency.setValueAtTime(freq * 1.4, now);
    osc.frequency.exponentialRampToValueAtTime(freq, now + 0.06);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.85, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.72);
    osc.connect(g);
    g.connect(chNode.gain);
    if (synth808Sub) {
      const sub = ctx.createOscillator();
      sub.type = "triangle";
      sub.frequency.value = freq * 0.5;
      const sg = ctx.createGain();
      sg.gain.setValueAtTime(0.32, now);
      sg.gain.exponentialRampToValueAtTime(0.001, now + 0.65);
      sub.connect(sg); sg.connect(chNode.gain);
      sub.start(now); sub.stop(now + 0.7);
    }
    osc.start(now); osc.stop(now + 0.75);
  }

  function playMetronomeClick(accent) {
    if (!metroEnabled || !canMakeSound()) return;
    const ctx = ensureAudio();
    if (!ctx || !masterFilter) return;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.frequency.value = accent ? 1480 : 980;
    g.gain.setValueAtTime(accent ? 0.22 : 0.12, ctx.currentTime);
    g.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.045);
    osc.connect(g); g.connect(masterFilter);
    osc.start(); osc.stop(ctx.currentTime + 0.05);
  }

  function scheduleNextStep() {
    if (!isPlayingSeq || !canMakeSound()) { stopAllAudio(true); return; }
    seqStep = (seqStep + 1) % 16;
    if (seqStep % 4 === 0) playMetronomeClick(seqStep === 0);
    const pat = patterns[currentPattern];
    SEQ_DEFS.forEach((def, rIdx) => {
      if (pat[rIdx] && pat[rIdx][seqStep]) triggerPad(0, def.padIdx, 0, 1, false);
    });
    highlightSeqPlayhead(seqStep);
    const baseMs = (60 / Math.max(60, Math.min(200, bpm)) / 4) * 1000;
    const swingFactor = (seqStep % 2 === 0 ? 1 + swingPct / 100 : 1 - swingPct / 100);
    seqTimer = setTimeout(scheduleNextStep, Math.max(35, baseMs * swingFactor));
  }

  function startSeq() {
    if (!ensureStartedByUserGesture()) return;
    if (seqTimer) clearTimeout(seqTimer);
    isPlayingSeq = true;
    seqStep = -1;
    updateTransportUI();
    scheduleNextStep();
  }

  function toggleSeq() {
    if (isPlayingSeq) {
      if (seqTimer) { clearTimeout(seqTimer); seqTimer = null; }
      isPlayingSeq = false; seqStep = -1;
      highlightSeqPlayhead(-1);
      updateTransportUI();
    } else {
      startSeq();
    }
  }

  // ---------- Live Recorder (MediaRecorder) ----------
  function toggleRecording(overdub = false) {
    if (!ensureStartedByUserGesture()) return;
    const ctx = ensureAudio();
    if (!ctx || !recordDest || !window.MediaRecorder) {
      showToast("Gravação ao vivo não suportada neste navegador.");
      return;
    }
    if (isRecording && mediaRecorder) {
      mediaRecorder.stop();
      isRecording = false;
      isOverdub = false;
      updateTransportUI();
      return;
    }
    try {
      recChunks = [];
      isOverdub = overdub;
      mediaRecorder = new MediaRecorder(recordDest.stream);
      mediaRecorder.ondataavailable = (e) => { if (e.data && e.data.size > 0) recChunks.push(e.data); };
      mediaRecorder.onstop = () => {
        if (recBlobUrl) URL.revokeObjectURL(recBlobUrl);
        const blob = new Blob(recChunks, { type: mediaRecorder.mimeType || "audio/webm" });
        recBlobUrl = URL.createObjectURL(blob);
        const dl = $("mpxDownloadRecBtn"); if (dl) dl.disabled = false;
        const st = $("mpxRecStatus"); if (st) st.textContent = `Gravação pronta (${Math.round(blob.size / 1024)} KB) — clique em Baixar!`;
        showToast("Gravação concluída! Baixe na aba FILES.");
      };
      mediaRecorder.start();
      isRecording = true;
      const st = $("mpxRecStatus"); if (st) st.textContent = overdub ? "OVERDUB gravando..." : "Gravando ao vivo...";
      updateTransportUI();
      showToast(overdub ? "OVERDUB ativado!" : "Gravando mix ao vivo!");
    } catch (_) {
      showToast("Não foi possível iniciar a gravação.");
    }
  }

  // ---------- Trial Timer (STRICT: ONLY COUNTS WHEN ACTIVE) ----------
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

  // ---------- Auto-DPI + Landscape Rotation + Back Button Interception ----------
  function applyAutoViewport() {
    const vw = window.visualViewport ? window.visualViewport.width : window.innerWidth;
    const vh = window.visualViewport ? window.visualViewport.height : window.innerHeight;
    overlay.style.setProperty("--vp-w", `${Math.round(vw)}px`);
    overlay.style.setProperty("--vp-h", `${Math.round(vh)}px`);
    if (scaleMode === "auto") {
      const minSide = Math.min(vw, vh);
      const autoScale = minSide < 380 ? 0.9 : minSide > 760 ? 1.06 : 1;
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
        }).catch(() => {});
      }
    } catch (_) {}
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
    if (!opts.fromHistory && pushedHistory) {
      pushedHistory = false;
      try { history.back(); } catch (_) {}
    } else if (opts.fromHistory) {
      pushedHistory = false;
    }
  }

  window.addEventListener("popstate", () => {
    if (overlay.classList.contains("open")) {
      closeStudio({ fromHistory: true });
    }
  });

  // ---------- Rendering ----------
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
        noticeText.textContent = `DEMO ATIVA — TENTATIVA ${state.attemptIndex + 1}/3 • TEMPO RESTANTE: ${timeText} • ID: ${state.clientId}`;
        if (noticeStart) noticeStart.style.display = "none";
      } else if (state.phase === "READY") {
        const mins = Math.round((getDurations()[state.attemptIndex] || 900) / 60);
        noticeText.textContent = `PRONTO PARA TESTAR (${mins}m) — O TEMPO SÓ INICIA AO CLICAR EM INICIAR OU NOS PADS! • ID: ${state.clientId}`;
        if (noticeStart) { noticeStart.style.display = "inline-flex"; noticeStart.textContent = `▶ INICIAR TESTE (${mins}m)`; }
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
    BANKS.forEach((letter, idx) => {
      const b = document.createElement("button");
      b.type = "button";
      b.className = `mpx-bank-btn${idx === currentBank ? " active" : ""}`;
      b.textContent = letter;
      b.addEventListener("click", () => {
        currentBank = idx;
        renderPadGrid();
        renderBanks();
        renderSampleEditor();
      });
      bar.appendChild(b);
    });
  }

  function renderModeBanner() {
    const banner = $("mpxModeBanner");
    const text = $("mpxModeText");
    const actions = $("mpxModeActions");
    if (!banner || !text || !actions) return;
    actions.innerHTML = "";
    if (padEditMode) {
      banner.classList.add("open");
      const label = `${BANKS[currentBank]}${String(selectedPadIndex + 1).padStart(2, "0")}`;
      text.textContent = swapSourceIdx !== null
        ? `TROCAR: toque em outro pad para trocar com ${BANKS[currentBank]}${String(swapSourceIdx + 1).padStart(2, "0")}`
        : `PAD EDIT [${label}]: toque em 2 pads para trocar ou use as ações →`;
      const mk = (lbl, cls, fn) => {
        const b = document.createElement("button");
        b.type = "button"; b.className = `mpx-chip ${cls}`; b.textContent = lbl;
        b.addEventListener("click", fn); actions.appendChild(b);
      };
      mk("COPIAR", "cyan", () => { clipboardPad = clonePad(getPad()); showToast(`Pad ${label} copiado!`); });
      mk("COLAR", "amber", () => {
        if (!clipboardPad) { showToast("Copie um pad antes."); return; }
        pushUndo(); banks[currentBank][selectedPadIndex] = clonePad(clipboardPad);
        renderPadGrid(); renderSampleEditor(); showToast(`Colado em ${label}!`);
      });
      mk("RENOMEAR", "", () => {
        const nn = prompt("Novo nome do pad:", getPad().name);
        if (nn !== null && nn.trim()) { pushUndo(); getPad().name = nn.trim().slice(0, 14).toUpperCase(); renderPadGrid(); renderSampleEditor(); }
      });
      mk("EDITAR SAMPLE", "violet", () => switchTab("SAMPLE"));
      mk("LIMPAR", "red-outline", () => {
        pushUndo(); const p = getPad(); p.name = "VAZIO"; p.type = "empty"; p.buffer = null;
        p.bars = [0.12,0.12,0.12,0.12,0.12,0.12,0.12,0.12,0.12,0.12,0.12,0.12];
        renderPadGrid(); renderSampleEditor();
      });
    } else if (trkMuteMode) {
      banner.classList.add("open");
      text.textContent = "TRK MUTE — Ligue/desligue canais:";
      mixerChannels.forEach((ch) => {
        const b = document.createElement("button");
        b.type = "button";
        b.className = `mpx-chip${ch.mute ? " red" : " cyan on"}`;
        b.textContent = `${ch.name}: ${ch.mute ? "MUTE" : "ON"}`;
        b.addEventListener("click", () => { ch.mute = !ch.mute; renderModeBanner(); renderMixer(); });
        actions.appendChild(b);
      });
    } else {
      banner.classList.remove("open");
    }
  }

  function renderPadGrid() {
    const grid = $("mpxPadGrid");
    if (!grid) return;
    grid.className = `mpx-pad-grid ${LAYOUTS[layoutIdx]}`;
    grid.innerHTML = "";
    const bankLetter = BANKS[currentBank];
    MPC_RENDER_ORDER.forEach((idx) => {
      const pad = banks[currentBank][idx];
      const padKey = `${currentBank}-${idx}`;
      const el = document.createElement("div");
      el.className = "mpx-pad";
      if (idx === selectedPadIndex) el.classList.add("selected");
      if (pad.type === "empty" && !pad.buffer) el.classList.add("empty");
      if (mutedPads.has(padKey)) el.classList.add("muted");
      if (padEditMode && swapSourceIdx === idx) el.classList.add("swap-src");
      el.dataset.idx = String(idx);
      el.style.setProperty("--pc", pad.color);

      const top = document.createElement("div");
      top.className = "mpx-pad-top";
      const code = document.createElement("span");
      code.className = "mpx-pad-code";
      code.textContent = `${bankLetter}${String(idx + 1).padStart(2, "0")}`;
      const right = document.createElement("span");
      right.className = "mpx-pad-meta";
      if (pad.playMode === "loop" || pad.loop) {
        const lp = document.createElement("span");
        lp.className = "mpx-pad-lp";
        lp.textContent = "LP ";
        right.appendChild(lp);
      }
      right.appendChild(document.createTextNode(pitch16Mode ? `${idx - 7 >= 0 ? "+" : ""}${idx - 7}` : (pad.note || "C5")));
      top.append(code, right);

      const wave = document.createElement("div");
      wave.className = "mpx-pad-wave";
      (pad.bars || []).forEach((h) => {
        const bar = document.createElement("i");
        bar.style.height = `${Math.round(Math.max(12, Math.min(96, h * 100)))}%`;
        wave.appendChild(bar);
      });

      const name = document.createElement("div");
      name.className = "mpx-pad-name";
      name.textContent = pad.name;

      el.append(top, wave, name);

      el.addEventListener("pointerdown", (e) => {
        e.preventDefault();
        if (padEditMode) {
          if (swapSourceIdx === null) {
            swapSourceIdx = idx; selectedPadIndex = idx;
          } else if (swapSourceIdx === idx) {
            swapSourceIdx = null;
          } else {
            pushUndo();
            const tmp = banks[currentBank][swapSourceIdx];
            banks[currentBank][swapSourceIdx] = banks[currentBank][idx];
            banks[currentBank][idx] = tmp;
            swapSourceIdx = null; selectedPadIndex = idx;
            showToast("Pads trocados!");
          }
          renderPadGrid(); renderModeBanner(); renderSampleEditor();
          return;
        }
        selectedPadIndex = idx;
        if (padMuteMode) {
          if (mutedPads.has(padKey)) mutedPads.delete(padKey);
          else mutedPads.add(padKey);
          renderPadGrid();
          return;
        }
        if (!selOnlyMode) {
          const r = el.getBoundingClientRect();
          const nx = Math.max(0, Math.min(1, (e.clientX - r.left) / Math.max(1, r.width)));
          const ny = Math.max(0, Math.min(1, (e.clientY - r.top) / Math.max(1, r.height)));
          const vel = pad3dMode ? 0.45 + (1 - ny) * 0.75 : 1;
          const pOff = (pitch16Mode ? idx - 7 : 0) + (pad3dMode ? Math.round((nx - 0.5) * 6) : 0);
          triggerPad(currentBank, idx, pOff, vel, true);
        }
        updatePadSelectionIndicators();
        renderSampleEditor();
      });

      el.addEventListener("pointerup", () => {
        if (pad.playMode === "gate" && !latchMode) stopPadVoice(padKey);
      });
      el.addEventListener("pointercancel", () => {
        if (pad.playMode === "gate" && !latchMode) stopPadVoice(padKey);
      });
      el.addEventListener("pointerenter", (e) => {
        if (slideEnabled && e.buttons > 0 && !padEditMode && !selOnlyMode && !padMuteMode) {
          selectedPadIndex = idx;
          triggerPad(currentBank, idx, pitch16Mode ? idx - 7 : 0, 1, true);
          updatePadSelectionIndicators();
        }
      });

      grid.appendChild(el);
    });
    updatePadSelectionIndicators();
  }

  function updatePadSelectionIndicators() {
    document.querySelectorAll(".mpx-pad").forEach((el) => {
      el.classList.toggle("selected", Number(el.dataset.idx) === selectedPadIndex);
    });
    const label = `[${BANKS[currentBank]}${String(selectedPadIndex + 1).padStart(2, "0")}]`;
    const stripLbl = $("mpxStripPadLabel"); if (stripLbl) stripLbl.textContent = label;
    const mixLbl = $("mpxDrawerPadTitle"); if (mixLbl) mixLbl.textContent = `${label} ${getPad().name}`;
  }

  function renderPatternBar() {
    const bar = $("mpxPatternBar");
    if (!bar) return;
    bar.innerHTML = "";
    for (let i = 0; i < 4; i++) {
      const b = document.createElement("button");
      b.type = "button";
      b.className = `mpx-chip${i === currentPattern ? " cyan on" : ""}`;
      b.textContent = `P${i + 1}`;
      b.addEventListener("click", () => { currentPattern = i; renderPatternBar(); renderSeqGrid(); });
      bar.appendChild(b);
    }
  }

  function renderSeqGrid() {
    renderPatternBar();
    const grid = $("mpxSeqGrid");
    if (!grid) return;
    grid.innerHTML = "";
    const pat = patterns[currentPattern];
    SEQ_DEFS.forEach((def, rIdx) => {
      const rEl = document.createElement("div");
      rEl.className = "mpx-seq-row";
      const lbl = document.createElement("span");
      lbl.className = "mpx-seq-label";
      lbl.style.color = def.color;
      lbl.textContent = def.label;
      const steps = document.createElement("div");
      steps.className = "mpx-seq-steps";
      for (let s = 0; s < 16; s++) {
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = `mpx-step${pat[rIdx][s] ? " on" : ""}${s % 4 === 0 ? " beat" : ""}`;
        btn.dataset.step = String(s);
        btn.style.setProperty("--sc", def.color);
        btn.addEventListener("click", () => {
          pat[rIdx][s] = pat[rIdx][s] ? 0 : 1;
          btn.classList.toggle("on", !!pat[rIdx][s]);
          if (pat[rIdx][s]) triggerPad(0, def.padIdx, 0, 1, true);
        });
        steps.appendChild(btn);
      }
      rEl.append(lbl, steps);
      grid.appendChild(rEl);
    });
  }

  function highlightSeqPlayhead(step) {
    document.querySelectorAll(".mpx-step").forEach((el) => {
      el.classList.toggle("playhead", Number(el.dataset.step) === step);
    });
  }

  // ---------- Sample Waveform Chopper (Zoom 1x..64x + Draggable Handles) ----------
  function getZoomWindow() {
    const span = 1 / waveZoom;
    const maxStart = Math.max(0, 1 - span);
    const start = maxStart * (wavePan / 100);
    return { start, end: start + span, span };
  }

  function renderSampleEditor() {
    const pad = getPad();
    const t = $("mpxSampleTitle"); if (t) t.textContent = `${BANKS[currentBank]}${String(selectedPadIndex + 1).padStart(2, "0")} • ${pad.name}`;
    const vEl = $("mpxSampleVol"); const vLbl = $("mpxSampleVolVal");
    if (vEl) vEl.value = String(pad.volume); if (vLbl) vLbl.textContent = `${Math.round(pad.volume * 100)}%`;
    const pEl = $("mpxSamplePitch"); const pLbl = $("mpxSamplePitchVal");
    if (pEl) pEl.value = String(pad.pitch); if (pLbl) pLbl.textContent = `${pad.pitch > 0 ? "+" : ""}${pad.pitch} st`;
    const panEl = $("mpxSamplePan"); const panLbl = $("mpxSamplePanVal");
    if (panEl) panEl.value = String(pad.pan || 0);
    if (panLbl) panLbl.textContent = Math.abs(pad.pan || 0) < 0.05 ? "C" : (pad.pan < 0 ? `L${Math.round(-pad.pan * 100)}` : `R${Math.round(pad.pan * 100)}`);
    const sEl = $("mpxSampleStart"); const sLbl = $("mpxSampleStartVal");
    if (sEl) sEl.value = String((pad.trimStart * 100).toFixed(1)); if (sLbl) sLbl.textContent = `${Math.round(pad.trimStart * 100)}%`;
    const eEl = $("mpxSampleEnd"); const eLbl = $("mpxSampleEndVal");
    if (eEl) eEl.value = String((pad.trimEnd * 100).toFixed(1)); if (eLbl) eLbl.textContent = `${Math.round(pad.trimEnd * 100)}%`;
    const pm = $("mpxSamplePlayMode"); if (pm) pm.value = pad.playMode || (pad.loop ? "loop" : "oneshot");
    const ck = $("mpxSampleChoke"); if (ck) ck.value = String(pad.choke || 0);
    const cl = $("mpxSampleColor"); if (cl && /^#[0-9a-f]{6}$/i.test(pad.color)) cl.value = pad.color;
    const zLbl = $("mpxWaveZoomLbl"); if (zLbl) zLbl.textContent = `ZOOM ${waveZoom}×`;
    document.querySelectorAll("#mpxZoomBar [data-zoom]").forEach((b) => {
      b.classList.toggle("on", Number(b.dataset.zoom) === waveZoom);
    });

    const c = $("mpxWaveCanvas");
    if (!c) return;
    const g = c.getContext("2d");
    if (!g) return;
    const w = c.width, h = c.height;
    g.fillStyle = "#0A0D12";
    g.fillRect(0, 0, w, h);
    g.strokeStyle = "#161D28"; g.lineWidth = 1;
    for (let x = 0; x < w; x += 48) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, h); g.stroke(); }
    g.beginPath(); g.moveTo(0, h / 2); g.lineTo(w, h / 2); g.stroke();

    const zw = getZoomWindow();
    g.fillStyle = pad.color || "#00E5FF";
    if (pad.buffer) {
      const data = pad.buffer.getChannelData(0);
      const sIdx = Math.floor(zw.start * data.length);
      const eIdx = Math.min(data.length, Math.ceil(zw.end * data.length));
      const len = Math.max(1, eIdx - sIdx);
      const spp = Math.max(1, len / w);
      g.globalAlpha = 0.88;
      for (let x = 0; x < w; x += 2) {
        let peak = 0;
        const base = sIdx + Math.floor(x * spp);
        const step = Math.max(1, Math.floor(spp / 10));
        for (let i = 0; i < spp && base + i < data.length; i += step) {
          const v = Math.abs(data[base + i]);
          if (v > peak) peak = v;
        }
        const bh = Math.max(3, peak * (h - 18));
        g.fillRect(x, (h - bh) / 2, 1.6, bh);
      }
      g.globalAlpha = 1;
    } else {
      const bars = pad.bars || [];
      const bw = Math.max(8, (w - 48) / Math.max(1, bars.length) - 6);
      g.globalAlpha = 0.8;
      bars.forEach((v, i) => {
        const bh = Math.max(8, v * (h - 28));
        g.fillRect(24 + i * (bw + 6), (h - bh) / 2, bw, bh);
      });
      g.globalAlpha = 1;
    }

    const toX = (norm) => ((norm - zw.start) / zw.span) * w;
    const sx = toX(pad.trimStart);
    const ex = toX(pad.trimEnd);
    g.fillStyle = "rgba(0,0,0,0.52)";
    if (sx > 0) g.fillRect(0, 0, sx, h);
    if (ex < w) g.fillRect(ex, 0, w - ex, h);
    if (sx >= -4 && sx <= w + 4) {
      g.strokeStyle = "#00E676"; g.lineWidth = 3;
      g.beginPath(); g.moveTo(sx, 0); g.lineTo(sx, h); g.stroke();
      g.fillStyle = "#00E676"; g.fillRect(Math.max(0, sx - 2), 0, 14, 14);
    }
    if (ex >= -4 && ex <= w + 4) {
      g.strokeStyle = "#FF9800"; g.lineWidth = 3;
      g.beginPath(); g.moveTo(ex, 0); g.lineTo(ex, h); g.stroke();
      g.fillStyle = "#FF9800"; g.fillRect(Math.min(w - 14, ex - 12), 0, 14, 14);
    }
  }

  function reverseSelectedPad() {
    const pad = getPad();
    if (!pad.buffer) {
      pad.bars = (pad.bars || []).slice().reverse();
      renderSampleEditor(); renderPadGrid();
      showToast("Forma invertida (prévia)!");
      return;
    }
    const ctx = ensureAudio();
    const copy = ctx.createBuffer(pad.buffer.numberOfChannels, pad.buffer.length, pad.buffer.sampleRate);
    for (let c = 0; c < pad.buffer.numberOfChannels; c++) {
      const src = pad.buffer.getChannelData(c);
      const dst = copy.getChannelData(c);
      for (let i = 0; i < src.length; i++) dst[i] = src[src.length - 1 - i];
    }
    pad.buffer = copy;
    pad.bars = computeBarsFromBuffer(copy);
    renderSampleEditor(); renderPadGrid();
    showToast("Sample invertido (REVERSE)!");
  }

  function normalizeSelectedPad() {
    const pad = getPad();
    if (!pad.buffer) { pad.volume = 1.0; renderSampleEditor(); showToast("Volume normalizado 100%!"); return; }
    let peak = 0;
    for (let c = 0; c < pad.buffer.numberOfChannels; c++) {
      const d = pad.buffer.getChannelData(c);
      for (let i = 0; i < d.length; i++) { const a = Math.abs(d[i]); if (a > peak) peak = a; }
    }
    if (peak > 0.001) {
      const gain = 0.96 / peak;
      for (let c = 0; c < pad.buffer.numberOfChannels; c++) {
        const d = pad.buffer.getChannelData(c);
        for (let i = 0; i < d.length; i++) d[i] = Math.max(-1, Math.min(1, d[i] * gain));
      }
      pad.bars = computeBarsFromBuffer(pad.buffer);
      renderSampleEditor(); renderPadGrid();
      showToast("Áudio normalizado!");
    }
  }

  // ---------- Mixer + 808 Piano ----------
  function renderMixer() {
    const row = $("mpxMixerGrid");
    if (!row) return;
    row.innerHTML = "";
    mixerChannels.forEach((ch, idx) => {
      const card = document.createElement("div");
      card.className = "mpx-mix-ch";
      card.innerHTML = `
        <div class="mpx-mix-title">${ch.name}</div>
        <div class="mpx-vu-bar"><i class="mpx-vu-fill" id="mpxVu${idx}"></i></div>
        <div class="mpx-mix-btns">
          <button type="button" class="mpx-mix-mute${ch.mute ? " on" : ""}" data-m="${idx}">M</button>
          <button type="button" class="mpx-mix-mute solo${ch.solo ? " on" : ""}" data-s="${idx}">S</button>
        </div>
        <input type="range" class="mpx-mix-fader" min="0" max="1.2" step="0.02" value="${ch.gain}" aria-label="Volume ${ch.name}" />
        <input type="range" class="mpx-mix-pan" min="-1" max="1" step="0.05" value="${ch.pan}" aria-label="Pan ${ch.name}" />
        <div class="mpx-mix-val">${Math.round(ch.gain * 100)}%</div>
      `;
      card.querySelector("[data-m]").addEventListener("click", () => { ch.mute = !ch.mute; renderMixer(); });
      card.querySelector("[data-s]").addEventListener("click", () => { ch.solo = !ch.solo; renderMixer(); });
      card.querySelector(".mpx-mix-fader").addEventListener("input", (e) => {
        ch.gain = parseFloat(e.target.value);
        if (chNodes[idx]) chNodes[idx].gain.gain.value = ch.gain;
        card.querySelector(".mpx-mix-val").textContent = `${Math.round(ch.gain * 100)}%`;
      });
      card.querySelector(".mpx-mix-pan").addEventListener("input", (e) => {
        ch.pan = parseFloat(e.target.value);
        if (chNodes[idx] && chNodes[idx].panner) chNodes[idx].panner.pan.value = ch.pan;
      });
      row.appendChild(card);
    });
    const mCard = document.createElement("div");
    mCard.className = "mpx-mix-ch master";
    mCard.innerHTML = `
      <div class="mpx-mix-title">MASTER</div>
      <div class="mpx-vu-bar"><i class="mpx-vu-fill" id="mpxVuMaster"></i></div>
      <span class="mpx-mix-mute master-tag">LIMIT</span>
      <input type="range" class="mpx-mix-fader" min="0" max="1.3" step="0.02" value="${masterVol}" aria-label="Volume Master" />
      <div class="mpx-mix-val">${Math.round(masterVol * 100)}%</div>
    `;
    mCard.querySelector(".mpx-mix-fader").addEventListener("input", (e) => {
      masterVol = parseFloat(e.target.value);
      if (masterGain) masterGain.gain.value = masterVol;
      mCard.querySelector(".mpx-mix-val").textContent = `${Math.round(masterVol * 100)}%`;
      const topVol = $("mpxMasterPct"); if (topVol) topVol.textContent = `${Math.round(masterVol * 100)}%`;
    });
    row.appendChild(mCard);
  }

  function render808Keyboard() {
    const host = $("mpx808Keys");
    if (!host) return;
    host.innerHTML = "";
    const lbl = $("mpx808OctLbl"); if (lbl) lbl.textContent = `C${synth808Oct}`;
    const names = ["C","C#","D","D#","E","F","F#","G","G#","A","A#","B","C+"];
    names.forEach((n, i) => {
      const k = document.createElement("button");
      k.type = "button";
      k.className = `mpx-pkey${n.includes("#") ? " black" : ""}`;
      k.textContent = n;
      k.addEventListener("pointerdown", (e) => {
        e.preventDefault();
        k.classList.add("active");
        play808Note((synth808Oct + 1) * 12 + i);
      });
      k.addEventListener("pointerup", () => k.classList.remove("active"));
      k.addEventListener("pointercancel", () => k.classList.remove("active"));
      k.addEventListener("pointerleave", () => k.classList.remove("active"));
      host.appendChild(k);
    });
  }

  function renderDrawer() {
    const drawer = $("mpxRightDrawer");
    if (!drawer) return;
    drawer.classList.toggle("open", rightDrawerOpen);
    const list = $("mpxLibraryList");
    if (!list) return;
    list.innerHTML = "";
    if (loadedLibrary.length === 0) {
      const emp = document.createElement("div");
      emp.className = "mpx-lib-empty";
      emp.textContent = "Nenhum sample importado ainda. Toque em '+ Áudios do Celular' para carregar MP3/WAV/OGG/M4A 100% local.";
      list.appendChild(emp);
      return;
    }
    loadedLibrary.forEach((item) => {
      const row = document.createElement("div");
      row.className = "mpx-lib-item";
      const nm = document.createElement("span");
      nm.textContent = item.name;
      const playB = document.createElement("button");
      playB.type = "button"; playB.className = "play-mini"; playB.textContent = "▶";
      playB.addEventListener("click", () => {
        if (!ensureStartedByUserGesture()) return;
        const ctx = ensureAudio();
        if (!ctx || !masterFilter) return;
        const src = ctx.createBufferSource();
        src.buffer = item.buffer;
        src.connect(masterFilter);
        src.start();
      });
      const send = document.createElement("button");
      send.type = "button";
      send.textContent = `→ ${BANKS[currentBank]}${String(selectedPadIndex + 1).padStart(2, "0")}`;
      send.addEventListener("click", () => {
        pushUndo();
        const pad = getPad();
        pad.name = item.name.slice(0, 13).toUpperCase();
        pad.type = "sample";
        pad.buffer = item.buffer;
        pad.bars = item.bars;
        pad.trimStart = 0; pad.trimEnd = 1;
        renderPadGrid(); renderSampleEditor();
        showToast(`Enviado para ${BANKS[currentBank]}${String(selectedPadIndex + 1).padStart(2, "0")}`);
      });
      row.append(nm, playB, send);
      list.appendChild(row);
    });
  }

  function updateTransportUI() {
    const bpmVal = $("mpxBpmVal"); if (bpmVal) bpmVal.textContent = String(Math.round(bpm));
    const playBtn = $("mpxPlayBtn"); if (playBtn) playBtn.classList.toggle("active", isPlayingSeq);
    const clkBtn = $("mpxClkBtn"); if (clkBtn) clkBtn.classList.toggle("active", metroEnabled);
    const recBtn = $("mpxRecBtn"); if (recBtn) recBtn.classList.toggle("active", isRecording && !isOverdub);
    const ovdBtn = $("mpxOvdBtn"); if (ovdBtn) ovdBtn.classList.toggle("active", isRecording && isOverdub);
    const topDot = $("mpxTopRecDot"); if (topDot) topDot.classList.toggle("recording", isRecording);
    const topVol = $("mpxMasterPct"); if (topVol) topVol.textContent = `${Math.round(masterVol * 100)}%`;
  }

  function switchTab(tab) {
    activeTab = tab;
    document.querySelectorAll(".mpx-tab-btn").forEach((b) => b.classList.toggle("active", b.dataset.tab === tab));
    document.querySelectorAll(".mpx-view").forEach((v) => v.classList.toggle("active", v.dataset.view === tab));
    if (tab === "SAMPLE") renderSampleEditor();
    if (tab === "MIXER") { renderMixer(); render808Keyboard(); }
    if (tab === "GRID") renderSeqGrid();
  }

  function renderAll() {
    chassis.classList.toggle("light-theme", lightTheme);
    chassis.classList.toggle("leds-off", !ledsEnabled);
    renderBanks();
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

  // ---------- Audio Import ----------
  async function importFilesToBank(files, sendSequential) {
    const ctx = ensureAudio();
    if (!ctx || !files || files.length === 0) return;
    pushUndo();
    let targetPad = selectedPadIndex;
    for (const file of Array.from(files)) {
      try {
        const arr = await file.arrayBuffer();
        const buf = await ctx.decodeAudioData(arr.slice(0));
        const cleanName = file.name.replace(/\.[^.]+$/, "").slice(0, 18);
        const bars = computeBarsFromBuffer(buf);
        loadedLibrary.unshift({ name: cleanName, buffer: buf, bars });
        if (sendSequential) {
          const pad = banks[currentBank][targetPad];
          pad.name = cleanName.slice(0, 13).toUpperCase();
          pad.type = "sample";
          pad.buffer = buf;
          pad.bars = bars;
          pad.trimStart = 0; pad.trimEnd = 1;
          targetPad = (targetPad + 1) % 16;
        }
      } catch (_) {
        showToast(`Não foi possível ler: ${file.name}`);
      }
    }
    renderPadGrid(); renderDrawer(); renderSampleEditor();
    showToast(`${files.length} áudio(s) carregado(s) localmente!`);
  }

  // ---------- Live Meter + VU + CPU/RAM Animation ----------
  function animateMeters() {
    if (overlay.classList.contains("open")) {
      let masterLvl = 0;
      if (masterAnalyser && masterAnalyserData && (activeVoices.size > 0 || !trackAudio.paused || isPlayingSeq)) {
        masterAnalyser.getByteFrequencyData(masterAnalyserData);
        let sum = 0;
        for (let i = 0; i < masterAnalyserData.length; i++) sum += masterAnalyserData[i];
        masterLvl = Math.min(1, (sum / masterAnalyserData.length) / 135);
      }
      const leds = $("mpxAudioLeds");
      if (leds) {
        const lit = Math.round(masterLvl * leds.children.length);
        for (let i = 0; i < leds.children.length; i++) leds.children[i].classList.toggle("lit", i < lit);
      }
      const cpu = $("mpxCpuBar"); if (cpu) cpu.style.width = `${Math.min(92, 12 + activeVoices.size * 7 + (isPlayingSeq ? 14 : 0))}%`;
      const ram = $("mpxRamBar"); if (ram) ram.style.width = `${Math.min(88, 22 + loadedLibrary.length * 4)}%`;

      if (activeTab === "MIXER") {
        chNodes.forEach((cn, i) => {
          const el = $(`mpxVu${i}`);
          if (!el || !cn) return;
          cn.analyser.getByteFrequencyData(cn.data);
          let s = 0; for (let k = 0; k < cn.data.length; k++) s += cn.data[k];
          el.style.height = `${Math.min(100, Math.round((s / cn.data.length) / 1.3))}%`;
        });
        const mEl = $("mpxVuMaster");
        if (mEl) mEl.style.height = `${Math.round(masterLvl * 100)}%`;
      }
    }
    requestAnimationFrame(animateMeters);
  }
  requestAnimationFrame(animateMeters);

  // ---------- Wire Events ----------
  $("demoOpenStudioBtn")?.addEventListener("click", openStudio);
  $("demoPreviewCopyId")?.addEventListener("click", copyId);
  document.querySelectorAll('a[href="#demo"]').forEach((a) => {
    a.addEventListener("click", (e) => { e.preventDefault(); openStudio(); });
  });

  $("mpxExitBtn")?.addEventListener("click", () => closeStudio());
  $("mpxLockCloseX")?.addEventListener("click", () => closeStudio());
  $("mpxLockExitBtn")?.addEventListener("click", () => closeStudio());
  $("mpxRotateBtn")?.addEventListener("click", () => overlay.classList.toggle("force-rotate"));
  $("mpxNoticeCloseBtn")?.addEventListener("click", () => {
    noticeHidden = true;
    const n = $("mpxNoticeBar"); if (n) n.style.display = "none";
  });
  $("mpxTrialBtn")?.addEventListener("click", () => {
    noticeHidden = false;
    const n = $("mpxNoticeBar"); if (n) n.style.display = n.style.display === "none" ? "flex" : "none";
    copyId();
  });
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

  $("mpxMasterQuickBtn")?.addEventListener("click", () => switchTab("MIXER"));

  // BPM + Tap Tempo
  $("mpxBpmMinus")?.addEventListener("click", () => {
    bpm = Math.max(60, bpm - 1);
    if (delayNode) delayNode.delayTime.value = Math.min(1.2, (60 / bpm) * 0.75);
    updateTransportUI();
  });
  $("mpxBpmPlus")?.addEventListener("click", () => {
    bpm = Math.min(200, bpm + 1);
    if (delayNode) delayNode.delayTime.value = Math.min(1.2, (60 / bpm) * 0.75);
    updateTransportUI();
  });
  $("mpxTapTempoBtn")?.addEventListener("click", () => {
    const now = performance.now();
    tapTimes = tapTimes.filter((t) => now - t < 2200);
    tapTimes.push(now);
    if (tapTimes.length >= 2) {
      let sum = 0;
      for (let i = 1; i < tapTimes.length; i++) sum += tapTimes[i] - tapTimes[i - 1];
      bpm = Math.max(60, Math.min(200, Math.round(60000 / (sum / (tapTimes.length - 1)))));
      if (delayNode) delayNode.delayTime.value = Math.min(1.2, (60 / bpm) * 0.75);
      updateTransportUI();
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
  $("mpxThemeBtn")?.addEventListener("click", () => {
    lightTheme = !lightTheme;
    chassis.classList.toggle("light-theme", lightTheme);
    const label = lightTheme ? "☀ DIA" : "🌙 NOITE";
    const t1 = $("mpxThemeBtn"); if (t1) t1.textContent = label;
    const t2 = $("mpxChipTheme"); if (t2) t2.textContent = label;
  });

  // 6 Main Tabs
  document.querySelectorAll(".mpx-tab-btn").forEach((btn) => {
    btn.addEventListener("click", () => switchTab(btn.dataset.tab));
  });

  // MAIN Chips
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
    banks[currentBank].forEach((p) => {
      p.name = "VAZIO"; p.type = "empty"; p.buffer = null;
      p.bars = [0.12,0.12,0.12,0.12,0.12,0.12,0.12,0.12,0.12,0.12,0.12,0.12];
    });
    renderPadGrid(); showToast(`Banco ${BANKS[currentBank]} limpo.`);
  });
  $("mpxChipColors")?.addEventListener("click", () => {
    pushUndo();
    const pad = getPad();
    pad.color = EXTRA_COLORS[(EXTRA_COLORS.indexOf(pad.color) + 1) % EXTRA_COLORS.length];
    renderPadGrid(); renderSampleEditor();
  });
  $("mpxChipLeds")?.addEventListener("click", (e) => {
    ledsEnabled = !ledsEnabled;
    chassis.classList.toggle("leds-off", !ledsEnabled);
    e.currentTarget.classList.toggle("on", ledsEnabled);
  });
  $("mpxChipTheme")?.addEventListener("click", () => $("mpxThemeBtn")?.click());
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
  $("mpxChipLatch")?.addEventListener("click", (e) => { latchMode = !latchMode; e.currentTarget.classList.toggle("on", latchMode); });

  // 3 Vertical Touch Strips
  function wireTouchStrip(id, thumbId, onMove, onRelease) {
    const el = $(id), thumb = $(thumbId);
    if (!el || !thumb) return;
    let down = false;
    const handle = (clientY) => {
      const r = el.getBoundingClientRect();
      const norm = Math.max(0, Math.min(1, (clientY - r.top) / Math.max(1, r.height)));
      thumb.style.top = `${Math.round(norm * 88 + 4)}%`;
      onMove(1 - norm);
    };
    el.addEventListener("pointerdown", (e) => {
      ensureStartedByUserGesture();
      down = true; el.setPointerCapture(e.pointerId); handle(e.clientY);
    });
    el.addEventListener("pointermove", (e) => { if (down) handle(e.clientY); });
    el.addEventListener("pointerup", () => { down = false; if (onRelease) onRelease(); });
    el.addEventListener("pointercancel", () => { down = false; if (onRelease) onRelease(); });
  }
  wireTouchStrip("mpxStripRpt", "mpxThumbRpt",
    (val) => {
      repeatDiv = val > 0.72 ? 8 : val > 0.42 ? 4 : 2;
      const lbl = $("mpxStripRptLbl");
      if (lbl) lbl.textContent = repeatDiv === 8 ? "1/32" : repeatDiv === 4 ? "1/16" : "1/8";
      if (!repeatTimer && canMakeSound()) {
        repeatTimer = setInterval(() => triggerPad(currentBank, selectedPadIndex, 0, 1, false), (60 / Math.max(60, bpm) / repeatDiv) * 1000);
      }
    },
    () => { if (repeatTimer) { clearInterval(repeatTimer); repeatTimer = null; } }
  );
  wireTouchStrip("mpxStripPitch", "mpxThumbPitch",
    (val) => {
      stripPitchSemis = Math.round((val - 0.5) * 24);
      const lbl = $("mpxStripPitchLbl"); if (lbl) lbl.textContent = `${stripPitchSemis > 0 ? "+" : ""}${stripPitchSemis} st`;
    },
    () => {
      stripPitchSemis = 0;
      const t = $("mpxThumbPitch"); if (t) t.style.top = "50%";
      const lbl = $("mpxStripPitchLbl"); if (lbl) lbl.textContent = "0 st";
    }
  );
  wireTouchStrip("mpxStripXy", "mpxThumbXy",
    (val) => { if (masterFilter) masterFilter.frequency.value = 180 + Math.pow(val, 2) * 17800; },
    () => { if (masterFilter) masterFilter.frequency.value = fxState.cutoff; const t = $("mpxThumbXy"); if (t) t.style.top = "50%"; }
  );

  // Sample Import & Editor
  const sampleInput = $("mpxSampleImportInput");
  $("mpxImportSamplesBtn")?.addEventListener("click", () => sampleInput?.click());
  $("mpxDrawerImportBtn")?.addEventListener("click", () => sampleInput?.click());
  sampleInput?.addEventListener("change", (e) => {
    if (e.target.files?.length) importFilesToBank(e.target.files, true);
    e.target.value = "";
  });

  $("mpxSamplePreviewBtn")?.addEventListener("click", () => triggerPad(currentBank, selectedPadIndex, 0, 1, true));
  $("mpxSampleReverseBtn")?.addEventListener("click", reverseSelectedPad);
  $("mpxSampleNormBtn")?.addEventListener("click", normalizeSelectedPad);
  $("mpxSampleRenameBtn")?.addEventListener("click", () => {
    const nn = prompt("Novo nome do pad:", getPad().name);
    if (nn !== null && nn.trim()) { pushUndo(); getPad().name = nn.trim().slice(0, 14).toUpperCase(); renderPadGrid(); renderSampleEditor(); }
  });
  $("mpxSampleReplaceBtn")?.addEventListener("click", () => $("mpxReplaceOneInput")?.click());
  $("mpxReplaceOneInput")?.addEventListener("change", (e) => {
    if (e.target.files?.length) importFilesToBank([e.target.files[0]], true);
    e.target.value = "";
  });
  document.querySelectorAll("#mpxZoomBar [data-zoom]").forEach((b) => {
    b.addEventListener("click", () => { waveZoom = Number(b.dataset.zoom) || 1; renderSampleEditor(); });
  });
  $("mpxWavePan")?.addEventListener("input", (e) => { wavePan = parseFloat(e.target.value) || 0; renderSampleEditor(); });
  $("mpxSampleVol")?.addEventListener("input", (e) => {
    getPad().volume = parseFloat(e.target.value);
    const l = $("mpxSampleVolVal"); if (l) l.textContent = `${Math.round(getPad().volume * 100)}%`;
  });
  $("mpxSamplePitch")?.addEventListener("input", (e) => {
    getPad().pitch = parseInt(e.target.value, 10) || 0;
    const l = $("mpxSamplePitchVal"); if (l) l.textContent = `${getPad().pitch > 0 ? "+" : ""}${getPad().pitch} st`;
  });
  $("mpxSamplePan")?.addEventListener("input", (e) => {
    const p = parseFloat(e.target.value) || 0; getPad().pan = p;
    const l = $("mpxSamplePanVal"); if (l) l.textContent = Math.abs(p) < 0.05 ? "C" : (p < 0 ? `L${Math.round(-p * 100)}` : `R${Math.round(p * 100)}`);
  });
  $("mpxSampleStart")?.addEventListener("input", (e) => {
    const pad = getPad(); pad.trimStart = Math.min(pad.trimEnd - 0.02, parseFloat(e.target.value) / 100);
    renderSampleEditor();
  });
  $("mpxSampleEnd")?.addEventListener("input", (e) => {
    const pad = getPad(); pad.trimEnd = Math.max(pad.trimStart + 0.02, parseFloat(e.target.value) / 100);
    renderSampleEditor();
  });
  $("mpxSamplePlayMode")?.addEventListener("change", (e) => {
    const pad = getPad(); pad.playMode = e.target.value; pad.loop = e.target.value === "loop";
    renderPadGrid();
  });
  $("mpxSampleChoke")?.addEventListener("change", (e) => { getPad().choke = parseInt(e.target.value, 10) || 0; });
  $("mpxSampleColor")?.addEventListener("input", (e) => { getPad().color = e.target.value; renderPadGrid(); renderSampleEditor(); });

  // Draggable Trim Handles directly on Waveform Canvas
  const waveCanvas = $("mpxWaveCanvas");
  if (waveCanvas) {
    let dragHandle = null;
    const normFromEvent = (e) => {
      const r = waveCanvas.getBoundingClientRect();
      const zw = getZoomWindow();
      const local = Math.max(0, Math.min(1, (e.clientX - r.left) / Math.max(1, r.width)));
      return Math.max(0, Math.min(1, zw.start + local * zw.span));
    };
    waveCanvas.addEventListener("pointerdown", (e) => {
      const pad = getPad();
      const n = normFromEvent(e);
      dragHandle = Math.abs(n - pad.trimStart) <= Math.abs(n - pad.trimEnd) ? "start" : "end";
      waveCanvas.setPointerCapture(e.pointerId);
      if (dragHandle === "start") pad.trimStart = Math.min(pad.trimEnd - 0.02, n);
      else pad.trimEnd = Math.max(pad.trimStart + 0.02, n);
      renderSampleEditor();
    });
    waveCanvas.addEventListener("pointermove", (e) => {
      if (!dragHandle) return;
      const pad = getPad();
      const n = normFromEvent(e);
      if (dragHandle === "start") pad.trimStart = Math.min(pad.trimEnd - 0.02, n);
      else pad.trimEnd = Math.max(pad.trimStart + 0.02, n);
      renderSampleEditor();
    });
    waveCanvas.addEventListener("pointerup", () => { dragHandle = null; });
    waveCanvas.addEventListener("pointercancel", () => { dragHandle = null; });
  }

  // GRID controls
  $("mpxSeqPlayBtn")?.addEventListener("click", toggleSeq);
  $("mpxSeqClearBtn")?.addEventListener("click", () => { patterns[currentPattern].forEach((r) => r.fill(0)); renderSeqGrid(); });
  $("mpxSwingRange")?.addEventListener("input", (e) => {
    swingPct = parseInt(e.target.value, 10) || 0;
    const l = $("mpxSwingVal"); if (l) l.textContent = `${swingPct}%`;
  });
  document.querySelectorAll("[data-preset]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const k = btn.dataset.preset;
      if (k === "random") {
        patterns[currentPattern] = SEQ_DEFS.map((_, ri) => Array.from({ length: 16 }, (__, s) => (Math.random() < (ri === 4 ? 0.55 : ri === 0 ? 0.3 : 0.18) ? 1 : 0)));
      } else if (PRESETS[k]) {
        patterns[currentPattern] = PRESETS[k].map((r) => r.slice());
      }
      renderSeqGrid();
      showToast(`Padrão ${k.toUpperCase()} carregado!`);
    });
  });

  // MIXER Air FX + 808 Controls
  $("mpxFxCut")?.addEventListener("input", (e) => {
    fxState.cutoff = parseFloat(e.target.value);
    if (masterFilter) masterFilter.frequency.value = fxState.cutoff;
    const l = $("mpxFxCutVal"); if (l) l.textContent = fxState.cutoff >= 1000 ? `${(fxState.cutoff / 1000).toFixed(1)} kHz` : `${Math.round(fxState.cutoff)} Hz`;
  });
  $("mpxFxRes")?.addEventListener("input", (e) => {
    fxState.reso = parseFloat(e.target.value);
    if (masterFilter) masterFilter.Q.value = fxState.reso;
    const l = $("mpxFxResVal"); if (l) l.textContent = `${Math.round((fxState.reso / 16) * 100)}%`;
  });
  $("mpxFxDel")?.addEventListener("input", (e) => {
    fxState.delayMix = parseFloat(e.target.value);
    if (delayWet) delayWet.gain.value = fxState.delayMix;
    const l = $("mpxFxDelVal"); if (l) l.textContent = `${Math.round((fxState.delayMix / 0.8) * 100)}%`;
  });
  $("mpxFxFb")?.addEventListener("input", (e) => {
    fxState.delayFb = parseFloat(e.target.value);
    if (delayFeedback) delayFeedback.gain.value = fxState.delayFb;
    const l = $("mpxFxFbVal"); if (l) l.textContent = `${Math.round(fxState.delayFb * 100)}%`;
  });
  $("mpxFxRev")?.addEventListener("input", (e) => {
    fxState.reverbMix = parseFloat(e.target.value);
    if (reverbWet) reverbWet.gain.value = fxState.reverbMix;
    const l = $("mpxFxRevVal"); if (l) l.textContent = `${Math.round((fxState.reverbMix / 0.85) * 100)}%`;
  });
  $("mpxFxDrv")?.addEventListener("input", (e) => {
    fxState.drive = parseFloat(e.target.value);
    if (masterDrive) masterDrive.curve = makeDriveCurve(fxState.drive);
    const l = $("mpxFxDrvVal"); if (l) l.textContent = `${Math.round(fxState.drive * 100)}%`;
  });
  $("mpx808OctDown")?.addEventListener("click", () => { synth808Oct = Math.max(0, synth808Oct - 1); render808Keyboard(); });
  $("mpx808OctUp")?.addEventListener("click", () => { synth808Oct = Math.min(4, synth808Oct + 1); render808Keyboard(); });
  $("mpx808SubBtn")?.addEventListener("click", (e) => { synth808Sub = !synth808Sub; e.currentTarget.classList.toggle("on", synth808Sub); });

  // FILES Backing Track + Recorder + Restore Factory
  const trackInput = $("mpxTrackInput");
  $("mpxTrackLoadBtn")?.addEventListener("click", () => trackInput?.click());
  trackInput?.addEventListener("change", (e) => {
    const f = e.target.files?.[0];
    if (!f) return;
    if (trackObjectUrl) URL.revokeObjectURL(trackObjectUrl);
    trackObjectUrl = URL.createObjectURL(f);
    trackAudio.src = trackObjectUrl;
    const n = $("mpxTrackName"); if (n) n.textContent = f.name;
    showToast("Faixa carregada do celular!");
  });
  $("mpxTrackPlayBtn")?.addEventListener("click", () => {
    if (!ensureStartedByUserGesture()) return;
    if (!trackAudio.src) { showToast("Carregue uma faixa do celular primeiro."); return; }
    const ctx = ensureAudio();
    if (ctx && !trackSourceNode) {
      try {
        trackSourceNode = ctx.createMediaElementSource(trackAudio);
        trackGainNode = ctx.createGain();
        trackGainNode.gain.value = 0.85;
        trackSourceNode.connect(trackGainNode);
        trackGainNode.connect(masterFilter);
      } catch (_) {}
    }
    if (trackAudio.paused) trackAudio.play().catch(() => {});
    else trackAudio.pause();
  });
  $("mpxTrackStopBtn")?.addEventListener("click", () => { trackAudio.pause(); trackAudio.currentTime = 0; });
  $("mpxTrackLoopBtn")?.addEventListener("click", (e) => { trackAudio.loop = !trackAudio.loop; e.currentTarget.classList.toggle("on", trackAudio.loop); });
  $("mpxTrackVol")?.addEventListener("input", (e) => {
    const v = parseFloat(e.target.value);
    if (trackGainNode) trackGainNode.gain.value = v; else trackAudio.volume = Math.min(1, v);
    const l = $("mpxTrackVolVal"); if (l) l.textContent = `${Math.round(v * 100)}%`;
  });
  $("mpxTrackRate")?.addEventListener("input", (e) => {
    const r = parseFloat(e.target.value); trackAudio.playbackRate = r;
    const l = $("mpxTrackRateVal"); if (l) l.textContent = `${r.toFixed(2)}×`;
  });
  trackAudio.addEventListener("timeupdate", () => {
    const t = $("mpxTrackTime"); if (t) t.textContent = `${fmtMMSS(trackAudio.currentTime)} / ${fmtMMSS(trackAudio.duration || 0)}`;
    const s = $("mpxTrackSeek"); if (s && trackAudio.duration) s.value = String(Math.round((trackAudio.currentTime / trackAudio.duration) * 1000));
  });
  $("mpxTrackSeek")?.addEventListener("input", (e) => {
    if (trackAudio.duration) trackAudio.currentTime = (parseInt(e.target.value, 10) / 1000) * trackAudio.duration;
  });
  $("mpxFilesRecBtn")?.addEventListener("click", () => toggleRecording(false));
  $("mpxDownloadRecBtn")?.addEventListener("click", () => {
    if (!recBlobUrl) return;
    const a = document.createElement("a");
    a.href = recBlobUrl;
    a.download = `LP-Beatstation-Demo-${state.clientId}.webm`;
    a.click();
  });
  $("mpxRestoreFactoryBtn")?.addEventListener("click", () => {
    if (!confirm("Restaurar os 16 pads de fábrica do Banco A?")) return;
    pushUndo();
    banks[0] = createFactoryBankA();
    currentBank = 0; renderBanks(); renderPadGrid(); renderSampleEditor();
    showToast("Banco A restaurado!");
  });

  // PERFORM (XY FX 6 modes + Hold + DJ Macros)
  const XY_CORNERS = {
    lowpass: ["ABERTO + RES","CUTOFF MÁX","SUB GRAVE","LOWPASS"],
    highpass: ["AGUDOS + RES","CORTE TOTAL","SOM CHEIO","HIGHPASS"],
    bandpass: ["FOCO + RES","MÉDIO ALTO","MÉDIO GRAVE","BANDPASS"],
    delay: ["FEEDBK MÁX","ECO LONGO","SECO","DELAY MIX"],
    reverb: ["SALÃO LONGO","ESPACIAL","SECO","REVERB MIX"],
    crush: ["DRIVE MÁX","LO-FI SUJO","LIMPO","SATURAÇÃO"]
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
    const applyXy = (nx, ny) => {
      xyDot.style.left = `${Math.round(nx * 100)}%`;
      xyDot.style.top = `${Math.round(ny * 100)}%`;
      const ro = $("mpxXyReadout");
      if (!masterFilter) return;
      if (xyFxMode === "lowpass" || xyFxMode === "highpass" || xyFxMode === "bandpass") {
        masterFilter.type = xyFxMode;
        const hz = 120 + Math.pow(nx, 2) * 17800;
        const q = 0.6 + (1 - ny) * 12;
        masterFilter.frequency.value = hz; masterFilter.Q.value = q;
        if (ro) ro.textContent = `${Math.round(hz)} Hz • RES: ${Math.round((1 - ny) * 100)}%`;
      } else if (xyFxMode === "delay") {
        if (delayWet) delayWet.gain.value = nx * 0.8;
        if (delayFeedback) delayFeedback.gain.value = (1 - ny) * 0.82;
        if (ro) ro.textContent = `DELAY: ${Math.round(nx * 100)}% • FB: ${Math.round((1 - ny) * 100)}%`;
      } else if (xyFxMode === "reverb") {
        if (reverbWet) reverbWet.gain.value = nx * 0.88;
        if (ro) ro.textContent = `REVERB: ${Math.round(nx * 100)}%`;
      } else if (xyFxMode === "crush") {
        if (masterDrive) masterDrive.curve = makeDriveCurve(nx);
        if (ro) ro.textContent = `DRIVE: ${Math.round(nx * 100)}%`;
      }
    };
    const resetXy = () => {
      if (masterFilter) { masterFilter.type = "lowpass"; masterFilter.frequency.value = fxState.cutoff; masterFilter.Q.value = fxState.reso; }
      if (delayWet) delayWet.gain.value = fxState.delayMix;
      if (reverbWet) reverbWet.gain.value = fxState.reverbMix;
      if (masterDrive) masterDrive.curve = makeDriveCurve(fxState.drive);
    };
    xyPad.addEventListener("pointerdown", (e) => {
      ensureStartedByUserGesture();
      down = true; xyPad.setPointerCapture(e.pointerId);
      const r = xyPad.getBoundingClientRect();
      applyXy(Math.max(0, Math.min(1, (e.clientX - r.left) / r.width)), Math.max(0, Math.min(1, (e.clientY - r.top) / r.height)));
    });
    xyPad.addEventListener("pointermove", (e) => {
      if (!down) return;
      const r = xyPad.getBoundingClientRect();
      applyXy(Math.max(0, Math.min(1, (e.clientX - r.left) / r.width)), Math.max(0, Math.min(1, (e.clientY - r.top) / r.height)));
    });
    xyPad.addEventListener("pointerup", () => { down = false; if (!xyHold) resetXy(); });
    xyPad.addEventListener("pointercancel", () => { down = false; if (!xyHold) resetXy(); });
  }

  // DJ Macros
  const bindHold = (id, onDown, onUp) => {
    const el = $(id); if (!el) return;
    el.addEventListener("pointerdown", (e) => { e.preventDefault(); el.classList.add("active"); onDown(); });
    el.addEventListener("pointerup", () => { el.classList.remove("active"); onUp(); });
    el.addEventListener("pointercancel", () => { el.classList.remove("active"); onUp(); });
    el.addEventListener("pointerleave", () => { el.classList.remove("active"); onUp(); });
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
    () => { ensureAudio(); if (masterFilter) masterFilter.frequency.setTargetAtTime(240, audioCtx.currentTime, 0.08); },
    () => { if (masterFilter) masterFilter.frequency.setTargetAtTime(fxState.cutoff, audioCtx.currentTime, 0.08); }
  );
  bindHold("mpxMacroTape",
    () => {
      if (!trackAudio.paused) trackAudio.playbackRate = 0.35;
      if (masterFilter) masterFilter.frequency.setTargetAtTime(320, audioCtx.currentTime, 0.14);
    },
    () => {
      const r = parseFloat($("mpxTrackRate")?.value || "1");
      trackAudio.playbackRate = r;
      if (masterFilter) masterFilter.frequency.setTargetAtTime(fxState.cutoff, audioCtx.currentTime, 0.05);
    }
  );
  bindHold("mpxMacroEcho",
    () => { ensureAudio(); if (delayWet) delayWet.gain.value = 0.72; if (delayFeedback) delayFeedback.gain.value = 0.8; },
    () => { if (delayWet) delayWet.gain.value = fxState.delayMix; if (delayFeedback) delayFeedback.gain.value = fxState.delayFb; }
  );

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
    }
  });

  // ---------- Remote Controller Hook (called by app.js every 60s) ----------
  window.LP_WEB_DEMO_CONTROLLER = {
    applyConfig(cfg) {
      if (!cfg) return;
      if (cfg.webDemo && typeof cfg.webDemo === "object") remoteCfg = { ...remoteCfg, ...cfg.webDemo };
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

  renderAll();
})();
