// Content Script
console.log('Lottie Viewer Content Script active');

// Listen for messages from the injected script
window.addEventListener('message', function (event) {
  if (event.source !== window) return;
  if (event.data.type && event.data.type === 'LOTTIE_DETECTED') {
    const { url, fileType, data } = event.data;

    if (fileType === 'lottie') {
      // .lottie files are accepted directly
      chrome.runtime.sendMessage({
        action: 'fileDetected',
        url: url,
        fileType: 'lottie',
      });
      chrome.runtime.sendMessage({
        action: 'log',
        message: `Content Script: Detected .lottie: ${url}`,
        type: 'info',
      });
    } else if (fileType === 'json') {
      // Validate Lottie JSON structure
      if (isLottieJSON(data)) {
        chrome.runtime.sendMessage({
          action: 'fileDetected',
          url: url,
          fileType: 'json',
          data: data,
        });
        chrome.runtime.sendMessage({
          action: 'log',
          message: `Content Script: Detected JSON lottie: ${url}`,
          type: 'info',
        });
      }
    }
  }
});

function isLottieJSON(json) {
  // Basic validation for Lottie structure
  return (
    json &&
    (json.v || json.version) && // version
    (json.layers || json.assets)
  ); // layers or assets
}

function isLottieUrl(url) {
  try {
    const urlObj = new URL(url, window.location.href);
    const pathname = urlObj.pathname;
    const ext = pathname.split('.').pop().toLowerCase();

    if (ext === 'lottie') return 'lottie';
    if (ext === 'json') return 'json';

    // Heuristic for Lottie URLs (like CloudFront/IconScout)
    // Example: .../file.json?token=...
    if (url.includes('lottie') && url.includes('json')) return 'json';

    return null;
  } catch (e) {
    return null;
  }
}

function scanDOM() {
  // console.log('Scanning DOM for Lottie files...');
  const elements = document.querySelectorAll('*');
  const urls = new Set();

  const attributesToCheck = [
    'src',
    'data-src',
    'data-animation-path',
    'data-url',
    'href',
    'value', // Sometimes used in hidden inputs
  ];

  elements.forEach((el) => {
    attributesToCheck.forEach((attr) => {
      const val = el.getAttribute(attr);
      if (val) {
        if (isLottieUrl(val)) {
          urls.add(val);
        }
      }
    });
  });

  urls.forEach((url) => {
    try {
      const absoluteUrl = new URL(url, window.location.href).href;
      const type = isLottieUrl(absoluteUrl);

      if (type) {
        chrome.runtime.sendMessage({
          action: 'fileDetected',
          url: absoluteUrl,
          fileType: type,
        });
      }
    } catch (e) {
      // Ignore invalid URLs
    }
  });
}

// Run scan immediately
scanDOM();

// Run scan when window loads (if not already loaded)
if (document.readyState !== 'complete') {
  window.addEventListener('load', scanDOM);
}

// Optional: Observe DOM changes to detect new Lottie files
const observer = new MutationObserver((mutations) => {
  let shouldScan = false;
  mutations.forEach((mutation) => {
    if (mutation.addedNodes.length > 0) {
      shouldScan = true;
    }
  });
  if (shouldScan) {
    // Debounce could be added here
    scanDOM();
  }
});

observer.observe(document.body, {
  childList: true,
  subtree: true,
});
