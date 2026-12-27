// ============================================================
// mountain.js — 継続モチベーション用：永遠に山を登り続ける横スクロールSVGアニメーション
// 日々の行動・体調・スコア・連続記録に連動し、頑張るとご褒美演出＆動きが発動
// ============================================================
"use strict";

const MOUNTAIN_COLLAPSE_KEY = "totonou_time_mountain_collapsed";

const mountainState = {
  worldX: 0,
  stepPhase: 0,
  cloudX: 0,
  fxTime: 0,
  speed: 1.0,
  targetSpeed: 1.0,
  slopeDeg: 4.5,
  targetSlopeDeg: 4.5,
  valleyAmp: 1.2,
  targetValleyAmp: 1.2,
  rockiness: 0,
  targetRockiness: 0,
  terrain: "gentle",   // "valley" | "steep" | "gentle" | "summit"
  gearLevel: 0,        // 0..4
  elevationM: 100,
  streak: 0,
  totalLoggedDays: 0,
  // Daily action & reward flags
  rewards: {
    sunrise: false,    // 朝ルーティン完了（ご来光）
    rainbow: false,    // お腹スッキリ / MMC / 高スコア（虹）
    birds: false,      // 運動・体操・筋トレ実践（小鳥が伴走）
    flowers: false,    // リラックス・入浴・プライベートタイム（道端の花）
    hydrated: false,   // 水分6杯以上（きらめき水滴）
    superStar: false,  // 100点超え（流れ星・きらめき・ご褒美スキップ）
    fatigued: false    // 疲れ気味（深呼吸の白い息）
  },
  // Reward burst animation (triggered immediately when user checks off habits / hits milestones)
  burstTimer: 0,       // seconds remaining
  burstKind: "step",   // "step" | "big"
  initialized: false,
  prevDateKey: "",
  prevScore: 0,
  prevChecked: 0,
  prevMorningDone: false,
  prevPhaseRecDone: false,
  prevMmcPts: 0,
  rafId: null,
  lastTs: 0,
  collapsed: false
};

