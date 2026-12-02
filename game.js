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
  const soundButton = document.querySelector('.sound-toggle');
  const overlay = document.getElementById('screen-overlay');
  const screenTitle = document.getElementById('screen-title');
  const screenKicker = document.getElementById('screen-kicker');
  const screenBody = document.getElementById('screen-body');
  const screenContent = document.getElementById('screen-content');
  const screenActions = document.getElementById('screen-actions');
  const pauseButton = document.getElementById('pause-button');
  const healthValueElement = document.getElementById('health-value');
  const healthBarElement = document.getElementById('health-bar');
  const timerValueElement = document.getElementById('timer-value');
  const scoreValueElement = document.getElementById('score-value');
  const pickupLabel = document.getElementById('pickup-label');
  const deliveryLabel = document.getElementById('delivery-label');
  const levelLabelElement = document.getElementById('level-label');
  const objectiveLabelElement = document.getElementById('objective-label');
  const currentLevelNote = document.getElementById('current-level-note');
  const routePickupName = document.getElementById('route-pickup-name');
  const routeDropoffName = document.getElementById('route-dropoff-name');
  const dispatchOrder = document.getElementById('dispatch-order');
  const keys = new Set();
  const player = { x: .5, y: .75, angle: 0, speed: 184, moving: false };
  const supplyCatalog = [
    { id: 'first-aid-kit', name: 'First Aid Kit', displayName: 'First Aid Kit', code: 'FA' },
    { id: 'medicine-box', name: 'Medicine Box', displayName: 'Medicine Box', code: 'RX' },
    { id: 'oxygen-cylinder', name: 'Oxygen Cylinder', displayName: 'Oxygen Cylinder', code: 'O2' },
    { id: 'emergency-medical-bag', name: 'Emergency Medical Bag', displayName: 'Emergency Bag', code: 'EM' },
    { id: 'trauma-pack', name: 'Trauma Pack', displayName: 'Trauma Pack', code: 'TP' },
    { id: 'insulin-cooler', name: 'Insulin Cooler', displayName: 'Insulin Cooler', code: 'IC' },
    { id: 'surgical-kit', name: 'Surgical Kit', displayName: 'Surgical Kit', code: 'SK' },
    { id: 'blood-unit', name: 'Blood Unit', displayName: 'Blood Unit', code: 'BU' }
  ];
  const levels = [
    {
      title: 'Medical Supply Training',
      difficulty: 'Beginner',
      timeLimit: 0,
      maxHealth: 100,
      damageEnabled: false,
      pickup: { x: .355, y: .37, name: 'SUPPLY ROOM' },
      destinations: [{ id: 'clinic', name: 'MEDICAL CLINIC', x: .705, y: .645 }],
      supplyIds: ['first-aid-kit', 'medicine-box', 'oxygen-cylinder', 'emergency-medical-bag'],
      paths: [[0, .38, 1, .24], [.41, .29, .18, .52], [.275, .32, .195, .09], [.56, .59, .215, .115]],
      buildings: [
        { x: .058, y: .105, w: .27, h: .225, name: 'SUPPLY ROOM', type: 'depot', color: '#e5cda9' },
        { x: .672, y: .70, w: .27, h: .22, name: 'MEDICAL CLINIC', type: 'clinic', color: '#b5d3c4' }
      ],
      obstacles: [
        { x: .145, y: .474, w: .053, h: .066, type: 'van', color: '#d3e2d4' },
        { x: .815, y: .535, w: .052, h: .066, type: 'car', color: '#d8b57d' },
        { x: .37, y: .746, w: .06, h: .04, type: 'planter' },
        { x: .60, y: .20, w: .06, h: .04, type: 'planter' }
      ],
      roadblocks: [{ x: .445, y: .455, w: .11, h: .04, type: 'construction', active: true }],
      trees: [[.375, .17], [.625, .17], [.37, .255], [.625, .27], [.375, .84], [.625, .83], [.36, .915], [.635, .915]]
    },
    {
      title: 'Changing Roads',
      difficulty: 'Easy',
      timeLimit: 210,
      maxHealth: 100,
      damageEnabled: false,
      geometryShift: true,
      pickup: { x: .28, y: .37, name: 'SUPPLY HUB' },
      destinations: [
        { id: 'north-wing', name: 'NORTH WING', x: .76, y: .28 },
        { id: 'lab', name: 'DIAGNOSTIC LAB', x: .77, y: .70 }
      ],
      supplyIds: ['first-aid-kit', 'medicine-box', 'oxygen-cylinder', 'emergency-medical-bag', 'trauma-pack'],
      paths: [[0, .40, 1, .20], [.43, .12, .14, .78], [.22, .29, .25, .12], [.56, .29, .24, .12], [.56, .58, .24, .12], [.22, .58, .25, .12]],
      buildings: [
        { x: .05, y: .11, w: .27, h: .21, name: 'SUPPLY HUB', type: 'depot', color: '#e5cda9' },
        { x: .68, y: .10, w: .27, h: .21, name: 'NORTH WING', type: 'clinic', color: '#b5d3c4' },
        { x: .68, y: .70, w: .27, h: .21, name: 'DIAGNOSTIC LAB', type: 'clinic', color: '#c4d2b4' },
        { x: .05, y: .70, w: .27, h: .21, name: 'STAFF AREA', type: 'homes', color: '#d8bba0' }
      ],
      obstacles: [
        { x: .18, y: .48, w: .055, h: .065, type: 'van', color: '#d3e2d4' },
        { x: .80, y: .47, w: .055, h: .065, type: 'car', color: '#d8b57d' },
        { x: .34, y: .73, w: .065, h: .045, type: 'planter' }
      ],
      roadblocks: [
        { x: .46, y: .44, w: .08, h: .04, type: 'construction', active: true, cycle: 13, duration: 7, phase: 0, shiftX: .08, shiftSpeed: .8 },
        { x: .60, y: .58, w: .07, h: .035, type: 'gate', active: false, cycle: 13, duration: 6, phase: 6 }
      ],
      trees: [[.37, .22], [.63, .22], [.37, .83], [.63, .83], [.035, .66], [.96, .36]]
    },
    {
      title: 'Emergency Response',
      difficulty: 'Intermediate',
      timeLimit: 180,
      maxHealth: 85,
      damageEnabled: true,
      randomRoadblocks: true,
      pickup: { x: .50, y: .78, name: 'EMERGENCY DEPOT' },
      destinations: [
        { id: 'ward', name: 'EMERGENCY WARD', x: .17, y: .47 },
        { id: 'icu', name: 'INTENSIVE CARE', x: .83, y: .47 },
        { id: 'pediatrics', name: 'PEDIATRICS', x: .78, y: .75 }
      ],
      supplyIds: ['first-aid-kit', 'medicine-box', 'oxygen-cylinder', 'trauma-pack', 'insulin-cooler', 'blood-unit'],
      paths: [[0, .38, 1, .20], [0, .61, 1, .14], [.42, .12, .16, .78], [.23, .27, .20, .11], [.57, .27, .20, .11], [.23, .61, .20, .11], [.57, .61, .22, .11]],
      buildings: [
        { x: .04, y: .10, w: .26, h: .20, name: 'EMERGENCY WARD', type: 'clinic', color: '#b5d3c4' },
        { x: .70, y: .10, w: .26, h: .20, name: 'INTENSIVE CARE', type: 'clinic', color: '#c4d2b4' },
        { x: .04, y: .72, w: .26, h: .19, name: 'AMBULANCE BAY', type: 'depot', color: '#e5cda9' },
        { x: .70, y: .72, w: .26, h: .19, name: 'PEDIATRICS', type: 'clinic', color: '#b5d3c4' }
      ],
      obstacles: [
        { x: .20, y: .46, w: .07, h: .065, type: 'van', color: '#d3e2d4', dangerous: true, moving: { axis: 'x', amplitude: .07, speed: 1.2, phase: 0 } },
        { x: .73, y: .60, w: .065, h: .06, type: 'car', color: '#d8b57d', dangerous: true, moving: { axis: 'y', amplitude: .06, speed: 1.5, phase: 2 } },
        { x: .37, y: .72, w: .07, h: .045, type: 'planter' },
        { x: .60, y: .25, w: .07, h: .045, type: 'planter' }
      ],
      roadblocks: [
        { x: .42, y: .43, w: .08, h: .04, type: 'construction', active: true, random: true, minActive: 6, maxActive: 11, minInactive: 4, maxInactive: 8, dangerous: true },
        { x: .58, y: .60, w: .08, h: .04, type: 'emergency', active: false, random: true, minActive: 5, maxActive: 9, minInactive: 5, maxInactive: 8, dangerous: true }
      ],
      trees: [[.36, .22], [.64, .22], [.36, .85], [.64, .85], [.035, .66], [.965, .33]]
    },
    {
      title: 'Critical Infrastructure',
      difficulty: 'Hard',
      timeLimit: 150,
      maxHealth: 75,
      damageEnabled: true,
      randomRoadblocks: true,
      pickup: { x: .17, y: .79, name: 'CENTRAL SUPPLY' },
      destinations: [
        { id: 'control', name: 'CONTROL ROOM', x: .81, y: .22 },
        { id: 'surgery', name: 'SURGERY', x: .81, y: .50 },
        { id: 'power', name: 'POWER STATION', x: .81, y: .79 }
      ],
      supplyIds: ['first-aid-kit', 'medicine-box', 'oxygen-cylinder', 'emergency-medical-bag', 'trauma-pack', 'insulin-cooler', 'surgical-kit'],
      paths: [[0, .28, 1, .13], [0, .47, 1, .13], [0, .68, 1, .13], [.20, .12, .12, .78], [.44, .12, .12, .78], [.68, .12, .12, .78]],
      buildings: [
        { x: .04, y: .08, w: .25, h: .17, name: 'CONTROL ROOM', type: 'clinic', color: '#b5d3c4' },
        { x: .74, y: .08, w: .22, h: .17, name: 'POWER STATION', type: 'clinic', color: '#c4d2b4' },
        { x: .04, y: .84, w: .25, h: .12, name: 'SUPPLY DEPOT', type: 'depot', color: '#e5cda9' },
        { x: .74, y: .84, w: .22, h: .12, name: 'SURGERY', type: 'clinic', color: '#b5d3c4' }
      ],
      obstacles: [
        { x: .35, y: .35, w: .07, h: .065, type: 'car', color: '#d8b57d', dangerous: true, moving: { axis: 'y', amplitude: .08, speed: 1.8, phase: .5 } },
        { x: .60, y: .57, w: .07, h: .065, type: 'van', color: '#d3e2d4', dangerous: true, moving: { axis: 'x', amplitude: .09, speed: 1.4, phase: 2 } },
        { x: .31, y: .53, w: .06, h: .05, type: 'planter' },
        { x: .60, y: .29, w: .06, h: .05, type: 'planter' }
      ],
      roadblocks: [
        { x: .42, y: .35, w: .11, h: .035, type: 'gate', active: true, random: true, minActive: 4, maxActive: 8, minInactive: 3, maxInactive: 6, dangerous: true },
        { x: .58, y: .56, w: .11, h: .035, type: 'construction', active: false, random: true, minActive: 4, maxActive: 8, minInactive: 3, maxInactive: 6, dangerous: true },
        { x: .20, y: .62, w: .10, h: .035, type: 'fallen', active: false, random: true, minActive: 4, maxActive: 7, minInactive: 3, maxInactive: 5, dangerous: true }
      ],
      trees: [[.35, .18], [.62, .18], [.35, .88], [.62, .88], [.92, .42]]
    },
    {
      title: 'Final Emergency Mission',
      difficulty: 'Expert',
      timeLimit: 120,
      maxHealth: 65,
      damageEnabled: true,
      randomRoadblocks: true,
      pickup: { x: .50, y: .82, name: 'MOBILE DEPOT' },
      destinations: [
        { id: 'north', name: 'NORTH TRIAGE', x: .16, y: .22 },
        { id: 'east', name: 'EAST ICU', x: .84, y: .22 },
        { id: 'west', name: 'WEST WARD', x: .16, y: .73 },
        { id: 'south', name: 'SOUTH SURGERY', x: .84, y: .73 }
      ],
      supplyIds: ['first-aid-kit', 'medicine-box', 'oxygen-cylinder', 'emergency-medical-bag', 'trauma-pack', 'insulin-cooler', 'surgical-kit', 'blood-unit'],
      paths: [[0, .34, 1, .12], [0, .61, 1, .12], [.43, .10, .14, .80], [.17, .18, .18, .10], [.65, .18, .18, .10], [.17, .68, .18, .10], [.65, .68, .18, .10], [.28, .45, .44, .10]],
      buildings: [
        { x: .03, y: .06, w: .22, h: .17, name: 'NORTH TRIAGE', type: 'clinic', color: '#b5d3c4' },
        { x: .75, y: .06, w: .22, h: .17, name: 'EAST ICU', type: 'clinic', color: '#c4d2b4' },
        { x: .03, y: .77, w: .22, h: .17, name: 'WEST WARD', type: 'clinic', color: '#b5d3c4' },
        { x: .75, y: .77, w: .22, h: .17, name: 'SOUTH SURGERY', type: 'clinic', color: '#c4d2b4' }
      ],
      obstacles: [
        { x: .28, y: .38, w: .075, h: .065, type: 'van', color: '#d3e2d4', dangerous: true, moving: { axis: 'x', amplitude: .09, speed: 2, phase: 0 } },
        { x: .64, y: .62, w: .075, h: .065, type: 'car', color: '#d8b57d', dangerous: true, moving: { axis: 'y', amplitude: .08, speed: 2.2, phase: 1 } },
        { x: .34, y: .64, w: .06, h: .05, type: 'planter' },
        { x: .60, y: .27, w: .06, h: .05, type: 'planter' }
      ],
      roadblocks: [
        { x: .40, y: .35, w: .12, h: .035, type: 'emergency', active: true, random: true, minActive: 3, maxActive: 6, minInactive: 2, maxInactive: 4, dangerous: true },
        { x: .54, y: .60, w: .12, h: .035, type: 'construction', active: false, random: true, minActive: 3, maxActive: 6, minInactive: 2, maxInactive: 4, dangerous: true },
        { x: .19, y: .46, w: .11, h: .035, type: 'gate', active: false, random: true, minActive: 3, maxActive: 5, minInactive: 2, maxInactive: 4, dangerous: true },
        { x: .70, y: .46, w: .11, h: .035, type: 'emergency', active: false, random: true, minActive: 3, maxActive: 5, minInactive: 2, maxInactive: 4, dangerous: true }
      ],
      trees: [[.30, .15], [.70, .15], [.30, .88], [.70, .88]]
    }
  ];

  let currentLevelIndex = 0;
  let currentLevel = levels[0];
  let supplies = [];
  let tasks = [];
  let destinations = [];
  let pickup = currentLevel.pickup;
  let dropoff = currentLevel.destinations[0];
  let buildings = currentLevel.buildings;
  let obstacles = currentLevel.obstacles;
  let roadblocks = currentLevel.roadblocks;
  let trees = currentLevel.trees;
  let paths = currentLevel.paths;
  let stockChips = [];

  let width = 0;
  let height = 0;
  let pixelRatio = 1;
  let active = false;
  let screen = 'main-menu';
  let missionCompleted = false;
  let carriedSupply = null;
  let deliveries = 0;
  let health = 100;
  let remainingTime = 0;
  let elapsedTime = 0;
  let collisionCount = 0;
  let collisionCooldown = 0;
  let finalScore = 0;
  let finalStars = 0;
  let lastTime = 0;
  let animationTime = 0;
  let deliveryEffectStartedAt = null;
  let deliveryEffectTarget = null;
  let pickupEffectStartedAt = null;
  let toastTimer = 0;
  let musicTimer = null;
  let warningTonePlayed = false;
  let audioContext = null;
  let soundEnabled = false;
  const progressStorageKey = 'mediroute-progress-v1';
  const defaultProgress = { unlockedLevel: 1, scores: {}, stars: {} };

  function loadProgress() {
    try {
      const saved = JSON.parse(window.localStorage.getItem(progressStorageKey) || 'null');
      if (!saved || typeof saved !== 'object') return { ...defaultProgress };
      return {
        unlockedLevel: Math.max(1, Math.min(levels.length, Number(saved.unlockedLevel) || 1)),
        scores: saved.scores && typeof saved.scores === 'object' ? saved.scores : {},
        stars: saved.stars && typeof saved.stars === 'object' ? saved.stars : {}
      };
    } catch (error) {
      console.warn('Unable to load MediRoute progress from localStorage.', error);
      return { ...defaultProgress };
    }
  }

  let progress = loadProgress();

  const X = (value) => value * width;
  const Y = (value) => value * height;

  function getSpriteScale() {
    return Math.min(1.25, width / 800);
  }

  function getCurrentTask() {
    return tasks[deliveries] || null;
  }

  function getNextSupply() {
    const task = getCurrentTask();
    return task ? task.supply : null;
  }

  function updateSupplyHud() {
    cargoIcon.textContent = carriedSupply ? carriedSupply.code : '—';
    cargoSupplyElement.textContent = carriedSupply ? carriedSupply.displayName.toUpperCase() : 'EMPTY';
    cargoPanel.classList.toggle('is-carrying', Boolean(carriedSupply));
    const total = String(tasks.length).padStart(2, '0');
    collectedCountElement.textContent = `${String(deliveries + Number(Boolean(carriedSupply))).padStart(2, '0')}/${total}`;
    deliveriesElement.textContent = `${String(deliveries).padStart(2, '0')}/${total}`;
    remainingCountElement.textContent = String(tasks.length - deliveries).padStart(2, '0');

    for (const chip of stockChips) {
      const index = Number(chip.dataset.taskIndex);
      const task = tasks[index];
      const delivered = index < deliveries;
      const carrying = index === deliveries && Boolean(carriedSupply);
      chip.classList.toggle('is-carrying', carrying);
      chip.classList.toggle('is-collected', delivered);
      chip.classList.toggle('is-next', index === deliveries && !carriedSupply);
      chip.setAttribute('aria-label', `${task.supply.name}: ${delivered ? 'delivered' : carrying ? 'carrying' : 'available'}`);
    }
    healthValueElement.textContent = `${Math.ceil(health)}%`;
    healthBarElement.style.width = `${Math.max(0, health / currentLevel.maxHealth * 100)}%`;
    healthBarElement.parentElement.setAttribute('aria-valuenow', String(Math.ceil(health)));
    updateTimerHud();
    scoreValueElement.textContent = String(finalScore).padStart(4, '0');
  }

  function updateTimerHud() {
    timerValueElement.textContent = currentLevel.timeLimit ? formatTime(remainingTime) : 'NO TIMER';
    timerValueElement.classList.toggle('is-warning', Boolean(currentLevel.timeLimit && remainingTime <= 15));
    document.querySelector('.timer-metric').setAttribute(
      'aria-label',
      currentLevel.timeLimit ? `Time remaining: ${formatTime(remainingTime)}` : 'No countdown timer'
    );
  }

  function updateMissionObjective() {
    if (missionCompleted) {
      statusElement.textContent = `${currentLevel.title} complete!`;
      return;
    }

    if (!active) {
      statusElement.textContent = `Begin Level ${currentLevelIndex + 1}`;
      return;
    }

    if (carriedSupply) {
      statusElement.textContent = `Deliver ${carriedSupply.displayName} to ${dropoff.name}`;
      return;
    }

    statusElement.textContent = `Collect ${getNextSupply() ? getNextSupply().displayName : 'all supplies'}`;
  }

  function updateRouteHint() {
    const nextSupply = getNextSupply();
    let hint = '';
    let isInteractive = false;

    if (missionCompleted) {
      hint = 'LEVEL COMPLETE · ALL SUPPLIES DELIVERED';
    } else if (carriedSupply) {
      if (active && nearTarget(dropoff)) {
        hint = `PRESS E TO DELIVER ${carriedSupply.displayName.toUpperCase()}`;
        isInteractive = true;
      } else {
        hint = `MOVE TO ${dropoff.name} · PRESS E TO DELIVER`;
      }
    } else if (nextSupply && active && nearTarget(pickup)) {
      hint = `PRESS E TO COLLECT ${nextSupply.displayName.toUpperCase()}`;
      isInteractive = true;
    } else if (nextSupply) {
      hint = active
        ? `MOVE TO ${pickup.name} · WASD / ARROWS`
        : 'WASD / ARROWS MOVE · E INTERACT';
    } else {
      hint = 'ALL SUPPLIES DELIVERED';
    }

    if (routeHintElement.textContent !== hint) routeHintElement.textContent = hint;
    routeHintElement.classList.toggle('is-interactive', isInteractive);
  }

  function formatTime(seconds) {
    const safeSeconds = Math.max(0, Math.ceil(seconds));
    return `${String(Math.floor(safeSeconds / 60)).padStart(2, '0')}:${String(safeSeconds % 60).padStart(2, '0')}`;
  }

  function getDestinationFor(task) {
    return destinations.find((destination) => destination.id === task.destinationId) || destinations[0];
  }

  function updateLocationLabels() {
    const task = carriedSupply || getCurrentTask();
    dropoff = task ? getDestinationFor(task) : destinations[0];
    pickupLabel.querySelector('b').textContent = pickup.name;
    pickupLabel.style.left = `${pickup.x * 100}%`;
    pickupLabel.style.top = `${pickup.y * 100 - 8}%`;
    deliveryLabel.querySelector('b').textContent = dropoff.name;
    deliveryLabel.style.left = `${dropoff.x * 100 - 5}%`;
    deliveryLabel.style.top = `${dropoff.y * 100 - 7}%`;
    routePickupName.textContent = pickup.name;
    routeDropoffName.textContent = dropoff.name;
  }

  function renderSupplyChips() {
    supplyStock.replaceChildren();
    const heading = document.createElement('span');
    heading.className = 'stock-heading';
    heading.textContent = 'SUPPLIES';
    supplyStock.append(heading);
    stockChips = tasks.map((task, index) => {
      const chip = document.createElement('span');
      chip.className = 'stock-chip';
      chip.dataset.taskIndex = String(index);
      chip.dataset.supplyId = task.supply.id;
      const code = document.createElement('span');
      code.className = 'stock-code';
      code.textContent = task.supply.code;
      chip.append(code);
      supplyStock.append(chip);
      return chip;
    });
  }

  function configureLevel(index) {
    currentLevelIndex = index;
    currentLevel = levels[index];
    pickup = { ...currentLevel.pickup };
    destinations = currentLevel.destinations;
    tasks = currentLevel.supplyIds.map((supplyId, taskIndex) => ({
      supply: supplyCatalog.find((supply) => supply.id === supplyId),
      destinationId: destinations[taskIndex % destinations.length].id
    }));
    supplies = tasks.map((task) => task.supply);
    buildings = currentLevel.buildings;
    obstacles = currentLevel.obstacles.map((obstacle) => ({
      ...obstacle,
      moving: obstacle.moving ? { ...obstacle.moving } : null,
      baseX: obstacle.x,
      baseY: obstacle.y
    }));
    roadblocks = currentLevel.roadblocks.map((roadblock) => ({
      ...roadblock,
      baseX: roadblock.x,
      baseY: roadblock.y,
      timeToChange: roadblock.random
        ? randomBetween(
          roadblock.active ? roadblock.minActive : roadblock.minInactive,
          roadblock.active ? roadblock.maxActive : roadblock.maxInactive
        )
        : roadblock.cycle
          ? roadblock.active ? roadblock.duration : roadblock.cycle - roadblock.duration
          : 0
    }));
    trees = currentLevel.trees;
    paths = currentLevel.paths;
    dropoff = destinations[0];
    renderSupplyChips();
    updateLocationLabels();
    levelLabelElement.innerHTML = `LEVEL <strong>${String(index + 1).padStart(2, '0')}</strong> · ${currentLevel.difficulty.toUpperCase()}`;
    objectiveLabelElement.textContent = currentLevel.title.toUpperCase();
    currentLevelNote.innerHTML = `${currentLevel.title.toUpperCase()} <span class="topbar-divider">/</span> LEVEL ${String(index + 1).padStart(2, '0')}`;
    routePickupName.textContent = pickup.name;
    routeDropoffName.textContent = dropoff.name;
    dispatchOrder.textContent = `#${String(index + 1).padStart(2, '0')}`;
    document.querySelector('.timer-metric').setAttribute('aria-label', currentLevel.timeLimit ? `Time remaining: ${formatTime(currentLevel.timeLimit)}` : 'No countdown timer');
  }

  function randomBetween(minimum, maximum) {
    return minimum + Math.random() * (maximum - minimum);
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

  function drawPaths() {
    ctx.fillStyle = 'rgba(54, 68, 51, .12)';
    for (const [x, y, w, h] of paths) {
      ctx.fillRect(X(x), Y(y) + 3, X(w), Y(h));
    }

    ctx.fillStyle = '#d1c9ad';
    for (const [x, y, w, h] of paths) {
      ctx.fillRect(X(x), Y(y), X(w), Y(h));
    }

    ctx.strokeStyle = 'rgba(116, 113, 88, .22)';
    ctx.lineWidth = 1;
    for (const [x, y, w, h] of paths) {
      if (w > h) {
        for (let mark = x + .02; mark < x + w; mark += .04) {
          ctx.beginPath();
          ctx.moveTo(X(mark), Y(y + .02));
          ctx.lineTo(X(mark), Y(y + h - .02));
          ctx.stroke();
        }
      } else {
        for (let mark = y + .02; mark < y + h; mark += .035) {
          ctx.beginPath();
          ctx.moveTo(X(x + .02), Y(mark));
          ctx.lineTo(X(x + w - .02), Y(mark));
          ctx.stroke();
        }
      }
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

  function drawRoadblock(roadblock) {
    if (!roadblock.active) return;
    const x = X(roadblock.x);
    const y = Y(roadblock.y);
    const w = X(roadblock.w);
    const h = Y(roadblock.h);
    const pulse = roadblock.random ? .78 + (Math.sin(animationTime * .006) + 1) * .1 : 1;
    ctx.save();
    ctx.globalAlpha = pulse;
    roundedRect(x - 3, y - 3, w + 6, h + 6, 3, '#544c3e');
    if (roadblock.type === 'gate') {
      roundedRect(x, y, w, h, 2, '#586b61', '#33463e');
      ctx.strokeStyle = '#e5e5c9';
      ctx.lineWidth = Math.max(1.5, width * .003);
      for (let offset = 5; offset < w; offset += Math.max(7, width * .012)) {
        ctx.beginPath();
        ctx.moveTo(x + offset, y + 2);
        ctx.lineTo(x + offset, y + h - 2);
        ctx.stroke();
      }
    } else if (roadblock.type === 'fallen') {
      roundedRect(x, y + h * .22, w, h * .56, h * .25, '#66503d', '#3c3a2f');
      ctx.strokeStyle = '#b89a6d';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(x + w * .2, y + h * .32);
      ctx.lineTo(x + w * .8, y + h * .68);
      ctx.moveTo(x + w * .75, y + h * .3);
      ctx.lineTo(x + w * .3, y + h * .7);
      ctx.stroke();
    } else {
      roundedRect(x, y, w, h, 2, roadblock.type === 'emergency' ? '#b54f48' : '#c47c4c', '#765a40');
      ctx.save();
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
      ctx.restore();
    }
    ctx.restore();
  }

  function drawRoute() {
    if (!carriedSupply && !getNextSupply()) return;
    const points = carriedSupply
      ? [[pickup.x, pickup.y], [pickup.x, .4], [.62, .4], [.62, dropoff.y], [dropoff.x, dropoff.y]]
      : [[player.x, player.y], [.62, .55], [.62, .4], [pickup.x, .4], [pickup.x, pickup.y]];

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

  function drawMarker(target, type, time, preview) {
    const x = X(target.x);
    const y = Y(target.y);
    const isPickup = type === 'pickup';
    const nextSupply = getNextSupply();
    const isActive = preview || (isPickup
      ? !carriedSupply && Boolean(nextSupply)
      : Boolean(carriedSupply) || destinations.length === 1);
    if (!isActive) return;
    const color = isPickup ? '#a9edc3' : '#ffd27b';
    const pulse = 1 + (Math.sin(time * .005) + 1) * .08;

    ctx.save();
    if (preview) ctx.globalAlpha = .48;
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
      deliveryEffectTarget = null;
      return;
    }

    const progress = elapsed / duration;
    const target = deliveryEffectTarget || dropoff;
    const x = X(target.x);
    const y = Y(target.y);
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
    ctx.fillText(currentLevel.title.toUpperCase(), X(.5), Y(.72));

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
    drawPaths();
    drawBoundary();
    drawRoute();
    for (const tree of trees) drawTree(tree[0], tree[1], .016);
    for (const building of buildings) drawBuilding(building);
    for (const obstacle of obstacles) drawObstacle(obstacle);
    drawSmallDetails();
    for (const roadblock of roadblocks) drawRoadblock(roadblock);
    drawMarker(pickup, 'pickup', time);
    if (!carriedSupply && destinations.length > 1) {
      for (const destination of destinations) drawMarker(destination, 'dropoff', time, true);
    }
    drawMarker(dropoff, 'dropoff', time);
    drawCourier(time);
    drawDeliveryEffect(time);
    drawPickupEffect(time);
  }

  function drawPickupEffect(time) {
    if (pickupEffectStartedAt === null) return;
    const progress = (time - pickupEffectStartedAt) / 550;
    if (progress >= 1) {
      pickupEffectStartedAt = null;
      return;
    }
    ctx.save();
    ctx.globalAlpha = 1 - progress;
    ctx.strokeStyle = '#d9ffdf';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(X(player.x), Y(player.y), 8 + progress * 24, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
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
    if (!active || screen !== 'game') {
      player.moving = false;
      return;
    }
    elapsedTime += delta;
    if (currentLevel.timeLimit) {
      remainingTime = Math.max(0, remainingTime - delta);
      updateTimerHud();
      if (remainingTime <= 10 && !warningTonePlayed) {
        warningTonePlayed = true;
        playTone(440, .12);
      }
      if (remainingTime <= 0) {
        endGame('Time ran out. The delivery window has closed.');
        return;
      }
    }
    collisionCooldown = Math.max(0, collisionCooldown - delta);
    updateMovingObstacles();
    updateRoadblocks(delta);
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
      else damageOnHazard(nextX, player.y);
      if (!collidesAt(player.x, nextY)) player.y = nextY;
      else damageOnHazard(player.x, nextY);
      player.moving = player.x !== startX || player.y !== startY;
    }

  }

  function updateMovingObstacles() {
    for (const obstacle of obstacles) {
      if (!obstacle.moving) continue;
      const offset = Math.sin(elapsedTime * obstacle.moving.speed + obstacle.moving.phase) * obstacle.moving.amplitude;
      obstacle.x = obstacle.baseX + (obstacle.moving.axis === 'x' ? offset : 0);
      obstacle.y = obstacle.baseY + (obstacle.moving.axis === 'y' ? offset : 0);
    }
  }

  function updateRoadblocks(delta) {
    let activated = false;
    for (const roadblock of roadblocks) {
      if (roadblock.shiftX) {
        roadblock.x = roadblock.baseX + Math.sin(elapsedTime * (roadblock.shiftSpeed || 1) + (roadblock.phase || 0)) * roadblock.shiftX;
      }
      if (!roadblock.random && !roadblock.cycle) continue;
      roadblock.timeToChange -= delta;
      if (roadblock.timeToChange > 0) continue;
      const nextState = !roadblock.active;
      if (nextState && overlapsRect(player.x, player.y, .025, .025, roadblock)) {
        roadblock.timeToChange = .8;
        continue;
      }
      roadblock.active = nextState;
      roadblock.timeToChange = roadblock.cycle
        ? nextState ? roadblock.duration : roadblock.cycle - roadblock.duration
        : randomBetween(
          nextState ? roadblock.minActive : roadblock.minInactive,
          nextState ? roadblock.maxActive : roadblock.maxInactive
        );
      activated = activated || nextState;
    }
    if (activated) {
      showToast('Roadblock activated. Find another route!', 1.8);
      playTone(300, .1);
    }
  }

  function damageOnHazard(x, y) {
    if (collisionCooldown > 0 || !currentLevel.damageEnabled) return;
    const radiusX = 18 * getSpriteScale() / width;
    const radiusY = 18 * getSpriteScale() / height;
    const hitObstacle = obstacles.some((obstacle) =>
      obstacle.dangerous && overlapsRect(x, y, radiusX, radiusY, obstacle));
    const hitRoadblock = roadblocks.some((roadblock) =>
      roadblock.active && roadblock.dangerous && overlapsRect(x, y, radiusX, radiusY, roadblock));
    if (!hitObstacle && !hitRoadblock) return;
    health = Math.max(0, health - 15);
    collisionCount++;
    collisionCooldown = 1.1;
    updateSupplyHud();
    playTone(160, .18);
    showToast(`Hazard collision! ${Math.ceil(health)}% health remaining.`, 1.5);
    if (health <= 0) endGame('Your health is depleted. Restart and try another route.');
  }

  function interact() {
    if (!active || screen !== 'game') return;

    if (carriedSupply) {
      if (!nearTarget(dropoff)) return;
      const deliveredSupply = carriedSupply;
      deliveryEffectTarget = { ...dropoff };
      carriedSupply = null;
      deliveries++;
      deliveryEffectStartedAt = performance.now();
      finalScore += 100;
      missionCompleted = deliveries === tasks.length;
      updateLocationLabels();
      updateSupplyHud();
      updateMissionObjective();
      updateRouteHint();
      showToast(missionCompleted
        ? `All ${tasks.length} supplies delivered! Mission complete.`
        : `${deliveredSupply.name} delivered to ${deliveryEffectTarget.name}!`, missionCompleted ? 3 : 2.2);
      playTone(820, .16);
      if (missionCompleted) completeLevel();
      return;
    }

    if (!nearTarget(pickup)) return;
    const supply = getNextSupply();
    if (!supply) {
      updateRouteHint();
      return;
    }
    const task = getCurrentTask();
    carriedSupply = { ...supply, destinationId: task.destinationId, taskIndex: deliveries };
    pickupEffectStartedAt = performance.now();
    updateLocationLabels();
    updateSupplyHud();
    updateMissionObjective();
    updateRouteHint();
    showToast(`${supply.name} picked up! Take it to ${dropoff.name} and press E to deliver.`, 2);
    playTone(680, .12);
  }

  function showToast(message, duration) {
    toast.textContent = message;
    toast.classList.remove('hidden');
    toastTimer = duration;
  }

  function makeAction(label, action, primary) {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = primary ? 'screen-button is-primary' : 'screen-button';
    button.dataset.action = action;
    button.textContent = label;
    return button;
  }

  function renderScreen(nextScreen, message) {
    screen = nextScreen;
    overlay.classList.toggle('hidden', nextScreen === 'game');
    screenContent.replaceChildren();
    screenActions.replaceChildren();
    screenKicker.textContent = 'MEDIROUTE DISPATCH';
    screenBody.textContent = '';
    screenTitle.textContent = '';

    if (nextScreen === 'main-menu') {
      screenKicker.textContent = 'EMERGENCY MEDICAL LOGISTICS';
      screenTitle.textContent = 'Every minute matters.';
      screenBody.textContent = 'Navigate changing roads, collect critical supplies, and deliver them safely to patients across the city.';
      screenActions.append(
        makeAction('Play', 'levels', true),
        makeAction('How to Play', 'instructions'),
        makeAction('Settings', 'settings')
      );
    } else if (nextScreen === 'level-select') {
      screenTitle.textContent = 'Select a mission';
      screenBody.textContent = `Progress: ${progress.unlockedLevel} of ${levels.length} levels unlocked · Total score ${getTotalScore()}`;
      const grid = document.createElement('div');
      grid.className = 'level-grid';
      levels.forEach((level, index) => {
        const levelNumber = index + 1;
        const unlocked = levelNumber <= progress.unlockedLevel;
        const button = document.createElement('button');
        button.type = 'button';
        button.className = `level-card${unlocked ? '' : ' is-locked'}`;
        button.dataset.action = 'select-level';
        button.dataset.level = String(index);
        button.disabled = !unlocked;
        const title = document.createElement('strong');
        title.textContent = `0${levelNumber} · ${level.title}`;
        const details = document.createElement('span');
        details.textContent = `${level.difficulty} · ${level.supplyIds.length} deliveries${level.timeLimit ? ` · ${formatTime(level.timeLimit)}` : ' · No timer'}`;
        const savedStars = Number(progress.stars[levelNumber]) || 0;
        const score = Number(progress.scores[levelNumber]) || 0;
        const result = document.createElement('span');
        result.className = 'level-result';
        result.textContent = unlocked
          ? `${'★'.repeat(savedStars)}${'☆'.repeat(3 - savedStars)} · BEST ${score}`
          : 'LOCKED · COMPLETE PREVIOUS LEVEL';
        button.append(title, details, result);
        grid.append(button);
      });
      screenContent.append(grid);
      screenActions.append(makeAction('Back', 'main-menu'));
    } else if (nextScreen === 'instructions') {
      screenTitle.textContent = 'How to play';
      screenBody.textContent = 'Complete each dispatch by collecting the requested medical supplies and delivering them to their marked destinations.';
      const instructions = document.createElement('ul');
      instructions.className = 'instruction-list';
      [
        'Move with WASD or the arrow keys.',
        'Press E when you are close to a pickup or delivery marker.',
        'Plan alternate routes around blocked roads and avoid moving hazards.',
        'Levels 2–5 have a countdown; collisions in later missions reduce health.',
        'Pause with the button in the header or press Escape.'
      ].forEach((text) => {
        const item = document.createElement('li');
        item.textContent = text;
        instructions.append(item);
      });
      screenContent.append(instructions);
      screenActions.append(makeAction('Back', 'main-menu'), makeAction('Choose a Level', 'levels', true));
    } else if (nextScreen === 'settings') {
      screenTitle.textContent = 'Settings';
      screenBody.textContent = 'Sound is off by default. Audio begins only after you turn it on.';
      screenActions.append(
        makeAction(soundEnabled ? 'Turn Sound Off' : 'Turn Sound On', 'toggle-sound', true),
        makeAction('Back', screenReturn)
      );
    } else if (nextScreen === 'pause') {
      screenTitle.textContent = 'Mission paused';
      screenBody.textContent = 'Your timer and hazards are paused.';
      screenActions.append(
        makeAction('Resume Mission', 'resume', true),
        makeAction('Restart Level', 'restart'),
        makeAction('Main Menu', 'main-menu')
      );
    } else if (nextScreen === 'game-over') {
      screenKicker.textContent = 'DISPATCH FAILED';
      screenTitle.textContent = 'Mission unsuccessful';
      screenBody.textContent = message || 'This delivery run has ended. Try a different route and keep an eye on your timer and health.';
      screenActions.append(makeAction('Restart Level', 'restart', true), makeAction('Main Menu', 'main-menu'));
    } else if (nextScreen === 'level-complete') {
      screenKicker.textContent = 'DELIVERY CONFIRMED';
      screenTitle.textContent = 'Mission complete';
      screenBody.textContent = `${currentLevel.title} · ${finalStars} / 3 stars · Score ${finalScore}`;
      const scoreCard = document.createElement('div');
      scoreCard.className = 'completion-summary';
      scoreCard.textContent = `Deliveries ${deliveries}/${tasks.length} · Health ${Math.ceil(health)} · ${currentLevel.timeLimit ? `Time ${formatTime(remainingTime)}` : `Completed in ${formatTime(elapsedTime)}`}`;
      screenContent.append(scoreCard);
      const nextUnlocked = currentLevelIndex + 1 < levels.length &&
        currentLevelIndex + 2 <= progress.unlockedLevel;
      if (nextUnlocked) screenActions.append(makeAction('Continue', 'continue', true));
      screenActions.append(makeAction('Replay', 'restart'), makeAction('Main Menu', 'main-menu'));
    }

    if (nextScreen === 'level-select') {
      screenContent.querySelector('.level-card:not(:disabled)')?.focus();
    } else {
      screenActions.querySelector('button')?.focus();
    }
  }

  let screenReturn = 'main-menu';

  function getTotalScore() {
    return Object.values(progress.scores).reduce((total, score) => total + (Number(score) || 0), 0);
  }

  function saveProgress() {
    try {
      window.localStorage.setItem(progressStorageKey, JSON.stringify(progress));
    } catch (error) {
      console.warn('Unable to save MediRoute progress to localStorage.', error);
      showToast('Progress could not be saved in this browser.', 3);
    }
  }

  function startLevel(index) {
    if (index < 0 || index >= progress.unlockedLevel) return;
    configureLevel(index);
    player.x = .5;
    player.y = index === 0 ? .75 : currentLevel.pickup.y > .7 ? currentLevel.pickup.y - .03 : .75;
    player.angle = 0;
    player.moving = false;
    active = true;
    missionCompleted = false;
    carriedSupply = null;
    deliveries = 0;
    health = currentLevel.maxHealth;
    remainingTime = currentLevel.timeLimit;
    elapsedTime = 0;
    collisionCount = 0;
    collisionCooldown = 0;
    finalScore = 0;
    finalStars = 0;
    warningTonePlayed = false;
    deliveryEffectStartedAt = null;
    deliveryEffectTarget = null;
    pickupEffectStartedAt = null;
    keys.clear();
    dispatchCard.classList.add('is-active');
    startButton.querySelector('span').textContent = 'Mission in progress';
    startButton.querySelector('span:last-child').textContent = 'Ⅱ';
    startButton.disabled = true;
    startButton.setAttribute('aria-label', `Level ${index + 1} in progress`);
    pauseButton.classList.remove('hidden');
    renderScreen('game');
    updateSupplyHud();
    updateMissionObjective();
    updateRouteHint();
    showToast(`Level ${index + 1}: ${currentLevel.title}. ${currentLevel.timeLimit ? `${formatTime(remainingTime)} on the clock.` : 'No countdown timer.'}`, 3);
    playTone(520, .1);
    if (soundEnabled) startMusic();
  }

  function completeLevel() {
    active = false;
    const speedBonus = currentLevel.timeLimit ? Math.max(0, Math.round(remainingTime)) * 10 : Math.max(0, 300 - Math.round(elapsedTime)) * 2;
    const healthBonus = Math.round(health) * 2;
    const cleanRunBonus = collisionCount === 0 ? 150 : 0;
    finalScore += speedBonus + healthBonus + cleanRunBonus;
    finalStars = health >= currentLevel.maxHealth * .7 && (!currentLevel.timeLimit || remainingTime >= currentLevel.timeLimit * .2)
      ? 3
      : health >= currentLevel.maxHealth * .35 ? 2 : 1;
    const levelNumber = currentLevelIndex + 1;
    progress.unlockedLevel = Math.max(progress.unlockedLevel, Math.min(levels.length, levelNumber + 1));
    progress.scores[levelNumber] = Math.max(Number(progress.scores[levelNumber]) || 0, finalScore);
    progress.stars[levelNumber] = Math.max(Number(progress.stars[levelNumber]) || 0, finalStars);
    saveProgress();
    renderScreen('level-complete');
    playTone(980, .25);
    updateSupplyHud();
  }

  function endGame(message) {
    active = false;
    keys.clear();
    showToast(message, 4);
    renderScreen('game-over', message);
  }

  function pauseGame() {
    if (screen !== 'game' || !active) return;
    active = false;
    keys.clear();
    screenReturn = 'pause';
    renderScreen('pause');
  }

  function handleScreenAction(action) {
    if (action === 'levels') renderScreen('level-select');
    else if (action === 'instructions') {
      screenReturn = 'main-menu';
      renderScreen('instructions');
    } else if (action === 'settings') {
      screenReturn = screen === 'pause' ? 'pause' : 'main-menu';
      renderScreen('settings');
    } else if (action === 'toggle-sound') {
      soundButton.click();
      renderScreen('settings');
    } else if (action === 'main-menu') {
      active = false;
      dispatchCard.classList.remove('is-active');
      startButton.disabled = false;
      startButton.querySelector('span').textContent = 'Begin Level';
      startButton.querySelector('span:last-child').textContent = '→';
      pauseButton.classList.add('hidden');
      stopMusic();
      renderScreen('main-menu');
    } else if (action === 'resume') {
      active = true;
      renderScreen('game');
      lastTime = performance.now();
    } else if (action === 'pause') {
      renderScreen('pause');
    } else if (action === 'restart') {
      startLevel(currentLevelIndex);
    } else if (action === 'continue') {
      startLevel(currentLevelIndex + 1);
    }
  }

  function startMusic() {
    stopMusic();
    let noteIndex = 0;
    const notes = [261.63, 329.63, 392, 329.63, 293.66, 349.23, 440, 349.23];
    musicTimer = window.setInterval(() => {
      if (!soundEnabled || screen === 'pause' || screen === 'game-over') return;
      playTone(notes[noteIndex % notes.length], .32);
      noteIndex++;
    }, 850);
  }

  function stopMusic() {
    if (musicTimer !== null) {
      window.clearInterval(musicTimer);
      musicTimer = null;
    }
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
      console.warn('MediRoute audio could not be played; sound has been disabled.', error);
      soundEnabled = false;
      stopMusic();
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

  startButton.addEventListener('click', () => startLevel(currentLevelIndex));

  function onScreenAction(event) {
    const button = event.target.closest('[data-action]');
    if (!button || button.disabled) return;
    const action = button.dataset.action;
    if (action === 'select-level') {
      startLevel(Number(button.dataset.level));
      return;
    }
    handleScreenAction(action);
  }
  screenActions.addEventListener('click', onScreenAction);
  screenContent.addEventListener('click', onScreenAction);

  pauseButton.addEventListener('click', pauseGame);

  soundButton.addEventListener('click', () => {
    soundEnabled = !soundEnabled;
    soundButton.setAttribute('aria-pressed', String(soundEnabled));
    soundButton.querySelector('.sound-label').textContent = soundEnabled ? 'SOUND ON' : 'SOUND OFF';
    if (soundEnabled) {
      playTone(520, .08);
      startMusic();
    } else {
      stopMusic();
    }
    if (screen === 'settings') renderScreen('settings');
  });

  window.addEventListener('keydown', (event) => {
    if (['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', ' '].includes(event.key)) event.preventDefault();
    if (event.key === 'Escape') {
      if (screen === 'game') pauseGame();
      else if (screen === 'pause') handleScreenAction('resume');
      return;
    }
    if (screen !== 'game') return;
    if (event.key.toLowerCase() === 'e' && !event.repeat) {
      event.preventDefault();
      interact();
      return;
    }
    keys.add(event.key);
  });
  window.addEventListener('keyup', (event) => keys.delete(event.key));
  window.addEventListener('blur', () => keys.clear());
  window.addEventListener('resize', resize);

  configureLevel(0);
  renderScreen('main-menu');
  resize();
  updateSupplyHud();
  updateRouteHint();
  lastTime = performance.now();
  requestAnimationFrame(frame);
})();
