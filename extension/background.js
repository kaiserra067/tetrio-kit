// On first install open the panel in a large window: the language is asked first (popup.html), then the settings show
chrome.runtime.onInstalled.addListener(({ reason }) => {
  if (reason !== 'install') return;
  chrome.tabs.create({ url: chrome.runtime.getURL('popup.html?tab=1') }).catch(() => {});
});
