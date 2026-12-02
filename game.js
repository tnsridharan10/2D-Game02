(() => {
  'use strict';

  const canvas = document.getElementById('game-canvas');
  const ctx = canvas.getContext('2d');
  const overlay = document.getElementById('overlay');
  const gameOverPanel = document.getElementById('game-over');
  const scoreElement = document.getElementById('score');
  const bestElement = document.getElementById('best');
  const statusElement = document.getElementById('status');
  const finalScoreElement = document.getElementById('final-score');
  const soundButton = document.querySelector('.sound-toggle');

  const keys = new Set();
  const stars = [];
  const hazards = [];
  const backgroundStars = [];
  const player = { x: 0, y: 0, radius: 11, speed: 330 };
  let width = 0;
  let height = 0;
  let pixelRatio = 1;
  let score = 0;
  let best = readBest();
  let state = 'title';
  let lastTime = 0;
  let spawnTimer = 0;
  let elapsed = 0;
  let audioContext = null;
  let soundEnabled = false;

  bestElement.textContent = formatScore(best);

  function readBest() {
    try {
      return Number(localStorage.getItem('starfall-best')) || 0;
    } catch (error) {
      return 0;
    }
  }

  function formatScore(value) {
    return String(value).padStart(4, '0');
  }

  function resize() {
    const rect = canvas.getBoundingClientRect();
    pixelRatio = Math.min(window.devicePixelRatio || 1, 2);
    width = rect.width;
    height = rect.height;
    canvas.width = Math.round(width * pixelRatio);
    canvas.height = Math.round(height * pixelRatio);
    ctx.setTransform(pixelRatio, 0, 0, pixelRatio, 0, 0);
    player.y = height - 58;
    if (!player.x) player.x = width / 2;
    player.x = Math.max(player.radius, Math.min(width - player.radius, player.x));
    backgroundStars.length = 0;
    for (let i = 0; i < Math.max(50, Math.round(width * height / 4200)); i++) {
      backgroundStars.push({
        x: Math.random() * width,
        y: Math.random() * height,
        radius: Math.random() * 1.2 + .25,
        alpha: Math.random() * .42 + .12,
        phase: Math.random() * Math.PI * 2
      });
    }
  }

  function startGame() {
    score = 0;
    elapsed = 0;
    spawnTimer = 0;
    stars.length = 0;
    hazards.length = 0;
    player.x = width / 2;
    state = 'playing';
    overlay.classList.add('hidden');
    gameOverPanel.classList.add('hidden');
    scoreElement.textContent = formatScore(score);
    statusElement.textContent = 'GATHER THE LIGHT';
    lastTime = performance.now();
    playTone(480, .08);
  }

  function endGame() {
    state = 'over';
    statusElement.textContent = 'THE NIGHT WINS';
    finalScoreElement.textContent = score;
    gameOverPanel.classList.remove('hidden');
    if (score > best) {
      best = score;
      bestElement.textContent = formatScore(best);
      try {
        localStorage.setItem('starfall-best', String(best));
      } catch (error) {
        // The game remains playable when storage is unavailable.
      }
    }
    playTone(150, .24);
  }

  function spawnObject() {
    const item = {
      x: 25 + Math.random() * Math.max(1, width - 50),
      y: -15,
      radius: 6 + Math.random() * 2,
      speed: 110 + Math.random() * 45 + Math.min(elapsed * 2.1, 170),
      phase: Math.random() * Math.PI * 2
    };
    if (Math.random() < .72) stars.push(item);
    else hazards.push({ ...item, radius: 8 + Math.random() * 3, speed: item.speed * .88 });
  }

  function playTone(frequency, duration) {
    if (!soundEnabled) return;
    try {
      if (!audioContext) audioContext = new (window.AudioContext || window.webkitAudioContext)();
      if (audioContext.state === 'suspended') audioContext.resume();
      const oscillator = audioContext.createOscillator();
      const gain = audioContext.createGain();
      oscillator.type = 'sine';
      oscillator.frequency.value = frequency;
      gain.gain.setValueAtTime(.035, audioContext.currentTime);
      gain.gain.exponentialRampToValueAtTime(.001, audioContext.currentTime + duration);
      oscillator.connect(gain);
      gain.connect(audioContext.destination);
      oscillator.start();
      oscillator.stop(audioContext.currentTime + duration);
    } catch (error) {
      soundEnabled = false;
      soundButton.setAttribute('aria-pressed', 'false');
      soundButton.querySelector('.sound-label').textContent = 'SOUND OFF';
    }
  }

  function drawBackground(time) {
    const gradient = ctx.createLinearGradient(0, 0, 0, height);
    gradient.addColorStop(0, '#0b1528');
    gradient.addColorStop(1, '#101c30');
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, width, height);
    const glow = ctx.createRadialGradient(width * .5, height * .52, 4, width * .5, height * .52, width * .55);
    glow.addColorStop(0, 'rgba(55, 80, 119, .16)');
    glow.addColorStop(1, 'rgba(11, 21, 40, 0)');
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, width, height);

    for (const star of backgroundStars) {
      const alpha = star.alpha * (.68 + Math.sin(time * .001 + star.phase) * .32);
      ctx.fillStyle = `rgba(204, 220, 247, ${alpha})`;
      ctx.beginPath();
      ctx.arc(star.x, star.y, star.radius, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.strokeStyle = 'rgba(157, 182, 219, .045)';
    ctx.lineWidth = 1;
    for (let y = height - 32; y < height; y += 12) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(width, y);
      ctx.stroke();
    }
  }

  function drawPlayer(time) {
    const pulse = 1 + Math.sin(time * .006) * .08;
    const halo = ctx.createRadialGradient(player.x, player.y, 1, player.x, player.y, 28);
    halo.addColorStop(0, 'rgba(211, 248, 121, .24)');
    halo.addColorStop(1, 'rgba(211, 248, 121, 0)');
    ctx.fillStyle = halo;
    ctx.beginPath();
    ctx.arc(player.x, player.y, 28, 0, Math.PI * 2);
    ctx.fill();
    ctx.save();
    ctx.translate(player.x, player.y);
    ctx.rotate(Math.sin(time * .004) * .12);
    ctx.scale(pulse, pulse);
    ctx.fillStyle = '#d3f879';
    ctx.shadowColor = 'rgba(211, 248, 121, .55)';
    ctx.shadowBlur = 15;
    ctx.beginPath();
    ctx.moveTo(0, -12);
    ctx.lineTo(9, 0);
    ctx.lineTo(0, 10);
    ctx.lineTo(-9, 0);
    ctx.closePath();
    ctx.fill();
    ctx.shadowBlur = 0;
    ctx.fillStyle = '#f6ffd8';
    ctx.beginPath();
    ctx.arc(0, 0, 2.3, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  function drawCollectible(item, time) {
    const bob = Math.sin(time * .004 + item.phase) * 2;
    ctx.save();
    ctx.translate(item.x, item.y + bob);
    ctx.rotate(time * .0012 + item.phase);
    ctx.shadowColor = 'rgba(211, 248, 121, .75)';
    ctx.shadowBlur = 13;
    ctx.fillStyle = '#d3f879';
    ctx.beginPath();
    ctx.moveTo(0, -item.radius);
    ctx.lineTo(item.radius * .72, 0);
    ctx.lineTo(0, item.radius);
    ctx.lineTo(-item.radius * .72, 0);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  function drawHazard(item) {
    ctx.save();
    ctx.translate(item.x, item.y);
    ctx.rotate(elapsed * .8);
    ctx.shadowColor = 'rgba(255, 116, 121, .35)';
    ctx.shadowBlur = 12;
    ctx.strokeStyle = '#ff858b';
    ctx.lineWidth = 2;
    ctx.beginPath();
    for (let i = 0; i < 8; i++) {
      const angle = i * Math.PI / 4;
      const radius = i % 2 === 0 ? item.radius : item.radius * .5;
      const x = Math.cos(angle) * radius;
      const y = Math.sin(angle) * radius;
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.closePath();
    ctx.stroke();
    ctx.restore();
  }

  function update(delta) {
    elapsed += delta;
    const left = keys.has('ArrowLeft') || keys.has('a') || keys.has('A');
    const right = keys.has('ArrowRight') || keys.has('d') || keys.has('D');
    if (left !== right) player.x += (right ? 1 : -1) * player.speed * delta;
    player.x = Math.max(player.radius + 3, Math.min(width - player.radius - 3, player.x));

    spawnTimer += delta;
    const interval = Math.max(.34, .82 - elapsed * .005);
    while (spawnTimer >= interval) {
      spawnTimer -= interval;
      spawnObject();
    }

    for (let i = stars.length - 1; i >= 0; i--) {
      const item = stars[i];
      item.y += item.speed * delta;
      if (Math.hypot(item.x - player.x, item.y - player.y) < item.radius + player.radius) {
        stars.splice(i, 1);
        score += 10;
        scoreElement.textContent = formatScore(score);
        playTone(700 + Math.min(score, 600), .07);
      } else if (item.y > height + item.radius) stars.splice(i, 1);
    }

    for (const item of hazards) {
      item.y += item.speed * delta;
      if (Math.hypot(item.x - player.x, item.y - player.y) < item.radius + player.radius * .72) {
        endGame();
        return;
      }
    }
    for (let i = hazards.length - 1; i >= 0; i--) {
      if (hazards[i].y > height + hazards[i].radius) hazards.splice(i, 1);
    }
  }

  function frame(time) {
    const delta = Math.min((time - lastTime) / 1000, .04);
    lastTime = time;
    drawBackground(time);
    if (state === 'playing') {
      update(delta);
      for (const item of stars) drawCollectible(item, time);
      for (const item of hazards) drawHazard(item);
      drawPlayer(time);
    } else {
      for (const item of stars) drawCollectible(item, time);
      drawPlayer(time);
    }
    requestAnimationFrame(frame);
  }

  document.getElementById('start-button').addEventListener('click', startGame);
  document.getElementById('again-button').addEventListener('click', startGame);
  soundButton.addEventListener('click', () => {
    soundEnabled = !soundEnabled;
    soundButton.setAttribute('aria-pressed', String(soundEnabled));
    soundButton.querySelector('.sound-label').textContent = soundEnabled ? 'SOUND ON' : 'SOUND OFF';
    if (soundEnabled) playTone(520, .08);
  });

  window.addEventListener('keydown', (event) => {
    if (['ArrowLeft', 'ArrowRight', ' '].includes(event.key)) event.preventDefault();
    keys.add(event.key);
    if (event.key === ' ' && state !== 'playing') startGame();
  });
  window.addEventListener('keyup', (event) => keys.delete(event.key));
  window.addEventListener('blur', () => keys.clear());
  window.addEventListener('resize', resize);

  resize();
  lastTime = performance.now();
  requestAnimationFrame(frame);
})();
