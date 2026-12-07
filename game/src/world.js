// Harbor Lights Derby — the match world: players, ball, physics and AI.
// Two teams of five (goalkeeper + four outfield players) on one pitch.
import {
  BALL_FRICTION, BALL_RADIUS, FORMATION, MATCH_SECONDS, PASS_POWER,
  PITCH, PLAYER_RADIUS, PLAYER_SPEED, SHOOT_POWER, TEAMS,
} from './config.js';
import { sfx } from './audio.js';

function clamp(v, lo, hi) {
  return v < lo ? lo : v > hi ? hi : v;
}
function dist(ax, ay, bx, by) {
  return Math.hypot(ax - bx, ay - by);
}
function norm(dx, dy) {
  const d = Math.hypot(dx, dy) || 1;
  return [dx / d, dy / d];
}

function makePlayer(team, index, x, y) {
  return {
    team: team.id, index, x, y, vx: 0, vy: 0,
    homeX: x, homeY: y,
    isKeeper: index === 0,
    number: index === 0 ? 1 : index + 1,
    speed: index === 0 ? PLAYER_SPEED * 0.92 : PLAYER_SPEED,
    controlled: false,
    kickCooldown: 0,
  };
}

export function createWorld() {
  const world = {
    players: [],
    ball: { x: 0, y: 0, vx: 0, vy: 0, z: 0, vz: 0 },
    score: { home: 0, away: 0 },
    clock: 0, // seconds elapsed in the match
    phase: 'title', // title | play | goal | fulltime
    phaseTime: 0,
    lastScorer: null,
    goalMessage: '',
    controlledIndex: 4,
    events: [],
  };
  for (const [teamKey, team] of Object.entries(TEAMS)) {
    FORMATION[teamKey].forEach(([fx, fy], i) => {
      world.players.push(makePlayer(
        team, i,
        PITCH.x + fx * PITCH.w,
        PITCH.y + fy * PITCH.h,
      ));
    });
  }
  resetKickoff(world, 'home');
  return world;
}

export function goalCenter(teamId) {
  // The goal a team attacks: home attacks right, away attacks left.
  const dir = TEAMS[teamId].attackDir;
  return {
    x: dir > 0 ? PITCH.x + PITCH.w : PITCH.x,
    y: PITCH.y + PITCH.h / 2,
  };
}

function ownGoalLineX(teamId) {
  return TEAMS[teamId].attackDir > 0 ? PITCH.x : PITCH.x + PITCH.w;
}

export function resetKickoff(world, possessingTeam) {
  for (const p of world.players) {
    p.x = p.homeX;
    p.y = p.homeY;
    p.vx = 0;
    p.vy = 0;
    p.kickCooldown = 0;
  }
  // Striker of the possessing team takes the kickoff at the centre spot.
  const striker = world.players.find((p) => p.team === possessingTeam && p.index === 4);
  striker.x = PITCH.x + PITCH.w / 2 - TEAMS[possessingTeam].attackDir * 26;
  striker.y = PITCH.y + PITCH.h / 2;
  // Everyone else starts in their own half, outside the centre circle,
  // so nobody wins the ball before the whistle has faded.
  const cx = PITCH.x + PITCH.w / 2;
  for (const p of world.players) {
    if (p === striker || p.isKeeper) continue;
    if (p.team === 'home' && p.x > cx - 90) p.x = 2 * (cx - 90) - p.x;
    if (p.team === 'away' && p.x < cx + 90) p.x = 2 * (cx + 90) - p.x;
  }
  for (const p of world.players) p.controlled = false;
  const homeStriker = world.players.find((p) => p.team === 'home' && p.index === 4);
  homeStriker.controlled = true;
  world.ball.x = PITCH.x + PITCH.w / 2;
  world.ball.y = PITCH.y + PITCH.h / 2;
  world.ball.vx = 0;
  world.ball.vy = 0;
  world.ball.z = 0;
  world.ball.vz = 0;
  world.controlledIndex = 4;
}

