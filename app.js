/* =========================================================
   FormSetu — app.js (Chapter 2: Navigation, Search & Core Image s)
   100% client-side processing — zero server uploads.
   ========================================================= */

// ---------- Helper Functions ----------
const formatKB = (bytes) => (bytes / 1024).toFixed(1) + ' KB';

function loadImageFromFile(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Could not read file.'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('Invalid image file.'));
      img.onload = () => resolve({ img, dataUrl: reader.result });
      img.src = reader.result;
    };
    reader.readAsDataURL(file);
  });
}

function canvasToBlob(canvas, mimeType, quality) {
  return new Promise((resolve) => {
    canvas.toBlob((blob) => resolve(blob), mimeType, quality);
  });
}

function downloadBlob(blob, filename) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

// ---------- Navigation & Mobile Menu ----------
const menuToggle = document.getElementById('menuToggle');
const navLinks = document.getElementById('navLinks');

menuToggle.addEventListener('click', () => {
  const isOpen = navLinks.classList.toggle('open');
  menuToggle.setAttribute('aria-expanded', String(isOpen));
});

navLinks.querySelectorAll('a').forEach((link) => {
  link.addEventListener('click', () => {
    navLinks.classList.remove('open');
    menuToggle.setAttribute('aria-expanded', 'false');
  });
});

// ---------- Search Filter ----------
const toolSearch = document.getElementById('toolSearch');
const toolCards = Array.from(document.querySelectorAll('.tool-card'));
const noToolsMsg = document.getElementById('noToolsMsg');

toolSearch.addEventListener('input', () => {
  const q = toolSearch.value.trim().toLowerCase();
  let visible = 0;

  toolCards.forEach((card) => {
    const text = (card.textContent + ' ' + (card.dataset.keywords || '')).toLowerCase();
    const match = !q || text.includes(q);
    card.classList.toggle('hidden', !match);
    if (match) visible++;
  });

  noToolsMsg.classList.toggle('hidden', visible > 0);
});

// ---------- Workspace Switcher ----------
const workspaceSection = document.getElementById('workspaceSection');
const workspaceTitle = document.getElementById('workspaceTitle');
const workspaceDesc = document.getElementById('workspaceDesc');
const workspaceBody = document.getElementById('workspaceBody');
const closeWorkspaceBtn = document.getElementById('closeWorkspace');

const TOOL_META = {
  compressor: {
    title: 'Image Compressor (Target KB Mode)',
    desc: 'Compress JPG, PNG, or WebP to hit exam targets like 20KB, 50KB, or 100KB.',
  },
  resizer: {
    title: 'Photo Resizer (Pixel & Exam Presets)',
    desc: 'Set exact width & height in pixels or use Passport, NEET/JEE & SSC presets.',
  },
  signature: {
    title: 'Signature Resizer & Cleaner',
    desc: 'Coming in Chapter 3 — whiten paper background & shrink under 20KB.',
  },
  checker: {
    title: 'Form Requirement Checker',
    desc: 'Coming in Chapter 3 — instant Pass/Fail check before you upload.',
  },
  img2pdf: {
    title: 'JPG/PNG to PDF Converter',
    desc: 'Coming in Chapter 4 — combine photos into a clean multi-page PDF.',
  },
  merger: {
    title: 'PDF Merger',
    desc: 'Coming in Chapter 4 — merge multiple PDFs locally in your browser.',
  },
};

function openTool(toolId) {
  const meta = TOOL_META[toolId];
  if (!meta) return;

  workspaceTitle.textContent = meta.title;
  workspaceDesc.textContent = meta.desc;
  workspaceBody.innerHTML = '';

 if (toolId === 'compressor') { renderCompressor(workspaceBody); } else if (toolId === 'resizer') { renderResizer(workspaceBody); } else if (toolId === 'signature') { renderSignature(workspaceBody); } else if (toolId === 'checker') { renderChecker(workspaceBody); } else if (toolId === 'img2pdf') { renderImgToPdf(workspaceBody); } else if (toolId === 'merger') { renderPdfMerger(workspaceBody); }  workspaceSection.classList.remove('hidden');
  workspaceSection.scrollIntoView({ behavior: 'smooth', block: 'start' });
}

toolCards.forEach((card) => {
  card.addEventListener('click', () => openTool(card.dataset.tool));
});

closeWorkspaceBtn.addEventListener('click', () => {
  workspaceSection.classList.add('hidden');
  document.getElementById('tools').scrollIntoView({ behavior: 'smooth' });
});

