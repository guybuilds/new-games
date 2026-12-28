'use strict';
const $ = selector => document.querySelector(selector);
const icons = {
  home:'M3 10 12 3l9 7v10a1 1 0 0 1-1 1h-6v-7h-4v7H4a1 1 0 0 1-1-1Z',
  volume:'M11 4 5 9H2v6h3l6 5Zm5 4q4 4 0 8m3-11q7 7 0 14',
  heart:'M12 21 3.7 13C-2 7 6 0 12 6c6-6 14 1 8.3 7Z',
  grid:'M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z',
  play:'M6 4Q6 2 8 3l13 8q2 1 0 2L8 21q-2 1-2-1Z',
  star:'m12 2 3 6.4 7 1-5 5 .9 7L12 18l-6 3.4 1-7-5-5 7-1Z',
  shuffle:'M3 6h2q3 0 5 3M3 18h2c6 0 8-12 14-12h2m-3-3 3 3-3 3m-4 6q2 3 5 3h2m-3-3 3 3-3 3'
};
const icon = name => `<svg aria-hidden="true" viewBox="0 0 24 24"><path d="${icons[name]}"/></svg>`;
document.querySelectorAll('[data-icon]').forEach(el => el.insertAdjacentHTML('afterbegin',icon(el.dataset.icon)));
const games = [
  {name:'מרוץ הרוח', genre:'מרוצים', url:'./wind-run/index.html'},
  {name:'עולם הענק האדום', genre:'הרפתקה', url:'./red-giant/index.html'},
  {name:$('#hero h2').textContent, genre:'עולם פתוח', url:$('#play').getAttribute('href')},
  {name:'טיול חופשי באי', genre:'חקירה', url:'./red-giant/index.html?mode=explore'},
  {name:'חג המולד של הגרינץ׳', genre:'הרפתקת חורף', url:'./christmas/index.html'},
  {name:'סוניק • איי הקשת',genre:'עולם פתוח',url:'./sonic-islands/index.html'}
];
const storageKey = 'guy-games.favorites';
let saved = new Set();
try { saved = new Set(JSON.parse(localStorage.getItem(storageKey))); } catch {}
// Keep game IDs stable for saved favorites and artwork.
const displayOrder = [2,5,4,1,3,0];
const mainGame = displayOrder[0];
const cards = games.map(({name,genre,url}, i) => {
  const card = document.createElement('article');
  card.innerHTML = `<a href="${url}"><div class="art art${i}"></div>
    <div class="info"><div><h3>${name}</h3>${genre}</div>${icon('play')}</div></a>
    <button class="save">${icon('heart')}</button>`;
  card.querySelector('button').onclick = () => toggle(i);
  return card;
});
for (const id of displayOrder) $('#games').append(cards[id]);

function mark(button,i) {
  button.setAttribute('aria-pressed',saved.has(i));
  button.setAttribute('aria-label',games[i].name + ' במועדפים');
}
function toggle(i) {
  if (saved.has(i)) saved.delete(i);
  else saved.add(i);
  try { localStorage.setItem(storageKey,JSON.stringify([...saved])); } catch {}
  render($('#hero').hidden);
  if ($("#hero").hidden && cards[i].hidden) ($('#games article:not([hidden]) a') || $('#home')).focus();
}
function render(filtered) {
  $('#hero').hidden = filtered;
  $('#home').setAttribute('aria-pressed',!filtered);
  $('#favorites').setAttribute('aria-pressed',filtered);
  $('.heading span').textContent = filtered ? 'המועדפים שלי' : 'משחקים נוספים';
  cards.forEach((card,i) => {
    mark(card.querySelector('button'),i);
    card.hidden = filtered ? !saved.has(i) : i === mainGame;
  });
  const count = cards.filter(c => !c.hidden).length;
  $('small').textContent = count;
  $('#empty').hidden = count > 0;
  $('#random').hidden = count < 2;
  mark($('#hero .save'),mainGame);
}
$('#home').onclick = () => render(false);
$('#favorites').onclick = () => render(true);
$('#hero .save').onclick = () => toggle(mainGame);
$('#random').onclick = () => {
  const choices = $('#hero').hidden ? cards.filter(c => !c.hidden) : cards;
  choices[Math.floor(Math.random()*choices.length)].querySelector('a').click();
};
render(false);
const volume = GameTools.audioSettings();

// Move to the nearest control in the requested direction.
function move(dx,dy) {
  if ($('#audioPanel').matches(':popover-open')) {
    volume.adjust((dx-dy)*5);
    return;
  }
  const current = document.activeElement;
  if (current === document.body) return ($('#hero').hidden ? $('#home') : $('#play')).focus();
  const center = el => {
    const r = el.getBoundingClientRect();
    return [r.x+r.width/2,r.y+r.height/2];
  };
  const [x,y] = center(current);
  let best, score = Infinity;
  for (const el of document.querySelectorAll('button,a')) {
    if (!el.offsetWidth) continue;
    const [cx,cy] = center(el);
    const forward = (cx-x)*dx+(cy-y)*dy;
    const distance = forward+2*Math.abs((cx-x)*dy-(cy-y)*dx);
    if (forward > 2 && distance < score) { best = el; score = distance; }
  }
  best?.focus();
}
const directions = {ArrowUp:[0,-1],ArrowDown:[0,1],ArrowLeft:[-1,0],ArrowRight:[1,0]};
addEventListener('keydown',e => {
  if (directions[e.key]) { e.preventDefault(); move(...directions[e.key]); }
});

