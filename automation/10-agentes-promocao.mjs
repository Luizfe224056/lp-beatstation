/**
 * LP Beatstation Studio — Motor Autônomo dos 10 Agentes de Crescimento + IA (Gemini)
 *
 * Zero dependências externas (Node.js 20+ puro).
 * Lendo dados AO VIVO de data/site-config.json (sem versão fixa).
 *
 * Variáveis de ambiente opcionais (configurar nos GitHub Secrets):
 * - GEMINI_API_KEY  : Ativa criação diária de anúncios, ganchos e roteiros com IA real (Gemini 2.5 Flash).
 * - SITE_URL        : URL principal do site (ex.: https://lp-beatstation.vercel.app).
 * - INDEXNOW_KEY    : Notifica Bing/IndexNow instantaneamente quando o site atualiza.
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
} catch (err) {
  console.warn("[WARN] Falha ao ler site-config.json:", err.message);
}

const DEFAULT_SITE_URL = "https://lp-beatstation.vercel.app";
const SITE_URL = String(process.env.SITE_URL || fileCfg.siteUrl || DEFAULT_SITE_URL).replace(/\/$/, "");
const GITHUB_PAGES_URL = String(fileCfg.siteUrl || "https://luizfe224056.github.io/lp-beatstation").replace(/\/$/, "");
const PLAY_STORE_URL = fileCfg.downloads?.playStoreUrl || "https://play.google.com/store/apps/details?id=com.aistudio.beatstationxl.mpxkqt";
const FIXED_APK_URL = fileCfg.downloads?.directApkUrl || "https://github.com/Luizfe224056/lp-beatstation/releases/download/latest/LP-Beatstation-Studio-Oficial.apk";
const APP_VERSION = String(process.env.APP_VERSION || fileCfg.version || "39.0").trim();
const APP_BUILD = String(fileCfg.versionCode || APP_VERSION.split(".")[0] || "39").trim();
const CHANGELOG_ITEMS = Array.isArray(fileCfg.changelog) ? fileCfg.changelog.slice(0, 6) : [];
const INDEXNOW_KEY = String(process.env.INDEXNOW_KEY || "").trim();
const GEMINI_API_KEY = String(process.env.GEMINI_API_KEY || "").trim();
const TELEGRAM_CONFIGURED = Boolean(process.env.TELEGRAM_BOT_TOKEN && process.env.TELEGRAM_CHAT_ID);
const META_CONFIGURED = Boolean(process.env.META_ACCESS_TOKEN && (process.env.IG_USER_ID || process.env.FB_PAGE_ID));

const now = new Date();
const dateIso = now.toISOString().slice(0, 10);
const dayIndex = Math.floor(now.getTime() / 86_400_000);

const FALLBACK_ANGLES = [
  {
    tema: "Agulha em Tempo Real nos Pads & Opacidade 0-100%",
    headline: "AGULHA AO VIVO NOS PADS",
    subheadline: "Acompanhe cada faixa em tempo real dentro dos 128 pads",
    gancho: "Nunca mais erre a entrada de um vocal ou drop ao vivo no celular!",
    destaque: "Agulha correndo em tempo real dentro de cada pad com ajuste de transparência da onda de 0% a 100%.",
    reelScript: "0-3s: Mostre um pad tocando com a agulha correndo ao vivo. 3-10s: Ajuste a transparência da onda e dispare o segundo pad no tempo certo. 10-15s: Mostre a logo e o link na bio.",
    tagsPt: "#lpbeatstation #beatmaker #djbrasil #funkbr #sampler #pads3d #android",
    tagsEn: "#beatmaker #fingerdrumming #androidproducer #sampler #mobilemusic",
    tagsEs: "#productormusical #djandroid #sampler #ritmos #beatmakerlatino",
    screenshotIndexes: [0, 1, 2]
  },
  {
    tema: "Contagem Regressiva de 10s por Stem",
    headline: "CONTAGEM 10s POR STEM",
    subheadline: "Entre com o proximo vocal ou bateria no tempo cirurgico",
    gancho: "O recurso que salva qualquer DJ na hora de virar vocal, bateria ou grave!",
    destaque: "Quando faltam 10s para acabar um stem, todos os pads do mesmo tipo mostram a contagem regressiva na tela.",
    reelScript: "0-3s: Foque no contador 10..9..8 piscando no pad. 3-10s: Dispare o proximo beat exatamente no zero. 10-15s: Mostre o LP Beatstation Studio gratis no Banco A.",
    tagsPt: "#djbrasil #stems #bailefunk #producaomusical #samplerandroid #mixagem",
    tagsEn: "#stemmixing #liveset #beatpad #djapp #electronicmusic",
    tagsEs: "#stems #djenvivo #mezcla #pads #musicaurbana",
    screenshotIndexes: [1, 4, 2]
  },
  {
    tema: "Som Mais Forte (+3.5 dB Master) com Limiter Suave",
    headline: "+3.5 dB MASTER LIMPO",
    subheadline: "Mais pressao no grave sem estourar o som da caixa",
    gancho: "Seu sampler no celular soa baixo perto da mesa de DJ? Resolve agora!",
    destaque: "Saida master reforcada em +3.5 dB com limiter suave anti-clipping, saida dupla Bluetooth e cache ate 15 min.",
    reelScript: "0-3s: Comparacao rapido antes/depois do volume master. 3-10s: Mostre o mixer e o grave 808 batendo limpo. 10-15s: Call to action para baixar o app gratis.",
    tagsPt: "#somautomotivo #808bass #funkautomotivo #beatmakerbrasil #djs #mastering",
    tagsEn: "#808synth #bassboost #liveperformance #musictech #mobileproducer",
    tagsEs: "#bajo808 #sonido #dj #productor #beats",
    screenshotIndexes: [6, 5, 0]
  },
  {
    tema: "Ordem de Execucao & Temporizador por Faixa",
    headline: "ORDEM E TEMPO POR PAD",
    subheadline: "Organize #1, #2, #3 e acompanhe o tempo restante -M:SS",
    gancho: "Transforme seu celular em um deck profissional organizado para o show inteiro!",
    destaque: "Numere a ordem das faixas direto nos pads, ative o temporizador restante e edite com rolagem fluida em paisagem.",
    reelScript: "0-3s: Mostre os pads numerados #1 #2 #3 com cronometro -M:SS. 3-10s: Abra o menu Editar Pad com rolagem suave. 10-15s: Convide para testar a Demo Web gratis.",
    tagsPt: "#djset #showaovivo #beatmaking #trapbr #mpcandroid #lpbeatstation",
    tagsEn: "#mpcworkflow #beatmaking #livedj #fingerdrums #studioapp",
    tagsEs: "#secuenciador #djset #produccionmusical #appdedj",
    screenshotIndexes: [2, 3, 7]
  },
  {
    tema: "Saida Dupla Bluetooth + Retorno + App Auxiliar LP Stems",
    headline: "SAIDA DUPLA BLUETOOTH",
    subheadline: "Toque na caixa BT e monitore no fone ou celular ao vivo",
    gancho: "Toque sem medo na caixa Bluetooth com monitoramento dedicado em tempo real!",
    destaque: "Sincronia de 0 a 500 ms entre Bluetooth e alto-falante/P2. E use o LP Stems Studio como app auxiliar para extrair samples.",
    reelScript: "0-3s: Celular conectado na caixa Bluetooth + retorno no fone. 3-10s: Mostre o painel de Dual Audio BT e os 128 pads. 10-15s: Link na bio para baixar gratis.",
    tagsPt: "#bluetoothaudio #saidadaula #dj #funk #samplesgratis #lpstems",
    tagsEn: "#dualaudio #bluetoothdj #mobilebeats #sampler #producerlife",
    tagsEs: "#audiobluetooth #djandroid #samples #beatslatinos",
    screenshotIndexes: [5, 0, 4]
  }
];

function stripEmojisForVideo(raw, maxLen = 46) {
  return String(raw || "")
    .replace(/[\u{1F000}-\u{1FAFF}\u{2600}-\u{27BF}\u{FE0F}]/gu, "")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, maxLen);
}

function safeJsonParse(raw) {
  const cleaned = String(raw || "")
    .replace(/^```json\s*/i, "")
    .replace(/^```\s*/i, "")
    .replace(/```$/i, "")
    .trim();
  return JSON.parse(cleaned);
}

