'use strict';
 
/* ──────────────────────────────────────────
   1. COUNTDOWN — con animación de flip
────────────────────────────────────────── */
(function initCountdown() {
  const WEDDING_DATE = new Date('2026-08-01T12:30:00-04:00');
 
  const els = {
    days:    document.getElementById('cd-days'),
    hours:   document.getElementById('cd-hours'),
    minutes: document.getElementById('cd-minutes'),
    seconds: document.getElementById('cd-seconds'),
  };
 
  const prev = { days: null, hours: null, minutes: null, seconds: null };
 
  function pad(n) { return String(n).padStart(2, '0'); }
 
  function animateDigit(el, value) {
    if (el.textContent !== value) {
      el.classList.remove('tick');
      void el.offsetWidth; // reflow para reiniciar animación
      el.textContent = value;
      el.classList.add('tick');
    }
  }
 
  function tick() {
    const now  = new Date();
    const diff = WEDDING_DATE - now;
 
    if (diff <= 0) {
      Object.values(els).forEach(el => el.textContent = '00');
      clearInterval(timer);
      return;
    }
 
    const totalSeconds = Math.floor(diff / 1000);
    const s = totalSeconds % 60;
    const m = Math.floor(totalSeconds / 60) % 60;
    const h = Math.floor(totalSeconds / 3600) % 24;
    const d = Math.floor(totalSeconds / 86400);
 
    animateDigit(els.days,    pad(d));
    animateDigit(els.hours,   pad(h));
    animateDigit(els.minutes, pad(m));
    animateDigit(els.seconds, pad(s));
  }
 
  tick();
  const timer = setInterval(tick, 1000);
})();
 
 
/* ──────────────────────────────────────────
   2. PARTÍCULAS FLOTANTES DORADAS
────────────────────────────────────────── */
(function initParticles() {
  const canvas = document.getElementById('particles-canvas');
  if (!canvas) return;
 
  const ctx = canvas.getContext('2d');
  let W, H, particles = [], raf;
  const COUNT = 38;
 
  function resize() {
    W = canvas.width  = window.innerWidth;
    H = canvas.height = window.innerHeight;
  }
 
  function createParticle() {
    return {
      x:       Math.random() * W,
      y:       Math.random() * H,
      r:       Math.random() * 1.6 + 0.4,
      vx:      (Math.random() - 0.5) * 0.25,
      vy:      -(Math.random() * 0.3 + 0.1),
      opacity: Math.random() * 0.45 + 0.08,
      pulse:   Math.random() * Math.PI * 2,
    };
  }
 
  function init() {
    resize();
    particles = Array.from({ length: COUNT }, createParticle);
    canvas.style.opacity = '1';
    loop();
  }
 
  function loop() {
    ctx.clearRect(0, 0, W, H);
    const t = Date.now() / 1000;
 
    particles.forEach(p => {
      p.pulse += 0.015;
      const alpha = p.opacity * (0.7 + 0.3 * Math.sin(p.pulse));
 
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
      ctx.fillStyle = `rgba(201, 169, 110, ${alpha})`;
      ctx.fill();
 
      p.x += p.vx;
      p.y += p.vy;
 
      if (p.y < -8) { p.y = H + 8; p.x = Math.random() * W; }
      if (p.x < -8) p.x = W + 8;
      if (p.x > W + 8) p.x = -8;
    });
 
    raf = requestAnimationFrame(loop);
  }
 
  window.addEventListener('resize', resize);
 
  // Solo activar partículas cuando el hero es visible
  const hero = document.getElementById('hero');
  if (hero) {
    const observer = new IntersectionObserver(entries => {
      if (entries[0].isIntersecting) {
        if (!raf) init();
      } else {
        if (raf) { cancelAnimationFrame(raf); raf = null; ctx.clearRect(0,0,W,H); }
      }
    }, { threshold: 0.01 });
    observer.observe(hero);
  } else {
    init();
  }
})();
 
 
/* ──────────────────────────────────────────
   3. MÚSICA — YouTube IFrame API (desde 0:27)
────────────────────────────────────────── */
(function initMusic() {
  const btn       = document.getElementById('music-btn');
  const bars      = document.getElementById('music-bars');
  const iconPlay  = document.getElementById('icon-play');
  const iconPause = document.getElementById('icon-pause');
 
  if (!btn) return;
 
  const YT_VIDEO_ID = 'rldt7Z9sd3A';
  const START_SEC   = 27;
 
  let player  = null;
  let playing = false;
  let ytReady = false;
  let apiLoading = false;
 
  function loadYouTubeAPI() {
    if (apiLoading || document.getElementById('yt-api-script')) return;
    apiLoading = true;
    const script = document.createElement('script');
    script.id  = 'yt-api-script';
    script.src = 'https://www.youtube.com/iframe_api';
    script.async = true;
    script.defer = true;
    document.head.appendChild(script);
  }
 
  if (document.readyState === 'complete') {
    loadYouTubeAPI();
  } else {
    window.addEventListener('load', loadYouTubeAPI);
  }
 
  // Callback global requerido por la API de YouTube
  window.onYouTubeIframeAPIReady = function () {
    ytReady = true;
 
    player = new YT.Player('yt-player', {
      width:   '0',
      height:  '0',
      videoId: YT_VIDEO_ID,
      playerVars: {
        autoplay:        1,
        start:           START_SEC,
        loop:            1,
        playlist:        YT_VIDEO_ID,
        controls:        0,
        disablekb:       1,
        fs:              0,
        modestbranding:  1,
        rel:             0,
        playsinline:     1,
        mute:            1,
        enablejsapi:     1,
        origin:          window.location.origin,
      },
      events: {
        onReady: function (e) {
          const iframe = e.target.getIframe && e.target.getIframe();
          if (iframe && !iframe.hasAttribute('allow')) {
            iframe.setAttribute('allow', 'autoplay; encrypted-media');
          }
          e.target.setVolume(55);
          e.target.mute();
          setPlayingUI(true);
          tryPlayVideo();
          setTimeout(() => {
            if (player && typeof player.unMute === 'function') {
              player.unMute();
            }
          }, 800);
        },
        onStateChange: function (e) {
          // YT.PlayerState: PLAYING=1, PAUSED=2, ENDED=0
          if (e.data === 1)      setPlayingUI(true);
          else if (e.data === 2) setPlayingUI(false);
          else if (e.data === 0) { e.target.seekTo(START_SEC, true); e.target.playVideo(); }
        },
        onError: function(e) {
          console.warn('YouTube player error:', e.data);
        }
      },
    });
  };
 
  function setPlayingUI(isPlaying) {
    playing = isPlaying;
    iconPlay.style.display  = isPlaying ? 'none' : '';
    iconPause.style.display = isPlaying ? ''     : 'none';
    if (isPlaying) bars.classList.add('active');
    else           bars.classList.remove('active');
  }
 
  function tryPlayVideo() {
    if (!player || typeof player.playVideo !== 'function') return;
    try {
      player.playVideo();
    } catch (err) {
      console.warn('Auto-play intent falló:', err);
    }
  }
 
  btn.addEventListener('click', function () {
    if (!ytReady) {
      // Primera vez — cargar la API y mostrar que estamos cargando
      btn.style.opacity = '0.6';
      loadYouTubeAPI();
 
      // Cuando el player esté listo, el onReady ya arranca la música.
      // Restaurar opacidad después de un momento
      setTimeout(() => { btn.style.opacity = '1'; }, 2000);
      return;
    }
 
    if (!player || typeof player.playVideo !== 'function') return;
 
    if (playing) {
      player.pauseVideo();
    } else {
      player.playVideo();
    }
  });
 
  // Intentar reproducir automáticamente al cargar la página.
  loadYouTubeAPI();
})();
 
 
/* ──────────────────────────────────────────
   4. SCROLL REVEAL — todas las variantes
────────────────────────────────────────── */
(function initReveal() {
  const targets = document.querySelectorAll('.reveal, .reveal-left, .reveal-right, .reveal-scale');
  if (!targets.length) return;
 
  const observer = new IntersectionObserver(
    (entries) => {
      entries.forEach(entry => {
        if (entry.isIntersecting) {
          entry.target.classList.add('visible');
          observer.unobserve(entry.target);
        }
      });
    },
    { threshold: 0.10, rootMargin: '0px 0px -30px 0px' }
  );
 
  targets.forEach(el => observer.observe(el));
})();
 
 
/* ──────────────────────────────────────────
   5. SMOOTH NAV
────────────────────────────────────────── */
document.querySelectorAll('a[href^="#"]').forEach(anchor => {
  anchor.addEventListener('click', function (e) {
    const target = document.querySelector(this.getAttribute('href'));
    if (target) {
      e.preventDefault();
      target.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  });
});
 
 
/* ──────────────────────────────────────────
   6. RSVP — Confirmación por WhatsApp a AMBOS números
────────────────────────────────────────── */
(function initRSVP() {
  const PHONES = ['+59175943662', '+59170363627'];
 
  const nameInput  = document.getElementById('rsvp-name');
  const guestSpan  = document.getElementById('guest-count');
  const btnMinus   = document.getElementById('btn-minus');
  const btnPlus    = document.getElementById('btn-plus');
  const btnConfirm = document.getElementById('btn-confirm');
  const btnDecline = document.getElementById('btn-decline');
 
  if (!nameInput || !btnConfirm) return;
 
  let guestCount = 1;
 
  function waURL(phone, message) {
    return `https://wa.me/${phone}?text=${encodeURIComponent(message)}`;
  }
 
  function buildMessages() {
    const name   = nameInput.value.trim() || '[Tu nombre]';
    const guests = guestCount;
 
    const confirmMsg =
      `¡Hola! Confirmo mi asistencia a su boda.\n` +
      `Nombre: ${name}\n` +
      `Personas: ${guests}`;
 
    const declineMsg =
      `¡Hola! Lamentablemente no podré asistir a su boda.\n` +
      `Nombre: ${name}\n` +
      `Les deseo muchas bendiciones. 💒`;
 
    return { confirmMsg, declineMsg };
  }
 
  function updateLinks() {
    const { confirmMsg, declineMsg } = buildMessages();
    btnConfirm.href = waURL(PHONES[0], confirmMsg);
    btnDecline.href = waURL(PHONES[0], declineMsg);
  }
 
  // Animación del contador
  function animateCount() {
    guestSpan.style.transform = 'scale(1.3)';
    setTimeout(() => { guestSpan.style.transform = 'scale(1)'; guestSpan.style.transition = 'transform 0.2s ease'; }, 10);
    setTimeout(() => { guestSpan.style.transform = 'scale(1)'; }, 220);
  }
 
  btnMinus.addEventListener('click', function () {
    if (guestCount > 1) {
      guestCount--;
      guestSpan.textContent = guestCount;
      animateCount();
      updateLinks();
    }
  });
 
  btnPlus.addEventListener('click', function () {
    if (guestCount < 10) {
      guestCount++;
      guestSpan.textContent = guestCount;
      animateCount();
      updateLinks();
    }
  });
 
  nameInput.addEventListener('input', updateLinks);
 
  // Al confirmar → abrir ambos números
  // El href ya apunta al primer número (se abre normalmente con el click)
  // Abrimos el segundo número con un pequeño delay para no bloquear pop-ups
  btnConfirm.addEventListener('click', function (e) {
    const { confirmMsg } = buildMessages();
 
    // No prevenimos el default → abre PHONES[0] vía href
    // Abrimos PHONES[1] con delay
    setTimeout(function () {
      const url2 = waURL(PHONES[1], confirmMsg);
      window.open(url2, '_blank', 'noopener,noreferrer');
    }, 700);
  });
 
  // Al declinar → también abrir ambos números
  btnDecline.addEventListener('click', function (e) {
    const { declineMsg } = buildMessages();
 
    setTimeout(function () {
      const url2 = waURL(PHONES[1], declineMsg);
      window.open(url2, '_blank', 'noopener,noreferrer');
    }, 700);
  });
 
  // Inicializar
  updateLinks();
})();
 