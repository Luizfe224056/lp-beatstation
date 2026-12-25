# Como Publicar o Site e Ativar os 10 Agentes — Custo R$ 0/mês

Tudo na pasta `website/` é **100% estático** (HTML + CSS + JS + imagens reais + SEO + RSS + automação Node.js) e roda **sem gastar 1 real** no **GitHub Pages** (ou **Cloudflare Pages** / **Netlify**).

---

## 1. Edite apenas 1 arquivo (`website/config.js`)
Troque os campos marcados com `SEU-USUARIO`:
- `siteUrl`: URL pública final do seu site (ex.: `https://luizamorim.github.io/lp-beatstation-studio`)
- `directApkUrl`: link da última release no GitHub (ex.: `https://github.com/luizamorim/lp-beatstation-studio/releases/latest`)
- `telegramChannelUrl`, `youtubeUrl`, `instagramUrl`, `tiktokUrl`

Atualize também a URL do domínio em `website/robots.txt`, `website/sitemap.xml` e na tag `<link rel="canonical">` do `website/index.html`.

---

## 2. Publique o site grátis no GitHub Pages (5 minutos)
1. Crie um repositório público grátis no GitHub chamado `lp-beatstation-studio`.
2. Suba o conteúdo da pasta `website/` para a raiz desse repositório.
3. Vá em **Settings → Pages → Build and deployment**:
   - Source: `Deploy from a branch`
   - Branch: `main` / `/ (root)` → **Save**.
4. Em ~1 minuto seu site estará online em HTTPS grátis com certificado SSL automático!

> **Dica para Download APK grátis e ilimitado:** em **Releases → Draft a new release**, anexe o arquivo `.apk` da versão 33.0. O GitHub hospeda o download sem cobrar banda.

---

## 3. Ative os 10 Agentes rodando todo dia às 09:00 (GitHub Actions grátis)
1. No repositório do site, copie:
   - `automation/auto-growth-agents.yml` → `.github/workflows/auto-growth-agents.yml`
2. Vá em **Settings → Secrets and variables → Actions**:
   - Em **Variables**, crie `SITE_URL` com o endereço real do site.
   - *(Opcional, grátis)* Em **Secrets**, crie:
     - `INDEXNOW_KEY`: chave gerada gratuitamente no **Bing Webmaster Tools** (crie também o arquivo `<CHAVE>.txt` contendo a mesma chave na raiz do site).
     - `TELEGRAM_BOT_TOKEN` e `TELEGRAM_CHAT_ID`: crie um bot grátis no `@BotFather`, adicione-o como admin do seu canal no Telegram e o **Agente 07** publicará todo dia automaticamente!
3. Na aba **Actions**, clique em **Run workflow** para testar na hora. Depois disso ele roda sozinho todos os dias.

---

## 4. Tráfego orgânico de longo alcance (Grátis, sem anúncios pagos)
1. **Google Search Console (grátis):** cadastre sua URL e envie `sitemap.xml` para o Google indexar todas as páginas e imagens (`LP Beatstation Studio`, `sampler android`, `dual audio bluetooth`, etc.).
2. **Bing Webmaster Tools (grátis):** importe do Google Search Console e ative o **IndexNow**.
3. **Distribuição automática via RSS (`promo-feed.xml`):** conecte grátis a URL `https://SEU-SITE/promo-feed.xml` no **IFTTT / Zapier / Buffer (plano gratuito)** para replicar cada novidade em **Bluesky, Mastodon, X, Facebook Page ou Telegram** sem pagar nada.
4. **Vídeo curto (YouTube Shorts, Reels, TikTok):** use os roteiros prontos do **Agente 03, 04 e 05** + a capa `assets/promo-cover-vertical.jpg` (9:16) e `assets/feature-graphic.png` (16:9).
5. **Parcerias R$ 0 (Agente 10):** mande a DM pronta para 5 DJs/beatmakers por dia oferecendo uma chave VIP anual grátis em troca de um vídeo/review sincero.

---

## 5. Como testar o site localmente
Abra um servidor rápido na pasta `website/`:
```bash
npx serve website
# ou
python3 -m http.server 8080 --directory website
```
Depois acesse `http://localhost:8080` e `http://localhost:8080/agentes.html`.