/**
 * Gera estratégia criativa diária com Gemini 2.5 Flash quando GEMINI_API_KEY está configurada.
 */
async function generateCreativeWithGemini(fallback) {
  if (!GEMINI_API_KEY) {
    return { source: "template", data: fallback };
  }

  const prompt = [
    `Voce eh diretor criativo e estrategista de trafego organico para aplicativos musicais no Brasil.`,
    `Crie uma campanha diaria inedita em Portugues do Brasil para o app principal:`,
    `- Nome principal: LP Beatstation Studio (v${APP_VERSION}, Build ${APP_BUILD})`,
    `- Site oficial: ${SITE_URL}`,
    `- Google Play: ${PLAY_STORE_URL}`,
    `- Novidades atuais: ${CHANGELOG_ITEMS.join(" | ")}`,
    `- Regra de marca: O DESTAQUE ABSOLUTO deve ser o LP Beatstation Studio. Se citar o LP Stems Studio, cite apenas como aplicativo auxiliar/complementar para extrair stems e criar samples.`,
    `- Publico-alvo: DJs, beatmakers, produtores de funk/trap/eletro/pagode, musicos no Android.`,
    `- Nao prometa coisas falsas. Destaque sempre que o Banco A e a Demo Web sao gratis.`,
    `Responda APENAS um JSON valido neste formato exato (sem markdown):`,
    `{`,
    `  "tema": "titulo curto do angulo de hoje",`,
    `  "headline": "MAXIMO 28 CARACTERES EM CAIXA ALTA SEM EMOJI PARA IMAGEM",`,
    `  "subheadline": "frase curta ate 62 caracteres sem emoji para imagem",`,
    `  "gancho": "primeira frase forte para prender atencao nos 3 primeiros segundos",`,
    `  "destaque": "explicacao objetiva e vendedora em 1 ou 2 frases",`,
    `  "instagramCaption": "legenda completa pronta para Instagram/Facebook (max 900 chars) com emojis, beneficios e chamada para acessar ${SITE_URL}",`,
    `  "reelScript": "roteiro pratico de 15 segundos (0-3s / 3-10s / 10-15s)",`,
    `  "carouselSlides": ["Slide 1...", "Slide 2...", "Slide 3...", "Slide 4...", "Slide 5..."],`,
    `  "adVariations": ["Variacao A para anuncio Meta Ads...", "Variacao B para anuncio Meta Ads..."],`,
    `  "tagsPt": "#hashtag1 #hashtag2 ...",`,
    `  "tagsEn": "#hashtag1 #hashtag2 ...",`,
    `  "tagsEs": "#hashtag1 #hashtag2 ..."`,
    `}`
  ].join("\n");

  const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${encodeURIComponent(GEMINI_API_KEY)}`;
  try {
    const res = await fetch(endpoint, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        contents: [{ parts: [{ text: prompt }] }],
        generationConfig: {
          temperature: 0.9,
          maxOutputTokens: 1200,
          responseMimeType: "application/json"
        }
      })
    });
    if (!res.ok) {
      throw new Error(`HTTP ${res.status}`);
    }
    const body = await res.json();
    const text = body?.candidates?.[0]?.content?.parts?.[0]?.text;
    if (!text) throw new Error("Resposta vazia da IA.");
    const parsed = safeJsonParse(text);
    const merged = {
      ...fallback,
      tema: String(parsed.tema || fallback.tema).trim(),
      headline: stripEmojisForVideo(parsed.headline || fallback.headline, 30).toUpperCase(),
      subheadline: stripEmojisForVideo(parsed.subheadline || fallback.subheadline, 66),
      gancho: String(parsed.gancho || fallback.gancho).trim(),
      destaque: String(parsed.destaque || fallback.destaque).trim(),
      instagramCaption: String(parsed.instagramCaption || "").trim(),
      reelScript: String(parsed.reelScript || fallback.reelScript).trim(),
      carouselSlides: Array.isArray(parsed.carouselSlides) ? parsed.carouselSlides.slice(0, 5) : null,
      adVariations: Array.isArray(parsed.adVariations) ? parsed.adVariations.slice(0, 3) : null,
      tagsPt: String(parsed.tagsPt || fallback.tagsPt).trim(),
      tagsEn: String(parsed.tagsEn || fallback.tagsEn).trim(),
      tagsEs: String(parsed.tagsEs || fallback.tagsEs).trim()
    };
    console.log(`[OK] Campanha gerada com IA Gemini (${merged.tema}).`);
    return { source: "gemini-2.5-flash", data: merged };
  } catch (err) {
    console.warn("[WARN] Gemini indisponivel, usando template inteligente:", err.message);
    return { source: "template-fallback", data: fallback };
  }
}

function runAgent01Sitemap() {
  const sitemapPath = path.join(WEBSITE_DIR, "sitemap.xml");
  if (!fs.existsSync(sitemapPath)) return "sitemap.xml nao encontrado.";
  const xml = fs.readFileSync(sitemapPath, "utf8");
  const updated = xml.replace(/<lastmod>[^<]+<\/lastmod>/g, `<lastmod>${dateIso}</lastmod>`);
  fs.writeFileSync(sitemapPath, updated, "utf8");
  return `sitemap.xml atualizado com <lastmod>${dateIso}</lastmod> (${SITE_URL}).`;
}

async function runAgent02IndexNow() {
  if (!INDEXNOW_KEY) {
    return "Em espera: defina INDEXNOW_KEY nos GitHub Secrets para ping instantaneo no Bing/IndexNow.";
  }
  try {
    const host = new URL(SITE_URL).host;
    const res = await fetch("https://api.indexnow.org/indexnow", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        host,
        key: INDEXNOW_KEY,
        keyLocation: `${SITE_URL}/${INDEXNOW_KEY}.txt`,
        urlList: [`${SITE_URL}/`, `${SITE_URL}/#download`, `${SITE_URL}/#novidades`, `${SITE_URL}/#demo`]
      })
    });
    return `IndexNow acionado para ${host} (HTTP ${res.status}).`;
  } catch (err) {
    return `Erro IndexNow: ${err.message}`;
  }
}

