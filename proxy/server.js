const express = require('express');
const { createProxyMiddleware } = require('http-proxy-middleware');
const https = require('https');
const fs = require('fs');
const path = require('path');

const app = express();
const PORT = 3000; // Порт для HTTPS прокси, как требовалось в задании

const certPath = path.join(__dirname, 'cert.pem');
const keyPath = path.join(__dirname, 'key.pem');

if (!fs.existsSync(certPath) || !fs.existsSync(keyPath)) {
  console.error('❌ Сертификаты не найдены! Запустите команду openssl для генерации key.pem и cert.pem');
  process.exit(1);
}

const sslOptions = {
  key: fs.readFileSync(keyPath),
  cert: fs.readFileSync(certPath),
};

// 1. Проксирование фронтенда (Vite dev server на порту 3001)
app.use('/', createProxyMiddleware({
  target: 'http://127.0.0.1:3001',
  changeOrigin: true,
  ws: true, // Для поддержки Hot Module Replacement (HMR) Vite
}));

// 2. Проксирование бэкенда (FastAPI)
app.use('/api', createProxyMiddleware({
  target: 'http://127.0.0.1:8000',
  changeOrigin: true,
  onProxyReq: (proxyReq, req, res) => {
    proxyReq.setHeader('origin', 'https://localhost:3000');
  }
}));

// 3. Проксирование MinIO (S3)
app.use('/s3', createProxyMiddleware({
  target: 'http://127.0.0.1:9000',
  changeOrigin: true,
  pathRewrite: { '^/s3': '' },
}));

https.createServer(sslOptions, app).listen(PORT, '0.0.0.0', () => {
  console.log(`✅ HTTPS Reverse Proxy запущен: https://localhost:${PORT}`);
  console.log(`📱 Для доступа с телефона в одной сети используйте: https://<IP-НОУТБУКА>:${PORT}`);
  console.log(`⚠️ Браузер покажет предупреждение о "небезопасном соединении" из-за самоподписанного сертификата. Нажмите "Дополнительно" -> "Перейти на сайт".`);
});