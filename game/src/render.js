// Pasar Malam Cup — everything drawn on the canvas: pitch, crowd, players,
// ball, scoreboard and banners. One file, one job: how the game looks.

function pmBuildCrowd(state) {
  if (state._crowd) return state._crowd;
  const rng = pmMulberry32(state.crowdSeed);
  const shirts = ['#e63946', '#2a7fff', '#ffd166', '#f4f1de', '#ff8fa3', '#7bd389', '#c77dff'];
  const crowd = [];
  for (let strip = 0; strip < 2; strip++) {
    const yBase = strip === 0 ? PM_CONFIG.crowdStripTop : PM_CONFIG.crowdStripBottom;
    for (let i = 0; i < 150; i++) {
      crowd.push({
        x: 30 + rng() * 1220,
        y: yBase + 4 + rng() * 18,
        r: 2.6 + rng() * 2.4,
        colour: shirts[Math.floor(rng() * shirts.length)],
        phase: rng() * Math.PI * 2,
        speed: 0.08 + rng() * 0.12,
      });
    }
  }
  state._crowd = crowd;
  return crowd;
}

function pmFormatClock(seconds) {
  const s = Math.max(0, Math.ceil(seconds));
  const m = Math.floor(s / 60);
  const r = s % 60;
  return (m < 10 ? '0' : '') + m + ':' + (r < 10 ? '0' : '') + r;
}

