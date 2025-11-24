// Popup Script

async function updateStats() {
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  if (!tab) return;

  const key = `tab_${tab.id}`;
  const result = await chrome.storage.local.get(key);
  const files = result[key] || [];

  document.getElementById('file-count').textContent = files.length;
}

document.getElementById('open-sidebar').addEventListener('click', async () => {
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  if (tab) {
    try {
      // Open side panel for the current tab
      await chrome.sidePanel.open({ tabId: tab.id });
      window.close();
    } catch (e) {
      console.error('Could not open side panel:', e);
      // Fallback message if API fails or not supported
      const btn = document.getElementById('open-sidebar');
      btn.textContent = 'Open from Toolbar';
      btn.disabled = true;
    }
  }
});

updateStats();
