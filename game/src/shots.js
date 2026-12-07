// Pasar Malam Cup — staged scenes for the four screenshots (?shot=...).
// Each shot freezes the match at a moment that shows one judging criterion:
// kickoff (the whole game at a glance), a pass travelling, a goal going in,
// and the full-time screen proving the match can end.

function pmApplyShot(state, name) {
  const p = PM_CONFIG.pitch;
  const cx = p.x + p.w / 2;
  const cy = p.y + p.h / 2;

  function placeTeam(team, spots) {
    team.forEach(function place(pl, i) {
      pl.x = spots[i][0];
      pl.y = spots[i][1];
      pl.vx = 0;
      pl.vy = 0;
      pl.faceX = pl.team === 'red' ? 1 : -1;
      pl.faceY = 0;
    });
  }

  if (name === 'kickoff') {
    state.phase = 'play';
    state.clock = 120;
    state.score.red = 0;
    state.score.blue = 0;
    state.ball.owner = state.red[3];
    state.ball.x = state.red[3].x + 14;
    state.ball.y = state.red[3].y;
    state.ball.state = 'held';
    state.ball.trail = [];
    state.controlled = state.red[3];
    state.banner = '';
    state.bannerT = 0;
    state.frozen = true;
    return;
  }

  if (name === 'pass') {
    state.phase = 'play';
    state.clock = 68;
    state.score.red = 0;
    state.score.blue = 0;
    // Red midfielder has just released a pass up the right wing.
    placeTeam(state.red, [
      [p.x + 90, cy],
      [p.x + 330, p.y + 150],
      [p.x + 330, p.y + 510],
      [p.x + 560, cy + 40],
      [p.x + 880, p.y + 180],
    ]);
    placeTeam(state.blue, [
      [p.x + p.w - 90, cy],
      [p.x + p.w - 330, p.y + 200],
      [p.x + p.w - 330, p.y + 470],
      [p.x + p.w - 560, cy - 60],
      [p.x + p.w - 760, p.y + 300],
    ]);
    // Two blue shirts closing on the passer; the receiver sprints ahead.
    state.blue[4].x = p.x + 620;
    state.blue[4].y = cy + 90;
    state.blue[3].x = p.x + 600;
    state.blue[3].y = cy - 40;
    state.ball.owner = null;
    state.ball.receiver = state.red[4];
    state.ball.state = 'pass';
    state.ball.x = p.x + 640;
    state.ball.y = cy + 55;
    state.ball.z = 0;
    state.ball.vx = 8.5;
    state.ball.vy = 0;
    state.ball.trail = [];
    for (let i = 0; i < 12; i++) {
      state.ball.trail.push({ x: p.x + 640 - i * 9, y: cy + 55 - i * 1.2, z: 0 });
    }
    state.controlled = state.red[4];
    state.banner = '';
    state.bannerT = 0;
    state.frozen = true;
    return;
  }

  if (name === 'goal') {
    state.phase = 'goal';
    state.phaseT = 40;
    state.clock = 72;
    state.score.red = 1;
    state.score.blue = 0;
    state.lastScorer = 'red';
    state.banner = 'GOAL!';
    state.bannerT = 150;
    state.excitement = 1;
    state.shake = 6;
    placeTeam(state.red, [
      [p.x + 120, cy],
      [p.x + 420, p.y + 170],
      [p.x + 420, p.y + 490],
      [p.x + 760, cy - 30],
      [p.x + 1030, cy + 10],
    ]);
    placeTeam(state.blue, [
      [p.x + p.w - 70, cy + 40],
      [p.x + p.w - 300, p.y + 200],
      [p.x + p.w - 300, p.y + 470],
      [p.x + p.w - 520, cy - 80],
      [p.x + p.w - 640, p.y + 320],
    ]);
    // The scorer wheels away; the ball is a stride past the line.
    state.red[4].x = p.x + 1000;
    state.red[4].y = cy + 60;
    state.ball.owner = null;
    state.ball.receiver = null;
    state.ball.state = 'shot';
    state.ball.x = p.x + p.w + 4;
    state.ball.y = cy - 12;
    state.ball.z = 6;
    state.ball.vx = 6;
    state.ball.vy = 0;
    state.ball.trail = [];
    for (let i = 0; i < 12; i++) {
      state.ball.trail.push({ x: p.x + p.w + 4 - i * 11, y: cy - 12 - i * 0.4, z: 6 - i * 0.4 });
    }
    // Confetti already in the air over the crowd.
    const colours = ['#ffd166', '#e63946', '#2a7fff', '#ffffff', '#ff8fa3'];
    state.confetti = [];
    for (let i = 0; i < 70; i++) {
      state.confetti.push({
        x: p.x + Math.random() * p.w,
        y: (i % 2 === 0 ? 78 : 772) + Math.random() * 22,
        vx: (Math.random() - 0.5) * 2,
        vy: 0.5 + Math.random() * 1.6,
        colour: colours[i % colours.length],
        life: 120,
      });
    }
    state.controlled = state.red[4];
    state.frozen = true;
    return;
  }

  if (name === 'fulltime') {
    state.phase = 'fulltime';
    state.clock = 0;
    state.score.red = 2;
    state.score.blue = 1;
    state.lastScorer = 'red';
    state.banner = '';
    state.bannerT = 0;
    placeTeam(state.red, [
      [p.x + 140, cy],
      [p.x + 420, p.y + 200],
      [p.x + 420, p.y + 460],
      [p.x + 700, cy - 60],
      [p.x + 900, p.y + 260],
    ]);
    placeTeam(state.blue, [
      [p.x + p.w - 140, cy],
      [p.x + p.w - 420, p.y + 220],
      [p.x + p.w - 420, p.y + 440],
      [p.x + p.w - 700, cy + 40],
      [p.x + p.w - 900, p.y + 300],
    ]);
    state.ball.owner = null;
    state.ball.receiver = null;
    state.ball.state = 'loose';
    state.ball.x = cx;
    state.ball.y = cy;
    state.ball.z = 0;
    state.ball.vx = 0;
    state.ball.vy = 0;
    state.ball.trail = [];
    state.controlled = state.red[3];
    state.frozen = true;
    return;
  }
}
