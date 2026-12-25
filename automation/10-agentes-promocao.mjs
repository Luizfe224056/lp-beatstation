/**
 * LP Beatstation Studio — Motor Real dos 10 Agentes de Crescimento Orgânico (Custo R$ 0)
 *
 * Zero dependências externas (Node.js 18+ puro).
 * Executado automaticamente 24/7 via GitHub Actions cron (ou manualmente com `node 10-agentes-promocao.mjs`).
 *
 * Transparência técnica:
 * - NÃO faz spam ilegal nem injeta anúncios pagos gratuitos (isso não existe e gera banimento).
 * - Faz automação REAL e permitida: atualiza sitemap.xml, gera promo-feed.xml (RSS 2.0),
 *   aciona IndexNow (quando INDEXNOW_KEY está definida), envia post automático opcional para
 *   seu canal no Telegram (quando TELEGRAM_BOT_TOKEN e TELEGRAM_CHAT_ID estão definidos)
 *   e gera diariamente 10 pacotes de conteúdo otimizados para SEO/Shorts/Reels/WhatsApp/DMs.
 */

import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const WEBSITE_DIR = path.resolve(__dirname, "..");
const OUTPUT_DIR = path.join(__dirname, "daily-output");
const DATA_DIR = path.join(WEBSITE_DIR, "data");

let fileCfg = {};
try {
  const cfgPath = path.join(DATA_DIR, "site-config.json");
  if (fs.existsSync(cfgPath)) {
    fileCfg = JSON.parse(fs.readFileSync(cfgPath, "utf8"));
  }
} catch (_) {}

const SITE_URL = (process.env.SITE_URL || fileCfg.siteUrl || "https://luizfe224056.github.io/lp-beatstation").replace(/\/$/, "");
const PLAY_STORE_URL = fileCfg.downloads?.playStoreUrl || "https://play.google.com/store/apps/details?id=com.aistudio.beatstationxl.mpxkqt";
const FIXED_APK_URL = fileCfg.downloads?.directApkUrl || "https://github.com/Luizfe224056/lp-beatstation/releases/download/latest/LP-Beatstation-Studio-Oficial.apk";
const APP_VERSION = process.env.APP_VERSION || fileCfg.version || "33.0";
const INDEXNOW_KEY = process.env.INDEXNOW_KEY || "";
const TELEGRAM_BOT_TOKEN = process.env.TELEGRAM_BOT_TOKEN || "";
const TELEGRAM_CHAT_ID = process.env.TELEGRAM_CHAT_ID || "";

const now = new Date();
const dateIso = now.toISOString().slice(0, 10);
const dayIndex = Math.floor(now.getTime() / 86_400_000);

