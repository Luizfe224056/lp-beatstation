/**
 * LP Beatstation Studio — Publicador Oficial Multi-Plataforma (Zero Ban)
 *
 * Publica automaticamente usando APENAS APIs oficiais e Secrets do GitHub Actions:
 * - Telegram Canal/Grupo : TELEGRAM_BOT_TOKEN + TELEGRAM_CHAT_ID
 * - Facebook Pagina      : META_ACCESS_TOKEN + FB_PAGE_ID
 * - Instagram Business   : META_ACCESS_TOKEN + IG_USER_ID (Feed JPG + Reels MP4 opcional)
 *
 * Nenhuma credencial eh hardcoded no codigo. Redes sem chave sao ignoradas com seguranca.
 */

import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const OUTPUT_DIR = path.join(__dirname, "daily-output");
const GEN_DIR = path.join(__dirname, "generated");
const PAYLOAD_PATH = path.join(OUTPUT_DIR, "ad-payload.json");

const TELEGRAM_BOT_TOKEN = String(process.env.TELEGRAM_BOT_TOKEN || "").trim();
const TELEGRAM_CHAT_ID = String(process.env.TELEGRAM_CHAT_ID || "").trim();
const BUFFER_API_KEY = String(process.env.BUFFER_API_KEY || "").trim();
const BUFFER_MODE = String(process.env.BUFFER_MODE || "shareNow").trim(); // shareNow | addToQueue
const BUFFER_POST_REELS = String(process.env.BUFFER_POST_REELS || "true").toLowerCase() !== "false";
const META_ACCESS_TOKEN = String(process.env.META_ACCESS_TOKEN || "").trim();
const FB_PAGE_ID = String(process.env.FB_PAGE_ID || "").trim();
const IG_USER_ID = String(process.env.IG_USER_ID || "").trim();
const IG_POST_REELS = String(process.env.IG_POST_REELS || "true").toLowerCase() !== "false";
const GRAPH_VERSION = "v21.0";

function sleep(ms) {
  return new Promise((r) => setTimeout(r, ms));
}

async function waitForPublicUrl(url, maxWaitSec = 45) {
  const started = Date.now();
  while ((Date.now() - started) < maxWaitSec * 1000) {
    try {
      const res = await fetch(url, { method: "HEAD" });
      if (res.ok) return true;
    } catch (_) {
      // retry
    }
    await sleep(3000);
  }
  return false;
}

async function bufferGraphQL(query, variables = {}) {
  const res = await fetch("https://api.buffer.com", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${BUFFER_API_KEY}`
    },
    body: JSON.stringify({ query, variables })
  });
  const body = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(`Buffer HTTP ${res.status}: ${JSON.stringify(body).slice(0, 280)}`);
  }
  if (Array.isArray(body.errors) && body.errors.length > 0) {
    throw new Error(`Buffer GraphQL: ${body.errors[0].message}`);
  }
  return body.data;
}

async function uploadBufferAsset(filePath, organizationId) {
  const buffer = fs.readFileSync(filePath);
  const filename = path.basename(filePath);
  const b64 = (s) => Buffer.from(String(s), "utf8").toString("base64");
  const metadata = `filename ${b64(filename)},organizationId ${b64(organizationId)}`;

  const res = await fetch("https://uploads.buffer.com/uploads", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${BUFFER_API_KEY}`,
      "Tus-Resumable": "1.0.0",
      "Content-Type": "application/offset+octet-stream",
      "Upload-Length": String(buffer.length),
      "Upload-Metadata": metadata
    },
    body: buffer
  });

  const rawText = await res.text().catch(() => "");
  if (!res.ok) {
    throw new Error(`Buffer upload HTTP ${res.status}: ${rawText.slice(0, 280)}`);
  }

  let parsed = {};
  try {
    parsed = JSON.parse(rawText);
  } catch (_) {
    // Alguns servidores tus devolvem apenas o header Location
    const loc = res.headers.get("location") || "";
    const match = loc.match(/\/([a-f0-9]{16,}|[A-Za-z0-9_-]{8,})$/);
    if (match) parsed = { id: match[1] };
  }

  if (!parsed.id) {
    throw new Error(`Buffer upload nao retornou asset id (${rawText.slice(0, 200)})`);
  }
  return parsed.id;
}

