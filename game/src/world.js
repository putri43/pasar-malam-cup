// Pasar Malam Cup — match state, ball physics, player AI and match flow.
// One file, one job: everything about how the game plays, nothing about drawing.

function pmNewMatch() {
  const p = PM_CONFIG.pitch;
  const cx = p.x + p.w / 2;
  const cy = p.y + p.h / 2;

  function makeTeam(key) {
    const team = PM_TEAMS[key];
    return PM_FORMATION.map(function slotToPlayer(slot, i) {
      // Blue mirrors the formation: its own goal is on the right.
      const fx = team.attacks === 1 ? slot.x : 1 - slot.x;
      return {
        team: key,
        number: slot.number,
        role: slot.role,
        homeX: p.x + fx * p.w,
        homeY: p.y + slot.y * p.h,
        x: p.x + fx * p.w,
        y: p.y + slot.y * p.h,
        vx: 0,
        vy: 0,
        faceX: team.attacks,
        faceY: 0,
        stamina: 100,
        sprinting: false,
        pressFrames: 0,
        stagger: 0,
        runPhase: i * 1.7,
      };
    });
  }

  return {
    phase: 'kickoff', // kickoff | play | goal | fulltime
    phaseT: 0,
    clock: PM_CONFIG.matchSeconds,
    score: { red: 0, blue: 0 },
    red: makeTeam('red'),
    blue: makeTeam('blue'),
    ball: { x: cx, y: cy, z: 0, vz: 0, vx: 0, vy: 0, state: 'centre', owner: null, receiver: null, trail: [] },
    controlled: null, // the red player the human drives
    banner: '',
    bannerT: 0,
    shake: 0,
    excitement: 0,
    confetti: [],
    crowdSeed: 7,
    frozen: false,
    lastScorer: null,
    autoPlay: false,
    time: 0,
  };
}

function pmAllPlayers(state) {
  return state.red.concat(state.blue);
}

function pmPitchCentre(state) {
  const p = PM_CONFIG.pitch;
  return { x: p.x + p.w / 2, y: p.y + p.h / 2 };
}

function pmGoalX(state, teamKey) {
  // The x of the goal the given team attacks.
  const p = PM_CONFIG.pitch;
  return PM_TEAMS[teamKey].attacks === 1 ? p.x + p.w : p.x;
}

function pmClampToPitch(player) {
  const p = PM_CONFIG.pitch;
  const r = PM_CONFIG.playerRadius;
  player.x = Math.max(p.x + r, Math.min(p.x + p.w - r, player.x));
  player.y = Math.max(p.y + r, Math.min(p.y + p.h - r, player.y));
}

function pmResetKickoff(state, kickingTeam) {
  const p = PM_CONFIG.pitch;
  const c = pmPitchCentre(state);
  pmAllPlayers(state).forEach(function resetPlayer(pl) {
    pl.x = pl.homeX;
    pl.y = pl.homeY;
    pl.vx = 0;
    pl.vy = 0;
    pl.stagger = 0;
    pl.pressFrames = 0;
  });
  state.ball.x = c.x;
  state.ball.y = c.y;
  state.ball.z = 0;
  state.ball.vz = 0;
  state.ball.vx = 0;
  state.ball.vy = 0;
  state.ball.state = 'centre';
  state.ball.receiver = null;
  state.ball.trail = [];
  // The conceding team kicks off: the nearest midfielder takes the ball.
  const kickers = kickingTeam === 'red' ? state.red : state.blue;
  const mf = kickers[3];
  state.ball.owner = mf;
  state.ball.x = mf.x + 14 * PM_TEAMS[kickingTeam].attacks;
  state.ball.y = mf.y;
  state.controlled = kickingTeam === 'red' ? mf : state.red[3];
  state.phase = 'kickoff';
  state.phaseT = 0;
  state.banner = 'KICK OFF!';
  state.bannerT = 90;
}

function pmPickControlled(state) {
  // The human drives the red outfield player nearest the ball.
  let best = null;
  let bestD = Infinity;
  state.red.forEach(function consider(pl) {
    if (pl.role === 'GK') return;
    const dx = pl.x - state.ball.x;
    const dy = pl.y - state.ball.y;
    const d = dx * dx + dy * dy;
    if (d < bestD) { bestD = d; best = pl; }
  });
  if (best) state.controlled = best;
}

