document.addEventListener('DOMContentLoaded', () => {
  // 1. Mobile navbar burger toggle
  document.querySelectorAll('.navbar-burger').forEach((burger) => {
    burger.addEventListener('click', () => {
      const target = document.getElementById(burger.dataset.target);
      burger.classList.toggle('is-active');
      if (target) target.classList.toggle('is-active');
    });
  });

  // 2. Reusable interactive split-slider factory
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
    return { setSplit };
  }

  // 3. Main 9-Benchmark Novel View Slider
  const mainSlider = initComparisonSlider({
    stageId: 'compareStage',
    overlayId: 'compareOverlay',
    dividerId: 'compareDivider',
  });

  const gtImg = document.getElementById('compareGt');
  const predImg = document.getElementById('comparePred');
  const telMeta = document.getElementById('telMeta');
  const telPsnr = document.getElementById('telPsnr');
  const telSsim = document.getElementById('telSsim');
  const telDepth = document.getElementById('telDepth');
  const telFps = document.getElementById('telFps');
  const telVram = document.getElementById('telVram');

  document.querySelectorAll('#compareTabs .compare-tab').forEach((tab) => {
    tab.addEventListener('click', () => {
      document.querySelectorAll('#compareTabs .compare-tab').forEach((t) => t.classList.remove('is-active'));
      tab.classList.add('is-active');
      const scene = tab.dataset.scene;
      if (gtImg) gtImg.src = `./static/images/pairs/${scene}_gt.jpg`;
      if (predImg) predImg.src = `./static/images/pairs/${scene}_pred.jpg`;
      if (telMeta) telMeta.innerHTML = tab.dataset.meta || '';
      if (telPsnr) telPsnr.textContent = tab.dataset.psnr || '—';
      if (telSsim) telSsim.textContent = tab.dataset.ssim || '—';
      if (telDepth) telDepth.textContent = tab.dataset.depth || '—';
      if (telFps) telFps.textContent = tab.dataset.fps || '—';
      if (telVram) telVram.textContent = tab.dataset.vram || '—';
      if (mainSlider) mainSlider.setSplit(50);
    });
  });

  // 4. Exposure Ablation Slider
  const ablationSlider = initComparisonSlider({
    stageId: 'ablationStage',
    overlayId: 'ablationOverlay',
    dividerId: 'ablationDivider',
  });

  const ablationGt = document.getElementById('ablationGt');
  const ablationFull = document.getElementById('ablationFull');
  const ablationNote = document.getElementById('ablationNote');

  document.querySelectorAll('#ablationTabs .compare-tab').forEach((tab) => {
    tab.addEventListener('click', () => {
      document.querySelectorAll('#ablationTabs .compare-tab').forEach((t) => t.classList.remove('is-active'));
      tab.classList.add('is-active');
      const key = tab.dataset.abl;
      if (ablationGt) ablationGt.src = `./static/images/ablation/${key}_obs.jpg`;
      if (ablationFull) ablationFull.src = `./static/images/ablation/${key}_full.jpg`;
      if (ablationNote) ablationNote.textContent = tab.dataset.note || '';
      if (ablationSlider) ablationSlider.setSplit(50);
    });
  });

  // 5. Benchmark Table Tabs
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