// =========================================================
// TOOL 1: IMAGE COMPRESSOR (TARGET KB MODE)
// =========================================================
function renderCompressor(container) {
  container.innerHTML = `
    <label class="dropzone" for="compFile">
      <input type="file" id="compFile" accept="image/jpeg,image/png,image/webp" />
      <strong>Click to select a photo</strong>
      <span>Supports JPG, PNG, WebP • Processed locally</span>
    </label>

    <div class="controls-grid two-col">
      <div class="field">
        <label for="targetKB">Target File Size (KB)</label>
        <input type="number" id="targetKB" min="5" max="5000" value="50" />
        <div class="preset-row">
          <button type="button" class="chip-btn" data-kb="20">20 KB (Signature)</button>
          <button type="button" class="chip-btn active" data-kb="50">50 KB (Photo)</button>
          <button type="button" class="chip-btn" data-kb="100">100 KB (Document)</button>
        </div>
      </div>

      <div class="field">
        <label for="compQuality">Max Quality: <span id="compQualityVal">85</span>%</label>
        <input type="range" id="compQuality" min="10" max="100" value="85" />
        <p class="muted" style="margin-top:8px;font-size:0.82rem;">Output is saved as JPG for best compression.</p>
      </div>
    </div>

    <div class="btn-row">
      <button type="button" class="btn btn-primary" id="compRunBtn" disabled>Compress Image</button>
      <button type="button" class="btn btn-success hidden" id="compDownloadBtn">Download Compressed JPG</button>
    </div>

    <div id="compNotice"></div>
    <div id="compResult" class="hidden">
      <div class="stats-row">
        <div class="stat-box"><small>Original</small><strong id="statOrig">-</strong></div>
        <div class="stat-box"><small>New Size</small><strong id="statNew">-</strong></div>
        <div class="stat-box"><small>Saved</small><strong id="statSaved">-</strong></div>
      </div>
      <div class="preview-grid">
        <div class="preview-box"><p>Original</p><img id="compOrigImg" alt="Original preview" /></div>
        <div class="preview-box"><p>Compressed</p><img id="compNewImg" alt="Compressed preview" /></div>
      </div>
    </div>
  `;

  const fileInput = container.querySelector('#compFile');
  const targetInput = container.querySelector('#targetKB');
  const qualityInput = container.querySelector('#compQuality');
  const qualityVal = container.querySelector('#compQualityVal');
  const runBtn = container.querySelector('#compRunBtn');
  const downloadBtn = container.querySelector('#compDownloadBtn');
  const notice = container.querySelector('#compNotice');
  const resultWrap = container.querySelector('#compResult');

  let currentFile = null;
  let loadedImg = null;
  let origUrl = '';
  let lastBlob = null;
  let lastOutUrl = '';

  container.querySelectorAll('.chip-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      container.querySelectorAll('.chip-btn').forEach((b) => b.classList.remove('active'));
      btn.classList.add('active');
      targetInput.value = btn.dataset.kb;
    });
  });

  qualityInput.addEventListener('input', () => {
    qualityVal.textContent = qualityInput.value;
  });

  fileInput.addEventListener('change', async () => {
    const file = fileInput.files[0];
    if (!file) return;
    currentFile = file;
    notice.innerHTML = '';
    try {
      const data = await loadImageFromFile(file);
      loadedImg = data.img;
      origUrl = data.dataUrl;
      container.querySelector('#compOrigImg').src = origUrl;
      container.querySelector('.dropzone strong').textContent = file.name;
      container.querySelector('.dropzone span').textContent = `Original: ${formatKB(file.size)} • ${loadedImg.width} × ${loadedImg.height} px`;
      runBtn.disabled = false;
    } catch (err) {
      notice.innerHTML = `<div class="notice notice-err">${err.message}</div>`;
    }
  });

  runBtn.addEventListener('click', async () => {
    if (!loadedImg || !currentFile) return;

    const targetBytes = Math.max(5, Number(targetInput.value) || 50) * 1024;
    let maxQ = (Number(qualityInput.value) || 85) / 100;
    let scale = 1;
    let bestBlob = null;

    const canvas = document.createElement('canvas');
    const ctx = canvas.getContext('2d');

    // Step 1: Iterative quality & gentle dimension scaling to hit target KB
    for (let pass = 0; pass < 6; pass++) {
      const w = Math.max(120, Math.round(loadedImg.width * scale));
      const h = Math.max(120, Math.round(loadedImg.height * scale));
      canvas.width = w;
      canvas.height = h;
      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(0, 0, w, h);
      ctx.drawImage(loadedImg, 0, 0, w, h);

      let low = 0.1;
      let high = maxQ;
      let fitBlob = null;

      for (let i = 0; i < 6; i++) {
        const mid = (low + high) / 2;
        const blob = await canvasToBlob(canvas, 'image/jpeg', mid);
        if (!blob) break;
        if (blob.size <= targetBytes) {
          fitBlob = blob;
          low = mid;
        } else {
          high = mid;
        }
      }

      if (fitBlob) {
        bestBlob = fitBlob;
        break;
      }

      bestBlob = await canvasToBlob(canvas, 'image/jpeg', 0.1);
      scale *= 0.82;
    }

    if (!bestBlob) return;
    lastBlob = bestBlob;

    if (lastOutUrl) URL.revokeObjectURL(lastOutUrl);
    lastOutUrl = URL.createObjectURL(bestBlob);

    const savedPct = Math.max(0, ((currentFile.size - bestBlob.size) / currentFile.size) * 100).toFixed(0);
    container.querySelector('#statOrig').textContent = formatKB(currentFile.size);
    container.querySelector('#statNew').textContent = formatKB(bestBlob.size);
    container.querySelector('#statSaved').textContent = `${savedPct}%`;
    container.querySelector('#compNewImg').src = lastOutUrl;

    if (bestBlob.size > targetBytes) {
      notice.innerHTML = `<div class="notice notice-warn">This image is very detailed, so it reached ${formatKB(bestBlob.size)} instead of ${targetInput.value} KB without heavy blur. Try a slightly higher target KB or crop first.</div>`;
    } else {
      notice.innerHTML = `<div class="notice notice-ok">Done! Compressed to ${formatKB(bestBlob.size)} (under ${targetInput.value} KB).</div>`;
    }

    resultWrap.classList.remove('hidden');
    downloadBtn.classList.remove('hidden');
  });

  downloadBtn.addEventListener('click', () => {
    if (!lastBlob) return;
    downloadBlob(lastBlob, `formsetu-compressed-${targetInput.value}kb.jpg`);
  });
}

