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

## Deploy on Cloudflare Pages (one time)

1. Cloudflare dashboard → **Workers & Pages** → **Create** → **Pages** → **Connect to Git**.
2. Pick the GitHub repository `craft-lover-lab/craftlover-grbl`.
3. Build settings:
   - Production branch: `master`
   - Framework preset: `VitePress`
   - Build command: `npm run build`
   - Build output directory: `.vitepress/dist`
   - Root directory (advanced): `website`
   - Environment variable: `NODE_VERSION` = `22`
4. **Save and Deploy**. The site appears at `<project>.pages.dev`.
5. In the Pages project → **Custom domains** → **Set up a custom domain** → `clgrbl.craftlover.shop`.
   The domain is on Cloudflare, so the DNS record and HTTPS certificate are created automatically.

After that, every push to `master` that changes the site publishes it again within a minute or two.
