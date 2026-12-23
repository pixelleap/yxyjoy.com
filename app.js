(() => {
  'use strict';
  const $ = selector => document.querySelector(selector);
  const $$ = selector => [...document.querySelectorAll(selector)];
  const art = 'assets/joy-crew/webp/';
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  const storage = {
    read(key) { try { return localStorage.getItem(key); } catch { return null; } },
    write(key, value) { try { localStorage.setItem(key, value); } catch {} }
  };
  const preferred = [new URLSearchParams(location.search).get('lang'), storage.read('yxy-language')];
  let lang = preferred.find(item => ['zh', 'en'].includes(item))
    || (navigator.language.toLowerCase().startsWith('zh') ? 'zh' : 'en');
  const t = (zh, en) => lang === 'zh' ? zh : en;
  const translations = $$('[data-en]').map(node => [node, node.textContent, node.dataset.en]);
  const descriptions = $$('[data-label],[data-alt]').map(node => {
    const attr = node.hasAttribute('data-alt') ? 'alt' : 'aria-label';
    return [node, attr, node.getAttribute(attr), node.dataset.label || node.dataset.alt];
  });
  const header = $('header');
  const nav = $$('nav a');
  const sections = nav.map(a => $(a.hash));
  let toastTimer;
  let speechTimer;
  let audio;
  let sound = false;
  let ears = 0;
  let taps = 0;
  let logos = 0;
  const notes = [523, 659, 784, 1047];
  const met = new Set();
  const found = new Set((storage.read('yxy-found-v2') || '').split(',').filter(k => ['0','1','2'].includes(k)));

  function toast(message) {
    clearTimeout(toastTimer);
    $('.toast').textContent = message;
    $('.toast').classList.add('show');
    toastTimer = setTimeout(() => $('.toast').classList.remove('show'), 2300);
  }

  function bounce(node, tilt = 4) {
    if (motion.matches) return;
    node.animate([
      { scale: '1', rotate: '0deg' }, { scale: '.99 1.025', rotate: tilt + 'deg', offset: .19 },
      { scale: '1.02 .97', rotate: -tilt * .6 + 'deg', offset: .46 },
      { scale: '.998 1.01', rotate: tilt * .2 + 'deg', offset: .7 }, { scale: '1', rotate: '0deg' }
    ], { duration: 560, easing: 'ease-in-out' });
  }

  function confetti(target, heart = false, count = 25) {
    if (motion.matches) return;
    const rect = target.getBoundingClientRect();
    const host = target.closest('dialog') || document.body;
    const colors = ['#f83447', '#39bdff', '#ffca0b', '#b17aff', '#13dfad'];
    for (let i = 0; i < count; i++) {
      const bit = document.createElement('span');
      bit.className = 'particle';
      bit.setAttribute('aria-hidden', 'true');
      const color = colors[i % colors.length];
      if (heart) {
        bit.textContent = '♥';
        bit.style.color = i % 2 ? '#f52e44' : '#ff639a';
      } else {
        bit.style.cssText = 'background:' + color + ';width:8px;height:13px';
      }
      bit.style.left = rect.left + rect.width / 2 + 'px';
      bit.style.top = rect.top + rect.height * .46 + 'px';
      host.append(bit);
      const x = (Math.random() - .5) * Math.min(500, innerWidth * .85);
      const y = Math.random() * 150 + 70;
      bit.animate([
        { transform: 'translate(0,0) scale(.4)' },
        { transform: 'translate(' + x * .7 + 'px,' + -y + 'px) rotate(95deg)', offset: .42 },
        { transform: 'translate(' + x + 'px,' + (heart ? -y - 80 : 85) + 'px) rotate(360deg)', opacity: 0 }
      ], { duration: 700 + Math.random() * 550, easing: 'ease-out' }).onfinish = () => bit.remove();
    }
  }

  function play(...frequencies) {
    if (!sound || !audio) return;
    if (audio.state === 'suspended') audio.resume().catch(() => {});
    frequencies.forEach((frequency, i) => {
      const node = audio.createOscillator();
      const gain = audio.createGain();
      const start = audio.currentTime + i * .09;
      node.type = 'sine';
      node.frequency.setValueAtTime(frequency, start);
      node.frequency.exponentialRampToValueAtTime(frequency * 1.025, start + .09);
      gain.gain.setValueAtTime(.001, start);
      gain.gain.exponentialRampToValueAtTime(.085, start + .012);
      gain.gain.exponentialRampToValueAtTime(.0001, start + .29);
      node.connect(gain).connect(audio.destination);
      node.start(start);
      node.stop(start + .3);
    });
  }
  function audioLabel() {
    const label = sound ? t('关闭声音', 'Mute sounds') : t('开启声音', 'Enable sounds');
    $('#audio').setAttribute('aria-pressed', String(sound));
    $('#audio').setAttribute('aria-label', label);
    $('#audio').title = label;
    $('#audio use').setAttribute('href', sound ? '#sound' : '#muted');
  }
  $('#audio').onclick = () => {
    try {
      if (!audio) audio = new (window.AudioContext || window.webkitAudioContext)();
      sound = !sound;
      audioLabel();
      play(523, 784);
    } catch { toast(t('浏览器无法播放声音', 'Sound is unavailable in this browser.')); }
  };

  // Navigation and language
  function menu(open) {
    header.classList.toggle('expanded', open);
    $('#burger').setAttribute('aria-expanded', String(open));
    $('#burger').setAttribute('aria-label', open ? t('收起菜单', 'Close menu') : t('打开菜单', 'Open menu'));
    $('#burger use').setAttribute('href', open ? '#cross' : '#menu');
  }
  $('#burger').onclick = () => menu(!header.classList.contains('expanded'));
  document.addEventListener('click', event => {
    if (!event.target.closest('#burger')) menu(false);
  });
  header.addEventListener('focusout', event => {
    if (!header.contains(event.relatedTarget)) menu(false);
  });
  matchMedia('(max-width: 760px)').addEventListener('change', () => menu(false));
  function updateNav() {
    header.classList.toggle('compact', scrollY > 24);
    const last = scrollY + innerHeight >= document.documentElement.scrollHeight - 5;
    const active = last ? sections.length - 1 : sections.reduce(
      (current, section, i) => section.getBoundingClientRect().top < innerHeight * .36 ? i : current, 0
    );
    nav.forEach((link, i) => {
      if (active === i) link.setAttribute('aria-current', 'page');
      else link.removeAttribute('aria-current');
    });
  }
  window.addEventListener('scroll', updateNav, { passive: true });
  window.addEventListener('resize', updateNav);
  window.addEventListener('load', updateNav);

  function translate() {
    document.documentElement.lang = t('zh-CN', 'en');
    document.body.classList.toggle('en', lang === 'en');
    document.title = t('益小游 YXYJOY · 用创造力，点亮纯粹的快乐', 'YXYJOY · Little games, pure joy');
    $('meta[name="description"]').content = t('我们是益小游，来自中国西安的休闲益智游戏工作室。来玩一关灵感方块，认识方块兔和它的伙伴们。', 'Meet Block Bunny and play a mini level from YXYJOY, a puzzle game studio in Xi’an, China.');
    for (const [node, zh, en] of translations) node.textContent = t(zh, en);
    for (const [node, attr, zh, en] of descriptions) node.setAttribute(attr, t(zh, en));
    $('#language').setAttribute('aria-label', t('Switch to English', '切换到中文'));
    for (const button of $$('[data-copy]')) {
      button.title = t('复制邮箱 ', 'Copy ') + button.dataset.copy;
      button.setAttribute('aria-label', button.title);
    }
    $('.toast').classList.remove('show');
    $('.speech').classList.remove('show');
    menu(false);
    audioLabel();
    showEars();
    updateEggs();
    updateNav();
  }
  $('#language').onclick = () => {
    const anchor = $('nav [aria-current]').hash;
    lang = t('en', 'zh');
    storage.write('yxy-language', lang);
    const url = new URL(location.href);
    url.searchParams.set('lang', lang);
    try { history.replaceState(null, '', url); } catch {}
    translate();
    if (anchor !== '#top' && location.hash === anchor) $(anchor).scrollIntoView({ behavior: 'instant' });
    play(784);
  };

  // Three hidden reactions, saved on this device.
  function updateEggs() {
    document.body.classList.toggle('complete', found.size === 3);
    $$('.total').forEach(el => el.textContent = found.size + ' / 3');
    $('#progress').textContent = found.size === 3 ? t('集齐啦！谢谢你陪我们玩。', 'All three! Thanks for playing with us.')
      : t('找到 ' + found.size + ' 个，还有 ' + (3 - found.size) + ' 个在等你。', found.size + ' out of 3 found. Follow a clue to explore.');
    const hints = [
      [t('和叠罗汉的四位朋友都打声招呼。', 'Say hi to all four friends in the stack.'), t('四位朋友都认识你啦！', 'You met the whole crew!'), '.stage'],
      [t('玩具箱里的按钮，按一次就够了吗？', 'One press in the Toy Box might not be enough.'), t('按钮醒了，还很开心。', 'You woke the button up!'), '.toy'],
      [t('去「关于我们」找找兔子的耳朵。', 'Look for Bunny’s ears in About us.'), t('开心得耳朵都飞起来了！', 'Bunny’s ears took flight!'), '#bunny']
    ];
    $('#clues').replaceChildren();
    hints.forEach(([hint, name, target], i) => {
      const row = document.createElement('button');
      const done = found.has(String(i));
      row.className = 'clue' + (done ? ' found' : '');
      row.innerHTML = '<svg class="icon"><use href="#egg"/></svg><span></span><svg class="icon"><use href="#arrow"/></svg>';
      row.querySelector('span').textContent = done ? name : hint;
      row.onclick = () => {
        $('#discoveries').close();
        if (target === '.toy') openDialog('lab');
        else $(target).scrollIntoView({ block: 'center' });
      };
      $('#clues').append(row);
    });
  }
  function collect(n, target) {
    if (found.has(String(n))) return;
    found.add(String(n));
    storage.write('yxy-found-v2', Array.from(found).join());
    updateEggs();
    play(...notes);
    confetti(target, false, 34);
    const message = found.size === 3 ? t('彩蛋集齐了！', 'All three surprises found!') : t('发现彩蛋！', 'Surprise found!') + '  ' + found.size + ' / 3';
    if (target.closest('dialog')) $('#lab-text').textContent = message;
    else toast(message);
  }
  const greetings = [
    ['再高一点点！', 'A little higher!'], ['哈哈，好痒！', 'That tickles!'],
    ['我很稳。', 'I’ve got this.'], ['诶？要倒了？', 'Are we tipping?']
  ];
  $$('.spot').forEach(button => button.onclick = () => {
    const i = Number(button.dataset.friend);
    met.add(i);
    $('.speech').textContent = t(...greetings[i]);
    $('.speech').classList.add('show');
    clearTimeout(speechTimer);
    speechTimer = setTimeout(() => $('.speech').classList.remove('show'), 1700);
    bounce($('.stage'), [3, -2, 2.3, -3.5][i]);
    play(notes[i]);
    if (met.size === 4) collect(0, button);
  });
  function showEars() {
    $('#bunny').dataset.state = ears;
    $('#bunny img').src = art + ['state-h-rest', 'state-g-curious', 'state-e-dash'][ears] + '.webp';
    $('#bunny-note').textContent = [t('咦，我的耳朵呢？', 'Where are my ears?'), t('听见啦！', 'I hear you!'), t('出发！', 'Let’s go!')][ears];
  }
  $('#bunny').onclick = () => {
    ears = (ears + 1) % 3;
    showEars();
    bounce($('#bunny img'), -12);
    play(notes[ears]);
    if (ears === 2) collect(2, $('#bunny'));
  };
  $$('.beliefs details').forEach(item => item.addEventListener('toggle', () => {
    if (!item.open) return;
    $$('.beliefs details').forEach(other => { if (other !== item) other.open = false; });
  }));
  $('.delivery').onclick = () => {
    bounce($('.delivery img'), -3);
    play(659,784,988);
    confetti($('.delivery'), true, 16);
    toast(t('叮！一颗爱心已送达。', 'Ding! One heart delivered.'));
  };
  $('.peek').onclick = () => {
    play(988,784,659,523);
    bounce($('.peek'), 7);
    toast(t('下次见，记得来玩！', 'See you next time!'));
  };
  function party() {
    play(523,659,784,1047,784,1047);
    confetti($('header'), false, 40);
    bounce($('.brand img'), 24);
    toast(t('被你发现了，隐藏的开场曲！', 'You found our secret jingle!'));
  }
  $('.brand').addEventListener('click', () => {
    logos++;
    if (logos % 5 === 0) party();
    else play(notes[(logos - 1) % 4]);
  });
  const combo = '↑↑↓↓←→←→ba';
  let keys = '';
  document.addEventListener('keydown', event => {
    if (event.key === 'Escape' && header.classList.contains('expanded')) {
      menu(false);
      $('#burger').focus();
    }
    if ($('dialog[open]')) return;
    const arrows = {ArrowUp:'↑', ArrowDown:'↓', ArrowLeft:'←', ArrowRight:'→'};
    keys = (keys + (arrows[event.key] || event.key.toLowerCase())).slice(-combo.length);
    if (keys === combo) party();
  });

  $$('[data-copy]').forEach(button => button.onclick = async () => {
    const address = button.dataset.copy;
    try {
      await navigator.clipboard.writeText(address);
      play(784,1047);
      toast(t('邮箱已复制', 'Email address copied'));
    } catch {
      const range = document.createRange();
      range.selectNodeContents(button.previousElementSibling.lastChild);
      getSelection().removeAllRanges();
      getSelection().addRange(range);
      toast(t('邮箱已选中，请复制', 'Email selected. Use Copy to save it.'));
    }
  });

  function openDialog(id) {
    if (id === 'game') restart();
    if (id === 'lab') {
      taps = 0;
      labFace();
    }
    $('#' + id).showModal();
    play(587);
  }
  $$('[data-open]').forEach(button => button.onclick = () => openDialog(button.dataset.open));
  $$('dialog').forEach(popup => {
    popup.querySelector('.close').onclick = () => popup.close();
    popup.addEventListener('click', event => {
      if (event.target !== popup) return;
      const box = popup.getBoundingClientRect();
      if (event.clientX < box.left || event.clientX > box.right || event.clientY < box.top || event.clientY > box.bottom) popup.close();
    });
  });
  function labFace() {
    const faces = [
      ['sleepy', '嘘，按钮睡着了。要按一下吗？', 'Shh, the button is asleep. Give it a tap?'],
      ['surprised', '谁按的？', 'Who did that?'],
      ['puzzled', '等等，刚才是不是按反了？', 'Hang on. Was that upside down?'],
      ['laugh', '哈哈，原来是你！', 'Ha! It was you!'],
      ['love', '这个按钮有点喜欢你。', 'This button likes you.'],
      ['wink', '再按一下，我就装睡。', 'One more tap and I’ll pretend to sleep.']
    ];
    const [face, zh, en] = faces[taps];
    $('#switch img').src = art + 'face-' + face + '.webp';
    $('#lab-text').textContent = t(zh, en);
  }
  $('#switch').onclick = () => {
    taps = (taps + 1) % 6;
    labFace();
    play([392,659,523,880,1047,784][taps]);
    bounce($('#switch img'), taps % 2 ? 15 : -12);
    if (taps === 3) collect(1, $('#switch'));
    if (taps === 4) confetti($('#switch'), true, 12);
  };

  // One original 4 × 5 web level. Each position is the top-left cell, counted row by row.
  const board = $('#board');
  const start = [1, 0, 3, 9, 10, 12, 15];
  const shapes = [
    [2,2,'red','方块兔','Bunny'], [1,2,'blue','蓝条','Blue'], [1,2,'blue','蓝条','Blue'],
    [1,2,'green','绿条','Green'], [1,2,'green','绿条','Green'],
    [1,1,'purple','紫星','Pip'], [1,1,'purple','紫星','Pip']
  ];
  const directions = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -4, ArrowDown: 4 };
  const arrows = { '-1': '←', '1': '→', '-4': '↑', '4': '↓' };
  let state, steps, selected, drag;
  const solved = () => state[0] === 13;
  function options(positions) {
    const cells = Array(20).fill(-1);
    positions.forEach((p, i) => {
      const [w,h] = shapes[i];
      for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) cells[p + x + y * 4] = i;
    });
    const moves = [];
    positions.forEach((p, i) => {
      const [w,h] = shapes[i];
      const x = p % 4;
      const add = (delta, edge, length, stride) => {
        for (let k = 0; k < length; k++) if (cells[edge + k * stride] !== -1) return;
        moves.push({ i, delta, edge, length, stride });
      };
      if (p + 4 * h < 20) add(4, p + 4 * h, w, 1);
      if (x > 0) add(-1, p - 1, h, 4);
      if (x + w < 4) add(1, p + w, h, 4);
      if (p >= 4) add(-4, p - 4, w, 1);
    });
    return moves;
  }

  // Breadth-first search finds the shortest continuation even after a detour.
  // Towers with identical footprints can exchange places without changing the solution.
  function nextMove() {
    const queue = [{ positions: state, first: null }];
    const seen = new Set();
    for (let n = 0; n < queue.length; n++) {
      const { positions, first } = queue[n];
      for (const move of options(positions)) {
        const next = positions.slice();
        next[move.i] += move.delta;
        if (next[0] === 13) return first || move;
        const key = [next[0], ...next.slice(1,5).sort((a,b) => a-b), ...next.slice(5).sort((a,b) => a-b)].join(',');
        if (seen.has(key)) continue;
        seen.add(key);
        queue.push({ positions: next, first: first || move });
      }
    }
  }
  function position(el, p, w, h) {
    el.style.setProperty('--r', Math.floor(p / 4));
    el.style.setProperty('--c', p % 4);
    el.style.setProperty('--w', w);
    el.style.setProperty('--h', h);
  }
  function clearTargets() {
    selected = -1;
    $$('.target').forEach(target => target.remove());
    $$('.piece').forEach(piece => piece.classList.remove('selected'));
  }
  function refresh() {
    clearTargets();
    const won = solved();
    $$('.piece').forEach((piece, i) => {
      const [w,h,,zh,en] = shapes[i];
      position(piece, state[i], w, h);
      const row = Math.floor(state[i] / 4) + 1, col = state[i] % 4 + 1;
      piece.setAttribute('aria-label', t(zh + '，第' + row + '行第' + col + '列', en + ', row ' + row + ', column ' + col));
      piece.disabled = won;
    });
    $('#moves').textContent = (won ? t('过关啦！', 'Solved! ') : '') + steps + t(' 步', steps === 1 ? ' move' : ' moves');
    $('#hint').disabled = won;
    board.classList.toggle('solved', won);
    if (won) {
      $('.piece img').src = art + 'bunny-master.webp';
      play(523,659,784,1047);
      confetti(board);
      bounce($('.piece'), 8);
    }
  }
  function perform(move) {
    if (solved() || !move) return;
    state[move.i] += move.delta;
    steps++;
    if (!solved()) play(notes[move.i % 4]);
    refresh();
  }
  function showTargets(moves, hint = false) {
    clearTargets();
    selected = moves[0].i;
    $$('.piece')[selected].classList.add('selected');
    for (const move of moves) {
      const target = document.createElement('button');
      target.className = 'target' + (hint ? ' next' : '');
      target.textContent = arrows[move.delta];
      const words = { '-1': t('左','left'), '1': t('右','right'), '-4': t('上','up'), '4': t('下','down') };
      target.setAttribute('aria-label', t('向' + words[move.delta] + '移', 'Move ' + words[move.delta]));
      position(target, move.edge, move.stride === 1 ? move.length : 1, move.stride === 4 ? move.length : 1);
      target.onclick = () => perform(move);
      board.append(target);
    }
  }
  function choose(i, delta) {
    if (solved()) return;
    const moves = options(state).filter(move => move.i === i && (!delta || delta === move.delta));
    if (moves.length === 1) perform(moves[0]);
    else if (moves.length > 1 && i !== selected) showTargets(moves);
    else {
      clearTargets();
      if (moves.length === 0) {
        play(247);
        bounce($$('.piece')[i], 3);
      }
    }
  }
  function restart() {
    state = start.slice();
    steps = 0;
    drag = null;
    board.replaceChildren();
    shapes.forEach(([w,h,color], i) => {
      const piece = document.createElement('button');
      piece.className = 'piece';
      piece.dataset.color = color;
      piece.innerHTML = !i ? '<img src="' + art + 'state-h-rest.webp" alt="">'
        : h === 2 ? '<b></b><b></b><b></b>' : '<i>✦</i>';
      piece.onkeydown = event => {
        if (!directions[event.key]) return;
        event.preventDefault();
        choose(i, directions[event.key]);
      };
      piece.onpointerdown = event => {
        if (event.button || !event.isPrimary || solved()) return;
        piece.setPointerCapture(event.pointerId);
        drag = { x: event.clientX, y: event.clientY, id: event.pointerId };
      };
      piece.onpointerup = event => {
        if (!drag || drag.id !== event.pointerId) return;
        const dx = event.clientX - drag.x;
        const dy = event.clientY - drag.y;
        drag = null;
        const delta = Math.max(Math.abs(dx), Math.abs(dy)) < 12 ? 0
          : Math.abs(dx) > Math.abs(dy) ? Math.sign(dx) : Math.sign(dy) * 4;
        choose(i, delta);
      };
      piece.onpointercancel = () => { drag = null; };
      piece.onclick = event => { if (event.detail === 0) choose(i); };
      board.append(piece);
    });
    refresh();
  }
  $('#restart').onclick = restart;
  $('#hint').onclick = () => {
    const hint = nextMove();
    if (hint) showTargets([hint], true);
    play(659);
  };

  translate();
})();
