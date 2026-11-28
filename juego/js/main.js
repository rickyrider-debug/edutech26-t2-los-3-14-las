// Arranque de CELLBOUND: THE MICROSCOPIC BATTLE
(function (CB) {
  CB.VERSION = '2.12.3';
  CB.applyFilter = () => { const c = document.getElementById('game'); if (c) c.classList.toggle('vintage', !!CB.Save.data.opts.filter); };

  function checkOrientation() {
    const el = document.getElementById('rotate');
    const portrait = window.innerHeight > window.innerWidth * 1.05 && CB.Touch.isTouchDevice();
    if (el) el.classList.toggle('show', portrait);
    if (portrait) CB.autoPause(); // el juego no sigue corriendo detrás del aviso «Gira tu dispositivo»
  }
  // Pausa automática al girar a vertical, cambiar de app/pestaña o de ventana (Alt+Tab): solo si estás jugando
  CB.autoPause = () => { const s = CB.Engine && CB.Engine.scene; if (s && s.touch && (s.state === 'play' || s.state === 'intro') && !s.paused && !CB.Engine.trans) { s.paused = true; if (s.pauseSel != null) s.pauseSel = 0; } };

  // GAMA MEDIA: en Android (la app o el navegador del celular, también pizarras MAXHUB/OneScreen) el juego empieza en
  // «Gama media (30 FPS)» si el jugador nunca eligió otra calidad. Los equipos con 8 GB de RAM o más se quedan en Automática.
  CB.isMidAndroid = () => {
    const ua = navigator.userAgent || '', android = !!window.AndroidApp || /Android/i.test(ua);
    if (!android) return false;
    const mem = navigator.deviceMemory || 0, cores = navigator.hardwareConcurrency || 0;
    return !(mem >= 8 && cores >= 8);
  };
  function pickQuality() {
    const o = CB.Save.data && CB.Save.data.opts; if (!o || o.qualityChosen || o.qualityAuto) return;
    o.qualityAuto = true; // se decide una sola vez
    if (CB.isMidAndroid() && (o.quality || 'auto') === 'auto') o.quality = 'media';
    CB.Save.save(true);
  }

  function boot() {
    CB.Save.load();
    pickQuality();
    CB.Accounts.load(); // sesión del estudiante (el profesor pone su PIN cada vez)
    CB.Input.init();
    CB.FX.init();
    CB.Touch.init();
    CB.Engine.init();
    CB.applyFilter();
    checkOrientation();
    window.addEventListener('resize', checkOrientation);
    document.addEventListener('visibilitychange', () => { if (document.hidden) { CB.Save.save(); CB.autoPause(); } else CB.Audio.unlock(); });
    window.addEventListener('blur', () => CB.autoPause());
    window.addEventListener('beforeunload', () => CB.Save.save());
    // Aplicación instalable (PWA): solo funciona cuando el juego se sirve desde un sitio propio (https o localhost)
    try {
      if ('serviceWorker' in navigator && /^https?:$/.test(location.protocol) && !/claude|claudeusercontent/.test(location.hostname)) navigator.serviceWorker.register('sw.js').catch(() => {});
    } catch (e) {}
    const start = () => CB.Engine.setScene(new CB.TitleScene(false));
    if (document.fonts && document.fonts.ready) { Promise.race([document.fonts.ready, new Promise((r) => setTimeout(r, 1500))]).then(start); } else start();
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot); else boot();
})(window.CB);
