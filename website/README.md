# CraftLover GRBL website

The site at **clgrbl.craftlover.shop**: home page and user guide, built with [VitePress](https://vitepress.dev).

```bash
cd website
npm install
npm run dev      # http://localhost:5173
npm run build    # output in website/.vitepress/dist
```

- Home page: `.vitepress/theme/Home.vue` (English and Vietnamese text are both in this file).
- Guide pages: `guide/*.md` (English) and `vi/guide/*.md` (Vietnamese).
- Screenshots: `public/img/`.

## Deploy on Cloudflare (Workers, one time)

The project `craftlover-grbl` in **Workers & Pages** builds from this repository. `wrangler.jsonc` tells Cloudflare to serve `.vitepress/dist` as static files.

Project → **Settings → Build**:

- Root directory: `website`
- Build command: `npm run build`
- Deploy command: `npx wrangler deploy`
- Build variable: `NODE_VERSION` = `22`

Project → **Settings → Domains & Routes → Add → Custom domain** → `clgrbl.craftlover.shop`.
The domain is on Cloudflare, so the DNS record and HTTPS certificate are created automatically.

After that, every push to `master` publishes the site again within a minute or two.