export function startMatch(world) {
  world.phase = 'play';
  world.phaseTime = 0;
  world.clock = 0;
  world.score.home = 0;
  world.score.away = 0;
  resetKickoff(world, 'home');
  sfx.whistle(1);
}

function nearestOutfield(world, teamId, x, y) {
  let best = null;
  let bestD = Infinity;
  for (const p of world.players) {
    if (p.team !== teamId || p.isKeeper) continue;
    const d = dist(p.x, p.y, x, y);
    if (d < bestD) {
      bestD = d;
      best = p;
    }
  }
  return best;
}

function moveToward(p, tx, ty, speed, dt) {
  const [nx, ny] = norm(tx - p.x, ty - p.y);
  const d = dist(p.x, p.y, tx, ty);
  const step = Math.min(speed * dt, d);
  p.x += nx * step;
  p.y += ny * step;
}

function kickBall(world, player, tx, ty, power) {
  const [nx, ny] = norm(tx - player.x, ty - player.y);
  world.ball.vx = nx * power;
  world.ball.vy = ny * power;
  world.ball.vz = power > 500 ? 160 : 60;
  player.kickCooldown = 0.35;
  sfx.kick(power / SHOOT_POWER);
}

function teamHasBall(world, teamId) {
  // The team whose outfield player is closest to a slow ball owns it.
  const b = world.ball;
  const speed = Math.hypot(b.vx, b.vy);
  if (speed > 260) return null;
  let best = null;
  let bestD = Infinity;
  for (const p of world.players) {
    if (p.isKeeper) continue;
    const d = dist(p.x, p.y, b.x, b.y);
    if (d < bestD) {
      bestD = d;
      best = p;
    }
  }
  return bestD < 60 ? best.team : null;
}

function updateAI(world, dt) {
  const b = world.ball;
  const owner = teamHasBall(world, 'home');
  for (const p of world.players) {
    if (p.controlled) continue;
    p.kickCooldown = Math.max(0, p.kickCooldown - dt);
    const team = TEAMS[p.team];
    const gx = PITCH.x + (p.team === 'home' ? 0.06 : 0.94) * PITCH.w;
    if (p.isKeeper) {
      // Keeper guards the goal line, shuffling with the ball and diving out
      // when it comes close.
      const tx = clamp(gx + (team.attackDir > 0 ? -14 : 14), PITCH.x - 10, PITCH.x + PITCH.w + 10);
      const ty = clamp(b.y, PITCH.y + PITCH.h / 2 - 62, PITCH.y + PITCH.h / 2 + 62);
      const ballClose = dist(p.x, p.y, b.x, b.y) < 110 && Math.abs(b.x - p.x) < 150;
      if (ballClose) moveToward(p, b.x, b.y, p.speed * 1.15, dt);
      else moveToward(p, tx, ty, p.speed * 0.8, dt);
      continue;
    }
    // Outfield AI: chase the ball when it is ours to win, hold a shifted
    // formation spot otherwise, and shoot when close to the enemy goal.
    const mySpotX = p.homeX + (b.x - (PITCH.x + PITCH.w / 2)) * 0.22;
    const mySpotY = p.homeY + (b.y - (PITCH.y + PITCH.h / 2)) * 0.25;
    const chase = owner === null || owner !== p.team
      ? nearestOutfield(world, p.team, b.x, b.y) === p
      : false;
    if (chase) {
      moveToward(p, b.x, b.y, p.speed, dt);
    } else if (owner === p.team && p.index === 4) {
      // Striker makes a run toward the enemy goal when we own the ball.
      const g = goalCenter(p.team);
      moveToward(p, g.x - team.attackDir * 120, g.y + (p.index % 2 ? 60 : -60), p.speed * 0.9, dt);
    } else {
      moveToward(p, mySpotX, mySpotY, p.speed * 0.75, dt);
    }
    // AI shot: close to the enemy goal with a clear-ish lane.
    if (p.team === 'away' && p.kickCooldown <= 0) {
      const g = goalCenter('away');
      const dGoal = dist(p.x, p.y, g.x, g.y);
      const dBall = dist(p.x, p.y, b.x, b.y);
      if (dBall < PLAYER_RADIUS + BALL_RADIUS + 4 && dGoal < 280) {
        const aimY = g.y + (Math.random() - 0.5) * 90;
        kickBall(world, p, g.x, aimY, SHOOT_POWER * (0.85 + Math.random() * 0.25));
      }
    }
    // AI pass: away midfielder with the ball under pressure finds a mate.
    if (p.team === 'away' && p.kickCooldown <= 0 && p.index >= 2) {
      const dBall = dist(p.x, p.y, b.x, b.y);
      const homeNear = nearestOutfield(world, 'home', b.x, b.y);
      if (dBall < PLAYER_RADIUS + BALL_RADIUS + 4 && homeNear && dist(homeNear.x, homeNear.y, b.x, b.y) < 70) {
        const mate = world.players.find((q) => q.team === 'away' && q.index === 4 && q !== p);
        if (mate) kickBall(world, p, mate.x, mate.y, PASS_POWER);
      }
    }
  }
}

