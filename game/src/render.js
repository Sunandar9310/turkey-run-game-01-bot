// Everything Gobble Dash paints: the farmyard, the barn and the kitchen, the
// turkey, the farmer, the obstacles, the pickups, the HUD and the screens.
//
// The renderer draws in the game's logical 1280x720 field and scales it to
// fit the canvas, so the game looks the same on any window. It keeps its own
// clock for animation, advanced one step per draw, and draws every moving
// thing from the world's state — it never changes the world.
import { FIELD, FONT, PALETTE, STAGES } from './config.js';
import { MOOD_GIVE_UP, MOOD_SEARCH } from './farmer.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_PAUSED = 'paused';
export const SCREEN_OVER = 'over';
export const SCREEN_ESCAPED = 'escaped';

const LEAF_COLORS = ['#d2691e', '#e8a33c', '#b4552d', '#c98d4b', '#a03d20'];

function roundRect(ctx, x, y, width, height, radius) {
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.arcTo(x + width, y, x + width, y + height, radius);
  ctx.arcTo(x + width, y + height, x, y + height, radius);
  ctx.arcTo(x, y + height, x, y, radius);
  ctx.arcTo(x, y, x + width, y, radius);
  ctx.closePath();
}

function ellipse(ctx, x, y, rx, ry) {
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
  ctx.fill();
}

function heart(ctx, x, y, size, filled) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(size / 16, size / 16);
  ctx.beginPath();
  ctx.moveTo(8, 14);
  ctx.bezierCurveTo(0, 8, -2, 2, 3, 0);
  ctx.bezierCurveTo(6, -1, 8, 2, 8, 4);
  ctx.bezierCurveTo(8, 2, 10, -1, 13, 0);
  ctx.bezierCurveTo(18, 2, 16, 8, 8, 14);
  ctx.closePath();
  ctx.fillStyle = filled ? PALETTE.heart : PALETTE.heartEmpty;
  ctx.fill();
  ctx.restore();
}