function runAgent08RssFeed(summaryItem, mediaImageUrl) {
  const feedPath = path.join(WEBSITE_DIR, "promo-feed.xml");
  const esc = (s) =>
    String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
  const rss = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:media="http://search.yahoo.com/mrss/">
  <channel>
    <title>LP Beatstation Studio — Novidades &amp; Anuncios</title>
    <link>${esc(SITE_URL)}</link>
    <description>Feed oficial automatico com imagens e novidades do LP Beatstation Studio (v${esc(APP_VERSION)}).</description>
    <language>pt-BR</language>
    <lastBuildDate>${now.toUTCString()}</lastBuildDate>
    <item>
      <title>${esc(`LP Beatstation Studio v${APP_VERSION}: ${summaryItem.title}`)}</title>
      <link>${esc(SITE_URL)}/#download</link>
      <guid isPermaLink="false">lp-beatstation-${dateIso}-${APP_BUILD}</guid>
      <pubDate>${now.toUTCString()}</pubDate>
      <description>${esc(summaryItem.description)}</description>
      <enclosure url="${esc(mediaImageUrl)}" type="image/jpeg" length="180000" />
      <media:content url="${esc(mediaImageUrl)}" medium="image" type="image/jpeg" />
    </item>
  </channel>
</rss>
`;
  fs.writeFileSync(feedPath, rss, "utf8");
  return "promo-feed.xml atualizado com imagem enclosure (pronto para Buffer, Make, IFTTT, Bluesky e Pinterest).";
}

async function main() {
  fs.mkdirSync(OUTPUT_DIR, { recursive: true });
  fs.mkdirSync(DATA_DIR, { recursive: true });

  const fallbackAngle = FALLBACK_ANGLES[dayIndex % FALLBACK_ANGLES.length];
  const creative = await generateCreativeWithGemini(fallbackAngle);
  const angle = creative.data;

  const socialCaption = angle.instagramCaption || [
    `🔥 ${angle.gancho}`,
    ``,
    `${angle.destaque}`,
    ``,
    `✅ LP Beatstation Studio v${APP_VERSION} (Android)`,
    `✅ 128 Pads, Agulha ao vivo, Contagem 10s por stem, +3.5 dB Master`,
    `✅ Demo Web e Banco A 100% gratis para testar agora`,
    ``,
    `👉 Acesse e baixe: ${SITE_URL}`,
    `▶ Google Play: ${PLAY_STORE_URL}`,
    ``,
    angle.tagsPt
  ].join("\n");

  const whatsappText = [
    `🔥 *LP Beatstation Studio v${APP_VERSION} (Android)*`,
    ``,
    `Destaque de hoje: *${angle.tema}*`,
    angle.destaque,
    ``,
    `✅ Banco A + Demo Web gratis`,
    `✅ 128 Pads, Zoom 64x, +3.5 dB Master e Saida Dupla Bluetooth`,
    ``,
    `🌐 Site oficial: ${SITE_URL}`,
    `▶ Google Play: ${PLAY_STORE_URL}`
  ].join("\n");

  const carouselSlides = angle.carouselSlides || [
    `Slide 1 (Capa): ${angle.headline} — direto no Android`,
    `Slide 2 (Dor): App de pad travando ou baixo acaba com o show.`,
    `Slide 3 (Solucao): ${angle.destaque}`,
    `Slide 4 (Mais recursos): 128 Pads, Zoom 64x, +3.5 dB Master, WAV 24-bit e Kits .ZIP.`,
    `Slide 5 (CTA): Teste gratis agora em ${SITE_URL}`
  ];

  const adVariations = angle.adVariations || [
    `[Anuncio A - Foco Dor/Solucao] ${angle.gancho} Conheca o LP Beatstation Studio v${APP_VERSION}: ${angle.destaque} Teste gratis: ${SITE_URL}`,
    `[Anuncio B - Foco Novidade] Novo LP Beatstation Studio v${APP_VERSION}! ${angle.tema}. Baixe o APK oficial ou na Google Play: ${SITE_URL}`
  ];

  const ag1Out = runAgent01Sitemap();
  const ag2Out = await runAgent02IndexNow();
  const mediaPublicBase = `${GITHUB_PAGES_URL}/automation/generated`;
  const feedImageUrl = `${mediaPublicBase}/post-feed-1080x1080.jpg`;
  const ag8Out = runAgent08RssFeed(
    {
      title: angle.tema,
      description: `${angle.gancho} ${angle.destaque} Teste gratis em ${SITE_URL}`
    },
    feedImageUrl
  );

  // Salva payload usado por generate-media.mjs e publish-social.mjs
  const adPayload = {
    generatedAt: now.toISOString(),
    date: dateIso,
    dayIndex,
    aiEngine: creative.source,
    appVersion: APP_VERSION,
    appBuild: APP_BUILD,
    siteUrl: SITE_URL,
    githubPagesUrl: GITHUB_PAGES_URL,
    playStoreUrl: PLAY_STORE_URL,
    directApkUrl: FIXED_APK_URL,
    theme: angle.tema,
    headline: stripEmojisForVideo(angle.headline, 30).toUpperCase(),
    subheadline: stripEmojisForVideo(angle.subheadline, 66),
    hook: angle.gancho,
    highlight: angle.destaque,
    socialCaption,
    telegramCaption: whatsappText,
    facebookCaption: `${socialCaption}\n\nLink direto: ${SITE_URL}`,
    reelCaption: `${angle.gancho}\n\n${angle.destaque}\n\nTeste gratis: ${SITE_URL}\n\n${angle.tagsPt}`,
    reelScript: angle.reelScript,
    carouselSlides,
    adVariations,
    tagsPt: angle.tagsPt,
    tagsEn: angle.tagsEn,
    tagsEs: angle.tagsEs,
    screenshotIndexes: angle.screenshotIndexes || [0, 1, 2]
  };
  fs.writeFileSync(path.join(OUTPUT_DIR, "ad-payload.json"), JSON.stringify(adPayload, null, 2), "utf8");

  const agents = [
    { id: "01", name: "Agente 01 — SEO & Sitemap Keeper", mode: "auto", modeLabel: "Auto Ativo", output: ag1Out },
    { id: "02", name: "Agente 02 — IndexNow Instant Pinger", mode: "api", modeLabel: INDEXNOW_KEY ? "Auto Ativo" : "Secret Opcional", output: ag2Out },
    { id: "03", name: "Agente 03 — Roteirista Reels / Shorts / TikTok", mode: "auto", modeLabel: creative.source === "gemini-2.5-flash" ? "IA Gemini" : "Template Pro", output: `${angle.reelScript}\n\nTags: ${angle.tagsPt}` },
    { id: "04", name: "Agente 04 — Criador de Legendas Instagram & Facebook", mode: "auto", modeLabel: META_CONFIGURED ? "Publicacao Auto" : "Pronto + Meta API", output: socialCaption },
    { id: "05", name: "Agente 05 — Carrossel 5 Slides (Instagram)", mode: "auto", modeLabel: "Pronto Diariamente", output: carouselSlides.join("\n") },
    { id: "06", name: "Agente 06 — Testes A/B para Meta Ads", mode: "auto", modeLabel: "Pronto para Impulsionar", output: adVariations.join("\n\n") },
    { id: "07", name: "Agente 07 — Broadcast Telegram & WhatsApp", mode: "api", modeLabel: TELEGRAM_CONFIGURED ? "Publicacao Auto" : "Pronto + Bot Opcional", output: whatsappText },
    { id: "08", name: "Agente 08 — Feed RSS c/ Imagem (Buffer/Make/IFTTT)", mode: "auto", modeLabel: "Auto Ativo", output: `${ag8Out}\nEndpoint: ${GITHUB_PAGES_URL}/promo-feed.xml` },
    { id: "09", name: "Agente 09 — Hashtags PT / EN / ES", mode: "auto", modeLabel: "Rotacao Diaria", output: `PT:\n${angle.tagsPt}\n\nEN:\n${angle.tagsEn}\n\nES:\n${angle.tagsEs}` },
    { id: "10", name: "Agente 10 — Gerador de Artes & Video MP4 (FFmpeg)", mode: "auto", modeLabel: "Auto Ativo", output: `Gera diariamente: post-feed-1080x1080.jpg, story-reel-1080x1920.jpg e reel-promo-1080x1920.mp4 (12s c/ batida 120 BPM).` }
  ];

  const reportJson = {
    generatedAt: now.toISOString(),
    date: dateIso,
    version: APP_VERSION,
    build: APP_BUILD,
    aiEngine: creative.source,
    siteUrl: SITE_URL,
    themeOfDay: angle.tema,
    mediaUrls: {
      feedImage: `${mediaPublicBase}/post-feed-1080x1080.jpg`,
      storyImage: `${mediaPublicBase}/story-reel-1080x1920.jpg`,
      reelVideo: `${mediaPublicBase}/reel-promo-1080x1920.mp4`
    },
    agents
  };

  fs.writeFileSync(path.join(DATA_DIR, "latest-campaign.json"), JSON.stringify(reportJson, null, 2), "utf8");

  const md = [
    `# Campanha Autonoma Diaria — LP Beatstation Studio (${dateIso})`,
    `- **Versao:** v${APP_VERSION} (Build ${APP_BUILD})`,
    `- **Motor de IA:** ${creative.source}`,
    `- **Tema do Dia:** ${angle.tema}`,
    `- **Site:** ${SITE_URL}`,
    "",
    ...agents.map((a) => `## ${a.name} (${a.modeLabel})\n\`\`\`text\n${a.output}\n\`\`\`\n`)
  ].join("\n");
  fs.writeFileSync(path.join(OUTPUT_DIR, `campanha-${dateIso}.md`), md, "utf8");

  console.log(`[OK] Campanha v${APP_VERSION} (${dateIso}) gerada via ${creative.source} -> ${angle.tema}`);
}

main().catch((err) => {
  console.error("[ERRO]", err);
  process.exit(1);
});
