'use strict';

(() => {
  const list = document.querySelector('#gallery-list');
  const player = document.querySelector('#gallery-video');
  const start = document.querySelector('#gallery-start');
  const error = document.querySelector('#gallery-error');
  const buttons = [...list.querySelectorAll('button')];

  function playVideo() {
    player.play().catch(() => { start.hidden = false; });
  }

  for (const button of buttons) {
    button.addEventListener('click', () => {
      if (button.getAttribute('aria-pressed') !== 'true') {
        for (const candidate of buttons) {
          candidate.setAttribute('aria-pressed', String(candidate === button));
        }
        player.poster = button.dataset.clipPoster;
        player.src = button.dataset.clipFile;
        player.setAttribute('aria-label', button.querySelector('strong').textContent);
        error.textContent = '';
      }
      playVideo();
      if (matchMedia('(max-width:700px)').matches) player.scrollIntoView({block:'center'});
    });
  }
  start.addEventListener('click', playVideo);
  player.addEventListener('playing', () => { start.hidden = true; });
  player.addEventListener('pause', () => { start.hidden = false; });
  player.addEventListener('error', () => {
    error.textContent = '该切片暂时无法播放。可以尝试重新选择视频。';
  });
})();
