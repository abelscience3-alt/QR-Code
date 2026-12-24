// Application State
const state = {
  activeType: 'text',
  colorDark: '#090D16',
  colorLight: '#FFFFFF',
  size: 400,
  correctLevel: 'H',
  logoImg: null,
  history: JSON.parse(localStorage.getItem('qr_studio_history') || '[]')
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

// Initialize App
document.addEventListener('DOMContentLoaded', () => {
  setupEventListeners();
  renderHistory();
  generateQR();
});

function setupEventListeners() {
  const badgeLabels = {
    text: 'URL / TEXT',
    wifi: 'WI-FI NETWORK',
    vcard: 'CONTACT CARD',
    email: 'EMAIL MESSAGE'
  };

  elements.tabs.forEach(tab => {
    tab.addEventListener('click', () => {
      elements.tabs.forEach(t => {
        t.classList.remove('active');
        t.classList.add('text-slate-400');
      });
      tab.classList.add('active');
      tab.classList.remove('text-slate-400');

      state.activeType = tab.dataset.type;
      elements.payloadTypeBadge.textContent = badgeLabels[state.activeType] || 'QR CODE';

      elements.forms.forEach(form => form.classList.add('hidden'));
      document.getElementById(`form-${state.activeType}`).classList.remove('hidden');

      generateQR();
    });
  });

  elements.inputText.addEventListener('input', () => {
    elements.charCount.textContent = `${elements.inputText.value.length} chars`;
  });

  const inputs = [
    elements.inputText, elements.wifiSsid, elements.wifiPass, elements.wifiEnc,
    elements.vcardFn, elements.vcardLn, elements.vcardPhone, elements.vcardEmail, elements.vcardOrg,
    elements.emailTo, elements.emailSub, elements.emailBody
  ];

  inputs.forEach(input => {
    input.addEventListener('input', debounce(generateQR, 150));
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

      elements.themeSwatches.forEach(s => s.classList.remove('ring-2', 'ring-indigo-500', 'ring-offset-2', 'ring-offset-[#0E121B]'));
      swatch.classList.add('ring-2', 'ring-indigo-500', 'ring-offset-2', 'ring-offset-[#0E121B]');

      generateQR();
    });
  });

  // Foreground Color Sync
  elements.fgColor.addEventListener('input', (e) => {
    state.colorDark = e.target.value.toUpperCase();
    elements.fgHex.value = state.colorDark;
    generateQR();
  });

  elements.fgHex.addEventListener('input', (e) => {
    let val = e.target.value.trim();
    if (!val.startsWith('#')) val = '#' + val;
    if (/^#[0-9A-F]{6}$/i.test(val)) {
      state.colorDark = val.toUpperCase();
      elements.fgColor.value = state.colorDark;
      generateQR();
    }
  });

  // Background Color Sync
  elements.bgColor.addEventListener('input', (e) => {
    state.colorLight = e.target.value.toUpperCase();
    elements.bgHex.value = state.colorLight;
    generateQR();
  });

  elements.bgHex.addEventListener('input', (e) => {
    let val = e.target.value.trim();
    if (!val.startsWith('#')) val = '#' + val;
    if (/^#[0-9A-F]{6}$/i.test(val)) {
      state.colorLight = val.toUpperCase();
      elements.bgColor.value = state.colorLight;
      generateQR();
    }
  });

  // Error Correction & Size
  elements.eccLevel.addEventListener('change', (e) => {
    state.correctLevel = e.target.value;
    generateQR();
  });

  elements.qrSize.addEventListener('input', (e) => {
    state.size = parseInt(e.target.value, 10);
    elements.sizeValue.textContent = `${state.size} × ${state.size} px`;
    debounce(generateQR, 60)();
  });

  // Logo Upload & Removal
  elements.logoTriggerBtn.addEventListener('click', () => elements.logoInput.click());

  elements.logoInput.addEventListener('change', (e) => {
    const file = e.target.files[0];
    if (!file) return;

    elements.logoFileName.textContent = file.name;
    elements.removeLogoBtn.classList.remove('hidden');

    const reader = new FileReader();
    reader.onload = (event) => {
      const img = new Image();
      img.onload = () => {
        state.logoImg = img;
        if (state.correctLevel !== 'H') {
          state.correctLevel = 'H';
          elements.eccLevel.value = 'H';
        }
        generateQR();
        showToast('Logo added to QR center');
      };
      img.src = event.target.result;
    };
    reader.readAsDataURL(file);
  });

  elements.removeLogoBtn.addEventListener('click', () => {
    state.logoImg = null;
    elements.logoInput.value = '';
    elements.logoFileName.textContent = 'Add Center Logo';
    elements.removeLogoBtn.classList.add('hidden');
    generateQR();
    showToast('Logo removed');
  });

  // Export & Utility Actions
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
      return `BEGIN:VCARD\nVERSION:3.0\nN:${ln};${fn};;;\nFN:${fn} ${ln}\nORG:${org}\nTEL:${phone}\nEMAIL:${email}\nEND:VCARD`;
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