async function bufferCreatePost({ channelId, text, assetId, assetKind, service, postType }) {
  const assetObj = assetKind === "video"
    ? { video: { id: assetId, metadata: { thumbnailOffset: 1000 } } }
    : { image: { id: assetId, metadata: { altText: "LP Beatstation Studio Android" } } };

  const metadata = {};
  if (service === "instagram") {
    metadata.instagram = {
      type: postType || "post",
      shouldShareToFeed: true
    };
  } else if (service === "facebook") {
    metadata.facebook = { type: postType || "post" };
  }

  const mode = BUFFER_MODE === "addToQueue" ? "addToQueue" : "shareNow";
  const mutation = `
    mutation CreatePost($input: CreatePostInput!) {
      createPost(input: $input) {
        ... on PostActionSuccess {
          post {
            id
            status
            dueAt
          }
        }
        ... on MutationError {
          message
        }
      }
    }
  `;

  const input = {
    channelId,
    text: text.slice(0, 2150),
    schedulingType: "automatic",
    mode,
    assets: [assetObj],
    ...(Object.keys(metadata).length > 0 ? { metadata } : {})
  };

  const data = await bufferGraphQL(mutation, { input });
  const result = data?.createPost;
  if (result?.message) {
    throw new Error(result.message);
  }
  if (!result?.post?.id) {
    throw new Error(`Resposta inesperada ao criar post: ${JSON.stringify(result).slice(0, 220)}`);
  }
  return result.post;
}

async function publishBuffer(payload) {
  if (!BUFFER_API_KEY) {
    return { status: "skipped", note: "BUFFER_API_KEY nao configurada." };
  }

  const photoPath = path.join(GEN_DIR, "post-feed-1080x1080.jpg");
  const videoPath = path.join(GEN_DIR, "reel-promo-1080x1920.mp4");
  if (!fs.existsSync(photoPath)) {
    return { status: "error", note: "Imagem post-feed-1080x1080.jpg nao encontrada." };
  }

  try {
    const acct = await bufferGraphQL(`query { account { organizations { id name } } }`);
    const orgs = acct?.account?.organizations || [];
    if (orgs.length === 0) {
      return { status: "error", note: "Nenhuma organizacao encontrada nesta conta Buffer." };
    }

    const orgId = orgs[0].id;
    const chData = await bufferGraphQL(
      `query GetChannels($orgId: OrganizationId!) {
        channels(input: { organizationId: $orgId }) {
          id
          name
          displayName
          service
          isQueuePaused
        }
      }`,
      { orgId }
    );
    const channels = chData?.channels || [];
    if (channels.length === 0) {
      return { status: "error", note: "Nenhum canal conectado no Buffer." };
    }

    const published = [];
    const errors = [];

    for (const ch of channels) {
      const service = String(ch.service || "").toLowerCase();
      if (!["instagram", "facebook", "threads", "linkedin", "bluesky"].includes(service)) {
        continue;
      }

      const caption = service === "facebook"
        ? payload.facebookCaption
        : payload.socialCaption;

      try {
        // Sobe um asset dedicado por post para evitar erro de reuso de assetId entre redes
        const feedAssetId = await uploadBufferAsset(photoPath, orgId);
        const post = await bufferCreatePost({
          channelId: ch.id,
          text: caption,
          assetId: feedAssetId,
          assetKind: "image",
          service,
          postType: "post"
        });
        published.push({ channel: ch.displayName || ch.name, service, type: "post", id: post.id });
      } catch (err) {
        errors.push(`${service} (${ch.name}) feed: ${err.message}`);
      }

      // Publica tambem o video Reel 12s no Instagram conectado
      if (service === "instagram" && BUFFER_POST_REELS && fs.existsSync(videoPath)) {
        try {
          const videoAssetId = await uploadBufferAsset(videoPath, orgId);
          const reel = await bufferCreatePost({
            channelId: ch.id,
            text: payload.reelCaption,
            assetId: videoAssetId,
            assetKind: "video",
            service: "instagram",
            postType: "reel"
          });
          published.push({ channel: ch.displayName || ch.name, service, type: "reel", id: reel.id });
        } catch (err) {
          errors.push(`${service} (${ch.name}) reel: ${err.message}`);
        }
      }
    }

    if (published.length === 0) {
      return {
        status: "error",
        note: `Nenhum post enviado pelo Buffer. Erros: ${errors.join(" | ")}`
      };
    }
    return {
      status: errors.length > 0 ? "partial" : "published",
      published,
      errors,
      note: `${published.length} publicacao(oes) enviada(s) via Buffer (${BUFFER_MODE}).`
    };
  } catch (err) {
    return { status: "error", note: err.message };
  }
}

