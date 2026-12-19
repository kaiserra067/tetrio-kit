// Ad blocking: turns the rule set in adblock-rules.json on or off according to the settings.
// It only blocks ad links opened by tetr.io; other sites are not touched.
// It is on when the add-on is on (master) and Game > "Block ads" is checked (on by default).
const RULESET = 'ads';

const syncAdblock = async () => {
  const { master, game } = await chrome.storage.local.get(['master', 'game']);
  const on = master !== false && !!(game && game.adblock); // off by default
  const enabled = await chrome.declarativeNetRequest.getEnabledRulesets();
  if (on === enabled.includes(RULESET)) return;
  await chrome.declarativeNetRequest.updateEnabledRulesets(
    on ? { enableRulesetIds: [RULESET] } : { disableRulesetIds: [RULESET] }
  );
};

chrome.runtime.onInstalled.addListener(syncAdblock);

// On first install open the panel in a large window: the language is asked first (popup.html), then the settings show
chrome.runtime.onInstalled.addListener(({ reason }) => {
  if (reason !== 'install') return;
  chrome.tabs.create({ url: chrome.runtime.getURL('popup.html?tab=1') }).catch(() => {});
});
chrome.runtime.onStartup.addListener(syncAdblock);
chrome.storage.onChanged.addListener((changes, area) => {
  if (area === 'local' && ('master' in changes || 'game' in changes)) syncAdblock();
});
