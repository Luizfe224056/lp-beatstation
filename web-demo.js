/**
 * LP Beatstation Studio — Clone Hardware 1:1 no Navegador (Web Audio API)
 * - Mesma estética, ordem dos 16 pads (A13..A16 / A01..A04), 6 abas e 3 touch strips do APK real.
 * - Rotação automática para Paisagem (Fullscreen + orientation.lock + fallback CSS rotate(90deg)).
 * - Carrega samples reais e faixa de fundo direto do celular (100% local, sem upload).
 * - Ciclo estrito de 3 tentativas: 15m -> espera 15m -> 10m -> espera 15m -> 5m -> trava total.
 * - Controle remoto via data/site-config.json (global e por ID LPW-XXXX-XXXX no Painel Admin v1.37).
 */
(function () {
  "use strict";

  const overlay = document.getElementById("mpxOverlay");
  const chassis = document.getElementById("mpxChassis");
  if (!overlay || !chassis) return;

  // ---------- Constants & Storage ----------
  const STORAGE_KEY = "lp_web_demo_state_v2";
  const DEFAULT_DURATIONS = [900, 600, 300]; // 15m, 10m, 5m
  const DEFAULT_COOLDOWN = 900; // 15m wait
  const BANKS = ["A", "B", "C", "D", "E", "F", "G", "H"];
  // MPC order exact match to real APK screenshot: bottom row A01..A04, top row A13..A16
  const MPC_RENDER_ORDER = [12, 13, 14, 15, 8, 9, 10, 11, 4, 5, 6, 7, 0, 1, 2, 3];

  const FACTORY_PADS = [
    { name: "BATTLE KICK",   note: "C5", color: "#FF1744", type: "kick",    loop: false, bars: [0.35,0.52,0.78,0.96,0.88,0.64,0.48,0.42,0.34,0.28,0.24,0.20], choke: 0 },
    { name: "GRAVE BOMMMM",  note: "C5", color: "#FF9800", type: "bass808", loop: false, bars: [0.24,0.42,0.75,0.95,0.92,0.85,0.74,0.65,0.55,0.42,0.32,0.24], choke: 1 },
    { name: "GRAVE BOMMMM",  note: "C5", color: "#FF6D00", type: "sub",     loop: false, bars: [0.32,0.58,0.88,0.96,0.80,0.68,0.56,0.45,0.38,0.30,0.25,0.20], choke: 1 },
    { name: "BEAU LATA -",   note: "C5", color: "#FFD600", type: "perc",    loop: false, bars: [0.58,0.82,0.76,0.68,0.72,0.86,0.64,0.55,0.70,0.62,0.52,0.44], choke: 0 },
    { name: "BEAT - CATRA",  note: "C5", color: "#00E5FF", type: "beat1",   loop: false, bars: [0.76,0.62,0.88,0.54,0.84,0.66,0.90,0.58,0.78,0.60,0.72,0.48], choke: 2 },
    { name: "BEAT - CONFL",  note: "C5", color: "#00B8D4", type: "beat2",   loop: false, bars: [0.46,0.52,0.44,0.60,0.48,0.54,0.42,0.58,0.46,0.50,0.92,0.88], choke: 2 },
    { name: "BEAT - FAVEL",  note: "C5", color: "#E040FB", type: "snare",   loop: false, bars: [0.55,0.72,0.64,0.78,0.68,0.75,0.60,0.70,0.62,0.58,0.48,0.40], choke: 0 },
    { name: "WICKA SCRATCH", note: "C4", color: "#FF2DA6", type: "scratch", loop: false, bars: [0.48,0.86,0.62,0.92,0.54,0.88,0.46,0.82,0.52,0.76,0.40,0.58], choke: 0 },
    { name: "BASE OLODUN",   note: "C5", color: "#76FF03", type: "olodun",  loop: false, bars: [0.42,0.48,0.44,0.52,0.46,0.50,0.42,0.48,0.92,0.88,0.95,0.82], choke: 2 },
    { name: "ATABAK MASCO",  note: "C5", color: "#00E676", type: "atabaque",loop: false, bars: [0.64,0.78,0.58,0.72,0.66,0.82,0.60,0.74,0.62,0.70,0.54,0.48], choke: 0 },
    { name: "BATIDINHA DE",  note: "C5", color: "#00E5FF", type: "hat",     loop: false, bars: [0.72,0.84,0.68,0.88,0.74,0.86,0.70,0.82,0.68,0.76,0.64,0.58], choke: 3 },
    { name: "BEAT - POUC",   note: "C5", color: "#2979FF", type: "rim",     loop: false, bars: [0.44,0.62,0.52,0.78,0.46,0.64,0.94,0.72,0.48,0.58,0.44,0.38], choke: 0 },
    { name: "2 BEAT BIRIM",  note: "C5", color: "#00E5FF", type: "clap",    loop: true,  bars: [0.62,0.74,0.68,0.78,0.64,0.72,0.66,0.76,0.60,0.70,0.58,0.52], choke: 0 },
    { name: "BASE - KITD",   note: "C5", color: "#FFD600", type: "chord",   loop: true,  bars: [0.80,0.66,0.84,0.72,0.88,0.70,0.82,0.68,0.78,0.64,0.74,0.60], choke: 0 },
    { name: "BATTLE BRASS",  note: "C3", color: "#E53935", type: "brass",   loop: false, bars: [0.40,0.56,0.68,0.74,0.70,0.64,0.58,0.52,0.46,0.42,0.36,0.30], choke: 0 },
    { name: "BEAT - AFIAD",  note: "C5", color: "#FF3D57", type: "riser",   loop: false, bars: [0.22,0.28,0.36,0.44,0.54,0.64,0.74,0.84,0.92,0.96,0.88,0.76], choke: 0 }
  ];

  const EXTRA_COLORS = ["#00E5FF","#FFD600","#E53935","#FF2DA6","#76FF03","#00E676","#2979FF","#FF9800","#E040FB","#FF1744","#00B8D4","#FF6D00","#00E5FF","#FFD600","#E53935","#9E7BFF"];

  const SEQ_ROWS = [
    { label: "KICK",   padIdx: 0,  color: "#FF1744", pattern: [1,0,0,0,1,0,0,0,1,0,0,0,1,0,0,0] },
    { label: "808",    padIdx: 1,  color: "#FF9800", pattern: [1,0,0,0,0,0,1,0,0,0,1,0,0,0,0,0] },
    { label: "SNARE",  padIdx: 6,  color: "#FFD600", pattern: [0,0,0,0,1,0,0,0,0,0,0,0,1,0,0,0] },
    { label: "CLAP",   padIdx: 12, color: "#E040FB", pattern: [0,0,0,0,0,0,1,0,0,0,0,0,0,0,1,0] },
    { label: "HI-HAT", padIdx: 10, color: "#00E5FF", pattern: [1,0,1,0,1,0,1,1,1,0,1,0,1,0,1,0] },
    { label: "SYNTH",  padIdx: 13, color: "#00E676", pattern: [1,0,0,1,0,0,0,0,1,0,0,1,0,0,0,0] }
  ];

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
      attemptIndex: 0, // 0, 1, 2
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
      showToast("Suas 3 tentativas foram resetadas pelo administrador!");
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

  function getExternalApkUrl() {
    const extras = Array.isArray(siteDownloads?.extraLinks) ? siteDownloads.extraLinks : [];
    const first = extras.find((e) => e && e.url && /^https?:\/\//i.test(String(e.url).trim()));
    if (first) return String(first.url).trim();
    const d = String(siteDownloads?.directApkUrl || "").trim();
    return /^https?:\/\//i.test(d) ? d : "#download";
  }

  // ---------- Audio Engine (Web Audio API) ----------
  let audioCtx = null;
  let masterGain = null;
  let masterFilter = null;
  let analyser = null;
  let analyserData = null;
  const activeVoices = new Map();
  const trackAudio = new Audio();
  trackAudio.crossOrigin = "anonymous";
  let trackObjectUrl = null;
  let trackGainNode = null;
  let trackSourceNode = null;

  function ensureAudio() {
    if (!audioCtx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      audioCtx = new AC();
      masterFilter = audioCtx.createBiquadFilter();
      masterFilter.type = "lowpass";
      masterFilter.frequency.value = 18000;
      masterFilter.Q.value = 0.8;

      masterGain = audioCtx.createGain();
      masterGain.gain.value = masterVol;

      analyser = audioCtx.createAnalyser();
      analyser.fftSize = 64;
      analyserData = new Uint8Array(analyser.frequencyBinCount);

      masterFilter.connect(masterGain);
      masterGain.connect(analyser);
      analyser.connect(audioCtx.destination);
    }
    if (audioCtx.state === "suspended") {
      audioCtx.resume().catch(() => {});
    }
    return audioCtx;
  }

  function createNoiseBuffer(ctx, duration = 0.8) {
    const len = Math.floor(ctx.sampleRate * duration);
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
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

  // ---------- Studio State ----------
  let activeTab = "MAIN"; // MAIN | GRID | SAMPLE | MIXER | FILES | PERFORM
  let currentBank = 0; // 0=A .. 7=H
  let selectedPadIndex = 0;
  let bpm = 130;
  let masterVol = 1.0;
  let lightTheme = false;
  let padEditMode = false;
  let swapSourceIdx = null;
  let slideEnabled = false;
  let selOnlyMode = false;
  let padMuteMode = false;
  let latchMode = false;
  let pitch16Mode = false;
  let rightDrawerOpen = false;
  let rightDrawerTab = "PASTAS"; // PASTAS | MIX
  let ledsEnabled = true;
  let noticeHidden = false;
  let metroEnabled = false;
  let isPlayingSeq = false;
  let seqStep = -1;
  let seqTimer = null;
  let repeatTimer = null;
  let repeatDiv = 4; // 1/16 default
  let stripPitchSemis = 0;
  let loadedLibrary = []; // { name, buffer, bars }
  let undoStack = [];
  let redoStack = [];
  let mutedPads = new Set();

  // Channel mixer gains
  const mixerChannels = [
    { name: "DRUMS", gain: 0.95, filter: 1.0, mute: false },
    { name: "BASS",  gain: 0.90, filter: 0.92, mute: false },
    { name: "PERC",  gain: 0.85, filter: 1.0, mute: false },
    { name: "SYNTH", gain: 0.80, filter: 0.95, mute: false }
  ];

  // Build 8 banks × 16 pads (128 pads)
  const banks = BANKS.map((letter, bIdx) => {
    return Array.from({ length: 16 }, (_, pIdx) => {
      if (bIdx === 0) {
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
          trimStart: 0,
          trimEnd: 1,
          loop: fp.loop,
          choke: fp.choke
        };
      }
      return {
        name: `VAZIO`,
        note: "C5",
        color: EXTRA_COLORS[pIdx],
        type: "empty",
        buffer: null,
        bars: [0.12,0.12,0.12,0.12,0.12,0.12,0.12,0.12,0.12,0.12,0.12,0.12],
        volume: 0.92,
        pitch: 0,
        trimStart: 0,
        trimEnd: 1,
        loop: false,
        choke: 0
      };
    });
  });

  function getPad(bIdx = currentBank, pIdx = selectedPadIndex) {
    return banks[bIdx][pIdx];
  }

  function channelForPad(pIdx) {
    if (pIdx === 0 || pIdx === 6 || pIdx === 12) return 0; // DRUMS
    if (pIdx === 1 || pIdx === 2 || pIdx === 14) return 1; // BASS
    if (pIdx === 3 || pIdx === 8 || pIdx === 9 || pIdx === 10 || pIdx === 11) return 2; // PERC
    return 3; // SYNTH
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
    if (seqTimer) { clearInterval(seqTimer); seqTimer = null; }
    if (repeatTimer) { clearInterval(repeatTimer); repeatTimer = null; }
    isPlayingSeq = false;
    seqStep = -1;
    if (alsoStopTrack) {
      try { trackAudio.pause(); } catch (_) {}
    }
    updateTransportUI();
    highlightSeqPlayhead(-1);
  }

  // Synth engine for Bank A factory pads
  function playFactorySynth(ctx, pad, dest, pitchOffsetSemis = 0) {
    const now = ctx.currentTime;
    const rate = Math.pow(2, (pad.pitch + pitchOffsetSemis) / 12);
    const vol = Math.max(0.01, Math.min(1.4, pad.volume));
    const g = ctx.createGain();
    g.connect(dest);
    let stopFn = () => { try { g.disconnect(); } catch (_) {} };

    if (pad.type === "kick" || pad.type === "bass808" || pad.type === "sub") {
      const osc = ctx.createOscillator();
      osc.type = pad.type === "sub" ? "triangle" : "sine";
      const baseF = pad.type === "kick" ? 155 : pad.type === "bass808" ? 115 : 78;
      osc.frequency.setValueAtTime(baseF * rate, now);
      osc.frequency.exponentialRampToValueAtTime((pad.type === "kick" ? 42 : 34) * rate, now + (pad.type === "kick" ? 0.16 : 0.36));
      const dur = pad.type === "kick" ? 0.32 : 0.65;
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
      src.connect(f);
      f.connect(g);
      src.start(now);
      src.stop(now + dur + 0.03);
      stopFn = () => { try { src.stop(); src.disconnect(); } catch (_) {} };
    } else if (pad.type === "atabaque" || pad.type === "perc" || pad.type === "olodun" || pad.type === "rim") {
      const osc = ctx.createOscillator();
      osc.type = pad.type === "rim" ? "square" : "triangle";
      const baseF = pad.type === "atabaque" ? 220 : pad.type === "olodun" ? 165 : pad.type === "rim" ? 520 : 310;
      osc.frequency.setValueAtTime(baseF * rate, now);
      osc.frequency.exponentialRampToValueAtTime(baseF * 0.45 * rate, now + 0.18);
      g.gain.setValueAtTime(vol * 0.72, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.22);
      osc.connect(g);
      osc.start(now);
      osc.stop(now + 0.25);
      stopFn = () => { try { osc.stop(); osc.disconnect(); } catch (_) {} };
    } else {
      // brass, chord, beat1, beat2, riser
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
      g.gain.setValueAtTime(vol * 0.45, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + dur);
      osc1.connect(f); osc2.connect(f); f.connect(g);
      osc1.start(now); osc2.start(now);
      osc1.stop(now + dur + 0.04); osc2.stop(now + dur + 0.04);
      stopFn = () => { try { osc1.stop(); osc2.stop(); } catch (_) {} };
    }
    return { stop: stopFn };
  }

  function triggerPad(bIdx, pIdx, pitchOverrideSemis = 0) {
    if (!canMakeSound()) {
      openStudio();
      return;
    }
    const padKey = `${bIdx}-${pIdx}`;
    if (mutedPads.has(padKey)) return;
    const ch = mixerChannels[channelForPad(pIdx)];
    if (ch.mute) return;

    const ctx = ensureAudio();
    if (!ctx || !masterFilter) return;
    const pad = banks[bIdx][pIdx];
    if (pad.type === "empty" && !pad.buffer) return;

    // Choke group stops siblings
    if (pad.choke > 0) {
      banks[bIdx].forEach((other, oi) => {
        if (other.choke === pad.choke) stopPadVoice(`${bIdx}-${oi}`);
      });
    }

    const chGain = ctx.createGain();
    chGain.gain.value = ch.gain;
    chGain.connect(masterFilter);

    const flashEl = document.querySelector(`.mpx-pad[data-idx="${pIdx}"]`);
    if (flashEl && bIdx === currentBank) {
      flashEl.classList.add("hit");
      setTimeout(() => flashEl.classList.remove("hit"), 120);
    }

    const totalPitch = pitchOverrideSemis + stripPitchSemis;
    if (pad.buffer) {
      const src = ctx.createBufferSource();
      src.buffer = pad.buffer;
      src.playbackRate.value = Math.pow(2, (pad.pitch + totalPitch) / 12);
      src.loop = !!pad.loop;
      const startSec = pad.buffer.duration * Math.max(0, Math.min(0.95, pad.trimStart));
      const endSec = pad.buffer.duration * Math.max(pad.trimStart + 0.02, Math.min(1, pad.trimEnd));
      const dur = Math.max(0.04, endSec - startSec);
      if (src.loop) {
        src.loopStart = startSec;
        src.loopEnd = endSec;
      }
      const g = ctx.createGain();
      g.gain.value = pad.volume;
      src.connect(g); g.connect(chGain);
      if (src.loop) src.start(0, startSec);
      else src.start(0, startSec, dur);
      const voice = { stop: () => { try { src.stop(); src.disconnect(); } catch (_) {} } };
      activeVoices.set(padKey, voice);
      src.onended = () => { if (activeVoices.get(padKey) === voice) activeVoices.delete(padKey); };
    } else {
      const voice = playFactorySynth(ctx, pad, chGain, totalPitch);
      activeVoices.set(padKey, voice);
    }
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

  function startSeq() {
    if (!canMakeSound()) {
      if (state.phase === "READY") startAttempt();
      if (!canMakeSound()) return;
    }
    if (seqTimer) clearInterval(seqTimer);
    isPlayingSeq = true;
    const tick = () => {
      if (!canMakeSound()) { stopAllAudio(true); return; }
      seqStep = (seqStep + 1) % 16;
      if (seqStep % 4 === 0) playMetronomeClick(seqStep === 0);
      SEQ_ROWS.forEach((row) => {
        if (row.pattern[seqStep]) triggerPad(0, row.padIdx, 0);
      });
      highlightSeqPlayhead(seqStep);
    };
    tick();
    const msPerStep = (60 / Math.max(60, Math.min(200, bpm)) / 4) * 1000;
    seqTimer = setInterval(tick, msPerStep);
    updateTransportUI();
  }

  function toggleSeq() {
    if (isPlayingSeq) {
      if (seqTimer) { clearInterval(seqTimer); seqTimer = null; }
      isPlayingSeq = false;
      seqStep = -1;
      highlightSeqPlayhead(-1);
      updateTransportUI();
    } else {
      startSeq();
    }
  }

  // ---------- Toast ----------
  function showToast(msg) {
    const t = document.getElementById("toast");
    if (!t) return;
    t.textContent = msg;
    t.classList.add("show");
    clearTimeout(t._tid);
    t._tid = setTimeout(() => t.classList.remove("show"), 2600);
  }

  // ---------- Formatters ----------
  function fmtMMSS(sec) {
    const s = Math.max(0, Math.ceil(sec));
    const m = Math.floor(s / 60);
    const r = s % 60;
    return `${String(m).padStart(2, "0")}:${String(r).padStart(2, "0")}`;
  }

  // ---------- Trial Timer Tick ----------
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
        if (state.attemptIndex >= 2) {
          state.phase = "EXHAUSTED";
          state.cooldownEndsAtMs = 0;
        } else {
          state.phase = "COOLDOWN";
          state.cooldownEndsAtMs = Date.now() + getCooldownSec() * 1000;
        }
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

  // ---------- Auto Landscape Rotation + Fullscreen ----------
  function syncOrientationClass() {
    const isOpen = overlay.classList.contains("open");
    if (!isOpen) {
      overlay.classList.remove("force-rotate");
      return;
    }
    const isPortrait = window.innerHeight > window.innerWidth;
    overlay.classList.toggle("force-rotate", isPortrait);
  }

  window.addEventListener("resize", syncOrientationClass);
  window.addEventListener("orientationchange", () => setTimeout(syncOrientationClass, 120));

  function openStudio() {
    overlay.classList.add("open");
    document.body.style.overflow = "hidden";
    syncOrientationClass();
    try {
      if (overlay.requestFullscreen) {
        overlay.requestFullscreen().then(() => {
          try {
            if (screen.orientation && screen.orientation.lock) {
              screen.orientation.lock("landscape").catch(() => {});
            }
          } catch (_) {}
          setTimeout(syncOrientationClass, 180);
        }).catch(() => {});
      }
    } catch (_) {}
    renderAll();
    ensureAudio();
  }

  function closeStudio() {
    stopAllAudio(false);
    overlay.classList.remove("open", "force-rotate");
    document.body.style.overflow = "";
    try {
      if (screen.orientation && screen.orientation.unlock) screen.orientation.unlock();
      if (document.fullscreenElement && document.exitFullscreen) {
        document.exitFullscreen().catch(() => {});
      }
    } catch (_) {}
  }

  // ---------- DOM Refs ----------
  const $ = (id) => document.getElementById(id);

  function copyId() {
    const id = state.clientId;
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(id).then(() => showToast(`ID copiado: ${id}`)).catch(() => showToast(`Seu ID: ${id}`));
    } else {
      showToast(`Seu ID: ${id}`);
    }
  }

  // ---------- Rendering ----------
  function renderTimerUI() {
    const lockInfo = isGloballyLocked();
    const tLabel = `T${Math.min(3, state.attemptIndex + 1)}/3`;
    let timeText = fmtMMSS(state.remainingSec);
    let badgeText = `${tLabel} • ${timeText}`;
    let badgeCls = "ready";

    if (lockInfo.locked) {
      badgeText = "TRAVADA";
      badgeCls = "locked";
    } else if (state.phase === "ACTIVE") {
      badgeText = `${tLabel} • ${timeText}`;
      badgeCls = "active";
    } else if (state.phase === "COOLDOWN") {
      const left = Math.max(0, Math.ceil((state.cooldownEndsAtMs - Date.now()) / 1000));
      timeText = fmtMMSS(left);
      badgeText = `ESPERA ${timeText}`;
      badgeCls = "cooldown";
    } else if (state.phase === "EXHAUSTED") {
      timeText = "00:00";
      badgeText = "ESGOTADO";
      badgeCls = "locked";
    }

    // Inline preview card on main page
    const prevTimer = $("demoPreviewTimer");
    const prevId = $("demoPreviewId");
    const prevBadge = $("demoPreviewBadge");
    if (prevTimer) prevTimer.textContent = timeText;
    if (prevId) prevId.textContent = state.clientId;
    if (prevBadge) { prevBadge.textContent = badgeText; prevBadge.className = `mpx-trial-pill ${badgeCls}`; }

    // Inside console top bar + notice bar
    const trialBtn = $("mpxTrialBtn");
    if (trialBtn) {
      trialBtn.textContent = badgeText;
      trialBtn.className = `mpx-top-chip trial ${badgeCls}`;
    }
    const noticeText = $("mpxNoticeText");
    const noticeStart = $("mpxNoticeStartBtn");
    if (noticeText) {
      if (state.phase === "ACTIVE") {
        noticeText.textContent = `DEMO ATIVA — TENTATIVA ${state.attemptIndex + 1}/3 • TEMPO RESTANTE: ${timeText} • ID: ${state.clientId}`;
        if (noticeStart) noticeStart.style.display = "none";
      } else if (state.phase === "READY") {
        const mins = Math.round((getDurations()[state.attemptIndex] || 900) / 60);
        noticeText.textContent = `TENTATIVA ${state.attemptIndex + 1}/3 (${mins} MIN) PRONTA • ID: ${state.clientId} — TOQUE EM INICIAR OU NOS PADS!`;
        if (noticeStart) { noticeStart.style.display = "inline-flex"; noticeStart.textContent = `▶ INICIAR (${mins}m)`; }
      } else if (state.phase === "COOLDOWN") {
        noticeText.textContent = `INTERVALO ENTRE TENTATIVAS • LIBERA EM ${timeText} • ID: ${state.clientId}`;
        if (noticeStart) noticeStart.style.display = "none";
      } else {
        noticeText.textContent = `3 TENTATIVAS CONCLUÍDAS • ID: ${state.clientId} — BAIXE O APP OFICIAL!`;
        if (noticeStart) noticeStart.style.display = "none";
      }
    }

    // Lock / Cooldown overlay
    const lockOv = $("mpxLockOverlay");
    if (lockOv) {
      const showLock = lockInfo.locked || state.phase === "COOLDOWN" || state.phase === "EXHAUSTED";
      lockOv.classList.toggle("open", showLock);
      if (showLock) {
        const lTitle = $("mpxLockTitle");
        const lMsg = $("mpxLockMsg");
        const lTime = $("mpxLockTimer");
        const lId = $("mpxLockId");
        const lPlay = $("mpxLockPlay");
        const lExt = $("mpxLockExt");
        const lWa = $("mpxLockWa");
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
      });
      bar.appendChild(b);
    });
  }

  function renderPadGrid() {
    const grid = $("mpxPadGrid");
    if (!grid) return;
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
      if (pad.loop) {
        const lp = document.createElement("span");
        lp.className = "mpx-pad-lp";
        lp.textContent = "LP ";
        right.appendChild(lp);
      }
      right.appendChild(document.createTextNode(pad.note || "C5"));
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
        if (state.phase === "READY" && !isGloballyLocked().locked) {
          startAttempt();
        }
        if (padEditMode) {
          if (swapSourceIdx === null) {
            swapSourceIdx = idx;
            showToast(`Toque em outro pad para trocar com ${bankLetter}${String(idx + 1).padStart(2, "0")}`);
          } else if (swapSourceIdx === idx) {
            swapSourceIdx = null;
          } else {
            const tmp = banks[currentBank][swapSourceIdx];
            banks[currentBank][swapSourceIdx] = banks[currentBank][idx];
            banks[currentBank][idx] = tmp;
            swapSourceIdx = null;
            showToast("Pads trocados!");
          }
          renderPadGrid();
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
          const pitchSemi = pitch16Mode ? idx - 7 : 0;
          triggerPad(currentBank, idx, pitchSemi);
        }
        updatePadSelectionIndicators();
        renderSampleEditor();
      });

      el.addEventListener("pointerenter", (e) => {
        if (slideEnabled && e.buttons > 0 && !padEditMode && !selOnlyMode && !padMuteMode) {
          selectedPadIndex = idx;
          triggerPad(currentBank, idx, pitch16Mode ? idx - 7 : 0);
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
    const stripLbl = $("mpxStripPadLabel");
    if (stripLbl) stripLbl.textContent = label;
    const mixLbl = $("mpxDrawerPadTitle");
    if (mixLbl) mixLbl.textContent = `${label} ${getPad().name}`;
  }

  function renderSeqGrid() {
    const grid = $("mpxSeqGrid");
    if (!grid) return;
    grid.innerHTML = "";
    SEQ_ROWS.forEach((row, rIdx) => {
      const rEl = document.createElement("div");
      rEl.className = "mpx-seq-row";
      const lbl = document.createElement("span");
      lbl.className = "mpx-seq-label";
      lbl.style.color = row.color;
      lbl.textContent = row.label;
      const steps = document.createElement("div");
      steps.className = "mpx-seq-steps";
      for (let s = 0; s < 16; s++) {
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = `mpx-step${row.pattern[s] ? " on" : ""}${s % 4 === 0 ? " beat" : ""}`;
        btn.dataset.step = String(s);
        btn.style.setProperty("--sc", row.color);
        btn.addEventListener("click", () => {
          row.pattern[s] = row.pattern[s] ? 0 : 1;
          btn.classList.toggle("on", !!row.pattern[s]);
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

  function renderSampleEditor() {
    const pad = getPad();
    const t = $("mpxSampleTitle");
    if (t) t.textContent = `${BANKS[currentBank]}${String(selectedPadIndex + 1).padStart(2, "0")} • ${pad.name}`;
    const vEl = $("mpxSampleVol"); const vLbl = $("mpxSampleVolVal");
    if (vEl) vEl.value = String(pad.volume);
    if (vLbl) vLbl.textContent = `${Math.round(pad.volume * 100)}%`;
    const pEl = $("mpxSamplePitch"); const pLbl = $("mpxSamplePitchVal");
    if (pEl) pEl.value = String(pad.pitch);
    if (pLbl) pLbl.textContent = `${pad.pitch > 0 ? "+" : ""}${pad.pitch} st`;
    const sEl = $("mpxSampleStart"); if (sEl) sEl.value = String(Math.round(pad.trimStart * 100));
    const eEl = $("mpxSampleEnd"); if (eEl) eEl.value = String(Math.round(pad.trimEnd * 100));
    const lEl = $("mpxSampleLoop"); if (lEl) lEl.checked = !!pad.loop;

    const c = $("mpxWaveCanvas");
    if (!c) return;
    const g = c.getContext("2d");
    if (!g) return;
    const w = c.width, h = c.height;
    g.fillStyle = "#0A0D12";
    g.fillRect(0, 0, w, h);
    g.strokeStyle = "#161D28";
    g.lineWidth = 1;
    for (let x = 0; x < w; x += 40) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, h); g.stroke(); }
    g.beginPath(); g.moveTo(0, h / 2); g.lineTo(w, h / 2); g.stroke();

    const color = pad.color || "#00E5FF";
    g.fillStyle = color;
    if (pad.buffer) {
      const data = pad.buffer.getChannelData(0);
      const step = Math.max(1, Math.floor(data.length / w));
      for (let x = 0; x < w; x += 2) {
        let peak = 0;
        const base = x * step;
        for (let i = 0; i < step; i += Math.max(1, Math.floor(step / 10))) {
          const v = Math.abs(data[base + i] || 0);
          if (v > peak) peak = v;
        }
        const bh = Math.max(4, peak * (h - 14));
        g.globalAlpha = 0.85;
        g.fillRect(x, (h - bh) / 2, 1.5, bh);
      }
      g.globalAlpha = 1;
    } else {
      const bars = pad.bars || [];
      const bw = Math.max(8, (w - 48) / Math.max(1, bars.length) - 6);
      bars.forEach((v, i) => {
        const bh = Math.max(8, v * (h - 24));
        g.globalAlpha = 0.8;
        g.fillRect(24 + i * (bw + 6), (h - bh) / 2, bw, bh);
      });
      g.globalAlpha = 1;
    }
    // Trim markers
    const sx = Math.round(pad.trimStart * w);
    const ex = Math.round(pad.trimEnd * w);
    g.fillStyle = "rgba(0,0,0,0.52)";
    g.fillRect(0, 0, sx, h);
    g.fillRect(ex, 0, w - ex, h);
    g.strokeStyle = "#00E676"; g.lineWidth = 2;
    g.beginPath(); g.moveTo(sx, 0); g.lineTo(sx, h); g.stroke();
    g.strokeStyle = "#FF9800"; g.lineWidth = 2;
    g.beginPath(); g.moveTo(ex, 0); g.lineTo(ex, h); g.stroke();
  }

  function renderMixer() {
    const row = $("mpxMixerGrid");
    if (!row) return;
    row.innerHTML = "";
    mixerChannels.forEach((ch, idx) => {
      const card = document.createElement("div");
      card.className = "mpx-mix-ch";
      card.innerHTML = `
        <div class="mpx-mix-title">${ch.name}</div>
        <button type="button" class="mpx-mix-mute${ch.mute ? " on" : ""}" data-ch="${idx}">${ch.mute ? "MUTED" : "ON"}</button>
        <input type="range" class="mpx-mix-fader" min="0" max="1.2" step="0.02" value="${ch.gain}" data-ch="${idx}" aria-label="Volume ${ch.name}" />
        <div class="mpx-mix-val">${Math.round(ch.gain * 100)}%</div>
      `;
      card.querySelector(".mpx-mix-mute").addEventListener("click", () => {
        ch.mute = !ch.mute;
        renderMixer();
      });
      card.querySelector(".mpx-mix-fader").addEventListener("input", (e) => {
        ch.gain = parseFloat(e.target.value);
        card.querySelector(".mpx-mix-val").textContent = `${Math.round(ch.gain * 100)}%`;
      });
      row.appendChild(card);
    });
    const mCard = document.createElement("div");
    mCard.className = "mpx-mix-ch master";
    mCard.innerHTML = `
      <div class="mpx-mix-title">MASTER</div>
      <span class="mpx-mix-mute master-tag">OUT</span>
      <input type="range" class="mpx-mix-fader" min="0" max="1.3" step="0.02" value="${masterVol}" aria-label="Volume Master" />
      <div class="mpx-mix-val">${Math.round(masterVol * 100)}%</div>
    `;
    mCard.querySelector(".mpx-mix-fader").addEventListener("input", (e) => {
      masterVol = parseFloat(e.target.value);
      if (masterGain) masterGain.gain.value = masterVol;
      mCard.querySelector(".mpx-mix-val").textContent = `${Math.round(masterVol * 100)}%`;
      const topVol = $("mpxMasterPct");
      if (topVol) topVol.textContent = `${Math.round(masterVol * 100)}%`;
    });
    row.appendChild(mCard);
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
      emp.textContent = "Nenhum sample carregado ainda. Toque em '+ Carregar Áudios' para importar MP3/WAV/OGG direto do celular.";
      list.appendChild(emp);
      return;
    }
    loadedLibrary.forEach((item) => {
      const row = document.createElement("div");
      row.className = "mpx-lib-item";
      const nm = document.createElement("span");
      nm.textContent = item.name;
      const send = document.createElement("button");
      send.type = "button";
      send.textContent = `→ ${BANKS[currentBank]}${String(selectedPadIndex + 1).padStart(2, "0")}`;
      send.addEventListener("click", () => {
        const pad = getPad();
        pad.name = item.name.slice(0, 13).toUpperCase();
        pad.type = "sample";
        pad.buffer = item.buffer;
        pad.bars = item.bars;
        pad.trimStart = 0;
        pad.trimEnd = 1;
        renderPadGrid();
        renderSampleEditor();
        showToast(`Enviado para ${BANKS[currentBank]}${String(selectedPadIndex + 1).padStart(2, "0")}`);
      });
      row.append(nm, send);
      list.appendChild(row);
    });
  }

  function updateTransportUI() {
    const bpmVal = $("mpxBpmVal"); if (bpmVal) bpmVal.textContent = String(Math.round(bpm));
    const playBtn = $("mpxPlayBtn"); if (playBtn) playBtn.classList.toggle("active", isPlayingSeq);
    const clkBtn = $("mpxClkBtn"); if (clkBtn) clkBtn.classList.toggle("active", metroEnabled);
    const topVol = $("mpxMasterPct"); if (topVol) topVol.textContent = `${Math.round(masterVol * 100)}%`;
  }

  function switchTab(tab) {
    activeTab = tab;
    document.querySelectorAll(".mpx-tab-btn").forEach((b) => {
      b.classList.toggle("active", b.dataset.tab === tab);
    });
    document.querySelectorAll(".mpx-view").forEach((v) => {
      v.classList.toggle("active", v.dataset.view === tab);
    });
    if (tab === "SAMPLE") renderSampleEditor();
    if (tab === "MIXER") renderMixer();
    if (tab === "GRID") renderSeqGrid();
  }

  function renderAll() {
    chassis.classList.toggle("light-theme", lightTheme);
    chassis.classList.toggle("leds-off", !ledsEnabled);
    renderBanks();
    renderPadGrid();
    renderSeqGrid();
    renderSampleEditor();
    renderMixer();
    renderDrawer();
    updateTransportUI();
    renderTimerUI();
    switchTab(activeTab);
  }

  // ---------- Audio Import ----------
  async function importFilesToBank(files, sendSequential) {
    const ctx = ensureAudio();
    if (!ctx || !files || files.length === 0) return;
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
          pad.trimStart = 0;
          pad.trimEnd = 1;
          targetPad = (targetPad + 1) % 16;
        }
      } catch (_) {
        showToast(`Não foi possível ler: ${file.name}`);
      }
    }
    renderPadGrid();
    renderDrawer();
    renderSampleEditor();
    showToast(`${files.length} áudio(s) carregado(s) localmente!`);
  }

  // ---------- Live Meter Animation ----------
  function animateMeter() {
    const meter = $("mpxAudioLeds");
    if (meter && overlay.classList.contains("open")) {
      let level = 0;
      if (analyser && analyserData && (activeVoices.size > 0 || !trackAudio.paused)) {
        analyser.getByteFrequencyData(analyserData);
        let sum = 0;
        for (let i = 0; i < analyserData.length; i++) sum += analyserData[i];
        level = Math.min(1, (sum / analyserData.length) / 140);
      }
      const dots = meter.children;
      const lit = Math.round(level * dots.length);
      for (let i = 0; i < dots.length; i++) {
        dots[i].classList.toggle("lit", i < lit);
      }
    }
    requestAnimationFrame(animateMeter);
  }
  requestAnimationFrame(animateMeter);

  // ---------- Wire Events ----------
  document.getElementById("demoOpenStudioBtn")?.addEventListener("click", openStudio);
  document.getElementById("demoPreviewCopyId")?.addEventListener("click", copyId);
  document.querySelectorAll('a[href="#demo"]').forEach((a) => {
    a.addEventListener("click", (e) => {
      e.preventDefault();
      openStudio();
    });
  });

  $("mpxExitBtn")?.addEventListener("click", closeStudio);
  $("mpxRotateBtn")?.addEventListener("click", () => {
    overlay.classList.toggle("force-rotate");
  });
  $("mpxNoticeCloseBtn")?.addEventListener("click", () => {
    noticeHidden = true;
    const n = $("mpxNoticeBar"); if (n) n.style.display = "none";
  });
  $("mpxTrialBtn")?.addEventListener("click", () => {
    const n = $("mpxNoticeBar");
    if (n) n.style.display = n.style.display === "none" ? "flex" : "none";
    copyId();
  });
  $("mpxNoticeCopyBtn")?.addEventListener("click", copyId);
  $("mpxNoticeStartBtn")?.addEventListener("click", startAttempt);
  $("mpxLockCopyId")?.addEventListener("click", copyId);

  $("mpxBpmMinus")?.addEventListener("click", () => {
    bpm = Math.max(60, bpm - 1);
    updateTransportUI();
    if (isPlayingSeq) startSeq();
  });
  $("mpxBpmPlus")?.addEventListener("click", () => {
    bpm = Math.min(200, bpm + 1);
    updateTransportUI();
    if (isPlayingSeq) startSeq();
  });
  $("mpxPlayBtn")?.addEventListener("click", toggleSeq);
  $("mpxStopBtn")?.addEventListener("click", () => {
    if (seqTimer) { clearInterval(seqTimer); seqTimer = null; }
    isPlayingSeq = false; seqStep = -1;
    highlightSeqPlayhead(-1);
    updateTransportUI();
  });
  $("mpxStopAllBtn")?.addEventListener("click", () => stopAllAudio(true));
  $("mpxClkBtn")?.addEventListener("click", () => {
    metroEnabled = !metroEnabled;
    updateTransportUI();
  });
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

  // Bank Control Chips
  $("mpxChipEdit")?.addEventListener("click", (e) => {
    padEditMode = !padEditMode; swapSourceIdx = null;
    e.currentTarget.classList.toggle("on", padEditMode);
    renderPadGrid();
  });
  $("mpxChipFolders")?.addEventListener("click", () => {
    rightDrawerOpen = !rightDrawerOpen;
    renderDrawer();
  });
  $("mpxDrawerHandle")?.addEventListener("click", () => {
    rightDrawerOpen = !rightDrawerOpen;
    renderDrawer();
  });
  $("mpxDrawerClose")?.addEventListener("click", () => {
    rightDrawerOpen = false;
    renderDrawer();
  });
  $("mpxChipStop")?.addEventListener("click", () => stopAllAudio(true));
  $("mpxChipClear")?.addEventListener("click", () => {
    if (!confirm(`Limpar todos os pads do Banco ${BANKS[currentBank]}?`)) return;
    banks[currentBank].forEach((p) => {
      p.name = "VAZIO"; p.type = "empty"; p.buffer = null;
      p.bars = [0.12,0.12,0.12,0.12,0.12,0.12,0.12,0.12,0.12,0.12,0.12,0.12];
    });
    renderPadGrid();
    showToast(`Banco ${BANKS[currentBank]} limpo.`);
  });
  $("mpxChipColors")?.addEventListener("click", () => {
    const pad = getPad();
    const idx = EXTRA_COLORS.indexOf(pad.color);
    pad.color = EXTRA_COLORS[(idx + 1) % EXTRA_COLORS.length];
    renderPadGrid();
  });
  $("mpxChipLeds")?.addEventListener("click", (e) => {
    ledsEnabled = !ledsEnabled;
    chassis.classList.toggle("leds-off", !ledsEnabled);
    e.currentTarget.classList.toggle("on", ledsEnabled);
  });
  $("mpxChipTheme")?.addEventListener("click", () => $("mpxThemeBtn")?.click());
  $("mpxChipSel")?.addEventListener("click", (e) => {
    selOnlyMode = !selOnlyMode;
    e.currentTarget.classList.toggle("on", selOnlyMode);
  });
  $("mpxChipSlide")?.addEventListener("click", (e) => {
    slideEnabled = !slideEnabled;
    e.currentTarget.classList.toggle("on", slideEnabled);
  });
  $("mpxChipPitch16")?.addEventListener("click", (e) => {
    pitch16Mode = !pitch16Mode;
    e.currentTarget.classList.toggle("on", pitch16Mode);
  });
  $("mpxChipPerform")?.addEventListener("click", () => switchTab("PERFORM"));
  $("mpxChipPadMute")?.addEventListener("click", (e) => {
    padMuteMode = !padMuteMode;
    e.currentTarget.classList.toggle("on", padMuteMode);
  });
  $("mpxChipLatch")?.addEventListener("click", (e) => {
    latchMode = !latchMode;
    e.currentTarget.classList.toggle("on", latchMode);
  });

  // 3 Vertical Touch Strips (RPT / PAD PITCH / XYFX)
  function wireTouchStrip(id, thumbId, onMove, onRelease) {
    const el = $(id);
    const thumb = $(thumbId);
    if (!el || !thumb) return;
    let down = false;
    const handle = (clientY) => {
      const r = el.getBoundingClientRect();
      const norm = Math.max(0, Math.min(1, (clientY - r.top) / r.height));
      thumb.style.top = `${Math.round(norm * 88 + 4)}%`;
      onMove(1 - norm);
    };
    el.addEventListener("pointerdown", (e) => {
      if (!canMakeSound() && state.phase === "READY") startAttempt();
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
        const ms = (60 / Math.max(60, bpm) / repeatDiv) * 1000;
        repeatTimer = setInterval(() => triggerPad(currentBank, selectedPadIndex, 0), ms);
      }
    },
    () => { if (repeatTimer) { clearInterval(repeatTimer); repeatTimer = null; } }
  );
  wireTouchStrip("mpxStripPitch", "mpxThumbPitch",
    (val) => { stripPitchSemis = Math.round((val - 0.5) * 12); },
    () => { stripPitchSemis = 0; const t = $("mpxThumbPitch"); if (t) t.style.top = "50%"; }
  );
  wireTouchStrip("mpxStripXy", "mpxThumbXy",
    (val) => {
      if (masterFilter) {
        masterFilter.frequency.value = 180 + Math.pow(val, 2) * 17800;
      }
    },
    () => { if (masterFilter) masterFilter.frequency.value = 18000; const t = $("mpxThumbXy"); if (t) t.style.top = "50%"; }
  );

  // Sample Import inputs
  const sampleInput = $("mpxSampleImportInput");
  $("mpxImportSamplesBtn")?.addEventListener("click", () => sampleInput?.click());
  $("mpxDrawerImportBtn")?.addEventListener("click", () => sampleInput?.click());
  sampleInput?.addEventListener("change", (e) => {
    if (e.target.files?.length) importFilesToBank(e.target.files, true);
    e.target.value = "";
  });

  // Sample Editor Controls
  $("mpxSamplePreviewBtn")?.addEventListener("click", () => triggerPad(currentBank, selectedPadIndex, 0));
  $("mpxSampleReplaceBtn")?.addEventListener("click", () => $("mpxReplaceOneInput")?.click());
  $("mpxReplaceOneInput")?.addEventListener("change", (e) => {
    if (e.target.files?.length) importFilesToBank([e.target.files[0]], true);
    e.target.value = "";
  });
  $("mpxSampleVol")?.addEventListener("input", (e) => {
    getPad().volume = parseFloat(e.target.value);
    const l = $("mpxSampleVolVal"); if (l) l.textContent = `${Math.round(getPad().volume * 100)}%`;
  });
  $("mpxSamplePitch")?.addEventListener("input", (e) => {
    getPad().pitch = parseInt(e.target.value, 10) || 0;
    const l = $("mpxSamplePitchVal"); if (l) l.textContent = `${getPad().pitch > 0 ? "+" : ""}${getPad().pitch} st`;
  });
  $("mpxSampleStart")?.addEventListener("input", (e) => {
    const pad = getPad();
    pad.trimStart = Math.min(pad.trimEnd - 0.05, parseInt(e.target.value, 10) / 100);
    renderSampleEditor();
  });
  $("mpxSampleEnd")?.addEventListener("input", (e) => {
    const pad = getPad();
    pad.trimEnd = Math.max(pad.trimStart + 0.05, parseInt(e.target.value, 10) / 100);
    renderSampleEditor();
  });
  $("mpxSampleLoop")?.addEventListener("change", (e) => {
    getPad().loop = !!e.target.checked;
    renderPadGrid();
  });

  // GRID buttons
  $("mpxSeqPlayBtn")?.addEventListener("click", toggleSeq);
  $("mpxSeqClearBtn")?.addEventListener("click", () => {
    SEQ_ROWS.forEach((r) => r.pattern.fill(0));
    renderSeqGrid();
  });

  // Backing Track (FILES tab)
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
    if (!canMakeSound() && state.phase === "READY") startAttempt();
    if (!canMakeSound()) return;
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
  $("mpxTrackStopBtn")?.addEventListener("click", () => {
    trackAudio.pause(); trackAudio.currentTime = 0;
  });
  $("mpxTrackVol")?.addEventListener("input", (e) => {
    const v = parseFloat(e.target.value);
    if (trackGainNode) trackGainNode.gain.value = v;
    else trackAudio.volume = Math.min(1, v);
  });
  $("mpxTrackRate")?.addEventListener("input", (e) => {
    const r = parseFloat(e.target.value);
    trackAudio.playbackRate = r;
    const l = $("mpxTrackRateVal"); if (l) l.textContent = `${r.toFixed(2)}×`;
  });
  trackAudio.addEventListener("timeupdate", () => {
    const t = $("mpxTrackTime");
    if (t) t.textContent = `${fmtMMSS(trackAudio.currentTime)} / ${fmtMMSS(trackAudio.duration || 0)}`;
    const s = $("mpxTrackSeek");
    if (s && trackAudio.duration) s.value = String(Math.round((trackAudio.currentTime / trackAudio.duration) * 1000));
  });
  $("mpxTrackSeek")?.addEventListener("input", (e) => {
    if (trackAudio.duration) trackAudio.currentTime = (parseInt(e.target.value, 10) / 1000) * trackAudio.duration;
  });

  // XY FX Pad (PERFORM tab)
  const xyPad = $("mpxXyPad");
  const xyDot = $("mpxXyDot");
  if (xyPad && xyDot) {
    let down = false;
    const upd = (cx, cy) => {
      const r = xyPad.getBoundingClientRect();
      const nx = Math.max(0, Math.min(1, (cx - r.left) / r.width));
      const ny = Math.max(0, Math.min(1, (cy - r.top) / r.height));
      xyDot.style.left = `${Math.round(nx * 100)}%`;
      xyDot.style.top = `${Math.round(ny * 100)}%`;
      if (masterFilter) {
        masterFilter.frequency.value = 180 + Math.pow(nx, 2) * 17800;
        masterFilter.Q.value = 0.6 + (1 - ny) * 12;
      }
      const ro = $("mpxXyReadout");
      if (ro) ro.textContent = `FILTRO: ${Math.round(180 + Math.pow(nx, 2) * 17800)} Hz • RES: ${Math.round((1 - ny) * 100)}%`;
    };
    xyPad.addEventListener("pointerdown", (e) => { down = true; xyPad.setPointerCapture(e.pointerId); upd(e.clientX, e.clientY); });
    xyPad.addEventListener("pointermove", (e) => { if (down) upd(e.clientX, e.clientY); });
    xyPad.addEventListener("pointerup", () => { down = false; });
  }

  // ---------- Remote Controller Hook (called by app.js every 60s) ----------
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
    openStudio,
    closeStudio,
    stopAll() { stopAllAudio(true); },
    getClientId() { return state.clientId; }
  };

  renderAll();
})();