// Controller navigation stays on playable tiles. X handles the separate hearts.
const padBar = $('#padBar');
const play = $('#play');
let target, connected = false, last = '', repeatAt = 0;
function visibleGames() {
  return [...document.querySelectorAll('#play, article a')].filter(el => el.offsetWidth);
}
function gameIndex() {
  return target === play ? mainGame : cards.indexOf(target?.closest('article'));
}
function hints() {
  $('#saveHint').textContent = saved.has(gameIndex()) ? 'הסרה' : 'שמירה';
  $('#padVolume').textContent = 'קול ' + volume.level + '%';
}
function selectGame(el) {
  target = el || $('#home');
  padBar.hidden = false;
  document.body.classList.add('playing');
  hints();
  target.focus({preventScroll:true});
  if (target === play && $('#hero').offsetTop + $('#hero').offsetHeight < innerHeight - padBar.offsetHeight) return scrollTo(0,0);
  const tile = target === play ? $('#hero') : target;
  tile.scrollIntoView({block:'nearest'});
  if (target.getBoundingClientRect().bottom > padBar.getBoundingClientRect().top)
    target.scrollIntoView({block:'center'});
}
function leavePad(event) {
  if (padBar.hidden) return;
  document.body.classList.remove('playing');
  padBar.hidden = true;
  if (event?.type !== 'keydown' && document.activeElement === target) target.blur();
  target = null;
}
for (const event of ['pointerdown','keydown','wheel']) addEventListener(event,leavePad,{capture:true});
function browse(key) {
  const tiles = visibleGames();
  const i = tiles.indexOf(target);
  if (i < 0) return;
  if (key === 'left' || key === 'right') {
    // The shelf runs right to left. Wrap through the banner too.
    selectGame(tiles[(i + (key === 'left' ? 1 : -1) + tiles.length) % tiles.length]);
    return;
  }
  const columns = getComputedStyle($('#games')).gridTemplateColumns.split(' ').length;
  const first = tiles[0] === play ? 1 : 0;
  const row = Math.floor((i-first)/columns);
  if (key === 'up') selectGame(tiles[Math.max(0,i-columns)]);
  else if (target === play) selectGame(tiles[1]);
  else if (first+(row+1)*columns < tiles.length)
    selectGame(tiles[Math.min(i+columns,tiles.length-1)]);
}
function padAction(key,pad) {
  if (!target) {
    if ($('#audioPanel').matches(':popover-open')) $('#audioPanel').hidePopover();
    const tiles = visibleGames();
    selectGame(tiles.includes(document.activeElement) ? document.activeElement : tiles[0]);
  }
  if (key === 'A' && target !== $('#home')) return target.click();
  if (key === 'B' || key === 'Y' || key === 'A') {
    render(key === 'Y' && !$('#hero').hidden);
    selectGame(visibleGames()[0]);
  } else if (key === 'X' && gameIndex() >= 0) {
    const pos = visibleGames().indexOf(target);
    toggle(gameIndex());
    const tiles = visibleGames();
    selectGame(tiles[Math.min(pos,tiles.length-1)]);
    const heart = target.closest('article, #hero')?.querySelector('.save');
    if (heart && !matchMedia('(prefers-reduced-motion: reduce)').matches)
      heart.animate([{scale:1},{scale:1.3},{scale:1}],{duration:260});
    pad.vibrationActuator?.playEffect?.('dual-rumble',{
      duration:70,weakMagnitude:.35,strongMagnitude:.1
    })?.catch(() => {});
  } else if (key === 'LB' || key === 'RB') {
    volume.adjust(key === 'RB' ? 5 : -5);
    hints();
  } else if (key !== 'X') browse(key);
}
function readPad(pad) {
  const keys = ['A','B','X','Y','LB','RB'];
  const down = i => pad.buttons[i]?.pressed;
  for (let i=0;i<keys.length;i++) if (down(i)) return keys[i];
  for (const [i,key] of ['up','down','left','right'].entries()) if (down(i+12)) return key;
  const [x,y] = pad.axes;
  if (Math.max(Math.abs(x),Math.abs(y)) > .55)
    return Math.abs(x)>Math.abs(y) ? (x<0?'left':'right') : (y<0?'up':'down');
  return '';
}
function controller(now) {
  requestAnimationFrame(controller);
  const pad = GameTools.getGamepad();
  if (!pad || !document.hasFocus()) {
    connected = false;
    last = '';
    leavePad();
    return;
  }
  const key = readPad(pad);
  if (!connected) {
    connected = true;
    if (document.activeElement === document.body) selectGame(visibleGames()[0]);
    // A held while returning from a game must not relaunch it.
    if (key === 'A') last = key;
  }
  const repeatable = ['left','right','up','down','LB','RB'].includes(key);
  if (key && (key !== last || (repeatable && now >= repeatAt))) {
    repeatAt = now + (key === last ? 180 : 440);
    padAction(key,pad);
  }
  last = key;
}
if (navigator.getGamepads) requestAnimationFrame(controller);
