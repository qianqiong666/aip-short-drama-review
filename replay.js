'use strict';

const replay = document.querySelector('#replay');
const player = document.querySelector('#player');
const playerNote = document.querySelector('#player-note');
const replayFile = document.querySelector('#replay-file');
const transcript = document.querySelector('#transcript');
const list = document.querySelector('#transcript-rows');
const chapterBar = document.querySelector('#transcript-chapters');
const search = document.querySelector('#search-input');
const count = document.querySelector('#search-count');

const chapters = [...document.querySelectorAll('#chapters .timeline li')].map((item, index) => ({
  start: index === 0 ? 0 : Number(item.querySelector('[data-seconds]').dataset.seconds),
  title: item.querySelector('strong').textContent,
}));
chapters.push({start: Infinity});
const rows = [...list.children].map(element => ({
  element,
  time: Number(element.querySelector('[data-seconds]').dataset.seconds),
  text: element.querySelector('span').textContent.toLocaleLowerCase(),
}));

let activeChapter = 0;
let highlighted;
let sourceUrl;
let pendingTime;
const chapterButtons = [];

function drawTranscript() {
  const term = search.value.trim().toLocaleLowerCase();
  const start = chapters[activeChapter].start;
  const end = chapters[activeChapter + 1].start;
  let visible = 0;
  for (const row of rows) {
    const show = term ? row.text.includes(term) : start <= row.time && row.time < end;
    row.element.hidden = !show;
    if (show) visible++;
  }
  chapterButtons.forEach((button, index) => button.setAttribute('aria-pressed', String(!term && index === activeChapter)));
  count.textContent = term ? (visible ? '全文找到 ' + visible + ' 段' : '没有找到相关原话') : chapters[activeChapter].title + ' · ' + visible + ' 段';
  list.hidden = visible === 0;
}

function clearHighlight() {
  if (highlighted) highlighted.element.classList.remove('is-target');
  highlighted = undefined;
}

for (const [index, chapter] of chapters.slice(0, -1).entries()) {
  const button = document.createElement('button');
  button.type = 'button';
  button.textContent = chapter.title;
  button.addEventListener('click', () => {
    activeChapter = index;
    search.value = '';
    clearHighlight();
    drawTranscript();
    list.scrollTop = 0;
  });
  chapterBar.append(button);
  chapterButtons.push(button);
}

search.addEventListener('input', () => {
  clearHighlight();
  drawTranscript();
  list.scrollTop = 0;
});

function showTime(time) {
  clearHighlight();
  const next = rows.findIndex(row => row.time > time + 1);
  highlighted = rows[next === -1 ? rows.length - 1 : Math.max(0, next - 1)];
  activeChapter = chapters.findIndex(chapter => chapter.start > highlighted.time) - 1;
  search.value = '';
  drawTranscript();
  highlighted.element.classList.add('is-target');
  list.scrollTop = Math.max(0, highlighted.element.offsetTop - 18);
  transcript.tabIndex = -1;
  transcript.focus({preventScroll:true});
  transcript.scrollIntoView({block:'start'});
}

function checkTimeHash() {
  const match = location.hash.match(/^#t-(\d+(?:\.\d+)?)$/);
  if (match && Number(match[1]) <= 6089.3) showTime(Number(match[1]));
}

function positionReplay() {
  if (pendingTime === undefined || !replay.readyState) return;
  replay.currentTime = Math.min(pendingTime, replay.duration);
  pendingTime = undefined;
}

replay.addEventListener('loadedmetadata', () => {
  positionReplay();
  playerNote.textContent = '已载入本地原片。点正文时间即可定位。';
});
replay.addEventListener('error', () => {
  playerNote.textContent = '此文件无法播放，请重新选择下载好的原片 MP4。';
});

replayFile.addEventListener('change', () => {
  const file = replayFile.files[0];
  if (!file) return;
  if (sourceUrl) URL.revokeObjectURL(sourceUrl);
  sourceUrl = URL.createObjectURL(file);
  const timeLink = location.hash.match(/^#t-(\d+(?:\.\d+)?)$/);
  pendingTime = timeLink ? Number(timeLink[1]) : undefined;
  replay.hidden = false;
  replay.src = sourceUrl;
  playerNote.textContent = '正在读取本地原片。';
});

document.addEventListener('click', event => {
  const control = event.target.closest('[data-seconds]');
  if (!control) return;
  const time = Number(control.dataset.seconds);
  if (sourceUrl && !replay.error) {
    pendingTime = time;
    positionReplay();
    playerNote.textContent = '原片已定位到 ' + control.textContent.trim() + '。';
    replay.play().catch(() => {});
    if (matchMedia('(max-width: 670px)').matches) player.scrollIntoView({block:'start'});
    return;
  }
  const hash = '#t-' + time;
  if (location.hash !== hash) history.pushState(null, '', hash);
  showTime(time);
});
window.addEventListener('hashchange', checkTimeHash);
drawTranscript();
checkTimeHash();

const imageView = document.querySelector('#image-view');
const imageFull = document.querySelector('#image-full');
const imageCaption = document.querySelector('#image-caption');
for (const control of document.querySelectorAll('.figure-open')) {
  control.addEventListener('click', event => {
    if (typeof imageView.showModal !== 'function' || event.metaKey || event.ctrlKey || event.shiftKey) return;
    const source = control.querySelector('img');
    imageFull.src = control.href;
    imageFull.alt = source.alt;
    imageCaption.textContent = source.alt;
    imageView.showModal();
    event.preventDefault();
  });
}

const navLinks = [...document.querySelectorAll('.sidebar nav a')];
const observer = new IntersectionObserver(entries => {
  const current = entries.find(entry => entry.isIntersecting);
  if (!current) return;
  for (const link of navLinks) {
    if (link.hash === '#' + current.target.id) link.setAttribute('aria-current', 'location');
    else link.removeAttribute('aria-current');
  }
}, {rootMargin:'-12% 0px -69% 0px'});
document.querySelectorAll('main section[id]').forEach(section => observer.observe(section));
