
// Read saved history safely.
// This prevents invalid browser storage from crashing the application.
function loadHistory() {
  try {
    const saved = JSON.parse(localStorage.getItem('qr_studio_history') || '[]');

    return Array.isArray(saved)
      ? saved
          .filter(item =>
            item &&
            typeof item.data === 'string' &&
            item.type === 'text'
          )
          .slice(0, 8)
      : [];

  } catch (error) {
    console.warn('QR Studio history could not be loaded:', error);
    return [];
  }
}


// Save history safely.
function persistHistory() {
  try {
    localStorage.setItem(
      'qr_studio_history',
      JSON.stringify(state.history)
    );

  } catch (error) {
    console.warn('QR Studio history could not be saved:', error);

    showToast(
      'Browser storage is unavailable; history was not saved.',
      'error'
    );
  }
}


// Application State
const state = {
  activeType: 'text',
  colorDark: '#090D16',
  colorLight: '#FFFFFF',
  size: 400,
  correctLevel: 'H',
  logoImg: null,
  history: loadHistory()
};


// DOM References
const elements = {
  tabs: document.querySelectorAll('#type-tabs button'),
  forms: document.querySelectorAll('.input-form'),

  inputText: document.getElementById('input-text'),
  charCount: document.getElementById('char-count'),

  wifiSsid: document.getElementById('wifi-ssid'),
  wifiPass: document.getElementById('wifi-pass'),
  wifiEnc: document.getElementById('wifi-enc'),

  vcardFn: document.getElementById('vcard-fn'),
  vcardLn: document.getElementById('vcard-ln'),
  vcardPhone: document.getElementById('vcard-phone'),
  vcardEmail: document.getElementById('vcard-email'),
  vcardOrg: document.getElementById('vcard-org'),

  emailTo: document.getElementById('email-to'),
  emailSub: document.getElementById('email-sub'),
  emailBody: document.getElementById('email-body'),

  fgColor: document.getElementById('fg-color'),
  fgHex: document.getElementById('fg-color-hex'),
  bgColor: document.getElementById('bg-color'),
  bgHex: document.getElementById('bg-color-hex'),

  themeSwatches: document.querySelectorAll('.theme-swatch'),

  eccLevel: document.getElementById('ecc-level'),
  qrSize: document.getElementById('qr-size'),
  sizeValue: document.getElementById('size-value'),

  logoInput: document.getElementById('logo-input'),
  logoTriggerBtn: document.getElementById('logo-trigger-btn'),
  removeLogoBtn: document.getElementById('remove-logo-btn'),
  logoFileName: document.getElementById('logo-file-name'),

  qrFrame: document.getElementById('qr-frame'),
  qrCanvas: document.getElementById('qr-canvas'),
  payloadTypeBadge: document.getElementById('payload-type-badge'),

  downloadPngBtn: document.getElementById('download-png-btn'),
  downloadSvgBtn: document.getElementById('download-svg-btn'),
  copyBtn: document.getElementById('copy-btn'),

  clearAllBtn: document.getElementById('clear-all-btn'),

  historyContainer: document.getElementById('history-container'),
  clearHistoryBtn: document.getElementById('clear-history-btn'),

  emptyState: document.getElementById('empty-state'),

  toast: document.getElementById('toast'),
  toastMsg: document.getElementById('toast-msg'),
  toastIcon: document.getElementById('toast-icon')
};


// Initialize Application
window.addEventListener('load', () => {
  setupEventListeners();
  renderHistory();
  generateQR();
});