function pmBestPassTarget(state, passer) {
  // The most open teammate ahead of the passer, weighted toward the attack.
  const mates = (passer.team === 'red' ? state.red : state.blue).filter(function isMate(m) {
    return m !== passer;
  });
  const attackX = pmGoalX(state, passer.team);
  let best = null;
  let bestScore = -Infinity;
  mates.forEach(function scoreMate(m) {
    const forward = (m.x - passer.x) * PM_TEAMS[passer.team].attacks;
    const opponents = passer.team === 'red' ? state.blue : state.red;
    let nearestOpp = Infinity;
    opponents.forEach(function opp(o) {
      const dx = o.x - m.x;
      const dy = o.y - m.y;
      nearestOpp = Math.min(nearestOpp, Math.sqrt(dx * dx + dy * dy));
    });
    const score = forward * 0.9 + Math.min(nearestOpp, 200) * 0.8 - Math.abs(m.y - passer.y) * 0.15;
    if (score > bestScore) { bestScore = score; best = m; }
  });
  return best;
}

function pmPassBall(state, passer, target) {
  const b = state.ball;
  const dx = target.x - b.x;
  const dy = target.y - b.y;
  const dist = Math.max(1, Math.sqrt(dx * dx + dy * dy));
  const speed = Math.min(PM_CONFIG.passSpeed, 4 + dist * 0.045);
  b.vx = (dx / dist) * speed;
  b.vy = (dy / dist) * speed;
  b.vz = 0;
  b.state = 'pass';
  b.receiver = target;
  b.owner = null;
  PmAudio.pass();
}

function pmShootBall(state, shooter, aimX, aimY) {
  const b = state.ball;
  const dx = aimX - b.x;
  const dy = aimY - b.y;
  const dist = Math.max(1, Math.sqrt(dx * dx + dy * dy));
  const speed = PM_CONFIG.shootSpeed;
  b.vx = (dx / dist) * speed;
  b.vy = (dy / dist) * speed;
  // A shot rises: the ball lifts off the grass and its shadow stays behind.
  b.vz = 4.6;
  b.z = 2;
  b.state = 'shot';
  b.receiver = null;
  b.owner = null;
  PmAudio.kick();
}

function pmLooseBall(state, fromX, fromY) {
  const b = state.ball;
  const a = Math.random() * Math.PI * 2;
  b.vx = Math.cos(a) * 3.2;
  b.vy = Math.sin(a) * 3.2;
  b.vz = 1.5;
  b.z = 1;
  b.state = 'loose';
  b.receiver = null;
  b.owner = null;
}

function pmScoreGoal(state, teamKey) {
  state.score[teamKey] += 1;
  state.lastScorer = teamKey;
  state.phase = 'goal';
  state.phaseT = 0;
  state.banner = 'GOAL!';
  state.bannerT = 150;
  state.shake = 14;
  state.excitement = 1;
  PmAudio.goal();
  // Confetti over the crowd strips.
  const p = PM_CONFIG.pitch;
  const colours = ['#ffd166', '#e63946', '#2a7fff', '#ffffff', '#ff8fa3'];
  for (let i = 0; i < 90; i++) {
    state.confetti.push({
      x: p.x + Math.random() * p.w,
      y: Math.random() < 0.5 ? 78 + Math.random() * 24 : 772 + Math.random() * 22,
      vx: (Math.random() - 0.5) * 2,
      vy: 0.5 + Math.random() * 1.6,
      colour: colours[i % colours.length],
      life: 70 + Math.random() * 50,
    });
  }
}

function pmMovePlayerToward(pl, tx, ty, speedMul) {
  const dx = tx - pl.x;
  const dy = ty - pl.y;
  const d = Math.sqrt(dx * dx + dy * dy);
  if (d < 2) return;
  const speed = PM_CONFIG.walkSpeed * (speedMul || 1);
  pl.vx += (dx / d) * speed * 0.32;
  pl.vy += (dy / d) * speed * 0.32;
  pl.faceX = dx / d;
  pl.faceY = dy / d;
}

