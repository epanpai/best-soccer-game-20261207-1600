// Harbor Lights Derby — entry point: game loop, screen states and the
// deterministic screenshot scenes (?shot=start|play|goal|end).
import { VIEW_H, VIEW_W, PITCH, MATCH_SECONDS, SHOT_SCENES } from './config.js';
import { createInput } from './input.js';
import { createWorld, startMatch, updateWorld, resetKickoff } from './world.js';
import { render } from './render.js';
import { sfx, toggleMute, unlockAudio } from './audio.js';
import { makeRng } from './random.js';

const canvas = document.getElementById('game');
canvas.width = VIEW_W;
canvas.height = VIEW_H;
const ctx = canvas.getContext('2d');

const input = createInput(canvas);
const world = createWorld();
const statusEl = document.getElementById('status');

function announce(text) {
  if (statusEl) statusEl.textContent = text;
}

// ---- Screenshot scenes: fixed, deterministic states rendered by the
// game itself, so a screenshot is a real render of the game's own code.
function applyShotScene(scene) {
  const rng = makeRng(20261207);
  if (scene === 'start') {
    world.phase = 'title';
    world.phaseTime = 0.4;
    world.score.home = 0;
    world.score.away = 0;
    world.clock = 0;
    resetKickoff(world, 'home');
    return;
  }
  if (scene === 'play') {
    world.phase = 'play';
    world.phaseTime = 0;
    world.score.home = 1;
    world.score.away = 0;
    world.clock = 67;
    // A live attack, hand-placed so the whole pitch reads at a glance:
    // the Foxes push into the Seals' box, the winger on the ball.
    const spots = {
      home: [[0.06, 0.50], [0.55, 0.24], [0.62, 0.74], [0.82, 0.32], [0.86, 0.62]],
      away: [[0.94, 0.55], [0.78, 0.28], [0.80, 0.72], [0.68, 0.50], [0.58, 0.42]],
    };
    for (const p of world.players) {
      const [fx, fy] = spots[p.team][p.index];
      p.x = PITCH.x + fx * PITCH.w;
      p.y = PITCH.y + fy * PITCH.h;
      p.controlled = false;
    }
    const keeper = world.players.find((p) => p.team === 'away' && p.isKeeper);
    keeper.x = PITCH.x + PITCH.w - 30;
    keeper.y = PITCH.y + PITCH.h / 2 + 20;
    const winger = world.players.find((p) => p.team === 'home' && p.index === 3);
    winger.controlled = true;
    world.controlledIndex = 3;
    world.ball.x = winger.x + 22;
    world.ball.y = winger.y + 8;
    world.ball.vx = 0;
    world.ball.vy = 0;
    return;
  }
  if (scene === 'goal') {
    world.phase = 'goal';
    world.phaseTime = 0.8;
    world.score.home = 2;
    world.score.away = 0;
    world.clock = 74;
    world.goalMessage = 'GOAL! The Foxes strike!';
    world.lastScorer = 'home';
    resetKickoff(world, 'away');
    world.ball.x = PITCH.x + PITCH.w - 12;
    world.ball.y = PITCH.y + PITCH.h / 2 + 6;
    return;
  }
  if (scene === 'end') {
    world.phase = 'fulltime';
    world.phaseTime = 0.4;
    world.score.home = 2;
    world.score.away = 1;
    world.clock = MATCH_SECONDS;
    resetKickoff(world, 'home');
    return;
  }
}

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
// Debug hook for automated play-testing (read-only state inspection).
window.__derby = world;
if (shot && SHOT_SCENES.includes(shot)) {
  applyShotScene(shot);
  // Screenshot scenes are frozen: draw once and stop the loop.
  render(ctx, world);
  announce(`Harbor Lights Derby screenshot scene: ${shot}`);
} else {
  let last = performance.now();
  let lastAnnounced = '';
  function frame(now) {
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;

    if (input.wasPressed('mute')) {
      const m = toggleMute();
      announce(m ? 'Sound muted' : 'Sound on');
    }
    if (input.mouse.clicked) unlockAudio();
    if (world.phase === 'title' && input.wasPressed('start')) {
      unlockAudio();
      sfx.click();
      startMatch(world);
      announce('Kick off! Ember Foxes versus Harbor Seals.');
    }
    if (world.phase === 'fulltime' && input.wasPressed('restart')) {
      unlockAudio();
      sfx.click();
      startMatch(world);
      announce('Kick off! Ember Foxes versus Harbor Seals.');
    }
    if (world.phase === 'title' && input.mouse.clicked) {
      unlockAudio();
      sfx.click();
      startMatch(world);
      announce('Kick off! Ember Foxes versus Harbor Seals.');
    }

    updateWorld(world, input, dt);
    render(ctx, world);

    const line = world.phase === 'play'
      ? `Ember Foxes ${world.score.home}, Harbor Seals ${world.score.away}, ${Math.floor(world.clock)} seconds played.`
      : world.phase === 'fulltime'
        ? `Full time. Ember Foxes ${world.score.home}, Harbor Seals ${world.score.away}.`
        : 'Harbor Lights Derby. Press Enter to kick off.';
    if (line !== lastAnnounced) {
      announce(line);
      lastAnnounced = line;
    }
    input.endFrame();
    requestAnimationFrame(frame);
  }
  render(ctx, world);
  requestAnimationFrame(frame);
}
