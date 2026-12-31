(() => {
  'use strict';

  const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  const screens = {
    cover: document.getElementById('screen-cover'),
    card: document.getElementById('screen-card'),
    scratch: document.getElementById('screen-scratch'),
    fallback: document.getElementById('screen-fallback'),
    admin: document.getElementById('screen-admin'),
  };

  const els = {
    eventTitle: document.getElementById('event-title'),
    coverGuestName: document.getElementById('cover-guest-name'),
    btnOpen: document.getElementById('btn-open'),
    coverHeroImg: document.getElementById('cover-hero-img'),
    cardImage: document.getElementById('card-image'),
    cardImageFallback: document.getElementById('card-image-fallback'),
    cardGreetingTitle: document.getElementById('card-greeting-title'),
    cardGreetingText: document.getElementById('card-greeting-text'),
    btnToScratch: document.getElementById('btn-to-scratch'),
    scratchBox: document.getElementById('scratch-box'),
    scratchCanvas: document.getElementById('scratch-canvas'),
    scratchStatus: document.getElementById('scratch-status'),
    predictionTitle: document.getElementById('prediction-title'),
    predictionText: document.getElementById('prediction-text'),
    btnScratchReset: document.getElementById('btn-scratch-reset'),
    btnBackCard: document.getElementById('btn-back-card'),
    audioToggle: document.getElementById('audio-toggle'),
    iconPlay: document.getElementById('icon-play'),
    iconPause: document.getElementById('icon-pause'),
    audioTitle: document.getElementById('audio-title'),
    audioTime: document.getElementById('audio-time'),
    audioSeek: document.getElementById('audio-seek'),
    fallbackTitle: document.getElementById('fallback-title'),
    fallbackText: document.getElementById('fallback-text'),
    adminGrid: document.getElementById('admin-grid'),
    snowCanvas: document.getElementById('snow-canvas'),
    confettiCanvas: document.getElementById('confetti-canvas'),
  };

  function showScreen(name) {
    Object.entries(screens).forEach(([key, node]) => {
      node.hidden = key !== name;
    });
    window.scrollTo({ top: 0, behavior: 'auto' });
  }

  function formatTime(sec) {
    if (!Number.isFinite(sec) || sec < 0) return '0:00';
    const whole = Math.floor(sec);
    const m = Math.floor(whole / 60);
    const s = whole % 60;
    return `${m}:${String(s).padStart(2, '0')}`;
  }

  /* ------------------------------------------------------------
   * Snow & Confetti Canvas Effects
   * ------------------------------------------------------------ */
  const fx = (() => {
    let snowActive = false;
    let snowflakes = [];
    let confetti = [];
    let confettiRaf = null;
    let snowRaf = null;

    function resizeCanvas(canvas) {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.floor(window.innerWidth * dpr);
      canvas.height = Math.floor(window.innerHeight * dpr);
      const ctx = canvas.getContext('2d');
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      return ctx;
    }

    function startSnow() {
      if (prefersReducedMotion || snowActive) return;
      snowActive = true;
      const ctx = resizeCanvas(els.snowCanvas);
      const count = 42;
      snowflakes = Array.from({ length: count }, () => ({
        x: Math.random() * window.innerWidth,
        y: Math.random() * window.innerHeight,
        r: 1 + Math.random() * 2.2,
        speed: 0.35 + Math.random() * 0.75,
        drift: (Math.random() - 0.5) * 0.45,
        alpha: 0.25 + Math.random() * 0.45,
      }));

      window.addEventListener('resize', () => resizeCanvas(els.snowCanvas));

      const tick = () => {
        const w = window.innerWidth;
        const h = window.innerHeight;
        ctx.clearRect(0, 0, w, h);
        for (const f of snowflakes) {
          f.y += f.speed;
          f.x += f.drift + Math.sin(f.y * 0.015) * 0.25;
          if (f.y > h + 6) {
            f.y = -6;
            f.x = Math.random() * w;
          }
          if (f.x > w + 6) f.x = -6;
          if (f.x < -6) f.x = w + 6;
          ctx.beginPath();
          ctx.arc(f.x, f.y, f.r, 0, Math.PI * 2);
          ctx.fillStyle = `rgba(251, 244, 230, ${f.alpha})`;
          ctx.fill();
        }
        snowRaf = requestAnimationFrame(tick);
      };
      snowRaf = requestAnimationFrame(tick);
    }

    function burstConfetti(originYRatio = 0.55) {
      if (prefersReducedMotion) return;
      const ctx = resizeCanvas(els.confettiCanvas);
      const w = window.innerWidth;
      const h = window.innerHeight;
      const colors = ['#f7e4b6', '#e2be76', '#b38038', '#a8223e', '#fbf4e6'];

      for (let i = 0; i < 65; i += 1) {
        const angle = -Math.PI / 2 + (Math.random() - 0.5) * 2.2;
        const velocity = 4 + Math.random() * 8.5;
        confetti.push({
          x: w * 0.5 + (Math.random() - 0.5) * 60,
          y: h * originYRatio,
          vx: Math.cos(angle) * velocity,
          vy: Math.sin(angle) * velocity - 1.5,
          size: 5 + Math.random() * 5,
          rot: Math.random() * Math.PI * 2,
          vRot: (Math.random() - 0.5) * 0.2,
          color: colors[i % colors.length],
          life: 1,
        });
      }

      if (confettiRaf) return;
      const tick = () => {
        const cw = window.innerWidth;
        const ch = window.innerHeight;
        ctx.clearRect(0, 0, cw, ch);
        confetti = confetti.filter((p) => p.life > 0.02 && p.y < ch + 30);
        for (const p of confetti) {
          p.vy += 0.22;
          p.vx *= 0.985;
          p.x += p.vx;
          p.y += p.vy;
          p.rot += p.vRot;
          p.life *= 0.985;

          ctx.save();
          ctx.translate(p.x, p.y);
          ctx.rotate(p.rot);
          ctx.globalAlpha = Math.max(0, p.life);
          ctx.fillStyle = p.color;
          ctx.fillRect(-p.size * 0.5, -p.size * 0.28, p.size, p.size * 0.56);
          ctx.restore();
        }
        if (confetti.length > 0) {
          confettiRaf = requestAnimationFrame(tick);
        } else {
          ctx.clearRect(0, 0, cw, ch);
          confettiRaf = null;
        }
      };
      confettiRaf = requestAnimationFrame(tick);
    }

    return { startSnow, burstConfetti };
  })();

  /* ------------------------------------------------------------
   * Audio Player + Web Audio Festive Chime Fallback
   * ------------------------------------------------------------ */
  function createAudioManager() {
    const htmlAudio = new Audio();
    htmlAudio.preload = 'metadata';

    let audioCtx = null;
    let sources = [];
    let primarySrc = '';
    let fallbackSrc = '';
    let baseTitle = 'Праздничная мелодия';

    // Mode: 'html' (MP3 file) or 'chime' (Web Audio fallback)
    let mode = 'html';
    let chimePlaying = false;
    let chimeDuration = 16;
    let chimeElapsed = 0;
    let chimeTimer = null;
    let chimeStepIndex = 0;
    let nextNoteAt = 0;

    // 9 distinct recognizable festive motifs (polyphonic: [freq|freqs[], dur, bassFreq?])
    const guestThemes = {
      // Jingle Bells — soft music box
      'guest-01': {
        wave: 'sine',
        cutoff: 1600,
        gain: 0.05,
        notes: [
          [659.25, 0.35, 261.63], [659.25, 0.35], [659.25, 0.7],
          [659.25, 0.35, 261.63], [659.25, 0.35], [659.25, 0.7],
          [659.25, 0.35, 261.63], [783.99, 0.35], [523.25, 0.5], [587.33, 0.25], [659.25, 1.1],
          [698.46, 0.35, 174.61], [698.46, 0.35], [698.46, 0.5], [698.46, 0.25],
          [698.46, 0.35, 261.63], [659.25, 0.35], [659.25, 0.35], [659.25, 0.2], [659.25, 0.2],
          [659.25, 0.35, 196.0], [587.33, 0.35], [587.33, 0.35], [659.25, 0.35], [587.33, 0.7], [783.99, 0.8],
        ],
      },
      // Warm Lo-Fi New Year Jazz chords (Dm9 -> G13 -> Cmaj9 -> A7)
      'guest-02': {
        wave: 'triangle',
        cutoff: 950,
        gain: 0.032,
        notes: [
          [[293.66, 349.23, 440.0, 523.25, 659.25], 1.8, 146.83],
          [[392.0, 493.88, 587.33, 659.25, 783.99], 1.8, 196.0],
          [[261.63, 329.63, 392.0, 493.88, 587.33], 1.8, 130.81],
          [[220.0, 277.18, 329.63, 392.0, 493.88], 1.8, 110.0],
        ],
      },
      // В лесу родилась ёлочка — warm electric piano
      'guest-03': {
        wave: 'triangle',
        cutoff: 1200,
        gain: 0.045,
        notes: [
          [261.63, 0.45, 130.81], [440.0, 0.45], [440.0, 0.45], [392.0, 0.45],
          [440.0, 0.45, 174.61], [349.23, 0.45], [261.63, 0.45], [261.63, 0.45],
          [261.63, 0.45, 130.81], [440.0, 0.45], [440.0, 0.45], [466.16, 0.45],
          [392.0, 0.45, 196.0], [523.25, 1.1],
        ],
      },
      // Щедрик / Carol of the Bells — soft kalimba ostinato
      'guest-04': {
        wave: 'sine',
        cutoff: 1500,
        gain: 0.048,
        notes: [
          [659.25, 0.3, 164.81], [622.25, 0.16], [659.25, 0.16], [523.25, 0.3],
          [659.25, 0.3, 146.83], [622.25, 0.16], [659.25, 0.16], [523.25, 0.3],
          [659.25, 0.3, 130.81], [622.25, 0.16], [659.25, 0.16], [523.25, 0.3],
          [659.25, 0.3, 123.47], [622.25, 0.16], [659.25, 0.16], [523.25, 0.45],
        ],
      },
      // We Wish You a Merry Christmas — warm marimba
      'guest-05': {
        wave: 'sine',
        cutoff: 1350,
        gain: 0.052,
        notes: [
          [392.0, 0.38, 196.0], [523.25, 0.38], [523.25, 0.2], [587.33, 0.2], [523.25, 0.2], [493.88, 0.2],
          [440.0, 0.38, 220.0], [440.0, 0.38], [440.0, 0.38],
          [587.33, 0.38, 146.83], [587.33, 0.2], [659.25, 0.2], [587.33, 0.2], [523.25, 0.2],
          [493.88, 0.38, 196.0], [392.0, 0.38], [392.0, 0.38],
          [659.25, 0.38, 130.81], [659.25, 0.2], [698.46, 0.2], [659.25, 0.2], [587.33, 0.2],
          [523.25, 0.38, 174.61], [440.0, 0.38], [392.0, 0.2], [392.0, 0.2],
          [440.0, 0.38, 196.0], [587.33, 0.38], [493.88, 0.38], [523.25, 0.9],
        ],
      },
      // Зимний вальс 3/4 — gentle waltz with warm chords
      'guest-06': {
        wave: 'triangle',
        cutoff: 1150,
        gain: 0.036,
        notes: [
          [523.25, 0.45, 130.81], [[329.63, 392.0], 0.45], [[329.63, 392.0], 0.45],
          [587.33, 0.45, 196.0], [[392.0, 493.88], 0.45], [[392.0, 493.88], 0.45],
          [659.25, 0.45, 174.61], [[349.23, 440.0], 0.45], [[349.23, 440.0], 0.45],
          [523.25, 0.9, 130.81], [[329.63, 392.0], 0.45],
        ],
      },
      // Тихая ночь / Silent Night — soft lullaby harp
      'guest-07': {
        wave: 'sine',
        cutoff: 1250,
        gain: 0.048,
        notes: [
          [392.0, 0.6, 130.81], [440.0, 0.22], [392.0, 0.42], [329.63, 1.0],
          [392.0, 0.6, 130.81], [440.0, 0.22], [392.0, 0.42], [329.63, 1.0],
          [587.33, 0.7, 196.0], [587.33, 0.4], [493.88, 1.0],
          [523.25, 0.7, 130.81], [523.25, 0.4], [392.0, 1.1],
        ],
      },
      // Deck the Halls — warm pizzicato bounce
      'guest-08': {
        wave: 'triangle',
        cutoff: 1400,
        gain: 0.042,
        notes: [
          [523.25, 0.36, 130.81], [493.88, 0.18], [440.0, 0.36], [392.0, 0.36],
          [349.23, 0.36, 174.61], [392.0, 0.36], [440.0, 0.36], [349.23, 0.36],
          [392.0, 0.18, 196.0], [440.0, 0.18], [493.88, 0.18], [392.0, 0.18], [440.0, 0.36], [392.0, 0.18], [349.23, 0.36], [329.63, 0.36], [261.63, 0.7],
        ],
      },
      // Auld Lang Syne — mellow warm piano
      'guest-09': {
        wave: 'sine',
        cutoff: 1300,
        gain: 0.048,
        notes: [
          [261.63, 0.45, 130.81], [349.23, 0.65, 174.61], [349.23, 0.25], [349.23, 0.45],
          [440.0, 0.45, 174.61], [392.0, 0.65, 130.81], [349.23, 0.25], [392.0, 0.45],
          [440.0, 0.45, 174.61], [349.23, 0.65], [349.23, 0.25], [440.0, 0.45],
          [523.25, 0.45, 130.81], [587.33, 1.1, 233.08],
        ],
      },
    };
    let activeTheme = guestThemes['guest-01'];
    let melody = activeTheme.notes;

    function ensureAudioCtx() {
      if (!audioCtx) {
        const Ctx = window.AudioContext || window.webkitAudioContext;
        if (Ctx) audioCtx = new Ctx();
      }
      if (audioCtx && audioCtx.state === 'suspended') {
        audioCtx.resume().catch(() => {});
      }
      return audioCtx;
    }

    function playTone(freq, dur, when, peak, wave, cutoff) {
      if (!audioCtx || !freq) return;
      const osc = audioCtx.createOscillator();
      const filter = audioCtx.createBiquadFilter();
      const gain = audioCtx.createGain();

      osc.type = wave;
      osc.frequency.setValueAtTime(freq, when);

      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(cutoff, when);

      gain.gain.setValueAtTime(0.0001, when);
      gain.gain.exponentialRampToValueAtTime(peak, when + 0.035);
      gain.gain.exponentialRampToValueAtTime(0.0001, when + Math.max(0.42, dur * 1.45));

      osc.connect(filter);
      filter.connect(gain);
      gain.connect(audioCtx.destination);

      osc.start(when);
      osc.stop(when + Math.max(0.46, dur * 1.5));
    }

    function playChimeNote(freqOrChord, dur, when, bassFreq) {
      const wave = activeTheme.wave || 'sine';
      const cutoff = activeTheme.cutoff || 1400;
      const peak = activeTheme.gain || 0.048;
      if (Array.isArray(freqOrChord)) {
        const chordPeak = peak / Math.max(1.8, freqOrChord.length * 0.65);
        for (const f of freqOrChord) {
          playTone(f, dur, when, chordPeak, wave, cutoff);
        }
      } else {
        playTone(freqOrChord, dur, when, peak, wave, cutoff);
      }
      if (bassFreq) {
        playTone(bassFreq, dur * 1.6, when, peak * 0.65, 'sine', 600);
      }
    }

    function updateUi(isPlaying, current, total) {
      els.iconPlay.hidden = isPlaying;
      els.iconPause.hidden = !isPlaying;
      els.audioToggle.setAttribute('aria-pressed', String(isPlaying));
      els.audioToggle.setAttribute(
        'aria-label',
        isPlaying ? 'Поставить мелодию на паузу' : 'Воспроизвести мелодию'
      );
      els.audioTime.textContent = `${formatTime(current)} / ${formatTime(total)}`;
      if (total > 0) {
        els.audioSeek.value = String(Math.min(100, (current / total) * 100));
      } else {
        els.audioSeek.value = '0';
      }
    }

    function stopChime() {
      chimePlaying = false;
      if (chimeTimer) {
        clearInterval(chimeTimer);
        chimeTimer = null;
      }
      updateUi(false, chimeElapsed, chimeDuration);
    }

    function startChime() {
      const ctx = ensureAudioCtx();
      if (!ctx) return;
      mode = 'chime';
      els.audioTitle.textContent = baseTitle;
      if (chimeElapsed >= chimeDuration) {
        chimeElapsed = 0;
        chimeStepIndex = 0;
      }
      chimePlaying = true;
      nextNoteAt = ctx.currentTime + 0.04;
      updateUi(true, chimeElapsed, chimeDuration);

      if (chimeTimer) clearInterval(chimeTimer);
      chimeTimer = setInterval(() => {
        if (!chimePlaying || !audioCtx || audioCtx.state !== 'running') return;
        const now = audioCtx.currentTime;
        if (nextNoteAt < now) {
          nextNoteAt = now + 0.04;
        }
        chimeElapsed += 0.1;
        let scheduled = 0;
        while (nextNoteAt < now + 0.25 && scheduled < 8) {
          const [freq, dur, bassFreq] = melody[chimeStepIndex % melody.length];
          playChimeNote(freq, dur, nextNoteAt, bassFreq);
          nextNoteAt += dur;
          chimeStepIndex += 1;
          scheduled += 1;
        }
        if (chimeElapsed >= chimeDuration) {
          chimeElapsed = 0;
          chimeStepIndex = 0;
        }
        updateUi(true, chimeElapsed, chimeDuration);
      }, 100);
    }

    function switchToChimeAndPlay() {
      htmlAudio.pause();
      startChime();
    }

    htmlAudio.addEventListener('timeupdate', () => {
      if (mode !== 'html') return;
      updateUi(!htmlAudio.paused, htmlAudio.currentTime, htmlAudio.duration || 0);
    });

    htmlAudio.addEventListener('loadedmetadata', () => {
      if (mode !== 'html') return;
      updateUi(!htmlAudio.paused, htmlAudio.currentTime, htmlAudio.duration || 0);
    });

    htmlAudio.addEventListener('play', () => {
      if (mode === 'html') updateUi(true, htmlAudio.currentTime, htmlAudio.duration || 0);
    });

    htmlAudio.addEventListener('pause', () => {
      if (mode === 'html') updateUi(false, htmlAudio.currentTime, htmlAudio.duration || 0);
    });

    htmlAudio.addEventListener('ended', () => {
      if (mode === 'html') updateUi(false, 0, htmlAudio.duration || 0);
    });

    function playNextOrFallback() {
      if (sources.length > 0) {
        const nextSrc = sources.shift();
        htmlAudio.src = nextSrc;
        htmlAudio.play().catch(() => {
          playNextOrFallback();
        });
      } else {
        switchToChimeAndPlay();
      }
    }

    htmlAudio.addEventListener('error', () => {
      if (mode !== 'html') return;
      playNextOrFallback();
    });

    function init(guest, defaultAudio) {
      activeTheme = guestThemes[guest.id] || guestThemes['guest-01'];
      melody = activeTheme.notes;
      chimeDuration = Math.max(8, Math.round(melody.reduce((sum, n) => sum + n[1], 0)));
      chimeElapsed = 0;
      chimeStepIndex = 0;
      primarySrc = guest.audio || '';
      fallbackSrc = defaultAudio && defaultAudio !== primarySrc ? defaultAudio : '';
      baseTitle = guest.audioTitle || 'Праздничная мелодия';
      els.audioTitle.textContent = baseTitle;
      sources = [primarySrc, fallbackSrc].filter(Boolean);
      mode = sources.length > 0 ? 'html' : 'chime';
      updateUi(false, 0, mode === 'chime' ? chimeDuration : 0);
    }

    function unlockAndPlay() {
      ensureAudioCtx();
      if (mode === 'chime' || sources.length === 0) {
        startChime();
        return;
      }
      playNextOrFallback();
    }

    function toggle() {
      ensureAudioCtx();
      if (mode === 'chime') {
        if (chimePlaying) stopChime();
        else startChime();
        return;
      }
      if (!htmlAudio.src) {
        unlockAndPlay();
        return;
      }
      if (htmlAudio.paused) {
        htmlAudio.play().catch(() => switchToChimeAndPlay());
      } else {
        htmlAudio.pause();
      }
    }

    function seek(percent) {
      const ratio = Math.max(0, Math.min(1, percent / 100));
      if (mode === 'chime') {
        chimeElapsed = chimeDuration * ratio;
        chimeStepIndex = Math.floor(melody.length * ratio);
        if (audioCtx) nextNoteAt = audioCtx.currentTime + 0.04;
        updateUi(chimePlaying, chimeElapsed, chimeDuration);
        return;
      }
      if (Number.isFinite(htmlAudio.duration) && htmlAudio.duration > 0) {
        htmlAudio.currentTime = htmlAudio.duration * ratio;
      }
    }

    return { init, unlockAndPlay, toggle, seek };
  }

  /* ------------------------------------------------------------
   * Interactive Metallic Gold Scratch Canvas
   * ------------------------------------------------------------ */
  function createScratchCard() {
    const canvas = els.scratchCanvas;
    const ctx = canvas.getContext('2d', { willReadFrequently: true });
    let isDrawing = false;
    let isRevealed = false;
    let activePointerId = null;
    let lastPoint = null;
    let moveCounter = 0;
    let currentDpr = 1;

    function drawGoldFoil() {
      const width = Math.max(260, Math.floor(els.scratchBox.clientWidth || 300));
      const height = Math.max(260, Math.floor(els.scratchBox.clientHeight || 280));
      currentDpr = Math.min(window.devicePixelRatio || 1, 2);

      canvas.width = Math.round(width * currentDpr);
      canvas.height = Math.round(height * currentDpr);
      ctx.setTransform(currentDpr, 0, 0, currentDpr, 0, 0);
      ctx.globalCompositeOperation = 'source-over';

      // Rich brushed metallic gold gradient
      const grad = ctx.createLinearGradient(0, 0, width, height);
      grad.addColorStop(0, '#c89542');
      grad.addColorStop(0.28, '#f5dea4');
      grad.addColorStop(0.52, '#d8aa58');
      grad.addColorStop(0.76, '#fae8b8');
      grad.addColorStop(1, '#b67d2d');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, width, height);

      // Subtle diagonal shimmer texture
      ctx.strokeStyle = 'rgba(255, 250, 232, 0.18)';
      ctx.lineWidth = 1;
      for (let i = -height; i < width + height; i += 9) {
        ctx.beginPath();
        ctx.moveTo(i, 0);
        ctx.lineTo(i + height * 0.45, height);
        ctx.stroke();
      }

      // Soft inner border on foil
      ctx.strokeStyle = 'rgba(92, 54, 12, 0.35)';
      ctx.lineWidth = 2;
      ctx.strokeRect(10, 10, width - 20, height - 20);

      // Hint text directly on the scratch layer
      ctx.fillStyle = '#3b1f07';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.font = '600 22px "Cormorant Garamond", Georgia, serif';
      ctx.fillText('Сотрите пальцем', width / 2, height / 2 - 10);

      ctx.font = '500 13px "Manrope", sans-serif';
      ctx.fillStyle = 'rgba(59, 31, 7, 0.78)';
      ctx.fillText('чтобы увидеть предсказание на 2027', width / 2, height / 2 + 18);
    }

    function reset() {
      isDrawing = false;
      isRevealed = false;
      activePointerId = null;
      lastPoint = null;
      moveCounter = 0;
      els.scratchBox.classList.remove('is-revealed');
      els.scratchStatus.textContent =
        'Сотрите золотой слой пальцем, чтобы открыть послание Огненной Козы.';
      drawGoldFoil();
    }

    function getPoint(e) {
      const rect = canvas.getBoundingClientRect();
      return {
        x: e.clientX - rect.left,
        y: e.clientY - rect.top,
      };
    }

    function scratchSegment(from, to) {
      ctx.globalCompositeOperation = 'destination-out';
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.lineWidth = 48;
      ctx.beginPath();
      ctx.moveTo(from.x, from.y);
      ctx.lineTo(to.x, to.y);
      ctx.stroke();
    }

    function checkRevealThreshold() {
      if (isRevealed) return;
      const data = ctx.getImageData(0, 0, canvas.width, canvas.height).data;
      let cleared = 0;
      let sampled = 0;
      // Sample every 4th pixel for fast mobile performance
      for (let i = 3; i < data.length; i += 16) {
        sampled += 1;
        if (data[i] < 128) cleared += 1;
      }
      if (sampled > 0 && cleared / sampled > 0.45) {
        isRevealed = true;
        isDrawing = false;
        els.scratchBox.classList.add('is-revealed');
        els.scratchStatus.textContent = 'Предсказание на 2027 год открыто!';
        fx.burstConfetti(0.45);
      }
    }

    canvas.addEventListener('pointerdown', (e) => {
      if (isRevealed || (activePointerId !== null && activePointerId !== e.pointerId)) return;
      e.preventDefault();
      activePointerId = e.pointerId;
      try {
        canvas.setPointerCapture(e.pointerId);
      } catch (_) {}
      isDrawing = true;
      lastPoint = getPoint(e);
      scratchSegment(lastPoint, { x: lastPoint.x + 0.1, y: lastPoint.y + 0.1 });
    });

    canvas.addEventListener('pointermove', (e) => {
      if (!isDrawing || isRevealed || e.pointerId !== activePointerId) return;
      e.preventDefault();
      const pt = getPoint(e);
      scratchSegment(lastPoint || pt, pt);
      lastPoint = pt;
      moveCounter += 1;
      if (moveCounter % 6 === 0) {
        checkRevealThreshold();
      }
    });

    const endStroke = (e) => {
      if (!isDrawing || (e && e.pointerId !== activePointerId)) return;
      isDrawing = false;
      activePointerId = null;
      lastPoint = null;
      checkRevealThreshold();
    };

    canvas.addEventListener('pointerup', endStroke);
    canvas.addEventListener('pointercancel', endStroke);

    return { reset };
  }

  /* ------------------------------------------------------------
   * App Bootstrap & Routing
   * ------------------------------------------------------------ */
  async function init() {
    const params = new URLSearchParams(window.location.search);
    const code = (params.get('g') || '').trim().toLowerCase();
    const isAdmin = params.get('admin') === '1';

    let data;
    try {
      const resp = await fetch('data/guests.json?v=3', { cache: 'no-store' });
      if (!resp.ok) throw new Error(`HTTP ${resp.status}`);
      data = await resp.json();
    } catch (err) {
      els.fallbackTitle.textContent = 'Не удалось загрузить открытку';
      els.fallbackText.textContent =
        'Проверьте подключение или откройте страницу через локальный/веб-сервер.';
      showScreen('fallback');
      return;
    }

    if (data.eventTitle) {
      els.eventTitle.textContent = data.eventTitle;
      document.title = data.eventTitle;
    }

    // ?admin=1 host preview grid
    if (isAdmin) {
      els.adminGrid.innerHTML = '';
      for (const guest of data.guests || []) {
        const link = document.createElement('a');
        link.className = 'admin-card';
        link.href = `?g=${encodeURIComponent(guest.code)}`;

        const thumbWrap = document.createElement('div');
        thumbWrap.className = 'admin-thumb';

        const img = document.createElement('img');
        img.src = guest.image;
        img.alt = guest.name;
        img.loading = 'lazy';
        img.addEventListener('error', () => {
          img.hidden = true;
        });
        thumbWrap.append(img);

        const body = document.createElement('div');
        body.className = 'admin-body';

        const nameEl = document.createElement('span');
        nameEl.className = 'admin-name';
        nameEl.textContent = guest.name;

        body.append(nameEl);
        link.append(thumbWrap, body);
        els.adminGrid.append(link);
      }
      showScreen('admin');
      return;
    }

    const guest = (data.guests || []).find(
      (item) => (item.code || '').toLowerCase() === code
    );

    if (!guest) {
      showScreen('fallback');
      return;
    }

    // Populate guest content
    const displayGenitive = guest.nameGenitive || guest.name;
    document.title = `Для ${displayGenitive} · С Новым 2027 годом`;
    els.coverGuestName.textContent = displayGenitive;

    els.coverHeroImg.addEventListener('error', () => {
      els.coverHeroImg.hidden = true;
    });

    els.cardImage.src = guest.image;
    els.cardImage.alt = guest.name;
    els.cardImageFallback.hidden = true;
    els.cardImage.addEventListener('error', () => {
      els.cardImage.hidden = true;
      els.cardImageFallback.hidden = false;
    });

    els.cardGreetingTitle.textContent = guest.greetingTitle;
    els.cardGreetingText.textContent = guest.greetingText;
    els.predictionTitle.textContent = guest.predictionTitle;
    els.predictionText.textContent = guest.predictionText;

    const player = createAudioManager();
    player.init(guest, data.defaultAudio);

    const scratch = createScratchCard();

    els.btnOpen.addEventListener('click', () => {
      player.unlockAndPlay();
      fx.burstConfetti(0.6);
      fx.startSnow();
      showScreen('card');
    });

    els.audioToggle.addEventListener('click', () => {
      player.toggle();
    });

    els.audioSeek.addEventListener('input', (e) => {
      player.seek(Number(e.target.value));
    });

    els.btnToScratch.addEventListener('click', () => {
      showScreen('scratch');
      scratch.reset();
    });

    els.btnScratchReset.addEventListener('click', () => {
      scratch.reset();
    });

    els.btnBackCard.addEventListener('click', () => {
      showScreen('card');
    });

    showScreen('cover');
  }

  init();
})();