// =========================================================
// TOOL 2: PHOTO RESIZER (PIXEL / DIMENSION MODE)
// =========================================================
function renderResizer(container) {
  container.innerHTML = `
    <label class="dropzone" for="resFile">
      <input type="file" id="resFile" accept="image/jpeg,image/png,image/webp" />
      <strong>Click to select a photo</strong>
      <span>Supports JPG, PNG, WebP • Processed locally</span>
    </label>

    <div class="field" style="margin-top:16px;">
      <label>Indian Exam Presets</label>
      <div class="preset-row">
        <button type="button" class="chip-btn" data-w="413" data-h="531">Passport (3.5×4.5 cm @ 300dpi)</button>
        <button type="button" class="chip-btn" data-w="1200" data-h="1800">NEET/JEE Postcard (4×6 in)</button>
        <button type="button" class="chip-btn" data-w="276" data-h="354">SSC Photo (3.5×4.5 cm)</button>
      </div>
    </div>

    <div class="controls-grid two-col">
      <div class="field">
        <label for="resW">Width (px)</label>
        <input type="number" id="resW" min="10" max="5000" value="413" />
      </div>
      <div class="field">
        <label for="resH">Height (px)</label>
        <input type="number" id="resH" min="10" max="5000" value="531" />
      </div>
    </div>

    <div class="controls-grid two-col">
      <div class="field">
        <label class="checkbox-row">
          <input type="checkbox" id="lockRatio" checked />
          Lock Aspect Ratio
        </label>
      </div>
      <div class="field">
        <label for="resFormat">Output Format</label>
        <select id="resFormat">
          <option value="image/jpeg">JPG (.jpg)</option>
          <option value="image/png">PNG (.png)</option>
        </select>
      </div>
    </div>

    <div class="btn-row">
      <button type="button" class="btn btn-primary" id="resRunBtn" disabled>Resize & Preview</button>
      <button type="button" class="btn btn-success hidden" id="resDownloadBtn">Download Resized Photo</button>
    </div>

    <div id="resNotice"></div>
    <div id="resResult" class="hidden">
      <div class="preview-box" style="margin-top:16px;">
        <p id="resMeta">Resized Preview</p>
        <img id="resPreviewImg" alt="Resized photo preview" />
      </div>
    </div>
  `;

  const fileInput = container.querySelector('#resFile');
  const wInput = container.querySelector('#resW');
  const hInput = container.querySelector('#resH');
  const lockInput = container.querySelector('#lockRatio');
  const formatSelect = container.querySelector('#resFormat');
  const runBtn = container.querySelector('#resRunBtn');
  const downloadBtn = container.querySelector('#resDownloadBtn');
  const notice = container.querySelector('#resNotice');
  const resultWrap = container.querySelector('#resResult');

  let loadedImg = null;
  let aspectRatio = 1;
  let lastBlob = null;
  let lastUrl = '';

  container.querySelectorAll('.chip-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      container.querySelectorAll('.chip-btn').forEach((b) => b.classList.remove('active'));
      btn.classList.add('active');
      lockInput.checked = false;
      wInput.value = btn.dataset.w;
      hInput.value = btn.dataset.h;
    });
  });

  wInput.addEventListener('input', () => {
    if (lockInput.checked && loadedImg) {
      const w = Number(wInput.value);
      if (w > 0) hInput.value = Math.round(w / aspectRatio);
    }
  });

  hInput.addEventListener('input', () => {
    if (lockInput.checked && loadedImg) {
      const h = Number(hInput.value);
      if (h > 0) wInput.value = Math.round(h * aspectRatio);
    }
  });

  fileInput.addEventListener('change', async () => {
    const file = fileInput.files[0];
    if (!file) return;
    notice.innerHTML = '';
    try {
      const data = await loadImageFromFile(file);
      loadedImg = data.img;
      aspectRatio = loadedImg.width / loadedImg.height;
      wInput.value = loadedImg.width;
      hInput.value = loadedImg.height;
      container.querySelector('.dropzone strong').textContent = file.name;
      container.querySelector('.dropzone span').textContent = `Original: ${loadedImg.width} × ${loadedImg.height} px • ${formatKB(file.size)}`;
      runBtn.disabled = false;
    } catch (err) {
      notice.innerHTML = `<div class="notice notice-err">${err.message}</div>`;
    }
  });

  runBtn.addEventListener('click', async () => {
    if (!loadedImg) return;
    const w = Math.max(10, Math.min(5000, Number(wInput.value) || loadedImg.width));
    const h = Math.max(10, Math.min(5000, Number(hInput.value) || loadedImg.height));
    const mime = formatSelect.value;

    const canvas = document.createElement('canvas');
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext('2d');
    if (mime === 'image/jpeg') {
      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(0, 0, w, h);
    }
    ctx.drawImage(loadedImg, 0, 0, w, h);

    const blob = await canvasToBlob(canvas, mime, 0.92);
    if (!blob) return;
    lastBlob = blob;

    if (lastUrl) URL.revokeObjectURL(lastUrl);
    lastUrl = URL.createObjectURL(blob);

    container.querySelector('#resPreviewImg').src = lastUrl;
    container.querySelector('#resMeta').textContent = `${w} × ${h} px • ${formatKB(blob.size)}`;
    resultWrap.classList.remove('hidden');
    downloadBtn.classList.remove('hidden');
    notice.innerHTML = `<div class="notice notice-ok">Resized successfully to ${w} × ${h} px.</div>`;
  });

  downloadBtn.addEventListener('click', () => {
    if (!lastBlob) return;
    const ext = formatSelect.value === 'image/png' ? 'png' : 'jpg';
    downloadBlob(lastBlob, `formsetu-resized-${wInput.value}x${hInput.value}.${ext}`);
  });
}
// =========================================================
// TOOL 3: SIGNATURE RESIZER & CLEANER
// =========================================================
function renderSignature(container) {
  container.innerHTML = `
    <label class="dropzone" for="sigFile">
      <input type="file" id="sigFile" accept="image/jpeg,image/png,image/webp" />
      <strong>Click to upload signature photo</strong>
      <span>Supports JPG, PNG, WebP • Best with dark pen on plain paper</span>
    </label>

    <div class="controls-grid two-col">
      <div class="field">
        <label for="sigW">Width (px)</label>
        <input type="number" id="sigW" min="50" max="2000" value="300" />
      </div>
      <div class="field">
        <label for="sigH">Height (px)</label>
        <input type="number" id="sigH" min="30" max="1000" value="120" />
      </div>
    </div>

    <div class="controls-grid two-col">
      <div class="field">
        <label for="sigTargetKB">Target Max Size (KB)</label>
        <input type="number" id="sigTargetKB" min="5" max="100" value="20" />
        <div class="preset-row">
          <button type="button" class="chip-btn" data-kb="10">10 KB</button>
          <button type="button" class="chip-btn active" data-kb="20">20 KB</button>
        </div>
      </div>
      <div class="field">
        <label class="checkbox-row" style="margin-top:24px;">
          <input type="checkbox" id="sigCleanBg" checked />
          White Background / Contrast Boost
        </label>
        <p class="muted" style="font-size:0.8rem;margin-top:6px;">Turns grey/shadowed paper into crisp white scanned look.</p>
      </div>
    </div>

    <div class="btn-row">
      <button type="button" class="btn btn-primary" id="sigRunBtn" disabled>Clean & Resize Signature</button>
      <button type="button" class="btn btn-success hidden" id="sigDownloadBtn">Download Signature JPG</button>
    </div>

    <div id="sigNotice"></div>
    <div id="sigResult" class="hidden">
      <div class="preview-grid">
        <div class="preview-box"><p>Original</p><img id="sigOrigImg" alt="Original signature" /></div>
        <div class="preview-box"><p id="sigNewMeta">Cleaned Signature</p><img id="sigNewImg" alt="Cleaned signature" /></div>
      </div>
    </div>
  `;

  const fileInput = container.querySelector('#sigFile');
  const wInput = container.querySelector('#sigW');
  const hInput = container.querySelector('#sigH');
  const targetInput = container.querySelector('#sigTargetKB');
  const cleanBg = container.querySelector('#sigCleanBg');
  const runBtn = container.querySelector('#sigRunBtn');
  const downloadBtn = container.querySelector('#sigDownloadBtn');
  const notice = container.querySelector('#sigNotice');
  const resultWrap = container.querySelector('#sigResult');

  let loadedImg = null;
  let lastBlob = null;
  let lastUrl = '';

  container.querySelectorAll('.chip-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      container.querySelectorAll('.chip-btn').forEach((b) => b.classList.remove('active'));
      btn.classList.add('active');
      targetInput.value = btn.dataset.kb;
    });
  });

  fileInput.addEventListener('change', async () => {
    const file = fileInput.files[0];
    if (!file) return;
    notice.innerHTML = '';
    try {
      const data = await loadImageFromFile(file);
      loadedImg = data.img;
      container.querySelector('#sigOrigImg').src = data.dataUrl;
      container.querySelector('.dropzone strong').textContent = file.name;
      container.querySelector('.dropzone span').textContent = `${loadedImg.width} × ${loadedImg.height} px • ${formatKB(file.size)}`;
      runBtn.disabled = false;
    } catch (err) {
      notice.innerHTML = `<div class="notice notice-err">${err.message}</div>`;
    }
  });

  runBtn.addEventListener('click', async () => {
    if (!loadedImg) return;
    const w = Math.max(50, Math.min(2000, Number(wInput.value) || 300));
    const h = Math.max(30, Math.min(1000, Number(hInput.value) || 120));
    const targetBytes = Math.max(5, Number(targetInput.value) || 20) * 1024;

    const canvas = document.createElement('canvas');
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext('2d');
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(0, 0, w, h);
    ctx.drawImage(loadedImg, 0, 0, w, h);

    // White background & contrast boost
    if (cleanBg.checked) {
      const imgData = ctx.getImageData(0, 0, w, h);
      const d = imgData.data;
      for (let i = 0; i < d.length; i += 4) {
        const lum = 0.299 * d[i] + 0.587 * d[i + 1] + 0.114 * d[i + 2];
        if (lum > 175) {
          d[i] = 255;
          d[i + 1] = 255;
          d[i + 2] = 255;
        } else {
          // Darken ink slightly for sharp scanned appearance
          const factor = 0.65;
          d[i] = Math.max(0, d[i] * factor);
          d[i + 1] = Math.max(0, d[i + 1] * factor);
          d[i + 2] = Math.max(0, d[i + 2] * factor);
        }
      }
      ctx.putImageData(imgData, 0, 0);
    }

    // Binary search quality to fit target KB
    let low = 0.15;
    let high = 0.95;
    let bestBlob = null;
    for (let i = 0; i < 6; i++) {
      const mid = (low + high) / 2;
      const blob = await canvasToBlob(canvas, 'image/jpeg', mid);
      if (!blob) break;
      if (blob.size <= targetBytes) {
        bestBlob = blob;
        low = mid;
      } else {
        high = mid;
      }
    }
    if (!bestBlob) bestBlob = await canvasToBlob(canvas, 'image/jpeg', 0.15);

    lastBlob = bestBlob;
    if (lastUrl) URL.revokeObjectURL(lastUrl);
    lastUrl = URL.createObjectURL(bestBlob);

    container.querySelector('#sigNewImg').src = lastUrl;
    container.querySelector('#sigNewMeta').textContent = `Cleaned: ${w} × ${h} px • ${formatKB(bestBlob.size)}`;
    resultWrap.classList.remove('hidden');
    downloadBtn.classList.remove('hidden');

    if (bestBlob.size <= targetBytes) {
      notice.innerHTML = `<div class="notice notice-ok">Signature ready! Size is ${formatKB(bestBlob.size)} (under ${targetInput.value} KB).</div>`;
    } else {
      notice.innerHTML = `<div class="notice notice-warn">Closest size reached: ${formatKB(bestBlob.size)}. Try smaller width/height to go under ${targetInput.value} KB.</div>`;
    }
  });

  downloadBtn.addEventListener('click', () => {
    if (!lastBlob) return;
    downloadBlob(lastBlob, `formsetu-signature-${targetInput.value}kb.jpg`);
  });
}