const angles = [
  {
    tema: "Dual Audio Bluetooth + Alto-falante em Tempo Real",
    gancho: "Você já tentou tocar pads na caixa Bluetooth e sofreu com atraso? Olha isso no celular!",
    destaque: "Toca na caixa Bluetooth e monitora no alto-falante ou fone P2 ao mesmo tempo com buffer lock-free.",
    tagsPt: "#beatmaker #djbrasil #funkbr #sampler #produçãomusical #bluetoothaudio #android",
    tagsEn: "#beatmaker #fingerdrumming #androidproducer #sampler #dualaudio #mobilemusic",
    tagsEs: "#productormusical #djandroid #sampler #ritmos #beatmakerlatino"
  },
  {
    tema: "Waveform Chopper com Zoom 64× Não-Destrutivo",
    gancho: "Tirar milissegundo de silêncio no começo do sample sem cortar o final da música!",
    destaque: "720 amostras na tela, Zoom 64x com pinça, SALVAR NO PAD 100% não-destrutivo e Delay dedicado por pad.",
    tagsPt: "#samplechopper #beatmaking #trapbr #mpc #bailefunk #androidstudio #musica",
    tagsEn: "#samplechop #mpcworkflow #boombap #trapbeats #fingerdrums #musicapp",
    tagsEs: "#samplear #beats #traplatino #produccionmusical #appdedj"
  },
  {
    tema: "128 Pads, Pitch 16 Melódico e Deslize",
    gancho: "Transforme UM único vocal ou 808 em 16 tons diferentes na grade inteira!",
    destaque: "8 bancos (A–H), layout 4×4 MAX fixo, PITCH 16, DESLIZE contínuo e Key Lock sem desafinar.",
    tagsPt: "#pitch16 #pads3d #funkautomotivo #djsbrasil #808bass #producaomusical",
    tagsEn: "#808synth #pitchplay #liveperformance #beatpad #electronicmusic #producerlife",
    tagsEs: "#pads #djenvivo #bajo808 #musicaurbana #remix"
  },
  {
    tema: "Separação de Stems, Grid 16 Passos e Kits .ZIP",
    gancho: "Isole vocal e bateria direto no celular e mande o Kit .ZIP pronto para outro DJ!",
    destaque: "SLICE 4/8/16 com Zero-Cross, separação de Stems, Sequenciador 16-Step, Bounce WAV 24-bit e Kits .ZIP.",
    tagsPt: "#stems #remixer #djset #kitsgratis #wav24bit #beatmakerbrasil #baile",
    tagsEn: "#stemseparation #remix #zipkits #wavexport #sequencer #indieproducer",
    tagsEs: "#stems #acapella #djset #kitsdeaudio #secuenciador"
  },
  {
    tema: "Tema Dia/Noite, Letreiro 450sp e Skin Personalizada",
    gancho: "Coloque a logo da sua equipe atrás dos 16 pads com LEDs reativos em 60 FPS!",
    destaque: "Tema Dia (sol) e Noite, Auto-DPI 70–125%, Skin com recorte interativo e letreiro gigante até 450 sp com modo DVD.",
    tagsPt: "#skins #letreiroled #djpersonalizado #somautomotivo #equipe #lpbeatstation",
    tagsEn: "#customskins #ledvisualizer #stageapp #djgear #mobileproducer #musictech",
    tagsEs: "#personalizacion #lucesled #dj #estudioenelcelular #beatstation"
  }
];

const angle = angles[dayIndex % angles.length];

// --- Agente 01: SEO & Sitemap Keeper ---
function runAgent01Sitemap() {
  const sitemapPath = path.join(WEBSITE_DIR, "sitemap.xml");
  if (!fs.existsSync(sitemapPath)) return "sitemap.xml não encontrado.";
  const xml = fs.readFileSync(sitemapPath, "utf8");
  const updated = xml.replace(/<lastmod>[^<]+<\/lastmod>/g, `<lastmod>${dateIso}</lastmod>`);
  fs.writeFileSync(sitemapPath, updated, "utf8");
  return `sitemap.xml atualizado com <lastmod>${dateIso}</lastmod> (URL base: ${SITE_URL}).`;
}

// --- Agente 02: IndexNow Instant Pinger ---
async function runAgent02IndexNow() {
  if (!INDEXNOW_KEY || SITE_URL.includes("SEU-USUARIO")) {
    return "Em espera: defina SITE_URL real e INDEXNOW_KEY nos GitHub Secrets para ping automático real no Bing/IndexNow.";
  }
  try {
    const host = new URL(SITE_URL).host;
    const payload = {
      host,
      key: INDEXNOW_KEY,
      keyLocation: `${SITE_URL}/${INDEXNOW_KEY}.txt`,
      urlList: [`${SITE_URL}/`, `${SITE_URL}/agentes.html`, `${SITE_URL}/sitemap.xml`]
    };
    const res = await fetch("https://api.indexnow.org/indexnow", {
      method: "POST",
      headers: { "Content-Type": "application/json; charset=utf-8" },
      body: JSON.stringify(payload)
    });
    return `IndexNow respondeu HTTP ${res.status} para ${payload.urlList.length} URLs.`;
  } catch (err) {
    return `Falha no ping IndexNow: ${err.message}`;
  }
}