// Synchronous, Direct-to-Canvas QR Renderer (100% Mobile & Desktop Compatible)
function generateQR() {
  const payload = getPayload();

  if (!payload) {
    elements.emptyState.classList.remove('hidden');
    return;
  }
  elements.emptyState.classList.add('hidden');

  const canvas = elements.qrCanvas;

  // Render synchronously directly onto the visible canvas using QRious
  new QRious({
    element: canvas,
    value: payload,
    size: state.size,
    background: state.colorLight,
    backgroundAlpha: 1.0,
    foreground: state.colorDark,
    foregroundAlpha: 1.0,
    level: state.correctLevel,
    padding: Math.round(state.size * 0.04)
  });

  // Overlay Center Logo if uploaded
  if (state.logoImg) {
    const ctx = canvas.getContext('2d');
    const logoSize = state.size * 0.22;
    const center = (state.size - logoSize) / 2;
    const pad = Math.max(6, state.size * 0.018);

    ctx.fillStyle = state.colorLight;
    ctx.fillRect(center - pad, center - pad, logoSize + pad * 2, logoSize + pad * 2);
    ctx.drawImage(state.logoImg, center, center, logoSize, logoSize);
  }

  // Save non-default entries to history
  if (payload !== 'https://example.com') {
    saveToHistory(payload, state.activeType);
  }
}

// Export PNG
function downloadPNG() {
  const canvas = elements.qrCanvas;
  if (!canvas) return;

  const link = document.createElement('a');
  link.download = `qr-studio-${Date.now()}.png`;
  link.href = canvas.toDataURL('image/png');
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  showToast('High-res PNG downloaded');
}

