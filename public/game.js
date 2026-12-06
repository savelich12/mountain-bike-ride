// Mountain Bike Ride - calm side-scrolling bike game
(() => {
  'use strict';

  // ---------- Data ----------
  const MAPS = [
    {
      id: 'meadow',
      name: 'Луг',
      desc: 'Мягкие холмы и ровная дорога',
      cost: 0,
      rate: 1.0,
      skyTop: '#dcebe2',
      skyBottom: '#eef5ea',
      hillFar: '#c7d8c8',
      hillNear: '#b7cbb9',
      ground: '#b8c7a8',
      groundDark: '#aab89a',
      grass: '#a9bf9a',
      deco: 'trees',
      roughness: 0.55,
      bigHills: 0.45,
    },
    {
      id: 'forest',
      name: 'Лес',
      desc: 'Чуть больше кочек и тени',
      cost: 350,
      rate: 1.35,
      skyTop: '#d7e6dc',
      skyBottom: '#e9f1e6',
      hillFar: '#b8ccb9',
      hillNear: '#a7bea8',
      ground: '#aebea0',
      groundDark: '#9ead91',
      grass: '#9bb18d',
      deco: 'pines',
      roughness: 0.75,
      bigHills: 0.65,
    },
    {
      id: 'lake',
      name: 'Озеро',
      desc: 'Длинные плавные волны',
      cost: 900,
      rate: 1.8,
      skyTop: '#dbe9e6',
      skyBottom: '#edf4ef',
      hillFar: '#bfd2cc',
      hillNear: '#aec4bd',
      ground: '#b7c5ad',
      groundDark: '#a7b69d',
      grass: '#a3b89a',
      deco: 'reeds',
      roughness: 0.45,
      bigHills: 0.85,
    },
    {
      id: 'highlands',
      name: 'Предгорье',
      desc: 'Высокие холмы, спокойный темп',
      cost: 1800,
      rate: 2.4,
      skyTop: '#dbe6e2',
      skyBottom: '#ecefe9',
      hillFar: '#c2cdc6',
      hillNear: '#aebbb2',
      ground: '#b9c0a8',
      groundDark: '#a8b097',
      grass: '#aab38f',
      deco: 'rocks',
      roughness: 0.9,
      bigHills: 1.05,
    },
  ];

  const BIKES = [
    {
      id: 'city',
      name: 'Городской',
      desc: 'Простой и надёжный',
      cost: 0,
      color: '#7f9a86',
      accent: '#cfdad2',
      speed: 1.0,
      grip: 1.0,
      tilt: 1.0,
    },
    {
      id: 'trail',
      name: 'Трейл',
      desc: 'Быстрее разгоняется',
      cost: 500,
      color: '#7e9a90',
      accent: '#d4ddd6',
      speed: 1.18,
      grip: 1.05,
      tilt: 1.05,
    },
    {
      id: 'sport',
      name: 'Спорт',
      desc: 'Высокая скорость',
      cost: 1200,
      color: '#8a9a84',
      accent: '#dfe6d7',
      speed: 1.35,
      grip: 1.08,
      tilt: 1.12,
    },
    {
      id: 'pro',
      name: 'Про',
      desc: 'Максимум скорости и контроля',
      cost: 2400,
      color: '#8a988f',
      accent: '#e3e6df',
      speed: 1.55,
      grip: 1.15,
      tilt: 1.2,
    },
  ];

  const SAVE_KEY = 'mbr-save-v1';

  // ---------- State ----------
  const defaultState = () => ({
    coins: 0,
    selectedMap: 'meadow',
    selectedBike: 'city',
    ownedMaps: ['meadow'],
    ownedBikes: ['city'],
    bestDist: 0,
  });

  function loadState() {
    try {
      const raw = localStorage.getItem(SAVE_KEY);
      if (!raw) return defaultState();
      const s = JSON.parse(raw);
      const base = defaultState();
      return {
        ...base,
        ...s,
        ownedMaps: Array.isArray(s.ownedMaps) ? Array.from(new Set(['meadow', ...s.ownedMaps])) : base.ownedMaps,
        ownedBikes: Array.isArray(s.ownedBikes) ? Array.from(new Set(['city', ...s.ownedBikes])) : base.ownedBikes,
      };
    } catch {
      return defaultState();
    }
  }

  let state = loadState();
  function saveState() {
    try { localStorage.setItem(SAVE_KEY, JSON.stringify(state)); } catch {}
  }

  function getMap(id) { return MAPS.find(m => m.id === id) || MAPS[0]; }
  function getBike(id) { return BIKES.find(b => b.id === id) || BIKES[0]; }
  function currentMap() { return getMap(state.selectedMap); }
  function currentBike() { return getBike(state.selectedBike); }

  // ---------- DOM ----------
  const canvas = document.getElementById('game');
  const ctx = canvas.getContext('2d');
  const walletEl = document.getElementById('wallet');
  const hudMapEl = document.getElementById('hud-map');
  const hudDistEl = document.getElementById('hud-dist');
  const hudRunEl = document.getElementById('hud-run');
  const overlay = document.getElementById('overlay');
  const overlayTitle = document.getElementById('overlay-title');
  const overlayText = document.getElementById('overlay-text');
  const startBtn = document.getElementById('start-btn');
  const mapList = document.getElementById('map-list');
  const bikeList = document.getElementById('bike-list');
  const resetBtn = document.getElementById('reset-btn');

  const btnLeft = document.getElementById('btn-left');
  const btnRight = document.getElementById('btn-right');
  const btnGas = document.getElementById('btn-gas');
  const btnBrake = document.getElementById('btn-brake');

  // ---------- Input ----------
  const input = { left: false, right: false, gas: false, brake: false };

  function bindHoldButton(el, key) {
    const set = (v) => {
      input[key] = v;
      el.classList.toggle('pressed', v);
    };
    const down = (e) => {
      e.preventDefault();
      set(true);
      if (el.setPointerCapture) {
        try { el.setPointerCapture(e.pointerId); } catch {}
      }
    };
    const up = (e) => { e.preventDefault(); set(false); };
    el.addEventListener('pointerdown', down);
    el.addEventListener('pointerup', up);
    el.addEventListener('pointercancel', up);
    el.addEventListener('pointerleave', (e) => { if (e.pressure === 0) set(false); });
    el.addEventListener('contextmenu', (e) => e.preventDefault());
  }

  bindHoldButton(btnLeft, 'left');
  bindHoldButton(btnRight, 'right');
  bindHoldButton(btnGas, 'gas');
  bindHoldButton(btnBrake, 'brake');

  // Prevent page scroll / gestures on controls
  document.querySelector('.controls').addEventListener('touchmove', (e) => e.preventDefault(), { passive: false });

  const keyMap = {
    ArrowLeft: 'left', ArrowRight: 'right', ArrowUp: 'gas', ArrowDown: 'brake',
    KeyA: 'left', KeyD: 'right', KeyW: 'gas', KeyS: 'brake',
  };
  window.addEventListener('keydown', (e) => {
    if (keyMap[e.code]) {
      input[keyMap[e.code]] = true;
      e.preventDefault();
    }
    if (e.code === 'Space') {
      e.preventDefault();
      if (game.running) togglePause();
      else startRide();
    }
  });
  window.addEventListener('keyup', (e) => {
    if (keyMap[e.code]) { input[keyMap[e.code]] = false; e.preventDefault(); }
  });

  // ---------- Terrain ----------
  function terrainY(x, map) {
    // Smooth layered hills
    const t = x * 0.0012;
    const a = 70 * map.bigHills;
    const b = 35 * map.roughness;
    const c = 18 * map.roughness;
    return 340
      - Math.sin(t * 1.1) * a
      - Math.sin(t * 2.3 + 0.8) * b
      - Math.sin(t * 4.2 + 1.7) * c
      - Math.sin(t * 0.35) * (55 * map.bigHills);
  }

  function terrainSlope(x, map) {
    const dx = 6;
    return (terrainY(x + dx, map) - terrainY(x - dx, map)) / (dx * 2);
  }

  // ---------- Game ----------
  const game = {
    running: false,
    paused: false,
    crashed: false,
    finished: false,
    cameraX: 0,
    distance: 0,
    runCoins: 0,
    awardedCoins: 0,
    lastTime: 0,
    finishX: 2200,
    msg: '',
  };

  const bike = {
    x: 120,
    y: 0,
    vx: 0,
    vy: 0,
    angle: 0,
    angVel: 0,
    wheelR: 22,
    onGround: false,
  };

  function resetBike() {
    bike.x = 140;
    bike.vx = 0;
    bike.vy = 0;
    bike.angVel = 0;
    const map = currentMap();
    const gy = terrainY(bike.x, map);
    bike.y = gy - bike.wheelR;
    bike.angle = Math.atan(terrainSlope(bike.x, map));
    bike.onGround = true;
    game.cameraX = 0;
    game.distance = 0;
    game.runCoins = 0;
    game.awardedCoins = 0;
    game.crashed = false;
    game.finished = false;
    game.paused = false;
    game.msg = '';
  }

  function startRide() {
    resetBike();
    game.running = true;
    game.paused = false;
    overlay.classList.add('hidden');
    startBtn.textContent = 'Старт';
  }

  function togglePause() {
    if (!game.running || game.crashed || game.finished) return;
    game.paused = !game.paused;
    if (game.paused) {
      showOverlay('Пауза', 'Нажмите «Продолжить», чтобы вернуться к поездке.', 'Продолжить');
    } else {
      overlay.classList.add('hidden');
    }
  }

  function showOverlay(title, text, btnText) {
    overlayTitle.textContent = title;
    overlayText.textContent = text;
    startBtn.textContent = btnText;
    overlay.classList.remove('hidden');
  }

  function endRide(reason) {
    game.running = false;
    game.crashed = reason === 'crash';
    game.finished = reason === 'finish';
    finalizeRunCoins();
    const dist = Math.floor(game.distance);
    if (dist > state.bestDist) state.bestDist = dist;
    saveState();
    renderShop();
    updateHUD();

    if (reason === 'crash') {
      showOverlay('Падение', `Вы проехали ${dist} м и заработали ${game.runCoins} монет. Трасса спокойная — можно попробовать снова.`, 'Ещё раз');
    } else {
      showOverlay('Финиш!', `Маршрут пройден: ${dist} м. Заработано: ${game.runCoins} монет.`, 'Поехать снова');
    }
  }

  function finalizeRunCoins() {
    // Award remaining fractional coins
    const map = currentMap();
    const total = Math.floor(game.distance / 10 * map.rate);
    const delta = Math.max(0, total - game.awardedCoins);
    if (delta > 0) {
      state.coins += delta;
      game.awardedCoins += delta;
      game.runCoins += delta;
      saveState();
      updateWallet();
    }
  }

  function awardDistanceCoins() {
    const map = currentMap();
    const total = Math.floor(game.distance / 10 * map.rate);
    const delta = total - game.awardedCoins;
    if (delta > 0) {
      game.awardedCoins += delta;
      game.runCoins += delta;
      state.coins += delta;
      // no save every frame, save periodically via hud/update; but cheap enough
      updateWallet();
      updateHUD();
    }
  }
  // ---------- Physics ----------
  function update(dt) {
    const map = currentMap();
    const bspec = currentBike();
    if (!game.running || game.paused || game.crashed || game.finished) return;

    const dtSec = dt / 1000;
    // Clamp dt to avoid huge jumps
    const step = Math.min(dtSec, 0.032);

    // Input forces
    const targetSpeed = 260 * bspec.speed;
    const accel = 420 * bspec.speed;
    const brakeForce = 520;
    const gravity = 980;

    // Determine ground contact
    const groundY = terrainY(bike.x, map);
    const slope = terrainSlope(bike.x, map);
    const slopeAngle = Math.atan(slope);
    const targetY = groundY - bike.wheelR;

    // Horizontal control
    if (input.gas) {
      bike.vx += accel * step;
    }
    if (input.brake) {
      if (bike.vx > 0) bike.vx -= brakeForce * step;
      else bike.vx += brakeForce * 0.4 * step;
    }
    // natural rolling resistance
    if (!input.gas && !input.brake) {
      bike.vx -= bike.vx * 0.35 * step;
    }
    // Clamp speed
    const maxBack = -80;
    const maxFwd = targetSpeed * (input.gas ? 1.0 : 0.75);
    if (bike.vx > maxFwd) bike.vx += (maxFwd - bike.vx) * 4 * step;
    if (bike.vx < maxBack) bike.vx = maxBack;

    // Vertical / ground
    if (bike.y < targetY - 2) {
      // in air
      bike.onGround = false;
      bike.vy += gravity * step;
    } else {
      // on or under ground: snap to ground
      if (!bike.onGround) {
        // landing: damp vertical velocity
        bike.vy = 0;
        // align angle a bit toward slope
        bike.angle = bike.angle + (slopeAngle - bike.angle) * 0.35;
        bike.angVel *= 0.4;
      }
      bike.onGround = true;
      bike.y = targetY;
      bike.vy = 0;

      // Follow slope: project velocity along slope
      const slopeFactor = 1 / (1 + slope * slope);
      // Gravity component along slope
      const gAlong = gravity * slope * slopeFactor;
      bike.vx -= gAlong * step * 0.85;
      // Keep bike from sliding backward too much on hills
      bike.vx *= (1 - 0.02 * step);
    }

    // Air control (tilt)
    const tiltPower = 2.6 * bspec.tilt;
    if (input.left) bike.angVel -= tiltPower * step;
    if (input.right) bike.angVel += tiltPower * step;

    // When on ground, allow some tilt control but also pull toward slope
    if (bike.onGround) {
      const align = (slopeAngle - bike.angle) * (2.2 * bspec.grip);
      bike.angVel += align * step;
      // small manual tilt influence on ground
      if (input.left) bike.angVel -= 0.8 * step;
      if (input.right) bike.angVel += 0.8 * step;
      bike.angVel *= 0.88;
    } else {
      bike.angVel *= 0.985;
    }

    // Integrate
    bike.x += bike.vx * step;
    bike.y += bike.vy * step;
    bike.angle += bike.angVel * step;

    // clamp angle
    const maxA = Math.PI * 0.75;
    if (bike.angle > maxA) { bike.angle = maxA; bike.angVel *= -0.3; }
    if (bike.angle < -maxA) { bike.angle = -maxA; bike.angVel *= -0.3; }

    // Keep above ground after integration
    const gy2 = terrainY(bike.x, map);
    const ty2 = gy2 - bike.wheelR;
    if (bike.y > ty2) {
      bike.y = ty2;
      bike.vy = 0;
      bike.onGround = true;
    }

    // Distance / coins
    if (bike.x > 140) {
      game.distance = Math.max(game.distance, bike.x - 140);
      awardDistanceCoins();
    }

    // Camera
    const targetCam = bike.x - 260;
    game.cameraX += (targetCam - game.cameraX) * 0.12;

    // Crash detection: if bike is on ground and tilted too much
    const groundAngle = Math.atan(terrainSlope(bike.x, map));
    const angleDiff = normalizeAngle(bike.angle - groundAngle);
    if (bike.onGround && Math.abs(angleDiff) > 1.05) {
      // tipped over
      endRide('crash');
      return;
    }

    // Fell far below terrain (shouldn't happen, but safe guard)
    if (bike.y > ty2 + 200) {
      endRide('crash');
      return;
    }

    // Finish
    if (bike.x >= game.finishX) {
      endRide('finish');
    }
  }

  function normalizeAngle(a) {
    while (a > Math.PI) a -= Math.PI * 2;
    while (a < -Math.PI) a += Math.PI * 2;
    return a;
  }
  // ---------- Rendering ----------
  function clear() {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
  }

  function drawBackground(map) {
    const w = canvas.width;
    const h = canvas.height;
    // Sky gradient
    const g = ctx.createLinearGradient(0, 0, 0, h);
    g.addColorStop(0, map.skyTop);
    g.addColorStop(1, map.skyBottom);
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);

    // Soft sun
    ctx.fillStyle = 'rgba(255, 250, 235, 0.7)';
    ctx.beginPath();
    ctx.arc(w * 0.72, h * 0.22, 42, 0, Math.PI * 2);
    ctx.fill();

    // Far hills
    drawHillLayer(map, 0.18, 220, map.hillFar, 1800);
    // Near hills
    drawHillLayer(map, 0.35, 270, map.hillNear, 1200);
  }

  function drawHillLayer(map, parallax, baseY, color, wavelength) {
    const w = canvas.width;
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(0, canvas.height);
    for (let x = 0; x <= w; x += 8) {
      const wx = game.cameraX * parallax + x;
      const y = baseY
        - Math.sin(wx / wavelength * Math.PI * 2) * 40
        - Math.sin(wx / (wavelength * 0.45) * Math.PI * 2 + 0.6) * 20
        - Math.sin(wx / (wavelength * 1.8) * Math.PI * 2) * 18;
      ctx.lineTo(x, y);
    }
    ctx.lineTo(w, canvas.height);
    ctx.closePath();
    ctx.fill();
  }

  function drawTerrain(map) {
    const w = canvas.width;
    const h = canvas.height;
    const step = 6;

    // Ground fill
    ctx.beginPath();
    ctx.moveTo(0, h);
    for (let sx = -20; sx <= w + 20; sx += step) {
      const wx = game.cameraX + sx;
      const wy = terrainY(wx, map);
      ctx.lineTo(sx, wy);
    }
    ctx.lineTo(w + 20, h);
    ctx.closePath();
    ctx.fillStyle = map.ground;
    ctx.fill();

    // Subsurface stripe
    ctx.beginPath();
    for (let sx = -20; sx <= w + 20; sx += step) {
      const wx = game.cameraX + sx;
      const wy = terrainY(wx, map) + 18;
      if (sx === -20) ctx.moveTo(sx, wy);
      else ctx.lineTo(sx, wy);
    }
    for (let sx = w + 20; sx >= -20; sx -= step) {
      const wx = game.cameraX + sx;
      const wy = terrainY(wx, map) + 70;
      ctx.lineTo(sx, wy);
    }
    ctx.closePath();
    ctx.fillStyle = map.groundDark;
    ctx.fill();

    // Top line
    ctx.beginPath();
    for (let sx = -20; sx <= w + 20; sx += step) {
      const wx = game.cameraX + sx;
      const wy = terrainY(wx, map);
      if (sx === -20) ctx.moveTo(sx, wy);
      else ctx.lineTo(sx, wy);
    }
    ctx.strokeStyle = map.grass;
    ctx.lineWidth = 3;
    ctx.stroke();
  }

  function drawDecorations(map) {
    const w = canvas.width;
    const spacing = 180;
    const start = Math.floor(game.cameraX / spacing) - 1;
    const end = Math.floor((game.cameraX + w) / spacing) + 2;
    for (let i = start; i <= end; i++) {
      const wx = i * spacing + (i % 2) * 40;
      const wy = terrainY(wx, map);
      const sx = wx - game.cameraX;
      if (sx < -60 || sx > w + 60) continue;
      drawDeco(map.deco, sx, wy, i);
    }

    // Finish flag
    const fx = game.finishX - game.cameraX;
    if (fx > -60 && fx < w + 60) {
      drawFinishFlag(fx, terrainY(game.finishX, map));
    }
  }

  function drawDeco(type, x, y, seed) {
    ctx.save();
    ctx.translate(x, y);
    const sway = Math.sin(seed * 1.7) * 2;
    if (type === 'trees') {
      drawTree(sway, 1.0);
    } else if (type === 'pines') {
      drawPine(sway, 1.0);
    } else if (type === 'reeds') {
      drawReeds(sway);
    } else if (type === 'rocks') {
      drawRock(sway);
    } else {
      drawTree(sway, 1.0);
    }
    ctx.restore();
  }

  function drawTree(sway, s) {
    // trunk
    ctx.fillStyle = '#9a8f7a';
    ctx.fillRect(-4 * s, -26 * s, 8 * s, 28 * s);
    // canopy
    ctx.fillStyle = '#8faa89';
    blob(0, -40 * s, 22 * s, 18 * s);
    ctx.fillStyle = '#9fba98';
    blob(-10 * s + sway * 0.3, -32 * s, 16 * s, 14 * s);
    blob(12 * s + sway * 0.3, -30 * s, 14 * s, 12 * s);
  }

  function drawPine(sway, s) {
    ctx.fillStyle = '#8a8275';
    ctx.fillRect(-3 * s, -20 * s, 6 * s, 22 * s);
    ctx.fillStyle = '#8aa28a';
    triangle(0 + sway * 0.2, -58 * s, 20 * s, 26 * s);
    ctx.fillStyle = '#96ad93';
    triangle(0 + sway * 0.2, -44 * s, 24 * s, 26 * s);
    ctx.fillStyle = '#8ea189';
    triangle(0 + sway * 0.2, -30 * s, 28 * s, 24 * s);
  }

  function drawReeds(sway) {
    ctx.strokeStyle = '#93a88b';
    ctx.lineWidth = 2;
    for (let i = -10; i <= 10; i += 7) {
      ctx.beginPath();
      ctx.moveTo(i, 0);
      ctx.quadraticCurveTo(i + sway * 0.5, -18, i + sway, -36);
      ctx.stroke();
      ctx.fillStyle = '#b7b49a';
      ctx.beginPath();
      ctx.ellipse(i + sway, -38, 3, 6, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  function drawRock(sway) {
    ctx.fillStyle = '#b8beb6';
    ctx.beginPath();
    ctx.moveTo(-18, 0);
    ctx.lineTo(-10, -16 - sway * 0.2);
    ctx.lineTo(6, -20);
    ctx.lineTo(20, -8);
    ctx.lineTo(16, 0);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#c8cdc6';
    ctx.beginPath();
    ctx.moveTo(-8, -2);
    ctx.lineTo(-4, -14);
    ctx.lineTo(8, -14);
    ctx.lineTo(12, -2);
    ctx.closePath();
    ctx.fill();
  }

  function blob(x, y, rx, ry) {
    ctx.beginPath();
    ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  function triangle(x, topY, halfW, h) {
    ctx.beginPath();
    ctx.moveTo(x, topY);
    ctx.lineTo(x + halfW, topY + h);
    ctx.lineTo(x - halfW, topY + h);
    ctx.closePath();
    ctx.fill();
  }

  function drawFinishFlag(sx, sy) {
    // pole
    ctx.fillStyle = '#a8a79a';
    ctx.fillRect(sx - 2, sy - 80, 4, 80);
    // flag
    ctx.fillStyle = '#cfc8b0';
    ctx.beginPath();
    ctx.moveTo(sx + 2, sy - 78);
    ctx.lineTo(sx + 42, sy - 64);
    ctx.lineTo(sx + 2, sy - 50);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#b7b29b';
    ctx.fillRect(sx + 8, sy - 70, 8, 8);
    ctx.fillRect(sx + 24, sy - 64, 8, 8);
    ctx.fillRect(sx + 16, sy - 60, 8, 8);
    // base stone
    ctx.fillStyle = '#b9beb6';
    ctx.fillRect(sx - 10, sy - 6, 20, 6);
  }
  function drawBike() {
    const bspec = currentBike();
    const sx = bike.x - game.cameraX;
    const sy = bike.y;

    ctx.save();
    ctx.translate(sx, sy);
    ctx.rotate(bike.angle);

    const r = bike.wheelR;
    const wheelY = 0;
    const rearX = -26;
    const frontX = 26;
    const frameY = -24;

    // Wheels
    drawWheel(rearX, wheelY, r);
    drawWheel(frontX, wheelY, r);

    // Frame
    ctx.strokeStyle = bspec.color;
    ctx.lineWidth = 4;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.beginPath();
    // rear triangle
    ctx.moveTo(rearX, wheelY);
    ctx.lineTo(-6, wheelY);
    ctx.lineTo(-14, frameY + 4);
    ctx.closePath();
    // front triangle
    ctx.moveTo(-6, wheelY);
    ctx.lineTo(18, frameY + 2);
    ctx.lineTo(-14, frameY + 4);
    // seat post
    ctx.moveTo(-6, wheelY);
    ctx.lineTo(-16, frameY - 2);
    // fork
    ctx.moveTo(18, frameY + 2);
    ctx.lineTo(frontX, wheelY);
    ctx.stroke();

    // Handlebar
    ctx.strokeStyle = '#8a8f8a';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(18, frameY + 2);
    ctx.lineTo(22, frameY - 8);
    ctx.lineTo(30, frameY - 10);
    ctx.stroke();

    // Seat
    ctx.strokeStyle = '#8a837b';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(-22, frameY - 4);
    ctx.lineTo(-8, frameY - 4);
    ctx.stroke();

    // Crank / pedal
    ctx.strokeStyle = '#9aa39c';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(-6, wheelY);
    ctx.lineTo(-6, wheelY + 8);
    ctx.stroke();
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(-10, wheelY + 8);
    ctx.lineTo(-2, wheelY + 8);
    ctx.stroke();

    // Rider
    drawRider(bspec, frameY);

    ctx.restore();
  }

  function drawWheel(x, y, r) {
    // tire
    ctx.strokeStyle = '#7f857f';
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.stroke();
    // rim
    ctx.strokeStyle = '#aeb7b0';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(x, y, r - 5, 0, Math.PI * 2);
    ctx.stroke();
    // spokes
    ctx.strokeStyle = '#b8c1bb';
    ctx.lineWidth = 1;
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2 + bike.x * 0.03;
      ctx.beginPath();
      ctx.moveTo(x + Math.cos(a) * 4, y + Math.sin(a) * 4);
      ctx.lineTo(x + Math.cos(a) * (r - 6), y + Math.sin(a) * (r - 6));
      ctx.stroke();
    }
    // hub
    ctx.fillStyle = '#9aa39c';
    ctx.beginPath();
    ctx.arc(x, y, 3, 0, Math.PI * 2);
    ctx.fill();
  }

  function drawRider(bspec, frameY) {
    // Legs
    ctx.strokeStyle = '#7b8680';
    ctx.lineWidth = 4;
    ctx.lineCap = 'round';
    // upper leg
    ctx.beginPath();
    ctx.moveTo(-8, frameY - 2);
    ctx.lineTo(-2, frameY + 12);
    ctx.lineTo(-6, frameY + 24);
    ctx.stroke();
    // other leg
    ctx.beginPath();
    ctx.moveTo(-8, frameY - 2);
    ctx.lineTo(-14, frameY + 14);
    ctx.lineTo(-8, frameY + 20);
    ctx.stroke();

    // Body
    ctx.strokeStyle = '#8ea494';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(-8, frameY - 2);
    ctx.lineTo(10, frameY - 16);
    ctx.stroke();

    // Arms
    ctx.strokeStyle = '#9aa79f';
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.moveTo(8, frameY - 14);
    ctx.lineTo(22, frameY - 8);
    ctx.stroke();

    // Head
    ctx.fillStyle = '#e6ddd0';
    ctx.beginPath();
    ctx.arc(12, frameY - 28, 7, 0, Math.PI * 2);
    ctx.fill();

    // Helmet
    ctx.fillStyle = bspec.accent;
    ctx.beginPath();
    ctx.arc(12, frameY - 30, 7.5, Math.PI, Math.PI * 2);
    ctx.lineTo(19.5, frameY - 28);
    ctx.quadraticCurveTo(12, frameY - 24, 4.5, frameY - 28);
    ctx.closePath();
    ctx.fill();

    // Backpack hint
    ctx.fillStyle = '#9aab9e';
    ctx.beginPath();
    ctx.roundRect(-2, frameY - 14, 7, 10, 3);
    ctx.fill();
  }

  function drawStartFinishMarkers() {
    // small start marker
    const startX = 140 - game.cameraX;
    const startY = terrainY(140, currentMap());
    if (startX > -40 && startX < canvas.width + 40) {
      ctx.fillStyle = 'rgba(140, 160, 145, 0.5)';
      ctx.fillRect(startX - 2, startY - 36, 3, 36);
      ctx.fillStyle = 'rgba(170, 190, 175, 0.7)';
      ctx.beginPath();
      ctx.moveTo(startX + 1, startY - 36);
      ctx.lineTo(startX + 22, startY - 28);
      ctx.lineTo(startX + 1, startY - 20);
      ctx.closePath();
      ctx.fill();
    }
  }

  function render() {
    const map = currentMap();
    clear();
    drawBackground(map);
    drawDecorations(map);
    drawTerrain(map);
    drawStartFinishMarkers();
    drawBike();

    // calm vignette
    const vg = ctx.createLinearGradient(0, 0, 0, canvas.height);
    vg.addColorStop(0, 'rgba(255,255,255,0.08)');
    vg.addColorStop(1, 'rgba(90, 100, 92, 0.06)');
    ctx.fillStyle = vg;
    ctx.fillRect(0, 0, canvas.width, canvas.height);
  }
  // ---------- UI ----------
  function fmt(n) {
    return Math.floor(n).toLocaleString('ru-RU');
  }

  function updateWallet() {
    walletEl.textContent = fmt(state.coins);
  }

  function updateHUD() {
    hudMapEl.textContent = currentMap().name;
    hudDistEl.textContent = `${Math.floor(game.distance)} м`;
    hudRunEl.textContent = `+${fmt(game.runCoins)}`;
  }

  function renderShop() {
    // Maps
    mapList.innerHTML = '';
    MAPS.forEach(map => {
      const owned = state.ownedMaps.includes(map.id);
      const selected = state.selectedMap === map.id;
      const item = document.createElement('div');
      item.className = 'item' + (selected ? ' active' : '');

      const info = document.createElement('div');
      info.className = 'item-info';
      const name = document.createElement('div');
      name.className = 'item-name';
      name.textContent = map.name;
      if (selected) {
        const badge = document.createElement('span');
        badge.className = 'badge';
        badge.textContent = 'выбрана';
        name.appendChild(badge);
      } else if (owned) {
        const badge = document.createElement('span');
        badge.className = 'badge owned';
        badge.textContent = 'куплена';
        name.appendChild(badge);
      }
      const desc = document.createElement('div');
      desc.className = 'item-desc';
      desc.textContent = `${map.desc} • доход x${map.rate}`;
      info.appendChild(name);
      info.appendChild(desc);

      const action = document.createElement('div');
      action.className = 'item-action';
      const btn = document.createElement('button');
      if (owned) {
        btn.className = 'btn-select' + (selected ? ' current' : '');
        btn.textContent = selected ? 'Выбрана' : 'Выбрать';
        btn.disabled = selected;
        btn.addEventListener('click', () => {
          state.selectedMap = map.id;
          saveState();
          if (game.running) { game.running = false; game.paused = false; showOverlay('Карта выбрана', 'Новая карта применится со следующего заезда.', 'Старт'); }
          renderShop();
          updateHUD();
          refreshPreview();
        });
      } else {
        btn.className = 'btn-buy';
        btn.textContent = `${fmt(map.cost)} мон.`;
        btn.disabled = state.coins < map.cost;
        btn.addEventListener('click', () => buyMap(map.id));
      }
      action.appendChild(btn);

      item.appendChild(info);
      item.appendChild(action);
      mapList.appendChild(item);
    });

    // Bikes
    bikeList.innerHTML = '';
    BIKES.forEach(bikeDef => {
      const owned = state.ownedBikes.includes(bikeDef.id);
      const selected = state.selectedBike === bikeDef.id;
      const item = document.createElement('div');
      item.className = 'item' + (selected ? ' active' : '');

      const info = document.createElement('div');
      info.className = 'item-info';
      const name = document.createElement('div');
      name.className = 'item-name';
      name.textContent = bikeDef.name;
      if (selected) {
        const badge = document.createElement('span');
        badge.className = 'badge';
        badge.textContent = 'выбран';
        name.appendChild(badge);
      } else if (owned) {
        const badge = document.createElement('span');
        badge.className = 'badge owned';
        badge.textContent = 'куплен';
        name.appendChild(badge);
      }
      const desc = document.createElement('div');
      desc.className = 'item-desc';
      desc.textContent = `${bikeDef.desc} • скорость x${bikeDef.speed}`;
      info.appendChild(name);
      info.appendChild(desc);

      const action = document.createElement('div');
      action.className = 'item-action';
      const btn = document.createElement('button');
      if (owned) {
        btn.className = 'btn-select' + (selected ? ' current' : '');
        btn.textContent = selected ? 'Выбран' : 'Выбрать';
        btn.disabled = selected;
        btn.addEventListener('click', () => {
          state.selectedBike = bikeDef.id;
          saveState();
          if (game.running) { game.running = false; game.paused = false; showOverlay('Велосипед выбран', 'Новый велосипед будет использован в следующем заезде.', 'Старт'); }
          renderShop();
          refreshPreview();
        });
      } else {
        btn.className = 'btn-buy';
        btn.textContent = `${fmt(bikeDef.cost)} мон.`;
        btn.disabled = state.coins < bikeDef.cost;
        btn.addEventListener('click', () => buyBike(bikeDef.id));
      }
      action.appendChild(btn);

      item.appendChild(info);
      item.appendChild(action);
      bikeList.appendChild(item);
    });
  }

  function buyMap(id) {
    const map = getMap(id);
    if (state.ownedMaps.includes(id)) return;
    if (state.coins < map.cost) return;
    state.coins -= map.cost;
    state.ownedMaps.push(id);
    state.selectedMap = id;
    saveState();
    updateWallet();
    renderShop();
    updateHUD();
    refreshPreview();
  }

  function buyBike(id) {
    const b = getBike(id);
    if (state.ownedBikes.includes(id)) return;
    if (state.coins < b.cost) return;
    state.coins -= b.cost;
    state.ownedBikes.push(id);
    state.selectedBike = id;
    saveState();
    updateWallet();
    renderShop();
    refreshPreview();
  }

  function refreshPreview() {
    // If not running, reset preview position to show selected map/bike
    if (!game.running) {
      resetBike();
      render();
    }
  }

  // ---------- Events ----------
  startBtn.addEventListener('click', () => {
    if (game.running && game.paused) {
      togglePause();
      return;
    }
    startRide();
  });

  resetBtn.addEventListener('click', () => {
    const ok = window.confirm('Сбросить монеты, покупки и рекорд?');
    if (!ok) return;
    state = defaultState();
    saveState();
    game.running = false;
    game.paused = false;
    resetBike();
    updateWallet();
    renderShop();
    updateHUD();
    showOverlay('Готовы к поездке?', 'Прогресс сброшен. Нажмите «Старт», чтобы начать заезд.', 'Старт');
    render();
  });

  // Keep HUD fresh
  setInterval(() => {
    updateHUD();
    // periodic save (distance coins are added live)
    saveState();
  }, 1000);

  window.addEventListener('resize', () => {
    // canvas has fixed internal resolution; just re-render
    if (!game.running) render();
  });

  document.addEventListener('visibilitychange', () => {
    if (document.hidden && game.running && !game.paused && !game.crashed && !game.finished) {
      togglePause();
    }
  });
  // ---------- Loop ----------
  function loop(ts) {
    if (!game.lastTime) game.lastTime = ts;
    const dt = ts - game.lastTime;
    game.lastTime = ts;

    update(dt);
    render();
    requestAnimationFrame(loop);
  }

  // ---------- Init ----------
  function init() {
    updateWallet();
    renderShop();
    resetBike();
    updateHUD();
    showOverlay('Готовы к поездке?', 'Нажмите «Старт», чтобы начать заезд. Управляйте газом и наклоном велосипеда.', 'Старт');
    render();
    requestAnimationFrame(loop);
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();


