// background.js
chrome.runtime.onMessage.addListener((msg, _sender, sendResponse) => {
  if (msg.action === 'openAnalyzer') {
    chrome.windows.create({
      url: chrome.runtime.getURL('analyzer.html'),
      type: 'popup',
      width: 500,
      height: 720,
      focused: true
    }, () => sendResponse({ ok: true }));
    return true; // async
  }
});
