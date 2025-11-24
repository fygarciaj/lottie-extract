// Background Service Worker

function logToSidebar(message, type = 'info') {
  // Send to sidebar if open
  chrome.runtime
    .sendMessage({
      action: 'log',
      message: typeof message === 'string' ? message : JSON.stringify(message),
      type: type,
    })
    .catch(() => {
      // Sidebar might be closed, ignore error
    });
}

try {
  // Use fflate for zip handling
  importScripts('lib/fflate.min.js');
  if (typeof fflate === 'undefined') {
    console.error('fflate is undefined after importScripts');
    logToSidebar('fflate is undefined after importScripts', 'error');
  } else {
    console.log('fflate loaded successfully');
    logToSidebar('fflate loaded successfully', 'success');
  }
} catch (e) {
  console.error('Error importing fflate:', e);
  logToSidebar(`Error importing fflate: ${e.message}`, 'error');
}

console.log('Lottie Viewer Background Service Worker running');

// Listen for messages from content script
chrome.runtime.onMessage.addListener((request, sender) => {
  if (request.action === 'fileDetected') {
    console.log('Lottie file detected:', request.url);
    logToSidebar(`File detected: ${request.url}`, 'info');
    if (sender.tab) {
      handleFile(request, sender.tab.id);
    }
  } else if (request.action === 'log') {
    // Forward logs from content script
    logToSidebar(request.message, request.type);
  }
});

function isValidLottie(json) {
  return (
    json &&
    typeof json === 'object' &&
    (json.v || json.version) &&
    (json.layers || json.assets)
  );
}

async function handleFile(request, tabId) {
  const { url, fileType, data } = request;

  try {
    let lottieData = null;

    if (fileType === 'json') {
      if (data) {
        if (isValidLottie(data)) {
          lottieData = data;
        } else {
          console.warn('Invalid Lottie JSON structure:', url);
        }
      } else {
        // If no data provided, try to fetch it
        try {
          const response = await fetch(url);
          const json = await response.json();
          if (isValidLottie(json)) {
            lottieData = json;
          }
        } catch (e) {
          console.warn('Failed to fetch JSON:', url, e);
        }
      }
    } else if (fileType === 'lottie') {
      lottieData = await processLottieFile(url);
    }

    if (lottieData) {
      await saveFile(url, lottieData, tabId);
      console.log('File saved:', url);
      logToSidebar(`File saved: ${url}`, 'success');
    }
  } catch (error) {
    console.error('Error processing file:', error);
    logToSidebar(`Error processing file: ${error.message}`, 'error');
  }
}

async function processLottieFile(url) {
  try {
    const response = await fetch(url);
    const blob = await response.blob();
    const buffer = await blob.arrayBuffer();
    const data = new Uint8Array(buffer);

    const unzipped = await new Promise((resolve, reject) => {
      fflate.unzip(data, (err, unzipped) => {
        if (err) return reject(err);
        resolve(unzipped);
      });
    });

    // Scan all files for a valid Lottie JSON
    const files = Object.keys(unzipped);
    const jsonFiles = files.filter((path) => path.endsWith('.json'));

    for (const filePath of jsonFiles) {
      try {
        const contentBytes = unzipped[filePath];
        const content = fflate.strFromU8(contentBytes);
        const json = JSON.parse(content);

        if (isValidLottie(json)) {
          return json;
        }
      } catch (err) {
        console.warn(`Failed to parse or validate JSON from ${filePath}`, err);
      }
    }

    logToSidebar(`No valid Lottie JSON found in .lottie file: ${url}`, 'error');
    return null;
  } catch (e) {
    console.error('Failed to process .lottie file', e);
    logToSidebar(`Failed to process .lottie file: ${e.message}`, 'error');
    return null;
  }
}

async function saveFile(url, data, tabId) {
  const storageKey = `tab_${tabId}`;
  const result = await chrome.storage.local.get(storageKey);
  let files = result[storageKey] || [];

  // Check if already exists
  if (!files.find((f) => f.url === url)) {
    // Determine filename
    let fileName;

    // Try to use 'nm' property from Lottie JSON
    if (data && data.nm && typeof data.nm === 'string') {
      fileName = data.nm;
      // Ensure it ends with .json for consistency
      if (!fileName.toLowerCase().endsWith('.json')) {
        fileName += '.json';
      }
    } else {
      // Clean filename from query params
      fileName = url.split('/').pop() || 'animation.json';
      if (fileName.includes('?')) {
        fileName = fileName.split('?')[0];
      }
    }

    files.push({
      url: url,
      data: data,
      timestamp: Date.now(),
      fileName: fileName,
    });
    await chrome.storage.local.set({ [storageKey]: files });
  }
}

// Clean up storage when tab is closed
chrome.tabs.onRemoved.addListener((tabId) => {
  chrome.storage.local.remove(`tab_${tabId}`);
});

// Clean up storage when tab navigates
chrome.tabs.onUpdated.addListener((tabId, changeInfo) => {
  if (changeInfo.status === 'loading') {
    chrome.storage.local.remove(`tab_${tabId}`);
    chrome.storage.local.remove(`debug_network_${tabId}`);
  }
});

// Clean up storage when tab is closed
chrome.tabs.onRemoved.addListener((tabId) => {
  chrome.storage.local.remove(`tab_${tabId}`);
  chrome.storage.local.remove(`debug_network_${tabId}`);
});

function isLottieUrl(url) {
  try {
    const urlObj = new URL(url);
    const pathname = urlObj.pathname;
    const ext = pathname.split('.').pop().toLowerCase();

    if (ext === 'lottie') return 'lottie';
    if (ext === 'json') return 'json';

    // Heuristic for Lottie URLs
    if (url.includes('lottie') && url.includes('json')) return 'json';

    return null;
  } catch (_e) {
    return null;
  }
}

async function saveNetworkLog(url, tabId, status) {
  const key = `debug_network_${tabId}`;
  const result = await chrome.storage.local.get(key);
  let logs = result[key] || [];

  // Add new log
  logs.push({
    url: url,
    status: status, // 'detected', 'ignored', 'saved'
    timestamp: Date.now(),
  });

  // Keep only last 50 requests to prevent storage overflow
  if (logs.length > 50) {
    logs = logs.slice(logs.length - 50);
  }

  await chrome.storage.local.set({ [key]: logs });
}

// Intercept network requests to detect Lottie files that might be missed by content script
chrome.webRequest.onCompleted.addListener(
  async (details) => {
    // Ignore requests from the extension itself (tabId -1)
    if (details.tabId === -1) return;

    // Only look for GET requests
    if (details.method !== 'GET') return;

    const type = isLottieUrl(details.url);
    let status = 'ignored';

    if (type === 'json') {
      // Check if we already have this file to avoid infinite loops and duplicates
      const key = `tab_${details.tabId}`;
      const result = await chrome.storage.local.get(key);
      const files = result[key] || [];

      if (!files.find((f) => f.url === details.url)) {
        console.log('Network request detected:', details.url);
        handleFile({ url: details.url, fileType: 'json' }, details.tabId);
        status = 'captured';
      } else {
        status = 'duplicate';
      }
    }

    // Log the request for debugging
    saveNetworkLog(details.url, details.tabId, status);
  },
  { urls: ['<all_urls>'] }
);