// Set Up Event Listeners
function setupEventListeners() {

  const badgeLabels = {
    text: 'URL / TEXT',
    wifi: 'WI-FI NETWORK',
    vcard: 'CONTACT CARD',
    email: 'EMAIL MESSAGE'
  };


  // QR Type Tabs
  elements.tabs.forEach(tab => {

    tab.addEventListener('click', () => {

      elements.tabs.forEach(t => {
        t.classList.remove('active');
        t.classList.add('text-slate-400');
      });

      tab.classList.add('active');
      tab.classList.remove('text-slate-400');

      state.activeType = tab.dataset.type;

      elements.payloadTypeBadge.textContent =
        badgeLabels[state.activeType] || 'QR CODE';

      elements.forms.forEach(form => {
        form.classList.add('hidden');
      });

      document
        .getElementById(`form-${state.activeType}`)
        .classList.remove('hidden');

      generateQR();
    });
  });


  // Character Counter
  elements.inputText.addEventListener('input', () => {
    elements.charCount.textContent =
      `${elements.inputText.value.length} chars`;
  });


  // Input Event Listeners
  const inputs = [
    elements.inputText,
    elements.wifiSsid,
    elements.wifiPass,
    elements.wifiEnc,
    elements.vcardFn,
    elements.vcardLn,
    elements.vcardPhone,
    elements.vcardEmail,
    elements.vcardOrg,
    elements.emailTo,
    elements.emailSub,
    elements.emailBody
  ];

  inputs.forEach(input => {

    const eventName =
      input.tagName === 'SELECT' ? 'change' : 'input';

    input.addEventListener(
      eventName,
      debounce(generateQR, 120)
    );
  });


  // Quick Theme Swatches
  elements.themeSwatches.forEach(swatch => {

    swatch.addEventListener('click', () => {

      const fg = swatch.dataset.fg;
      const bg = swatch.dataset.bg;

      state.colorDark = fg;
      state.colorLight = bg;

      elements.fgColor.value = fg;
      elements.fgHex.value = fg;

      elements.bgColor.value = bg;
      elements.bgHex.value = bg;

      elements.themeSwatches.forEach(s => {
        s.classList.remove(
          'ring-2',
          'ring-indigo-500',
          'ring-offset-2',
          'ring-offset-[#0E121B]'
        );
      });

      swatch.classList.add(
        'ring-2',
        'ring-indigo-500',
        'ring-offset-2',
        'ring-offset-[#0E121B]'
      );

      generateQR();
    });
  });


  // Foreground Color Picker
  elements.fgColor.addEventListener('input', e => {

    state.colorDark = e.target.value.toUpperCase();

    elements.fgHex.value = state.colorDark;

    generateQR();
  });


  // Foreground HEX Input
  elements.fgHex.addEventListener('input', e => {

    let val = e.target.value.trim();

    if (!val.startsWith('#')) {
      val = '#' + val;
    }

    if (/^#[0-9A-F]{6}$/i.test(val)) {

      state.colorDark = val.toUpperCase();

      elements.fgColor.value = state.colorDark;

      generateQR();
    }
  });


  // Background Color Picker
  elements.bgColor.addEventListener('input', e => {

    state.colorLight = e.target.value.toUpperCase();

    elements.bgHex.value = state.colorLight;

    generateQR();
  });


  // Background HEX Input
  elements.bgHex.addEventListener('input', e => {

    let val = e.target.value.trim();

    if (!val.startsWith('#')) {
      val = '#' + val;
    }

    if (/^#[0-9A-F]{6}$/i.test(val)) {

      state.colorLight = val.toUpperCase();

      elements.bgColor.value = state.colorLight;

      generateQR();
    }
  });


  // Error Correction
  elements.eccLevel.addEventListener('change', e => {

    state.correctLevel = e.target.value;

    generateQR();
  });


  // QR Export Size
  elements.qrSize.addEventListener('input', e => {

    state.size = parseInt(e.target.value, 10);

    elements.sizeValue.textContent =
      `${state.size} × ${state.size} px`;

    debounce(generateQR, 50)();
  });


  // Logo Upload
  elements.logoTriggerBtn.addEventListener('click', () => {
    elements.logoInput.click();
  });


  elements.logoInput.addEventListener('change', e => {

    const file = e.target.files[0];

    if (!file) return;

    // Only accept image files.
    if (!file.type.startsWith('image/')) {
      showToast('Please select a valid image file.', 'error');
      elements.logoInput.value = '';
      return;
    }

    elements.logoFileName.textContent = file.name;

    elements.removeLogoBtn.classList.remove('hidden');

    const reader = new FileReader();

    reader.onload = event => {

      const img = new Image();

      img.onload = () => {

        state.logoImg = img;

        // High error correction is recommended when using a logo.
        if (state.correctLevel !== 'H') {

          state.correctLevel = 'H';

          elements.eccLevel.value = 'H';
        }

        generateQR();

        showToast('Logo added to QR center');
      };

      img.onerror = () => {
        showToast('Unable to load this image.', 'error');
      };

      img.src = event.target.result;
    };

    reader.onerror = () => {
      showToast('Unable to read this image.', 'error');
    };

    reader.readAsDataURL(file);
  });


  // Remove Logo
  elements.removeLogoBtn.addEventListener('click', () => {

    state.logoImg = null;

    elements.logoInput.value = '';

    elements.logoFileName.textContent = 'Add Center Logo';

    elements.removeLogoBtn.classList.add('hidden');

    generateQR();

    showToast('Logo removed');
  });


  // Export and Utility Actions
  elements.downloadPngBtn.addEventListener('click', downloadPNG);

  elements.downloadSvgBtn.addEventListener('click', downloadSVG);

  elements.copyBtn.addEventListener('click', copyToClipboard);

  elements.clearAllBtn.addEventListener('click', resetForm);

  elements.clearHistoryBtn.addEventListener('click', clearHistory);
}