function updateControlled(world, input, dt) {
  const p = world.players.find((q) => q.team === 'home' && q.index === world.controlledIndex);
  if (!p) return;
  p.kickCooldown = Math.max(0, p.kickCooldown - dt);
  let dx = 0;
  let dy = 0;
  if (input.keys.has('left')) dx -= 1;
  if (input.keys.has('right')) dx += 1;
  if (input.keys.has('up')) dy -= 1;
  if (input.keys.has('down')) dy += 1;
  if (dx || dy) {
    const [nx, ny] = norm(dx, dy);
    p.x += nx * p.speed * dt;
    p.y += ny * p.speed * dt;
  }
  p.x = clamp(p.x, PITCH.x - 20, PITCH.x + PITCH.w + 20);
  p.y = clamp(p.y, PITCH.y - 20, PITCH.y + PITCH.h + 20);
  // Control switches to the home outfield player nearest the ball.
  const near = nearestOutfield(world, 'home', world.ball.x, world.ball.y);
  if (near && near !== p) {
    p.controlled = false;
    near.controlled = true;
    world.controlledIndex = near.index;
  }
  const b = world.ball;
  const dBall = dist(p.x, p.y, b.x, b.y);
  if (dBall < PLAYER_RADIUS + BALL_RADIUS + 6 && p.kickCooldown <= 0) {
    if (input.wasPressed('shoot') || input.mouse.clicked) {
      const tx = input.mouse.clicked ? input.mouse.clickX : goalCenter('home').x;
      const ty = input.mouse.clicked ? input.mouse.clickY : goalCenter('home').y + (Math.random() - 0.5) * 70;
      kickBall(world, p, tx, ty, SHOOT_POWER);
    } else if (input.wasPressed('pass')) {
      const mate = world.players
        .filter((q) => q.team === 'home' && !q.isKeeper && q !== p)
        .sort((a, c) => dist(a.x, a.y, goalCenter('home').x, goalCenter('home').y)
          - dist(c.x, c.y, goalCenter('home').x, goalCenter('home').y))[0];
      if (mate) kickBall(world, p, mate.x, mate.y, PASS_POWER);
    }
  }
}

