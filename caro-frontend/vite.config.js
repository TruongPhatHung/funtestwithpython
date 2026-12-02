import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  define: {
    global: 'window', // Fix SockJS global reference
  },
  build: {
    rolldownOptions: {
      output: {
        manualChunks(id) {
          if (id.includes('node_modules/recharts') || id.includes('node_modules/d3-')) {
            return 'charts';
          }
          if (
            id.includes('node_modules/@stomp/stompjs') ||
            id.includes('node_modules/sockjs-client') ||
            id.includes('node_modules/axios')
          ) {
            return 'realtime';
          }
          if (id.includes('node_modules/lucide-react') || id.includes('node_modules/react-confetti')) {
            return 'ui-vendor';
          }
        },
      },
    },
  },
})