function calcMountainMetrics() {
  const day = typeof getDayData === "function" ? getDayData() : null;
  const baro = day && typeof calcBarometer === "function" ? calcBarometer(day) : null;
  const score = day && typeof calcDayScore === "function" ? calcDayScore(day) : { total: 0, checkedCount: 0, mmcPts: 0, mmcCount: 0 };
  const c = day?.checkin || {};
  const h = day?.habits || {};

  // Calculate streak & total recorded days across store
  let streak = 0;
  let totalLoggedDays = 0;
  if (typeof store !== "undefined" && store.days && typeof hasRecordedActivity === "function") {
    const keys = Object.keys(store.days);
    for (const k of keys) {
      if (hasRecordedActivity(store.days[k])) totalLoggedDays += 1;
    }
    const probe = new Date();
    if (!hasRecordedActivity(store.days[formatDateKey(probe)])) {
      probe.setDate(probe.getDate() - 1);
    }
    while (streak < 365 && hasRecordedActivity(store.days[formatDateKey(probe)])) {
      streak += 1;
      probe.setDate(probe.getDate() - 1);
    }
  }

  const baroPct = baro ? baro.pct : null;
  const mood = Number(c.mood || 0);
  const sleepQ = Number(c.sleepQuality || 0);
  const nb = typeof normalizeBowel === "function" ? normalizeBowel(c.bowel) : (c.bowel || "");

  const isFatigued =
    (baroPct !== null && baroPct < 45) ||
    (mood > 0 && mood <= 2) ||
    (sleepQ > 0 && sleepQ <= 2) ||
    c.pain === "moderate" ||
    c.pain === "strong" ||
    c.bloating === "strong";

  const isStressed =
    c.stress === "high" ||
    c.posture === "strong" ||
    c.sleepy === "strong";

  const isGreat =
    (baroPct !== null && baroPct >= 82) ||
    mood >= 4 ||
    score.total >= 85;

  // Current phase & recommended habits progress
  const phaseKey = typeof getIbsPhase === "function" ? getIbsPhase() : "p1";
  const phaseMeta = typeof IBS_PHASES !== "undefined" && IBS_PHASES[phaseKey] ? IBS_PHASES[phaseKey] : { short: "Phase 1", recommended: [] };
  const recIds = Array.isArray(phaseMeta.recommended) ? phaseMeta.recommended : [];
  const recDoneCount = recIds.filter((id) => Boolean(h[id])).length;
  const phaseRecDone = recIds.length > 0 && recDoneCount === recIds.length;

  // MMC achievement from unified score (1x=5pt, 2x=10pt, 3x=15pt, 4x=20pt)
  const mmcPts = score.mmcPts || 0;
  const mmcCount = score.mmcCount || 0;
  const mmcAchieved = mmcPts > 0;
  const mmcFull = mmcPts >= 20;

  // Daily-action linked scenery & rewards
  const morningDone = ["self_wake", "electrolyte", "misoshiru", "toilet"].every((id) => Boolean(h[id]));
  const didMove = Boolean(h.tibet || h.workout || h.neck_posture || h.posture_walk || h.sit_break);
  const didRelax = Boolean(h.relax || h.private_time || c.stress === "low");
  const hydrated = (c.water || 0) >= 6 || Boolean(h.warmtea);
  const gutHappy = (nb === "b4" && c.bloating === "none") || mmcAchieved || Boolean(h.mmc && score.total >= 65) || score.total >= 85;
  const superStar = score.total >= 120 || score.total >= 100 || (score.total >= 80 && streak >= 7) || (phaseRecDone && morningDone) || (mmcFull && score.total >= 80);

  const rewards = {
    sunrise: morningDone,
    rainbow: gutHappy,
    birds: didMove,
    flowers: didRelax || score.total >= 60,
    hydrated,
    superStar,
    fatigued: isFatigued
  };

  // 1. Terrain difficulty
  let terrain = "gentle";
  let terrainLabel = "⛰️ ゆるやかな山道";
  let targetSlopeDeg = 10;
  let targetValleyAmp = 0;
  let targetRockiness = 0.2;

  if ((baroPct !== null && baroPct < 42) || c.pain === "moderate" || c.pain === "strong" || c.bloating === "strong" || (mood > 0 && mood <= 2 && c.stress !== "high")) {
    terrain = "valley";
    terrainLabel = "🌫️ 深い谷道";
    targetSlopeDeg = 3.8;
    targetValleyAmp = 7.5;
    targetRockiness = 0.35;
  } else if (isStressed || (sleepQ > 0 && sleepQ <= 2) || (baroPct !== null && baroPct < 65 && score.total >= 30)) {
    terrain = "steep";
    terrainLabel = "🏔️ 険しい岩山";
    targetSlopeDeg = 6.0;
    targetValleyAmp = 1.6;
    targetRockiness = 1.0;
  } else if ((baroPct !== null && baroPct >= 90) || score.total >= 85) {
    terrain = "summit";
    terrainLabel = "✨ 雲海の稜線";
    targetSlopeDeg = 5.0;
    targetValleyAmp = 1.3;
    targetRockiness = 0.15;
  } else {
    targetSlopeDeg = 4.6;
    targetValleyAmp = 1.1;
    targetRockiness = 0.2;
  }

  // 2. Walking speed
  let targetSpeed = 1.0;
  let paceLabel = "マイペース";
  if (isFatigued) {
    targetSpeed = 0.52;
    paceLabel = "ゆっくり一歩ずつ";
  } else if (superStar) {
    targetSpeed = 1.56;
    paceLabel = "ご褒美ウキウキ登頂";
  } else if (isGreat) {
    targetSpeed = 1.42;
    paceLabel = "快調ペース";
  } else if (baroPct !== null && baroPct >= 68) {
    targetSpeed = 1.18;
    paceLabel = "いいリズム";
  }

  // 3. Climbing gear level (0..4)
  const effort = score.total + Math.min(30, streak * 4) + (score.checkedCount || 0) * 2;
  let gearLevel = 0;
  let gearName = "軽装";
  if (score.total >= 95 || streak >= 14 || effort >= 125) {
    gearLevel = 4;
    gearName = "フル装備＋旗";
  } else if (score.total >= 70 || (score.checkedCount || 0) >= 9 || streak >= 7 || effort >= 90) {
    gearLevel = 3;
    gearName = "ヘッドランプ装備";
  } else if (score.total >= 42 || (score.checkedCount || 0) >= 5 || streak >= 4 || effort >= 55) {
    gearLevel = 2;
    gearName = "ザック＆帽子";
  } else if (score.total >= 18 || (score.checkedCount || 0) >= 2 || streak >= 2 || effort >= 24) {
    gearLevel = 1;
    gearName = "トレッキングポール";
  }

  // 4. Elevation
  const elevationM = Math.max(100, totalLoggedDays * 80 + streak * 35 + Math.round(score.total * 1.5));

  // 5. Reward badge icons
  const rewardIcons = [];
  if (rewards.sunrise) rewardIcons.push("🌅");
  if (rewards.rainbow) rewardIcons.push("🌈");
  if (rewards.birds) rewardIcons.push("🕊️");
  if (rewards.flowers) rewardIcons.push("🌼");
  if (rewards.superStar) rewardIcons.push("🌟");

  // 6. Quiet encouraging / celebratory message
  let note = "今日も自分のペースで、黙々と一歩ずつ前へ。";
  if (score.total >= 120) {
    note = "🏆 120点超えの完璧マスター！MMCのお掃除と毎日の習慣が最高の景色を作っています！";
  } else if (superStar) {
    note = "🎉 すばらしい頑張り！虹と小鳥とご褒美ステップで絶景の稜線を進んでいます！";
  } else if (mmcFull && !isFatigued) {
    note = "🌈 MMCフル達成（+20点）で空に大きな虹！小腸のお掃除リズムが完璧です。";
  } else if (phaseRecDone) {
    note = `🧭 ${phaseMeta.short} の最優先習慣をコンプリート！今の段階をしっかり固めて前進中です✨`;
  } else if (mmcAchieved && !isFatigued) {
    note = `🌈 MMC ${mmcCount}回達成（+${mmcPts}点）で空に虹が！小腸のお掃除がしっかり働いています。`;
  } else if (morningDone && score.total >= 60) {
    note = "🌅 朝のルーティン達成のご来光！毎日の積み重ねが確かな一歩になっています。";
  } else if (terrain === "valley") {
    note = "谷の日はゆっくり深呼吸しながらで大丈夫。止まらなければ、また上り坂に出られます。";
  } else if (terrain === "steep") {
    note = "険しい坂道ほど、小さな一歩が大きな力に。無理せず呼吸を整えながら登ろう。";
  } else if (gearLevel >= 3 && isGreat) {
    note = "装備も体調もばっちり！心地よいリズムで雲の上の稜線をぐんぐん前進中。";
  } else if (rewards.birds && rewards.flowers) {
    note = "運動とリラックスのバランス◎。小鳥と花に囲まれて心地よく登っています。";
  } else if (gearLevel >= 2) {
    note = "毎日の積み重ねで装備が充実してきました。黙々と登る姿がかっこいいです。";
  } else if (isFatigued) {
    note = "少し疲れ気味のペース。今日は深呼吸しながらゆっくり進みましょう。";
  }

  return {
    terrain,
    terrainLabel,
    paceLabel,
    targetSlopeDeg,
    targetValleyAmp,
    targetRockiness,
    targetSpeed,
    gearLevel,
    gearName,
    elevationM,
    streak,
    totalLoggedDays,
    scoreTotal: score.total,
    checkedCount: score.checkedCount || 0,
    morningDone,
    phaseShort: phaseMeta.short,
    phaseRecDone,
    mmcPts,
    mmcCount,
    rewards,
    rewardIcons,
    note
  };
}

