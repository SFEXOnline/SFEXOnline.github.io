(() => {
const webTrailer = document.querySelector('[data-web-trailer]');
const trailerControls = document.querySelector('[data-trailer-controls]');
if (webTrailer && trailerControls) {
  const playButton = trailerControls.querySelector('[data-trailer-play]');
  const soundButton = trailerControls.querySelector('[data-trailer-sound]');
  webTrailer.defaultMuted = true;
  webTrailer.muted = true;
  webTrailer.controls = false;
  trailerControls.hidden = false;
  const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
  let manuallyPaused = motion.matches || navigator.connection?.saveData === true;
  let visible = false;
  let autoplayBlocked = false;
  let pendingPlay = false;
  const updateControls = () => {
    playButton.textContent = webTrailer.paused ? 'Play' : 'Pause';
    playButton.setAttribute('aria-label', webTrailer.paused ? 'Play trailer' : 'Pause trailer');
    soundButton.textContent = webTrailer.muted ? 'Unmute' : 'Mute';
    soundButton.setAttribute('aria-label', webTrailer.muted ? 'Unmute trailer' : 'Mute trailer');

  };
  const playTrailer = () => {
    if (pendingPlay || !webTrailer.paused) return;
    pendingPlay = true;
    webTrailer.play().catch(error => { autoplayBlocked = error.name !== 'AbortError'; }).finally(() => {
      pendingPlay = false;
      updateControls();
    });
  };
  const syncTrailer = () => {
    if (!visible || document.hidden || manuallyPaused) {
      webTrailer.pause();
    } else if (!autoplayBlocked) {
      playTrailer();
    }
    updateControls();
  };
  const checkVisible = () => {
    const r = webTrailer.getBoundingClientRect();
    const height = Math.max(0, Math.min(r.bottom, window.innerHeight) - Math.max(r.top, 0));
    const width = Math.max(0, Math.min(r.right, window.innerWidth) - Math.max(r.left, 0));
    visible = r.height > 0 && r.width > 0 && height * width >= r.height * r.width * 0.35;
    syncTrailer();
  };
  playButton.addEventListener('click', () => {
    if (!webTrailer.paused || pendingPlay) {
      manuallyPaused = true;
      webTrailer.pause();
    } else {
      manuallyPaused = false;
      autoplayBlocked = false;
      playTrailer();
    }
    updateControls();
  });
  soundButton.addEventListener('click', () => {
    webTrailer.muted = !webTrailer.muted;
    updateControls();
  });
  for (const event of ['play', 'pause', 'volumechange', 'ended']) {
    webTrailer.addEventListener(event, updateControls);
  }
  document.addEventListener('visibilitychange', syncTrailer);
  motion.addEventListener?.('change', event => {
    if (event.matches) { manuallyPaused = true; syncTrailer(); }
  });
  if ('IntersectionObserver' in window) {
    const observer = new IntersectionObserver(entries => {
      for (const entry of entries) {
        visible = entry.isIntersecting && entry.intersectionRatio >= 0.35;
        syncTrailer();
      }
    }, {threshold:[0, 0.35]});
    observer.observe(webTrailer);
  } else {
    window.addEventListener('scroll', checkVisible, {passive:true});
    window.addEventListener('resize', checkVisible);
  }
  checkVisible();
}

})();
// Main navigation and page features
// High-res thumbnails come directly from their YouTube upload.
function attachYouTubeThumbnailFallback(img) {
  const id = img.dataset.youtubeThumbnail;
  if (!id || !/^[\w-]{11}$/.test(id)) return;
  let fellBack = false;
  const fallback = () => {
    if (fellBack) return;
    fellBack = true;
    img.src = `https://i.ytimg.com/vi/${id}/hqdefault.jpg?sfex=20261218`;
  };
  const checkSize = () => { if (img.naturalWidth < 320) fallback(); };
  img.addEventListener('error', fallback);
  img.addEventListener('load', checkSize);
  if (img.complete) checkSize();
}
document.querySelectorAll('img[data-youtube-thumbnail]').forEach(attachYouTubeThumbnailFallback);