function pmDrawTopBar(ctx, state) {
  const W = PM_CONFIG.canvasWidth;
  const H = PM_CONFIG.topBarHeight;
  ctx.fillStyle = '#0e1a2e';
  ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = '#1b2f4d';
  ctx.fillRect(0, H - 3, W, 3);

  // Night-market lanterns along the top bar, title stacked beneath them.
  const lanterns = ['#ffd166', '#ff6b6b', '#ff8fa3', '#ffd166', '#7bd389'];
  for (let i = 0; i < 9; i++) {
    const x = 26 + i * 30;
    ctx.fillStyle = lanterns[i % lanterns.length];
    ctx.beginPath();
    ctx.arc(x, 14, 5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(255,209,102,0.25)';
    ctx.beginPath();
    ctx.arc(x, 14, 10, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#f4f1de';
  ctx.font = 'bold 19px sans-serif';
  ctx.fillText('PASAR MALAM CUP', 26, 42);
  ctx.fillStyle = '#9db4d0';
  ctx.font = '12px sans-serif';
  ctx.fillText('Night-market street cup  ·  5 v 5', 26, 61);

  // Centre scoreboard: chips, score, clock.
  const cx = W / 2;
  ctx.fillStyle = '#14263f';
  ctx.strokeStyle = '#35507a';
  ctx.lineWidth = 2;
  roundRect(ctx, cx - 215, 8, 430, 56, 10);
  ctx.fill();
  ctx.stroke();

  ctx.textAlign = 'center';
  ctx.font = 'bold 21px sans-serif';
  ctx.fillStyle = '#ff5d6c';
  ctx.fillText('MERAH', cx - 158, 36);
  ctx.fillStyle = '#5ea8ff';
  ctx.fillText('BIRU', cx + 158, 36);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 34px sans-serif';
  ctx.fillText(state.score.red + '  –  ' + state.score.blue, cx, 34);
  ctx.fillStyle = '#ffd166';
  ctx.font = 'bold 20px sans-serif';
  ctx.fillText(pmFormatClock(state.clock), cx, 56);

  // Stamina bar for the controlled player, top right.
  const controlled = state.controlled;
  const stamina = controlled ? controlled.stamina : 100;
  ctx.textAlign = 'right';
  ctx.fillStyle = '#9db4d0';
  ctx.font = 'bold 12px sans-serif';
  ctx.fillText('SPRINT', W - 24, 16);
  ctx.fillStyle = '#22395c';
  roundRect(ctx, W - 184, 26, 160, 12, 6);
  ctx.fill();
  ctx.fillStyle = stamina > 25 ? '#ffd166' : '#e63946';
  if (stamina > 0) {
    roundRect(ctx, W - 184, 26, 160 * (stamina / 100), 12, 6);
    ctx.fill();
  }
  ctx.fillStyle = '#9db4d0';
  ctx.font = '11px sans-serif';
  ctx.fillText('WASD move · SPACE pass · X shoot · SHIFT sprint', W - 24, 52);
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function pmDrawCrowd(ctx, state) {
  const crowd = pmBuildCrowd(state);
  const bounce = state.excitement;
  const t = state.time;
  crowd.forEach(function drawFan(fan) {
    const jump = bounce * Math.abs(Math.sin(t * fan.speed * 8 + fan.phase)) * 7;
    ctx.fillStyle = fan.colour;
    ctx.beginPath();
    ctx.arc(fan.x, fan.y - jump, fan.r, 0, Math.PI * 2);
    ctx.fill();
  });
  // Confetti thrown when a goal goes in.
  state.confetti.forEach(function drawPiece(c) {
    ctx.fillStyle = c.colour;
    ctx.fillRect(c.x - 2, c.y - 2, 4, 4);
  });
}

function pmDrawPitch(ctx) {
  const p = PM_CONFIG.pitch;
  // Mowing stripes.
  const stripes = 12;
  for (let i = 0; i < stripes; i++) {
    ctx.fillStyle = i % 2 === 0 ? '#3d9b4f' : '#359245';
    ctx.fillRect(p.x + (i * p.w) / stripes, p.y, p.w / stripes + 1, p.h);
  }
  // Boundary and markings.
  ctx.strokeStyle = 'rgba(255,255,255,0.92)';
  ctx.lineWidth = 3;
  ctx.strokeRect(p.x, p.y, p.w, p.h);
  ctx.beginPath();
  ctx.moveTo(p.x + p.w / 2, p.y);
  ctx.lineTo(p.x + p.w / 2, p.y + p.h);
  ctx.stroke();
  const cx = p.x + p.w / 2;
  const cy = p.y + p.h / 2;
  ctx.beginPath();
  ctx.arc(cx, cy, 78, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(cx, cy, 4, 0, Math.PI * 2);
  ctx.fill();
  // Penalty boxes, six-yard boxes and corner arcs, both ends.
  [1, -1].forEach(function side(dir) {
    const gx = dir === 1 ? p.x : p.x + p.w;
    const bx = dir === 1 ? p.x : p.x + p.w - 170;
    ctx.strokeRect(bx, cy - 150, 170, 300);
    const sx = dir === 1 ? p.x : p.x + p.w - 70;
    ctx.strokeRect(sx, cy - 88, 70, 176);
    ctx.beginPath();
    ctx.arc(dir === 1 ? p.x + 118 : p.x + p.w - 118, cy, 4, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(dir === 1 ? p.x + 118 : p.x + p.w - 118, cy, 62, dir === 1 ? -0.9 : Math.PI - 0.9, dir === 1 ? 0.9 : Math.PI + 0.9);
    ctx.stroke();
  });
  // Corner arcs.
  [[p.x, p.y], [p.x + p.w, p.y], [p.x, p.y + p.h], [p.x + p.w, p.y + p.h]].forEach(function corner(c) {
    ctx.beginPath();
    ctx.arc(c[0], c[1], 18, 0, Math.PI * 2);
    ctx.stroke();
  });
}

function pmDrawGoals(ctx) {
  const p = PM_CONFIG.pitch;
  const cy = p.y + p.h / 2;
  const half = PM_CONFIG.goalMouthHalf;
  const depth = PM_CONFIG.goalDepth;
  [p.x, p.x + p.w].forEach(function drawGoal(gx, i) {
    const dir = i === 0 ? -1 : 1;
    // Net.
    ctx.fillStyle = 'rgba(255,255,255,0.16)';
    ctx.fillRect(Math.min(gx, gx + dir * depth), cy - half, depth, half * 2);
    ctx.strokeStyle = 'rgba(255,255,255,0.55)';
    ctx.lineWidth = 1;
    for (let k = 1; k < 4; k++) {
      ctx.beginPath();
      ctx.moveTo(gx + dir * (depth * k) / 4, cy - half);
      ctx.lineTo(gx + dir * (depth * k) / 4, cy + half);
      ctx.stroke();
    }
    for (let k = 1; k < 5; k++) {
      ctx.beginPath();
      ctx.moveTo(Math.min(gx, gx + dir * depth), cy - half + (2 * half * k) / 5);
      ctx.lineTo(Math.max(gx, gx + dir * depth), cy - half + (2 * half * k) / 5);
      ctx.stroke();
    }
    // Frame and posts.
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(gx, cy - half);
    ctx.lineTo(gx + dir * depth, cy - half);
    ctx.lineTo(gx + dir * depth, cy + half);
    ctx.lineTo(gx, cy + half);
    ctx.stroke();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(gx, cy - half, PM_CONFIG.postRadius, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(gx, cy + half, PM_CONFIG.postRadius, 0, Math.PI * 2);
    ctx.fill();
  });
}

function pmDrawPlayers(ctx, state) {
  pmAllPlayers(state).forEach(function drawPlayer(pl) {
    const team = PM_TEAMS[pl.team];
    const isControlled = pl === state.controlled && !state.autoPlay;
    const bob = Math.sin(pl.runPhase) * 1.5;
    // Controlled-player marker.
    if (isControlled) {
      ctx.fillStyle = '#ffd166';
      ctx.beginPath();
      ctx.moveTo(pl.x, pl.y - 26);
      ctx.lineTo(pl.x - 7, pl.y - 36);
      ctx.lineTo(pl.x + 7, pl.y - 36);
      ctx.closePath();
      ctx.fill();
    }
    // Shadow, shirt, number.
    ctx.fillStyle = 'rgba(0,0,0,0.3)';
    ctx.beginPath();
    ctx.ellipse(pl.x + 2, pl.y + 10, 12, 5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = pl.role === 'GK' ? '#f4d35e' : team.shirt;
    ctx.strokeStyle = isControlled ? '#ffd166' : 'rgba(255,255,255,0.9)';
    ctx.lineWidth = isControlled ? 3.5 : 2;
    ctx.beginPath();
    ctx.arc(pl.x, pl.y + bob * 0.4, PM_CONFIG.playerRadius, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = pl.role === 'GK' ? '#222222' : '#ffffff';
    ctx.font = 'bold 12px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(String(pl.number), pl.x, pl.y + bob * 0.4 + 0.5);
    // Facing tick so the carrier's direction reads.
    ctx.strokeStyle = 'rgba(255,255,255,0.85)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(pl.x + pl.faceX * 13, pl.y + pl.faceY * 13);
    ctx.lineTo(pl.x + pl.faceX * 18, pl.y + pl.faceY * 18);
    ctx.stroke();
  });
}

function pmDrawBall(ctx, state) {
  const b = state.ball;
  // Pass lane: the ball's travel line to its receiver.
  if (b.state === 'pass' && b.receiver) {
    ctx.strokeStyle = 'rgba(255,255,255,0.5)';
    ctx.lineWidth = 2;
    ctx.setLineDash([8, 7]);
    ctx.beginPath();
    ctx.moveTo(b.x, b.y);
    ctx.lineTo(b.receiver.x, b.receiver.y);
    ctx.stroke();
    ctx.setLineDash([]);
  }
  // Motion trail so the ball reads at speed.
  b.trail.forEach(function drawTrailDot(dot, i) {
    const a = (i / b.trail.length) * 0.45;
    ctx.fillStyle = 'rgba(255,255,255,' + a.toFixed(2) + ')';
    ctx.beginPath();
    ctx.arc(dot.x, dot.y - dot.z, 7 - (b.trail.length - i) * 0.15, 0, Math.PI * 2);
    ctx.fill();
  });
  // Shadow stays on the grass while a shot rises.
  const lift = b.z;
  ctx.fillStyle = 'rgba(0,0,0,0.35)';
  ctx.beginPath();
  ctx.ellipse(b.x + 2, b.y + 8, 10 - Math.min(4, lift * 0.12), 4.5, 0, 0, Math.PI * 2);
  ctx.fill();
  const scale = 1 + Math.min(0.35, lift * 0.012);
  ctx.fillStyle = '#ffffff';
  ctx.strokeStyle = '#222222';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.arc(b.x, b.y - lift, PM_CONFIG.ballRadius * scale, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#222222';
  ctx.beginPath();
  ctx.arc(b.x - 2, b.y - lift - 1, 2.6, 0, Math.PI * 2);
  ctx.fill();
}

function pmDrawBanner(ctx, state) {
  if (!state.banner || state.bannerT <= 0) return;
  const W = PM_CONFIG.canvasWidth;
  const pulse = 1 + 0.12 * Math.sin(state.time * 0.35);
  ctx.save();
  ctx.translate(W / 2, 380);
  ctx.scale(pulse, pulse);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = 'bold 92px sans-serif';
  ctx.lineWidth = 10;
  ctx.strokeStyle = 'rgba(20,16,0,0.85)';
  ctx.strokeText(state.banner, 0, 0);
  ctx.fillStyle = state.banner === 'GOAL!' ? '#ffd166' : '#ffffff';
  ctx.fillText(state.banner, 0, 0);
  ctx.restore();
  if (state.banner === 'GOAL!' && state.lastScorer) {
    ctx.textAlign = 'center';
    ctx.font = 'bold 26px sans-serif';
    ctx.fillStyle = '#ffffff';
    ctx.fillText(PM_TEAMS[state.lastScorer].name + ' SCORES  ·  ' + state.score.red + ' – ' + state.score.blue, W / 2, 452);
  }
}

function pmDrawFullTime(ctx, state) {
  const W = PM_CONFIG.canvasWidth;
  ctx.fillStyle = 'rgba(8,14,26,0.72)';
  ctx.fillRect(0, 0, W, PM_CONFIG.canvasHeight);
  ctx.fillStyle = '#14263f';
  ctx.strokeStyle = '#ffd166';
  ctx.lineWidth = 3;
  roundRect(ctx, W / 2 - 300, 210, 600, 330, 16);
  ctx.fill();
  ctx.stroke();
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#ffd166';
  ctx.font = 'bold 56px sans-serif';
  ctx.fillText('FULL TIME', W / 2, 268);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 64px sans-serif';
  ctx.fillText(state.score.red + '  –  ' + state.score.blue, W / 2, 348);
  ctx.font = 'bold 24px sans-serif';
  ctx.fillStyle = '#ff5d6c';
  ctx.fillText('MERAH', W / 2 - 170, 348);
  ctx.fillStyle = '#5ea8ff';
  ctx.fillText('BIRU', W / 2 + 170, 348);
  const result = state.score.red > state.score.blue
    ? 'MERAH LIFTS THE PASAR MALAM CUP!'
    : state.score.blue > state.score.red
      ? 'BIRU LIFTS THE PASAR MALAM CUP!'
      : 'A DRAW UNDER THE LANTERNS — SHARED GLORY';
  ctx.fillStyle = '#f4f1de';
  ctx.font = 'bold 22px sans-serif';
  ctx.fillText(result, W / 2, 420);
  ctx.fillStyle = '#9db4d0';
  ctx.font = '16px sans-serif';
  ctx.fillText('Press R for a rematch', W / 2, 478);
}

function pmRender(ctx, state) {
  ctx.save();
  if (state.shake > 0.5) {
    ctx.translate((Math.random() - 0.5) * state.shake, (Math.random() - 0.5) * state.shake);
  }
  ctx.fillStyle = '#101b2e';
  ctx.fillRect(-20, -20, PM_CONFIG.canvasWidth + 40, PM_CONFIG.canvasHeight + 40);
  pmDrawTopBar(ctx, state);
  pmDrawCrowd(ctx, state);
  pmDrawPitch(ctx);
  pmDrawGoals(ctx);
  pmDrawPlayers(ctx, state);
  pmDrawBall(ctx, state);
  pmDrawBanner(ctx, state);
  if (state.phase === 'fulltime') pmDrawFullTime(ctx, state);
  ctx.restore();
}
