// script.js

// State Management
const state = {
  activeType: 'text',
  colorDark: '#000000',
  colorLight: '#ffffff',
  size: 300,
  correctLevel: 'H',
  logoImg: null,
  history: JSON.parse(localStorage.getItem('qr_history') || '[]')
};

// DOM Element References
const elements = {
  tabs: document.querySelectorAll('#type-tabs button'),
  forms: document.querySelectorAll('.input-form'),
  inputText: document.getElementById('input-text'),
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
  eccLevel: document.getElementById('ecc-level'),
  qrSize: document.getElementById('qr-size'),
  sizeValue: document.getElementById('size-value'),
  logoInput: document.getElementById('logo-input'),
  logoFileName: document.getElementById('logo-file-name'),
  qrCanvas: document.getElementById('qr-canvas'),
  hiddenQr: document.getElementById('qrcode-hidden'),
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

// QRCode Generator Instance Helper
let qrcodeInstance = null;

// Initialization
document.addEventListener('DOMContentLoaded', () => {
  setupEventListeners();
  renderHistory();
  generateQR();
});

// Setup All Event Listeners
function setupEventListeners() {
  // Tab Switcher
  elements.tabs.forEach(tab => {
    tab.addEventListener('click', () => {
      elements.tabs.forEach(t => {
        t.classList.remove('active');
        t.classList.add('text-slate-400');
      });
      tab.classList.add('active');
      tab.classList.remove('text-slate-400');

      state.activeType = tab.dataset.type;
      elements.forms.forEach(form => form.classList.add('hidden'));
      document.getElementById(`form-${state.activeType}`).classList.remove('hidden');

      generateQR();
    });
  });

  // Input Listeners for real-time generation
  const inputs = [
    elements.inputText, elements.wifiSsid, elements.wifiPass, elements.wifiEnc,
    elements.vcardFn, elements.vcardLn, elements.vcardPhone, elements.vcardEmail, elements.vcardOrg,
    elements.emailTo, elements.emailSub, elements.emailBody
  ];

  inputs.forEach(input => {
    input.addEventListener('input', debounce(generateQR, 200));
  });

  // Style Customization Listeners
  elements.fgColor.addEventListener('input', (e) => {
    state.colorDark = e.target.value;
    elements.fgHex.value = e.target.value;
    generateQR();
  });

  elements.fgHex.addEventListener('input', (e) => {
    if (/^#[0-9A-F]{6}$/i.test(e.target.value)) {
      state.colorDark = e.target.value;
      elements.fgColor.value = e.target.value;
      generateQR();
    }
  });

  elements.bgColor.addEventListener('input', (e) => {
    state.colorLight = e.target.value;
    elements.bgHex.value = e.target.value;
    generateQR();
  });

  elements.bgHex.addEventListener('input', (e) => {
    if (/^#[0-9A-F]{6}$/i.test(e.target.value)) {
      state.colorLight = e.target.value;
      elements.bgColor.value = e.target.value;
      generateQR();
    }
  });

  elements.eccLevel.addEventListener('change', (e) => {
    state.correctLevel = e.target.value;
    generateQR();
  });

  elements.qrSize.addEventListener('input', (e) => {
    state.size = parseInt(e.target.value);
    elements.sizeValue.textContent = `${state.size} x ${state.size} px`;
    debounce(generateQR, 100)();
  });

  // Logo Overlay Listener
  elements.logoInput.addEventListener('change', (e) => {
    const file = e.target.files[0];
    if (file) {
      elements.logoFileName.textContent = file.name;
      const reader = new FileReader();
      reader.onload = (event) => {
        const img = new Image();
        img.onload = () => {
          state.logoImg = img;
          generateQR();
        };
        img.src = event.target.result;
      };
      reader.readAsDataURL(file);
    }
  });

  // Button Actions
  elements.downloadPngBtn.addEventListener('click', downloadPNG);
  elements.downloadSvgBtn.addEventListener('click', downloadSVG);
  elements.copyBtn.addEventListener('click', copyToClipboard);
  elements.clearAllBtn.addEventListener('click', resetForm);
  elements.clearHistoryBtn.addEventListener('click', clearHistory);
}

// Compute QR Payload string based on active tab
function getPayload() {
  switch (state.activeType) {
    case 'text':
      return elements.inputText.value.trim() || 'https://example.com';
    case 'wifi':
      const ssid = elements.wifiSsid.value.trim();
      if (!ssid) return '';
      const pass = elements.wifiPass.value;
      const enc = elements.wifiEnc.value;
      return `WIFI:S:${ssid};T:${enc};P:${pass};;`;
    case 'vcard':
      const fn = elements.vcardFn.value.trim();
      const ln = elements.vcardLn.value.trim();
      if (!fn && !ln) return '';
      const phone = elements.vcardPhone.value.trim();
      const email = elements.vcardEmail.value.trim();
      const org = elements.vcardOrg.value.trim();
      return `BEGIN:VCARD\nVERSION:3.0\nN:${ln};${fn};;;\nFN:${fn} ${ln}\nORG:${org}\nTEL:${phone}\nEMAIL:${email}\nEND:VCARD`;
    case 'email':
      const to = elements.emailTo.value.trim();
      if (!to) return '';
      const sub = encodeURIComponent(elements.emailSub.value.trim());
      const body = encodeURIComponent(elements.emailBody.value.trim());
      return `mailto:${to}?subject=${sub}&body=${body}`;
    default:
      return '';
  }
}

// Core function to generate & draw QR Code
function generateQR() {
  const payload = getPayload();

  if (!payload) {
    elements.emptyState.classList.remove('hidden');
    return;
  }
  elements.emptyState.classList.add('hidden');

  // Clear hidden element
  elements.hiddenQr.innerHTML = '';

  // Map ECC level
  const eccMap = {
    'L': QRCode.CorrectLevel.L,
    'M': QRCode.CorrectLevel.M,
    'Q': QRCode.CorrectLevel.Q,
    'H': QRCode.CorrectLevel.H
  };

  // Generate QR in DOM via QRCode.js
  qrcodeInstance = new QRCode(elements.hiddenQr, {
    text: payload,
    width: state.size,
    height: state.size,
    colorDark: state.colorDark,
    colorLight: state.colorLight,
    correctLevel: eccMap[state.correctLevel]
  });

  // Render to main interactive Canvas with custom styling and optional Logo
  setTimeout(() => {
    const rawImg = elements.hiddenQr.querySelector('img') || elements.hiddenQr.querySelector('canvas');
    if (!rawImg) return;

    const canvas = elements.qrCanvas;
    const ctx = canvas.getContext('2d');
    canvas.width = state.size;
    canvas.height = state.size;

    const drawCanvas = () => {
      // Clear and draw background
      ctx.fillStyle = state.colorLight;
      ctx.fillRect(0, 0, canvas.width, canvas.height);

      // Draw QR image
      ctx.drawImage(rawImg, 0, 0, state.size, state.size);

      // Draw Overlay Logo if present
      if (state.logoImg) {
        const logoSize = state.size * 0.22; // 22% of QR size
        const center = (state.size - logoSize) / 2;

        // Draw background badge for logo
        ctx.fillStyle = state.colorLight;
        ctx.beginPath();
        ctx.roundRect(center - 4, center - 4, logoSize + 8, logoSize + 8, 8);
        ctx.fill();

        ctx.drawImage(state.logoImg, center, center, logoSize, logoSize);
      }

      // Save into history
      saveToHistory(payload, state.activeType);
    };

    if (rawImg instanceof HTMLImageElement && !rawImg.complete) {
      rawImg.onload = drawCanvas;
    } else {
      drawCanvas();
    }
  }, 50);
}

// Download PNG Image
function downloadPNG() {
  const canvas = elements.qrCanvas;
  if (!canvas) return;

  const link = document.createElement('a');
  link.download = `qrcode_${Date.now()}.png`;
  link.href = canvas.toDataURL('image/png');
  link.click();
  showToast('QR Code PNG downloaded!');
}

// Download Vector SVG
function downloadSVG() {
  const payload = getPayload();
  if (!payload) return;

  // Simple SVG generation logic
  const svgSize = state.size;
  const svgContent = `
    <svg xmlns="http://www.w3.org/2000/svg" width="${svgSize}" height="${svgSize}" viewBox="0 0 ${svgSize} ${svgSize}">
      <rect width="100%" height="100%" fill="${state.colorLight}"/>
      <foreignObject width="100%" height="100%">
        <img xmlns="http://www.w3.org/1999/xhtml" src="${elements.qrCanvas.toDataURL()}" width="${svgSize}" height="${svgSize}" />
      </foreignObject>
    </svg>
  `;

  const blob = new Blob([svgContent], { type: 'image/svg+xml;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.download = `qrcode_${Date.now()}.svg`;
  link.href = url;
  link.click();
  URL.revokeObjectURL(url);
  showToast('SVG generated and downloaded!');
}

// Copy Image to Clipboard
async function copyToClipboard() {
  try {
    elements.qrCanvas.toBlob(async (blob) => {
      if (!blob) return;
      const item = new ClipboardItem({ 'image/png': blob });
      await navigator.clipboard.write([item]);
      showToast('QR Code copied to clipboard!');
    });
  } catch (err) {
    showToast('Failed to copy. Feature may be unsupported in this browser.', 'error');
  }
}

// Local Storage History Management
function saveToHistory(data, type) {
  if (!data) return;

  // Prevent duplicate consecutive entries
  if (state.history.length > 0 && state.history[0].data === data) return;

  const newItem = {
    id: Date.now(),
    data: data,
    type: type,
    time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
  };

  state.history.unshift(newItem);
  if (state.history.length > 10) state.history.pop(); // keep top 10

  localStorage.setItem('qr_history', JSON.stringify(state.history));
  renderHistory();
}

function renderHistory() {
  const container = elements.historyContainer;
  container.innerHTML = '';

  if (state.history.length === 0) {
    container.innerHTML = `<p class="text-xs text-slate-500 italic py-2">No history recorded yet.</p>`;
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
    el.className = 'flex items-center justify-between p-2 rounded-lg bg-slate-900/50 border border-slate-700/50 hover:border-slate-600 transition text-xs group cursor-pointer';
    
    // Label preview text truncation
    let displayText = item.data;
    if (displayText.length > 28) displayText = displayText.substring(0, 25) + '...';

    el.innerHTML = `
      <div class="flex items-center gap-2.5 truncate">
        <i class="fa-solid ${icons[item.type] || 'fa-qrcode'} text-indigo-400 text-xs"></i>
        <span class="text-slate-300 font-mono text-[11px] truncate">${escapeHtml(displayText)}</span>
      </div>
      <div class="flex items-center gap-2">
        <span class="text-[10px] text-slate-500">${item.time}</span>
        <button class="delete-history-btn text-slate-500 hover:text-rose-400 opacity-0 group-hover:opacity-100 transition px-1" data-id="${item.id}">
          <i class="fa-solid fa-xmark"></i>
        </button>
      </div>
    `;

    // Click item to load text into input
    el.addEventListener('click', (e) => {
      if (e.target.closest('.delete-history-btn')) return;
      elements.inputText.value = item.data;
      elements.tabs[0].click(); // switch to text tab
      showToast('Loaded item from history!');
    });

    // Delete single item button
    const delBtn = el.querySelector('.delete-history-btn');
    delBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      state.history = state.history.filter(h => h.id !== item.id);
      localStorage.setItem('qr_history', JSON.stringify(state.history));
      renderHistory();
    });

    container.appendChild(el);
  });
}

