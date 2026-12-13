/**
 * Cloudflare Worker configuration for the Astro site.
 *
 * @astrojs/cloudflare v15 reads this file (not wrangler.toml). The EMAIL
 * binding is Cloudflare Email Service's send binding, used by
 * src/pages/api/enquiry.ts. The sender address must belong to a domain
 * onboarded to Email Service, and on the free plan the only permitted
 * recipient is a verified destination address.
 *
 * `domains` attaches the production hostnames to the Worker when it is
 * deployed (`cf deploy` / `cf workers triggers deploy`), so the site runs as a
 * Worker route with its own DNS record and certificate, rather than as a
 * Pages project.
 */
export default {
  worker: {
    name: 'lightjuice',
    compatibilityDate: '2026-12-12',
    compatibilityFlags: ['nodejs_als'],
    domains: [
      'lightjuice.uk',
      { hostname: 'www.lightjuice.uk', production: true, previews: false },
    ],
    env: {
      EMAIL: { type: 'send-email' },
      // Enquiries are delivered to the live mailbox; the recipient only has to
      // be a verified destination address, it does not have to be on the zone.
      CONTACT_TO: { type: 'text', value: 'info@lightjuice.co.uk' },
      // The sender must be on the domain onboarded to Email Service.
      CONTACT_FROM: { type: 'text', value: 'website@lightjuice.uk' },
    },
  },
};