function updateBall(world, dt) {
  const b = world.ball;
  b.x += b.vx * dt;
  b.y += b.vy * dt;
  if (b.z > 0 || b.vz > 0) {
    b.z += b.vz * dt;
    b.vz -= 520 * dt;
    if (b.z <= 0) {
      b.z = 0;
      b.vz = 0;
      sfx.bounce();
    }
  }
  b.vx *= BALL_FRICTION;
  b.vy *= BALL_FRICTION;
  if (Math.abs(b.vx) < 4) b.vx = 0;
  if (Math.abs(b.vy) < 4) b.vy = 0;

  const goalTop = PITCH.y + PITCH.h / 2 - PITCH.goalWidth / 2;
  const goalBottom = PITCH.y + PITCH.h / 2 + PITCH.goalWidth / 2;
  const inMouth = b.y > goalTop && b.y < goalBottom;

  // Goal detection first: crossing a goal line inside the mouth scores.
  if (b.x < PITCH.x - 6 && inMouth) return 'away';
  if (b.x > PITCH.x + PITCH.w + 6 && inMouth) return 'home';
  // Otherwise the ball bounces off the pitch walls and goal posts.
  if (b.x < PITCH.x + BALL_RADIUS && !inMouth) {
    b.x = PITCH.x + BALL_RADIUS;
    b.vx = Math.abs(b.vx) * 0.7;
    sfx.bounce();
  }
  if (b.x > PITCH.x + PITCH.w - BALL_RADIUS && !inMouth) {
    b.x = PITCH.x + PITCH.w - BALL_RADIUS;
    b.vx = -Math.abs(b.vx) * 0.7;
    sfx.bounce();
  }
  if (b.y < PITCH.y + BALL_RADIUS) {
    b.y = PITCH.y + BALL_RADIUS;
    b.vy = Math.abs(b.vy) * 0.7;
    sfx.bounce();
  }
  if (b.y > PITCH.y + PITCH.h - BALL_RADIUS) {
    b.y = PITCH.y + PITCH.h - BALL_RADIUS;
    b.vy = -Math.abs(b.vy) * 0.7;
    sfx.bounce();
  }
  // Goal posts: the ball bounces off the mouth edges.
  if (inMouth) {
    if (b.x < PITCH.x - PITCH.goalDepth) b.x = PITCH.x - PITCH.goalDepth;
    if (b.x > PITCH.x + PITCH.w + PITCH.goalDepth) b.x = PITCH.x + PITCH.w + PITCH.goalDepth;
  }
  return null;
}

function updateDribbling(world) {
  const b = world.ball;
  const speed = Math.hypot(b.vx, b.vy);
  if (speed > 200) return;
  for (const p of world.players) {
    const d = dist(p.x, p.y, b.x, b.y);
    if (d < PLAYER_RADIUS + BALL_RADIUS + 2) {
      // Nudge the ball ahead of the player: a soft dribble touch.
      const [nx, ny] = norm(b.x - p.x, b.y - p.y);
      b.x = p.x + nx * (PLAYER_RADIUS + BALL_RADIUS + 2);
      b.y = p.y + ny * (PLAYER_RADIUS + BALL_RADIUS + 2);
      b.vx = nx * 60;
      b.vy = ny * 60;
    }
  }
}

function onGoal(world, teamId) {
  world.score[teamId] += 1;
  world.lastScorer = teamId;
  world.phase = 'goal';
  world.phaseTime = 0;
  world.goalMessage = teamId === 'home'
    ? 'GOAL! The Foxes strike!'
    : 'GOAL! The Seals strike back!';
  world.events.push({ type: 'goal', team: teamId, clock: world.clock });
  sfx.goalCheer();
  sfx.whistle(1);
}

export function updateWorld(world, input, dt) {
  world.phaseTime += dt;
  if (world.phase === 'play') {
    world.clock += dt;
    updateControlled(world, input, dt);
    updateAI(world, dt);
    updateDribbling(world);
    const scorer = updateBall(world, dt);
    if (scorer) {
      onGoal(world, scorer);
      return;
    }
    if (world.clock >= MATCH_SECONDS) {
      world.phase = 'fulltime';
      world.phaseTime = 0;
      sfx.whistle(3);
    }
  } else if (world.phase === 'goal') {
    // Players jog back; the ball rests in the net until the kickoff.
    updateAI(world, dt);
    if (world.phaseTime * 1000 >= 2600) {
      world.phase = 'play';
      world.phaseTime = 0;
      resetKickoff(world, world.lastScorer === 'home' ? 'away' : 'home');
      sfx.whistle(1);
    }
  }
}

export { clamp, dist };
