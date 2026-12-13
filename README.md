# LightJuice — Astro rebuild of lightjuice.co.uk

An Astro rebuild of the WordPress site at <https://lightjuice.co.uk>, deployed to
Cloudflare as the Worker `lightjuice` and served on **<https://lightjuice.uk>**, in
the **“Local & Light”** design: a light, local-first site for Bicester with a
journal, and an enquiry form that sends email through Cloudflare Email Service
from a Cloudflare Worker.

## Local development

```bash
npm install
npm run dev      # http://localhost:4321 — runs in Cloudflare's workerd runtime
npm run build    # Worker + static assets into .cloudflare/output/
npm run preview  # serves the build in workerd on http://localhost:4321
```

`@astrojs/cloudflare` v15 uses the Cloudflare Vite plugin, which writes its Build
Output to `.cloudflare/output/v1/workers/default` — `assets/` holds the generated
HTML, CSS, images and fonts, alongside the Worker bundle. It no longer writes `dist/`.

The local domain **http://lightjuice.local** is served by nginx. Its document root
points at the `assets/` directory above, so run `npm run build` after changes and
refresh. Serve through `npm run preview` (or deploy) when testing the form, because
nginx cannot execute the Worker endpoint.

- nginx vhost: `/etc/nginx/sites-enabled/lightjuice.local`
- hosts entry: `127.0.0.1 lightjuice.local` (add the same line to the Windows hosts
  file if the browser runs on Windows)

## Structure

| Path | Purpose |
| --- | --- |
| `src/pages/**` | One Astro page per route (`services.astro` → `/services/`) |
| `src/pages/api/enquiry.ts` | Enquiry endpoint — server-rendered on the Worker (`prerender = false`) |
| `src/layouts/Site.astro` | “Local & Light” layout: head/meta, header, footer, mobile action bar |
| `src/layouts/Post.astro` | Journal post layout: title, cover, prose body, contact band |
| `src/components/site/*` | Header, footer, post-based pieces: contact form, contact band, local band, work grid |
| `src/lib/post-body.ts` | Removes the old WordPress title banner and related-posts grid from imported post bodies |
| `src/styles/light.css` | The whole “Local & Light” design system, including the responsive and journal rules |
| `src/layouts/Layout.astro` | Legacy layout used by the pages that keep the original WordPress styling |
| `src/content/pages/*.html` | Page body markup exported from the live site |
| `src/styles/site.css`, `src/styles/pages/*.css` | Legacy Astra/Spectra styles for those pages |
| `public/images/`, `public/fonts/`, `public/icons/` | Images, self-hosted Karla/Rubik webfonts, favicon |
| `cloudflare.config.ts` | Worker name, compatibility settings and bindings (including `EMAIL`) |

## Pages

Rebuilt in the new design:

- `/` — home
- `/services/` — services
- `/about/` — Ian, experience, skills
- `/contact/` — contact details, “what happens next”, form
- `/blogs/` — journal index
- the seven posts: `/why-use-wordpress/`, `/squarespace-accessibility/`,
  `/testing-new-code-in-wordpress/`, `/vibe-coding-when-ai-generated-wordpress-features-go-wrong/`,
  `/the-php-spaghetti-trap-why-wordpress-templates-feel-like-a-step-backward/`,
  `/how-to-add-code-to-woocommerce-subscriptions-template/`,
  `/how-to-optimise-a-woocommerce-shop-on-a-wordpress-website/`

Still at their original URLs with the faithful WordPress styling: Work, Portfolio,
Home, Services X, Bicester Web Design Services, Technical, Butternut Farm, Author
Page, Privacy Policy, Cookie Policy, Cookie Policy UK, and the four category
archives. `/technical/` and `/cookie-policy/` are empty on the live site and are
reproduced as-is.

## The enquiry form

`ContactForm.astro` posts to `/api/enquiry/`, which runs on the Cloudflare Worker.
It validates the name, email and message, drops bot submissions via a hidden
honeypot field, and sends a plain-text + HTML email through the `EMAIL` binding.

- With JavaScript, the form posts JSON and shows the result inline.
- Without JavaScript, it posts normally and the endpoint redirects back to the
  page it came from with `?sent=1` or `?sent=0`.
- Phone and email links are always live alternatives.

