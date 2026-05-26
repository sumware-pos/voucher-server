import { defineConfig } from 'vitepress'
import { resolve } from 'node:path'

export default defineConfig({
  base: '/docs/',
  // public/ lives at the repo root, not under docs/ — point Vite at it
  // so files like openapi.yaml and the postman collection ship in dist.
  vite: { publicDir: resolve(__dirname, '../../public') },
  title: 'SUMWARE Voucher',
  description: 'Developer & integration documentation for the SUMWARE voucher service.',
  lang: 'en-GB',
  cleanUrls: true,
  lastUpdated: true,
  appearance: 'dark',
  // /swagger/ is a static Swagger-UI bundle dropped into public/ — not a
  // markdown page, so VitePress's dead-link checker doesn't see it.
  ignoreDeadLinks: [/^\/swagger\//],

  head: [
    ['meta', { name: 'theme-color', content: '#0c61d3' }],
  ],

  themeConfig: {
    siteTitle: 'SUMWARE Voucher · Developer',

    nav: [
      { text: 'Guide', link: '/getting-started/overview' },
      {
        text: 'Integrate',
        items: [
          { text: 'Choose your integration', link: '/integrate/' },
          { text: 'POS (trusted)',           link: '/integrate/pos' },
          { text: 'eCom (untrusted)',        link: '/integrate/ecom' },
          { text: 'CRM',                     link: '/integrate/crm' },
        ],
      },
      { text: 'Redemption', link: '/redemption/overview' },
      { text: 'Reference',  link: '/reference/openapi' },
    ],

    search: { provider: 'local' },

    sidebar: {
      '/': [
        {
          text: 'Integrate by audience',
          collapsed: false,
          items: [
            { text: 'Choose your integration', link: '/integrate/' },
            { text: 'POS (trusted)',           link: '/integrate/pos' },
            { text: 'eCom (untrusted)',        link: '/integrate/ecom' },
            { text: 'CRM',                     link: '/integrate/crm' },
          ],
        },
        {
          text: 'Getting started',
          collapsed: false,
          items: [
            { text: 'Overview',     link: '/getting-started/overview' },
            { text: 'Concepts',     link: '/getting-started/concepts' },
            { text: 'Environments', link: '/getting-started/environments' },
            { text: 'Quickstart',   link: '/getting-started/quickstart' },
          ],
        },
        {
          text: 'Authentication',
          collapsed: false,
          items: [
            { text: 'API keys',         link: '/authentication/api-keys' },
            { text: 'Token exchange',   link: '/authentication/token-exchange' },
            { text: 'JWT claims',       link: '/authentication/jwt-claims' },
            { text: 'Key rotation',     link: '/authentication/rotation' },
          ],
        },
        {
          text: 'Redemption',
          collapsed: false,
          items: [
            { text: 'Overview',           link: '/redemption/overview' },
            { text: 'Code vs. handle',    link: '/redemption/code-vs-handle' },
            { text: 'Check',              link: '/redemption/check' },
            { text: 'Load',               link: '/redemption/load' },
            { text: 'Redeem',             link: '/redemption/redeem' },
            { text: 'Refund',             link: '/redemption/refund' },
            { text: 'Idempotency',        link: '/redemption/idempotency' },
            { text: 'Errors',             link: '/redemption/errors' },
            { text: 'Rate limits',        link: '/redemption/rate-limits' },
          ],
        },
        {
          text: 'Customer-bound',
          collapsed: true,
          items: [
            { text: 'Overview',           link: '/customer-bound/overview' },
            { text: 'Accounts & cards',   link: '/customer-bound/accounts-and-cards' },
            { text: 'Lookup',             link: '/customer-bound/lookup' },
            { text: 'Handles',            link: '/customer-bound/handles' },
          ],
        },
        {
          text: 'Webhooks',
          collapsed: true,
          items: [
            { text: 'Overview',           link: '/webhooks/overview' },
          ],
        },
        {
          text: 'Security',
          collapsed: false,
          items: [
            { text: 'Trust model',            link: '/security/trust-model' },
            { text: 'Handling voucher codes', link: '/security/code-handling' },
            { text: 'Handle lifecycle',       link: '/security/handle-lifecycle' },
            { text: 'PIN handling',           link: '/security/pin-handling' },
            { text: 'Threat model',           link: '/security/threat-model' },
          ],
        },
        {
          text: 'Reference',
          collapsed: false,
          items: [
            { text: 'OpenAPI spec',     link: '/reference/openapi' },
            { text: 'Swagger UI',       link: '/reference/swagger' },
            { text: 'Postman',          link: '/reference/postman' },
            { text: 'Changelog',        link: '/reference/changelog' },
          ],
        },
      ],
    },

    socialLinks: [
      { icon: 'github', link: 'https://github.com/sumware-pos/voucher-server' },
    ],

    footer: {
      message: 'SUMWARE Voucher developer documentation.',
    },
  },
})