function pmGoalkeeperTarget(state, gk) {
  // Stay on the goal line, shading toward the ball's height on the pitch.
  const p = PM_CONFIG.pitch;
  const ownGoalX = gk.team === 'red' ? p.x : p.x + p.w;
  const inward = gk.team === 'red' ? 1 : -1;
  const ball = state.ball;
  const t = Math.max(0, Math.min(1, (ball.y - (p.y + 120)) / (p.h - 240)));
  const lineY = p.y + p.h / 2 + (t - 0.5) * 150;
  // Dive at a fast ball heading for our goal.
  if (ball.state === 'shot' && Math.abs(ball.vx) > 8) {
    const headingUs = (ball.vx > 0) === (gk.team === 'blue');
    if (headingUs) return { x: ownGoalX + inward * 26, y: ball.y, dive: true };
  }
  return { x: ownGoalX + inward * 26, y: lineY, dive: false };
}

function pmThinkPlayer(state, pl, dt) {
  if (pl.stagger > 0) { pl.stagger -= dt; return; }
  const ball = state.ball;
  const mates = pl.team === 'red' ? state.red : state.blue;
  const foes = pl.team === 'red' ? state.blue : state.red;
  const myTeamHasBall = ball.owner && ball.owner.team === pl.team;
  const attackDir = PM_TEAMS[pl.team].attacks;
  const p = PM_CONFIG.pitch;

  if (pl.role === 'GK') {
    const t = pmGoalkeeperTarget(state, pl);
    pmMovePlayerToward(pl, t.x, t.y, t.dive ? 1.7 : 1.0);
    return;
  }

  if (ball.owner === pl) {
    // I have the ball: dribble upfield, shoot when close, pass when pressed.
    const goalX = pmGoalX(state, pl.team);
    const goalY = p.y + p.h / 2;
    const distGoal = Math.abs(goalX - pl.x);
    let nearestFoe = Infinity;
    foes.forEach(function foe(f) {
      const dx = f.x - pl.x;
      const dy = f.y - pl.y;
      nearestFoe = Math.min(nearestFoe, Math.sqrt(dx * dx + dy * dy));
    });
    if (distGoal < 250 && Math.abs(pl.y - goalY) < 190 && ball.state !== 'shot') {
      pmShootBall(state, pl, goalX, goalY + (Math.random() - 0.5) * 60);
      return;
    }
    if (nearestFoe < 34) {
      const target = pmBestPassTarget(state, pl);
      if (target) { pmPassBall(state, pl, target); return; }
    }
    pmMovePlayerToward(pl, pl.x + attackDir * 120, goalY + (pl.y - goalY) * 0.4, 1.05);
    return;
  }

  if (myTeamHasBall) {
    // Shape a move: push up, spread wide, offer a forward run.
    const progress = (ball.x - p.x) / p.w;
    const shift = (progress - 0.5) * 260 * attackDir;
    const spread = pl.role === 'FW' ? 1.35 : pl.role === 'MF' ? 1.15 : 0.55;
    pmMovePlayerToward(pl, pl.homeX + shift * spread, pl.homeY, 0.9);
    return;
  }

  if (!ball.owner) {
    // Loose ball: the nearest outfield player of each team chases it,
    // the rest hold their shape so the pitch does not collapse.
    const sorted = mates.slice().sort(function byDist(a, b) {
      const da = (a.x - ball.x) * (a.x - ball.x) + (a.y - ball.y) * (a.y - ball.y);
      const db = (b.x - ball.x) * (b.x - ball.x) + (b.y - ball.y) * (b.y - ball.y);
      return da - db;
    });
    if (sorted[0] === pl) pmMovePlayerToward(pl, ball.x, ball.y, 1.3);
    else pmMovePlayerToward(pl, pl.homeX, pl.homeY, 0.9);
    return;
  }

  // Opponent has the ball: the two nearest press, the rest drop goalside.
  const carrier = ball.owner;
  let rank = 0;
  const sorted = mates.slice().sort(function byDist(a, b) {
    const da = (a.x - carrier.x) * (a.x - carrier.x) + (a.y - carrier.y) * (a.y - carrier.y);
    const db = (b.x - carrier.x) * (b.x - carrier.x) + (b.y - carrier.y) * (b.y - carrier.y);
    return da - db;
  });
  rank = sorted.indexOf(pl);
  if (rank === 0 || rank === 1) {
    pmMovePlayerToward(pl, carrier.x, carrier.y, 1.25);
  } else {
    const goalside = pl.homeX + (pmGoalX(state, pl.team) - pl.homeX) * -0.12;
    pmMovePlayerToward(pl, goalside, pl.homeY, 0.85);
  }
}

