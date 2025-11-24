// Injected Script (Main World)
(function interceptNetworkRequests() {
  const XHR = XMLHttpRequest.prototype;
  const open = XHR.open;
  const send = XHR.send;
  const originalFetch = window.fetch;

  // Helper to check extension
  function getExtension(url) {
    try {
      const urlObj = new URL(url, window.location.href);
      const pathname = urlObj.pathname;
      const parts = pathname.split('.');
      if (parts.length > 1) {
        return parts[parts.length - 1].toLowerCase();
      }
    } catch (_e) {
      return '';
    }
    return '';
  }

  // Helper to check if URL is from CloudFront/IconScout pattern
  function isLottieUrl(url) {
    const ext = getExtension(url);
    if (ext === 'lottie' || ext === 'json') return ext;

    // Fallback for specific patterns if extension is missing or obscured
    if (url.includes('lottie') && url.includes('json')) return 'json';

    return '';
  }

  // Intercept Fetch
  window.fetch = async function (...args) {
    const response = await originalFetch.apply(this, args);
    const clone = response.clone();
    const url = response.url;
    const ext = isLottieUrl(url);

    if (ext === 'lottie') {
      window.postMessage(
        { type: 'LOTTIE_DETECTED', url: url, fileType: 'lottie' },
        '*'
      );
    } else if (ext === 'json') {
      clone
        .json()
        .then((data) => {
          window.postMessage(
            { type: 'LOTTIE_DETECTED', url: url, fileType: 'json', data: data },
            '*'
          );
        })
        .catch(() => {});
    }
    return response;
  };

  // Intercept XHR
  XHR.open = function (method, url) {
    this._url = url;
    return open.apply(this, arguments);
  };

  XHR.send = function (_postData) {
    this.addEventListener('load', function () {
      const url = this._url;
      const ext = isLottieUrl(url);

      if (ext === 'lottie') {
        window.postMessage(
          { type: 'LOTTIE_DETECTED', url: url, fileType: 'lottie' },
          '*'
        );
      } else if (ext === 'json') {
        try {
          const data = JSON.parse(this.responseText);
          window.postMessage(
            { type: 'LOTTIE_DETECTED', url: url, fileType: 'json', data: data },
            '*'
          );
        } catch (_e) {
          // ignore
        }
      }
    });
    return send.apply(this, arguments);
  };
})();
