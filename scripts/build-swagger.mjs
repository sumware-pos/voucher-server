// Copies the swagger-ui-dist assets into public/swagger/ and writes a
// custom index.html that points at ../openapi.yaml. Idempotent — safe
// to re-run; bumping swagger-ui-dist in package.json + npm install is
// enough to upgrade the deployed UI on the next docs:build.

import { copyFile, mkdir, writeFile } from 'node:fs/promises'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { createRequire } from 'node:module'

const __dirname = dirname(fileURLToPath(import.meta.url))
const require = createRequire(import.meta.url)

// swagger-ui-dist exports absolute file paths via its package.json's
// "main" field on Node, but the documented entry-point is the package
// folder itself — resolve it via the package.json so we don't depend
// on swagger-ui-dist's internal layout staying stable across majors.
const swaggerPkgPath = require.resolve('swagger-ui-dist/package.json')
const swaggerDir = dirname(swaggerPkgPath)

const outDir = resolve(__dirname, '..', 'public', 'swagger')
await mkdir(outDir, { recursive: true })

const assets = [
  'swagger-ui.css',
  'swagger-ui-bundle.js',
  'swagger-ui-standalone-preset.js',
  'favicon-16x16.png',
  'favicon-32x32.png',
  'oauth2-redirect.html',
]

for (const f of assets) {
  await copyFile(join(swaggerDir, f), join(outDir, f))
}

// Custom index.html — assets are loaded relatively so the bundle is
// portable across base-path changes; the spec sits one level up.
const indexHtml = `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>SUMWARE Voucher — Swagger UI</title>
  <link rel="icon" type="image/png" sizes="32x32" href="./favicon-32x32.png">
  <link rel="icon" type="image/png" sizes="16x16" href="./favicon-16x16.png">
  <link rel="stylesheet" href="./swagger-ui.css">
  <style>
    html, body { margin: 0; background: #fafafa; }
    .topbar { display: none; }
  </style>
</head>
<body>
  <div id="swagger-ui"></div>
  <script src="./swagger-ui-bundle.js" charset="utf-8"></script>
  <script src="./swagger-ui-standalone-preset.js" charset="utf-8"></script>
  <script>
    window.onload = () => {
      window.ui = SwaggerUIBundle({
        url: '../openapi.yaml',
        dom_id: '#swagger-ui',
        deepLinking: true,
        persistAuthorization: true,
        displayRequestDuration: true,
        tryItOutEnabled: true,
        presets: [
          SwaggerUIBundle.presets.apis,
          SwaggerUIStandalonePreset,
        ],
        plugins: [SwaggerUIBundle.plugins.DownloadUrl],
        layout: 'StandaloneLayout',
      })
    }
  </script>
</body>
</html>
`

await writeFile(join(outDir, 'index.html'), indexHtml, 'utf8')

console.log('[swagger] vendored bundle → public/swagger/')