// =========================================================
// TOOL 4: FORM REQUIREMENT CHECKER
// =========================================================
function renderChecker(container) {
  container.innerHTML = `
    <div class="controls-grid two-col">
      <div class="field">
        <label for="chkMaxKB">Max File Size (KB)</label>
        <input type="number" id="chkMaxKB" min="1" max="10000" value="50" />
      </div>
      <div class="field">
        <label for="chkFormat">Required Format</label>
        <select id="chkFormat">
          <option value="any">Any (JPG / PNG / WebP / PDF)</option>
          <option value="image/jpeg">JPG Only</option>
          <option value="image/png">PNG Only</option>
        </select>
      </div>
      <div class="field">
        <label for="chkW">Required Width (px, optional)</label>
        <input type="number" id="chkW" min="1" max="10000" placeholder="e.g. 413" />
      </div>
      <div class="field">
        <label for="chkH">Required Height (px, optional)</label>
        <input type="number" id="chkH" min="1" max="10000" placeholder="e.g. 531" />
      </div>
    </div>

    <label class="dropzone" for="chkFile">
      <input type="file" id="chkFile" accept="image/jpeg,image/png,image/webp,application/pdf" />
      <strong>Upload your file to check</strong>
      <span>Instant Pass/Fail checklist • Processed locally</span>
    </label>

    <div id="chkResult"></div>
  `;

  const fileInput = container.querySelector('#chkFile');
  const maxKBInput = container.querySelector('#chkMaxKB');
  const formatSelect = container.querySelector('#chkFormat');
  const wInput = container.querySelector('#chkW');
  const hInput = container.querySelector('#chkH');
  const resultBox = container.querySelector('#chkResult');

  async function runCheck() {
    const file = fileInput.files[0];
    if (!file) return;

    const maxKB = Number(maxKBInput.value) || 50;
    const reqFormat = formatSelect.value;
    const reqW = Number(wInput.value) || 0;
    const reqH = Number(hInput.value) || 0;

    const checks = [];
    const fileKB = file.size / 1024;
    const sizePass = fileKB <= maxKB;
    checks.push({
      label: `File size: ${fileKB.toFixed(1)} KB (max ${maxKB} KB)`,
      pass: sizePass,
    });

    const formatPass = reqFormat === 'any' || file.type === reqFormat;
    const fmtName = file.type ? file.type.split('/')[1].toUpperCase() : 'UNKNOWN';
    checks.push({
      label: `Format: ${fmtName}${reqFormat !== 'any' ? ' (required ' + reqFormat.split('/')[1].toUpperCase() + ')' : ''}`,
      pass: formatPass,
    });

    let dimPass = true;
    if ((reqW > 0 || reqH > 0) && file.type.startsWith('image/')) {
      try {
        const { img } = await loadImageFromFile(file);
        if (reqW > 0) {
          const ok = img.width === reqW;
          if (!ok) dimPass = false;
          checks.push({ label: `Width: ${img.width} px (required ${reqW} px)`, pass: ok });
        }
        if (reqH > 0) {
          const ok = img.height === reqH;
          if (!ok) dimPass = false;
          checks.push({ label: `Height: ${img.height} px (required ${reqH} px)`, pass: ok });
        }
      } catch {
        dimPass = false;
        checks.push({ label: 'Could not read image dimensions', pass: false });
      }
    }

    const allPass = checks.every((c) => c.pass);
    const listHtml = checks
      .map(
        (c) => `
        <li class="check-item ${c.pass ? 'pass' : 'fail'}">
          <span>${c.label}</span>
          <span class="check-badge">${c.pass ? 'PASS' : 'FAIL'}</span>
        </li>`
      )
      .join('');

    let fixHtml = '';
    if (!allPass) {
      fixHtml = `<div class="btn-row">`;
      if (!sizePass) {
        fixHtml += `<button type="button" class="btn btn-primary" id="fixCompressBtn">Fix Size in Compressor</button>`;
      }
      if (!dimPass || !formatPass) {
        fixHtml += `<button type="button" class="btn btn-outline" id="fixResizeBtn">Fix in Photo Resizer</button>`;
      }
      fixHtml += `</div>`;
    }

    resultBox.innerHTML = `
      <div class="notice ${allPass ? 'notice-ok' : 'notice-err'}">
        ${allPass ? 'All checks passed! This file looks ready to upload.' : 'Some requirements failed. See details below:'}
      </div>
      <ul class="check-list">${listHtml}</ul>
      ${fixHtml}
    `;

    const fixCompress = resultBox.querySelector('#fixCompressBtn');
    const fixResize = resultBox.querySelector('#fixResizeBtn');
    if (fixCompress) fixCompress.addEventListener('click', () => openTool('compressor'));
    if (fixResize) fixResize.addEventListener('click', () => openTool('resizer'));
  }

  fileInput.addEventListener('change', runCheck);
  [maxKBInput, formatSelect, wInput, hInput].forEach((el) => {
    el.addEventListener('change', runCheck);
  });
}
// =========================================================
// TOOL 5: JPG / PNG TO PDF CONVERTER
// =========================================================
function renderImgToPdf(container) {
  container.innerHTML = `
    <label class="dropzone" for="i2pFiles">
      <input type="file" id="i2pFiles" accept="image/jpeg,image/png,image/webp" multiple />
      <strong>Click to add images (1 or more)</strong>
      <span>Supports JPG, PNG, WebP • Reorder below before creating PDF</span>
    </label>

    <ul class="file-list" id="i2pList"></ul>

    <div class="btn-row">
      <button type="button" class="btn btn-primary" id="i2pBuildBtn" disabled>Create PDF</button>
      <button type="button" class="btn btn-success hidden" id="i2pDownloadBtn">Download PDF</button>
    </div>

    <div id="i2pNotice"></div>
  `;

  const fileInput = container.querySelector('#i2pFiles');
  const listEl = container.querySelector('#i2pList');
  const buildBtn = container.querySelector('#i2pBuildBtn');
  const downloadBtn = container.querySelector('#i2pDownloadBtn');
  const notice = container.querySelector('#i2pNotice');

  let files = [];
  let lastBlob = null;

  function renderList() {
    listEl.innerHTML = '';
    files.forEach((file, idx) => {
      const li = document.createElement('li');
      li.className = 'file-item';
      li.innerHTML = `
        <span class="file-item-name">${idx + 1}. ${file.name}</span>
        <span class="file-item-size">${formatKB(file.size)}</span>
        <div class="file-actions">
          <button type="button" class="icon-btn up" data-idx="${idx}" title="Move Up" ${idx === 0 ? 'disabled' : ''}>↑</button>
          <button type="button" class="icon-btn down" data-idx="${idx}" title="Move Down" ${idx === files.length - 1 ? 'disabled' : ''}>↓</button>
          <button type="button" class="icon-btn del" data-idx="${idx}" title="Remove">×</button>
        </div>
      `;
      listEl.appendChild(li);
    });
    buildBtn.disabled = files.length === 0;
  }

  fileInput.addEventListener('change', () => {
    const added = Array.from(fileInput.files || []);
    if (!added.length) return;
    files = files.concat(added);
    fileInput.value = '';
    downloadBtn.classList.add('hidden');
    notice.innerHTML = '';
    renderList();
  });

  listEl.addEventListener('click', (e) => {
    const btn = e.target.closest('button');
    if (!btn) return;
    const idx = Number(btn.dataset.idx);
    if (btn.classList.contains('up') && idx > 0) {
      [files[idx - 1], files[idx]] = [files[idx], files[idx - 1]];
    } else if (btn.classList.contains('down') && idx < files.length - 1) {
      [files[idx + 1], files[idx]] = [files[idx], files[idx + 1]];
    } else if (btn.classList.contains('del')) {
      files.splice(idx, 1);
    }
    renderList();
  });

  async function fileToJpgOrPngBytes(file) {
    if (file.type === 'image/jpeg' || file.type === 'image/png') {
      return {
        bytes: await file.arrayBuffer(),
        isPng: file.type === 'image/png',
      };
    }
    // Convert WebP (or other browser-supported image) to JPG via canvas
    const { img } = await loadImageFromFile(file);
    const canvas = document.createElement('canvas');
    canvas.width = img.width;
    canvas.height = img.height;
    const ctx = canvas.getContext('2d');
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(img, 0, 0);
    const blob = await canvasToBlob(canvas, 'image/jpeg', 0.92);
    return { bytes: await blob.arrayBuffer(), isPng: false };
  }

  buildBtn.addEventListener('click', async () => {
    if (!files.length) return;
    if (typeof PDFLib === 'undefined') {
      notice.innerHTML = `<div class="notice notice-err">PDF library is still loading. Please check your internet connection and try again.</div>`;
      return;
    }

    buildBtn.disabled = true;
    buildBtn.textContent = 'Building PDF...';
    notice.innerHTML = '';

    try {
      const pdfDoc = await PDFLib.PDFDocument.create();
      const A4_W = 595.28;
      const A4_H = 841.89;
      const margin = 36;

      for (const file of files) {
        const { bytes, isPng } = await fileToJpgOrPngBytes(file);
        const embedded = isPng
          ? await pdfDoc.embedPng(bytes)
          : await pdfDoc.embedJpg(bytes);

        const maxW = A4_W - margin * 2;
        const maxH = A4_H - margin * 2;
        const scale = Math.min(maxW / embedded.width, maxH / embedded.height, 1);
        const drawW = embedded.width * scale;
        const drawH = embedded.height * scale;

        const page = pdfDoc.addPage([A4_W, A4_H]);
        page.drawImage(embedded, {
          x: (A4_W - drawW) / 2,
          y: (A4_H - drawH) / 2,
          width: drawW,
          height: drawH,
        });
      }

      const pdfBytes = await pdfDoc.save();
      lastBlob = new Blob([pdfBytes], { type: 'application/pdf' });
      downloadBtn.classList.remove('hidden');
      notice.innerHTML = `<div class="notice notice-ok">PDF created with ${files.length} page${files.length > 1 ? 's' : ''} (${formatKB(lastBlob.size)}).</div>`;
    } catch (err) {
      notice.innerHTML = `<div class="notice notice-err">Could not build PDF: ${err.message}</div>`;
    } finally {
      buildBtn.disabled = false;
      buildBtn.textContent = 'Create PDF';
    }
  });

  downloadBtn.addEventListener('click', () => {
    if (!lastBlob) return;
    downloadBlob(lastBlob, 'formsetu-images.pdf');
  });
}

