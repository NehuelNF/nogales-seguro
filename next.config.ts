import type { NextConfig } from 'next'

const config: NextConfig = {
  poweredByHeader: false,
  devIndicators: false, // el botón de Next tapaba la barra inferior
  agentRules: false,
  experimental: { agentUpgrade: false },
  turbopack: { root: process.cwd() }, // hay un package-lock.json en la carpeta personal que confunde la detección
  async headers() {
    return [
      {
        source: '/:path*',
        headers: [
          // La web nunca pide el GPS: se bloquea también para cualquier script.
          { key: 'Permissions-Policy', value: 'geolocation=(), camera=(), microphone=()' },
          { key: 'X-Content-Type-Options', value: 'nosniff' },
          { key: 'X-Frame-Options', value: 'DENY' },
          { key: 'Content-Security-Policy', value: "frame-ancestors 'none'" },
          // OpenStreetMap exige el Referer para servir teselas.
          { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
        ],
      },
    ]
  },
}

export default config
