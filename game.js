(() => {
  'use strict';

  const canvas = document.getElementById('game-canvas');
  const ctx = canvas.getContext('2d');
  const statusElement = document.getElementById('status');
  const routeHintElement = document.getElementById('route-hint');
  const deliveriesElement = document.getElementById('deliveries');
  const collectedCountElement = document.getElementById('collected-count');
  const remainingCountElement = document.getElementById('remaining-count');
  const cargoPanel = document.getElementById('cargo-panel');
  const cargoIcon = document.getElementById('cargo-icon');
  const cargoSupplyElement = document.getElementById('cargo-supply');
  const supplyStock = document.getElementById('supply-stock');
  const dispatchCard = document.querySelector('.dispatch-card');
  const startButton = document.getElementById('start-button');
  const toast = document.getElementById('delivery-toast');
  const roadblockAlert = document.getElementById('roadblock-alert');
  const soundButton = document.querySelector('.sound-toggle');
  const keys = new Set();
  const player = { x: .5, y: .75, angle: 0, speed: 184, moving: false };
  const pickup = { x: .355, y: .37 };
  const dropoff = { x: .705, y: .645 };
  const supplies = [
    { id: 'first-aid-kit', name: 'First Aid Kit', displayName: 'First Aid Kit', code: 'FA' },
    { id: 'medicine-box', name: 'Medicine Box', displayName: 'Medicine Box', code: 'RX' },
    { id: 'oxygen-cylinder', name: 'Oxygen Cylinder', displayName: 'Oxygen Cylinder', code: 'O2' },
    { id: 'emergency-medical-bag', name: 'Emergency Medical Bag', displayName: 'Emergency Bag', code: 'EM' }
  ];
  const collectedSupplyIds = new Set();
  const stockChips = Array.from(supplyStock.querySelectorAll('.stock-chip'));
  const buildings = [
    { x: .058, y: .105, w: .27, h: .225, name: 'SUPPLY DEPOT', type: 'depot', color: '#e5cda9' },
    { x: .672, y: .105, w: .27, h: .225, name: 'NORTHSIDE HEALTH', type: 'clinic', color: '#b8d5c7' },
    { x: .058, y: .70, w: .27, h: .22, name: 'PARKSIDE RESIDENCES', type: 'homes', color: '#d8bba0' },
    { x: .672, y: .70, w: .27, h: .22, name: 'COMMUNITY CLINIC', type: 'clinic', color: '#b5d3c4' }
  ];
  const obstacles = [
    { x: .145, y: .474, w: .053, h: .066, type: 'van', color: '#d3e2d4' },
    { x: .815, y: .535, w: .052, h: .066, type: 'car', color: '#d8b57d' },
    { x: .399, y: .405, w: .018, h: .022, type: 'bollard' },
    { x: .584, y: .566, w: .018, h: .022, type: 'bollard' },
    { x: .37, y: .746, w: .06, h: .04, type: 'planter' },
    { x: .60, y: .20, w: .06, h: .04, type: 'planter' }
  ];
  const roadblocks = [
    { x: .365, y: .59, w: .018, h: .065, type: 'construction', label: 'Construction barriers', phase: 0, activeDuration: 8, cycle: 24, active: false },
    { x: .475, y: .455, w: .05, h: .038, type: 'fallen-object', label: 'Fallen objects', phase: 6, activeDuration: 8, cycle: 24, active: false },
    { x: .407, y: .337, w: .024, h: .07, type: 'closed-gate', label: 'Closed gates', phase: 12, activeDuration: 8, cycle: 24, active: false },
    { x: .625, y: .505, w: .075, h: .03, type: 'emergency', label: 'Emergency blockades', phase: 18, activeDuration: 8, cycle: 24, active: false }
  ];
  const trees = [
    [.375, .17], [.625, .17], [.37, .255], [.625, .27],
    [.375, .84], [.625, .83], [.36, .915], [.635, .915],
    [.035, .40], [.965, .365], [.035, .64], [.965, .67]
  ];

  let width = 0;
  let height = 0;
  let pixelRatio = 1;
  let active = false;
  let missionCompleted = false;
  let carriedSupply = null;
  let deliveries = 0;
  let lastTime = 0;
  let animationTime = 0;
  let deliveryEffectStartedAt = null;
  let missionElapsed = 0;
  let toastTimer = 0;
  let audioContext = null;
  let soundEnabled = false;

  const X = (value) => value * width;
  const Y = (value) => value * height;

  function getSpriteScale() {
    return Math.min(1.25, width / 800);
  }

  function getNextSupply() {
    return supplies.find((supply) => !collectedSupplyIds.has(supply.id)) || null;
  }

  function updateSupplyHud() {
    cargoIcon.textContent = carriedSupply ? carriedSupply.code : '—';
    cargoSupplyElement.textContent = carriedSupply ? carriedSupply.displayName.toUpperCase() : 'EMPTY';
    cargoPanel.classList.toggle('is-carrying', Boolean(carriedSupply));
    collectedCountElement.textContent = `${String(collectedSupplyIds.size).padStart(2, '0')}/${String(supplies.length).padStart(2, '0')}`;
    deliveriesElement.textContent = `${String(deliveries).padStart(2, '0')}/${String(supplies.length).padStart(2, '0')}`;
    remainingCountElement.textContent = String(supplies.length - deliveries).padStart(2, '0');

    const nextSupply = getNextSupply();
    for (const chip of stockChips) {
      const supply = supplies.find((item) => item.id === chip.dataset.supplyId);
      const isCollected = collectedSupplyIds.has(supply.id);
      chip.classList.toggle('is-carrying', Boolean(carriedSupply && carriedSupply.id === supply.id));
      chip.classList.toggle('is-collected', isCollected && (!carriedSupply || carriedSupply.id !== supply.id));
      chip.classList.toggle('is-next', !isCollected && nextSupply.id === supply.id);
      chip.setAttribute('aria-label', `${supply.name}: ${isCollected ? 'collected' : 'available'}`);
    }
  }

  function updateMissionObjective() {
    if (missionCompleted) {
      statusElement.textContent = 'Mission complete!';
      return;
    }

    if (!active) {
      statusElement.textContent = 'Start delivery route';
      return;
    }

    if (carriedSupply) {
      statusElement.textContent = `Deliver ${carriedSupply.displayName}`;
      return;
    }

    const nextSupply = getNextSupply();
    statusElement.textContent = nextSupply
      ? `Collect ${nextSupply.displayName}`
      : 'All supplies delivered';
  }

  function updateRouteHint() {
    const nextSupply = getNextSupply();
    let hint = '';
    let isInteractive = false;

    if (missionCompleted) {
      hint = 'ALL SUPPLIES DELIVERED · MISSION COMPLETE';
    } else if (carriedSupply) {
      if (active && nearTarget(dropoff)) {
        hint = `PRESS E TO DELIVER ${carriedSupply.displayName.toUpperCase()}`;
        isInteractive = true;
      } else {
        hint = `COMMUNITY CLINIC · ${carriedSupply.displayName.toUpperCase()}`;
      }
    } else if (nextSupply && active && nearTarget(pickup)) {
      hint = `PRESS E TO COLLECT ${nextSupply.displayName.toUpperCase()}`;
      isInteractive = true;
    } else if (nextSupply) {
      hint = `DEPOT: ${nextSupply.name.toUpperCase()}`;
    } else {
      hint = 'ALL SUPPLIES DELIVERED';
    }

    if (routeHintElement.textContent !== hint) routeHintElement.textContent = hint;
    routeHintElement.classList.toggle('is-interactive', isInteractive);
  }

  function resize() {
    const rect = canvas.getBoundingClientRect();
    pixelRatio = Math.min(window.devicePixelRatio || 1, 2);
    width = rect.width;
    height = rect.height;
    canvas.width = Math.round(width * pixelRatio);
    canvas.height = Math.round(height * pixelRatio);
    ctx.setTransform(pixelRatio, 0, 0, pixelRatio, 0, 0);
    render(performance.now());
  }

  function roundedRect(x, y, w, h, radius, fill, stroke) {
    const r = Math.min(radius, w / 2, h / 2);
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
    if (fill) {
      ctx.fillStyle = fill;
      ctx.fill();
    }
    if (stroke) {
      ctx.strokeStyle = stroke;
      ctx.stroke();
    }
  }

  function drawGround() {
    const ground = ctx.createLinearGradient(0, 0, width, height);
    ground.addColorStop(0, '#9bb98a');
    ground.addColorStop(.52, '#8eae81');
    ground.addColorStop(1, '#82a77a');
    ctx.fillStyle = ground;
    ctx.fillRect(0, 0, width, height);

    for (let row = 0; row < 17; row++) {
      for (let column = 0; column < 26; column++) {
        const x = (column + (row % 2) * .5) * width / 25;
        const y = row * height / 16;
        const wobble = Math.sin(column * 23 + row * 7) * 2;
        ctx.fillStyle = (column + row) % 3 === 0 ? 'rgba(230, 239, 191, .11)' : 'rgba(50, 93, 65, .07)';
        ctx.beginPath();
        ctx.ellipse(x + wobble, y, 1.5, 1, 0, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    ctx.fillStyle = 'rgba(221, 229, 184, .14)';
    ctx.fillRect(0, Y(.346), width, Y(.014));
    ctx.fillRect(0, Y(.643), width, Y(.014));
  }

  function drawRoads() {
    const sidewalk = '#c9c8ac';
    const road = '#606d68';
    const roadHighlight = 'rgba(241, 238, 210, .16)';

    ctx.fillStyle = 'rgba(38, 53, 47, .12)';
    ctx.fillRect(0, Y(.375), width, Y(.255));
    ctx.fillRect(X(.405), 0, X(.19), height);
    ctx.fillRect(X(.27), Y(.318), X(.20), Y(.094));
    ctx.fillRect(X(.53), Y(.318), X(.20), Y(.094));
    ctx.fillRect(X(.27), Y(.588), X(.20), Y(.12));
    ctx.fillRect(X(.53), Y(.588), X(.22), Y(.12));

    ctx.fillStyle = sidewalk;
    ctx.fillRect(0, Y(.38), width, Y(.24));
    ctx.fillRect(X(.41), 0, X(.18), height);
    ctx.fillRect(X(.275), Y(.32), X(.195), Y(.09));
    ctx.fillRect(X(.53), Y(.32), X(.195), Y(.09));
    ctx.fillRect(X(.275), Y(.59), X(.195), Y(.115));
    ctx.fillRect(X(.53), Y(.59), X(.215), Y(.115));

    ctx.fillStyle = road;
    ctx.fillRect(0, Y(.395), width, Y(.21));
    ctx.fillRect(X(.425), 0, X(.15), height);
    ctx.fillRect(X(.29), Y(.335), X(.15), Y(.075));
    ctx.fillRect(X(.56), Y(.335), X(.15), Y(.075));
    ctx.fillRect(X(.29), Y(.59), X(.15), Y(.075));
    ctx.fillRect(X(.56), Y(.59), X(.17), Y(.075));

    ctx.fillStyle = roadHighlight;
    ctx.fillRect(0, Y(.399), width, 2);
    ctx.fillRect(X(.429), 0, 2, height);
    ctx.fillStyle = 'rgba(245, 239, 199, .68)';
    ctx.fillRect(0, Y(.392), width, 2);
    ctx.fillRect(0, Y(.606), width, 2);
    ctx.fillRect(X(.419), 0, 2, height);
    ctx.fillRect(X(.579), 0, 2, height);

    ctx.save();
    ctx.setLineDash([12, 12]);
    ctx.lineWidth = Math.max(1, width * .0014);
    ctx.strokeStyle = 'rgba(240, 233, 190, .7)';
    ctx.beginPath();
    ctx.moveTo(0, Y(.5));
    ctx.lineTo(width, Y(.5));
    ctx.moveTo(X(.5), 0);
    ctx.lineTo(X(.5), height);
    ctx.stroke();
    ctx.restore();

    for (const [x, y] of [[.435, .41], [.565, .41], [.435, .59], [.565, .59]]) {
      roundedRect(X(x), Y(y), X(.014), Y(.012), 2, '#d4cda9');
      roundedRect(X(x + .018), Y(y), X(.014), Y(.012), 2, '#d4cda9');
      roundedRect(X(x + .036), Y(y), X(.014), Y(.012), 2, '#d4cda9');
    }
  }

  function drawBuilding(building) {
    const x = X(building.x);
    const y = Y(building.y);
    const w = X(building.w);
    const h = Y(building.h);
    const wall = building.color;

    ctx.save();
    ctx.shadowColor = 'rgba(39, 57, 43, .23)';
    ctx.shadowBlur = 9;
    ctx.shadowOffsetY = 5;
    roundedRect(x, y, w, h, 5, '#667661');
    ctx.restore();
    roundedRect(x - 2, y - 2, w + 4, h + 4, 5, '#ddd8ba', '#6f7a68');
    roundedRect(x + 4, y + 4, w - 8, h - 8, 3, wall, '#a49f82');

    const roofX = x + w * .1;
    const roofY = y + h * .14;
    const roofW = w * .8;
    const roofH = h * .57;
    roundedRect(roofX, roofY, roofW, roofH, 3, building.type === 'depot' ? '#d4bb91' : '#a9c8b7');
    ctx.fillStyle = 'rgba(255,255,255,.19)';
    ctx.fillRect(roofX + 4, roofY + 3, roofW - 8, 2);

    ctx.fillStyle = 'rgba(69, 92, 80, .2)';
    const windowCount = building.type === 'homes' ? 4 : 3;
    for (let i = 0; i < windowCount; i++) {
      const wx = roofX + 7 + i * (roofW - 18) / Math.max(1, windowCount - 1);
      roundedRect(wx, roofY + roofH * .25, Math.max(5, w * .043), Math.max(5, h * .12), 1.5, '#718f84');
      ctx.fillStyle = 'rgba(241, 248, 217, .55)';
      ctx.fillRect(wx + 1, roofY + roofH * .25 + 1, Math.max(3, w * .043 - 3), 1.5);
      ctx.fillStyle = 'rgba(69, 92, 80, .2)';
    }

    if (building.type === 'depot' || building.type === 'clinic') {
      const markX = roofX + roofW * .5;
      const markY = roofY + roofH * .64;
      roundedRect(markX - 7, markY - 7, 14, 14, 3, building.type === 'depot' ? '#426b5a' : '#f0f3db');
      ctx.fillStyle = building.type === 'depot' ? '#eaf2d7' : '#3f7b65';
      ctx.fillRect(markX - 1.5, markY - 5, 3, 10);
      ctx.fillRect(markX - 5, markY - 1.5, 10, 3);
    } else {
      roundedRect(roofX + roofW * .35, roofY + roofH * .54, roofW * .3, roofH * .19, 2, '#9c725e');
    }

    const doorX = x + w * .5;
    const doorY = y + h - 10;
    roundedRect(doorX - 4, doorY, 8, 10, 2, '#806e59');
    ctx.fillStyle = '#d9d4b8';
    ctx.beginPath();
    ctx.arc(doorX + 2, doorY + 5, 1, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#455d50';
    ctx.font = `500 ${Math.max(6, width * .008)}px "DM Mono", monospace`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(building.name, x + w / 2, y + h - 3);
    ctx.restore();
  }

  function drawTree(u, v, size) {
    const x = X(u);
    const y = Y(v);
    const radius = Math.max(4, width * size);
    ctx.fillStyle = 'rgba(37, 57, 42, .2)';
    ctx.beginPath();
    ctx.ellipse(x + 3, y + radius * .8, radius * 1.04, radius * .48, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#76684d';
    ctx.fillRect(x - 2, y - 1, 4, radius * .9);
    const canopy = ctx.createRadialGradient(x - radius * .25, y - radius * .25, 1, x, y, radius);
    canopy.addColorStop(0, '#a5c78b');
    canopy.addColorStop(1, '#527d5b');
    ctx.fillStyle = canopy;
    ctx.beginPath();
    ctx.arc(x, y, radius, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(224, 238, 185, .3)';
    ctx.beginPath();
    ctx.arc(x - radius * .24, y - radius * .28, radius * .28, 0, Math.PI * 2);
    ctx.fill();
  }

  function drawPlanter(obstacle) {
    const x = X(obstacle.x);
    const y = Y(obstacle.y);
    const w = X(obstacle.w);
    const h = Y(obstacle.h);
    roundedRect(x + 2, y + 3, w, h, 4, 'rgba(45, 59, 45, .2)');
    roundedRect(x, y, w, h, 4, '#a68d69', '#776e52');
    roundedRect(x + 3, y + 3, w - 6, h - 6, 3, '#668260');
    for (let i = 0; i < 4; i++) {
      drawTinyShrub(x + 7 + i * (w - 14) / 3, y + h * .5, Math.max(3, h * .35));
    }
  }

  function drawTinyShrub(x, y, radius) {
    ctx.fillStyle = '#527753';
    ctx.beginPath();
    ctx.arc(x, y, radius, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(212, 232, 176, .55)';
    ctx.beginPath();
    ctx.arc(x - radius * .2, y - radius * .25, radius * .32, 0, Math.PI * 2);
    ctx.fill();
  }

  function drawCar(obstacle) {
    const x = X(obstacle.x);
    const y = Y(obstacle.y);
    const w = X(obstacle.w);
    const h = Y(obstacle.h);
    ctx.save();
    ctx.shadowColor = 'rgba(26, 39, 37, .3)';
    ctx.shadowBlur = 4;
    ctx.shadowOffsetY = 3;
    roundedRect(x, y, w, h, 5, obstacle.color, '#69796e');
    ctx.restore();
    roundedRect(x + w * .2, y + h * .17, w * .6, h * .65, 4, '#738a82', '#53675f');
    ctx.fillStyle = 'rgba(225, 238, 218, .65)';
    ctx.fillRect(x + w * .27, y + h * .23, w * .46, h * .04);
    roundedRect(x - 2, y + h * .18, 3, h * .18, 1, '#333f3c');
    roundedRect(x + w - 1, y + h * .18, 3, h * .18, 1, '#333f3c');
    roundedRect(x - 2, y + h * .66, 3, h * .18, 1, '#333f3c');
    roundedRect(x + w - 1, y + h * .66, 3, h * .18, 1, '#333f3c');
    ctx.fillStyle = '#f2d38e';
    ctx.fillRect(x + w * .15, y + 2, w * .17, 2);
    ctx.fillRect(x + w * .68, y + 2, w * .17, 2);
  }

  function drawBollard(obstacle) {
    const x = X(obstacle.x);
    const y = Y(obstacle.y);
    const w = X(obstacle.w);
    const h = Y(obstacle.h);
    roundedRect(x, y + h * .6, w, h * .4, 2, 'rgba(44, 58, 49, .24)');
    roundedRect(x + w * .18, y, w * .64, h * .78, 3, '#d59064', '#805a47');
    ctx.fillStyle = '#f3e5bc';
    ctx.fillRect(x + w * .2, y + h * .22, w * .6, Math.max(1, h * .12));
  }

  function drawObstacle(obstacle) {
    if (obstacle.type === 'planter') drawPlanter(obstacle);
    else if (obstacle.type === 'bollard') drawBollard(obstacle);
    else drawCar(obstacle);
  }

  function drawBoundary() {
    ctx.strokeStyle = 'rgba(242, 240, 211, .7)';
    ctx.lineWidth = Math.max(1, width * .002);
    ctx.setLineDash([4, 5]);
    ctx.strokeRect(X(.015), Y(.075), X(.97), Y(.89));
    ctx.setLineDash([]);

    for (let i = 0; i < 31; i++) {
      const x = X(.025 + i * .95 / 30);
      for (const y of [.075, .965]) {
        roundedRect(x - 1, Y(y) - 2, 3, 5, 1, '#e1d8b6');
      }
    }
  }

  function drawRoadblocks() {
    for (const roadblock of roadblocks) {
      if (!roadblock.active) continue;
      const x = X(roadblock.x);
      const y = Y(roadblock.y);
      const w = X(roadblock.w);
      const h = Y(roadblock.h);
      const centerX = x + w / 2;
      const centerY = y + h / 2;

      ctx.save();
      if (roadblock.type === 'construction') {
        roundedRect(x - 3, y - 3, w + 6, h + 6, 3, '#544c3e');
        roundedRect(x, y, w, h, 2, '#c47c4c', '#765a40');
        ctx.beginPath();
        ctx.rect(x, y, w, h);
        ctx.clip();
        ctx.strokeStyle = '#f3e4bd';
        ctx.lineWidth = Math.max(2, width * .004);
        for (let offset = -h; offset < w + h; offset += Math.max(8, width * .018)) {
          ctx.beginPath();
          ctx.moveTo(x + offset, y + h);
          ctx.lineTo(x + offset + h, y);
          ctx.stroke();
        }
      } else if (roadblock.type === 'fallen-object') {
        ctx.translate(centerX, centerY);
        ctx.rotate(-.16);
        roundedRect(-w * .56, -h * .38, w * 1.12, h * .76, h * .3, '#65513a', '#463c2d');
        ctx.strokeStyle = '#a88657';
        ctx.lineWidth = Math.max(1.5, width * .003);
        ctx.beginPath();
        ctx.moveTo(-w * .35, -h * .05);
        ctx.lineTo(w * .3, -h * .05);
        ctx.moveTo(-w * .12, -h * .34);
        ctx.lineTo(-w * .22, -h * .62);
        ctx.moveTo(w * .15, h * .28);
        ctx.lineTo(w * .28, h * .55);
        ctx.stroke();
      } else if (roadblock.type === 'closed-gate') {
        roundedRect(x - 2, y - 2, w + 4, h + 4, 2, '#3f4a43');
        roundedRect(x, y, w, h, 2, '#b8b8a0', '#4b5548');
        ctx.strokeStyle = '#667164';
        ctx.lineWidth = Math.max(1, width * .002);
        ctx.beginPath();
        ctx.moveTo(x + w * .25, y + 1);
        ctx.lineTo(x + w * .25, y + h - 1);
        ctx.moveTo(x + w * .75, y + 1);
        ctx.lineTo(x + w * .75, y + h - 1);
        ctx.stroke();
      } else {
        roundedRect(x - 3, y - 2, w + 6, h + 4, 3, '#343d42', '#e7d2a3');
        ctx.beginPath();
        ctx.rect(x, y, w, h);
        ctx.clip();
        ctx.fillStyle = '#f1ead3';
        ctx.fillRect(x, y, w, h);
        ctx.strokeStyle = '#cf7658';
        ctx.lineWidth = Math.max(2, width * .005);
        for (let offset = -h; offset < w + h; offset += Math.max(8, width * .02)) {
          ctx.beginPath();
          ctx.moveTo(x + offset, y + h);
          ctx.lineTo(x + offset + h, y);
          ctx.stroke();
        }
        const beaconRadius = Math.max(1.5, width * .003);
        ctx.fillStyle = Math.sin(animationTime * .012) > 0 ? '#f05d52' : '#5eb9e8';
        ctx.beginPath();
        ctx.arc(centerX, centerY, beaconRadius, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }
  }

  function updateRoadblockStatus() {
    const activeRoadblocks = roadblocks.filter((roadblock) => roadblock.active);
    const count = activeRoadblocks.length;
    roadblockAlert.classList.toggle('hidden', count === 0);
    if (!count) return;

    roadblockAlert.textContent = `${count} ROADBLOCK${count === 1 ? '' : 'S'} ACTIVE · FIND A DETOUR`;
    roadblockAlert.setAttribute('aria-label', `Active roadblocks: ${activeRoadblocks.map((roadblock) => roadblock.label).join(', ')}. Find another route.`);
  }

  function updateRoadblocks() {
    const spriteScale = getSpriteScale();
    const radiusX = 18 * spriteScale / width;
    const radiusY = 18 * spriteScale / height;
    let changed = false;

    for (const roadblock of roadblocks) {
      const timeSincePhase = missionElapsed - roadblock.phase;
      const scheduledActive = timeSincePhase >= 0 && timeSincePhase % roadblock.cycle < roadblock.activeDuration;
      const playerOverlaps = overlapsRect(player.x, player.y, radiusX, radiusY, roadblock);
      const shouldBeActive = scheduledActive && (roadblock.active || !playerOverlaps);
      if (roadblock.active !== shouldBeActive) {
        roadblock.active = shouldBeActive;
        changed = true;
      }
    }

    if (changed) updateRoadblockStatus();
  }

  function drawRoute() {
    if (!carriedSupply && !getNextSupply()) return;
    const points = carriedSupply
      ? [[.355, .37], [.355, .5], [.5, .5], [.5, .645], [.705, .645]]
      : [[player.x, player.y], [.5, .5], [.355, .5], [.355, .37]];

    ctx.save();
    ctx.beginPath();
    ctx.moveTo(X(points[0][0]), Y(points[0][1]));
    for (let i = 1; i < points.length; i++) ctx.lineTo(X(points[i][0]), Y(points[i][1]));
    ctx.setLineDash([5, 6]);
    ctx.lineDashOffset = -animationTime * .018;
    ctx.lineWidth = Math.max(2, width * .0022);
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.strokeStyle = carriedSupply ? 'rgba(255, 213, 127, .75)' : 'rgba(174, 241, 198, .78)';
    ctx.shadowColor = carriedSupply ? 'rgba(255, 213, 127, .3)' : 'rgba(174, 241, 198, .3)';
    ctx.shadowBlur = 5;
    ctx.stroke();
    ctx.restore();
  }

  function drawMarker(target, type, time) {
    const x = X(target.x);
    const y = Y(target.y);
    const isPickup = type === 'pickup';
    const nextSupply = getNextSupply();
    const isActive = isPickup ? !carriedSupply && Boolean(nextSupply) : Boolean(carriedSupply);
    if (!isActive) return;
    const color = isPickup ? '#a9edc3' : '#ffd27b';
    const pulse = 1 + (Math.sin(time * .005) + 1) * .08;

    ctx.save();
    ctx.strokeStyle = isPickup ? 'rgba(169, 237, 195, .42)' : 'rgba(255, 210, 123, .44)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(x, y, 15 * pulse, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = color;
    ctx.shadowColor = color;
    ctx.shadowBlur = 13;
    ctx.beginPath();
    ctx.arc(x, y, 8, 0, Math.PI * 2);
    ctx.fill();
    ctx.shadowBlur = 0;
    if (isPickup && nextSupply) {
      ctx.fillStyle = '#263d31';
      ctx.font = `700 ${Math.max(6, width * .007)}px "DM Mono", monospace`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(nextSupply.code, x, y + .5);
      roundedRect(x + 9, y - 9, 10, 10, 2, '#f4f3dc', '#51694f');
      ctx.fillStyle = '#3e8064';
      ctx.fillRect(x + 13, y - 7, 2, 6);
      ctx.fillRect(x + 11, y - 5, 6, 2);
    } else {
      ctx.fillStyle = '#263d31';
      ctx.fillRect(x - 1.4, y - 5, 2.8, 10);
      ctx.fillRect(x - 5, y - 1.4, 10, 2.8);
    }
    ctx.restore();
  }

  function drawDeliveryEffect(time) {
    if (deliveryEffectStartedAt === null) return;
    const elapsed = time - deliveryEffectStartedAt;
    const duration = 900;
    if (elapsed >= duration) {
      deliveryEffectStartedAt = null;
      return;
    }

    const progress = elapsed / duration;
    const x = X(dropoff.x);
    const y = Y(dropoff.y);
    const alpha = 1 - progress;
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.strokeStyle = '#fff0bd';
    ctx.lineWidth = Math.max(1.5, width * .0025);
    ctx.beginPath();
    ctx.arc(x, y, 10 + progress * 36, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = '#fff0bd';
    for (let i = 0; i < 8; i++) {
      const angle = i * Math.PI / 4;
      const distance = 12 + progress * 25;
      ctx.beginPath();
      ctx.arc(x + Math.cos(angle) * distance, y + Math.sin(angle) * distance, Math.max(1.5, 3 * (1 - progress)), 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  function drawCourier(time) {
    const x = X(player.x);
    const y = Y(player.y);
    const s = getSpriteScale();
    const stride = player.moving ? Math.sin(time * .019) * 3 : 0;
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(player.angle);
    ctx.scale(s, s);
    ctx.fillStyle = 'rgba(29, 48, 39, .28)';
    ctx.beginPath();
    ctx.ellipse(2, 5, 14, 11, 0, 0, Math.PI * 2);
    ctx.fill();

    roundedRect(-5, 4 + stride, 5, 10, 2, '#30443b');
    roundedRect(1, 4 - stride, 5, 10, 2, '#30443b');
    roundedRect(-6, 11 + stride, 6, 3, 1.5, '#e9e9d8');
    roundedRect(1, 11 - stride, 6, 3, 1.5, '#e9e9d8');

    roundedRect(-10, -4 + stride * .35, 4, 10, 2, '#d6e8d9', '#779587');
    roundedRect(6, -4 - stride * .35, 4, 10, 2, '#d6e8d9', '#779587');
    roundedRect(-7, -5, 14, 14, 5, '#f4f3e5', '#768b7b');
    roundedRect(-7, -1, 14, 6, 3, '#e8ead9');
    roundedRect(5, -2, 7, 10, 2.5, '#39866a', '#245b4c');
    roundedRect(6, 0, 5, 2, 1, '#e2f1d8');
    roundedRect(7.5, -1.5, 2, 5, 1, '#e2f1d8');

    ctx.fillStyle = '#e5b184';
    ctx.beginPath();
    ctx.arc(0, -9, 6.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#3a5146';
    ctx.beginPath();
    ctx.arc(0, -10.5, 6.6, Math.PI, Math.PI * 2);
    ctx.lineTo(6.6, -8);
    ctx.quadraticCurveTo(0, -5.8, -6.6, -8);
    ctx.closePath();
    ctx.fill();
    roundedRect(-3, -12, 6, 2, 1, '#d3ecbd');
    roundedRect(-1, -14, 2, 6, 1, '#d3ecbd');
    ctx.fillStyle = '#4c4a3f';
    ctx.beginPath();
    ctx.arc(-2.2, -8.1, .7, 0, Math.PI * 2);
    ctx.arc(2.2, -8.1, .7, 0, Math.PI * 2);
    ctx.fill();

    if (carriedSupply) {
      ctx.strokeStyle = 'rgba(255, 211, 128, .95)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(0, 0, 22, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.restore();
  }

  function drawSmallDetails() {
    ctx.fillStyle = 'rgba(245, 240, 211, .53)';
    ctx.font = `500 ${Math.max(7, width * .008)}px "DM Mono", monospace`;
    ctx.textAlign = 'center';
    ctx.fillText('NORTH AVE', X(.79), Y(.385));
    ctx.save();
    ctx.translate(X(.595), Y(.22));
    ctx.rotate(Math.PI / 2);
    ctx.fillText('PARK ST', 0, 0);
    ctx.restore();

    for (const [u, v] of [[.22, .39], [.77, .39], [.22, .61], [.79, .61]]) {
      ctx.fillStyle = '#f4ead1';
      ctx.beginPath();
      ctx.arc(X(u), Y(v), Math.max(2, width * .0032), 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#54755a';
      ctx.beginPath();
      ctx.arc(X(u), Y(v), Math.max(1, width * .0017), 0, Math.PI * 2);
      ctx.fill();
    }
  }

  function render(time) {
    if (!width || !height) return;
    drawGround();
    drawRoads();
    drawBoundary();
    drawRoute();
    for (const tree of trees) drawTree(tree[0], tree[1], .016);
    for (const building of buildings) drawBuilding(building);
    for (const obstacle of obstacles) drawObstacle(obstacle);
    drawSmallDetails();
    drawRoadblocks();
    drawMarker(pickup, 'pickup', time);
    drawMarker(dropoff, 'dropoff', time);
    drawCourier(time);
    drawDeliveryEffect(time);
  }

  function overlapsRect(x, y, radiusX, radiusY, rect) {
    return x + radiusX > rect.x && x - radiusX < rect.x + rect.w &&
      y + radiusY > rect.y && y - radiusY < rect.y + rect.h;
  }

  function circleOverlapsPlayer(x, y, radius, playerX, playerY, radiusX, radiusY) {
    const dx = Math.max(Math.abs((playerX - x) * width) - radiusX * width, 0);
    const dy = Math.max(Math.abs((playerY - y) * height) - radiusY * height, 0);
    return dx * dx + dy * dy < radius * radius;
  }

  function collidesAt(x, y) {
    const spriteScale = getSpriteScale();
    const radiusX = 18 * spriteScale / width;
    const radiusY = 18 * spriteScale / height;
    if (x - radiusX < .015 || x + radiusX > .985 ||
        y - radiusY < .075 || y + radiusY > .965) return true;

    for (const building of buildings) {
      if (overlapsRect(x, y, radiusX, radiusY, building)) return true;
    }
    for (const obstacle of obstacles) {
      if (overlapsRect(x, y, radiusX, radiusY, obstacle)) return true;
    }
    for (const roadblock of roadblocks) {
      if (roadblock.active && overlapsRect(x, y, radiusX, radiusY, roadblock)) return true;
    }
    for (const [treeX, treeY] of trees) {
      if (circleOverlapsPlayer(treeX, treeY, Math.max(4, width * .016), x, y, radiusX, radiusY)) return true;
    }

    if (!carriedSupply && getNextSupply() &&
        circleOverlapsPlayer(pickup.x, pickup.y, Math.max(4, width * .01), x, y, radiusX, radiusY)) {
      return true;
    }
    return false;
  }

  function nearTarget(target) {
    return Math.hypot((player.x - target.x) * width, (player.y - target.y) * height) < Math.max(24, width * .033);
  }

  function update(delta) {
    if (!active) {
      player.moving = false;
      return;
    }
    missionElapsed += delta;
    updateRoadblocks();

    const left = keys.has('ArrowLeft') || keys.has('a') || keys.has('A');
    const right = keys.has('ArrowRight') || keys.has('d') || keys.has('D');
    const up = keys.has('ArrowUp') || keys.has('w') || keys.has('W');
    const down = keys.has('ArrowDown') || keys.has('s') || keys.has('S');
    let dx = Number(right) - Number(left);
    let dy = Number(down) - Number(up);
    player.moving = false;
    if (dx || dy) {
      const startX = player.x;
      const startY = player.y;
      const length = Math.hypot(dx, dy);
      dx /= length;
      dy /= length;
      player.angle = Math.atan2(dy, dx) + Math.PI / 2;
      const nextX = player.x + dx * player.speed * delta / width;
      const nextY = player.y + dy * player.speed * delta / height;
      if (!collidesAt(nextX, player.y)) player.x = nextX;
      if (!collidesAt(player.x, nextY)) player.y = nextY;
      player.moving = player.x !== startX || player.y !== startY;
    }

  }

  function interact() {
    if (!active) return;

    if (carriedSupply) {
      if (!nearTarget(dropoff)) return;
      const deliveredSupply = carriedSupply;
      carriedSupply = null;
      deliveries++;
      deliveryEffectStartedAt = performance.now();
      missionCompleted = deliveries === supplies.length;
      if (missionCompleted) active = false;
      updateSupplyHud();
      updateMissionObjective();
      updateRouteHint();
      toast.textContent = missionCompleted
        ? `Mission complete! All ${supplies.length} medical supplies delivered.`
        : `${deliveredSupply.name} delivered!`;
      toast.classList.remove('hidden');
      toastTimer = missionCompleted ? 4 : 2.2;
      playTone(820, .16);
      return;
    }

    if (!nearTarget(pickup)) return;
    const supply = getNextSupply();
    if (!supply) {
      updateRouteHint();
      return;
    }
    collectedSupplyIds.add(supply.id);
    carriedSupply = supply;
    updateSupplyHud();
    updateMissionObjective();
    updateRouteHint();
    toast.textContent = `${supply.name} picked up!`;
    toast.classList.remove('hidden');
    toastTimer = 1.8;
    playTone(680, .12);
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

  function frame(time) {
    const delta = Math.min((time - lastTime) / 1000, .04);
    lastTime = time;
    animationTime = time;
    update(delta);
    if (toastTimer > 0) {
      toastTimer -= delta;
      if (toastTimer <= 0) toast.classList.add('hidden');
    }
    render(time);
    updateRouteHint();
    requestAnimationFrame(frame);
  }

  startButton.addEventListener('click', () => {
    if (active) return;
    active = true;
    missionElapsed = 0;
    updateRoadblocks();
    dispatchCard.classList.add('is-active');
    startButton.querySelector('span').textContent = 'Route in progress';
    startButton.querySelector('span:last-child').textContent = '✓';
    startButton.setAttribute('aria-label', 'Delivery route in progress');
    updateMissionObjective();
    startButton.disabled = true;
    updateRouteHint();
    playTone(520, .1);
  });

  soundButton.addEventListener('click', () => {
    soundEnabled = !soundEnabled;
    soundButton.setAttribute('aria-pressed', String(soundEnabled));
    soundButton.querySelector('.sound-label').textContent = soundEnabled ? 'SOUND ON' : 'SOUND OFF';
    if (soundEnabled) playTone(520, .08);
  });

  window.addEventListener('keydown', (event) => {
    if (['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', ' '].includes(event.key)) event.preventDefault();
    if (event.key.toLowerCase() === 'e' && !event.repeat) {
      event.preventDefault();
      interact();
      return;
    }
    keys.add(event.key);
    if (event.key === ' ' && !active) startButton.click();
  });
  window.addEventListener('keyup', (event) => keys.delete(event.key));
  window.addEventListener('blur', () => keys.clear());
  window.addEventListener('resize', resize);

  resize();
  updateSupplyHud();
  updateRouteHint();
  lastTime = performance.now();
  requestAnimationFrame(frame);
})();
