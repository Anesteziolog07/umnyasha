'use strict';

const $ = id => document.getElementById(id);
const audio = $('audio');
const allTopics = 'Все темы';
let poems = [], topics = [], current, topic = allTopics;

function photo(poem) {
  const img = document.createElement('img');
  img.src = 'photos/' + poem.id + '.jpg';
  img.alt = '';
  img.decoding = 'async';
  return img;
}
function button(label, action) {
  const el = document.createElement('button');
  el.type = 'button';
  el.textContent = label;
  el.addEventListener('click', action);
  return el;
}
function available() {
  return topic === allTopics ? poems : poems.filter(poem => poem.topic === topic);
}
function list() {
  $('topics').querySelectorAll('button').forEach(el => {
    el.setAttribute('aria-pressed', String(el.textContent === topic));
  });
  const tiles = available().map(poem => {
    const tile = button('', () => {
      open(poem);
      $('book').scrollIntoView({block:'nearest'});
      $('title').tabIndex = -1;
      $('title').focus({preventScroll:true});
    });
    tile.dataset.id = poem.id;
    const art = document.createElement('span');
    art.className = 'illustration';
    art.setAttribute('aria-hidden', 'true');
    const img = photo(poem);
    img.loading = 'lazy';
    art.append(img);
    const name = document.createElement('span');
    name.textContent = poem.title;
    tile.append(art, name);
    return tile;
  });
  $('shelf').replaceChildren(...tiles);
  selectedTile();
}
function selectedTile() {
  $('shelf').querySelectorAll('button').forEach(el => {
    if (el.dataset.id === current?.id) el.setAttribute('aria-current','true');
    else el.removeAttribute('aria-current');
  });
}
function open(poem, updateHash = true) {
  audio.pause();
  audio.removeAttribute('src');
  audio.load();
  current = poem;
  const scene = $('picture');
  scene.replaceChildren(photo(poem));
  $('title').textContent = poem.title;
  $('verse').replaceChildren(...poem.lines.map(line => {
    const span = document.createElement('span');
    span.textContent = line;
    return span;
  }));
  $('listen').textContent = 'Слушать';
  $('status').textContent = '';
  $('book').hidden = false;
  selectedTile();
  if (updateHash) history.replaceState(null, '', '#' + poem.id);
}
function step(n) {
  const choices = available();
  const i = choices.indexOf(current);
  open(choices[(i+n+choices.length)%choices.length]);
}

$('prev').addEventListener('click', () => step(-1));
$('next').addEventListener('click', () => step(1));
$('listen').addEventListener('click', async () => {
  if (!audio.paused) { audio.pause(); return; }
  const poem=current;
  if (!audio.hasAttribute('src')) audio.src = 'audio/' + poem.id + '.mp3';
  $('status').textContent = '';
  try { await audio.play(); }
  catch (error) {
    if (current===poem && error.name!=='AbortError') $('status').textContent = 'Запись не загрузилась. Нажми «Слушать» ещё раз.';
  }
});
audio.addEventListener('play', () => { $('listen').textContent='Пауза'; });
audio.addEventListener('pause', () => { $('listen').textContent='Слушать'; });
audio.addEventListener('ended', () => { $('listen').textContent='Повторить'; highlight(-1); });
audio.addEventListener('timeupdate', () => {
  if (!current?.timings || audio.ended) return;
  let line=-1;
  current.timings.forEach((start, i) => { if(audio.currentTime>=start)line=i; });
  highlight(line);
});
function highlight(line) {
  Array.from($('verse').children).forEach((el,i) => el.classList.toggle('spoken',i===line));
}
window.addEventListener('pagehide', () => audio.pause());

fetch('catalog.json').then(response => {
  if(!response.ok)throw new Error('catalog');
  return response.json();
}).then(entries => {
  poems = entries;
  topics = [...new Set(entries.map(poem => poem.topic))];
  $('topics').append(...[allTopics,...topics].map(name => button(name, () => {
    topic=name;
    list();
    if(!available().includes(current))open(available()[0]);
  })));
  list();
  open(poems.find(poem => '#' + poem.id===location.hash) || poems[0],false);
}).catch(() => { $('list-title').textContent='Стишки не загрузились. Обнови страницу.'; });
