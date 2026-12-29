/**
 * Shared settings rows for the main menu and the pause menu.
 * Both panels edit the same save data through game.updateSettings().
 */
export function settingsRowsHTML() {
  return `
    <label class="setting-row">
      <span class="setting-name">SOUND</span>
      <input type="checkbox" class="switch-input" data-setting="sfx" />
      <span class="switch" aria-hidden="true"></span>
    </label>
    <label class="setting-row">
      <span class="setting-name">VOLUME</span>
      <span class="setting-control">
        <input type="range" class="slider" min="0" max="1" step="0.05" data-setting="master" aria-label="Master volume" />
        <span class="setting-value" data-bind="volume-value">80%</span>
      </span>
    </label>
    <label class="setting-row">
      <span class="setting-name">SCREEN SHAKE</span>
      <input type="checkbox" class="switch-input" data-setting="screenShake" />
      <span class="switch" aria-hidden="true"></span>
    </label>
    <label class="setting-row">
      <span class="setting-name">PARTICLES</span>
      <input type="checkbox" class="switch-input" data-setting="particles" />
      <span class="switch" aria-hidden="true"></span>
    </label>
  `;
}

/**
 * Wire a panel that contains settingsRowsHTML() to the game.
 * @returns {{sync: () => void}}
 */
export function bindSettingsPanel(panelEl, game, bus) {
  const sync = () => {
    const settings = game.save.settings;
    const inputs = panelEl.querySelectorAll('[data-setting]');
    for (let i = 0; i < inputs.length; i++) {
      const input = inputs[i];
      const value = settings[input.dataset.setting];
      if (input.type === 'checkbox') input.checked = value !== false;
      else input.value = value ?? 0.8;
    }
    const vol = panelEl.querySelector('[data-bind="volume-value"]');
    if (vol) vol.textContent = `${Math.round((settings.master ?? 0.8) * 100)}%`;
    const note = panelEl.querySelector('[data-bind="storage-note"]');
    if (note) note.textContent = game.save.available ? 'Progress and settings are saved in this browser.' : 'Browser storage is unavailable: progress lasts for this session only.';
  };

  const onChange = (event) => {
    const input = event.target.closest('[data-setting]');
    if (!input) return;
    const key = input.dataset.setting;
    const value = input.type === 'checkbox' ? input.checked : Number(input.value);
    game.updateSettings({ [key]: value });
    if (bus) bus.emit('ui:click');
    sync();
  };
  panelEl.addEventListener('change', onChange);
  panelEl.addEventListener('input', (event) => {
    const input = event.target.closest('input[type="range"][data-setting]');
    if (!input) return;
    game.updateSettings({ [input.dataset.setting]: Number(input.value) });
    sync();
  });

  return { sync };
}
