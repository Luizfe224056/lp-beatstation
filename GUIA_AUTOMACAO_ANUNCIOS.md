# Guia Completo — Automação Autônoma de Anúncios, IA, Imagens, Vídeos e Redes Sociais

Este projeto agora possui uma esteira **100% automática, gratuita e oficial (zero risco de ban)** que roda todos os dias às **09:00 (Brasília)** no **GitHub Actions**:

1. **IA Criativa (`automation/10-agentes-promocao.mjs`)**: lê automaticamente a versão atual e as novidades em `data/site-config.json` (sem precisar editar código!) e usa o **Gemini 2.5 Flash** (quando `GEMINI_API_KEY` estiver configurada) para criar temas inéditos, manchetes, legendas para Instagram/Facebook, roteiro de Reel, carrossel de 5 slides, variações A/B de anúncio e hashtags PT/EN/ES. Sem chave Gemini, usa templates profissionais rotativos.
2. **Gerador de Mídia (`automation/generate-media.mjs`)**: usa **FFmpeg** para renderizar diariamente a partir das screenshots reais do app:
   - `automation/generated/post-feed-1080x1080.jpg` (Instagram / Facebook / Telegram Feed)
   - `automation/generated/story-reel-1080x1920.jpg` (Stories / Capa do Reel / Status WhatsApp)
   - `automation/generated/reel-promo-1080x1920.mp4` (Vídeo vertical **12s Full HD H.264 + batida 120 BPM livre de copyright**)
3. **Publicador Oficial (`automation/publish-social.mjs`)**: publica automaticamente usando apenas **APIs oficiais** e **GitHub Secrets** (nenhuma senha ou chave fica no código):
   - **Telegram** (Foto + Vídeo Reel + legenda + link do site)
   - **Página do Facebook** (Foto + legenda + link do site)
   - **Instagram Business (`@lp_beatstation`)** (Post no Feed + Vídeo Reel compartilhado no Feed)
4. **SEO & RSS (`sitemap.xml` e `promo-feed.xml`)**: atualizados diariamente com imagem `<enclosure>` para conectar **Buffer, Make.com, IFTTT, Pinterest ou Bluesky** sem código.

---

## Passo 1 — Publicar o pacote atualizado no GitHub (1 clique)

1. Abra o **LP Beatstation Admin** → aba **Site**.
2. Em **DEPLOY HÍBRIDO DE ARQUIVOS**, clique em **ESCOLHER .ZIP** e selecione `website-v39.0-pronto.zip`.
3. Clique em **ATUALIZAR ARQUIVOS DO SITE (1 CLIQUE)**.
   - Isso atualiza o site v39.0 (`index.html`, `app.js`, `styles.css`), o painel de visitas e toda a pasta `automation/` + `.github/workflows/auto-growth-agents.yml`.

> **Importante:** o botão *SALVAR E PUBLICAR NO SITE* no Admin atualiza apenas `data/site-config.json`. Sempre que houver atualização de layout ou workflow, suba o `.zip` novo.

---

## Passo 2 — Abrir os Secrets no GitHub

No repositório **`Luizfe224056/lp-beatstation`**:
1. Vá em **Settings** → **Secrets and variables** → **Actions**.
2. Na aba **Variables** (não secretas), adicione:
   - `SITE_URL` = `https://lp-beatstation.vercel.app`
   - *(Opcional)* `IG_POST_REELS` = `true` (coloque `false` se quiser postar apenas foto no Instagram)
3. Na aba **Secrets** (chaves privadas), adicione as chaves que desejar nos passos abaixo. **Redes sem chave são ignoradas automaticamente sem erro.**

---

## ⭐ Caminho MAIS FÁCIL — Buffer (`BUFFER_API_KEY`, 1 única chave para Instagram + Facebook)

Você já conectou **`Lp BeatStation Studio` (Facebook)** e **`lp_beatstation` (Instagram)** no Buffer — não precisa configurar Meta Developers!
1. Abra **`https://publish.buffer.com/settings/api`** (dentro da sua conta Buffer).
2. Gere uma **API Key** pessoal (grátis no Plano Gratuito — até 3.000 requisições/mês).
3. No GitHub → **Settings → Secrets and variables → Actions → New repository secret**, crie:
   - **`BUFFER_API_KEY`** = *(cole a chave gerada)*
4. Pronto! O script sobe automaticamente a **imagem Feed (`1080x1080`)** para o **Facebook e Instagram**, e o **vídeo Reel (`12s`)** para o **Instagram**, todo dia às 09:00! *(Opcional: adicione `BUFFER_MODE` = `addToQueue` em Variables se preferir colocar na fila do Buffer em vez de publicar na hora.)*

---

## Passo 3 — Ativar IA Criativa Gratuita (`GEMINI_API_KEY`, opcional)