function triggerMountainReward(kind = "step") {
  mountainState.burstKind = kind;
  mountainState.burstTimer = kind === "big" ? 3.8 : 2.3;
  startMountainLoop();
}

// Continuous uphill slope spanning the entire 0..W width with ZERO flat clamping plateaus or edge cut-offs!
function mountainGroundY(screenX, worldX, slopeDeg, valleyAmp, rockiness, W = 880, pivotX = 290) {
  const baseY = 85;
  const rightSpan = Math.max(260, W - pivotX);
  const maxTan = 52 / rightSpan; // keep right edge gracefully below top sky edge even on ultrawide monitors
  const slopeTan = Math.min(Math.tan((slopeDeg * Math.PI) / 180), maxTan);
  const linearY = baseY - (screenX - pivotX) * slopeTan;
  const wx = screenX + worldX;
  const valleyWave = Math.sin(wx * 0.014) * valleyAmp + Math.cos(wx * 0.0065) * (valleyAmp * 0.4);
  const cragWave = Math.sin(wx * 0.055) * (rockiness * 2.2) + Math.sin(wx * 0.11) * (rockiness * 0.9);
  return linearY + valleyWave + cragWave;
}

function renderMountainSceneSvg() {
  const H = 116;
  const stageEl = els.mountainScene;
  const rectW = stageEl ? stageEl.clientWidth : 0;
  const rectH = stageEl ? stageEl.clientHeight : 0;
  const W = (rectW > 0 && rectH > 0)
    ? Math.max(420, Math.min(2400, Math.round((rectW / rectH) * H)))
    : 880;
  const px = Math.round(Math.max(120, Math.min(W * 0.32, 460)));
  const s = mountainState;
  const wx = s.worldX;
  const r = s.rewards;
  const isDark = document.documentElement.getAttribute("data-theme") === "dark";

  const parts = [];
  const sunX = Math.max(px + 140, W - Math.round(Math.min(130, W * 0.12)));

  // 1. Sky celestial body + Sunrise rays (morning routine reward) + Shooting star (dark superStar)
  if (isDark) {
    const starFracs = [0.09, 0.19, 0.33, 0.47, 0.61, 0.74, 0.87];
    const starYs = [20, 30, 18, 26, 16, 28, 19];
    const starRs = [1.4, 1.1, 1.5, 1.1, 1.4, 1.2, 1.5];
    const starsHtml = starFracs.map((f, i) => `<circle cx="${(W * f).toFixed(1)}" cy="${starYs[i]}" r="${starRs[i]}" />`).join("");
    parts.push(`<g class="mt-stars">${starsHtml}</g>`);
    parts.push(`<path d="M ${(sunX - 2).toFixed(1)} 20 A 11 11 0 1 0 ${(sunX + 11).toFixed(1)} 33 A 9 9 0 1 1 ${(sunX - 2).toFixed(1)} 20 Z" class="mt-moon" />`);
    if (r.superStar || s.burstTimer > 0) {
      const shootPhase = (s.fxTime * 0.55) % 1;
      const sx = sunX - 130 - shootPhase * 180;
      const sy = 14 + shootPhase * 34;
      const op = Math.sin(shootPhase * Math.PI) * 0.9;
      parts.push(`<line x1="${sx.toFixed(1)}" y1="${sy.toFixed(1)}" x2="${(sx + 26).toFixed(1)}" y2="${(sy - 5).toFixed(1)}" class="mt-shooting-star" style="opacity:${op.toFixed(2)}" />`);
    }
  } else {
    if (r.sunrise) {
      // Golden sunrise rays behind sun
      parts.push(`<g class="mt-sunrise-rays">
        <line x1="${sunX}" y1="28" x2="${sunX - 45}" y2="8" />
        <line x1="${sunX}" y1="28" x2="${sunX - 60}" y2="28" />
        <line x1="${sunX}" y1="28" x2="${sunX - 40}" y2="52" />
        <line x1="${sunX}" y1="28" x2="${sunX + 42}" y2="10" />
        <line x1="${sunX}" y1="28" x2="${sunX + 55}" y2="36" />
      </g>`);
    }
    parts.push(`<circle cx="${sunX}" cy="28" r="${(s.terrain === "summit" || r.sunrise) ? 14 : 11.5}" class="mt-sun" />`);
    if (s.terrain === "summit" || r.sunrise) {
      parts.push(`<circle cx="${sunX}" cy="28" r="${(21 + Math.sin(s.fxTime * 2) * 2).toFixed(1)}" class="mt-sun-halo" />`);
    }
  }

  // Rainbow reward (gut happy / MMC / high score)
  if (r.rainbow) {
    const rbStart = Math.round(W * 0.55);
    const rbEnd = Math.min(W - 40, rbStart + 230);
    parts.push(`<g class="mt-rainbow">
      <path d="M ${rbStart} 96 A 120 72 0 0 1 ${rbEnd} 96" class="mt-rb-1" />
      <path d="M ${rbStart + 6} 96 A 114 67 0 0 1 ${rbEnd - 6} 96" class="mt-rb-2" />
      <path d="M ${rbStart + 12} 96 A 108 62 0 0 1 ${rbEnd - 12} 96" class="mt-rb-3" />
    </g>`);
  }

  // 2. Drifting clouds
  const cloudPeriod = W + 160;
  const c1 = ((W * 0.82 - s.cloudX * 1.0) % cloudPeriod + cloudPeriod) % cloudPeriod - 80;
  const c2 = ((W * 0.44 - s.cloudX * 0.7) % cloudPeriod + cloudPeriod) % cloudPeriod - 80;
  const c3 = ((W * 0.14 - s.cloudX * 1.2) % cloudPeriod + cloudPeriod) % cloudPeriod - 80;
  parts.push(`
    <g class="mt-clouds">
      <path d="M ${c1.toFixed(1)} 28 Q ${(c1 + 14).toFixed(1)} 18 ${(c1 + 28).toFixed(1)} 26 Q ${(c1 + 40).toFixed(1)} 20 ${(c1 + 52).toFixed(1)} 28 Z" />
      <path d="M ${c2.toFixed(1)} 20 Q ${(c2 + 12).toFixed(1)} 12 ${(c2 + 24).toFixed(1)} 19 Q ${(c2 + 34).toFixed(1)} 14 ${(c2 + 44).toFixed(1)} 20 Z" />
      <path d="M ${c3.toFixed(1)} 36 Q ${(c3 + 10).toFixed(1)} 28 ${(c3 + 22).toFixed(1)} 34 Q ${(c3 + 32).toFixed(1)} 29 ${(c3 + 42).toFixed(1)} 36 Z" />
    </g>
  `);

  // 3. Far mountain ridge (explicitly spans to exact W)
  const farPts = [`0 ${H}`];
  for (let x = 0; x <= W; x += 28) {
    const fx = x + wx * 0.14;
    const peak = s.terrain === "steep"
      ? Math.abs(Math.sin(fx * 0.0085)) * 34 + Math.sin(fx * 0.019) * 10
      : Math.sin(fx * 0.0075) * 18 + Math.cos(fx * 0.014) * 10 + 18;
    const fy = 78 - peak;
    farPts.push(`${x} ${fy.toFixed(1)}`);
  }
  if (W % 28 !== 0) {
    const fx = W + wx * 0.14;
    const peak = s.terrain === "steep"
      ? Math.abs(Math.sin(fx * 0.0085)) * 34 + Math.sin(fx * 0.019) * 10
      : Math.sin(fx * 0.0075) * 18 + Math.cos(fx * 0.014) * 10 + 18;
    farPts.push(`${W} ${(78 - peak).toFixed(1)}`);
  }
  farPts.push(`${W} ${H}`);
  parts.push(`<polygon points="${farPts.join(" ")}" class="mt-ridge-far" />`);

  // 4. Mid mountain ridge (explicitly spans to exact W)
  const midPts = [`0 ${H}`];
  for (let x = 0; x <= W; x += 22) {
    const mx = x + wx * 0.34;
    const mh = s.terrain === "steep"
      ? Math.abs(Math.sin(mx * 0.011 + 1.2)) * 28 + Math.sin(mx * 0.025) * 6
      : Math.sin(mx * 0.009 + 0.8) * 14 + Math.cos(mx * 0.018) * 7 + 14;
    const my = 92 - mh;
    midPts.push(`${x} ${my.toFixed(1)}`);
  }
  if (W % 22 !== 0) {
    const mx = W + wx * 0.34;
    const mh = s.terrain === "steep"
      ? Math.abs(Math.sin(mx * 0.011 + 1.2)) * 28 + Math.sin(mx * 0.025) * 6
      : Math.sin(mx * 0.009 + 0.8) * 14 + Math.cos(mx * 0.018) * 7 + 14;
    midPts.push(`${W} ${(92 - mh).toFixed(1)}`);
  }
  midPts.push(`${W} ${H}`);
  parts.push(`<polygon points="${midPts.join(" ")}" class="mt-ridge-mid" />`);

  // Valley mist or Summit sea of clouds (dynamically spans full W)
  if (s.terrain === "valley" || s.terrain === "summit") {
    const mistShift = (s.cloudX * 1.4) % 180;
    const mistCls = s.terrain === "summit" ? "mt-cloud-sea" : "mt-valley-mist";
    let mistD = `M ${(-mistShift).toFixed(1)} 102 Q ${(90 - mistShift).toFixed(1)} 90 ${(180 - mistShift).toFixed(1)} 100`;
    for (let mx = 360; mx <= W + 360; mx += 180) {
      mistD += ` T ${(mx - mistShift).toFixed(1)} 100`;
    }
    mistD += ` L ${W} ${H} L 0 ${H} Z`;
    parts.push(`<path d="${mistD}" class="${mistCls}" />`);
  }

  // 5. Foreground continuous mountain slope (explicitly spans to exact W so right edge never drops off)
  const fgPts = [`0 ${H}`];
  const trailLine = [];
  for (let x = 0; x <= W; x += 14) {
    const y = mountainGroundY(x, wx, s.slopeDeg, s.valleyAmp, s.rockiness, W, px);
    fgPts.push(`${x} ${y.toFixed(1)}`);
    trailLine.push(`${x === 0 ? "M" : "L"} ${x} ${y.toFixed(1)}`);
  }
  if (W % 14 !== 0) {
    const yEnd = mountainGroundY(W, wx, s.slopeDeg, s.valleyAmp, s.rockiness, W, px);
    fgPts.push(`${W} ${yEnd.toFixed(1)}`);
    trailLine.push(`L ${W} ${yEnd.toFixed(1)}`);
  }
  fgPts.push(`${W} ${H}`);
  parts.push(`<polygon points="${fgPts.join(" ")}" class="mt-ground" />`);
  parts.push(`<path d="${trailLine.join(" ")}" class="mt-trail-edge" />`);

  // 6. Scrolling trees, rocks, flowers (relax/score reward) & signposts
  const spacing = 110;
  const firstIdx = Math.floor((wx - 60) / spacing);
  const lastIdx = Math.ceil((wx + W + 60) / spacing);
  for (let idx = firstIdx; idx <= lastIdx; idx++) {
    const worldPropX = idx * spacing + ((idx * 37) % 29);
    const sx = worldPropX - wx;
    if (sx < -30 || sx > W + 30) continue;
    const sy = mountainGroundY(sx, wx, s.slopeDeg, s.valleyAmp, s.rockiness, W, px);
    const kind = ((idx % 4) + 4) % 4;

    if (kind === 0 || (kind === 2 && s.terrain !== "steep")) {
      const scale = kind === 0 ? 1.0 : 0.78;
      const th = 22 * scale;
      const tw = 9 * scale;
      parts.push(`<g class="mt-tree" transform="translate(${sx.toFixed(1)}, ${(sy - 1).toFixed(1)})">
        <line x1="0" y1="0" x2="0" y2="${(-th * 0.35).toFixed(1)}" class="mt-tree-trunk" />
        <polygon points="0,${(-th).toFixed(1)} ${(-tw).toFixed(1)},${(-th * 0.25).toFixed(1)} ${tw.toFixed(1)},${(-th * 0.25).toFixed(1)}" class="mt-tree-leaf" />
      </g>`);
    } else if (kind === 1 || s.terrain === "steep") {
      const rw = s.terrain === "steep" ? 13 : 8;
      const rh = s.terrain === "steep" ? 9 : 5;
      parts.push(`<polygon points="${(sx - rw).toFixed(1)},${(sy + 2).toFixed(1)} ${(sx - rw * 0.3).toFixed(1)},${(sy - rh).toFixed(1)} ${(sx + rw * 0.5).toFixed(1)},${(sy - rh * 0.7).toFixed(1)} ${(sx + rw).toFixed(1)},${(sy + 2).toFixed(1)}" class="mt-rock" />`);
    } else if (kind === 3 && idx % 6 === 3) {
      parts.push(`<g class="mt-sign" transform="translate(${sx.toFixed(1)}, ${sy.toFixed(1)})">
        <line x1="0" y1="0" x2="0" y2="-13" />
        <rect x="-1" y="-13" width="9" height="4.5" rx="1" />
      </g>`);
    }

    // Blooming trailside flowers when relaxed / high score
    if (r.flowers && (idx % 2 === 0)) {
      const fx = sx + 28;
      if (fx > 10 && fx < W - 10) {
        const fy = mountainGroundY(fx, wx, s.slopeDeg, s.valleyAmp, s.rockiness, W, px);
        const fColor = idx % 4 === 0 ? "mt-flower-warm" : "mt-flower-pink";
        parts.push(`<g transform="translate(${fx.toFixed(1)}, ${fy.toFixed(1)})">
          <line x1="0" y1="0" x2="0" y2="-6" class="mt-flower-stem" />
          <circle cx="0" cy="-7" r="2.6" class="${fColor}" />
        </g>`);
      }
    }
  }

  // Companion birds flying gently ahead when user did exercise / stretches
  if (r.birds) {
    const b1x = px + 35 + Math.sin(s.fxTime * 0.9) * 18;
    const b1y = 32 + Math.cos(s.fxTime * 1.8) * 5;
    const flap1 = Math.sin(s.fxTime * 8) * 3.5;
    const b2x = px + 62 + Math.cos(s.fxTime * 0.8) * 16;
    const b2y = 24 + Math.sin(s.fxTime * 1.6) * 4;
    const flap2 = Math.sin(s.fxTime * 8 + 1.5) * 3;
    parts.push(`<g class="mt-birds">
      <path d="M ${(b1x - 6).toFixed(1)} ${(b1y + flap1).toFixed(1)} Q ${(b1x - 2).toFixed(1)} ${(b1y - 3).toFixed(1)} ${b1x.toFixed(1)} ${b1y.toFixed(1)} Q ${(b1x + 2).toFixed(1)} ${(b1y - 3).toFixed(1)} ${(b1x + 6).toFixed(1)} ${(b1y + flap1).toFixed(1)}" />
      <path d="M ${(b2x - 5).toFixed(1)} ${(b2y + flap2).toFixed(1)} Q ${(b2x - 2).toFixed(1)} ${(b2y - 2.5).toFixed(1)} ${b2x.toFixed(1)} ${b2y.toFixed(1)} Q ${(b2x + 2).toFixed(1)} ${(b2y - 2.5).toFixed(1)} ${(b2x + 5).toFixed(1)} ${(b2y + flap2).toFixed(1)}" />
    </g>`);
  }

  // 7. The Cute Green Climber (with Rewarding / Celebratory Movements!)
  const py = mountainGroundY(px, wx, s.slopeDeg, s.valleyAmp, s.rockiness, W, px);
  const pyAhead = mountainGroundY(px + 12, wx, s.slopeDeg, s.valleyAmp, s.rockiness, W, px);
  const localSlopeDeg = (Math.atan2(pyAhead - py, 12) * 180) / Math.PI;

  const ph = s.stepPhase;
  // Determine if currently doing a rewarding celebration (immediate burst OR periodic cheer when superStar)
  const periodicCheer = r.superStar && (s.fxTime % 8.5) < 2.2;
  const isBursting = s.burstTimer > 0;
  const isBigCheer = (isBursting && s.burstKind === "big") || periodicCheer;
  const isCelebrating = isBursting || periodicCheer;

  const stride = s.speed < 0.7 ? 0.72 : (s.speed > 1.25 ? 1.12 : 0.94);
  // Joyful hop / bouncy skip when celebrating or superStar!
  let hopY = 0;
  if (isCelebrating) {
    hopY = Math.abs(Math.sin(s.fxTime * 7.2)) * (isBigCheer ? 8.5 : 6.0);
  } else if (r.superStar) {
    hopY = Math.abs(Math.sin(ph)) * 3.8;
  }
  const bob = Math.abs(Math.sin(ph)) * 2.4 * stride + hopY;

  const leanDeg = isCelebrating
    ? 4
    : Math.max(6, Math.min(20, 8 - localSlopeDeg * 0.55));
  const hip = [px, py - 19 - bob];
  const sh = exRotPt(hip, [hip[0], hip[1] - 16], leanDeg);
  const head = exRotPt(sh, [sh[0], sh[1] - 10], leanDeg * 0.35);

  function calcLeg(phaseOffset) {
    const a = ph + phaseOffset;
    const thighAng = Math.sin(a) * 28 * stride - 6;
    const kneeBend = Math.max(0, -Math.cos(a)) * 34 * stride + 8;
    const knee = exRotPt(hip, [hip[0], hip[1] + 10], thighAng);
    const foot = exRotPt(knee, [knee[0], knee[1] + 10], thighAng + kneeBend);
    const gY = mountainGroundY(foot[0], wx, s.slopeDeg, s.valleyAmp, s.rockiness, W, px);
    if (foot[1] > gY) foot[1] = gY;
    return [hip, knee, foot];
  }

  const backLeg = calcLeg(Math.PI);
  const frontLeg = calcLeg(0);

  // Arms: raise one arm (fist pump) on step reward, or BOTH arms (banzai cheer!) on big reward!
  let backArmAng = Math.sin(ph) * 24 * stride;
  let backForeOffset = -18;
  let frontArmAng = s.gearLevel >= 1
    ? -18 + Math.sin(ph + Math.PI) * 14 * stride
    : Math.sin(ph + Math.PI) * 24 * stride;
  let frontForeOffset = s.gearLevel >= 1 ? -38 : -18;

  if (isCelebrating) {
    const wave = Math.sin(s.fxTime * 11) * 14;
    frontArmAng = -142 + wave;
    frontForeOffset = -16;
    if (isBigCheer) {
      backArmAng = -152 - wave;
      backForeOffset = 14;
    }
  }

  const backEl = exRotPt(sh, [sh[0], sh[1] + 7], backArmAng);
  const backHa = exRotPt(backEl, [backEl[0], backEl[1] + 7], backArmAng + backForeOffset);
  const frontEl = exRotPt(sh, [sh[0], sh[1] + 7], frontArmAng);
  const frontHa = exRotPt(frontEl, [frontEl[0], frontEl[1] + 7], frontArmAng + frontForeOffset);

  const climber = [];

  // Subtle ground shadow directly on the slope (shrinks slightly during celebratory hop!)
  const shadowRx = Math.max(5, 10 - hopY * 0.45);
  const shadowOp = Math.max(0.12, 0.28 - hopY * 0.015);
  climber.push(`<ellipse cx="${px}" cy="${(py + 1.5).toFixed(1)}" rx="${shadowRx.toFixed(1)}" ry="2.6" class="mt-climber-shadow" style="opacity:${shadowOp.toFixed(2)}" transform="rotate(${localSlopeDeg.toFixed(1)}, ${px}, ${(py + 1.5).toFixed(1)})" />`);

  if (s.gearLevel >= 4 || isCelebrating) {
    climber.push(`<circle cx="${sh[0].toFixed(1)}" cy="${(sh[1] + 6).toFixed(1)}" r="${isCelebrating ? 27 : 23}" class="mt-climber-aura" />`);
  }

  if (s.gearLevel >= 3) {
    const lampOrigin = [head[0] + 5, head[1] - 2];
    const coneEnd1 = [lampOrigin[0] + 46, lampOrigin[1] - 12];
    const coneEnd2 = [lampOrigin[0] + 46, lampOrigin[1] + 16];
    climber.push(`<polygon points="${exPtStr(lampOrigin)} ${exPtStr(coneEnd1)} ${exPtStr(coneEnd2)}" class="mt-headlamp-beam" />`);
  }

  // Back arm & back leg
  climber.push(`<path d="${exPolyPath([sh, backEl, backHa])}" class="mt-climber-back" />`);
  climber.push(`<path d="${exPolyPath(backLeg)}" class="mt-climber-back" />`);

  // Lv.2+ Backpack (+ Lv.4 fluttering flag)
  if (s.gearLevel >= 2) {
    const packCenter = exRotPt(hip, [hip[0] - 7.5, hip[1] - 10], leanDeg);
    climber.push(`<g transform="translate(${packCenter[0].toFixed(1)}, ${packCenter[1].toFixed(1)}) rotate(${leanDeg.toFixed(1)})">
      <rect x="-5.5" y="-7.5" width="9" height="15" rx="3.5" class="mt-gear-pack" />
      ${s.gearLevel >= 3 ? `<rect x="-4" y="-3" width="6" height="3" rx="1" class="mt-gear-accent" />` : ""}
      ${s.gearLevel >= 4 ? `
        <line x1="-2" y1="-7.5" x2="-4" y2="-21" class="mt-flag-pole" />
        <path d="M -4 -21 L ${(-15 - Math.sin(ph * 1.4) * 2).toFixed(1)} ${(-18 + Math.cos(ph * 1.4) * 1.2).toFixed(1)} L -3.5 -14.5 Z" class="mt-flag-cloth" />
      ` : ""}
    </g>`);
  }

  // Torso, neck, front leg, head
  climber.push(`<path d="M ${exPtStr(hip)} L ${exPtStr(sh)}" class="mt-climber-torso" />`);
  climber.push(`<line x1="${sh[0].toFixed(1)}" y1="${sh[1].toFixed(1)}" x2="${head[0].toFixed(1)}" y2="${head[1].toFixed(1)}" class="mt-climber-neck" />`);
  climber.push(`<path d="${exPolyPath(frontLeg)}" class="mt-climber-limb" />`);
  climber.push(`<circle cx="${head[0].toFixed(1)}" cy="${head[1].toFixed(1)}" r="6.2" class="mt-climber-head" />`);

  // Lv.2+ Explorer hat
  if (s.gearLevel >= 2) {
    climber.push(`<g transform="translate(${head[0].toFixed(1)}, ${(head[1] - 4.5).toFixed(1)}) rotate(${(leanDeg * 0.35).toFixed(1)})">
      <path d="M -6.5 1 Q 0 -6 6.5 1 Z" class="mt-gear-hat" />
      <line x1="-8" y1="1.2" x2="8.5" y2="1.2" class="mt-gear-hat-brim" />
    </g>`);
  }

  if (s.gearLevel >= 3) {
    climber.push(`<circle cx="${(head[0] + 5).toFixed(1)}" cy="${(head[1] - 2.2).toFixed(1)}" r="2" class="mt-headlamp-dot" />`);
  }

  // Lv.1+ Trekking Pole (raised triumphantly when celebrating, planted on slope when walking!)
  if (s.gearLevel >= 1) {
    if (isCelebrating) {
      const tipX = frontHa[0] + 8;
      const tipY = frontHa[1] - 14;
      climber.push(`<line x1="${(frontHa[0] - 4).toFixed(1)}" y1="${(frontHa[1] + 8).toFixed(1)}" x2="${tipX.toFixed(1)}" y2="${tipY.toFixed(1)}" class="mt-gear-pole" />`);
    } else {
      const tipX = frontHa[0] + 10;
      const tipY = mountainGroundY(tipX, wx, s.slopeDeg, s.valleyAmp, s.rockiness, W, px);
      climber.push(`<line x1="${(frontHa[0] - 2).toFixed(1)}" y1="${(frontHa[1] - 4).toFixed(1)}" x2="${tipX.toFixed(1)}" y2="${tipY.toFixed(1)}" class="mt-gear-pole" />`);
    }
  }

  // Front arm
  climber.push(`<path d="${exPolyPath([sh, frontEl, frontHa])}" class="mt-climber-limb" />`);

  // Calm breath puff when fatigued (gentle visual reminder to breathe & take it slow)
  if (r.fatigued && !isCelebrating) {
    const bp = (s.fxTime * 0.5) % 1;
    if (bp < 0.7) {
      const u = bp / 0.7;
      const bx = head[0] + 9 + u * 16;
      const by = head[1] - u * 6;
      const op = Math.sin(u * Math.PI) * 0.65;
      climber.push(`<circle cx="${bx.toFixed(1)}" cy="${by.toFixed(1)}" r="${(2 + u * 3.5).toFixed(1)}" class="mt-breath-puff" style="opacity:${op.toFixed(2)}" />`);
    }
  }

  // Sparkle / Star celebration particles above hiker (clamped cleanly inside top edge)
  if (isCelebrating) {
    const sp = (s.fxTime * 1.4) % 1;
    const op = Math.sin(sp * Math.PI);
    const s1x = head[0] - 12 - sp * 7;
    const s1y = Math.max(8, head[1] - 11 - sp * 7);
    const s2x = head[0] + 13 + sp * 8;
    const s2y = Math.max(8, head[1] - 12 - sp * 6);
    const s3x = head[0] + 2;
    const s3y = Math.max(7, head[1] - 16 - sp * 7);
    climber.push(`<g class="mt-sparkles" style="opacity:${(0.35 + op * 0.65).toFixed(2)}">
      <path d="M ${s1x.toFixed(1)} ${(s1y - 3.5).toFixed(1)} L ${s1x.toFixed(1)} ${(s1y + 3.5).toFixed(1)} M ${(s1x - 3.5).toFixed(1)} ${s1y.toFixed(1)} L ${(s1x + 3.5).toFixed(1)} ${s1y.toFixed(1)}" />
      <path d="M ${s2x.toFixed(1)} ${(s2y - 3).toFixed(1)} L ${s2x.toFixed(1)} ${(s2y + 3).toFixed(1)} M ${(s2x - 3).toFixed(1)} ${s2y.toFixed(1)} L ${(s2x + 3).toFixed(1)} ${s2y.toFixed(1)}" />
      ${isBigCheer ? `<circle cx="${s3x.toFixed(1)}" cy="${s3y.toFixed(1)}" r="2.4" class="mt-sparkle-dot" />` : ""}
    </g>`);
  }

  parts.push(`<g class="mt-climber">${climber.join("")}</g>`);

  return `<svg viewBox="0 0 ${W} ${H}" preserveAspectRatio="xMidYMid slice" class="mt-svg" aria-hidden="true">${parts.join("")}</svg>`;
}

