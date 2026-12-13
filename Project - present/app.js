/* ==========================================================================
   EdTech Solutions — Interactive Master's Defense Deck Logic
   ========================================================================== */

(() => {
  const slides = Array.from(document.querySelectorAll('.slide'));
  const totalSlides = slides.length;
  let currentIndex = 0;

  const counterEl = document.getElementById('hudCounter');
  const progressFillEl = document.getElementById('hudProgressFill');
  const prevBtn = document.getElementById('btnPrev');
  const nextBtn = document.getElementById('btnNext');
  const themeBtn = document.getElementById('btnTheme');
  const overviewBtn = document.getElementById('btnOverview');
  const fullscreenBtn = document.getElementById('btnFullscreen');
  const liveSiteBtns = document.querySelectorAll('[data-open-live]');

  // Modals
  const overviewModal = document.getElementById('overviewModal');
  const overviewGrid = document.getElementById('overviewGrid');
  const lightboxModal = document.getElementById('lightboxModal');
  const lightboxImg = document.getElementById('lightboxImg');
  const lightboxCaption = document.getElementById('lightboxCaption');
  const liveModal = document.getElementById('liveModal');
  const liveIframe = document.getElementById('liveIframe');

  // ---------- Mini-Video Players ----------
  class MiniVideoPlayer {
    constructor(el) {
      this.el = el;
      this.frames = Array.from(el.querySelectorAll('.video-frame-img'));
      this.segs = Array.from(el.querySelectorAll('.v-seg'));
      this.playBtn = el.querySelector('.v-play-btn');
      this.prevBtn = el.querySelector('.v-prev-btn');
      this.nextBtn = el.querySelector('.v-next-btn');
      this.captionText = el.querySelector('.video-caption-text');
      this.captionStep = el.querySelector('.video-caption-step');
      this.viewport = el.querySelector('.video-viewport');
      this.index = 0;
      this.playing = false;
      this.timer = null;
      this.duration = 3600;

      this.bind();
      this.showFrame(0, false);
    }

    bind() {
      if (this.playBtn) {
        this.playBtn.addEventListener('click', (e) => {
          e.stopPropagation();
          this.toggle();
        });
      }
      if (this.prevBtn) {
        this.prevBtn.addEventListener('click', (e) => {
          e.stopPropagation();
          this.go((this.index - 1 + this.frames.length) % this.frames.length);
        });
      }
      if (this.nextBtn) {
        this.nextBtn.addEventListener('click', (e) => {
          e.stopPropagation();
          this.go((this.index + 1) % this.frames.length);
        });
      }
      this.segs.forEach((seg, idx) => {
        seg.addEventListener('click', (e) => {
          e.stopPropagation();
          this.go(idx);
        });
      });
      if (this.viewport) {
        this.viewport.addEventListener('click', () => {
          const activeImg = this.frames[this.index];
          if (activeImg) {
            openLightbox(activeImg.src, activeImg.dataset.caption || activeImg.alt);
          }
        });
      }
    }

    showFrame(idx, animateSeg = true) {
      this.index = idx;
      this.frames.forEach((img, i) => {
        img.classList.toggle('active', i === idx);
      });
      this.segs.forEach((seg, i) => {
        seg.classList.remove('active', 'done');
        const fill = seg.querySelector('.v-seg-fill');
        if (fill) {
          fill.style.transition = 'none';
          fill.style.width = i < idx ? '100%' : '0%';
          void fill.offsetWidth; // force reflow
        }
        if (i < idx) seg.classList.add('done');
        if (i === idx && animateSeg && this.playing) {
          if (fill) {
            fill.style.transition = `width ${this.duration}ms linear`;
            fill.style.width = '100%';
          }
          seg.classList.add('active');
        } else if (i === idx && !this.playing) {
          if (fill) fill.style.width = '100%';
        }
      });

      const currentImg = this.frames[idx];
      if (currentImg && this.captionText) {
        this.captionText.textContent = currentImg.dataset.caption || '';
      }
      if (this.captionStep) {
        this.captionStep.textContent = `${idx + 1} / ${this.frames.length}`;
      }
    }

    go(idx) {
      clearTimeout(this.timer);
      this.showFrame(idx, this.playing);
      if (this.playing) {
        this.scheduleNext();
      }
    }

    scheduleNext() {
      clearTimeout(this.timer);
      this.timer = setTimeout(() => {
        const nextIdx = (this.index + 1) % this.frames.length;
        this.showFrame(nextIdx, true);
        this.scheduleNext();
      }, this.duration);
    }

    play() {
      this.playing = true;
      if (this.playBtn) this.playBtn.textContent = '❚❚';
      this.showFrame(this.index, true);
      this.scheduleNext();
    }

    pause() {
      this.playing = false;
      clearTimeout(this.timer);
      if (this.playBtn) this.playBtn.textContent = '▶';
      this.showFrame(this.index, false);
    }

    toggle() {
      if (this.playing) this.pause();
      else this.play();
    }
  }

  const players = new Map();
  document.querySelectorAll('.video-player-frame').forEach((el) => {
    const slideEl = el.closest('.slide');
    const player = new MiniVideoPlayer(el);
    players.set(slideEl, player);
  });

  // ---------- Slide Navigation ----------
  function pad2(n) {
    return String(n).padStart(2, '0');
  }

  function updateSlides(newIndex) {
    const clamped = Math.max(0, Math.min(totalSlides - 1, newIndex));
    currentIndex = clamped;

    slides.forEach((slide, idx) => {
      slide.classList.remove('active', 'prev');
      if (idx === currentIndex) {
        slide.classList.add('active');
      } else if (idx < currentIndex) {
        slide.classList.add('prev');
      }

      // Auto-play / pause mini-videos per slide
      const player = players.get(slide);
      if (player) {
        if (idx === currentIndex) player.play();
        else player.pause();
      }
    });

    counterEl.textContent = `${pad2(currentIndex + 1)} / ${pad2(totalSlides)}`;
    progressFillEl.style.width = `${((currentIndex + 1) / totalSlides) * 100}%`;
    history.replaceState(null, '', `#slide-${currentIndex + 1}`);
    syncOverviewActive();
  }

  function nextSlide() {
    if (currentIndex < totalSlides - 1) updateSlides(currentIndex + 1);
  }

  function prevSlide() {
    if (currentIndex > 0) updateSlides(currentIndex - 1);
  }

  prevBtn.addEventListener('click', prevSlide);
  nextBtn.addEventListener('click', nextSlide);

  // ---------- Theme Toggle ----------
  function toggleTheme() {
    const html = document.documentElement;
    const isDark = html.getAttribute('data-theme') === 'dark';
    html.setAttribute('data-theme', isDark ? 'light' : 'dark');
    themeBtn.textContent = isDark ? '🌙 Тема' : '☀️ Тема';
  }
  themeBtn.addEventListener('click', toggleTheme);

  // ---------- Fullscreen ----------
  function toggleFullscreen() {
    if (!document.fullscreenElement) {
      document.documentElement.requestFullscreen?.();
    } else {
      document.exitFullscreen?.();
    }
  }
  fullscreenBtn.addEventListener('click', toggleFullscreen);

  // ---------- Overview Modal ----------
  function buildOverview() {
    overviewGrid.innerHTML = '';
    slides.forEach((slide, idx) => {
      const title = slide.dataset.title || `Слайд ${idx + 1}`;
      const btn = document.createElement('button');
      btn.className = 'overview-card';
      btn.innerHTML = `
        <div class="overview-card-num">СЛАЙД ${pad2(idx + 1)}</div>
        <div class="overview-card-title">${title}</div>
      `;
      btn.addEventListener('click', () => {
        updateSlides(idx);
        closeModals();
      });
      overviewGrid.appendChild(btn);
    });
  }

  function syncOverviewActive() {
    const cards = overviewGrid.querySelectorAll('.overview-card');
    cards.forEach((c, i) => c.classList.toggle('current', i === currentIndex));
  }

  overviewBtn.addEventListener('click', () => {
    overviewModal.classList.add('open');
    syncOverviewActive();
  });

  // ---------- Lightbox ----------
  function openLightbox(src, caption = '') {
    lightboxImg.src = src;
    lightboxCaption.textContent = caption;
    lightboxModal.classList.add('open');
  }

  document.querySelectorAll('[data-lightbox]').forEach((el) => {
    el.addEventListener('click', () => {
      const img = el.tagName === 'IMG' ? el : el.querySelector('img');
      if (img) openLightbox(img.src, el.dataset.caption || img.alt);
    });
  });

  // ---------- Live Site Preview Modal ----------
  liveSiteBtns.forEach((btn) => {
    btn.addEventListener('click', (e) => {
      e.preventDefault();
      if (!liveIframe.src || liveIframe.src === 'about:blank') {
        liveIframe.src = 'https://sharabaryaroslav.github.io/EdTech-Solutionn/';
      }
      liveModal.classList.add('open');
    });
  });

  function closeModals() {
    overviewModal.classList.remove('open');
    lightboxModal.classList.remove('open');
    liveModal.classList.remove('open');
  }

  document.querySelectorAll('[data-close-modal]').forEach((btn) => {
    btn.addEventListener('click', closeModals);
  });

  [overviewModal, lightboxModal, liveModal].forEach((modal) => {
    modal.addEventListener('click', (e) => {
      if (e.target === modal) closeModals();
    });
  });

  // ---------- Keyboard & Touch ----------
  document.addEventListener('keydown', (e) => {
    const modalOpen = overviewModal.classList.contains('open') ||
                      lightboxModal.classList.contains('open') ||
                      liveModal.classList.contains('open');

    if (e.key === 'Escape') {
      closeModals();
      return;
    }
    if (modalOpen) return;

    if (e.key === 'ArrowRight' || e.key === 'PageDown' || e.key === ' ') {
      e.preventDefault();
      nextSlide();
    } else if (e.key === 'ArrowLeft' || e.key === 'PageUp') {
      e.preventDefault();
      prevSlide();
    } else if (e.key === 'Home') {
      updateSlides(0);
    } else if (e.key === 'End') {
      updateSlides(totalSlides - 1);
    } else if (e.key.toLowerCase() === 'g') {
      overviewModal.classList.add('open');
      syncOverviewActive();
    } else if (e.key.toLowerCase() === 'f') {
      toggleFullscreen();
    } else if (e.key.toLowerCase() === 't') {
      toggleTheme();
    }
  });

  let touchStartX = 0;
  document.addEventListener('touchstart', (e) => {
    touchStartX = e.changedTouches[0].clientX;
  }, { passive: true });

  document.addEventListener('touchend', (e) => {
    const dx = e.changedTouches[0].clientX - touchStartX;
    if (Math.abs(dx) > 50) {
      if (dx < 0) nextSlide();
      else prevSlide();
    }
  }, { passive: true });

  // ---------- Proportional Stage Scaling (1280x720) ----------
  const slidesStage = document.getElementById('slidesStage');
  function updateStageScale() {
    if (!slidesStage) return;
    const availW = window.innerWidth - 32;
    const availH = window.innerHeight - 78;
    const scale = Math.min(availW / 1280, availH / 720, 1.35);
    slidesStage.style.setProperty('--stage-scale', Math.max(0.35, scale).toFixed(4));
  }
  window.addEventListener('resize', updateStageScale);
  document.addEventListener('fullscreenchange', () => setTimeout(updateStageScale, 80));

  // ---------- Init ----------
  updateStageScale();
  buildOverview();
  const hashMatch = window.location.hash.match(/^#slide-(\d+)$/);
  const startIdx = hashMatch ? parseInt(hashMatch[1], 10) - 1 : 0;
  updateSlides(startIdx);
})();