1. Acesse [Google AI Studio](https://aistudio.google.com/apikey) e crie uma chave gratuita (`Create API Key`).
2. No GitHub → **Actions Secrets**, crie:
   - `GEMINI_API_KEY` = *(cole sua chave)*

A partir daí, todo dia a IA inventa novos ângulos de venda, legendas e variações A/B sem repetir o mesmo texto.

---

## Passo 4 — Ativar Publicação Automática no Telegram (2 minutos)

1. No Telegram, fale com **`@BotFather`** → envie `/newbot` → escolha nome e username → copie o **TOKEN**.
2. Crie um Canal ou Grupo (ou use seu chat privado) e adicione o bot como **Administrador** (com permissão de postar).
3. Descubra o `CHAT_ID`:
   - Se for canal público `@seucanal`, o `TELEGRAM_CHAT_ID` pode ser `@seucanal`.
   - Ou mande uma mensagem no canal/grupo e abra `https://api.telegram.org/botSEU_TOKEN/getUpdates` no navegador para ver o número (ex.: `-1001234567890`).
4. No GitHub → **Actions Secrets**, crie:
   - `TELEGRAM_BOT_TOKEN` = *(token do BotFather)*
   - `TELEGRAM_CHAT_ID` = *(`@seucanal` ou `-100...`)*

Você receberá todos os dias no Telegram a **foto pronta, o vídeo Reel 12s e a legenda com link do site** (ótimo também para encaminhar ao WhatsApp).

---

## Passo 5 — Ativar Instagram Business (`@lp_beatstation`) + Página do Facebook (API Oficial)

> **Segurança:** nunca use robôs não oficiais que pedem sua senha do Instagram — isso causa bloqueio da conta. Use apenas a API oficial da Meta abaixo.

### Pré-requisitos
- A conta **`@lp_beatstation`** deve ser **Profissional (Empresa ou Criador)** — grátis nas configurações do Instagram.
- A conta do Instagram deve estar **vinculada a uma Página do Facebook** sua.

### Como pegar `META_ACCESS_TOKEN`, `FB_PAGE_ID` e `IG_USER_ID`
1. Acesse [Meta for Developers](https://developers.facebook.com/apps/) → **Criar App** → tipo **Empresa / Business**.
2. Adicione os produtos **Instagram** e **Login do Facebook para Empresas**.
3. Abra o **Graph API Explorer** (`developers.facebook.com/tools/explorer/`):
   - Selecione seu App.
   - Em **Permissions**, marque:
     - `pages_show_list`
     - `pages_read_engagement`
     - `pages_manage_posts`
     - `instagram_basic`
     - `instagram_content_publish`
   - Clique em **Generate Access Token** e autorize sua Página e o `@lp_beatstation`.
4. Consulte `GET /me/accounts` no Graph API Explorer para copiar:
   - **`FB_PAGE_ID`** (campo `id` da sua Página)
   - O **Page Access Token** da sua Página (melhor: converta para **Long-Lived Token** no *Access Token Debugger* ou use um **System User Token** no Meta Business Manager para nunca expirar).
5. Consulte `GET /{FB_PAGE_ID}?fields=instagram_business_account` para copiar:
   - **`IG_USER_ID`** (campo `instagram_business_account.id`).
6. No GitHub → **Actions Secrets**, crie:
   - `META_ACCESS_TOKEN` = *(token da Página / System User)*
   - `FB_PAGE_ID` = *(ID da Página do Facebook)*
   - `IG_USER_ID` = *(ID numérico do `@lp_beatstation`)*

---

## Passo 6 — Alternativa Sem Código (Buffer / Make.com / Pinterest / Bluesky)

Se preferir não configurar o Meta for Developers agora, use o feed RSS automático que já inclui a imagem gerada diariamente:
```
https://luizfe224056.github.io/lp-beatstation/promo-feed.xml
```
- Conecte esse link no **Buffer** (plano grátis), **Make.com** ou **IFTTT** para repostar automaticamente em Instagram, Facebook, X/Twitter, Bluesky ou Pinterest.

---

## Passo 7 — Anúncios Pagos (Opcional — Tráfego Pago)

Se quiser acelerar com anúncios pagos (Meta Ads):
- **Transparência:** não existe anúncio pago grátis via código — o impulsionamento exige conta ativa no [Meta Ads Manager](https://adsmanager.facebook.com/) com orçamento e cartão/Pix configurados.
- Todos os dias a automação salva em `automation/daily-output/campanha-YYYY-MM-DD.md`:
  - **2 a 3 variações de texto A/B** prontas para copiar;
  - **Imagem Feed `1080x1080`**, **Story `1080x1920`** e **Reel MP4 `12s`** em `automation/generated/`.
- Destino recomendado dos cliques: `https://lp-beatstation.vercel.app/#download` (o contador do App Admin registra automaticamente as visitas e cliques no botão de download!).

---

## Passo 8 — Rodar e Testar Agora

1. No GitHub, abra a aba **Actions**.
2. Clique em **"LP Beatstation - Automacao Diaria IA + Midia + Redes Sociais"**.
3. Clique em **Run workflow** → **Run workflow**.
4. Em ~1 a 2 minutos:
   - Os arquivos novos aparecem em `automation/generated/` e `automation/daily-output/`;
   - O resultado exato de cada rede (publicada, pulada ou erro detalhado) fica gravado em `automation/daily-output/publish-log.json`.
5. Depois disso, roda sozinho **todos os dias às 09:00 (Brasília)**.

---

## Bônus — IndexNow (SEO rápido no Bing/Yahoo/Copilot)

1. Gere uma chave aleatória (ex.: 32 letras/números), crie um arquivo `SEU_CODIGO.txt` na raiz do site contendo o mesmo texto.
2. Adicione o secret `INDEXNOW_KEY` no GitHub.
3. Todo dia o Agente 02 notifica os buscadores automaticamente.