function pmStepBall(state) {
  const b = state.ball;
  const p = PM_CONFIG.pitch;
  const cy = p.y + p.h / 2;

  if (b.owner) {
    // Glued to the carrier's feet, just ahead of where they face.
    b.x = b.owner.x + b.owner.faceX * 16;
    b.y = b.owner.y + b.owner.faceY * 16;
    b.z = 0;
    b.vx = 0;
    b.vy = 0;
    b.trail.length = 0;
    return;
  }

  b.x += b.vx;
  b.y += b.vy;
  b.vx *= 0.985;
  b.vy *= 0.985;
  if (b.z > 0 || b.vz > 0) {
    b.z += b.vz;
    b.vz -= 0.32;
    if (b.z <= 0) {
      b.z = 0;
      if (Math.abs(b.vz) > 2) { b.vz = -b.vz * 0.35; PmAudio.bounce(); }
      else b.vz = 0;
    }
  }
  b.trail.push({ x: b.x, y: b.y, z: b.z });
  if (b.trail.length > 14) b.trail.shift();

  // Goal-line crossings: inside the mouth and under the bar is a goal.
  if (b.x < p.x - 2 || b.x > p.x + p.w + 2) {
    const inMouth = Math.abs(b.y - cy) < PM_CONFIG.goalMouthHalf;
    if (inMouth && b.z < 26) {
      pmScoreGoal(state, b.x < p.x ? 'blue' : 'red');
      b.x = Math.max(p.x - 8, Math.min(p.x + p.w + 8, b.x));
      b.vx = 0;
      b.vy = 0;
      return;
    }
    // Off the post or the back wall: bounce back into play.
    b.x = b.x < p.x ? p.x - 2 : p.x + p.w + 2;
    b.vx = -b.vx * 0.5;
    PmAudio.bounce();
  }
  if (b.y < p.y + PM_CONFIG.ballRadius) { b.y = p.y + PM_CONFIG.ballRadius; b.vy = -b.vy * 0.55; }
  if (b.y > p.y + p.h - PM_CONFIG.ballRadius) { b.y = p.y + p.h - PM_CONFIG.ballRadius; b.vy = -b.vy * 0.55; }

  // Someone gathers a slow ball, or the intended receiver takes a pass.
  if (b.z < 8) {
    let taker = null;
    if (b.state === 'pass' && b.receiver) {
      const dx = b.receiver.x - b.x;
      const dy = b.receiver.y - b.y;
      if (Math.sqrt(dx * dx + dy * dy) < 20) taker = b.receiver;
    }
    if (!taker) {
      pmAllPlayers(state).forEach(function nearPlayer(pl) {
        if (taker) return;
        const dx = pl.x - b.x;
        const dy = pl.y - b.y;
        const speed = Math.abs(b.vx) + Math.abs(b.vy);
        if (Math.sqrt(dx * dx + dy * dy) < PM_CONFIG.controlRadius && speed < 9.5) taker = pl;
      });
    }
    if (taker) {
      b.owner = taker;
      b.state = 'held';
      b.receiver = null;
      b.vx = 0;
      b.vy = 0;
      if (taker.team === 'red' && !state.autoPlay) pmPickControlled(state);
    }
  }
}

function pmStepTackles(state) {
  const b = state.ball;
  if (!b.owner) return;
  const carrier = b.owner;
  const foes = carrier.team === 'red' ? state.blue : state.red;
  foes.forEach(function foe(f) {
    if (f.role === 'GK') return;
    const dx = f.x - b.x;
    const dy = f.y - b.y;
    const d = Math.sqrt(dx * dx + dy * dy);
    if (d < 15) {
      f.pressFrames += 1;
      if (f.pressFrames >= PM_CONFIG.tackleFrames) {
        f.pressFrames = 0;
        carrier.stagger = 24;
        pmLooseBall(state, b.x, b.y);
      }
    } else {
      f.pressFrames = Math.max(0, f.pressFrames - 2);
    }
  });
}

