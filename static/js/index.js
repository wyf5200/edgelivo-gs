document.addEventListener('DOMContentLoaded', () => {
  // 1. Mobile navbar toggle
  document.querySelectorAll('.nav-burger').forEach((burger) => {
    burger.addEventListener('click', () => {
      const target = document.getElementById(burger.dataset.target);
      const active = burger.classList.toggle('is-active');
      burger.setAttribute('aria-expanded', String(active));
      if (target) target.classList.toggle('is-active', active);
    });
  });

  // 2. Fast in-memory image cache + atomic pair swapper
  const imgCache = new Map();
  function preloadImage(url) {
    if (imgCache.has(url)) return imgCache.get(url);
    const img = new Image();
    img.decoding = 'async';
    const promise = new Promise((resolve) => {
      img.onload = () => {
        if (img.decode) {
          img.decode().catch(() => {}).finally(() => resolve(url));
        } else {
          resolve(url);
        }
      };
      img.onerror = () => resolve(url);
      img.src = url;
    });
    imgCache.set(url, promise);
    return promise;
  }

  function swapPairAtomically(stage, leftImg, rightImg, leftUrl, rightUrl, tokenRef, onDone) {
    const token = ++tokenRef.id;
    const pLeft = preloadImage(leftUrl);
    const pRight = preloadImage(rightUrl);

    // If not already settled synchronously, show subtle loading feedback
    let settled = false;
    const timer = setTimeout(() => {
      if (!settled && token === tokenRef.id && stage) stage.classList.add('is-loading');
    }, 60);

    Promise.all([pLeft, pRight]).then(() => {
      settled = true;
      clearTimeout(timer);
      if (token !== tokenRef.id) return;
      if (leftImg) leftImg.src = leftUrl;
      if (rightImg) rightImg.src = rightUrl;
      if (stage) stage.classList.remove('is-loading');
      if (onDone) onDone();
    });
  }

  // 3. Reusable interactive split-slider factory
  function initComparisonSlider({ stageId, overlayId, dividerId }) {
    const stage = document.getElementById(stageId);
    const overlay = document.getElementById(overlayId);
    const divider = document.getElementById(dividerId);
    if (!stage || !overlay || !divider) return null;

    let pct = 50;
    let dragging = false;

    const setSplit = (value) => {
      pct = Math.max(0, Math.min(100, value));
      overlay.style.clipPath = `inset(0 ${100 - pct}% 0 0)`;
      divider.style.left = `${pct}%`;
      divider.setAttribute('aria-valuenow', String(Math.round(pct)));
    };

    const updateFromClientX = (clientX) => {
      const rect = stage.getBoundingClientRect();
      if (rect.width <= 0) return;
      setSplit(((clientX - rect.left) / rect.width) * 100);
    };

    stage.addEventListener('pointerdown', (e) => {
      dragging = true;
      stage.setPointerCapture(e.pointerId);
      updateFromClientX(e.clientX);
    });

    stage.addEventListener('pointermove', (e) => {
      if (!dragging) return;
      updateFromClientX(e.clientX);
    });

    const endDrag = () => {
      dragging = false;
    };
    stage.addEventListener('pointerup', endDrag);
    stage.addEventListener('pointercancel', endDrag);

    divider.addEventListener('keydown', (e) => {
      if (e.key === 'ArrowLeft') {
        setSplit(pct - 5);
        e.preventDefault();
      } else if (e.key === 'ArrowRight') {
        setSplit(pct + 5);
        e.preventDefault();
      }
    });

    setSplit(50);
    return { stage, setSplit };
  }

  // 4. Main Visual Gallery Slider (with instant hover prefetch + background preload)
  const mainSlider = initComparisonSlider({
    stageId: 'compareStage',
    overlayId: 'compareOverlay',
    dividerId: 'compareDivider',
  });
  const mainToken = { id: 0 };

  const gtImg = document.getElementById('compareGt');
  const predImg = document.getElementById('comparePred');
  const telMeta = document.getElementById('telMeta');
  const telPsnr = document.getElementById('telPsnr');
  const telSsim = document.getElementById('telSsim');
  const telDepth = document.getElementById('telDepth');
  const telFps = document.getElementById('telFps');
  const telVram = document.getElementById('telVram');
  const galleryTabs = Array.from(document.querySelectorAll('#compareTabs .compare-tab'));

  galleryTabs.forEach((tab) => {
    const scene = tab.dataset.scene;
    const gtUrl = `./static/images/pairs/${scene}_gt.jpg`;
    const predUrl = `./static/images/pairs/${scene}_pred.jpg`;

    const warm = () => {
      preloadImage(gtUrl);
      preloadImage(predUrl);
    };
    tab.addEventListener('pointerenter', warm, { once: true });
    tab.addEventListener('focus', warm, { once: true });

    tab.addEventListener('click', () => {
      galleryTabs.forEach((t) => t.classList.remove('is-active'));
      tab.classList.add('is-active');
      if (telMeta) telMeta.innerHTML = tab.dataset.meta || '';
      if (telPsnr) telPsnr.textContent = tab.dataset.psnr || '—';
      if (telSsim) telSsim.textContent = tab.dataset.ssim || '—';
      if (telDepth) telDepth.textContent = tab.dataset.depth || '—';
      if (telFps) telFps.textContent = tab.dataset.fps || '—';
      if (telVram) telVram.textContent = tab.dataset.vram || '—';
      swapPairAtomically(mainSlider?.stage, gtImg, predImg, gtUrl, predUrl, mainToken, () => {
        if (mainSlider) mainSlider.setSplit(50);
      });
    });
  });

  // 5. Outdoor Illumination Comparison Slider
  const ablationSlider = initComparisonSlider({
    stageId: 'ablationStage',
    overlayId: 'ablationOverlay',
    dividerId: 'ablationDivider',
  });
  const ablToken = { id: 0 };

  const ablationGt = document.getElementById('ablationGt');
  const ablationFull = document.getElementById('ablationFull');
  const ablationNote = document.getElementById('ablationNote');
  const ablationTabs = Array.from(document.querySelectorAll('#ablationTabs .compare-tab'));

  ablationTabs.forEach((tab) => {
    const key = tab.dataset.abl;
    const gtUrl = `./static/images/ablation/${key}_obs.jpg`;
    const fullUrl = `./static/images/ablation/${key}_full.jpg`;

    const warm = () => {
      preloadImage(gtUrl);
      preloadImage(fullUrl);
    };
    tab.addEventListener('pointerenter', warm, { once: true });
    tab.addEventListener('focus', warm, { once: true });

    tab.addEventListener('click', () => {
      ablationTabs.forEach((t) => t.classList.remove('is-active'));
      tab.classList.add('is-active');
      if (ablationNote) ablationNote.textContent = tab.dataset.note || '';
      swapPairAtomically(ablationSlider?.stage, ablationGt, ablationFull, gtUrl, fullUrl, ablToken, () => {
        if (ablationSlider) ablationSlider.setSplit(50);
      });
    });
  });

  // 6. Quietly preload all tiny (~1.2 MB total) slider pairs in the background right after first paint
  const warmAllPairs = () => {
    galleryTabs.forEach((tab) => {
      const s = tab.dataset.scene;
      preloadImage(`./static/images/pairs/${s}_gt.jpg`);
      preloadImage(`./static/images/pairs/${s}_pred.jpg`);
    });
    ablationTabs.forEach((tab) => {
      const k = tab.dataset.abl;
      preloadImage(`./static/images/ablation/${k}_obs.jpg`);
      preloadImage(`./static/images/ablation/${k}_full.jpg`);
    });
  };
  if ('requestIdleCallback' in window) {
    requestIdleCallback(warmAllPairs, { timeout: 1200 });
  } else {
    setTimeout(warmAllPairs, 400);
  }

  // 7. Benchmark Table Tabs
  const benchSeqComp = document.getElementById('benchSeqComp');
  const benchGold3 = document.getElementById('benchGold3');
  document.querySelectorAll('[data-bench-tab]').forEach((btn) => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('[data-bench-tab]').forEach((b) => b.classList.remove('is-active'));
      btn.classList.add('is-active');
      const tab = btn.dataset.benchTab;
      if (benchSeqComp) benchSeqComp.classList.toggle('is-hidden', tab !== 'seqcomp');
      if (benchGold3) benchGold3.classList.toggle('is-hidden', tab !== 'gold3');
    });
  });

  // 8. Copy BibTeX button
  const copyBtn = document.getElementById('copyBibtexBtn');
  const bibtexEl = document.getElementById('bibtexCode');
  if (copyBtn && bibtexEl) {
    copyBtn.addEventListener('click', async () => {
      try {
        await navigator.clipboard.writeText(bibtexEl.textContent.trim());
        const label = copyBtn.querySelector('span:last-child');
        if (label) {
          label.textContent = 'Copied';
          setTimeout(() => {
            label.textContent = 'Copy';
          }, 1600);
        }
      } catch {
        const range = document.createRange();
        range.selectNodeContents(bibtexEl);
        const sel = window.getSelection();
        sel.removeAllRanges();
        sel.addRange(range);
      }
    });
  }
});
