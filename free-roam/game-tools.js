'use strict';

const GameTools = (() => {
  const volumeKey = 'guy-games.volume';
  const padKey = 'guy-games.gamepad-compact';
  function read(key) {
    try { return localStorage.getItem(key); } catch { return null; }
  }
  function write(key, value) {
    try { localStorage.setItem(key, value); } catch {}
  }
  const clampVolume = value => Math.max(0, Math.min(100, Math.round(value)));
  const parseVolume = value => typeof value === 'string' && /^\d{1,3}$/.test(value) ? clampVolume(Number(value)) : 50;
  function audioSettings() {
    const inputs = [...document.querySelectorAll('[data-game-volume]')];
    let level = parseVolume(read(volumeKey));
    let beforeMute = level || 50;
    let master;
    function sync() {
      for (const input of inputs) {
        input.value = level;
        document.getElementById(input.dataset.gameVolume).textContent = level + '%';
      }
      if (master) {
        const now = master.context.currentTime;
        master.gain.setTargetAtTime(level / 100, now, 0.018);
      }
    }
    function set(value) {
      level = clampVolume(value);
      if (level > 0) beforeMute = level;
      write(volumeKey, String(level));
      sync();
    }
    inputs.forEach(input => input.addEventListener('input', () => set(Number(input.value))));
    addEventListener('storage', event => {
      if (event.key !== volumeKey) return;
      level = parseVolume(event.newValue);
      if (level > 0) beforeMute = level;
      sync();
    });
    sync();
    return {
      get level() { return level; },
      adjust(delta) { set(level + delta); },
      toggleMute() { set(level ? 0 : beforeMute); },
      output(context) {
        if (!master || master.context !== context) {
          master = context.createGain();
          master.gain.value = level / 100;
          master.connect(context.destination);
        }
        return master;
      },
    };
  }

  const layout = [
    ['A',130,62,'face'],['B',145,47,'face'],['X',115,47,'face'],['Y',130,32,'face'],
    ['LB',34,19,'shoulder'],['RB',128,19,'shoulder'],['LT',30,7,'shoulder'],['RT',132,7,'shoulder'],
    ['▱',67,37,'menu'],['≡',94,37,'menu'],['',32,45,'stick'],['',101,68,'stick'],
    ['↑',57,57,'dpad'],['↓',57,79,'dpad'],['←',46,68,'dpad'],['→',68,68,'dpad'],['×',81,25,'guide'],
  ];
  function getGamepad() {
    try { return Array.from(navigator.getGamepads?.() || []).find(pad => pad && pad.connected !== false); } catch { return undefined; }
  }
  function gamepadView(bindings) {
    const desktop = matchMedia('(any-pointer:fine) and (min-width:640px)');
    const panel = document.createElement('aside');
    panel.className = 'gamepad-view';
    panel.hidden = true;
    panel.setAttribute('aria-label', 'תצוגת שלט');
    panel.innerHTML = `<div class="gamepad-header">
      <button type="button" data-pad-minimize aria-expanded="true">🎮 שלט</button>
      <button type="button" data-pad-legend aria-expanded="false">מקשים</button>
    </div>
    <div class="gamepad-layout" aria-hidden="true"><div class="gamepad-grip left"></div><div class="gamepad-grip right"></div>
      <div class="gamepad-shell"></div><div class="gamepad-cross"></div></div>
    <p class="gamepad-extra" hidden></p><dl class="gamepad-legend" hidden></dl>`;
    const diagram = panel.querySelector('.gamepad-layout');
    const extra = panel.querySelector('.gamepad-extra');
    const legend = panel.querySelector('.gamepad-legend');
    const helpButton = panel.querySelector('[data-pad-legend]');
    const foldButton = panel.querySelector('[data-pad-minimize]');
    const lamps = layout.map(([label, x, y, type], index) => {
      const item = document.createElement('span');
      item.className = 'gamepad-input' + (type ? ' ' + type : '');
      item.dataset.padIndex = index;
      item.style.left = x + 'px';
      item.style.top = y + 'px';
      if (type === 'stick') item.append(document.createElement('i'));
      else item.textContent = label;
      diagram.append(item);
      return item;
    });
    for (const [button, action] of bindings) {
      const row = document.createElement('div');
      const control = document.createElement('dt'), desc = document.createElement('dd');
      control.textContent = button;
      desc.textContent = action;
      row.append(control, desc); legend.append(row);
    }
    let minimized = read(padKey) === '1';
    let standard = null;
    function showMode() {
      panel.classList.toggle('is-minimized', minimized);
      foldButton.setAttribute('aria-expanded', String(!minimized));
      foldButton.title = minimized ? 'הצגת קלט מהשלט' : 'מזעור תצוגת השלט';
      helpButton.hidden = minimized || standard === false;
      diagram.hidden = minimized || standard === false;
      legend.hidden = minimized || standard === false || helpButton.getAttribute('aria-expanded') !== 'true';
      extra.hidden = minimized || standard !== false;
    }
    foldButton.onclick = () => {
      minimized = !minimized;
      write(padKey, minimized ? '1' : '0');
      showMode();
    };
    helpButton.onclick = () => {
      helpButton.setAttribute('aria-expanded', String(legend.hidden));
      showMode();
    };
    document.body.append(panel);
    showMode();

    const values = [];
    const stickValues = [];
    function update(pad, show = true) {
      const visible = desktop.matches && !!pad && show;
      if (panel.hidden === visible) panel.hidden = !visible;
      if (!visible || minimized) return;
      const mapped = pad.mapping === 'standard';
      if (mapped !== standard) { standard = mapped; showMode(); }
      if (!standard) {
        const buttons = Array.from(pad.buttons, (button, i) =>
          button.pressed || button.value > 0.06 ? 'B' + i : '').filter(Boolean);
        const axes = Array.from(pad.axes, (axis, i) =>
          Math.abs(axis) > 0.03 ? 'A' + i + ' ' + axis.toFixed(2) : '').filter(Boolean);
        const text = 'מיפוי לא תקני' + (buttons.length || axes.length ? ' · ' + [...buttons, ...axes].join(' · ') : '');
        if (extra.textContent !== text) extra.textContent = text;
        return;
      }
      const extraButtons = Array.from(pad.buttons).slice(lamps.length)
        .flatMap((button, i) => button.pressed || button.value > 0.06 ? ['B' + (lamps.length + i)] : []);
      const extraText = extraButtons.join(' · ');
      if (extra.textContent !== extraText) extra.textContent = extraText;
      extra.hidden = !extraButtons.length;
      lamps.forEach((lamp, i) => {
        const b = pad.buttons[i];
        const held = Math.round((b?.pressed ? 1 : (b?.value || 0)) * 100);
        const value = held + (b?.pressed ? 101 : 0);
        if (values[i] === value) return;
        values[i] = value;
        lamp.style.setProperty('--hold', held / 100);
        lamp.classList.toggle('is-active', held > 4);
        lamp.classList.toggle('is-pressed', !!b?.pressed);
      });
      for (let i = 0; i < 2; i++) {
        const x = Math.round((pad.axes[2 * i] || 0) * 6), y = Math.round((pad.axes[2 * i + 1] || 0) * 6);
        const value = x + '/' + y;
        if (stickValues[i] === value) continue;
        stickValues[i] = value;
        const knob = lamps[10 + i].firstChild;
        knob.style.setProperty('--x', x + 'px');
        knob.style.setProperty('--y', y + 'px');
        knob.classList.toggle('is-moving', x !== 0 || y !== 0);
      }
    }
    return { update };
  }
  return { audioSettings, gamepadView, getGamepad };
})();
