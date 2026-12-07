// Pasar Malam Cup — boot and the game loop. Reads ?shot= / ?seed= / ?autoplay=
// from the URL, runs the match at a fixed 60 Hz step, and draws every frame.

(function bootPasarMalamCup() {
  const canvas = document.getElementById('game');
  const ctx = canvas.getContext('2d');
  const errBox = document.getElementById('err');

  window.addEventListener('error', function onError(e) {
    if (errBox) errBox.textContent = 'ERR: ' + (e.message || 'unknown');
    document.title = 'ERR';
  });

  const params = new URLSearchParams(window.location.search);
  const state = pmNewMatch();
  const seedParam = parseInt(params.get('seed') || '7', 10);
  if (!Number.isNaN(seedParam)) state.crowdSeed = seedParam;
  state.autoPlay = params.get('autoplay') === '1';

  pmResetKickoff(state, 'red');
  pmInitInput(canvas, state);

  // Test hooks: ?clock=N starts the match clock at N seconds (?shot= overrides).
  const clockParam = parseInt(params.get('clock') || '', 10);
  if (!Number.isNaN(clockParam) && clockParam > 0) {
    state.clock = Math.min(PM_CONFIG.matchSeconds, clockParam);
  }
  // Exposed for play-testing from the browser console / CDP.
  window.PM_STATE = state;

  const shot = params.get('shot');
  if (shot) pmApplyShot(state, shot);

  // The loop: fixed-step updates so the match plays the same everywhere.
  const STEP = 1 / 60;
  let last = performance.now();
  let acc = 0;
  let frames = 0;

  function frame(now) {
    const elapsed = Math.min(0.1, (now - last) / 1000);
    last = now;
    acc += elapsed;
    let guard = 0;
    while (acc >= STEP && guard < 5) {
      try {
        pmUpdate(state, PmInput, STEP);
      } catch (err) {
        // One bad frame must never kill the match: report and carry on.
        if (errBox) errBox.textContent = 'ERR: ' + (err.message || 'unknown');
      }
      acc -= STEP;
      guard += 1;
    }
    pmRender(ctx, state);
    frames += 1;
    if (frames === 3) document.title = 'READY';
    requestAnimationFrame(frame);
  }

  pmRender(ctx, state);
  document.title = 'READY';
  requestAnimationFrame(frame);
})();