// Build QR Data String
function getPayload() {

  switch (state.activeType) {

    case 'text':
      return elements.inputText.value.trim() || 'https://example.com';


    case 'wifi': {

      const ssid = elements.wifiSsid.value.trim();

      if (!ssid) return '';

      const pass = elements.wifiPass.value;
      const enc = elements.wifiEnc.value;

      return `WIFI:S:${ssid};T:${enc};P:${pass};;`;
    }


    case 'vcard': {

      const fn = elements.vcardFn.value.trim();
      const ln = elements.vcardLn.value.trim();

      if (!fn && !ln) return '';

      const phone = elements.vcardPhone.value.trim();
      const email = elements.vcardEmail.value.trim();
      const org = elements.vcardOrg.value.trim();

      return `BEGIN:VCARD
VERSION:3.0
N:${ln};${fn};;;
FN:${fn} ${ln}
ORG:${org}
TEL:${phone}
EMAIL:${email}
END:VCARD`;
    }


    case 'email': {

      const to = elements.emailTo.value.trim();

      if (!to) return '';

      const sub = encodeURIComponent(elements.emailSub.value.trim());
      const body = encodeURIComponent(elements.emailBody.value.trim());

      return `mailto:${to}?subject=${sub}&body=${body}`;
    }


    default:
      return '';
  }
}


// Build QR Matrix
function buildQrMatrix(payload, level) {

  if (typeof window.qrcode !== 'function') {
    throw new Error('QR library not loaded');
  }

  const qr = window.qrcode(0, level);

  qr.addData(payload);

  qr.make();

  return qr;
}


// Generate QR Code
function generateQR() {

  const payload = getPayload();

  if (!payload) {

    elements.emptyState.classList.remove('hidden');

    return;
  }

  elements.emptyState.classList.add('hidden');

  try {

    const qr = buildQrMatrix(payload, state.correctLevel);

    const moduleCount = qr.getModuleCount();

    const canvas = elements.qrCanvas;

    const ctx = canvas.getContext('2d');

    const size = state.size;

    canvas.width = size;
    canvas.height = size;

    // Match outer frame background to the selected QR background.
    if (elements.qrFrame) {
      elements.qrFrame.style.backgroundColor = state.colorLight;
    }

    // Draw the background.
    ctx.fillStyle = state.colorLight;

    ctx.fillRect(0, 0, size, size);

    // Calculate QR quiet zone.
    const quietZone = 2;

    const totalCells = moduleCount + quietZone * 2;

    const cellSize = size / totalCells;

    // Draw QR modules.
    ctx.fillStyle = state.colorDark;

    for (let row = 0; row < moduleCount; row++) {

      for (let col = 0; col < moduleCount; col++) {

        if (qr.isDark(row, col)) {

          const x = Math.floor((col + quietZone) * cellSize);
          const y = Math.floor((row + quietZone) * cellSize);

          const w = Math.ceil(cellSize);
          const h = Math.ceil(cellSize);

          ctx.fillRect(x, y, w, h);
        }
      }
    }


    // Draw Center Logo
    if (state.logoImg) {

      const logoSize = size * 0.22;

      const center = (size - logoSize) / 2;

      const pad = Math.max(6, size * 0.018);

      ctx.fillStyle = state.colorLight;

      ctx.fillRect(
        center - pad,
        center - pad,
        logoSize + pad * 2,
        logoSize + pad * 2
      );

      ctx.drawImage(
        state.logoImg,
        center,
        center,
        logoSize,
        logoSize
      );
    }

  } catch (err) {

    console.error('QR generation failed:', err);

    showToast(
      'Check your internet connection or reload the QR library.',
      'error'
    );
  }
}


// Save Current Text or Link to History
// Sensitive Wi-Fi passwords and contact/email details are not stored.
function saveCurrentTextToHistory() {

  if (state.activeType !== 'text') return;

  const data = elements.inputText.value.trim();

  if (!data) return;

  saveToHistory(data);
}


// Save to History
function saveToHistory(data) {

  if (!data) return;

  const existingItem = state.history.find(
    item => item.data === data
  );

  if (existingItem) {

    state.history = [
      existingItem,
      ...state.history.filter(item => item.data !== data)
    ];

  } else {

    state.history.unshift({
      id: Date.now(),
      data,
      type: 'text',
      time: new Date().toLocaleTimeString([], {
        hour: '2-digit',
        minute: '2-digit'
      })
    });
  }

  // Keep only the latest eight entries.
  state.history = state.history.slice(0, 8);

  persistHistory();

  renderHistory();
}


