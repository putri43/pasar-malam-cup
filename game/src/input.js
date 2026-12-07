// Pasar Malam Cup — keyboard and mouse input, one shared state object.
// Keys are read in world.js; clicks become a pass or a shot.

const PmInput = {
  left: false,
  right: false,
  up: false,
  down: false,
  sprint: false,
  passQueued: false,
  shootQueued: false,
  passTarget: null,
  _canvas: null,
  _state: null,
};

function pmInitInput(canvas, state) {
  PmInput._canvas = canvas;
  PmInput._state = state;

  function keyDown(e) {
    PmAudio.unlock();
    switch (e.key) {
      case 'ArrowLeft': case 'a': case 'A': PmInput.left = true; break;
      case 'ArrowRight': case 'd': case 'D': PmInput.right = true; break;
      case 'ArrowUp': case 'w': case 'W': PmInput.up = true; break;
      case 'ArrowDown': case 's': case 'S': PmInput.down = true; break;
      case 'Shift': PmInput.sprint = true; break;
      case ' ': e.preventDefault(); PmInput.passQueued = true; break;
      case 'x': case 'X': PmInput.shootQueued = true; break;
      case 'r': case 'R':
        if (state.phase === 'fulltime') pmRestartMatch(state);
        break;
      case 'm': case 'M': PmAudio.setMuted(true); break;
      default: break;
    }
  }

  function keyUp(e) {
    switch (e.key) {
      case 'ArrowLeft': case 'a': case 'A': PmInput.left = false; break;
      case 'ArrowRight': case 'd': case 'D': PmInput.right = false; break;
      case 'ArrowUp': case 'w': case 'W': PmInput.up = false; break;
      case 'ArrowDown': case 's': case 'S': PmInput.down = false; break;
      case 'Shift': PmInput.sprint = false; break;
      default: break;
    }
  }

  window.addEventListener('keydown', keyDown);
  window.addEventListener('keyup', keyUp);

  canvas.addEventListener('mousedown', function onClick(e) {
    PmAudio.unlock();
    if (state.phase !== 'play') return;
    const rect = canvas.getBoundingClientRect();
    const scaleX = canvas.width / rect.width;
    const scaleY = canvas.height / rect.height;
    const mx = (e.clientX - rect.left) * scaleX;
    const my = (e.clientY - rect.top) * scaleY;
    const carrier = state.ball.owner;
    if (!carrier || carrier.team !== 'red') return;
    // Click a teammate: pass to them. Click elsewhere: shoot toward it.
    let mate = null;
    state.red.forEach(function findMate(m) {
      if (mate) return;
      const dx = m.x - mx;
      const dy = m.y - my;
      if (Math.sqrt(dx * dx + dy * dy) < 26) mate = m;
    });
    if (mate && mate !== carrier) {
      PmInput.passTarget = mate;
      PmInput.passQueued = true;
    } else {
      pmShootBall(state, carrier, mx, my);
    }
  });
}
