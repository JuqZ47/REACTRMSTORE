import react from '@vitejs/plugin-react'
import { defineConfig, loadEnv } from 'vite'

export default defineConfig(({ mode }) => {
  const env = { ...loadEnv(mode, process.cwd(), ''), ...process.env }
  const proxy = {
    '/api/v1': { target: env.VITE_CATALOGOS_PROXY_TARGET || `http://127.0.0.1:${env.CATALOGOS_PORT || 8082}`, changeOrigin: true },
    '/api': { target: env.VITE_PROXY_TARGET || `http://127.0.0.1:${env.SERVER_PORT || 8081}`, changeOrigin: true },
  }
  return {
    plugins: [react()],
    server: { host: '127.0.0.1', port: Number(env.FRONTEND_PORT || 5174), strictPort: true, proxy },
    preview: { host: '127.0.0.1', port: 4174, strictPort: true, proxy },
    test: {
      globals: true,
      environment: 'jsdom',
      setupFiles: './src/setupTests.js',
      coverage: {
        provider: 'v8',
        include: ['src/**/*.{js,jsx}'],
        exclude: ['src/__tests__/**', 'src/setupTests.js'],
        reporter: ['text', 'html', 'json', 'json-summary', 'lcov'],
        reportsDirectory: 'coverage',
        thresholds: { perFile: true, statements: 60, branches: 60, functions: 60, lines: 60 },
      },
    },
  }
})