export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d');
  let time = 0;

  function fit() {
    // The backing store (canvas.width), not the CSS size: the transform
    // maps the 1280x720 field onto the real pixels.
    const width = canvas.width || FIELD.width;
    const height = canvas.height || FIELD.height;
    const scale = Math.min(width / FIELD.width, height / FIELD.height);
    const offsetX = (width - FIELD.width * scale) / 2;
    const offsetY = (height - FIELD.height * scale) / 2;
    return { scale, offsetX, offsetY, width, height };
  }

  function drawBackground(stageIndex, distance) {
    fit();
    if (stageIndex === 0) {
      const sky = ctx.createLinearGradient(0, 0, 0, FIELD.groundY);
      sky.addColorStop(0, PALETTE.skyTop);
      sky.addColorStop(0.55, PALETTE.skyMid);
      sky.addColorStop(1, PALETTE.skyLow);
      ctx.fillStyle = sky;
      ctx.fillRect(0, 0, FIELD.width, FIELD.groundY);
      // Low autumn sun.
      ctx.fillStyle = PALETTE.sun;
      ellipse(ctx, 1060, 150, 58, 58);
      ctx.fillStyle = 'rgba(255, 217, 122, 0.35)';
      ellipse(ctx, 1060, 150, 88, 88);
      // Drifting clouds.
      ctx.fillStyle = PALETTE.cloud;
      for (let i = 0; i < 4; i += 1) {
        const cx = ((i * 360 + distance * 0.4 + time * 6) % 1500) - 110;
        const cy = 70 + i * 42;
        ellipse(ctx, cx, cy, 62, 18);
        ellipse(ctx, cx + 42, cy + 8, 46, 14);
      }
      // Far hills and the barn on the horizon.
      ctx.fillStyle = PALETTE.hillFar;
      ctx.beginPath();
      ctx.moveTo(0, FIELD.groundY);
      for (let x = 0; x <= FIELD.width; x += 80) {
        ctx.lineTo(x, FIELD.groundY - 70 - Math.sin(x * 0.006 + 1.2) * 36);
      }
      ctx.lineTo(FIELD.width, FIELD.groundY);
      ctx.closePath();
      ctx.fill();
      drawBarnSilhouette(180, FIELD.groundY - 96, 0.7);
      drawBarnSilhouette(980, FIELD.groundY - 110, 0.85);
      // Near hill.
      ctx.fillStyle = PALETTE.hillNear;
      ctx.beginPath();
      ctx.moveTo(0, FIELD.groundY);
      for (let x = 0; x <= FIELD.width; x += 80) {
        ctx.lineTo(x, FIELD.groundY - 26 - Math.sin(x * 0.008) * 14);
      }
      ctx.lineTo(FIELD.width, FIELD.groundY);
      ctx.closePath();
      ctx.fill();
    } else if (stageIndex === 1) {
      // Inside the barn: plank walls, warm lantern light.
      ctx.fillStyle = PALETTE.barnWood;
      ctx.fillRect(0, 0, FIELD.width, FIELD.groundY);
      ctx.fillStyle = PALETTE.barnWoodDark;
      for (let x = 0; x < FIELD.width; x += 96) ctx.fillRect(x, 0, 5, FIELD.groundY);
      ctx.fillRect(0, 120, FIELD.width, 8);
      ctx.fillRect(0, 320, FIELD.width, 8);
      // Roof beams.
      ctx.fillStyle = '#4a2c14';
      for (let x = -40; x < FIELD.width; x += 220) {
        ctx.save();
        ctx.translate(x, 0);
        ctx.rotate(0.5);
        ctx.fillRect(0, -20, 26, 220);
        ctx.restore();
      }
      // Hanging lanterns.
      for (let i = 0; i < 3; i += 1) {
        const lx = 260 + i * 380;
        ctx.strokeStyle = '#3a2410';
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.moveTo(lx, 0);
        ctx.lineTo(lx, 92);
        ctx.stroke();
        ctx.fillStyle = 'rgba(255, 190, 90, 0.28)';
        ellipse(ctx, lx, 128, 74, 74);
        ctx.fillStyle = '#ffbe5a';
        ellipse(ctx, lx, 122, 20, 26);
        ctx.fillStyle = '#7a4a26';
        ctx.fillRect(lx - 24, 96, 48, 10);
      }
      // Hay piled along the back wall.
      ctx.fillStyle = '#c9a227';
      for (let i = 0; i < 5; i += 1) {
        const hx = 90 + i * 260;
        ellipse(ctx, hx, FIELD.groundY - 18, 110, 42);
      }
    } else {
      // The kitchen: warm walls, checkered floor, a window onto the yard.
      ctx.fillStyle = PALETTE.kitchenWall;
      ctx.fillRect(0, 0, FIELD.width, FIELD.groundY);
      ctx.fillStyle = '#e0cba6';
      for (let y = 0; y < FIELD.groundY; y += 64) ctx.fillRect(0, y, FIELD.width, 3);
      // Window with the farmyard outside.
      ctx.fillStyle = '#8ecae6';
      ctx.fillRect(90, 70, 260, 190);
      ctx.fillStyle = '#f7b267';
      ellipse(ctx, 300, 120, 30, 30);
      ctx.fillStyle = '#7a9a4d';
      ctx.fillRect(90, 210, 260, 50);
      ctx.fillStyle = '#5d3419';
      ctx.fillRect(214, 70, 12, 190);
      ctx.fillRect(90, 158, 260, 12);
      ctx.fillRect(84, 64, 272, 10);
      ctx.fillRect(84, 254, 272, 10);
      // Hanging pots and pans.
      ctx.strokeStyle = '#6b4226';
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.moveTo(900, 0);
      ctx.lineTo(900, 60);
      ctx.moveTo(1080, 0);
      ctx.lineTo(1080, 60);
      ctx.stroke();
      ctx.fillStyle = '#3d3d46';
      ellipse(ctx, 900, 92, 42, 14);
      ctx.fillRect(880, 92, 40, 26);
      ellipse(ctx, 1080, 92, 36, 36);
      // The big kitchen table along the back.
      ctx.fillStyle = '#8a6a45';
      ctx.fillRect(620, 300, 560, 22);
      ctx.fillRect(650, 322, 18, 120);
      ctx.fillRect(1130, 322, 18, 120);
      ctx.fillStyle = '#e8dcc8';
      ctx.fillRect(660, 268, 120, 32);
      ctx.fillStyle = '#e07a5f';
      ellipse(ctx, 720, 268, 26, 12);
    }

    // Ground.
    if (stageIndex === 2) {
      for (let y = FIELD.groundY; y < FIELD.height; y += 52) {
        for (let x = 0; x < FIELD.width; x += 104) {
          const even = ((x / 104 + y / 52) % 2 + 2) % 2 === 0;
          ctx.fillStyle = even ? PALETTE.tile : PALETTE.tileDark;
          ctx.fillRect(x, y, 104, 52);
        }
      }
    } else {
      ctx.fillStyle = PALETTE.ground;
      ctx.fillRect(0, FIELD.groundY, FIELD.width, FIELD.height - FIELD.groundY);
      ctx.fillStyle = PALETTE.groundDark;
      ctx.fillRect(0, FIELD.groundY, FIELD.width, 10);
      ctx.fillStyle = PALETTE.grass;
      ctx.fillRect(0, FIELD.groundY - 6, FIELD.width, 12);
      // Grass tufts scrolling past.
      ctx.fillStyle = PALETTE.grassDark;
      for (let i = 0; i < 18; i += 1) {
        const gx = ((i * 173 - distance * 24) % 1400 + 1400) % 1400 - 60;
        ctx.beginPath();
        ctx.moveTo(gx, FIELD.groundY);
        ctx.lineTo(gx + 6, FIELD.groundY - 16);
        ctx.lineTo(gx + 12, FIELD.groundY);
        ctx.closePath();
        ctx.fill();
      }
    }

    // Falling autumn leaves, deterministic so a screenshot replays the same.
    for (let i = 0; i < 14; i += 1) {
      const lx = ((i * 197 + time * 14) % 1440) - 80;
      const ly = ((i * 131 + time * 26) % 760) - 20;
      ctx.save();
      ctx.translate(lx, ly);
      ctx.rotate(Math.sin(time * 0.9 + i * 1.7) * 0.9);
      ctx.fillStyle = LEAF_COLORS[i % LEAF_COLORS.length];
      ellipse(ctx, 0, 0, 9, 5);
      ctx.restore();
    }
  }

  function drawBarnSilhouette(x, y, scale) {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(scale, scale);
    ctx.fillStyle = PALETTE.hillFar;
    ctx.fillRect(0, 0, 180, 110);
    ctx.beginPath();
    ctx.moveTo(-12, 6);
    ctx.lineTo(90, -58);
    ctx.lineTo(192, 6);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = PALETTE.skyLow;
    ctx.fillRect(72, 46, 36, 64);
    ctx.restore();
  }

  function drawTurkey(turkey, hidden) {
    const t = turkey.state;
    if (hidden) {
      // Only a tail feather pokes out of the haystack, and a "shh" bubble.
      ctx.fillStyle = PALETTE.turkeyTail[1];
      ctx.save();
      ctx.translate(t.x + t.width / 2, FIELD.groundY - 96);
      ctx.rotate(-0.5 + Math.sin(time * 2) * 0.06);
      ellipse(ctx, 0, -14, 7, 18);
      ctx.restore();
      drawSpeech(t.x + t.width / 2 + 52, FIELD.groundY - 150, 'shh…');
      return;
    }
    const blink = t.invulnerable > 0 && Math.floor(time * 12) % 2 === 0;
    if (blink) ctx.globalAlpha = 0.35;
    const cx = t.x + t.width / 2;
    const ground = FIELD.groundY;
    const bodyY = t.y + t.height;
    const slide = t.sliding;
    const legSwing = Math.sin(t.runCycle) * (t.onGround ? 10 : 2);

    // Dust puffs while running on the ground.
    if (t.onGround && !slide) {
      ctx.fillStyle = 'rgba(210, 180, 140, 0.5)';
      const puff = (t.runCycle * 40) % 60;
      ellipse(ctx, cx - 30 - puff * 0.4, ground - 4, 8, 4);
    }

    // Tail fan.
    ctx.save();
    ctx.translate(cx - 26, bodyY - (slide ? 16 : 30));
    for (let i = 0; i < 5; i += 1) {
      const angle = -1.1 + i * 0.42 + Math.sin(time * 1.6 + i) * 0.03;
      ctx.save();
      ctx.rotate(angle);
      ctx.fillStyle = PALETTE.turkeyTail[i % PALETTE.turkeyTail.length];
      ellipse(ctx, -6, -26, 10, 26);
      ctx.restore();
    }
    ctx.restore();

    // Body.
    ctx.fillStyle = PALETTE.turkeyBody;
    if (slide) {
      ellipse(ctx, cx, bodyY - 14, 38, 15);
    } else {
      ellipse(ctx, cx, bodyY - 28, 32, 28);
      // Belly.
      ctx.fillStyle = PALETTE.turkeyBelly;
      ellipse(ctx, cx + 8, bodyY - 20, 18, 18);
      // Wing.
      ctx.fillStyle = '#6e4520';
      ctx.save();
      ctx.translate(cx - 4, bodyY - 28);
      ctx.rotate(t.onGround ? Math.sin(t.runCycle) * 0.25 : -0.7);
      ellipse(ctx, -6, 0, 16, 9);
      ctx.restore();
    }

    // Legs.
    ctx.strokeStyle = PALETTE.turkeyLeg;
    ctx.lineWidth = 5;
    ctx.lineCap = 'round';
    if (slide) {
      ctx.beginPath();
      ctx.moveTo(cx - 8, bodyY - 6);
      ctx.lineTo(cx - 26, ground);
      ctx.moveTo(cx + 8, bodyY - 6);
      ctx.lineTo(cx + 26, ground);
      ctx.stroke();
    } else if (t.onGround) {
      ctx.beginPath();
      ctx.moveTo(cx - 10, bodyY - 6);
      ctx.lineTo(cx - 10 + legSwing, ground);
      ctx.moveTo(cx + 10, bodyY - 6);
      ctx.lineTo(cx + 10 - legSwing, ground);
      ctx.stroke();
    } else {
      ctx.beginPath();
      ctx.moveTo(cx - 10, bodyY - 6);
      ctx.lineTo(cx - 16, bodyY + 6);
      ctx.moveTo(cx + 10, bodyY - 6);
      ctx.lineTo(cx + 16, bodyY + 2);
      ctx.stroke();
    }

    // Head, beak, wattle, eye.
    const headX = cx + (t.facing >= 0 ? 26 : -26);
    const headY = bodyY - (slide ? 26 : 52);
    ctx.fillStyle = PALETTE.turkeyHead;
    ellipse(ctx, headX, headY, 13, 12);
    ctx.fillStyle = PALETTE.turkeyBeak;
    ctx.beginPath();
    ctx.moveTo(headX + (t.facing >= 0 ? 10 : -10), headY - 2);
    ctx.lineTo(headX + (t.facing >= 0 ? 26 : -26), headY + 3);
    ctx.lineTo(headX + (t.facing >= 0 ? 10 : -10), headY + 7);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = PALETTE.turkeyWattle;
    ellipse(ctx, headX + (t.facing >= 0 ? 6 : -6), headY + 12, 5, 8);
    ctx.fillStyle = '#1d1d1d';
    ellipse(ctx, headX + (t.facing >= 0 ? 5 : -5), headY - 4, 2.6, 3.4);
    ctx.globalAlpha = 1;
  }

  function drawFarmer(farmer, gap) {
    const f = farmer.state;
    const x = farmer.screenX();
    if (x < -140 || x > FIELD.width + 60) return;
    const ground = FIELD.groundY;
    const legSwing = Math.sin(f.runCycle) * 12;
    const searching = f.mood === MOOD_SEARCH;
    const givingUp = f.mood === MOOD_GIVE_UP;

    // Shadow.
    ctx.fillStyle = 'rgba(0, 0, 0, 0.25)';
    ellipse(ctx, x + 30, ground + 4, 44, 7);

    // Legs.
    ctx.strokeStyle = PALETTE.farmerOveralls;
    ctx.lineWidth = 10;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(x + 22, ground - 78);
    ctx.lineTo(x + 22 + (searching ? 0 : legSwing), ground);
    ctx.moveTo(x + 40, ground - 78);
    ctx.lineTo(x + 40 - (searching ? 0 : legSwing), ground);
    ctx.stroke();

    // Body: shirt and overalls.
    ctx.fillStyle = PALETTE.farmerShirt;
    roundRect(ctx, x + 8, ground - 138, 54, 66, 10);
    ctx.fill();
    ctx.fillStyle = PALETTE.farmerOveralls;
    ctx.fillRect(x + 12, ground - 92, 46, 18);
    ctx.fillRect(x + 16, ground - 138, 8, 46);
    ctx.fillRect(x + 44, ground - 138, 8, 46);

    // Arm with a pitchfork, raised when he is close.
    ctx.strokeStyle = PALETTE.farmerSkin;
    ctx.lineWidth = 8;
    ctx.beginPath();
    ctx.moveTo(x + 52, ground - 122);
    ctx.lineTo(x + 78, ground - (gap < 220 ? 168 : 138));
    ctx.stroke();
    drawPitchfork(x + 78, ground - (gap < 220 ? 168 : 138), 0.5);

    // Head and straw hat.
    ctx.fillStyle = PALETTE.farmerSkin;
    ellipse(ctx, x + 36, ground - 158, 20, 20);
    ctx.fillStyle = '#3a2a1a';
    ctx.fillRect(x + 18, ground - 150, 36, 7);
    ctx.fillStyle = PALETTE.farmerHat;
    ellipse(ctx, x + 36, ground - 172, 34, 9);
    ctx.fillRect(x + 20, ground - 196, 32, 26);
    ctx.fillStyle = PALETTE.farmerHatBand;
    ctx.fillRect(x + 20, ground - 176, 32, 7);
    // Angry eyes and moustache.
    ctx.strokeStyle = '#1d1d1d';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(x + 24, ground - 166);
    ctx.lineTo(x + 32, ground - 162);
    ctx.moveTo(x + 48, ground - 166);
    ctx.lineTo(x + 40, ground - 162);
    ctx.stroke();
    ctx.fillStyle = '#8a6a45';
    ellipse(ctx, x + 36, ground - 146, 12, 4);

    if (searching) {
      drawSpeech(x + 60, ground - 240, '?');
    } else if (givingUp) {
      drawSpeech(x + 60, ground - 240, 'Bah!');
    } else if (gap < 220) {
      drawSpeech(x + 66, ground - 240, 'GOBBLE!');
    }
  }

  function drawPitchfork(x, y, scale) {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(scale, scale);
    ctx.strokeStyle = '#8a6a45';
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(0, -52);
    ctx.stroke();
    ctx.strokeStyle = '#c9ced6';
    ctx.lineWidth = 4;
    for (const dx of [-14, 0, 14]) {
      ctx.beginPath();
      ctx.moveTo(dx, -52);
      ctx.lineTo(dx, -76);
      ctx.stroke();
    }
    ctx.beginPath();
    ctx.moveTo(-16, -52);
    ctx.lineTo(16, -52);
    ctx.stroke();
    ctx.restore();
  }

  function drawSpeech(x, y, text) {
    ctx.font = `bold 26px ${FONT}`;
    const width = ctx.measureText(text).width + 24;
    ctx.fillStyle = 'rgba(255, 255, 255, 0.95)';
    roundRect(ctx, x, y, width, 40, 12);
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(x + 12, y + 38);
    ctx.lineTo(x + 4, y + 54);
    ctx.lineTo(x + 26, y + 38);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#2a1a0c';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText(text, x + 12, y + 21);
  }

  function drawObstacle(obstacle) {
    const x = obstacle.x;
    const ground = FIELD.groundY;
    if (obstacle.name === 'fence') {
      ctx.fillStyle = '#8a6a45';
      ctx.fillRect(x, ground - 48, 8, 48);
      ctx.fillRect(x + obstacle.width - 8, ground - 48, 8, 48);
      ctx.fillRect(x - 4, ground - 44, obstacle.width + 8, 9);
      ctx.fillRect(x - 4, ground - 24, obstacle.width + 8, 9);
    } else if (obstacle.name === 'hayBale') {
      ctx.fillStyle = '#c9a227';
      ellipse(ctx, x + obstacle.width / 2, ground - 28, 36, 30);
      ctx.strokeStyle = '#8a6a1a';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(x + obstacle.width / 2, ground - 28, 24, 0.3, Math.PI - 0.3);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(x + obstacle.width / 2, ground - 28, 14, 0.4, Math.PI - 0.4);
      ctx.stroke();
    } else if (obstacle.name === 'pitchfork') {
      drawPitchfork(x + 15, ground, 1.1);
    } else if (obstacle.name === 'oven') {
      ctx.fillStyle = PALETTE.oven;
      roundRect(ctx, x, ground - 84, 120, 84, 8);
      ctx.fill();
      ctx.fillStyle = '#2c2c34';
      roundRect(ctx, x + 12, ground - 68, 96, 52, 6);
      ctx.fill();
      // Fire in the oven window, flickering.
      const flicker = 0.75 + Math.sin(time * 9 + x) * 0.25;
      ctx.fillStyle = `rgba(255, 159, 28, ${flicker})`;
      roundRect(ctx, x + 22, ground - 58, 76, 32, 4);
      ctx.fill();
      ctx.fillStyle = '#ffd97a';
      ellipse(ctx, x + 60, ground - 42, 18 + flicker * 8, 8);
      ctx.fillStyle = '#c9ced6';
      ctx.fillRect(x + 12, ground - 78, 96, 6);
      ctx.fillStyle = '#ff5d4d';
      ellipse(ctx, x + 104, ground - 88, 7, 7);
    } else if (obstacle.name === 'rollingPin') {
      ctx.save();
      ctx.translate(x + 33, ground - 13);
      ctx.rotate((obstacle.rollX ?? x) * 0.05);
      ctx.fillStyle = '#d9b36c';
      roundRect(ctx, -30, -9, 60, 18, 9);
      ctx.fill();
      ctx.fillStyle = '#8a6a45';
      ctx.fillRect(-40, -4, 10, 8);
      ctx.fillRect(30, -4, 10, 8);
      ctx.restore();
    } else if (obstacle.name === 'beam') {
      ctx.fillStyle = '#5d3419';
      ctx.fillRect(x, obstacle.y, obstacle.width, obstacle.height);
      ctx.fillStyle = '#7a4a26';
      ctx.fillRect(x, obstacle.y, obstacle.width, 8);
      ctx.fillStyle = '#ffd97a';
      ctx.font = `bold 20px ${FONT}`;
      ctx.textAlign = 'center';
      ctx.fillText('DUCK!', x + obstacle.width / 2, obstacle.y + obstacle.height + 26);
    } else if (obstacle.name === 'hangingPan') {
      ctx.strokeStyle = '#6b4226';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(x + obstacle.width / 2, 0);
      ctx.lineTo(x + obstacle.width / 2, obstacle.y);
      ctx.stroke();
      ctx.fillStyle = '#3d3d46';
      ellipse(ctx, x + obstacle.width / 2, obstacle.y + 22, 28, 28);
      ctx.fillStyle = '#c9ced6';
      ctx.fillRect(x + obstacle.width / 2 - 4, obstacle.y - 6, 8, 12);
    } else if (obstacle.name === 'puddle') {
      ctx.fillStyle = 'rgba(120, 170, 220, 0.85)';
      ellipse(ctx, x + obstacle.width / 2, ground - 2, obstacle.width / 2, 8);
      ctx.fillStyle = 'rgba(255, 255, 255, 0.5)';
      ellipse(ctx, x + obstacle.width / 2 - 14, ground - 4, 18, 3);
    } else if (obstacle.name === 'haystack') {
      ctx.fillStyle = '#c9a227';
      ctx.beginPath();
      ctx.moveTo(x, ground);
      ctx.quadraticCurveTo(x + obstacle.width / 2, ground - 130, x + obstacle.width, ground);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = '#8a6a1a';
      ctx.lineWidth = 3;
      for (const [dx, dy] of [[-30, -40], [0, -70], [30, -40], [-14, -90], [16, -90]]) {
        ctx.beginPath();
        ctx.moveTo(x + obstacle.width / 2 + dx, ground + dy + 24);
        ctx.lineTo(x + obstacle.width / 2 + dx, ground + dy);
        ctx.stroke();
      }
      ctx.fillStyle = '#5d3a12';
      ctx.font = `bold 18px ${FONT}`;
      ctx.textAlign = 'center';
      ctx.fillText('HIDE!', x + obstacle.width / 2, ground - 112);
    } else if (obstacle.name === 'knife') {
      if (obstacle.falling && obstacle.fallDelay > 0) {
        // Warning: a striped marker where it will land, and a glint above.
        ctx.fillStyle = 'rgba(255, 93, 77, 0.85)';
        ctx.fillRect(x, ground - 6, obstacle.width, 6);
        ctx.fillStyle = '#ffffff';
        for (let i = 0; i < 3; i += 1) ctx.fillRect(x + i * 9 + 2, ground - 6, 4, 6);
        const glint = 0.5 + Math.sin(time * 14) * 0.5;
        ctx.fillStyle = `rgba(255, 255, 255, ${glint})`;
        ellipse(ctx, x + 13, 60, 16, 16);
      }
      // The knife itself: blade down, handle up.
      ctx.save();
      ctx.translate(x + obstacle.width / 2, obstacle.y + obstacle.height / 2);
      ctx.fillStyle = PALETTE.knifeBlade;
      ctx.beginPath();
      ctx.moveTo(-9, -30);
      ctx.lineTo(9, -30);
      ctx.lineTo(0, 18);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = PALETTE.knifeHandle;
      roundRect(ctx, -6, 16, 12, 16, 4);
      ctx.fill();
      ctx.restore();
    }
  }

  function drawPickup(pickup) {
    const bob = Math.sin(pickup.bob) * 5;
    const x = pickup.x + pickup.width / 2;
    const y = pickup.y + pickup.height / 2 + bob;
    if (pickup.name === 'corn') {
      ctx.fillStyle = PALETTE.cornHusk;
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(-0.4);
      ellipse(ctx, -12, 6, 7, 14);
      ctx.restore();
      ctx.fillStyle = PALETTE.corn;
      ellipse(ctx, x, y, 11, 15);
      ctx.fillStyle = '#d9a91f';
      for (let i = -1; i <= 1; i += 1) {
        ctx.fillRect(x + i * 6 - 1, y - 10, 2, 20);
      }
    } else if (pickup.name === 'feather') {
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(Math.sin(time * 2 + x) * 0.3);
      ctx.fillStyle = 'rgba(255, 217, 122, 0.35)';
      ellipse(ctx, 0, 0, 26, 26);
      ctx.fillStyle = PALETTE.feather;
      ellipse(ctx, 0, -8, 8, 18);
      ctx.fillStyle = '#e8a33c';
      ctx.fillRect(-1, 6, 2, 14);
      ctx.restore();
    } else if (pickup.name === 'pie') {
      ctx.fillStyle = '#c98d4b';
      ctx.beginPath();
      ctx.moveTo(x - 16, y + 10);
      ctx.lineTo(x + 16, y + 10);
      ctx.lineTo(x, y - 12);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = '#8a5a2e';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(x - 8, y + 2);
      ctx.lineTo(x + 8, y + 2);
      ctx.moveTo(x - 4, y - 5);
      ctx.lineTo(x + 4, y - 5);
      ctx.stroke();
      ctx.fillStyle = '#e07a5f';
      ellipse(ctx, x, y - 12, 6, 5);
    }
  }

  function drawHud(world, best) {
    const state = world.state;
    // Top-left: score.
    ctx.fillStyle = PALETTE.hudPanel;
    roundRect(ctx, 18, 14, 250, 64, 12);
    ctx.fill();
    ctx.fillStyle = PALETTE.hudText;
    ctx.font = `bold 30px ${FONT}`;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText(`SCORE ${state.score}`, 34, 40);
    ctx.font = `16px ${FONT}`;
    ctx.fillStyle = '#d9c7a7';
    ctx.fillText(`BEST ${Math.max(best, state.score)}`, 34, 64);

    // Top-centre: stage and distance.
    ctx.fillStyle = PALETTE.hudPanel;
    roundRect(ctx, FIELD.width / 2 - 150, 14, 300, 64, 12);
    ctx.fill();
    ctx.fillStyle = PALETTE.hudText;
    ctx.font = `bold 24px ${FONT}`;
    ctx.textAlign = 'center';
    ctx.fillText(world.stageName().toUpperCase(), FIELD.width / 2, 36);
    ctx.font = `20px ${FONT}`;
    ctx.fillText(`${Math.floor(state.distance)} m  ·  ${Math.max(0, 1400 - Math.floor(state.distance))} m to the forest`, FIELD.width / 2, 62);

    // Top-right: lives.
    ctx.fillStyle = PALETTE.hudPanel;
    roundRect(ctx, FIELD.width - 218, 14, 200, 64, 12);
    ctx.fill();
    for (let i = 0; i < 3; i += 1) {
      heart(ctx, FIELD.width - 186 + i * 52, 46, 34, i < state.lives);
    }

    // Bottom-left: how close the farmer is.
    const gapRatio = Math.max(0, Math.min(1, state.gap / 560));
    ctx.fillStyle = PALETTE.hudPanel;
    roundRect(ctx, 18, FIELD.height - 58, 300, 40, 12);
    ctx.fill();
    ctx.fillStyle = '#d9c7a7';
    ctx.font = `bold 15px ${FONT}`;
    ctx.textAlign = 'left';
    ctx.fillText('FARMER', 32, FIELD.height - 38);
    ctx.fillStyle = gapRatio < 0.4 ? PALETTE.hudDanger : '#7a9a4d';
    roundRect(ctx, 108, FIELD.height - 48, 190 * gapRatio, 20, 8);
    ctx.fill();
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.4)';
    ctx.lineWidth = 2;
    roundRect(ctx, 108, FIELD.height - 48, 190, 20, 8);
    ctx.stroke();

    // Bottom-right: dash readiness.
    const dashReady = world.turkey.state.dashCooldown <= 0;
    ctx.fillStyle = PALETTE.hudPanel;
    roundRect(ctx, FIELD.width - 218, FIELD.height - 58, 200, 40, 12);
    ctx.fill();
    ctx.fillStyle = dashReady ? PALETTE.hudText : '#8b93a3';
    ctx.font = `bold 16px ${FONT}`;
    ctx.textAlign = 'center';
    ctx.fillText(dashReady ? 'SHIFT: DASH READY' : 'SHIFT: DASH…', FIELD.width - 118, FIELD.height - 38);
  }

  function drawBanner(text) {
    ctx.save();
    ctx.font = `bold 54px ${FONT}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.lineWidth = 8;
    ctx.strokeStyle = 'rgba(42, 26, 12, 0.85)';
    ctx.strokeText(text, FIELD.width / 2, 190);
    ctx.fillStyle = '#fff3d6';
    ctx.fillText(text, FIELD.width / 2, 190);
    ctx.restore();
  }

  function drawTitle(world, best) {
    ctx.fillStyle = 'rgba(24, 12, 6, 0.55)';
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);
    // A big turkey on the title screen, drawn from the same parts as in play.
    ctx.font = `bold 96px ${FONT}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.lineWidth = 12;
    ctx.strokeStyle = '#4a2c14';
    ctx.strokeText('GOBBLE DASH', FIELD.width / 2, 170);
    const titleGradient = ctx.createLinearGradient(0, 110, 0, 230);
    titleGradient.addColorStop(0, '#ffd97a');
    titleGradient.addColorStop(1, '#e07a5f');
    ctx.fillStyle = titleGradient;
    ctx.fillText('GOBBLE DASH', FIELD.width / 2, 170);
    ctx.font = `bold 30px ${FONT}`;
    ctx.fillStyle = '#fff3d6';
    ctx.fillText("A turkey's great escape from Thanksgiving dinner", FIELD.width / 2, 240);

    ctx.font = `22px ${FONT}`;
    ctx.fillStyle = '#ffe8c2';
    const lines = [
      '← → or A / D — run    SPACE / ↑ — jump    ↓ — slide & hide in haystacks',
      'SHIFT — dash    P — pause',
      'Outrun the farmer, dodge the oven and the carving knives,',
      'and reach the forest 1400 m away. Corn is points. Pie is a life.',
    ];
    lines.forEach((line, i) => ctx.fillText(line, FIELD.width / 2, 330 + i * 34));

    if (best > 0) {
      ctx.font = `bold 26px ${FONT}`;
      ctx.fillStyle = '#ffd97a';
      ctx.fillText(`BEST SCORE: ${best}`, FIELD.width / 2, 500);
    }
    const pulse = 0.65 + Math.sin(time * 3) * 0.35;
    ctx.globalAlpha = pulse;
    ctx.font = `bold 32px ${FONT}`;
    ctx.fillStyle = '#ffffff';
    ctx.fillText('PRESS SPACE OR CLICK TO RUN', FIELD.width / 2, 560);
    ctx.globalAlpha = 1;
  }

  function drawPaused() {
    ctx.fillStyle = 'rgba(24, 12, 6, 0.6)';
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);
    ctx.font = `bold 72px ${FONT}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#fff3d6';
    ctx.fillText('PAUSED', FIELD.width / 2, 300);
    ctx.font = `26px ${FONT}`;
    ctx.fillText('Press P or Space to keep running', FIELD.width / 2, 380);
  }

  function drawEnd(world, best, escaped) {
    const state = world.state;
    ctx.fillStyle = escaped ? 'rgba(20, 50, 20, 0.62)' : 'rgba(60, 10, 8, 0.62)';
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);
    ctx.font = `bold 84px ${FONT}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.lineWidth = 10;
    ctx.strokeStyle = 'rgba(42, 26, 12, 0.9)';
    const headline = escaped ? 'ESCAPED!' : 'CAUGHT!';
    ctx.strokeText(headline, FIELD.width / 2, 220);
    ctx.fillStyle = escaped ? '#b8e986' : '#ff8a7a';
    ctx.fillText(headline, FIELD.width / 2, 220);
    ctx.font = `28px ${FONT}`;
    ctx.fillStyle = '#fff3d6';
    ctx.fillText(
      escaped
        ? 'You made it to the forest. Happy Thanksgiving — somewhere else!'
        : 'The farmer got you. Thanksgiving dinner is served…',
      FIELD.width / 2,
      300,
    );
    ctx.font = `bold 34px ${FONT}`;
    ctx.fillText(`SCORE ${state.score}   ·   DISTANCE ${Math.floor(state.distance)} m`, FIELD.width / 2, 370);
    ctx.font = `24px ${FONT}`;
    ctx.fillStyle = '#ffd97a';
    ctx.fillText(`BEST ${Math.max(best, state.score)}`, FIELD.width / 2, 420);
    const pulse = 0.65 + Math.sin(time * 3) * 0.35;
    ctx.globalAlpha = pulse;
    ctx.font = `bold 30px ${FONT}`;
    ctx.fillStyle = '#ffffff';
    ctx.fillText('PRESS SPACE OR CLICK TO RUN AGAIN', FIELD.width / 2, 500);
    ctx.globalAlpha = 1;
  }

  return {
    draw(world, screen, best) {
      time += 1 / 60;
      const { scale, offsetX, offsetY } = fit();
      const state = world.state;

      // Letterbox.
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.fillStyle = '#1d120a';
      ctx.fillRect(0, 0, canvas.width || FIELD.width, canvas.height || FIELD.height);

      ctx.setTransform(scale, 0, 0, scale, offsetX, offsetY);
      // Screen shake after a hit.
      if (state.shake > 0) {
        const magnitude = state.shake * 14;
        ctx.translate((Math.sin(time * 47) * magnitude) | 0, (Math.cos(time * 39) * magnitude) | 0);
      }

      drawBackground(state.stageIndex, state.distance);
      for (const obstacle of world.obstacles) drawObstacle(obstacle);
      for (const pickup of world.pickups) drawPickup(pickup);
      drawFarmer(world.farmer, state.gap);
      drawTurkey(world.turkey, world.turkey.state.hidden);

      if (screen === SCREEN_PLAY || screen === SCREEN_PAUSED) drawHud(world, best);
      if (state.stageBanner > 0 && (screen === SCREEN_PLAY || screen === SCREEN_PAUSED)) {
        ctx.save();
        ctx.globalAlpha = Math.min(1, state.stageBanner);
        drawBanner(`THE ${world.stageName().toUpperCase()}!`);
        ctx.restore();
      }

      // Danger vignette when the farmer is right behind the turkey.
      if (world.farmer.isDangerClose(state.gap) && screen === SCREEN_PLAY) {
        const pulse = 0.16 + Math.sin(time * 6) * 0.08;
        const gradient = ctx.createRadialGradient(
          FIELD.width / 2, FIELD.height / 2, FIELD.height * 0.42,
          FIELD.width / 2, FIELD.height / 2, FIELD.height * 0.78,
        );
        gradient.addColorStop(0, 'rgba(255, 40, 30, 0)');
        gradient.addColorStop(1, `rgba(255, 40, 30, ${pulse})`);
        ctx.fillStyle = gradient;
        ctx.fillRect(0, 0, FIELD.width, FIELD.height);
      }

      if (screen === SCREEN_TITLE) drawTitle(world, best);
      else if (screen === SCREEN_PAUSED) drawPaused();
      else if (screen === SCREEN_OVER) drawEnd(world, best, false);
      else if (screen === SCREEN_ESCAPED) drawEnd(world, best, true);
    },
  };
}
