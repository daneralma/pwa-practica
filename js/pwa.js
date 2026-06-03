// =============================================
// pwa.js - Registro del Service Worker
// =============================================

// Registrar el Service Worker
if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('/sw.js')
      .then(registration => {
        console.log('[PWA] Service Worker registrado:', registration.scope);

        // Verificar actualizaciones periódicamente
        registration.addEventListener('updatefound', () => {
          const newWorker = registration.installing;
          newWorker.addEventListener('statechange', () => {
            if (newWorker.state === 'installed' && navigator.serviceWorker.controller) {
              mostrarNotificacionActualizacion();
            }
          });
        });
      })
      .catch(err => console.error('[PWA] Error al registrar SW:', err));
  });
}

// ──────────────────────────────────────────
// Banner de instalación (Add to Home Screen)
// ──────────────────────────────────────────
let deferredPrompt = null;

window.addEventListener('beforeinstallprompt', (e) => {
  e.preventDefault();
  deferredPrompt = e;
  mostrarBannerInstalacion();
});

window.addEventListener('appinstalled', () => {
  console.log('[PWA] App instalada correctamente');
  ocultarBannerInstalacion();
  deferredPrompt = null;
});

function mostrarBannerInstalacion() {
  // Si ya existe el banner, no duplicar
  if (document.getElementById('pwa-install-banner')) return;

  const banner = document.createElement('div');
  banner.id = 'pwa-install-banner';
  banner.innerHTML = `
    <div style="
      position: fixed;
      bottom: 20px;
      left: 50%;
      transform: translateX(-50%);
      background: linear-gradient(135deg, #1a1a2e, #c0392b);
      color: white;
      padding: 14px 20px;
      border-radius: 12px;
      box-shadow: 0 4px 20px rgba(0,0,0,0.4);
      display: flex;
      align-items: center;
      gap: 12px;
      z-index: 9999;
      font-family: 'Segoe UI', sans-serif;
      max-width: 340px;
      width: 90%;
      animation: slideUp 0.4s ease;
    ">
      <span style="font-size:28px;">🍾</span>
      <div style="flex:1;">
        <strong style="font-size:0.9rem;">¡Instala la app!</strong><br>
        <span style="font-size:0.78rem; opacity:0.85;">Accede más rápido desde tu pantalla de inicio</span>
      </div>
      <div style="display:flex; flex-direction:column; gap:6px;">
        <button id="pwa-btn-instalar" style="
          background:#f39c12; color:#1a1a2e; border:none;
          padding:6px 12px; border-radius:6px; cursor:pointer;
          font-weight:bold; font-size:0.8rem;
        ">Instalar</button>
        <button id="pwa-btn-cerrar" style="
          background:transparent; color:rgba(255,255,255,0.7); border:1px solid rgba(255,255,255,0.3);
          padding:4px 12px; border-radius:6px; cursor:pointer; font-size:0.75rem;
        ">Ahora no</button>
      </div>
    </div>
    <style>
      @keyframes slideUp {
        from { transform: translateX(-50%) translateY(80px); opacity:0; }
        to   { transform: translateX(-50%) translateY(0);   opacity:1; }
      }
    </style>
  `;

  document.body.appendChild(banner);

  document.getElementById('pwa-btn-instalar').addEventListener('click', async () => {
    if (!deferredPrompt) return;
    deferredPrompt.prompt();
    const { outcome } = await deferredPrompt.userChoice;
    console.log('[PWA] Usuario eligió:', outcome);
    deferredPrompt = null;
    ocultarBannerInstalacion();
  });

  document.getElementById('pwa-btn-cerrar').addEventListener('click', () => {
    ocultarBannerInstalacion();
  });
}

function ocultarBannerInstalacion() {
  const banner = document.getElementById('pwa-install-banner');
  if (banner) banner.remove();
}

// ──────────────────────────────────────────
// Notificación de actualización disponible
// ──────────────────────────────────────────
function mostrarNotificacionActualizacion() {
  const notif = document.createElement('div');
  notif.innerHTML = `
    <div style="
      position: fixed;
      top: 15px;
      right: 15px;
      background: #2ecc71;
      color: white;
      padding: 12px 18px;
      border-radius: 10px;
      box-shadow: 0 4px 15px rgba(0,0,0,0.3);
      z-index: 9999;
      font-family: 'Segoe UI', sans-serif;
      font-size: 0.9rem;
      display: flex;
      gap: 12px;
      align-items: center;
    ">
      🔄 Nueva versión disponible
      <button onclick="window.location.reload()" style="
        background:white; color:#2ecc71; border:none;
        padding:5px 12px; border-radius:5px; cursor:pointer; font-weight:bold;
      ">Actualizar</button>
    </div>
  `;
  document.body.appendChild(notif);
}

// ──────────────────────────────────────────
// Indicador de estado de conexión
// ──────────────────────────────────────────
function mostrarEstadoConexion(online) {
  let indicador = document.getElementById('conexion-indicador');
  if (!indicador) {
    indicador = document.createElement('div');
    indicador.id = 'conexion-indicador';
    indicador.style.cssText = `
      position: fixed; top: 0; left: 0; right: 0;
      padding: 8px; text-align: center; font-size: 0.85rem;
      font-family: 'Segoe UI', sans-serif; z-index: 9998;
      transition: all 0.3s ease;
    `;
    document.body.prepend(indicador);
  }

  if (online) {
    indicador.textContent = '✅ Conexión restaurada';
    indicador.style.background = '#2ecc71';
    indicador.style.color = 'white';
    setTimeout(() => indicador.remove(), 3000);
  } else {
    indicador.textContent = '⚠️ Sin conexión — Usando modo offline';
    indicador.style.background = '#e74c3c';
    indicador.style.color = 'white';
  }
}

window.addEventListener('online',  () => mostrarEstadoConexion(true));
window.addEventListener('offline', () => mostrarEstadoConexion(false));