const navToggle = document.querySelector('.nav-toggle');
const navLinks = document.querySelector('.nav-links');
if (navToggle && navLinks) {
  const setNavOpen = (open) => {
    navLinks.classList.toggle('open', open);
    navToggle.setAttribute('aria-expanded', String(open));
    navToggle.setAttribute('aria-label', open ? 'Close navigation' : 'Open navigation');
  };

  navToggle.addEventListener('click', () => {
    setNavOpen(!navLinks.classList.contains('open'));
  });

  navLinks.querySelectorAll('a').forEach((link) => {
    link.addEventListener('click', () => setNavOpen(false));
  });

  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && navLinks.classList.contains('open')) {
      setNavOpen(false);
      navToggle.focus();
    }
  });
}

const observer = new IntersectionObserver((entries) => {
  entries.forEach((entry) => {
    if (entry.isIntersecting) entry.target.classList.add('visible');
  });
}, { threshold: 0.08 });

document.querySelectorAll('.reveal').forEach((el) => observer.observe(el));

const filters = document.querySelectorAll('[data-filter]');
const matches = document.querySelectorAll('[data-game]');
const archiveCount = document.querySelector('[data-archive-count]');
const archiveSearch = document.querySelector('#archive-search');
let currentArchiveFilter = 'all';
const applyArchiveFilter = (value) => {
  currentArchiveFilter = value;
  const query = (archiveSearch?.value || '').trim().toLocaleLowerCase().split(/\s+/).filter(Boolean);
  filters.forEach((b) => {
    const active = b.dataset.filter === value;
    b.classList.toggle('active', active);
    b.setAttribute('aria-pressed', String(active));
  });
  let visibleCount = 0;
  matches.forEach((card) => {
    const filterHidden = value === 'must-see'
      ? card.dataset.mustSee !== 'true'
      : value !== 'all' && card.dataset.game !== value;
    const haystack = card.textContent.toLocaleLowerCase();
    const hidden = filterHidden || query.some(word => !haystack.includes(word));
    card.hidden = hidden;
    if (!hidden) visibleCount += 1;
  });
  if (archiveCount) archiveCount.textContent = String(visibleCount);
  const unit = document.querySelector("[data-archive-unit]"); if (unit) unit.textContent = visibleCount === 1 ? "video" : "videos";
};

filters.forEach((button) => {
  button.addEventListener('click', () => applyArchiveFilter(button.dataset.filter));
});

archiveSearch?.addEventListener('input', () => applyArchiveFilter(currentArchiveFilter));

if (filters.length && matches.length) {
  const params = new URLSearchParams(window.location.search);
  const requestedView = params.get('view');
  const requestedGame = params.get('game');
  if (requestedView === 'must-see') applyArchiveFilter('must-see');
  else if (['expa','ex2','ex3'].includes(requestedGame)) applyArchiveFilter(requestedGame);
}

document.querySelectorAll('.lite-video:not(.match-stage-video)').forEach((button) => {
  button.addEventListener('click', () => {
    const id = button.dataset.video;
    const start = Number(button.dataset.start || 0);
    const iframe = document.createElement('iframe');
    const startParam = start > 0 ? `&start=${start}` : '';
    iframe.src = `https://www.youtube-nocookie.com/embed/${id}?autoplay=1&rel=0${startParam}`;
    iframe.title = button.getAttribute('aria-label') || 'SFEXOnline YouTube video';
    iframe.allow = 'accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share';
    iframe.allowFullscreen = true;
    iframe.style.width = '100%';
    iframe.style.height = '100%';
    iframe.style.border = '0';
    button.replaceChildren(iframe);
    button.style.cursor = 'default';
  }, { once: true });
});