Recipient and sender default to `info@lightjuice.co.uk` and
`website@lightjuice.uk`; override them with the `CONTACT_TO` / `CONTACT_FROM`
text bindings in `cloudflare.config.ts`. The sender must be on the domain that is
onboarded to Email Service (the `lightjuice.uk` zone), while the recipient only
has to be a verified destination address, so it stays on the existing `.co.uk`
mailbox.

### Cloudflare Email Service

Sending uses Cloudflare's own Email Service, so there is no third-party API key.
One-off setup in the Cloudflare dashboard:

1. **Email Service → onboard `lightjuice.uk`.** This adds the required DNS
   records (SPF/DKIM) to the zone.
2. **Verify the destination address** you want enquiries delivered to
   (`info@lightjuice.co.uk`). On the Workers Free plan, mail can only be sent to
   verified destination addresses.
3. Deploy. The `EMAIL` binding is already declared in `cloudflare.config.ts`.

Locally, `npm run preview` uses a simulated binding: a valid submission is written
to `.cloudflare/tmp/email/` instead of being delivered, which is a quick way to
check the generated message.

## Deploying to Cloudflare

This is a Cloudflare **Worker** with static assets, not a static Pages site,
because `/api/enquiry/` has to execute. Cloudflare Vite plugin v2 writes a
structured Build Output to `.cloudflare/output/`, which the Cloudflare CLI
deploys:

```bash
npx cf auth            # once per machine
npm run build          # -> .cloudflare/output/v1/workers/default
npx cf deploy --prebuilt

npm run deploy         # build + deploy in one step
npm run deploy:dry-run # build + validate without uploading
```

### Domains (the Worker route)

`cloudflare.config.ts` declares the production hostnames, so the Worker is
served on the real domain rather than only on `workers.dev`:

```ts
domains: [
  'lightjuice.uk',
  { hostname: 'www.lightjuice.uk', production: true, previews: false },
]
```

- The `lightjuice.uk` zone must be active in the same Cloudflare account, and no
  existing CNAME or A record may already claim those hostnames — Cloudflare
  creates the records and certificates itself.
- Domains are applied on deploy. To re-apply routes/domains without uploading a
  new version:

  ```bash
  npx cf workers triggers deploy
  ```

### Deploy on push (Workers Builds from GitHub)

Only source is committed — `.gitignore` excludes `node_modules/`,
`.cloudflare/`, `.astro/`, `dist/`, `.dev.vars*` and `.env*`, and the build
regenerates all of them. Connect the repository once:

```bash
npx cf builds workers create lightjuice \
  --git-repository-provider-type github \
  --git-repository-repo-name <owner>/lightjuice.local \
  --git-repository-branch main \
  --production-settings-build-command "npm run build" \
  --production-settings-deploy-command "npx cf deploy --prebuilt --force"
```

Then every push to `main` builds and deploys. The two commands must be exactly
those: `cf deploy --prebuilt` uploads the existing `.cloudflare/output/` tree and
does not build it, so the build step has to come first. `--force` is needed in CI
so the upload is allowed even if the remote Worker changed mid-build. GitHub
authentication for the connection is done once via `npx cf builds repos
connections`.

Environment variables and secrets stay in Cloudflare (Worker settings or
`npx cf workers secrets`), never in this repository.

## Design concepts

`designs/` holds the standalone HTML/CSS mockups the new pages were ported from:
the homepage, services, about and contact pages, a design board at
**http://lightjuice.local/design/**, and notes on the rationale. They sit outside
`src/` and `public/`, so the build ignores them; nginx serves them from
`/design/`. They are not part of the deployed Worker, so `/design/` exists only on
the local nginx host.

## Differences from the WordPress original

- **Complianz cookie banner** and its consent scripts are not included. Add a
  consent solution before going live if you need one.
- **Google Tag Manager / Site Kit / analytics** snippets are removed.
- **WPForms** is replaced by the new enquiry form and the Cloudflare endpoint.
- **Font Awesome** CSS is not copied — no Font Awesome icons are used; all icons in
  the content are inline SVG.
- **Fonts** (Karla, Rubik) are self-hosted instead of loaded from Google Fonts.
- WordPress comments, feeds, REST/oEmbed discovery links and the admin bar are removed.
