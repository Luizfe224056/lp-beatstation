/**
 * LP Beatstation Studio — Gerador Autonomo de Imagens & Video Reels (FFmpeg)
 *
 * Gera automaticamente todos os dias (zero dependencias npm, sem custo):
 * 1. automation/generated/post-feed-1080x1080.jpg   (Instagram / Facebook Feed)
 * 2. automation/generated/story-reel-1080x1920.jpg  (Stories / TikTok / Status WhatsApp)
 * 3. automation/generated/reel-promo-1080x1920.mp4  (Reels / Shorts / TikTok 12s H.264 + AAC 120 BPM)
 */

import fs from "node:fs";
import path from "node:path";
import os from "node:os";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const WEBSITE_DIR = path.resolve(__dirname, "..");
const PAYLOAD_PATH = path.join(__dirname, "daily-output", "ad-payload.json");
const SHOTS_DIR = path.join(WEBSITE_DIR, "assets", "screenshots");
const GEN_DIR = path.join(__dirname, "generated");
const TMP_DIR = fs.mkdtempSync(path.join(os.tmpdir(), "lp-media-"));

function findFont() {
  const candidates = [
    "/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf",
    "/usr/share/fonts/truetype/liberation/LiberationSans-Bold.ttf",
    "/usr/share/fonts/truetype/ubuntu/Ubuntu-B.ttf"
  ];
  return candidates.find((p) => fs.existsSync(p)) || candidates[0];
}

function listScreenshots() {
  if (!fs.existsSync(SHOTS_DIR)) return [];
  return fs
    .readdirSync(SHOTS_DIR)
    .filter((f) => /\.(jpg|jpeg|png)$/i.test(f))
    .sort()
    .map((f) => path.join(SHOTS_DIR, f));
}

function wrapLines(raw, maxCharsPerLine = 26, maxLines = 2) {
  const words = String(raw || "").trim().split(/\s+/).filter(Boolean);
  const lines = [];
  let cur = "";
  for (const w of words) {
    if (!cur) {
      cur = w;
    } else if ((cur + " " + w).length <= maxCharsPerLine) {
      cur += " " + w;
    } else {
      lines.push(cur);
      if (lines.length >= maxLines) {
        cur = "";
        break;
      }
      cur = w;
    }
  }
  if (cur && lines.length < maxLines) lines.push(cur);
  return lines;
}

function writeTextFile(name, text) {
  const p = path.join(TMP_DIR, name);
  fs.writeFileSync(p, String(text || "").replace(/[\r\n]+/g, " ").trim(), "utf8");
  return p;
}

function buildCenteredTextFilters(lines, { font, prefix, fontsize, fontcolor, startY, lineStep, shadow }) {
  return lines.map((line, i) => {
    const tf = writeTextFile(`${prefix}_${i}.txt`, line);
    const sh = shadow ? `:shadowcolor=black@0.8:shadowx=0:shadowy=${shadow}` : "";
    return `drawtext=fontfile='${font}':textfile='${tf}':fontsize=${fontsize}:fontcolor=${fontcolor}:x=(w-text_w)/2:y=${startY + i * lineStep}${sh}`;
  });
}

function runFfmpeg(args, label) {
  try {
    execFileSync("ffmpeg", ["-y", "-hide_banner", "-loglevel", "error", ...args], { stdio: "pipe" });
    console.log(`[OK] ${label}`);
  } catch (err) {
    const stderr = err.stderr ? err.stderr.toString("utf8") : err.message;
    throw new Error(`Falha ao gerar ${label}: ${stderr}`);
  }
}

function safeHost(siteUrl) {
  try {
    return new URL(siteUrl).host.toUpperCase();
  } catch (_) {
    return "LP-BEATSTATION.VERCEL.APP";
  }
}

