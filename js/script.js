/* =========================================================
   FXENGIN — Employee Card Generator
   script.js
   ========================================================= */
(() => {
  'use strict';

  /* ---------------------------------------------------------
     Config — intrinsic pixel dimensions of the supplied artwork.

     These two objects used to be hand-typed constants
     (1003x1568 / 1023x1537). That was the root cause of the
     "exported card dimensions are different from the original
     artwork" bug: the real front/back PNGs are 945x1181, so
     every export was being canvassed at the wrong resolution.
     They are now placeholders only — detectArtworkSizes() (near
     the bottom of this file) overwrites w/h with the actual
     naturalWidth/naturalHeight read straight off the <img>
     elements the moment the artwork loads, so preview and export
     can never drift out of sync with the real files again, even
     if the artwork is swapped later.
  --------------------------------------------------------- */
  const FRONT_SIZE = { w: 1003, h: 1568 };
  const BACK_SIZE  = { w: 1329.9, h: 2044.9 };

  const DEFAULTS = {
    employeeId: '',
    employeeName: '',
    jobTitle: ''
  };

  /* ---------------------------------------------------------
     DOM references
  --------------------------------------------------------- */
  const $ = (sel, ctx = document) => ctx.querySelector(sel);
  const $$ = (sel, ctx = document) => Array.from(ctx.querySelectorAll(sel));

  const form = $('#cardForm');
  const inputs = {
    employeeId: $('#employeeId'),
    employeeName: $('#employeeName'),
    jobTitle: $('#jobTitle')
  };

  const overlays = {
    id: $('#ov-id'),
    name: $('#ov-name'),
    title: $('#ov-title')
  };

  const card = $('#card');
  const cardInner = $('#cardInner');
  const cardFront = $('#cardFront');
  const cardBack = $('#cardBack');
  const showFrontBtn = $('#showFrontBtn');
  const showBackBtn = $('#showBackBtn');

  // The actual artwork <img> elements — used both to read real
  // pixel dimensions (detectArtworkSizes) and as the direct
  // drawImage() source during export (renderFaceToCanvas).
  const frontBgImg = cardFront.querySelector('.card-bg');
  const backBgImg = cardBack.querySelector('.card-bg');

  const qrCanvas = $('#qrCanvas');
  const qrCustomImg = $('#qrCustomImg');
  const qrDropzone = $('#qrDropzone');
  const qrUpload = $('#qrUpload');
  const qrResetBtn = $('#qrResetBtn');

  const toastStack = $('#toastStack');
  const loadingOverlay = $('#loadingOverlay');
  const loadingText = $('#loadingText');

  let usingCustomQr = false;
  let customQrDataUrl = null;

  /* ---------------------------------------------------------
     Toast notifications
  --------------------------------------------------------- */
  function toast(message, type = 'info', duration = 3200) {
    const el = document.createElement('div');
    el.className = `toast ${type}`;
    const icons = {
      success: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" class="toast-icon"><path d="M20 6L9 17l-5-5" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></svg>',
      error: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" class="toast-icon"><path d="M18 6L6 18M6 6l12 12" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></svg>',
      info: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" class="toast-icon"><circle cx="12" cy="12" r="9" stroke="currentColor" stroke-width="2"/><path d="M12 8v.01M12 11v5" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>'
    };
    el.innerHTML = `${icons[type] || icons.info}<span>${message}</span>`;
    toastStack.appendChild(el);
    setTimeout(() => {
      el.classList.add('leaving');
      setTimeout(() => el.remove(), 250);
    }, duration);
  }

  function setLoading(isLoading, text) {
    loadingOverlay.hidden = !isLoading;
    if (text) loadingText.textContent = text;
  }

  /* ---------------------------------------------------------
     Live preview updates
  --------------------------------------------------------- */
  function updatePreview() {
    const id = inputs.employeeId.value.trim();
    const name = inputs.employeeName.value.trim();
    const title = inputs.jobTitle.value.trim();

    overlays.id.textContent = id;
    overlays.name.textContent = name;
    overlays.title.textContent = title;

    if (!usingCustomQr) generateQr(id);
  }

  /* ---------------------------------------------------------
     QR generation
  --------------------------------------------------------- */
  let qrDebounce = null;
  function generateQr(text) {
    clearTimeout(qrDebounce);
    qrDebounce = setTimeout(() => {
      if (typeof QRCode === 'undefined') return;
      qrCanvas.hidden = false;
      qrCustomImg.hidden = true;
      QRCode.toCanvas(qrCanvas, text || 'FXENGIN', {
        width: 240,
        margin: 0,
        color: { dark: '#06101f', light: '#ffffff' }
      }, (err) => {
        if (err) console.error(err);
      });
    }, 120);
  }

  function useCustomQr(dataUrl) {
    usingCustomQr = true;
    customQrDataUrl = dataUrl;
    qrCustomImg.src = dataUrl;
    qrCustomImg.hidden = false;
    qrCanvas.hidden = true;
    toast('Custom QR code applied', 'success');
  }

  function resetQrToAuto() {
    usingCustomQr = false;
    customQrDataUrl = null;
    qrUpload.value = '';
    qrCustomImg.hidden = true;
    qrCanvas.hidden = false;
    generateQr(inputs.employeeId.value.trim() || DEFAULTS.employeeId);
    toast('Switched back to auto-generated QR', 'info');
  }

  function handleQrFile(file) {
    if (!file || !file.type.startsWith('image/')) {
      toast('Please upload a valid image file', 'error');
      return;
    }
    const reader = new FileReader();
    reader.onload = (e) => useCustomQr(e.target.result);
    reader.onerror = () => toast('Could not read that file', 'error');
    reader.readAsDataURL(file);
  }

  qrDropzone.addEventListener('click', () => qrUpload.click());
  qrDropzone.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); qrUpload.click(); }
  });
  qrUpload.addEventListener('change', (e) => handleQrFile(e.target.files[0]));
  qrResetBtn.addEventListener('click', resetQrToAuto);

  ['dragenter', 'dragover'].forEach(evt => {
    qrDropzone.addEventListener(evt, (e) => {
      e.preventDefault(); e.stopPropagation();
      qrDropzone.classList.add('dragover');
    });
  });
  ['dragleave', 'drop'].forEach(evt => {
    qrDropzone.addEventListener(evt, (e) => {
      e.preventDefault(); e.stopPropagation();
      qrDropzone.classList.remove('dragover');
    });
  });
  qrDropzone.addEventListener('drop', (e) => {
    const file = e.dataTransfer.files && e.dataTransfer.files[0];
    handleQrFile(file);
  });

  /* ---------------------------------------------------------
     3D flip logic
  --------------------------------------------------------- */
  function showFront() {
    // Front/back artwork are slightly different aspect ratios
    // (1003x1568 vs 1023x1537) — swap the box ratio to match
    // whichever face is on top so neither image is ever cropped.
    card.style.setProperty('--card-ratio-w', FRONT_SIZE.w);
    card.style.setProperty('--card-ratio-h', FRONT_SIZE.h);
    card.classList.remove('show-back');
    showFrontBtn.classList.add('active');
    showBackBtn.classList.remove('active');
  }
  function showBack() {
    card.style.setProperty('--card-ratio-w', BACK_SIZE.w);
    card.style.setProperty('--card-ratio-h', BACK_SIZE.h);
    card.classList.add('show-back');
    showBackBtn.classList.add('active');
    showFrontBtn.classList.remove('active');
  }
  function isShowingBack() {
    return card.classList.contains('show-back');
  }

  showFrontBtn.addEventListener('click', showFront);
  showBackBtn.addEventListener('click', showBack);

  $$('input[data-face]').forEach((el) => {
    el.addEventListener('focus', () => {
      el.dataset.face === 'front' ? showFront() : showBack();
    });
  });
  qrDropzone.addEventListener('focus', showBack);

  /* ---------------------------------------------------------
     Live update wiring
  --------------------------------------------------------- */
  Object.values(inputs).forEach((el) => {
    el.addEventListener('input', updatePreview);
    el.addEventListener('change', updatePreview);
  });

  /* ---------------------------------------------------------
     Reset
  --------------------------------------------------------- */
  function resetAll() {
    inputs.employeeId.value = DEFAULTS.employeeId;
    inputs.employeeName.value = DEFAULTS.employeeName;
    inputs.jobTitle.value = DEFAULTS.jobTitle;
    resetQrToAuto();
    updatePreview();
    showFront();
    toast('Form reset', 'info');
  }
  $('#resetBtn').addEventListener('click', resetAll);

  /* ---------------------------------------------------------
     ARTWORK SIZE DETECTION
     Reads the real pixel dimensions straight off the loaded
     <img> elements and overwrites FRONT_SIZE/BACK_SIZE with
     them. This replaces the old hard-typed constants that had
     drifted out of sync with the actual PNG files (1003x1568 /
     1023x1537 vs the real 945x1181), which is why exported card
     dimensions didn't match the source artwork.
  --------------------------------------------------------- */
  function readNaturalSize(img, fallback) {
    return new Promise((resolve) => {
      if (img && img.complete && img.naturalWidth) {
        resolve({ w: img.naturalWidth, h: img.naturalHeight });
        return;
      }
      if (!img) { resolve(fallback); return; }
      const done = () => resolve(
        img.naturalWidth ? { w: img.naturalWidth, h: img.naturalHeight } : fallback
      );
      img.addEventListener('load', done, { once: true });
      img.addEventListener('error', () => resolve(fallback), { once: true });
    });
  }

  async function detectArtworkSizes() {
    const [front, back] = await Promise.all([
      readNaturalSize(frontBgImg, FRONT_SIZE),
      readNaturalSize(backBgImg, BACK_SIZE)
    ]);
    FRONT_SIZE.w = front.w; FRONT_SIZE.h = front.h;
    BACK_SIZE.w = back.w;   BACK_SIZE.h = back.h;
  }

  /* ---------------------------------------------------------
     EXPORT RENDERER — CSS is the ONLY source of layout truth.

     There are no position/size numbers hardcoded in this file.
     Instead, for every export we build an off-screen, full
     native-resolution, non-flipped clone of the target face
     (still styled entirely by style.css — same classes, same
     stylesheet, nothing overridden except cancelling the 3D
     flip transform so we can measure it while "hidden"). We then
     ask the browser itself, via getBoundingClientRect() and
     getComputedStyle(), exactly where each .overlay-* element
     landed and how its text is styled — position, size, font,
     weight, letter-spacing, color, alignment — all read live
     from CSS. Canvas/SVG export drawing uses only those measured
     values. Change a percentage or a font-size in style.css and
     both the preview AND every export reflect it immediately,
     because there is only ever one calculation.
  --------------------------------------------------------- */
  function currentFace() {
    return isShowingBack()
      ? { el: cardBack, size: BACK_SIZE, key: 'back' }
      : { el: cardFront, size: FRONT_SIZE, key: 'front' };
  }

  function ensureFontsReady() {
    const probes = ['600 40px Rajdhani', '600 40px sans-serif', '500 40px "JetBrains Mono"'];
    return Promise.all(probes.map((f) => document.fonts.load(f).catch(() => {})))
      .then(() => document.fonts.ready)
      .catch(() => {});
  }

  // Builds an off-screen container sized to the artwork's exact
  // native resolution, drops a transform-free clone of the target
  // face inside it, and forces a layout pass. Because the
  // container is sized to the real export resolution (not the
  // on-screen preview size), every CSS percentage / cqw value
  // resolves directly to the exact export-resolution pixels —
  // no separate scale-up step is needed.
  async function buildMeasurementClone(faceKey) {
    const isBack = faceKey === 'back';
    const size = isBack ? BACK_SIZE : FRONT_SIZE;
    const sourceFace = isBack ? cardBack : cardFront;

    const container = document.createElement('div');
    container.setAttribute('aria-hidden', 'true');
    container.style.position = 'fixed';
    container.style.left = '-99999px';
    container.style.top = '0';
    container.style.width = `${size.w}px`;
    container.style.height = `${size.h}px`;
    container.style.overflow = 'hidden';
    // Plays the role of `.card` (which has container-type set in
    // style.css) so cqw units inside the cloned face resolve
    // against this exact export resolution.
    container.style.containerType = 'inline-size';

    const clone = sourceFace.cloneNode(true);
    clone.style.position = 'absolute';
    clone.style.inset = '0';
    clone.style.width = '100%';
    clone.style.height = '100%';
    clone.style.transform = 'none'; // cancel the 3D flip rotation only
    clone.style.backfaceVisibility = 'visible';

    container.appendChild(clone);
    document.body.appendChild(container);

    // Force a synchronous layout/style pass before anything reads
    // rects or computed styles off it.
    void container.getBoundingClientRect();

    return container;
  }

  // Reads an overlay element's real rendered box (relative to the
  // measurement container) and its resolved CSS, straight from the
  // browser — position, size, font, weight, letter-spacing, color,
  // and alignment all come from here, never from a hardcoded value.
  function measureBox(container, selector) {
    const el = container.querySelector(selector);
    if (!el) return null;
    const rect = el.getBoundingClientRect();
    const containerRect = container.getBoundingClientRect();
    return {
      x: rect.left - containerRect.left,
      y: rect.top - containerRect.top,
      width: rect.width,
      height: rect.height,
      style: getComputedStyle(el)
    };
  }

  function resolveAlign(textAlign) {
    if (textAlign === 'start') return 'left';
    if (textAlign === 'end') return 'right';
    return textAlign || 'left';
  }

  function fitTextWithEllipsis(ctx, text, maxWidth) {
    if (!text) return text;
    if (ctx.measureText(text).width <= maxWidth) return text;
    let truncated = text;
    while (truncated.length > 0 && ctx.measureText(truncated + '…').width > maxWidth) {
      truncated = truncated.slice(0, -1);
    }
    return truncated.length ? truncated + '…' : '';
  }

  // Draws text into a canvas using ONLY the values measured off the
  // live CSS box: font-size/weight/family/letter-spacing/color from
  // getComputedStyle, position/size from getBoundingClientRect.
  function drawMeasuredText(ctx, text, box) {
    if (!box) return;
    const cs = box.style;
    const fontSizePx = parseFloat(cs.fontSize) || 16;
    const fontWeight = cs.fontWeight || '400';
    const fontFamily = cs.fontFamily || 'sans-serif';
    const letterSpacingPx = cs.letterSpacing && cs.letterSpacing !== 'normal'
      ? parseFloat(cs.letterSpacing) : 0;

    ctx.font = `${fontWeight} ${fontSizePx}px ${fontFamily}`;
    ctx.fillStyle = cs.color || '#000000';
    if ('letterSpacing' in ctx) ctx.letterSpacing = `${letterSpacingPx.toFixed(2)}px`;
    ctx.textBaseline = 'middle';

    const align = resolveAlign(cs.textAlign);
    let x;
    if (align === 'center') { ctx.textAlign = 'center'; x = box.x + box.width / 2; }
    else if (align === 'right') { ctx.textAlign = 'right'; x = box.x + box.width; }
    else { ctx.textAlign = 'left'; x = box.x; }

    const y = box.y + box.height / 2;
    const fitted = fitTextWithEllipsis(ctx, text || '', box.width);
    ctx.fillText(fitted, x, y);

    if ('letterSpacing' in ctx) ctx.letterSpacing = '0px';
  }

  // Mirrors CSS `object-fit: contain` (used on .overlay-qr canvas/img
  // in style.css) so a non-square custom QR upload is never stretched.
  function drawImageContain(ctx, source, x, y, w, h) {
    const iw = source.naturalWidth || source.width;
    const ih = source.naturalHeight || source.height;
    if (!iw || !ih) return;
    const scale = Math.min(w / iw, h / ih);
    const dw = iw * scale, dh = ih * scale;
    ctx.drawImage(source, x + (w - dw) / 2, y + (h - dh) / 2, dw, dh);
  }

  async function renderFaceToCanvas(faceKey) {
    await ensureFontsReady();

    const isBack = faceKey === 'back';
    const size = isBack ? BACK_SIZE : FRONT_SIZE;
    const bgImg = isBack ? backBgImg : frontBgImg;

    const canvas = document.createElement('canvas');
    canvas.width = size.w;
    canvas.height = size.h;
    const ctx = canvas.getContext('2d');
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';

    // Background artwork at its own native resolution — 1:1 draw,
    // no scaling/cropping/distortion.
    ctx.drawImage(bgImg, 0, 0, size.w, size.h);

    const container = await buildMeasurementClone(faceKey);
    try {
      if (!isBack) {
        drawMeasuredText(ctx, overlays.id.textContent, measureBox(container, '.overlay-id'));
        drawMeasuredText(ctx, overlays.name.textContent, measureBox(container, '.overlay-name'));
        drawMeasuredText(ctx, overlays.title.textContent, measureBox(container, '.overlay-title'));
      } else {
        const qrBox = measureBox(container, '.overlay-qr');
        if (qrBox) {
          ctx.fillStyle = '#ffffff';
          ctx.fillRect(qrBox.x, qrBox.y, qrBox.width, qrBox.height);
          const qrSource = usingCustomQr ? qrCustomImg : qrCanvas;
          drawImageContain(ctx, qrSource, qrBox.x, qrBox.y, qrBox.width, qrBox.height);
        }
      }
    } finally {
      container.remove();
    }

    return canvas;
  }

  function downloadDataUrl(dataUrl, filename) {
    const a = document.createElement('a');
    a.href = dataUrl;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
  }

  function fileBaseName() {
    const id = (inputs.employeeId.value.trim() || 'untitled').replace(/[^a-z0-9-]+/gi, '_');
    return `employee-card-${id}`;
  }

  async function exportPng() {
    setLoading(true, 'Rendering PNG…');
    try {
      const face = currentFace();
      const canvas = await renderFaceToCanvas(face.key);
      downloadDataUrl(canvas.toDataURL('image/png'), `${fileBaseName()}-${face.key}.png`);
      toast('PNG exported', 'success');
    } catch (err) {
      console.error(err);
      toast('PNG export failed', 'error');
    } finally {
      setLoading(false);
    }
  }

  async function exportJpg() {
    setLoading(true, 'Rendering JPG…');
    try {
      const face = currentFace();
      const canvas = await renderFaceToCanvas(face.key);
      downloadDataUrl(canvas.toDataURL('image/jpeg', 0.95), `${fileBaseName()}-${face.key}.jpg`);
      toast('JPG exported', 'success');
    } catch (err) {
      console.error(err);
      toast('JPG export failed', 'error');
    } finally {
      setLoading(false);
    }
  }

  async function exportPdf() {
    setLoading(true, 'Rendering PDF…');
    try {
      const face = currentFace();
      const canvas = await renderFaceToCanvas(face.key);
      const { jsPDF } = window.jspdf;
      const orientation = face.size.w > face.size.h ? 'l' : 'p';
      const pdf = new jsPDF({ orientation, unit: 'px', format: [face.size.w, face.size.h] });
      pdf.addImage(canvas.toDataURL('image/png'), 'PNG', 0, 0, face.size.w, face.size.h, undefined, 'FAST');
      pdf.save(`${fileBaseName()}-${face.key}.pdf`);
      toast('PDF exported', 'success');
    } catch (err) {
      console.error(err);
      toast('PDF export failed', 'error');
    } finally {
      setLoading(false);
    }
  }

  async function imageUrlToBase64(url) {
    const res = await fetch(url);
    const blob = await res.blob();
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(reader.result);
      reader.onerror = reject;
      reader.readAsDataURL(blob);
    });
  }

  // Same measured box/style used for canvas text is used here to
  // emit <text> elements — still zero hardcoded coordinates.
  function svgFieldFromBox(box, text) {
    if (!box || !text) return '';
    const cs = box.style;
    const safe = text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
    const align = resolveAlign(cs.textAlign);
    const anchor = align === 'center' ? 'middle' : align === 'right' ? 'end' : 'start';
    const x = align === 'center' ? box.x + box.width / 2 : align === 'right' ? box.x + box.width : box.x;
    const y = box.y + box.height / 2;
    const letterSpacingPx = cs.letterSpacing && cs.letterSpacing !== 'normal'
      ? parseFloat(cs.letterSpacing) : 0;
    return `<text x="${x.toFixed(1)}" y="${y.toFixed(1)}" dominant-baseline="central" text-anchor="${anchor}" font-family="${cs.fontFamily}" font-weight="${cs.fontWeight}" font-size="${parseFloat(cs.fontSize).toFixed(1)}" letter-spacing="${letterSpacingPx.toFixed(2)}" fill="${cs.color}">${safe}</text>\n`;
  }

  async function exportSvg() {
    setLoading(true, 'Rendering SVG…');
    let container = null;
    try {
      const face = currentFace();
      const { w, h } = face.size;
      const bgSrc = face.key === 'front' ? frontBgImg.src : backBgImg.src;
      const bgBase64 = await imageUrlToBase64(bgSrc);

      await ensureFontsReady();
      container = await buildMeasurementClone(face.key);

      let overlaySvg = '';
      if (face.key === 'front') {
        overlaySvg += svgFieldFromBox(measureBox(container, '.overlay-id'), overlays.id.textContent);
        overlaySvg += svgFieldFromBox(measureBox(container, '.overlay-name'), overlays.name.textContent);
        overlaySvg += svgFieldFromBox(measureBox(container, '.overlay-title'), overlays.title.textContent);
      } else {
        const qrBox = measureBox(container, '.overlay-qr');
        if (qrBox) {
          const qrDataUrl = usingCustomQr ? customQrDataUrl : qrCanvas.toDataURL('image/png');
          overlaySvg += `<image href="${qrDataUrl}" x="${qrBox.x.toFixed(1)}" y="${qrBox.y.toFixed(1)}" width="${qrBox.width.toFixed(1)}" height="${qrBox.height.toFixed(1)}" preserveAspectRatio="xMidYMid meet" />`;
        }
      }

      const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}">
  <image href="${bgBase64}" x="0" y="0" width="${w}" height="${h}" preserveAspectRatio="xMidYMid slice" />
  ${overlaySvg}
</svg>`;

      const blob = new Blob([svg], { type: 'image/svg+xml' });
      const url = URL.createObjectURL(blob);
      downloadDataUrl(url, `${fileBaseName()}-${face.key}.svg`);
      URL.revokeObjectURL(url);
      toast('SVG exported', 'success');
    } catch (err) {
      console.error(err);
      toast('SVG export failed', 'error');
    } finally {
      if (container) container.remove();
      setLoading(false);
    }
  }

  $('#exportPng').addEventListener('click', exportPng);
  $('#exportJpg').addEventListener('click', exportJpg);
  $('#exportSvg').addEventListener('click', exportSvg);
  $('#exportPdf').addEventListener('click', exportPdf);

  /* ---------------------------------------------------------
     EXPORT BOTH SIDES TO A FOLDER (File System Access API)
     Chrome / Edge only. Renders front.png + back.png internally
     (renderFaceToCanvas never touches the visible flip state, so
     the user never sees the card flip during export) and saves
     both into IDs/<Employee_Name>_<ID>/ on disk.
  --------------------------------------------------------- */
  const HANDLE_DB_NAME = 'fxengin-export';
  const HANDLE_STORE = 'handles';
  const ROOT_HANDLE_KEY = 'idsRootDir';

  function openHandleDB() {
    return new Promise((resolve, reject) => {
      const req = indexedDB.open(HANDLE_DB_NAME, 1);
      req.onupgradeneeded = () => req.result.createObjectStore(HANDLE_STORE);
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error);
    });
  }

  async function getStoredRootHandle() {
    try {
      const db = await openHandleDB();
      return await new Promise((resolve, reject) => {
        const tx = db.transaction(HANDLE_STORE, 'readonly');
        const req = tx.objectStore(HANDLE_STORE).get(ROOT_HANDLE_KEY);
        req.onsuccess = () => resolve(req.result || null);
        req.onerror = () => reject(req.error);
      });
    } catch {
      return null;
    }
  }

  async function storeRootHandle(handle) {
    try {
      const db = await openHandleDB();
      await new Promise((resolve, reject) => {
        const tx = db.transaction(HANDLE_STORE, 'readwrite');
        tx.objectStore(HANDLE_STORE).put(handle, ROOT_HANDLE_KEY);
        tx.oncomplete = resolve;
        tx.onerror = () => reject(tx.error);
      });
    } catch (err) {
      console.warn('Could not persist folder handle', err);
    }
  }

  async function ensureRWPermission(handle) {
    if ((await handle.queryPermission({ mode: 'readwrite' })) === 'granted') return true;
    if ((await handle.requestPermission({ mode: 'readwrite' })) === 'granted') return true;
    return false;
  }

  // First run: ask the user to pick the parent "IDs" folder and
  // remember it. Later runs: reuse the remembered folder, only
  // asking again if permission has been revoked.
  async function getRootDirectoryHandle() {
    let handle = await getStoredRootHandle();
    if (handle) {
      const ok = await ensureRWPermission(handle).catch(() => false);
      if (ok) return handle;
      handle = null;
    }
    handle = await window.showDirectoryPicker({ mode: 'readwrite' });
    const ok = await ensureRWPermission(handle);
    if (!ok) throw new Error('Permission to write to the selected folder was not granted.');
    await storeRootHandle(handle);
    return handle;
  }

  function sanitizeName(str) {
    return (str || '').trim().replace(/[\\/:*?"<>|]+/g, '').replace(/\s+/g, '_');
  }

  function employeeFolderName() {
    const name = sanitizeName(inputs.employeeName.value.trim()) || 'Unnamed';
    const id = sanitizeName(inputs.employeeId.value.trim()) || 'NoID';
    return `${name}_${id}`;
  }

  function canvasToBlob(canvas) {
    return new Promise((resolve, reject) => {
      canvas.toBlob((blob) => (blob ? resolve(blob) : reject(new Error('toBlob failed'))), 'image/png');
    });
  }

  async function writeFileToDir(dirHandle, filename, blob) {
    const fileHandle = await dirHandle.getFileHandle(filename, { create: true });
    const writable = await fileHandle.createWritable();
    await writable.write(blob);
    await writable.close();
  }

  async function exportBothToFolder() {
    if (!('showDirectoryPicker' in window)) {
      toast('Saving to a folder needs Google Chrome or Microsoft Edge.', 'error', 5000);
      return;
    }

    setLoading(true, 'Preparing export…');
    try {
      const rootHandle = await getRootDirectoryHandle();
      const folderName = employeeFolderName();
      const employeeDir = await rootHandle.getDirectoryHandle(folderName, { create: true });

      setLoading(true, 'Rendering Front…');
      const frontCanvas = await renderFaceToCanvas('front');
      const frontBlob = await canvasToBlob(frontCanvas);

      setLoading(true, 'Saving front.png…');
      await writeFileToDir(employeeDir, 'front.png', frontBlob);

      setLoading(true, 'Rendering Back…');
      const backCanvas = await renderFaceToCanvas('back');
      const backBlob = await canvasToBlob(backCanvas);

      setLoading(true, 'Saving back.png…');
      await writeFileToDir(employeeDir, 'back.png', backBlob);

      setLoading(true, 'Export completed successfully.');
      await new Promise((r) => setTimeout(r, 350));
      toast(`Exported ${folderName}`, 'success', 4500);
    } catch (err) {
      if (err && err.name === 'AbortError') {
        toast('Export cancelled', 'info');
      } else {
        console.error(err);
        toast(`Export failed: ${err && err.message ? err.message : 'unknown error'}`, 'error', 5000);
      }
    } finally {
      setLoading(false);
    }
  }

  // Inserted at runtime (no index.html was included with the
  // project files, so this stays script-only) — reuses the
  // existing .btn/.btn-glow styles, no CSS changes needed.
  (function addExportBothButton() {
    const exportGrid = $('.export-grid');
    if (!exportGrid || !exportGrid.parentNode) return;
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.id = 'exportBothBtn';
    btn.className = 'btn btn-glow';
    btn.style.width = '100%';
    btn.style.marginTop = '2px';
    btn.style.marginBottom = '12px';
    btn.textContent = 'Export Front + Back to Folder';
    btn.title = 'Saves front.png and back.png into IDs/EmployeeName_ID/ (Chrome/Edge)';
    btn.addEventListener('click', exportBothToFolder);
    exportGrid.parentNode.insertBefore(btn, exportGrid.nextSibling);
  })();

  /* ---------------------------------------------------------
     Keyboard shortcuts
  --------------------------------------------------------- */
  document.addEventListener('keydown', (e) => {
    const ctrl = e.ctrlKey || e.metaKey;
    if (!ctrl) return;
    const key = e.key.toLowerCase();
    if (key === 's') { e.preventDefault(); exportPng(); }
    else if (key === 'e') { e.preventDefault(); exportPdf(); }
    else if (key === 'r') { e.preventDefault(); resetAll(); }
  });

  /* ---------------------------------------------------------
     Init
  --------------------------------------------------------- */
  form.addEventListener('submit', (e) => e.preventDefault());

  async function init() {
    await detectArtworkSizes();
    updatePreview();
    showFront();
  }
  init();
})();