function tickMountainClimber(ts) {
  const stage = els.mountainScene;
  if (!stage || !stage.isConnected || mountainState.collapsed || document.hidden) {
    mountainState.rafId = null;
    mountainState.lastTs = 0;
    return;
  }

  const reduced = typeof prefersReducedMotion === "function" && prefersReducedMotion();
  const dt = mountainState.lastTs ? Math.min(0.06, (ts - mountainState.lastTs) / 1000) : 0.016;
  mountainState.lastTs = ts;

  const smooth = Math.min(1, dt * 2.2);
  mountainState.speed += (mountainState.targetSpeed - mountainState.speed) * smooth;
  mountainState.slopeDeg += (mountainState.targetSlopeDeg - mountainState.slopeDeg) * smooth;
  mountainState.valleyAmp += (mountainState.targetValleyAmp - mountainState.valleyAmp) * smooth;
  mountainState.rockiness += (mountainState.targetRockiness - mountainState.rockiness) * smooth;

  if (!reduced) {
    mountainState.fxTime += dt;
    mountainState.worldX += dt * 36 * mountainState.speed;
    mountainState.stepPhase += dt * 5.2 * mountainState.speed;
    mountainState.cloudX += dt * 7;
    if (mountainState.burstTimer > 0) {
      mountainState.burstTimer = Math.max(0, mountainState.burstTimer - dt);
    }
  }

  stage.innerHTML = renderMountainSceneSvg();

  if (!reduced) {
    mountainState.rafId = requestAnimationFrame(tickMountainClimber);
  } else {
    mountainState.rafId = null;
  }
}

