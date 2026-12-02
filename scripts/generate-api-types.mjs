import { spawnSync } from 'node:child_process'

// Local development default matches the API launch profile (Properties/launchSettings.json).
const baseUrl = process.env.VITE_API_URL ?? 'http://localhost:5220'
const schemaUrl = `${baseUrl}/openapi/v1.json`

const result = spawnSync(
  'npx',
  ['openapi-typescript', schemaUrl, '-o', 'src/lib/api/schema.d.ts'],
  { stdio: 'inherit', shell: true },
)

process.exit(result.status ?? 1)