async function publishTelegram(payload) {
  if (!TELEGRAM_BOT_TOKEN || !TELEGRAM_CHAT_ID) {
    return { status: "skipped", note: "TELEGRAM_BOT_TOKEN / TELEGRAM_CHAT_ID nao configurados." };
  }
  const photoPath = path.join(GEN_DIR, "post-feed-1080x1080.jpg");
  const videoPath = path.join(GEN_DIR, "reel-promo-1080x1920.mp4");
  const caption = `${payload.telegramCaption}\n\n${payload.tagsPt}`.replace(/\*/g, "").slice(0, 1020);

  if (fs.existsSync(photoPath)) {
    const form = new FormData();
    form.append("chat_id", TELEGRAM_CHAT_ID);
    form.append("caption", caption);
    form.append("photo", new Blob([fs.readFileSync(photoPath)], { type: "image/jpeg" }), "lp-beatstation.jpg");
    const res = await fetch(`https://api.telegram.org/bot${TELEGRAM_BOT_TOKEN}/sendPhoto`, { method: "POST", body: form });
    const data = await res.json().catch(() => ({}));
    if (!res.ok || !data.ok) {
      return { status: "error", note: `Telegram sendPhoto HTTP ${res.status}: ${data.description || "erro"}` };
    }
    // Envia tambem o video Reel se existir
    if (fs.existsSync(videoPath)) {
      const vForm = new FormData();
      vForm.append("chat_id", TELEGRAM_CHAT_ID);
      vForm.append("caption", `Reel pronto — ${payload.theme}\n${payload.siteUrl}`.slice(0, 1000));
      vForm.append("video", new Blob([fs.readFileSync(videoPath)], { type: "video/mp4" }), "reel-lp-beatstation.mp4");
      await fetch(`https://api.telegram.org/bot${TELEGRAM_BOT_TOKEN}/sendVideo`, { method: "POST", body: vForm }).catch(() => {});
    }
    return { status: "published", note: "Foto + Video Reel publicados no Telegram com sucesso." };
  }

  const res = await fetch(`https://api.telegram.org/bot${TELEGRAM_BOT_TOKEN}/sendMessage`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ chat_id: TELEGRAM_CHAT_ID, text: caption })
  });
  return res.ok
    ? { status: "published", note: "Mensagem publicada no Telegram." }
    : { status: "error", note: `Telegram sendMessage HTTP ${res.status}` };
}