// Export SVG
function downloadSVG() {
  const payload = getPayload();
  if (!payload) return;

  const svgSize = state.size;
  const svgContent = `
    <svg xmlns="http://www.w3.org/2000/svg" width="${svgSize}" height="${svgSize}" viewBox="0 0 ${svgSize} ${svgSize}">
      <rect width="100%" height="100%" fill="${state.colorLight}"/>
      <image href="${elements.qrCanvas.toDataURL('image/png')}" width="${svgSize}" height="${svgSize}" />
    </svg>
  `.trim();

  const blob = new Blob([svgContent], { type: 'image/svg+xml;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.download = `qr-studio-${Date.now()}.svg`;
  link.href = url;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
  showToast('SVG vector exported');
}

// Copy Image to Clipboard
async function copyToClipboard() {
  try {
    elements.qrCanvas.toBlob(async (blob) => {
      if (!blob) return;
      const item = new ClipboardItem({ 'image/png': blob });
      await navigator.clipboard.write([item]);
      showToast('Copied QR image to clipboard');
    });
  } catch (err) {
    showToast('Use Download PNG on this browser', 'error');
  }
}

// History Persistence
function saveToHistory(data, type) {
  if (!data) return;
  if (state.history.length > 0 && state.history[0].data === data) return;

  const newItem = {
    id: Date.now(),
    data,
    type,
    time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
  };

  state.history.unshift(newItem);
  if (state.history.length > 8) state.history.pop();

  localStorage.setItem('qr_studio_history', JSON.stringify(state.history));
  renderHistory();
}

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

  state.history.forEach((item) => {
    const el = document.createElement('div');
    el.className = 'flex items-center justify-between p-2.5 rounded-xl bg-black/30 hover:bg-white/[0.04] border border-white/[0.05] hover:border-white/[0.1] transition text-xs group cursor-pointer';

    const displayText = item.data.length > 32 ? item.data.substring(0, 29) + '...' : item.data;

    el.innerHTML = `
      <div class="flex items-center gap-2.5 min-w-0">
        <div class="w-7 h-7 rounded-lg bg-indigo-500/10 border border-indigo-500/20 flex items-center justify-center shrink-0">
          <i class="fa-solid ${icons[item.type] || 'fa-qrcode'} text-indigo-400 text-[11px]"></i>
        </div>
        <span class="text-slate-300 font-mono text-[11px] truncate">${escapeHtml(displayText)}</span>
      </div>
      <div class="flex items-center gap-2 shrink-0 ml-2">
        <span class="text-[10px] text-slate-500">${item.time}</span>
        <button class="delete-history-btn w-6 h-6 rounded-lg flex items-center justify-center text-slate-500 hover:text-rose-400 hover:bg-rose-500/10 opacity-100 sm:opacity-0 sm:group-hover:opacity-100 transition" data-id="${item.id}" title="Remove">
          <i class="fa-solid fa-xmark text-xs"></i>
        </button>
      </div>
    `;

    el.addEventListener('click', (e) => {
      if (e.target.closest('.delete-history-btn')) return;
      elements.inputText.value = item.data;
      elements.charCount.textContent = `${item.data.length} chars`;
      elements.tabs[0].click();
      showToast('Restored from history');
    });

    el.querySelector('.delete-history-btn').addEventListener('click', (e) => {
      e.stopPropagation();
      state.history = state.history.filter(h => h.id !== item.id);
      localStorage.setItem('qr_studio_history', JSON.stringify(state.history));
      renderHistory();
    });

    container.appendChild(el);
  });
}

function clearHistory() {
  state.history = [];
  localStorage.removeItem('qr_studio_history');
  renderHistory();
  showToast('History cleared');
}

// Reset Studio
function resetForm() {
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

  state.logoImg = null;
  elements.logoInput.value = '';
  elements.logoFileName.textContent = 'Add Center Logo';
  elements.removeLogoBtn.classList.add('hidden');

  state.colorDark = '#090D16';
  state.colorLight = '#FFFFFF';
  elements.fgColor.value = '#090D16';
  elements.fgHex.value = '#090D16';
  elements.bgColor.value = '#FFFFFF';
  elements.bgHex.value = '#FFFFFF';

  generateQR();
  showToast('Studio reset to defaults');
}

// Toast Feedback
let toastTimer;
function showToast(message, type = 'success') {
  clearTimeout(toastTimer);
  elements.toastMsg.textContent = message;
  elements.toastIcon.className = type === 'error'
    ? 'fa-solid fa-circle-exclamation text-rose-400 text-sm'
    : 'fa-solid fa-circle-check text-emerald-400 text-sm';

  elements.toast.classList.remove('translate-y-24', 'opacity-0');
  toastTimer = setTimeout(() => {
    elements.toast.classList.add('translate-y-24', 'opacity-0');
  }, 2400);
}

// Debounce Utility
function debounce(func, wait) {
  let timeout;
  return function executedFunction(...args) {
    clearTimeout(timeout);
    timeout = setTimeout(() => func(...args), wait);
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