function main() {
  if (!fs.existsSync(PAYLOAD_PATH)) {
    throw new Error("ad-payload.json nao encontrado. Execute 10-agentes-promocao.mjs primeiro.");
  }
  const payload = JSON.parse(fs.readFileSync(PAYLOAD_PATH, "utf8"));
  const shots = listScreenshots();
  if (shots.length === 0) {
    throw new Error("Nenhuma screenshot encontrada em assets/screenshots/.");
  }

  fs.mkdirSync(GEN_DIR, { recursive: true });
  const font = findFont();
  const dayIdx = Number.isFinite(Number(payload.dayIndex)) ? Number(payload.dayIndex) : 0;
  const idxs = Array.isArray(payload.screenshotIndexes) && payload.screenshotIndexes.length >= 3
    ? payload.screenshotIndexes
    : [dayIdx % shots.length, (dayIdx + 1) % shots.length, (dayIdx + 2) % shots.length];

  const shotA = shots[Math.abs(idxs[0]) % shots.length];
  const shotB = shots[Math.abs(idxs[1]) % shots.length];
  const shotC = shots[Math.abs(idxs[2]) % shots.length];

  const badgeTxt = writeTextFile("badge.txt", `LP BEATSTATION STUDIO  •  v${payload.appVersion}`);
  const headLines = wrapLines(payload.headline || "128 PADS NO ANDROID", 20, 2);
  const subLines = wrapLines(payload.subheadline || "Estudio movel profissional com audio limpo", 38, 2);
  const ctaTxt = writeTextFile("cta.txt", `TESTE GRATIS  •  ${safeHost(payload.siteUrl)}`);
  const footerTxt = writeTextFile("footer.txt", "128 PADS  •  ZOOM 64x  •  SAIDA DUPLA BT  •  WAV 24-BIT");

  // 1) POST FEED 1080x1080 (Instagram / Facebook / Telegram)
  const feedOut = path.join(GEN_DIR, "post-feed-1080x1080.jpg");
  const feedHeadFilters = buildCenteredTextFilters(headLines, {
    font, prefix: "feed_h", fontsize: 56, fontcolor: "white",
    startY: headLines.length === 1 ? 175 : 148, lineStep: 68, shadow: 4
  });
  const feedSubFilters = buildCenteredTextFilters(subLines, {
    font, prefix: "feed_s", fontsize: 28, fontcolor: "0xCBD5E1",
    startY: subLines.length === 1 ? 318 : 302, lineStep: 38, shadow: 2
  });
  const feedFilter = [
    "[0:v]split=2[bgi][fgi]",
    "[bgi]scale=1080:1080:force_original_aspect_ratio=increase,crop=1080:1080,boxblur=26:6,eq=brightness=-0.34:saturation=1.2[bg]",
    "[fgi]scale=980:540:force_original_aspect_ratio=decrease[fg]",
    "[bg][fg]overlay=(W-w)/2:(H-h)/2+110[comp]",
    [
      "[comp]drawbox=x=0:y=0:w=1080:h=8:color=0x00E5FF@0.95:t=fill",
      "drawbox=x=0:y=985:w=1080:h=95:color=0x080D16@0.96:t=fill",
      "drawbox=x=0:y=985:w=1080:h=3:color=0x00E5FF@0.75:t=fill",
      "drawbox=x=60:y=56:w=600:h=54:color=0x08101C@0.9:t=fill",
      "drawbox=x=60:y=56:w=600:h=54:color=0x00E5FF@0.85:t=2",
      `drawtext=fontfile='${font}':textfile='${badgeTxt}':fontsize=24:fontcolor=0x00E5FF:x=86:y=71`,
      ...feedHeadFilters,
      ...feedSubFilters,
      `drawtext=fontfile='${font}':textfile='${ctaTxt}':fontsize=27:fontcolor=0x00E676:x=(w-text_w)/2:y=1018`
    ].join(",")
  ].join(";");

  runFfmpeg(
    ["-i", shotA, "-filter_complex", feedFilter, "-frames:v", "1", "-q:v", "3", feedOut],
    "post-feed-1080x1080.jpg"
  );

  // 2) STORY / REELS COVER 1080x1920
  const storyOut = path.join(GEN_DIR, "story-reel-1080x1920.jpg");
  const storyHeadFilters = buildCenteredTextFilters(headLines, {
    font, prefix: "story_h", fontsize: 60, fontcolor: "white",
    startY: headLines.length === 1 ? 390 : 356, lineStep: 74, shadow: 4
  });
  const storySubFilters = buildCenteredTextFilters(subLines, {
    font, prefix: "story_s", fontsize: 31, fontcolor: "0xDCE7F5",
    startY: subLines.length === 1 ? 578 : 556, lineStep: 44, shadow: 2
  });
  const storyFilter = [
    "[0:v]split=2[bgi][fgi]",
    "[bgi]scale=1080:1920:force_original_aspect_ratio=increase,crop=1080:1920,boxblur=30:8,eq=brightness=-0.36:saturation=1.25[bg]",
    "[fgi]scale=1000:640:force_original_aspect_ratio=decrease[fg]",
    "[bg][fg]overlay=(W-w)/2:(H-h)/2+80[comp]",
    [
      "[comp]drawbox=x=0:y=0:w=1080:h=10:color=0x00E5FF@0.95:t=fill",
      "drawbox=x=90:y=220:w=900:h=68:color=0x08101C@0.9:t=fill",
      "drawbox=x=90:y=220:w=900:h=68:color=0x00E5FF@0.85:t=2",
      `drawtext=fontfile='${font}':textfile='${badgeTxt}':fontsize=30:fontcolor=0x00E5FF:x=(w-text_w)/2:y=240`,
      ...storyHeadFilters,
      ...storySubFilters,
      "drawbox=x=70:y=1460:w=940:h=96:color=0x00E5FF@0.96:t=fill",
      `drawtext=fontfile='${font}':textfile='${ctaTxt}':fontsize=30:fontcolor=0x041218:x=(w-text_w)/2:y=1493`,
      `drawtext=fontfile='${font}':textfile='${footerTxt}':fontsize=22:fontcolor=0x9AA4B8:x=(w-text_w)/2:y=1610`
    ].join(",")
  ].join(";");

  runFfmpeg(
    ["-i", shotB, "-filter_complex", storyFilter, "-frames:v", "1", "-q:v", "3", storyOut],
    "story-reel-1080x1920.jpg"
  );

  // 3) REEL PROMO VIDEO 1080x1920 (12s, 30fps, H.264 + AAC 120 BPM beat sintetizado sem copyright)
  const videoOut = path.join(GEN_DIR, "reel-promo-1080x1920.mp4");
  const vidFilter = [
    "[0:v]scale=1080:1920:force_original_aspect_ratio=increase,crop=1080:1920,boxblur=28:6,eq=brightness=-0.38:saturation=1.2,zoompan=z='1.0':d=120:s=1080x1920:fps=30[bg0]",
    "[0:v]scale=1020:600:force_original_aspect_ratio=decrease,pad=1020:600:(ow-iw)/2:(oh-ih)/2:0x070B12,zoompan=z='min(zoom+0.0011,1.12)':x='iw/2-(iw/zoom/2)':y='ih/2-(ih/zoom/2)':d=120:s=1020x600:fps=30[fg0]",
    "[bg0][fg0]overlay=(W-w)/2:730:shortest=1[v0]",
    "[1:v]scale=1080:1920:force_original_aspect_ratio=increase,crop=1080:1920,boxblur=28:6,eq=brightness=-0.38:saturation=1.2,zoompan=z='1.0':d=120:s=1080x1920:fps=30[bg1]",
    "[1:v]scale=1020:600:force_original_aspect_ratio=decrease,pad=1020:600:(ow-iw)/2:(oh-ih)/2:0x070B12,zoompan=z='min(zoom+0.0011,1.12)':x='iw/2-(iw/zoom/2)':y='ih/2-(ih/zoom/2)':d=120:s=1020x600:fps=30[fg1]",
    "[bg1][fg1]overlay=(W-w)/2:730:shortest=1[v1]",
    "[2:v]scale=1080:1920:force_original_aspect_ratio=increase,crop=1080:1920,boxblur=28:6,eq=brightness=-0.38:saturation=1.2,zoompan=z='1.0':d=120:s=1080x1920:fps=30[bg2]",
    "[2:v]scale=1020:600:force_original_aspect_ratio=decrease,pad=1020:600:(ow-iw)/2:(oh-ih)/2:0x070B12,zoompan=z='min(zoom+0.0011,1.12)':x='iw/2-(iw/zoom/2)':y='ih/2-(ih/zoom/2)':d=120:s=1020x600:fps=30[fg2]",
    "[bg2][fg2]overlay=(W-w)/2:730:shortest=1[v2]",
    "[v0][v1][v2]concat=n=3:v=1:a=0,fps=30,format=yuv420p[vc]",
    [
      "[vc]drawbox=x=0:y=0:w=1080:h=10:color=0x00E5FF@0.95:t=fill",
      "drawbox=x=90:y=220:w=900:h=68:color=0x08101C@0.9:t=fill",
      "drawbox=x=90:y=220:w=900:h=68:color=0x00E5FF@0.85:t=2",
      `drawtext=fontfile='${font}':textfile='${badgeTxt}':fontsize=30:fontcolor=0x00E5FF:x=(w-text_w)/2:y=240`,
      ...storyHeadFilters,
      ...storySubFilters,
      "drawbox=x=70:y=1460:w=940:h=96:color=0x00E5FF@0.96:t=fill",
      `drawtext=fontfile='${font}':textfile='${ctaTxt}':fontsize=30:fontcolor=0x041218:x=(w-text_w)/2:y=1494`,
      `drawtext=fontfile='${font}':textfile='${footerTxt}':fontsize=22:fontcolor=0x9AA4B8:x=(w-text_w)/2:y=1610[vout]`
    ].join(",")
  ].join(";");

  // Batida eletronica sintetizada 120 BPM (kick + sub + hat) 100% livre de copyright
  const beatExpr =
    "0.55*sin(2*PI*(52+95*exp(-mod(t\\,0.5)*28))*t)*exp(-mod(t\\,0.5)*8)" +
    "+0.12*sin(2*PI*110*t)*exp(-mod(t+0.25\\,0.5)*14)" +
    "+0.08*(random(0)*2-1)*exp(-mod(t+0.25\\,0.25)*42)";

  runFfmpeg(
    [
      "-i", shotA,
      "-i", shotB,
      "-i", shotC,
      "-f", "lavfi", "-t", "12", "-i", `aevalsrc=${beatExpr}:s=44100:c=stereo`,
      "-filter_complex", vidFilter,
      "-map", "[vout]",
      "-map", "3:a",
      "-af", "afade=t=in:st=0:d=0.4,afade=t=out:st=10.6:d=1.4",
      "-t", "12",
      "-c:v", "libx264", "-preset", "veryfast", "-crf", "26",
      "-c:a", "aac", "-b:a", "128k",
      "-movflags", "+faststart",
      videoOut
    ],
    "reel-promo-1080x1920.mp4"
  );

  const manifest = {
    generatedAt: new Date().toISOString(),
    date: payload.date,
    theme: payload.theme,
    files: {
      feedImage: { path: "automation/generated/post-feed-1080x1080.jpg", bytes: fs.statSync(feedOut).size },
      storyImage: { path: "automation/generated/story-reel-1080x1920.jpg", bytes: fs.statSync(storyOut).size },
      reelVideo: { path: "automation/generated/reel-promo-1080x1920.mp4", bytes: fs.statSync(videoOut).size }
    }
  };
  fs.writeFileSync(path.join(GEN_DIR, "manifest.json"), JSON.stringify(manifest, null, 2), "utf8");

  fs.rmSync(TMP_DIR, { recursive: true, force: true });
  console.log("[OK] Todos os criativos diarios gerados em automation/generated/.");
}

main();