function clearHistory() {
  state.history = [];
  localStorage.removeItem('qr_history');
  renderHistory();
  showToast('History cleared');
}

// Reset Entire Form
function resetForm() {
  elements.inputText.value = '';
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
  elements.logoFileName.textContent = 'Upload Logo Image';
  elements.fgColor.value = '#000000';
  elements.fgHex.value = '#000000';
  elements.bgColor.value = '#ffffff';
  elements.bgHex.value = '#ffffff';
  state.colorDark = '#000000';
  state.colorLight = '#ffffff';

  generateQR();
  showToast('Reset back to defaults');
}

// Utility: Toast Notification
function showToast(message, type = 'success') {
  elements.toastMsg.textContent = message;
  if (type === 'error') {
    elements.toastIcon.className = 'fa-solid fa-circle-exclamation text-rose-400';
  } else {
    elements.toastIcon.className = 'fa-solid fa-circle-check text-emerald-400';
  }

  elements.toast.classList.remove('translate-y-20', 'opacity-0');
  setTimeout(() => {
    elements.toast.classList.add('translate-y-20', 'opacity-0');
  }, 2500);
}

// Utility: Debounce Input Events
function debounce(func, wait) {
  let timeout;
  return function executedFunction(...args) {
    const later = () => {
      clearTimeout(timeout);
      func(...args);
    };
    clearTimeout(timeout);
    timeout = setTimeout(later, wait);
  };
}

// Utility: Escape HTML for string safety
function escapeHtml(str) {
  return str.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&#039;");
}