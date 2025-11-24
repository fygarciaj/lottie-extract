console.log('Sidebar script loaded');

// Sidebar Script
let animations = [];

async function getCurrentTabId() {
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  return tab?.id;
}

async function loadFiles() {
  const tabId = await getCurrentTabId();
  if (!tabId) return;

  const key = `tab_${tabId}`;
  const result = await chrome.storage.local.get(key);
  const files = result[key] || [];

  renderList(files);
  loadNetworkLog(tabId);
}

async function loadNetworkLog(tabId) {
  const key = `debug_network_${tabId}`;
  const result = await chrome.storage.local.get(key);
  const logs = result[key] || [];
  renderNetworkLog(logs);
}

function renderNetworkLog(logs) {
  const container = document.getElementById('network-log-list');
  if (!container) return;

  container.innerHTML = '';

  // Show newest first
  [...logs].reverse().forEach((log) => {
    const item = document.createElement('div');
    item.className = 'network-item';

    const statusClass = log.status || 'ignored';

    item.innerHTML = `
      <span class="network-status ${statusClass}">${statusClass}</span>
      <span class="network-url" title="${log.url}">${log.url}</span>
    `;

    container.appendChild(item);
  });
}

function renderList(files) {
  const listContainer = document.getElementById('lottie-list');
  const countContainer = document.getElementById('file-count');

  // Clean up old animations
  animations.forEach((anim) => anim.destroy());
  animations = [];

  listContainer.innerHTML = '';

  if (files.length === 0) {
    countContainer.textContent = '';
    listContainer.innerHTML =
      '<p class="empty-state">No lottie files detected yet.</p>';
    return;
  }

  countContainer.textContent = `Found ${files.length} files`;

  files.forEach((file) => {
    const card = document.createElement('div');
    card.className = 'lottie-card';

    const header = document.createElement('div');
    header.className = 'card-header';
    header.innerHTML = `
      <span class="file-name" title="${file.fileName}">${file.fileName}</span>
      <span class="file-type">${file.url.endsWith('.lottie') ? 'LOTTIE' : 'JSON'}</span>
    `;
    card.appendChild(header);

    const animContainer = document.createElement('div');
    animContainer.className = 'lottie-preview';
    card.appendChild(animContainer);

    const controls = document.createElement('div');
    controls.className = 'card-controls';

    const downloadBtn = document.createElement('button');
    downloadBtn.textContent = 'Download';
    downloadBtn.className = 'btn primary small';
    downloadBtn.onclick = () => downloadJSON(file);
    controls.appendChild(downloadBtn);

    card.appendChild(controls);
    listContainer.appendChild(card);

    // Load animation
    try {
      let animationData = file.data;
      if (typeof animationData === 'string') {
        try {
          animationData = JSON.parse(animationData);
        } catch (e) {
          console.error('Failed to parse animation data string', e);
        }
      }

      const anim = lottie.loadAnimation({
        container: animContainer,
        renderer: 'svg',
        loop: true,
        autoplay: true,
        animationData: animationData,
      });
      animations.push(anim);
    } catch (e) {
      animContainer.innerHTML = '<p class="error">Error loading</p>';
      console.error(e);
    }
  });
}

function downloadJSON(file) {
  const blob = new Blob([JSON.stringify(file.data, null, 2)], {
    type: 'application/json',
  });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = file.fileName.endsWith('.json')
    ? file.fileName
    : file.fileName + '.json';
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

// Initial load
loadFiles();

// Listen for storage changes
chrome.storage.onChanged.addListener((changes, area) => {
  if (area === 'local') {
    // Check if context is valid before calling API
    if (!chrome.runtime?.id) return;

    getCurrentTabId()
      .then((tabId) => {
        if (changes[`tab_${tabId}`]) {
          loadFiles();
        }
        if (changes[`debug_network_${tabId}`]) {
          loadNetworkLog(tabId);
        }
      })
      .catch(() => {
        // Ignore context invalidated errors
      });
  }
});

// Listen for tab activation changes (user switches tabs)
chrome.tabs.onActivated.addListener(() => {
  loadFiles();
});

// Debug Logging
function addLog(message, type = 'log') {
  const logContainer = document.getElementById('debug-log');
  if (!logContainer) return;

  const entry = document.createElement('div');
  entry.className = `log-entry ${type}`;

  const timestamp = new Date().toLocaleTimeString();
  entry.innerHTML = `<span class="timestamp">[${timestamp}]</span> ${message}`;

  logContainer.appendChild(entry);
  logContainer.scrollTop = logContainer.scrollHeight;
}

chrome.runtime.onMessage.addListener((request) => {
  if (request.action === 'log') {
    addLog(request.message, request.type);
  }
});