// =========================================================
// TOOL 6: PDF MERGER
// =========================================================
function renderPdfMerger(container) {
  container.innerHTML = `
    <label class="dropzone" for="mergeFiles">
      <input type="file" id="mergeFiles" accept="application/pdf" multiple />
      <strong>Click to add 2 or more PDF files</strong>
      <span>Merged locally in your browser • No server uploads</span>
    </label>

    <ul class="file-list" id="mergeList"></ul>

    <div class="btn-row">
      <button type="button" class="btn btn-primary" id="mergeRunBtn" disabled>Merge PDFs</button>
      <button type="button" class="btn btn-success hidden" id="mergeDownloadBtn">Download Merged PDF</button>
    </div>

    <div id="mergeNotice"></div>
  `;

  const fileInput = container.querySelector('#mergeFiles');
  const listEl = container.querySelector('#mergeList');
  const runBtn = container.querySelector('#mergeRunBtn');
  const downloadBtn = container.querySelector('#mergeDownloadBtn');
  const notice = container.querySelector('#mergeNotice');

  let files = [];
  let lastBlob = null;

  function renderList() {
    listEl.innerHTML = '';
    files.forEach((file, idx) => {
      const li = document.createElement('li');
      li.className = 'file-item';
      li.innerHTML = `
        <span class="file-item-name">${idx + 1}. ${file.name}</span>
        <span class="file-item-size">${formatKB(file.size)}</span>
        <div class="file-actions">
          <button type="button" class="icon-btn up" data-idx="${idx}" title="Move Up" ${idx === 0 ? 'disabled' : ''}>↑</button>
          <button type="button" class="icon-btn down" data-idx="${idx}" title="Move Down" ${idx === files.length - 1 ? 'disabled' : ''}>↓</button>
          <button type="button" class="icon-btn del" data-idx="${idx}" title="Remove">×</button>
        </div>
      `;
      listEl.appendChild(li);
    });
    runBtn.disabled = files.length < 2;
  }

  fileInput.addEventListener('change', () => {
    const added = Array.from(fileInput.files || []);
    if (!added.length) return;
    files = files.concat(added);
    fileInput.value = '';
    downloadBtn.classList.add('hidden');
    notice.innerHTML = '';
    renderList();
  });

  listEl.addEventListener('click', (e) => {
    const btn = e.target.closest('button');
    if (!btn) return;
    const idx = Number(btn.dataset.idx);
    if (btn.classList.contains('up') && idx > 0) {
      [files[idx - 1], files[idx]] = [files[idx], files[idx - 1]];
    } else if (btn.classList.contains('down') && idx < files.length - 1) {
      [files[idx + 1], files[idx]] = [files[idx], files[idx + 1]];
    } else if (btn.classList.contains('del')) {
      files.splice(idx, 1);
    }
    renderList();
  });

  runBtn.addEventListener('click', async () => {
    if (files.length < 2) return;
    if (typeof PDFLib === 'undefined') {
      notice.innerHTML = `<div class="notice notice-err">PDF library is still loading. Please check your internet connection and try again.</div>`;
      return;
    }

    runBtn.disabled = true;
    runBtn.textContent = 'Merging...';
    notice.innerHTML = '';

    try {
      const mergedPdf = await PDFLib.PDFDocument.create();
      let totalPages = 0;

      for (const file of files) {
        const bytes = await file.arrayBuffer();
        let srcPdf;
        try {
          srcPdf = await PDFLib.PDFDocument.load(bytes);
        } catch {
          throw new Error(`"${file.name}" could not be read. It may be password-protected or corrupted.`);
        }
        const pages = await mergedPdf.copyPages(srcPdf, srcPdf.getPageIndices());
        pages.forEach((p) => mergedPdf.addPage(p));
        totalPages += pages.length;
      }

      const mergedBytes = await mergedPdf.save();
      lastBlob = new Blob([mergedBytes], { type: 'application/pdf' });
      downloadBtn.classList.remove('hidden');
      notice.innerHTML = `<div class="notice notice-ok">Merged ${files.length} PDFs into ${totalPages} pages (${formatKB(lastBlob.size)}).</div>`;
    } catch (err) {
      notice.innerHTML = `<div class="notice notice-err">${err.message}</div>`;
    } finally {
      runBtn.disabled = files.length < 2;
      runBtn.textContent = 'Merge PDFs';
    }
  });

  downloadBtn.addEventListener('click', () => {
    if (!lastBlob) return;
    downloadBlob(lastBlob, 'formsetu-merged.pdf');
  });
}
// =========================================================
// LEGAL / INFO MODALS (CHAPTER 5)
// =========================================================
const infoModal = document.getElementById('infoModal');
const modalTitle = document.getElementById('modalTitle');
const modalBody = document.getElementById('modalBody');
const closeModalBtn = document.getElementById('closeModal');

