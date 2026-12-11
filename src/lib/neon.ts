import { createClient } from '@neondatabase/neon-js'

const authUrl = import.meta.env.VITE_NEON_AUTH_URL as string | undefined
const dataApiUrl = import.meta.env.VITE_NEON_DATA_API_URL as string | undefined

if (!authUrl || !dataApiUrl) {
  console.warn(
    'Variáveis VITE_NEON_AUTH_URL ou VITE_NEON_DATA_API_URL não configuradas no .env.',
  )
}

export const neon = createClient({
  auth: {
    url: authUrl || '',
  },
  dataApi: {
    url: dataApiUrl || '',
  },
})
