'use strict';
const playlist = document.getElementById('playlist');
const video = document.getElementById('clip-video');
const startPlay = document.getElementById('start-play');
const download = document.getElementById('download');
const origin = document.getElementById('watch-origin');
const status = document.getElementById('play-status');
const results = document.getElementById('results');
const query = document.getElementById('query');
const resultCount = document.getElementById('result-count');
const picks = new Map();
let current = 1;
let pendingSeek = null;

function clock(seconds) {
  const whole = Math.floor(seconds);
  return String(Math.floor(whole / 60)).padStart(2, '0') + ':' + String(whole % 60).padStart(2, '0');
}

function startVideo() {
  video.play().catch(() => { startPlay.hidden = false; });
}

function selectClip(id, at = 0, scroll = true) {
  const clip = window.clips.find(entry => entry.id === id);
  if (!clip) return;
  if (scroll) document.getElementById('watch').scrollIntoView({block:'center'});
  if (current !== id) {
    current = id;
    pendingSeek = at;
    video.poster = clip.poster;
    video.src = clip.file;
    video.load();
    video.setAttribute('aria-label', clip.title);
    download.href = clip.file;
    download.download = clip.title + '.mp4';
    origin.textContent = '原片 ' + clip.originalTime;
    status.textContent = '已切换至“' + clip.title + '”';
    for (const [key, button] of picks) button.setAttribute('aria-pressed', String(key === id));
  } else if (video.readyState >= 1) {
    video.currentTime = at;
  } else {
    pendingSeek = at;
  }
  startVideo();
}

video.addEventListener('loadedmetadata', () => {
  if (pendingSeek === null) return;
  video.currentTime = Math.min(pendingSeek, video.duration);
  pendingSeek = null;
});
video.addEventListener('play', () => { startPlay.hidden = true; });
video.addEventListener('pause', () => { startPlay.hidden = false; });
video.addEventListener('error', () => { status.textContent = '播放器无法加载，可点“下载 MP4”打开文件。'; });
startPlay.addEventListener('click', startVideo);

for (const clip of window.clips) {
  const pick = document.createElement('button');
  const title = document.createElement('strong');
  const label = document.createElement('span');
  const time = document.createElement('small');
  pick.className = 'pick';
  pick.type = 'button';
  pick.setAttribute('aria-pressed', String(clip.id === current));
  title.textContent = clip.title;
  label.textContent = clip.topic + ' · 原片 ' + clip.originalTime;
  time.textContent = Math.round(clip.length) + ' 秒';
  pick.append(title,label,time);
  pick.addEventListener('click', () => selectClip(clip.id));
  playlist.append(pick);
  picks.set(clip.id, pick);
}

for (const link of document.querySelectorAll('.jump')) {
  link.addEventListener('click', () => selectClip(Number(link.dataset.id), Number(link.dataset.time)));
}

function normalize(text) {
  return text.toLowerCase().normalize('NFKC').replace(/\s+/g,'');
}

function renderTranscript() {
  const term = normalize(query.value);
  const list = document.createDocumentFragment();
  let count = 0;
  for (const clip of window.clips) {
    for (const cue of clip.cues) {
      if (term && !normalize(cue.text).includes(term)) continue;
      const row = document.createElement('button');
      const time = document.createElement('span');
      const line = document.createElement('div');
      time.textContent = clock(cue.start / 1000);
      line.textContent = cue.text;
      row.type = 'button';
      row.className = 'result';
      row.title = clip.title;
      row.setAttribute('aria-label', '播放 ' + clip.title + ' ' + time.textContent + '，' + cue.text);
      row.append(time,line);
      row.addEventListener('click', () => selectClip(clip.id, cue.start / 1000));
      list.append(row);
      count++;
    }
  }
  resultCount.textContent = count ? count + ' 条字幕 · 点击跳到对应切片' : '没有找到匹配的字幕';
  results.hidden = count === 0;
  results.replaceChildren(list);
}
query.addEventListener('input',renderTranscript);
renderTranscript();