function startMountainLoop() {
  if (mountainState.collapsed) return;
  if (!mountainState.rafId && typeof requestAnimationFrame === "function") {
    mountainState.lastTs = 0;
    mountainState.rafId = requestAnimationFrame(tickMountainClimber);
  }
}

function updateMountainClimber() {
  if (!els.mountainBanner) return;
  const m = calcMountainMetrics();

  // Detect positive progress on the SAME day and trigger immediate rewarding celebration!
  const activeDateKey = typeof currentDateKey === "string" ? currentDateKey : "";
  const isSameDay = mountainState.initialized && mountainState.prevDateKey === activeDateKey;
  if (isSameDay) {
    const hitBigMilestone =
      (m.morningDone && !mountainState.prevMorningDone) ||
      (m.phaseRecDone && !mountainState.prevPhaseRecDone) ||
      (m.mmcPts >= 20 && mountainState.prevMmcPts < 20) ||
      (m.scoreTotal >= 120 && mountainState.prevScore < 120) ||
      (m.scoreTotal >= 100 && mountainState.prevScore < 100) ||
      (m.scoreTotal >= 80 && mountainState.prevScore < 80);
    const madeProgress =
      m.checkedCount > mountainState.prevChecked ||
      m.mmcPts > mountainState.prevMmcPts ||
      m.scoreTotal > mountainState.prevScore;

    if (hitBigMilestone) {
      triggerMountainReward("big");
    } else if (madeProgress) {
      triggerMountainReward("step");
    }
  }
  mountainState.initialized = true;
  mountainState.prevDateKey = activeDateKey;
  mountainState.prevScore = m.scoreTotal;
  mountainState.prevChecked = m.checkedCount;
  mountainState.prevMorningDone = m.morningDone;
  mountainState.prevPhaseRecDone = m.phaseRecDone;
  mountainState.prevMmcPts = m.mmcPts;

  mountainState.terrain = m.terrain;
  mountainState.targetSlopeDeg = m.targetSlopeDeg;
  mountainState.targetValleyAmp = m.targetValleyAmp;
  mountainState.targetRockiness = m.targetRockiness;
  mountainState.targetSpeed = m.targetSpeed;
  mountainState.gearLevel = m.gearLevel;
  mountainState.elevationM = m.elevationM;
  mountainState.streak = m.streak;
  mountainState.totalLoggedDays = m.totalLoggedDays;
  mountainState.rewards = m.rewards;

  els.mountainBanner.dataset.terrain = m.terrain;
  if (els.mountainStatusPill) {
    const rewardSuffix = m.rewardIcons.length > 0 ? ` ${m.rewardIcons.join("")}` : "";
    els.mountainStatusPill.textContent = `${m.terrainLabel}・${m.paceLabel}${rewardSuffix}`;
  }
  if (els.mountainMetaPill) {
    els.mountainMetaPill.textContent = `🧭 ${m.phaseShort} ｜ 標高 ${m.elevationM}m ｜ 継続 ${m.streak}日 ｜ 🎒 Lv.${m.gearLevel} ${m.gearName}`;
  }
  if (els.mountainNoteText) {
    els.mountainNoteText.textContent = m.note;
  }

  if (els.mountainScene && !mountainState.collapsed) {
    els.mountainScene.innerHTML = renderMountainSceneSvg();
    startMountainLoop();
  }
}