const matchStage = document.querySelector('[data-match-stage]');
if (matchStage) {
  const matchData = {
    expa: {
      video: '0N3A4JjT6iQ', start: 7,
      poster: 'https://i.ytimg.com/vi/0N3A4JjT6iQ/maxresdefault.jpg?sfex=20261218',
      alt: 'MasterFighterX vs Cahit Street Fighter EX Plus Alpha thumbnail',
      aria: 'Play MasterFighterX vs Cahit in Street Fighter EX Plus Alpha',
      chip: 'HYPE SET', meta: 'EX PLUS ALPHA • HYPE SET',
      title: 'MasterFighterX vs Cahit',
      youtube: 'https://www.youtube.com/watch?v=0N3A4JjT6iQ&t=7s',
      explore: 'games/ex-plus-alpha/', exploreText: 'Explore EX Plus Alpha'
    },
    ex2: {
      video: '9G2RY46PXfQ', start: 0,
      poster: 'https://i.ytimg.com/vi/9G2RY46PXfQ/maxresdefault.jpg?sfex=20261218',
      alt: 'Soniya Chan vs OnNine, Vulcano Rosso vs Hokuto, Street Fighter EX2 Plus thumbnail',
      aria: 'Play Soniya Chan vs OnNine in Street Fighter EX2 Plus',
      chip: 'HYPE SET', meta: 'EX2 PLUS • HYPE SET',
      title: 'Soniya Chan vs OnNine',
      youtube: 'https://www.youtube.com/watch?v=9G2RY46PXfQ',
      explore: 'games/ex2-plus/', exploreText: 'Explore EX2 Plus'
    },
    ex3: {
      video: 'KZVFyn2Y-2I', start: 0,
      poster: 'https://i.ytimg.com/vi/KZVFyn2Y-2I/maxresdefault.jpg?sfex=20261218',
      alt: 'ShinBison vs Nicolas Street Fighter EX3 thumbnail',
      aria: 'Play ShinBison vs Nicolas in Street Fighter EX3',
      chip: 'THURSDAY NIGHT EX', meta: 'EX3 • THURSDAY NIGHT EX',
      title: 'ShinBison vs Nicolas',
      youtube: 'https://www.youtube.com/watch?v=KZVFyn2Y-2I',
      explore: 'games/ex3/', exploreText: 'Explore EX3'
    }
  };

  const tabs = [...matchStage.querySelectorAll('[data-match-key]')];
  const videoButton = matchStage.querySelector('.match-stage-video');
  const poster = matchStage.querySelector('[data-match-poster]');
  const chip = matchStage.querySelector('[data-match-chip]');
  const meta = matchStage.querySelector('[data-match-meta]');
  const title = matchStage.querySelector('[data-match-title]');
  const youtube = matchStage.querySelector('[data-match-youtube]');
  const explore = matchStage.querySelector('[data-match-explore]');

  const loadStagePlayer = () => {
    if (videoButton.querySelector('iframe')) return;
    const id = videoButton.dataset.video;
    const start = Number(videoButton.dataset.start || 0);
    const startParam = start > 0 ? `&start=${start}` : '';
    const iframe = document.createElement('iframe');
    iframe.src = `https://www.youtube-nocookie.com/embed/${id}?autoplay=1&rel=0${startParam}`;
    iframe.title = videoButton.getAttribute('aria-label') || 'SFEXOnline YouTube video';
    iframe.allow = 'accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share';
    iframe.allowFullscreen = true;
    iframe.style.width = '100%'; iframe.style.height = '100%'; iframe.style.border = '0';
    videoButton.replaceChildren(iframe);
    videoButton.style.cursor = 'default';
  };
  videoButton.addEventListener('click', loadStagePlayer);

  const warmFeaturedPosters = () => {
    [matchData.ex2.poster,matchData.ex3.poster].forEach((src) => { const image = new Image(); image.src = src; });
  };
  if ('requestIdleCallback' in window) requestIdleCallback(warmFeaturedPosters, { timeout: 1800 });
  else window.setTimeout(warmFeaturedPosters, 900);

  let switchTimer;
  tabs.forEach((tab,index) => {
    tab.tabIndex = tab.classList.contains('active') ? 0 : -1;
    tab.addEventListener('keydown', event => {
      const next = {ArrowLeft:(index+tabs.length-1)%tabs.length,ArrowRight:(index+1)%tabs.length,Home:0,End:tabs.length-1}[event.key];
      if (typeof next !== 'number') return;
      event.preventDefault();
      tabs[next].focus();
      tabs[next].click();
    });
    tab.addEventListener('click', () => {
      const data = matchData[tab.dataset.matchKey];
      if (!data || tab.classList.contains('active')) return;
      tabs.forEach((item) => { item.tabIndex = item === tab ? 0 : -1; item.classList.toggle('active', item === tab); item.setAttribute('aria-selected', String(item === tab)); });
      matchStage.classList.add('is-switching');
      clearTimeout(switchTimer);
      switchTimer = window.setTimeout(() => {
        videoButton.replaceChildren();
        const img = document.createElement('img');
        img.src = data.poster; img.alt = data.alt; img.dataset.youtubeThumbnail = data.video; img.setAttribute('data-match-poster',''); attachYouTubeThumbnailFallback(img);
        const scan = document.createElement('span'); scan.className = 'match-stage-scan'; scan.setAttribute('aria-hidden','true');
        const play = document.createElement('span'); play.className = 'play-orb match-stage-play'; play.setAttribute('aria-hidden','true'); play.textContent = '▶';
        const chipEl = document.createElement('span'); chipEl.className = 'match-chip'; chipEl.setAttribute('data-match-chip',''); chipEl.textContent = data.chip;
        videoButton.append(img, scan, play, chipEl);
        videoButton.dataset.video = data.video; videoButton.dataset.start = String(data.start); videoButton.setAttribute('aria-label',data.aria); videoButton.style.cursor='pointer';
        meta.textContent = data.meta; title.textContent = data.title;
        youtube.href = data.youtube; explore.href = data.explore; explore.textContent = data.exploreText;
        matchStage.classList.remove('is-switching');
      }, 150);
    });
  });
}