async function publishFacebookPage(payload, feedImageUrl) {
  if (!META_ACCESS_TOKEN || !FB_PAGE_ID) {
    return { status: "skipped", note: "META_ACCESS_TOKEN / FB_PAGE_ID nao configurados." };
  }
  const ready = await waitForPublicUrl(feedImageUrl, 40);
  if (!ready) {
    return { status: "error", note: `Imagem nao acessivel publicamente ainda: ${feedImageUrl}` };
  }
  const params = new URLSearchParams({
    url: feedImageUrl,
    caption: payload.facebookCaption,
    access_token: META_ACCESS_TOKEN
  });
  const res = await fetch(`https://graph.facebook.com/${GRAPH_VERSION}/${FB_PAGE_ID}/photos`, {
    method: "POST",
    body: params
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok || data.error) {
    return { status: "error", note: `Facebook HTTP ${res.status}: ${data.error?.message || "erro"}` };
  }
  return { status: "published", note: `Post publicado na Pagina do Facebook (id=${data.post_id || data.id}).` };
}

async function publishInstagramContainer(creationId) {
  const pubParams = new URLSearchParams({
    creation_id: creationId,
    access_token: META_ACCESS_TOKEN
  });
  const res = await fetch(`https://graph.facebook.com/${GRAPH_VERSION}/${IG_USER_ID}/media_publish`, {
    method: "POST",
    body: pubParams
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok || data.error) {
    throw new Error(`media_publish HTTP ${res.status}: ${data.error?.message || "erro"}`);
  }
  return data.id;
}

async function waitForIgContainer(creationId, maxWaitSec = 90) {
  const started = Date.now();
  while ((Date.now() - started) < maxWaitSec * 1000) {
    const res = await fetch(
      `https://graph.facebook.com/${GRAPH_VERSION}/${creationId}?fields=status_code,status&access_token=${encodeURIComponent(META_ACCESS_TOKEN)}`
    );
    const data = await res.json().catch(() => ({}));
    if (data.status_code === "FINISHED") return true;
    if (data.status_code === "ERROR" || data.status_code === "EXPIRED") {
      throw new Error(`Container IG falhou (${data.status_code}): ${data.status || ""}`);
    }
    await sleep(5000);
  }
  throw new Error("Tempo limite aguardando processamento do video no Instagram.");
}

async function publishInstagramFeed(payload, feedImageUrl) {
  if (!META_ACCESS_TOKEN || !IG_USER_ID) {
    return { status: "skipped", note: "META_ACCESS_TOKEN / IG_USER_ID nao configurados." };
  }
  try {
    const ready = await waitForPublicUrl(feedImageUrl, 40);
    if (!ready) {
      return { status: "error", note: `Imagem nao acessivel publicamente ainda: ${feedImageUrl}` };
    }
    const createParams = new URLSearchParams({
      image_url: feedImageUrl,
      caption: payload.socialCaption.slice(0, 2150),
      access_token: META_ACCESS_TOKEN
    });
    const cRes = await fetch(`https://graph.facebook.com/${GRAPH_VERSION}/${IG_USER_ID}/media`, {
      method: "POST",
      body: createParams
    });
    const cData = await cRes.json().catch(() => ({}));
    if (!cRes.ok || cData.error || !cData.id) {
      return { status: "error", note: `IG Feed container HTTP ${cRes.status}: ${cData.error?.message || "erro"}` };
    }
    await sleep(3000);
    const publishedId = await publishInstagramContainer(cData.id);
    return { status: "published", note: `Post publicado no Instagram Feed (id=${publishedId}).` };
  } catch (err) {
    return { status: "error", note: err.message };
  }
}

async function publishInstagramReel(payload, reelVideoUrl, coverImageUrl) {
  if (!META_ACCESS_TOKEN || !IG_USER_ID) {
    return { status: "skipped", note: "META_ACCESS_TOKEN / IG_USER_ID nao configurados." };
  }
  if (!IG_POST_REELS) {
    return { status: "skipped", note: "IG_POST_REELS desativado." };
  }
  try {
    const ready = await waitForPublicUrl(reelVideoUrl, 45);
    if (!ready) {
      return { status: "error", note: `Video Reel nao acessivel publicamente ainda: ${reelVideoUrl}` };
    }
    const createParams = new URLSearchParams({
      media_type: "REELS",
      video_url: reelVideoUrl,
      cover_url: coverImageUrl,
      caption: payload.reelCaption.slice(0, 2150),
      share_to_feed: "true",
      access_token: META_ACCESS_TOKEN
    });
    const cRes = await fetch(`https://graph.facebook.com/${GRAPH_VERSION}/${IG_USER_ID}/media`, {
      method: "POST",
      body: createParams
    });
    const cData = await cRes.json().catch(() => ({}));
    if (!cRes.ok || cData.error || !cData.id) {
      return { status: "error", note: `IG Reel container HTTP ${cRes.status}: ${cData.error?.message || "erro"}` };
    }
    await waitForIgContainer(cData.id, 120);
    const publishedId = await publishInstagramContainer(cData.id);
    return { status: "published", note: `Reel publicado no Instagram (id=${publishedId}).` };
  } catch (err) {
    return { status: "error", note: err.message };
  }
}

async function main() {
  if (!fs.existsSync(PAYLOAD_PATH)) {
    throw new Error("ad-payload.json nao encontrado.");
  }
  const payload = JSON.parse(fs.readFileSync(PAYLOAD_PATH, "utf8"));
  const repoSlug = String(process.env.GITHUB_REPOSITORY || "Luizfe224056/lp-beatstation").trim();
  const branch = String(process.env.GITHUB_REF_NAME || "main").trim();
  const defaultRawBase = `https://raw.githubusercontent.com/${repoSlug}/${branch}/automation/generated`;
  const mediaBase = String(process.env.MEDIA_BASE_URL || defaultRawBase).replace(/\/$/, "");
  const stamp = Date.now();
  const feedImageUrl = `${mediaBase}/post-feed-1080x1080.jpg?v=${stamp}`;
  const storyImageUrl = `${mediaBase}/story-reel-1080x1920.jpg?v=${stamp}`;
  const reelVideoUrl = `${mediaBase}/reel-promo-1080x1920.mp4?v=${stamp}`;

  const bufferResult = await publishBuffer(payload);
  const bufferHandledFb = Array.isArray(bufferResult.published) && bufferResult.published.some((p) => p.service === "facebook");
  const bufferHandledIgFeed = Array.isArray(bufferResult.published) && bufferResult.published.some((p) => p.service === "instagram" && p.type === "post");
  const bufferHandledIgReel = Array.isArray(bufferResult.published) && bufferResult.published.some((p) => p.service === "instagram" && p.type === "reel");

  const log = {
    executedAt: new Date().toISOString(),
    date: payload.date,
    theme: payload.theme,
    mediaBase,
    results: {
      buffer: bufferResult,
      telegram: await publishTelegram(payload),
      facebookPage: bufferHandledFb
        ? { status: "skipped", note: "Ja publicado via Buffer." }
        : await publishFacebookPage(payload, feedImageUrl),
      instagramFeed: bufferHandledIgFeed
        ? { status: "skipped", note: "Ja publicado via Buffer." }
        : await publishInstagramFeed(payload, feedImageUrl),
      instagramReel: bufferHandledIgReel
        ? { status: "skipped", note: "Ja publicado via Buffer." }
        : await publishInstagramReel(payload, reelVideoUrl, storyImageUrl)
    }
  };

  fs.writeFileSync(path.join(OUTPUT_DIR, "publish-log.json"), JSON.stringify(log, null, 2), "utf8");
  console.log(JSON.stringify(log, null, 2));
}

main().catch((err) => {
  console.error("[ERRO]", err);
  process.exit(1);
});