// --- Agente 07: Opcional Telegram Bot Auto-Broadcast ---
async function runAgent07Telegram(text) {
  if (!TELEGRAM_BOT_TOKEN || !TELEGRAM_CHAT_ID) {
    return { sent: false, note: "Pronto para copiar (opcional: configure TELEGRAM_BOT_TOKEN e TELEGRAM_CHAT_ID para disparo automático 100% grátis)." };
  }
  try {
    const url = `https://api.telegram.org/bot${TELEGRAM_BOT_TOKEN}/sendMessage`;
    const res = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        chat_id: TELEGRAM_CHAT_ID,
        text,
        disable_web_page_preview: false
      })
    });
    return { sent: res.ok, note: `Telegram Bot API respondeu HTTP ${res.status}.` };
  } catch (err) {
    return { sent: false, note: `Erro Telegram API: ${err.message}` };
  }
}

// --- Agente 08: Gerador de Feed RSS 2.0 real (promo-feed.xml) ---
function runAgent08RssFeed(summaryItem) {
  const feedPath = path.join(WEBSITE_DIR, "promo-feed.xml");
  const esc = (s) =>
    s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
  const rss = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0">
  <channel>
    <title>LP Beatstation Studio — Novidades &amp; Dicas</title>
    <link>${esc(SITE_URL)}</link>
    <description>Feed oficial de novidades, tutoriais e campanhas orgânicas do LP Beatstation Studio (v${esc(APP_VERSION)}).</description>
    <language>pt-BR</language>
    <lastBuildDate>${now.toUTCString()}</lastBuildDate>
    <item>
      <title>${esc(`LP Beatstation Studio v${APP_VERSION}: ${angle.tema}`)}</title>
      <link>${esc(SITE_URL)}/#download</link>
      <guid isPermaLink="false">lp-beatstation-${dateIso}</guid>
      <pubDate>${now.toUTCString()}</pubDate>
      <description>${esc(summaryItem)}</description>
    </item>
  </channel>
</rss>
`;
  fs.writeFileSync(feedPath, rss, "utf8");
  return "promo-feed.xml atualizado (pronto para conectar grátis em Buffer, IFTTT, Zapier, Bluesky ou Mastodon).";
}

async function main() {
  fs.mkdirSync(OUTPUT_DIR, { recursive: true });
  fs.mkdirSync(DATA_DIR, { recursive: true });

  const ag1Out = runAgent01Sitemap();
  const ag2Out = await runAgent02IndexNow();

  const whatsappText =
    `🔥 *LP Beatstation Studio v${APP_VERSION} (Android)*\n\n` +
    `Hoje o destaque é: *${angle.tema}*\n` +
    `${angle.destaque}\n\n` +
    `✅ Banco A grátis (+3 áudios seus)\n` +
    `✅ 128 Pads, Zoom 64×, 808 Synth, Stems e WAV 24-bit\n\n` +
    `▶ Google Play: ${PLAY_STORE_URL}\n` +
    `🌐 Site oficial: ${SITE_URL}`;

  const ag7Result = await runAgent07Telegram(whatsappText);
  const ag8Out = runAgent08RssFeed(`${angle.gancho} ${angle.destaque} Baixe grátis no site oficial.`);

  const agents = [
    {
      id: "01",
      name: "Agente 01 — SEO & Sitemap Keeper",
      mode: "auto",
      modeLabel: "Auto 100% Grátis",
      output: ag1Out
    },
    {
      id: "02",
      name: "Agente 02 — IndexNow Instant Pinger",
      mode: "api",
      modeLabel: INDEXNOW_KEY ? "Auto Ativo" : "API Grátis Opcional",
      output: ag2Out
    },
    {
      id: "03",
      name: "Agente 03 — Roteirista YouTube Shorts (25s)",
      mode: "copy",
      modeLabel: "Roteiro Diário Pronto",
      output:
        `[0-3s GANCHO] "${angle.gancho}"\n` +
        `[3-15s DEMO] Grave a tela em modo paisagem usando o recurso: ${angle.tema}.\n` +
        `[15-22s PROVA] Mostre o áudio limpo e a frase: "${angle.destaque}"\n` +
        `[22-25s CTA] "Link grátis no comentário fixado — LP Beatstation Studio!"\n\n` +
        `Tags: ${angle.tagsPt}`
    },
    {
      id: "04",
      name: "Agente 04 — Criador TikTok & Reels",
      mode: "copy",
      modeLabel: "Legenda Viral Pronta",
      output:
        `${angle.gancho}\n\n` +
        `${angle.destaque}\n` +
        `E o melhor: o Banco A é grátis com até 3 áudios seus direto do celular!\n\n` +
        `👇 Comente "PADS" que eu mando o link direto ou acesse na bio:\n${SITE_URL}\n\n${angle.tagsPt}`
    },
    {
      id: "05",
      name: "Agente 05 — Especialista em Carrossel Instagram",
      mode: "copy",
      modeLabel: "5 Slides Prontos",
      output:
        `Slide 1 (Capa): ${angle.tema} direto no Android 🎛️\n` +
        `Slide 2 (Dor): App de pad travando ou atrasando no Bluetooth acaba com o show.\n` +
        `Slide 3 (Solução): ${angle.destaque}\n` +
        `Slide 4 (Extra): 128 Pads, Zoom 64×, 808 Synth, Stems e Bounce WAV 24-bit.\n` +
        `Slide 5 (CTA): Teste grátis o Banco A hoje → ${SITE_URL}`
    },
    {
      id: "06",
      name: "Agente 06 — Comunidades & Fóruns (Reddit / Discord)",
      mode: "copy",
      modeLabel: "Post Educativo (Anti-Spam)",
      output:
        `Título: Fiz um sampler standalone para Android focado em palco (${angle.tema})\n\n` +
        `Fala galera! Queria compartilhar uma dica técnica que implementei no LP Beatstation Studio (v${APP_VERSION}): ${angle.destaque}\n` +
        `O Banco A (+3 áudios próprios) é grátis pra quem quiser testar e me dar feedback real de latência no aparelho de vocês: ${SITE_URL}`
    },
    {
      id: "07",
      name: "Agente 07 — Broadcast WhatsApp & Telegram",
      mode: ag7Result.sent ? "auto" : "api",
      modeLabel: ag7Result.sent ? "Enviado Auto" : "Pronto + Bot Opcional",
      output: `${whatsappText}\n\n[Status Bot Telegram]: ${ag7Result.note}`
    },
    {
      id: "08",
      name: "Agente 08 — Sindicador RSS (Buffer / IFTTT / Bluesky)",
      mode: "auto",
      modeLabel: "Auto 100% Grátis",
      output: `${ag8Out}\nEndpoint: ${SITE_URL}/promo-feed.xml`
    },
    {
      id: "09",
      name: "Agente 09 — Cluster de Hashtags (PT / EN / ES)",
      mode: "auto",
      modeLabel: "Rotação Diária",
      output: `PT-BR:\n${angle.tagsPt}\n\nEN:\n${angle.tagsEn}\n\nES:\n${angle.tagsEs}`
    },
    {
      id: "10",
      name: "Agente 10 — Pitch para DJs & Criadores (Parceria R$0)",
      mode: "copy",
      modeLabel: "DM Personalizada",
      output:
        `Salve [NOME]! Acompanho seus vídeos de [ESTILO] e curti demais sua pegada.\n` +
        `Sou criador do LP Beatstation Studio (sampler Android 128 pads com ${angle.tema}).\n` +
        `Posso liberar uma chave VIP anual grátis pra você testar no seu setup e, se curtir de verdade, gravar um review sincero? Link: ${SITE_URL}`
    }
  ];

  const reportJson = {
    generatedAt: now.toISOString(),
    date: dateIso,
    version: APP_VERSION,
    siteUrl: SITE_URL,
    themeOfDay: angle.tema,
    agents
  };

  fs.writeFileSync(path.join(DATA_DIR, "latest-campaign.json"), JSON.stringify(reportJson, null, 2), "utf8");

  const md = [
    `# Campanha Orgânica Diária — LP Beatstation Studio (${dateIso})`,
    `- **Versão:** v${APP_VERSION}`,
    `- **Tema do Dia:** ${angle.tema}`,
    `- **Site:** ${SITE_URL}`,
    "",
    ...agents.map((a) => `## ${a.name} (${a.modeLabel})\n\`\`\`text\n${a.output}\n\`\`\`\n`)
  ].join("\n");

  fs.writeFileSync(path.join(OUTPUT_DIR, `campanha-${dateIso}.md`), md, "utf8");
  console.log(`[OK] 10 agentes executados com sucesso para ${dateIso} (${angle.tema}).`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