function pmStepPlayers(state, input, dt) {
  const ball = state.ball;
  pmAllPlayers(state).forEach(function stepPlayer(pl) {
    const human = pl === state.controlled && !state.autoPlay && state.phase === 'play';
    if (human) {
      // Human drive: WASD / arrows, SHIFT sprints on stamina, X shoots, SPACE passes.
      let mx = 0;
      let my = 0;
      if (input.left) mx -= 1;
      if (input.right) mx += 1;
      if (input.up) my -= 1;
      if (input.down) my += 1;
      const len = Math.sqrt(mx * mx + my * my) || 1;
      const wantSprint = input.sprint && pl.stamina > 1 && (mx !== 0 || my !== 0);
      const speed = wantSprint ? PM_CONFIG.sprintSpeed : PM_CONFIG.walkSpeed;
      pl.vx += (mx / len) * speed * 0.4;
      pl.vy += (my / len) * speed * 0.4;
      if (mx !== 0 || my !== 0) { pl.faceX = mx / len; pl.faceY = my / len; }
      pl.sprinting = wantSprint;
      if (wantSprint) pl.stamina = Math.max(0, pl.stamina - PM_CONFIG.staminaDrain * dt);
      else pl.stamina = Math.min(100, pl.stamina + PM_CONFIG.staminaRegen * dt);
      if (input.passQueued && ball.owner === pl) {
        const target = input.passTarget || pmBestPassTarget(state, pl);
        if (target) pmPassBall(state, pl, target);
      }
      if (input.shootQueued && ball.owner === pl) {
        const p = PM_CONFIG.pitch;
        const goalX = pmGoalX(state, 'red');
        pmShootBall(state, pl, goalX, p.y + p.h / 2 + (Math.random() - 0.5) * 50);
      }
    } else if (state.phase === 'play') {
      pmThinkPlayer(state, pl, dt);
    }
    // Integrate with soft friction and keep everyone on the pitch.
    pl.vx *= 0.86;
    pl.vy *= 0.86;
    const sp = Math.sqrt(pl.vx * pl.vx + pl.vy * pl.vy);
    const cap = pl.sprinting ? PM_CONFIG.sprintSpeed : PM_CONFIG.walkSpeed * 1.25;
    if (sp > cap) { pl.vx = (pl.vx / sp) * cap; pl.vy = (pl.vy / sp) * cap; }
    pl.x += pl.vx;
    pl.y += pl.vy;
    pl.runPhase += sp * 0.12;
    pmClampToPitch(pl);
  });
  input.passQueued = false;
  input.shootQueued = false;
  input.passTarget = null;
}

function pmUpdate(state, input, dt) {
  state.time += dt;
  if (state.frozen) return;
  if (state.bannerT > 0) state.bannerT -= 1;
  if (state.shake > 0) state.shake *= 0.88;
  if (state.excitement > 0) state.excitement = Math.max(0, state.excitement - 0.0016);
  state.confetti = state.confetti.filter(function alive(c) {
    c.x += c.vx;
    c.y += c.vy;
    c.life -= 1;
    return c.life > 0;
  });

  if (state.phase === 'kickoff') {
    state.phaseT += 1;
    if (state.phaseT > 70) {
      state.phase = 'play';
      state.banner = '';
      PmAudio.kickoff();
    }
    return;
  }

  if (state.phase === 'goal') {
    state.phaseT += 1;
    if (state.phaseT > 170) {
      pmResetKickoff(state, state.lastScorer === 'red' ? 'blue' : 'red');
    }
    return;
  }

  if (state.phase === 'fulltime') return;

  // Play: the clock runs, players move, the ball flies.
  state.clock -= dt;
  if (state.clock <= 0) {
    state.clock = 0;
    state.phase = 'fulltime';
    state.banner = '';
    PmAudio.fullTime();
    return;
  }
  pmStepPlayers(state, input, dt);
  pmStepBall(state);
  pmStepTackles(state);
  if (state.phase === 'play' && !state.ball.owner) pmPickControlled(state);
}

function pmRestartMatch(state) {
  const fresh = pmNewMatch();
  Object.keys(fresh).forEach(function copyKey(k) { state[k] = fresh[k]; });
  pmResetKickoff(state, 'red');
}
