// Harbor Lights Derby — all drawing: the harbor stadium, the pitch,
// the players, the ball, the scoreboard and every screen state.
import { BALL_RADIUS, PITCH, PLAYER_RADIUS, TEAMS, VIEW_H, VIEW_W } from './config.js';

function fmtClock(seconds) {
  const s = Math.max(0, Math.floor(seconds));
  return `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;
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

function drawStands(ctx, world) {
  // Night sky, harbor lights and a crowd that never sits still.
  const sky = ctx.createLinearGradient(0, 0, 0, 120);
  sky.addColorStop(0, '#0b1026');
  sky.addColorStop(1, '#1c2b52');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  // Harbor lighthouse beams sweeping the sky.
  ctx.save();
  ctx.globalAlpha = 0.10;
  ctx.fillStyle = '#ffe9a8';
  ctx.beginPath();
  ctx.moveTo(60, 60);
  ctx.lineTo(420, 0);
  ctx.lineTo(560, 0);
  ctx.lineTo(120, 70);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
  // Crowd dots in the stands above and below the pitch.
  const t = world.clock + world.phaseTime;
  for (let i = 0; i < 420; i++) {
    const gx = (i * 97) % VIEW_W;
    const top = i % 2 === 0;
    const gy = top ? 14 + ((i * 53) % 58) : VIEW_H - 58 + ((i * 41) % 44);
    const hue = (i * 47) % 360;
    ctx.fillStyle = `hsl(${hue} 70% ${58 + 12 * Math.sin(t * 2 + i)}%)`;
    ctx.fillRect(gx, gy, 5, 5);
  }
  // Floodlight masts.
  ctx.fillStyle = '#2a3350';
  for (const fx of [150, 640, 1130]) {
    ctx.fillRect(fx, 8, 6, 60);
    ctx.fillStyle = '#ffe9a8';
    ctx.fillRect(fx - 14, 2, 34, 8);
    ctx.fillStyle = '#2a3350';
  }
}

function drawPitch(ctx) {
  // Mown stripes.
  for (let i = 0; i < 10; i++) {
    ctx.fillStyle = i % 2 ? '#2f9e44' : '#2a8f3d';
    ctx.fillRect(PITCH.x + (i * PITCH.w) / 10, PITCH.y, PITCH.w / 10 + 1, PITCH.h);
  }
  ctx.strokeStyle = PITCH.lineColor;
  ctx.lineWidth = 3;
  ctx.strokeRect(PITCH.x, PITCH.y, PITCH.w, PITCH.h);
  // Halfway line and centre circle.
  ctx.beginPath();
  ctx.moveTo(PITCH.x + PITCH.w / 2, PITCH.y);
  ctx.lineTo(PITCH.x + PITCH.w / 2, PITCH.y + PITCH.h);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(PITCH.x + PITCH.w / 2, PITCH.y + PITCH.h / 2, 78, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(PITCH.x + PITCH.w / 2, PITCH.y + PITCH.h / 2, 5, 0, Math.PI * 2);
  ctx.fill();
  // Penalty boxes and six-yard boxes, both ends.
  for (const side of [0, 1]) {
    const bx = side === 0 ? PITCH.x : PITCH.x + PITCH.w - 150;
    ctx.strokeRect(bx, PITCH.y + PITCH.h / 2 - 130, 150, 260);
    const sx = side === 0 ? PITCH.x : PITCH.x + PITCH.w - 62;
    ctx.strokeRect(sx, PITCH.y + PITCH.h / 2 - 74, 62, 148);
    const px = side === 0 ? PITCH.x + 108 : PITCH.x + PITCH.w - 108;
    ctx.beginPath();
    ctx.arc(px, PITCH.y + PITCH.h / 2, 4, 0, Math.PI * 2);
    ctx.fill();
  }
  // Corner arcs.
  for (const [cx, cy, a0] of [
    [PITCH.x, PITCH.y, 0],
    [PITCH.x + PITCH.w, PITCH.y, Math.PI / 2],
    [PITCH.x + PITCH.w, PITCH.y + PITCH.h, Math.PI],
    [PITCH.x, PITCH.y + PITCH.h, -Math.PI / 2],
  ]) {
    ctx.beginPath();
    ctx.arc(cx, cy, 18, a0, a0 + Math.PI / 2);
    ctx.stroke();
  }
}

function drawGoals(ctx) {
  const cy = PITCH.y + PITCH.h / 2;
  const half = PITCH.goalWidth / 2;
  for (const side of [0, 1]) {
    const x0 = side === 0 ? PITCH.x : PITCH.x + PITCH.w;
    const x1 = side === 0 ? PITCH.x - PITCH.goalDepth : PITCH.x + PITCH.w + PITCH.goalDepth;
    ctx.fillStyle = 'rgba(255,255,255,0.16)';
    ctx.fillRect(Math.min(x0, x1), cy - half, PITCH.goalDepth, PITCH.goalWidth);
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(x0, cy - half);
    ctx.lineTo(x1, cy - half);
    ctx.lineTo(x1, cy + half);
    ctx.lineTo(x0, cy + half);
    ctx.stroke();
    // Net mesh.
    ctx.strokeStyle = 'rgba(255,255,255,0.45)';
    ctx.lineWidth = 1;
    for (let i = 1; i < 6; i++) {
      const ny = cy - half + (i * PITCH.goalWidth) / 6;
      ctx.beginPath();
      ctx.moveTo(x0, ny);
      ctx.lineTo(x1, ny);
      ctx.stroke();
    }
    for (let i = 1; i < 4; i++) {
      const nx = x0 + ((x1 - x0) * i) / 4;
      ctx.beginPath();
      ctx.moveTo(nx, cy - half);
      ctx.lineTo(nx, cy + half);
      ctx.stroke();
    }
  }
}

function drawPlayer(ctx, p, world) {
  const team = TEAMS[p.team];
  // Shadow.
  ctx.fillStyle = 'rgba(0,0,0,0.28)';
  ctx.beginPath();
  ctx.ellipse(p.x + 3, p.y + PLAYER_RADIUS - 2, PLAYER_RADIUS, 6, 0, 0, Math.PI * 2);
  ctx.fill();
  // Kit: circle with trim ring and shirt number.
  ctx.fillStyle = team.color;
  ctx.beginPath();
  ctx.arc(p.x, p.y, PLAYER_RADIUS, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = team.trim;
  ctx.lineWidth = 2.5;
  ctx.stroke();
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 13px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(String(p.number), p.x, p.y + 0.5);
  // Keeper wears a sash.
  if (p.isKeeper) {
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(p.x - 10, p.y + 10);
    ctx.lineTo(p.x + 10, p.y - 10);
    ctx.stroke();
  }
  // Ring under the player you control.
  if (p.controlled && world.phase === 'play') {
    ctx.strokeStyle = '#ffd23e';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(p.x, p.y, PLAYER_RADIUS + 7, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = '#ffd23e';
    ctx.beginPath();
    ctx.moveTo(p.x, p.y - PLAYER_RADIUS - 16);
    ctx.lineTo(p.x - 6, p.y - PLAYER_RADIUS - 26);
    ctx.lineTo(p.x + 6, p.y - PLAYER_RADIUS - 26);
    ctx.closePath();
    ctx.fill();
  }
}

function drawBall(ctx, world) {
  const b = world.ball;
  const lift = b.z * 0.35;
  ctx.fillStyle = 'rgba(0,0,0,0.30)';
  ctx.beginPath();
  ctx.ellipse(b.x + 2, b.y + 4, BALL_RADIUS, BALL_RADIUS * 0.45, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(b.x, b.y - lift, BALL_RADIUS, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#1c2733';
  ctx.lineWidth = 1.5;
  ctx.stroke();
  ctx.fillStyle = '#1c2733';
  ctx.beginPath();
  ctx.arc(b.x, b.y - lift, 3, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(b.x - 5, b.y - lift - 3, 1.6, 0, Math.PI * 2);
  ctx.arc(b.x + 5, b.y - lift + 2, 1.6, 0, Math.PI * 2);
  ctx.fill();
}

function drawScoreboard(ctx, world) {
  const w = 560;
  const h = 62;
  const x = (VIEW_W - w) / 2;
  const y = 16;
  ctx.fillStyle = 'rgba(8,12,24,0.88)';
  roundRect(ctx, x, y, w, h, 12);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.25)';
  ctx.lineWidth = 1.5;
  roundRect(ctx, x, y, w, h, 12);
  ctx.stroke();
  ctx.textBaseline = 'middle';
  // Home side.
  ctx.fillStyle = TEAMS.home.color;
  roundRect(ctx, x + 10, y + 10, 150, 42, 8);
  ctx.fill();
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 17px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('FOX  Ember Foxes', x + 20, y + 32);
  // Away side.
  ctx.fillStyle = TEAMS.away.color;
  roundRect(ctx, x + w - 160, y + 10, 150, 42, 8);
  ctx.fill();
  ctx.fillStyle = '#fff';
  ctx.textAlign = 'right';
  ctx.fillText('Harbor Seals  SEA', x + w - 20, y + 32);
  // Score and clock in the middle.
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 30px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(`${world.score.home} — ${world.score.away}`, VIEW_W / 2, y + 24);
  ctx.fillStyle = '#ffd23e';
  ctx.font = 'bold 15px system-ui, sans-serif';
  ctx.fillText(world.phase === 'fulltime' ? 'FULL TIME' : fmtClock(world.clock), VIEW_W / 2, y + 50);
}

function drawHintBar(ctx, world) {
  ctx.fillStyle = 'rgba(8,12,24,0.75)';
  roundRect(ctx, 70, VIEW_H - 44, VIEW_W - 140, 30, 8);
  ctx.fill();
  ctx.fillStyle = '#dfe6f2';
  ctx.font = '15px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  const hint = world.phase === 'play'
    ? 'WASD / Arrow keys — move   •   SPACE — shoot   •   X — pass   •   Click — shoot toward the mouse   •   M — mute'
    : 'ENTER — kick off   •   R — restart the match   •   M — mute';
  ctx.fillText(hint, VIEW_W / 2, VIEW_H - 29);
}

function drawTitle(ctx, world) {
  ctx.fillStyle = 'rgba(6,10,22,0.62)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffd23e';
  ctx.font = 'bold 26px system-ui, sans-serif';
  ctx.fillText('★  UNDER THE HARBOR LIGHTS  ★', VIEW_W / 2, 190);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 84px system-ui, sans-serif';
  ctx.fillText('HARBOR LIGHTS', VIEW_W / 2, 280);
  ctx.font = 'bold 84px system-ui, sans-serif';
  ctx.fillStyle = '#ff7a1a';
  ctx.fillText('DERBY', VIEW_W / 2, 368);
  ctx.fillStyle = '#dfe6f2';
  ctx.font = '22px system-ui, sans-serif';
  ctx.fillText('Ember Foxes  vs  Harbor Seals  —  a two-minute match under the lights', VIEW_W / 2, 424);
  ctx.fillStyle = '#ffd23e';
  ctx.font = 'bold 26px system-ui, sans-serif';
  const blink = Math.floor(world.phaseTime * 1.6) % 2 === 0;
  if (blink) ctx.fillText('Press ENTER to kick off', VIEW_W / 2, 500);
  ctx.fillStyle = '#aeb8cc';
  ctx.font = '17px system-ui, sans-serif';
  ctx.fillText('You control the Foxes. The gold ring marks your player — it switches to the Fox nearest the ball.', VIEW_W / 2, 552);
}

function drawGoalBanner(ctx, world) {
  ctx.fillStyle = 'rgba(6,10,22,0.45)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffd23e';
  ctx.font = 'bold 96px system-ui, sans-serif';
  ctx.fillText('GOAL!', VIEW_W / 2, 300);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 30px system-ui, sans-serif';
  ctx.fillText(world.goalMessage, VIEW_W / 2, 360);
  ctx.fillStyle = '#dfe6f2';
  ctx.font = '26px system-ui, sans-serif';
  ctx.fillText(`${TEAMS.home.short} ${world.score.home} — ${world.score.away} ${TEAMS.away.short}`, VIEW_W / 2, 410);
}

function drawFullTime(ctx, world) {
  ctx.fillStyle = 'rgba(6,10,22,0.72)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffd23e';
  ctx.font = 'bold 30px system-ui, sans-serif';
  ctx.fillText('FULL TIME', VIEW_W / 2, 200);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 64px system-ui, sans-serif';
  ctx.fillText(`${TEAMS.home.name} ${world.score.home} — ${world.score.away} ${TEAMS.away.name}`, VIEW_W / 2, 290);
  const verdict = world.score.home > world.score.away
    ? 'The Foxes take the derby under the harbor lights!'
    : world.score.home < world.score.away
      ? 'The Seals steal the derby at the death!'
      : 'Honours even — a derby to remember!';
  ctx.fillStyle = '#dfe6f2';
  ctx.font = '24px system-ui, sans-serif';
  ctx.fillText(verdict, VIEW_W / 2, 350);
  ctx.fillStyle = '#ffd23e';
  ctx.font = 'bold 24px system-ui, sans-serif';
  const blink = Math.floor(world.phaseTime * 1.6) % 2 === 0;
  if (blink) ctx.fillText('Press R to play again', VIEW_W / 2, 430);
}

export function render(ctx, world) {
  drawStands(ctx, world);
  drawPitch(ctx);
  drawGoals(ctx);
  // Players sorted so lower ones draw on top; the ball draws last.
  const sorted = [...world.players].sort((a, b) => a.y - b.y);
  for (const p of sorted) drawPlayer(ctx, p, world);
  drawBall(ctx, world);
  drawScoreboard(ctx, world);
  if (world.phase === 'title') drawTitle(ctx, world);
  else if (world.phase === 'goal') drawGoalBanner(ctx, world);
  else if (world.phase === 'fulltime') drawFullTime(ctx, world);
  drawHintBar(ctx, world);
}
