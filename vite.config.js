import { defineConfig, loadEnv } from 'vite'
import react from '@vitejs/plugin-react'
import process from 'node:process'

function mockAcsServerPlugin() {
  return {
    name: 'mock-acs-server',
    configureServer(server) {
      server.middlewares.use('/checkout/mock-challenge-acs.html', (req, res) => {
        res.setHeader('Content-Type', 'text/html');
        res.end(`
<!DOCTYPE html>
<html>
<head>
  <title>3DS Step-Up Challenge (Mock ACS)</title>
  <style>
    body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; padding: 40px; text-align: center; background: #f8fafc; margin: 0; display: flex; flex-direction: column; justify-content: center; min-height: 90vh; }
    .card { background: white; padding: 40px; border-radius: 16px; box-shadow: 0 10px 30px rgba(0,0,0,0.08); max-width: 420px; margin: 0 auto; border: 1px solid #e2e8f0; }
    h2 { color: #0f172a; margin: 0 0 8px 0; font-size: 22px; font-weight: 700; }
    p { color: #64748b; font-size: 14px; margin-bottom: 24px; line-height: 1.5; }
    .otp-box { font-size: 26px; letter-spacing: 10px; padding: 14px; width: 180px; text-align: center; border: 2px solid #cbd5e1; border-radius: 10px; margin-bottom: 24px; outline: none; font-weight: 700; color: #1e293b; transition: border 0.2s; }
    .otp-box:focus { border-color: #2563eb; }
    .btn { background: #2563eb; color: white; border: none; padding: 16px 32px; font-size: 16px; font-weight: 600; border-radius: 10px; cursor: pointer; width: 100%; transition: background 0.2s; box-shadow: 0 4px 6px rgba(37,99,235,0.2); }
    .btn:hover { background: #1d4ed8; }
    .bank-logo { font-weight: 800; font-size: 15px; color: #1e3a8a; margin-bottom: 20px; display: inline-block; padding: 8px 16px; background: #eff6ff; border-radius: 20px; border: 1px solid #bfdbfe; letter-spacing: 0.5px; }
    .footer-note { font-size: 12px; color: #94a3b8; margin-top: 24px; }
  </style>
</head>
<body>
  <div class="card">
    <div class="bank-logo"> HDFC BANK ACS (MOCK TAB REPLACEMENT)</div>
    <h2>3D Secure Step-Up</h2>
    <p>Please enter the One-Time Password (OTP) sent to your registered mobile ending in <b>**89</b> for INR <b>1,500.00</b>.</p>
    <input type="text" class="otp-box" value="123456" maxlength="6" id="otp" />
    <button class="btn" onclick="submitOtp()">Authenticate & Pay</button>
    <div class="footer-note">🔒 EMVCo 3DS 2.0 Simulated Challenge (Tab Replaced)</div>
  </div>
  <script>
    function submitOtp() {
      const btn = document.querySelector('.btn');
      btn.innerText = 'Verifying & Redirecting...';
      btn.disabled = true;
      btn.style.background = '#94a3b8';
      setTimeout(() => {
        const urlParams = new URLSearchParams(window.location.search);
        const reqId = urlParams.get('request_id') || urlParams.get('trackingId') || '2130000002152796';
        window.location.href = '/checkout/?trackingId=' + reqId + '&request_id=' + reqId + '&mock_payment_status=success';
      }, 1200);
    }
  </script>
</body>
</html>
        `);
      });
    }
  };
}

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '');
  const proxyApiTarget = env.VITE_PROXY_API_TARGET || 'http://192.168.105.120:8180';

  return {
    base: '/checkout/',
    plugins: [react(), mockAcsServerPlugin()],
    build: {
      outDir: 'build',
      target: 'esnext',
      minify: true,
      rollupOptions: {
        output: {
          manualChunks(id) {
            if (id.includes('react-dom') || id.includes('react/')) return 'react-vendor';
            if (id.includes('@tanstack/react-query')) return 'query-vendor';
            if (id.includes('zustand')) return 'zustand-vendor';
          },
        },
      },
      reportCompressedSize: false,
      sourcemap: false,
    },
    optimizeDeps: {
      include: ['react', 'react-dom', '@tanstack/react-query', 'zustand'],
    },
    css: {
      devSourcemap: true
    },
    server: {
      host: true,        // or '0.0.0.0'
      port: 5173,
      proxy: {
        '/api/checkout': {
          target: proxyApiTarget,
          changeOrigin: true,
          secure: false,
        },
        '/api/payment': {
          target: proxyApiTarget,
          changeOrigin: true,
          secure: false,
        },
        '/api/ccavenue': {
          target: 'https://qasecure3.ccavenue.com',
          changeOrigin: true,
          secure: true,
          rewrite: (path) => path.replace(/^\/api\/ccavenue/, ''),
          headers: {
            Referer: 'http://192.168.2.82:5173/',
            Origin: 'http://192.168.2.82:5173',
          },
        },
        '/receive': {
          target: proxyApiTarget,
          changeOrigin: true,
          secure: false,
        },
      },
    }
  }
})