// Render History
function renderHistory() {

  const container = elements.historyContainer;

  container.innerHTML = '';

  if (state.history.length === 0) {

    container.innerHTML = `
      <div class="text-center py-6 px-3 rounded-2xl border border-dashed border-white/[0.06]">
        <p class="text-xs text-slate-500">Your generated QR codes will appear here</p>
      </div>
    `;

    return;
  }


  const icons = {
    text: 'fa-link',
    wifi: 'fa-wifi',
    vcard: 'fa-address-card',
    email: 'fa-envelope'
  };


  state.history.forEach(item => {

    const el = document.createElement('div');

    el.className = 'flex items-center justify-between p-2.5 rounded-xl bg-black/30 hover:bg-white/[0.04] border border-white/[0.05] hover:border-white/[0.1] transition text-xs group cursor-pointer';

    const displayText =
      item.data.length > 32
        ? item.data.substring(0, 29) + '...'
        : item.data;

    el.innerHTML = `
      <div class="flex items-center gap-2.5 min-w-0">
        <div class="w-7 h-7 rounded-lg bg-indigo-500/10 border border-indigo-500/20 flex items-center justify-center shrink-0">
          <i class="fa-solid ${icons[item.type] || 'fa-qrcode'} text-indigo-400 text-[11px]"></i>
        </div>

        <span class="text-slate-300 font-mono text-[11px] truncate">
          ${escapeHtml(displayText)}
        </span>
      </div>

      <div class="flex items-center gap-2 shrink-0 ml-2">
        <span class="text-[10px] text-slate-500">${item.time}</span>

        <button
          class="delete-history-btn w-6 h-6 rounded-lg flex items-center justify-center text-slate-500 hover:text-rose-400 hover:bg-rose-500/10 opacity-100 sm:opacity-0 sm:group-hover:opacity-100 transition"
          data-id="${item.id}"
          title="Remove"
        >
          <i class="fa-solid fa-xmark text-xs"></i>
        </button>
      </div>
    `;


    // Restore History Item
    el.addEventListener('click', e => {

      if (e.target.closest('.delete-history-btn')) return;

      elements.inputText.value = item.data;

      elements.charCount.textContent =
        `${item.data.length} chars`;

      elements.tabs[0].click();

      showToast('Restored from history');
    });


    // Delete History Item
    el.querySelector('.delete-history-btn').addEventListener('click', e => {

      e.stopPropagation();

      state.history = state.history.filter(
        historyItem => historyItem.id !== item.id
      );

      persistHistory();

      renderHistory();
    });


    container.appendChild(el);
  });
}


// Clear History
function clearHistory() {

  state.history = [];

  try {

    localStorage.removeItem('qr_studio_history');

  } catch (error) {

    console.warn('QR Studio history could not be cleared:', error);
  }

  renderHistory();

  showToast('History cleared');
}


// Download PNG
function downloadPNG() {

  const canvas = elements.qrCanvas;

  if (!canvas) return;

  try {

    saveCurrentTextToHistory();

    const link = document.createElement('a');

    link.download = `qr-studio-${Date.now()}.png`;

    link.href = canvas.toDataURL('image/png');

    document.body.appendChild(link);

    link.click();

    document.body.removeChild(link);

    showToast('High-res PNG downloaded');

  } catch (error) {

    console.error('PNG export failed:', error);

    showToast('Unable to download PNG.', 'error');
  }
}


// Download SVG
function downloadSVG() {

  const payload = getPayload();

  if (!payload) return;

  try {

    const qr = buildQrMatrix(payload, state.correctLevel);

    const moduleCount = qr.getModuleCount();

    const quietZone = 2;

    const totalCells = moduleCount + quietZone * 2;

    const svgSize = state.size;

    const cellSize = svgSize / totalCells;

    let rects = '';

    for (let row = 0; row < moduleCount; row++) {

      for (let col = 0; col < moduleCount; col++) {

        if (qr.isDark(row, col)) {

          const x = ((col + quietZone) * cellSize).toFixed(2);

          const y = ((row + quietZone) * cellSize).toFixed(2);

          const s = (cellSize + 0.05).toFixed(2);

          rects += `<rect x="${x}" y="${y}" width="${s}" height="${s}" fill="${state.colorDark}"/>`;
        }
      }
    }


    const svgContent = `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" width="${svgSize}" height="${svgSize}" viewBox="0 0 ${svgSize} ${svgSize}">
  <rect width="100%" height="100%" fill="${state.colorLight}"/>
  ${rects}
</svg>`;


    saveCurrentTextToHistory();

    const blob = new Blob(
      [svgContent],
      { type: 'image/svg+xml;charset=utf-8' }
    );

    const url = URL.createObjectURL(blob);

    const link = document.createElement('a');

    link.download = `qr-studio-${Date.now()}.svg`;

    link.href = url;

    document.body.appendChild(link);

    link.click();

    document.body.removeChild(link);

    setTimeout(() => {
      URL.revokeObjectURL(url);
    }, 1000);

    showToast('True vector SVG exported');

  } catch (error) {

    console.error('SVG export failed:', error);

    showToast('Unable to export SVG.', 'error');
  }
}


