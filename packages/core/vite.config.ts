import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), tailwindcss()],
  build: {
    lib: {
      entry: 'src/index.ts',
      name: "index",
      fileName: (format) => `index.${format}.js`
    },
    rollupOptions: {
      external: ['react', 'react-dom', "react-router-dom"],
      output: {
        globals: {
          react: 'React',
          'react-dom': 'ReactDOM',
          "react-router-dom": "ReactRouterDOM"
        }
      }
    },
    cssCodeSplit: true
  }
})