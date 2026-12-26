// dev เท่านั้น: ส่ง /comfy ต่อไปที่ ComfyUI ในเครื่อง (127.0.0.1:8188) — เทสเกมที่ใช้ AI แต่งภาพบน localhost ได้โดยไม่ต้องเปิด ComfyUI ใหม่ให้รับ CORS ของ localhost
export default {
  // react กับ firebase แยกก้อน: อัปเดตเกมแล้วเครื่องเดิมไม่ต้องโหลดซ้ำ
  build: { rollupOptions: { output: { manualChunks: { vendor: ['react', 'react-dom', 'react-dom/client', 'firebase/app', 'firebase/database'] } } } },
  server: {
    proxy: {
      '/comfy': {
        target: 'http://127.0.0.1:8188', changeOrigin: true, rewrite: p => p.replace(/^\/comfy/, ''),
        configure: proxy => proxy.on('proxyReq', req => req.removeHeader('origin')),
      },
    },
  },
};