// Copy QR Image to Clipboard
async function copyToClipboard() {

  try {

    if (
      !navigator.clipboard ||
      typeof ClipboardItem === 'undefined'
    ) {
      throw new Error('Clipboard image support is unavailable');
    }


    const blob = await new Promise((resolve, reject) => {

      elements.qrCanvas.toBlob(result => {

        if (result) {
          resolve(result);
        } else {
          reject(new Error('Could not create the QR image'));
        }

      }, 'image/png');
    });


    await navigator.clipboard.write([
      new ClipboardItem({
        'image/png': blob
      })
    ]);


    saveCurrentTextToHistory();

    showToast('Copied QR image to clipboard');

  } catch (error) {

    console.error('Clipboard copy failed:', error);

    showToast(
      'Use Download PNG if copying is unavailable.',
      'error'
    );
  }
}


// Reset Studio
function resetForm() {

  // Clear all text fields.
  elements.inputText.value = '';
  elements.charCount.textContent = '0 chars';

  elements.wifiSsid.value = '';
  elements.wifiPass.value = '';

  elements.vcardFn.value = '';
  elements.vcardLn.value = '';
  elements.vcardPhone.value = '';
  elements.vcardEmail.value = '';
  elements.vcardOrg.value = '';

  elements.emailTo.value = '';
  elements.emailSub.value = '';
  elements.emailBody.value = '';


  // Return to the Text / URL tab.
  state.activeType = 'text';

  elements.tabs.forEach((tab, index) => {

    tab.classList.toggle('active', index === 0);

    tab.classList.toggle('text-slate-400', index !== 0);
  });

  elements.forms.forEach(form => {
    form.classList.add('hidden');
  });

  document
    .getElementById('form-text')
    .classList.remove('hidden');

  elements.payloadTypeBadge.textContent = 'URL / TEXT';


  // Remove Logo.
  state.logoImg = null;

  elements.logoInput.value = '';

  elements.logoFileName.textContent = 'Add Center Logo';

  elements.removeLogoBtn.classList.add('hidden');


  // Reset Colors.
  state.colorDark = '#090D16';
  state.colorLight = '#FFFFFF';

  elements.fgColor.value = '#090D16';
  elements.fgHex.value = '#090D16';

  elements.bgColor.value = '#FFFFFF';
  elements.bgHex.value = '#FFFFFF';


  // Reset QR Settings.
  state.correctLevel = 'H';
  state.size = 400;

  elements.eccLevel.value = 'H';

  elements.qrSize.value = '400';

  elements.sizeValue.textContent = '400 × 400 px';


  // Reset Theme Selection.
  elements.themeSwatches.forEach((swatch, index) => {

    swatch.classList.remove(
      'ring-2',
      'ring-indigo-500',
      'ring-offset-2',
      'ring-offset-[#0E121B]'
    );

    if (index === 0) {

      swatch.classList.add(
        'ring-2',
        'ring-indigo-500',
        'ring-offset-2',
        'ring-offset-[#0E121B]'
      );
    }
  });


  generateQR();

  showToast('Studio reset to defaults');
}


// Toast Notifications
let toastTimer;

function showToast(message, type = 'success') {

  clearTimeout(toastTimer);

  elements.toastMsg.textContent = message;

  elements.toastIcon.className =
    type === 'error'
      ? 'fa-solid fa-circle-exclamation text-rose-400 text-sm'
      : 'fa-solid fa-circle-check text-emerald-400 text-sm';

  elements.toast.classList.remove(
    'translate-y-24',
    'opacity-0'
  );

  toastTimer = setTimeout(() => {

    elements.toast.classList.add(
      'translate-y-24',
      'opacity-0'
    );

  }, 2400);
}


// Debounce Utility
function debounce(func, wait) {

  let timeout;

  return function executedFunction(...args) {

    clearTimeout(timeout);

    timeout = setTimeout(() => {
      func(...args);
    }, wait);
  };
}


// HTML Sanitizer
function escapeHtml(str) {

  return str
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#039;");
}
