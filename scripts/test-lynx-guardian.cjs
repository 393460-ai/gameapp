/* Offline Act 3.3 smoke test. Run with Playwright and a local Chromium binary.
 * Example installation (outside the repo): npm install --prefix /tmp/lynx-test playwright @sparticuz/chromium
 * NODE_PATH=/tmp/lynx-test/node_modules node scripts/test-lynx-guardian.cjs <exported-html>
 */
const assert = require('node:assert/strict');
const { resolve } = require('node:path');
const { pathToFileURL } = require('node:url');
const { chromium } = require('playwright');

async function main() {
  assert(process.argv[2], 'Pass the path to the exported campaign HTML.');
  const binary = process.env.CHROMIUM_PATH;
  const chromiumBundle = binary ? null : (await import(pathToFileURL(require.resolve('@sparticuz/chromium')).href)).default;
  const browser = await chromium.launch(binary ? { executablePath: binary, args: ['--no-sandbox'] } :
    { executablePath: await chromiumBundle.executablePath(), args: chromiumBundle.args });
  try {
    const page = await browser.newPage({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
    const errors = [];
    page.on('pageerror', error => errors.push(error.message));
    await page.goto(pathToFileURL(resolve(process.argv[2])).href);
    const result = await page.evaluate(() => {
      const init = (mode, captions = false) => {
        difficulty = mode;
        CampaignStory.reset({ seen: captions ? ['opening'] : ['opening', 'guardian'] });
        loadStage(9, { silentMusic: true });
        gameState = 'playing';
        lynx.x = CITY_BOSS_X - 80;
        lynx.y = CITY_ROOF_Y - lynx.height;
        lynx.dy = 0;
        lynx.grounded = true;
        lynx.hp = D().playerHp;
        cameraX = lynx.x - 290;
        simulateFixedTick();
      };
      init('normal', true);
      if (!CampaignStory.active() || cityBoss.active) throw Error('Dialogue did not delay the fight');
      for (let line = 0; line < 3; line++) {
        for (let tick = 0; tick < 120; tick++) simulateFixedTick();
        if (cityBoss.active) throw Error('Boss fired during a caption');
        stepCampaignCaption(false);
      }
      simulateFixedTick();
      if (CampaignStory.active() || !cityBoss.active) throw Error('Boss did not start after third caption');

      const timing = {};
      for (const mode of ['easy', 'normal', 'hard']) {
        init(mode);
        const b = cityBoss;
        b.hp = Math.floor(b.maxHp / 2);
        lynx.x = b.x - 1000; // isolate the sweep so unrelated contacts can't change the timing
        let previous = '', lastAim;
        const runs = [];
        for (let tick = 0; tick < 420; tick++) {
          updateCityBoss(0);
          const state = b.aim ? 'aim' : b.laser ? 'laser' : 'open';
          if (state !== previous) runs.push([state, 0]);
          runs.at(-1)[1]++;
          if (b.aim) lastAim = { x: b.aim.x, y: b.aim.y, dir: b.aim.dir };
          if (state === 'laser' && previous === 'aim' &&
              (b.laser.x !== lastAim.x || b.laser.y !== lastAim.y || b.laser.dir !== lastAim.dir)) {
            throw Error('Warning and beam did not line up');
          }
          previous = state;
        }
        timing[mode] = runs.slice(1, 4); // charge, beam, first complete post-beam dash opening
      }

      init('normal');
      const b = cityBoss;
      b.speed = 0;
      b.laserTimer = 0;
      b.laser = { x: b.x + b.w / 2, y: b.y + b.h * .4, life: 39, dir: -1 };
      lynx.x = b.x - 175;
      const before = lynx.hp;
      updateCityBoss(0);
      const groundSafe = lynx.hp === before;
      lynx.y = b.laser.y - 10;
      updateCityBoss(0);
      const airborneHit = lynx.hp === before - 1;
      lynx.isHit = false; lynx.dashActive = true;
      lynx.x = b.x - 10; lynx.y = CITY_ROOF_Y - lynx.height;
      const prior = b.hp;
      const sparksBefore = particles.length;
      updateCityBoss(0);
      const sparks = particles.length - sparksBefore;
      updateCityBoss(0);
      const blockedOnce = b.hp === prior && sparks === 9 && particles.length - sparksBefore === sparks;
      b.laser = null;
      updateCityBoss(0);
      const noCarryover = b.hp === prior;
      lynx.dashActive = false; lynx.x = b.x - 200;
      updateCityBoss(0);
      lynx.dashActive = true; lynx.x = b.x - 10;
      updateCityBoss(0);
      const openHit = b.hp === prior - 1;
      b.isHit = false; b.hitByDash = false;
      b.aim = { x: b.x + b.w / 2, y: b.y + b.h * .4, ticks: 20, dir: -1 };
      const beforeAim = b.hp;
      updateCityBoss(0);
      const chargeBlocks = b.hp === beforeAim && b.hitByDash;
      lynx.dashActive = false;
      const stompStillWorks = damageCityBoss('stomp') && b.hp === beforeAim - 1;

      b.aim = null;
      b.laser = { x: b.x, y: b.y, life: 39, dir: -1 };
      const calls = [];
      const original = ctx.fillText;
      ctx.fillText = function (label, x, y) {
        const m = this.getTransform();
        calls.push({ label, y: m.f + y * m.d, size: parseFloat(this.font.match(/[\d.]+px/)[0]) * m.d * canvas.clientWidth / W });
        return original.call(this, label, x, y);
      };
      try { drawCityBossHP(); } finally { ctx.fillText = original; }
      return { timing, groundSafe, airborneHit, blockedOnce, noCarryover, openHit, chargeBlocks, stompStillWorks, calls };
    });
    assert.deepEqual(result.timing, {
      easy: [['aim', 20], ['laser', 39], ['open', 73]],
      normal: [['aim', 20], ['laser', 39], ['open', 41]],
      hard: [['aim', 20], ['laser', 39], ['open', 17]]
    });
    for (const check of ['groundSafe', 'airborneHit', 'blockedOnce', 'noCarryover', 'openHit', 'chargeBlocks', 'stompStillWorks']) {
      assert(result[check], check);
    }
    for (const [label, min] of [['LASER ACTIVE', 14.9], ['Stay low · Dash blocked', 13.9]]) {
      const call = result.calls.find(line => line.label === label);
      assert(call && call.size >= min && call.y > 200 && call.y < 390, JSON.stringify(result.calls));
    }
    assert.deepEqual(errors, []);
    console.log(JSON.stringify(result, null, 2));
    console.log('PASS: Act 3.3 captions, timed sweep, block cues, dash/stomp, beam clearance, and 390px HUD.');
  } finally {
    await browser.close();
  }
}
main().catch(error => { console.error(error); process.exitCode = 1; });