const MODAL_CONTENT = {
  about: {
    title: 'About FormSetu',
    body: '<p>FormSetu is a free, lightweight browser toolkit built to help Indian students and job seekers prepare photos, signatures, and PDFs for NEET, JEE, SSC, Railway, and college admission forms without watermarks or login walls.</p>',
  },
  contact: {
    title: 'Contact',
    body: '<p>Have a suggestion or found a bug? Reach out at <strong>support@formsetu.pages.dev</strong> (replace with your real email before launching).</p>',
  },
  privacy: {
    title: 'Privacy Policy',
    body: '<p><strong>Zero Server Uploads:</strong> All image compression, resizing, signature cleaning, and PDF operations happen directly inside your browser.</p><p>We do not store, view, or transmit your uploaded documents to any server.</p>',
  },
  terms: {
    title: 'Terms of Use',
    body: '<p>FormSetu is provided free of charge for personal and educational use. Always verify your final file against your official exam notification before submitting your application.</p>',
  },
};

document.querySelectorAll('[data-modal]').forEach((btn) => {
  btn.addEventListener('click', () => {
    const content = MODAL_CONTENT[btn.dataset.modal];
    if (!content) return;
    modalTitle.textContent = content.title;
    modalBody.innerHTML = content.body;
    infoModal.classList.remove('hidden');
  });
});

closeModalBtn.addEventListener('click', () => infoModal.classList.add('hidden'));
infoModal.addEventListener('click', (e) => {
  if (e.target === infoModal) infoModal.classList.add('hidden');
});
// ---------- Open Tool Buttons from SEO Guides ----------
document.querySelectorAll('[data-open-tool]').forEach((btn) => {
  btn.addEventListener('click', () => {
    openTool(btn.dataset.openTool);
  });
});