const dispatchForm = document.querySelector('[data-dispatch-form]');
const dispatchSuccess = document.querySelector('[data-dispatch-success]');
if (dispatchForm && dispatchSuccess) {
  dispatchForm.addEventListener('submit', () => {
    window.setTimeout(() => {
      dispatchForm.hidden = true;
      dispatchSuccess.hidden = false;
      dispatchSuccess.focus?.();
    }, 180);
  });
}

const dispatchFormSecondary = document.querySelector('[data-dispatch-form-secondary]');
const dispatchSuccessSecondary = document.querySelector('[data-dispatch-success-secondary]');
if (dispatchFormSecondary && dispatchSuccessSecondary) {
  dispatchFormSecondary.addEventListener('submit', () => {
    window.setTimeout(() => {
      dispatchFormSecondary.hidden = true;
      dispatchSuccessSecondary.hidden = false;
      dispatchSuccessSecondary.focus?.();
    }, 180);
  });
}

// EX Fighter Guide: lazy-load and loop short gameplay examples only when they are near the viewport.
const guideVideoShells = document.querySelectorAll('[data-guide-video-shell]');
if (guideVideoShells.length) {
  const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  guideVideoShells.forEach((shell) => {
    const video = shell.querySelector('[data-guide-loop-video]');
    const source = video?.querySelector('source[data-src]');
    const playButton = shell.querySelector('[data-video-toggle]');
    const soundButton = shell.querySelector('[data-sound-toggle]');
    if (!video || !source) return;

    let loaded = false;
    let manualPaused = prefersReducedMotion;

    const loadVideo = () => {
      if (loaded) return;
      source.src = source.dataset.src;
      video.load();
      loaded = true;
    };

    const setPlayLabel = () => {
      if (playButton) playButton.textContent = video.paused ? 'PLAY' : 'PAUSE';
    };

    const playVideo = () => {
      loadVideo();
      video.play().then(setPlayLabel).catch(() => setPlayLabel());
    };

    if (playButton) {
      playButton.textContent = prefersReducedMotion ? 'PLAY' : 'PAUSE';
      playButton.addEventListener('click', () => {
        loadVideo();
        if (video.paused) {
          manualPaused = false;
          playVideo();
        } else {
          manualPaused = true;
          video.pause();
          setPlayLabel();
        }
      });
    }

    if (soundButton) {
      soundButton.addEventListener('click', () => {
        loadVideo();
        video.muted = !video.muted;
        soundButton.textContent = video.muted ? 'SOUND OFF' : 'SOUND ON';
        soundButton.setAttribute('aria-label', video.muted ? 'Turn gameplay sound on' : 'Turn gameplay sound off');
      });
    }

    const guideVideoObserver = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          loadVideo();
          if (!manualPaused) playVideo();
        } else if (!video.paused) {
          video.pause();
          setPlayLabel();
        }
      });
    }, { rootMargin: '260px 0px', threshold: 0.14 });

    guideVideoObserver.observe(shell);
    video.addEventListener('play', setPlayLabel);
    video.addEventListener('pause', setPlayLabel);
  });
}