function applyMountainCollapsed(collapsed, save = true) {
  mountainState.collapsed = Boolean(collapsed);
  if (save && typeof safeSetStorage === "function") {
    safeSetStorage(MOUNTAIN_COLLAPSE_KEY, mountainState.collapsed ? "1" : "0");
  }
  if (els.mountainBanner) {
    els.mountainBanner.classList.toggle("is-collapsed", mountainState.collapsed);
  }
  if (els.mountainToggleBtn) {
    els.mountainToggleBtn.textContent = mountainState.collapsed ? "⛰️ 山道を表示" : "− 折りたたむ";
    els.mountainToggleBtn.setAttribute("aria-expanded", String(!mountainState.collapsed));
  }
  if (mountainState.collapsed) {
    if (mountainState.rafId) {
      cancelAnimationFrame(mountainState.rafId);
      mountainState.rafId = null;
    }
  } else {
    window.addEventListener("resize", () => {
    if (els.mountainScene && !mountainState.collapsed) {
      els.mountainScene.innerHTML = renderMountainSceneSvg();
    }
  });
  if (typeof ResizeObserver !== "undefined" && els.mountainScene) {
    const ro = new ResizeObserver(() => {
      if (!mountainState.collapsed && els.mountainScene) {
        els.mountainScene.innerHTML = renderMountainSceneSvg();
      }
    });
    ro.observe(els.mountainScene);
  }
  updateMountainClimber();
  }
}

function initMountainClimber() {
  if (!els.mountainBanner) return;
  const savedCollapsed = typeof safeGetStorage === "function" && safeGetStorage(MOUNTAIN_COLLAPSE_KEY, "0") === "1";
  applyMountainCollapsed(savedCollapsed, false);
  if (els.mountainToggleBtn) {
    els.mountainToggleBtn.addEventListener("click", () => {
      applyMountainCollapsed(!mountainState.collapsed, true);
    });
  }
  document.addEventListener("visibilitychange", () => {
    if (!document.hidden && !mountainState.collapsed) {
      startMountainLoop();
    }
  });
  window.addEventListener("resize", () => {
    if (els.mountainScene && !mountainState.collapsed) {
      els.mountainScene.innerHTML = renderMountainSceneSvg();
    }
  });
  if (typeof ResizeObserver !== "undefined" && els.mountainScene) {
    const ro = new ResizeObserver(() => {
      if (!mountainState.collapsed && els.mountainScene) {
        els.mountainScene.innerHTML = renderMountainSceneSvg();
      }
    });
    ro.observe(els.mountainScene);
  }
  updateMountainClimber();
}
