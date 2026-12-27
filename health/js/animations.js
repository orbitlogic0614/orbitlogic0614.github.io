// ============================================================
// animations.js — ケアツール体操・筋トレ・チベット体操・骨盤底筋
// 見やすい3トーン人物イラスト風・リアルタイム動作ガイド付きSVGアニメーション
// ============================================================
"use strict";

const EXERCISE_ANIM_META = {
  // Posture Reset (6)
  chest_open:       { label: "胸開き＆肩甲骨寄せ（W字）",       tip: "吸って胸を開き、肩甲骨を下げて脱力" },
  chin_tuck:        { label: "あご引き（チンタック）",          tip: "耳の穴を肩の真上へ・水平に軽く引く" },
  pelvis_diaphragm: { label: "坐骨で骨盤立て＋横隔膜呼吸",      tip: "坐骨で座り、長く息を吐く" },
  cat_cow:          { label: "キャット＆カウ（背骨ゆらし）",     tip: "吐いて丸め、吸って胸を開く" },
  neck_release:     { label: "首の付け根ほぐし",                tip: "指の腹に頭を軽く預けてゆるめる" },
  seat_drawin:      { label: "座位ドローイン（骨盤支え体幹）",   tip: "骨盤を立て、吐きながらお腹を薄くへこます" },

  // Pelvic Floor & Hip Stretches (5)
  figure4_r:        { label: "4の字ストレッチ（右殿部）",       tip: "右足首を左膝へ乗せ、背筋を伸ばして前傾" },
  figure4_l:        { label: "4の字ストレッチ（左殿部）",       tip: "左足首を右膝へ乗せ、背筋を伸ばして前傾" },
  child_pose:       { label: "チャイルドポーズ＋腹式呼吸",       tip: "吸う息で骨盤の底がふわっと広がるイメージ" },
  hip_flexor_r:     { label: "腸腰筋ストレッチ（右股関節）",     tip: "背筋を伸ばし、骨盤をゆっくり前へスライド" },
  hip_flexor_l:     { label: "腸腰筋ストレッチ（左股関節）",     tip: "背筋を伸ばし、骨盤をゆっくり前へスライド" },

  // Seated Full-Body (Neck, Shoulder, Back, Glute, Leg) Stretches (16)
  seat_neck_side_r:  { label: "首の横伸ばし（右側）",              tip: "頭を左へやさしく傾け、右肩を下げて首筋を伸ばす" },
  seat_neck_side_l:  { label: "首の横伸ばし（左側）",              tip: "頭を右へやさしく傾け、左肩を下げて首筋を伸ばす" },
  seat_shoulder_open:{ label: "座位・肩甲骨回し＆胸開き",           tip: "指先を肩に添え、肘で大きく後ろ回しして胸を開く" },
  seat_side_bend:    { label: "座位・体側＆腰のび（左右交互）",     tip: "片手を頭上へ伸ばし、吐きながら反対側へやさしく倒す" },
  seat_spine_twist:  { label: "座位・やさしい腰ねじり（左右交互）", tip: "坐骨を立てて背筋を伸ばし、胸からゆっくり左右へひねる" },
  seat_weight_shift: { label: "坐骨ゆらし＆左右体重シフト",         tip: "左右の坐骨へ交互に体重を移し、片側ずつ圧迫を抜く" },
  seat_pelvic_tilt:  { label: "座位ペルビックチルト（腰・骨盤ゆらし）", tip: "吐いて骨盤を丸め、吸って坐骨をまっすぐ立てる" },
  seat_fig4_r:       { label: "座位4の字ストレッチ（右・梨状筋）",  tip: "右足首を左膝へ乗せ、背筋を伸ばして股関節から前傾" },
  seat_fig4_l:       { label: "座位4の字ストレッチ（左・梨状筋）",  tip: "左足首を右膝へ乗せ、背筋を伸ばして股関節から前傾" },
  seat_knee_hug_r:   { label: "座位ななめ膝抱え（右・大殿筋）",     tip: "右膝を抱え、左肩の方向へ斜めにじんわり引き寄せる" },
  seat_knee_hug_l:   { label: "座位ななめ膝抱え（左・大殿筋）",     tip: "左膝を抱え、右肩の方向へ斜めにじんわり引き寄せる" },
  seat_ham_r:        { label: "座位ハムストリングス伸ばし（右）",   tip: "右かかとを床へ出し、背筋を伸ばして股関節から前傾" },
  seat_ham_l:        { label: "座位ハムストリングス伸ばし（左）",   tip: "左かかとを床へ出し、背筋を伸ばして股関節から前傾" },
  seat_glute_squeeze:{ label: "座位グルートスクイーズ（大殿筋活性）", tip: "坐骨で座りお尻を5秒ぎゅっと締めて→5秒完全に脱力" },
  seat_hip_abduct:   { label: "座位ヒップアブダクション（中殿筋）", tip: "膝の外に手を当て、外へ開く力と5秒押し合い→脱力" },
  seat_ankle_pump:   { label: "座位・ふくらはぎ＆足首ポンプ",       tip: "かかとの上げ下げ＆つま先上げで足の血流を流す" },

  // Autonomic Workout (10)
  pushup:           { label: "腕立て伏せ（ひざつきOK）",        tip: "下ろして吸い、押して吐く" },
  plank:            { label: "プランク",                        tip: "頭〜かかと一直線・呼吸を続ける" },
  back_ext:         { label: "背筋（バックエクステンション）",   tip: "首を長く保ち胸を軽く浮かせる" },
  achilles_r:       { label: "アキレス腱伸ばし（右脚）",        tip: "右かかとを床につけ心地よく伸ばす" },
  achilles_l:       { label: "アキレス腱伸ばし（左脚）",        tip: "左かかとを床につけ心地よく伸ばす" },
  single_leg_r:     { label: "体幹片足立ち（右足立ち）",        tip: "右足でまっすぐ立ちおへそを引き上げる" },
  single_leg_l:     { label: "体幹片足立ち（左足立ち）",        tip: "左足でまっすぐ立ちおへそを引き上げる" },
  squat:            { label: "スクワット",                      tip: "お尻を後ろへ引き、吐いて立つ" },
  shoulder_roll:    { label: "肩回し（肩甲骨から）",            tip: "肘で大きな円を描くように回す" },
  neck_roll:        { label: "首回し（ゆっくり）",              tip: "肩の力を抜いて痛みのない範囲で" },
  overhead_stretch: { label: "手を上げて背伸び",                tip: "吸いながら伸び、吐いてストンと脱力" },
  neck_train:       { label: "首トレ＆ストレッチ",              tip: "お尻に手を添え肩を下げて上を向く" },

  // Tabata HIIT (5)
  tabata_dash:      { label: "その場もも上げ全力ダッシュ",      tip: "腕を大きく振り、太ももを高く上げてその場で全力ダッシュ" },
  tabata_knee:      { label: "ハイニー（その場もも上げ）",      tip: "腕を振り、背筋を伸ばして太ももを高くテンポよく上げる" },
  tabata_climber:   { label: "マウンテンクライマー",            tip: "プランク姿勢で左右の膝をテンポよく胸へ引き寄せる" },
  tabata_jack:      { label: "ジャンピングジャック",            tip: "手足をリズムよく開閉（低衝撃なら片足ステップでOK）" },
  tabata_burpee:    { label: "簡易バーピー（ジャンプ任意）",    tip: "しゃがむ→足を後ろへ→戻して立つ（背伸びでもOK）" },

  // IBS & Full-Body Flexibility Stretches (10)
  ibs_gas_hug:       { label: "ガス抜き抱え（右→左→両膝）",     tip: "仰向けで右膝→左膝→両膝の順に胸へやさしく抱える" },
  ibs_twist:         { label: "仰向けワニのポーズ（腸ひねり）",   tip: "吐く息で両膝をゆっくり左右へ倒し、お腹と腰をゆるめる" },
  ibs_cat_cow:       { label: "キャット＆カウ（背骨波打ち）",     tip: "吸って胸を開き、吐いておへそを覗き込むように丸める" },
  ibs_shoulder_open: { label: "肩・胸ひらき（糸通しストレッチ）", tip: "四つん這いから片腕を胸の下へ通し、肩と胸郭をほぐす" },
  ibs_happy_baby:    { label: "ハッピーベイビー（股関節ゆるめ）", tip: "仰向けで両膝を大きく開き、股関節と骨盤底を脱力" },
  ibs_quad_hip:      { label: "腸腰筋＆前もも伸ばし（ローランジ）", tip: "片膝立ちで骨盤を前へスライドし、股関節前と前ももを伸ばす" },
  ibs_hamstring:     { label: "太もも裏（ハムストリングス）伸ばし", tip: "片脚を前へ伸ばし、背筋を保ったまま股関節から前傾" },
  ibs_achilles:      { label: "アキレス腱＆ふくらはぎ伸ばし",     tip: "後ろ脚のかかとを床につけ、ふくらはぎとアキレス腱を伸ばす" },
  ibs_prone_roll:    { label: "うつ伏せゴロゴロ（重力ガス抜き）", tip: "うつ伏せで力を抜き、腰を左右へゆっくりゆらゆら揺らす" },
  ibs_butterfly:     { label: "仰向けバタフライ＋長い吐く息",     tip: "足裏を合わせて膝を開き、おへそに手を当てて長く吐く" },

  // General Full-Body Stretches (additional 2)
  std_arm_cross:     { label: "腕クロス・肩うら伸ばし",           tip: "片腕を胸の前へ伸ばし、反対の腕で抱えて肩うらを伸ばす" },
  std_straddle:      { label: "開脚ストレッチ（内もも・股関節）",  tip: "両脚を無理なく開き、背筋を伸ばして前へじんわり前傾" },

  // Tibetan Rites (5)
  tibet_1:          { label: "第1の儀式（右回りの回転）",        tip: "両腕を広げて時計回りにゆっくり" },
  tibet_2:          { label: "第2の儀式（仰向け脚上げ）",        tip: "吸って頭と脚を上げ、吐いて下ろす" },
  tibet_3:          { label: "第3の儀式（膝立ち反らし）",        tip: "吸って胸を開き、吐いてあごを引く" },
  tibet_4:          { label: "第4の儀式（テーブルのポーズ）",    tip: "吸ってお尻を上げ、吐いて戻す" },
  tibet_5:          { label: "第5の儀式（上向き犬 ⇔ 下向き犬）", tip: "吸って上向き犬、吐いて下向き犬" },

  // Pelvic Floor
  pelvic_floor:     { label: "骨盤底筋リラックス＆コントロール", tip: "吸ってゆるめ → 5秒締め → 10秒完全脱力" },

  // Rest
  rest_relax:       { label: "ひと呼吸・リラックス待機",        tip: "肩の力を抜いて次の種目へ準備" }
};

// --- Math helpers ---
function exLerp(a, b, t) {
  return a + (b - a) * t;
}

function exLerpPt(p1, p2, t) {
  return [p1[0] + (p2[0] - p1[0]) * t, p1[1] + (p2[1] - p1[1]) * t];
}

function exEase(t) {
  return 0.5 - 0.5 * Math.cos(Math.PI * Math.max(0, Math.min(1, t)));
}

function exPingPong(elapsedSec, periodSec, holdRatio = 0.17) {
  const u = (((elapsedSec % periodSec) + periodSec) % periodSec) / periodSec;
  const move = (1 - holdRatio * 2) / 2;
  if (u < holdRatio) return 0;
  if (u < holdRatio + move) return exEase((u - holdRatio) / move);
  if (u < holdRatio * 2 + move) return 1;
  return 1 - exEase((u - holdRatio * 2 - move) / move);
}

function exRotPt(origin, pt, deg) {
  const rad = (deg * Math.PI) / 180;
  const dx = pt[0] - origin[0];
  const dy = pt[1] - origin[1];
  const c = Math.cos(rad);
  const s = Math.sin(rad);
  return [origin[0] + dx * c - dy * s, origin[1] + dx * s + dy * c];
}

function exPtStr(pt) {
  return `${pt[0].toFixed(1)} ${pt[1].toFixed(1)}`;
}

function exPolyPath(pts) {
  if (!pts || pts.length < 2) return "";
  let d = `M ${exPtStr(pts[0])}`;
  for (let i = 1; i < pts.length; i++) {
    d += ` L ${exPtStr(pts[i])}`;
  }
  return d;
}

function exCurvePath(p0, ctrl, p1) {
  return `M ${exPtStr(p0)} Q ${exPtStr(ctrl)} ${exPtStr(p1)}`;
}

function exInterpPose(poseA, poseB, t) {
  const out = {};
  for (const key of Object.keys(poseA)) {
    const a = poseA[key];
    const b = poseB[key];
    if (Array.isArray(a) && Array.isArray(b)) {
      if (typeof a[0] === "number") {
        out[key] = exLerpPt(a, b, t);
      } else {
        out[key] = a.map((pt, i) => exLerpPt(pt, b[i], t));
      }
    } else if (typeof a === "number" && typeof b === "number") {
      out[key] = exLerp(a, b, t);
    } else {
      out[key] = a;
    }
  }
  return out;
}

// --- Pose Evaluator for all 22 animations ---
function computeExerciseFrame(animId, elapsedSec, state, phase, phaseBlend) {
  switch (animId) {
    // ========================================================
    // 1. POSTURE RESET (5)
    // ========================================================
    case "chest_open": {
      const k = exPingPong(elapsedSec, 4.0, 0.18);
      const shL = [97, 58];
      const shR = [123, 58];
      // Rotate W-arms smoothly outward around shoulders to preserve exact arm length
      const elL = exRotPt(shL, [80, 74], k * 14);
      const haL = exRotPt(shL, [81, 52], k * 24);
      const elR = exRotPt(shR, [140, 74], -k * 14);
      const haR = exRotPt(shR, [139, 52], -k * 24);
      return {
        head: [110, exLerp(35, 33, k)], headR: 12,
        spine: [[110, 96], [110, 76], [110, exLerp(56, 54, k)]],
        torsoWidth: exLerp(26, 29, k),
        legL: [[101, 96], [96, 118]],
        legR: [[119, 96], [124, 118]],
        armL: [shL, elL, haL],
        armR: [shR, elR, haR],
        frontView: true,
        chair: "M 72 118 L 148 118",
        ring: { cx: 110, cy: 66, r: exLerp(10, 21, k), opacity: exLerp(0.16, 0.55, k) },
        arrow: k > 0.35 ? "M 56 64 L 46 64 M 50 60 L 46 64 L 50 68 M 164 64 L 174 64 M 170 60 L 174 64 L 170 68" : "",
        motionCue: k > 0.5 ? "吸う：胸を開いて肩甲骨を寄せる" : "吐く：肩の力をストンと抜く"
      };
    }

    case "chin_tuck": {
      const k = exPingPong(elapsedSec, 3.8, 0.2);
      const forward = {
        head: [120, 41], headR: 12.5,
        spine: [[100, 116], [102, 88], [105, 62]],
        armL: [[105, 67], [103, 92], [109, 112]]
      };
      const tucked = {
        head: [108, 37], headR: 12.5,
        spine: [[100, 116], [102, 88], [104, 61]],
        armL: [[104, 67], [103, 92], [108, 112]]
      };
      const p = exInterpPose(forward, tucked, k);
      return {
        ...p,
        facing: 1,
        guideLine: [104, 18, 104, 118],
        arrow: k > 0.28 ? "M 146 39 L 132 39 M 137 35 L 132 39 L 137 43" : "",
        motionCue: k > 0.5 ? "水平にあごを後ろへ引いてキープ" : "力を抜いて元の位置へ"
      };
    }

    case "pelvis_diaphragm": {
      const k = exPingPong(elapsedSec, 4.4, 0.18);
      const slouch = {
        head: [115, 42], headR: 11.5,
        spine: [[98, 90], [95, 72], [106, 56]],
        legL: [[98, 90], [130, 90], [134, 118]],
        armL: [[106, 60], [114, 74], [109, 80]]
      };
      const upright = {
        head: [103, 33], headR: 11.5,
        spine: [[98, 90], [101, 71], [102, 52]],
        legL: [[98, 90], [130, 90], [134, 118]],
        armL: [[102, 57], [115, 69], [109, 75]]
      };
      const p = exInterpPose(slouch, upright, k);
      return {
        ...p,
        facing: 1,
        floor: true,
        footL: [[134, 118], [142, 118]],
        chair: "M 72 92 L 116 92 M 78 92 L 78 120 M 112 92 L 112 120 M 72 50 L 72 92",
        ring: { cx: 112, cy: 73, r: exLerp(6, 14, k), opacity: exLerp(0.18, 0.55, k) },
        motionCue: k > 0.5 ? "坐骨で骨盤を立て、長く息を吐く" : "楽に座って息を吸い込む"
      };
    }

    case "cat_cow": {
      const k = exPingPong(elapsedSec, 4.4, 0.16);
      const shoulder = [140, 74];
      const cat = {
        spine: [[76, 78], [109, 54], shoulder],
        armL: [shoulder, [142, 96], [142, 117]],
        armR: [[136, 76], [137, 96], [137, 117]],
        legL: [[76, 78], [75, 116], [54, 117]],
        legR: [[80, 79], [80, 116], [60, 117]]
      };
      const cow = {
        spine: [[76, 78], [109, 92], shoulder],
        armL: [shoulder, [142, 96], [142, 117]],
        armR: [[136, 76], [137, 96], [137, 117]],
        legL: [[76, 78], [75, 116], [54, 117]],
        legR: [[80, 79], [80, 116], [60, 117]]
      };
      const p = exInterpPose(cat, cow, k);
      // Pivot head around shoulder at constant neck length
      const head = exRotPt(shoulder, [158, 74], exLerp(28, -32, k));
      return {
        ...p,
        head,
        headR: 10.5,
        facing: 1,
        mat: true,
        arrow: k > 0.5 ? "M 109 94 L 109 105 M 105 101 L 109 105 L 113 101" : "M 109 50 L 109 39 M 105 43 L 109 39 L 113 43",
        motionCue: k > 0.5 ? "吸う：胸を開いて背中をやさしく反らす" : "吐く：おへそをのぞき込み背中を丸める"
      };
    }

    case "neck_release": {
      const k = exPingPong(elapsedSec, 4.2, 0.22);
      const neutral = {
        head: [112, 38], headR: 12,
        spine: [[100, 116], [102, 88], [105, 60]],
        armL: [[105, 65], [85, 62], [99, 47]]
      };
      const lean = {
        head: [106, 36], headR: 12,
        spine: [[100, 116], [102, 88], [104, 60]],
        armL: [[104, 65], [84, 61], [95, 46]]
      };
      const p = exInterpPose(neutral, lean, k);
      return {
        ...p,
        facing: 1,
        ring: { cx: 96, cy: 47, r: exLerp(6, 14, k), opacity: exLerp(0.18, 0.55, k) },
        motionCue: k > 0.5 ? "指の腹に頭を軽く預けてゆるめる" : "首の力を抜いてひと呼吸"
      };
    }

    case "seat_drawin": {
      const k = exPingPong(elapsedSec, 5.2, 0.22);
      const inhale = {
        head: [102, 33], headR: 11.5,
        spine: [[99, 89], [101, 70], [102, 52]],
        legL: [[99, 89], [131, 89], [135, 118]],
        armL: [[102, 57], [116, 70], [113, 79]]
      };
      const drawin = {
        head: [102, 32], headR: 11.5,
        spine: [[99, 89], [99, 70], [102, 51]],
        legL: [[99, 89], [131, 89], [135, 118]],
        armL: [[102, 57], [113, 70], [108, 79]]
      };
      const p = exInterpPose(inhale, drawin, k);
      return {
        ...p,
        facing: 1,
        floor: true,
        footL: [[135, 118], [143, 118]],
        chair: "M 72 92 L 118 92 M 78 92 L 78 120 M 113 92 L 113 120 M 72 50 L 72 92",
        guideLine: [102, 18, 102, 92],
        ring: { cx: 108, cy: 78, r: exLerp(14, 7.5, k), opacity: exLerp(0.24, 0.56, k) },
        arrow: k > 0.35 ? "M 124 78 L 114 78 M 118 74 L 114 78 L 118 82" : "",
        motionCue: k > 0.5 ? "吐く：おへそを背骨へ薄く引き込みキープ" : "吸う：骨盤を立てたままお腹をゆるめる"
      };
    }

    // ========================================================
    // 1b. PELVIC FLOOR & HIP STRETCHES (5) + SEATED GLUTE (10)
    // ========================================================
    case "figure4_r":
    case "figure4_l":
    case "seat_fig4_r":
    case "seat_fig4_l": {
      const isRight = animId === "figure4_r" || animId === "seat_fig4_r";
      const k = exPingPong(elapsedSec, 5.0, 0.24);
      const upright = {
        head: [102, 33], headR: 11.5,
        spine: [[98, 89], [100, 70], [102, 52]],
        legR: [[98, 89], [132, 89], [135, 118]],
        legL: [[98, 89], [116, 84], [131, 88]],
        armL: [[102, 57], [116, 73], [126, 84]]
      };
      const lean = {
        head: [120, 41], headR: 11.5,
        spine: [[98, 89], [108, 72], [116, 57]],
        legR: [[98, 89], [132, 89], [135, 118]],
        legL: [[98, 89], [116, 84], [131, 88]],
        armL: [[116, 61], [124, 75], [131, 85]]
      };
      const p = exInterpPose(upright, lean, k);
      return {
        ...p,
        facing: 1,
        floor: true,
        footR: [[135, 118], [143, 118]],
        chair: "M 72 92 L 118 92 M 78 92 L 78 120 M 113 92 L 113 120 M 72 50 L 72 92",
        pelvicGlow: { cx: 100, cy: 90, rx: exLerp(12, 18, k), ry: exLerp(6, 9, k), color: "primary" },
        arrow: k > 0.3 ? "M 122 33 L 134 39 M 129 33 L 134 39 L 127 41" : "",
        sideBadge: isRight ? "右" : "左",
        motionCue: k > 0.5
          ? `吐く：背筋を伸ばして前傾（${isRight ? "右" : "左"}殿部をじんわり伸ばす）`
          : "吸う：坐骨で座り直し呼吸を整える"
      };
    }

    case "child_pose": {
      const k = exPingPong(elapsedSec, 5.4, 0.2);
      const hip = [72, 102];
      const sh = [122, exLerp(97, 94, k)];
      return {
        head: [137, exLerp(106, 104, k)], headR: 10.5,
        spine: [hip, [96, exLerp(94, 89, k)], sh],
        legL: [hip, [92, 115], [56, 116]],
        legR: [[75, 103], [96, 115], [62, 116]],
        armL: [sh, [145, 114], [170, 115]],
        armR: [[120, 99], [142, 114], [164, 115]],
        facing: 1,
        mat: true,
        ring: { cx: 98, cy: 93, r: exLerp(9, 17, k), opacity: exLerp(0.18, 0.48, k) },
        pelvicGlow: { cx: 70, cy: 103, rx: exLerp(11, 17, k), ry: exLerp(5, 8, k), color: "primary" },
        motionCue: k > 0.5 ? "吸う：お腹と骨盤の底がふわっと広がるイメージ" : "吐く：肩とお尻の力をすべて床へ預ける"
      };
    }

    case "hip_flexor_r":
    case "hip_flexor_l": {
      const isRight = animId === "hip_flexor_r";
      const k = exPingPong(elapsedSec, 4.8, 0.22);
      const start = {
        head: [106, 36], headR: 11,
        spine: [[104, 88], [105, 70], [106, 53]],
        legL: [[104, 88], [134, 88], [136, 116]],
        legR: [[104, 88], [94, 115], [64, 116]],
        armL: [[106, 58], [100, 74], [106, 86]]
      };
      const glide = {
        head: [118, 38], headR: 11,
        spine: [[116, 90], [117, 72], [118, 55]],
        legL: [[116, 90], [142, 88], [136, 116]],
        legR: [[116, 90], [94, 115], [64, 116]],
        armL: [[118, 60], [112, 76], [118, 88]]
      };
      const p = exInterpPose(start, glide, k);
      return {
        ...p,
        facing: 1,
        mat: true,
        footL: [[136, 116], [145, 116]],
        ring: { cx: exLerp(103, 111, k), cy: 96, r: exLerp(7, 14, k), opacity: exLerp(0.18, 0.52, k) },
        arrow: k > 0.3 ? "M 128 74 L 140 74 M 136 70 L 140 74 L 136 78" : "",
        sideBadge: isRight ? "右" : "左",
        motionCue: k > 0.5
          ? `吐く：骨盤を前へスライド（${isRight ? "右" : "左"}股関節の前側を伸ばす）`
          : "吸う：腰を反らさず背筋をまっすぐ保つ"
      };
    }

    case "seat_neck_side_r":
    case "seat_neck_side_l": {
      const isRight = animId === "seat_neck_side_r";
      const dir = isRight ? -1 : 1; // stretch right side => tilt head left (-x)
      const k = exPingPong(elapsedSec, 4.8, 0.24);
      const hx = 110 + dir * exLerp(0, 10, k);
      const hy = 31 + exLerp(0, 3, k);
      const handToHead = isRight
        ? [[102, 56], [85, 42], [hx - 5, hy - 7]]
        : [[118, 56], [135, 42], [hx + 5, hy - 7]];
      const handAnchor = isRight
        ? [[118, 56], [126, 75], [124, 91]]
        : [[102, 56], [94, 75], [96, 91]];
      return {
        head: [hx, hy], headR: 11.5,
        torsoWidth: 22,
        spine: [[110, 88], [110, 69], [110, 50]],
        legL: [[102, 88], [95, 92], [94, 118]],
        legR: [[118, 88], [125, 92], [126, 118]],
        armL: isRight ? handToHead : handAnchor,
        armR: isRight ? handAnchor : handToHead,
        frontView: true,
        floor: true,
        chair: "M 82 92 L 138 92 M 86 92 L 86 120 M 134 92 L 134 120 M 84 52 L 136 52 M 84 52 L 84 92 M 136 52 L 136 92",
        ring: { cx: isRight ? 116 : 104, cy: 46, r: exLerp(6, 12, k), opacity: exLerp(0.18, 0.5, k) },
        sideBadge: isRight ? "右" : "左",
        motionCue: k > 0.5
          ? `吐く：${isRight ? "右" : "左"}の首筋をやさしく伸ばす（反対の肩を下げる）`
          : "吸う：肩の力を抜いてゆっくり中心へ戻す"
      };
    }

    case "seat_shoulder_open": {
      const a = (((elapsedSec % 3.6) + 3.6) % 3.6) / 3.6 * Math.PI * 2;
      const dx = Math.cos(a) * 11;
      const dy = Math.sin(a) * 9;
      return {
        head: [110, 31], headR: 11.5,
        torsoWidth: 22,
        spine: [[110, 88], [110, 69], [110, 50]],
        legL: [[102, 88], [95, 92], [94, 118]],
        legR: [[118, 88], [125, 92], [126, 118]],
        armL: [[99, 56], [83 + dx * 0.7, 56 + dy], [98, 54]],
        armR: [[121, 56], [137 - dx * 0.7, 56 + dy], [122, 54]],
        frontView: true,
        floor: true,
        chair: "M 82 92 L 138 92 M 86 92 L 86 120 M 134 92 L 134 120 M 84 52 L 136 52 M 84 52 L 84 92 M 136 52 L 136 92",
        ring: { cx: 110, cy: 56, r: 14 + Math.sin(a) * 3, opacity: 0.28 },
        motionCue: dy < 0 ? "吸う：肘を上から後ろへ大きく回して胸を開く" : "吐く：肩甲骨を下げながらストンと脱力"
      };
    }

    case "seat_side_bend": {
      const k = exPingPong(elapsedSec, 5.2, 0.16);
      const bend = exLerp(-1, 1, k); // -1 lean left (stretch right), +1 lean right (stretch left)
      const tilt = bend * 14;
      const topX = 110 + tilt;
      const topY = 50 + Math.abs(bend) * 4;
      const armL = bend > 0
        ? [[topX - 8, topY + 5], [topX - 6, 30], [topX + 10, 22]]
        : [[topX - 8, topY + 5], [96, 74], [96, 90]];
      const armR = bend < 0
        ? [[topX + 8, topY + 5], [topX + 6, 30], [topX - 10, 22]]
        : [[topX + 8, topY + 5], [124, 74], [124, 90]];
      return {
        head: [topX + bend * 4, 31 + Math.abs(bend) * 4], headR: 11,
        spine: [[110, 88], [110 + tilt * 0.45, 69], [topX, topY]],
        legL: [[102, 88], [95, 92], [94, 118]],
        legR: [[118, 88], [125, 92], [126, 118]],
        armL,
        armR,
        frontView: true,
        floor: true,
        chair: "M 82 92 L 138 92 M 86 92 L 86 120 M 134 92 L 134 120 M 84 52 L 136 52 M 84 52 L 84 92 M 136 52 L 136 92",
        ring: { cx: bend > 0 ? 98 : 122, cy: 66, r: 12, opacity: 0.34 },
        motionCue: bend > 0 ? "吐く：左わき腹〜腰を気持ちよく伸ばす" : "吐く：右わき腹〜腰を気持ちよく伸ばす"
      };
    }

    case "seat_spine_twist": {
      const k = exPingPong(elapsedSec, 5.2, 0.16);
      const tw = exLerp(-1, 1, k);
      return {
        head: [110 + tw * 5, 31], headR: 11.5,
        torsoWidth: 21 - Math.abs(tw) * 3,
        spine: [[110, 88], [110 + tw * 2, 69], [110 + tw * 4, 50]],
        legL: [[102, 88], [95, 92], [94, 118]],
        legR: [[118, 88], [125, 92], [126, 118]],
        armL: [[100 + tw * 4, 56], [98 + tw * 10, 74], [110 + tw * 14, 88]],
        armR: [[120 + tw * 4, 56], [122 + tw * 10, 74], [124 + tw * 8, 84]],
        frontView: true,
        floor: true,
        chair: "M 82 92 L 138 92 M 86 92 L 86 120 M 134 92 L 134 120 M 84 52 L 136 52 M 84 52 L 84 92 M 136 52 L 136 92",
        ring: { cx: 110, cy: 70, r: 13, opacity: 0.3 },
        arrow: tw > 0
          ? "M 122 44 Q 134 52 124 62"
          : "M 98 44 Q 86 52 96 62",
        motionCue: tw > 0 ? "吐く：坐骨を立てて右へゆっくり胸からひねる" : "吐く：坐骨を立てて左へゆっくり胸からひねる"
      };
    }

    case "seat_ankle_pump": {
      const k = exPingPong(elapsedSec, 2.8, 0.14);
      const heelLift = exLerp(0, -8, k);
      const toeLift = exLerp(-5, 0, k);
      return {
        head: [102, 33], headR: 11.5,
        spine: [[98, 89], [100, 70], [102, 52]],
        legL: [[98, 89], [132, 89 + heelLift * 0.5], [135, 117 + heelLift]],
        armL: [[102, 57], [113, 73], [122, 86]],
        facing: 1,
        floor: true,
        footL: [[135, 117 + heelLift], [146, 117 + toeLift]],
        chair: "M 72 92 L 118 92 M 78 92 L 78 120 M 113 92 L 113 120 M 72 50 L 72 92",
        ring: { cx: 138, cy: 111, r: exLerp(8, 14, k), opacity: exLerp(0.22, 0.52, k) },
        arrow: k > 0.5
          ? "M 152 118 L 152 104 M 148 109 L 152 104 L 156 109"
          : "M 152 104 L 152 118 M 148 113 L 152 118 L 156 113",
        motionCue: k > 0.5 ? "かかとを高く上げてふくらはぎをキュッと収縮" : "かかとを下ろし、つま先を上げてすね・足首を伸ばす"
      };
    }

    case "seat_weight_shift": {
      const k = exPingPong(elapsedSec, 4.4, 0.16);
      const shiftX = exLerp(-10, 10, k);
      const liftR = k > 0.5 ? (k - 0.5) * 6 : 0;
      const liftL = k < 0.5 ? (0.5 - k) * 6 : 0;
      return {
        head: [110 + shiftX * 0.75, 31], headR: 11.5,
        torsoWidth: 22,
        spine: [[110 + shiftX * 0.3, 88], [110 + shiftX * 0.55, 69], [110 + shiftX * 0.7, 50]],
        legL: [[102 + shiftX * 0.25, 88 - liftL], [95, 92], [93, 118]],
        legR: [[118 + shiftX * 0.25, 88 - liftR], [125, 92], [127, 118]],
        armL: [[100 + shiftX * 0.6, 56], [91 + shiftX * 0.35, 73], [96, 87]],
        armR: [[120 + shiftX * 0.6, 56], [129 + shiftX * 0.35, 73], [124, 87]],
        frontView: true,
        floor: true,
        chair: "M 82 92 L 138 92 M 86 92 L 86 120 M 134 92 L 134 120 M 84 52 L 136 52 M 84 52 L 84 92 M 136 52 L 136 92",
        pelvicGlow: { cx: 110 + shiftX * 0.9, cy: 90, rx: 14, ry: 7, color: "primary" },
        arrow: k > 0.5
          ? "M 122 30 L 136 30 M 131 26 L 136 30 L 131 34"
          : "M 98 30 L 84 30 M 89 26 L 84 30 L 89 34",
        motionCue: k > 0.5 ? "左の坐骨へゆっくり体重シフト（右側を除圧）" : "右の坐骨へゆっくり体重シフト（左側を除圧）"
      };
    }

    case "seat_pelvic_tilt": {
      const k = exPingPong(elapsedSec, 4.8, 0.18);
      const tuck = {
        head: [108, 36], headR: 11.5,
        spine: [[100, 89], [91, 71], [103, 53]],
        legL: [[100, 89], [132, 89], [135, 118]],
        armL: [[103, 59], [114, 74], [124, 86]]
      };
      const arch = {
        head: [103, 31], headR: 11.5,
        spine: [[97, 88], [104, 70], [103, 50]],
        legL: [[97, 88], [132, 89], [135, 118]],
        armL: [[103, 56], [112, 72], [123, 86]]
      };
      const p = exInterpPose(tuck, arch, k);
      return {
        ...p,
        facing: 1,
        floor: true,
        footL: [[135, 118], [143, 118]],
        chair: "M 72 92 L 118 92 M 78 92 L 78 120 M 113 92 L 113 120 M 72 50 L 72 92",
        pelvicGlow: { cx: 99, cy: 89, rx: exLerp(12, 17, k), ry: exLerp(6, 8.5, k), color: "primary" },
        arrow: k > 0.5
          ? "M 106 80 Q 112 86 105 93"
          : "M 92 92 Q 86 85 93 78",
        motionCue: k > 0.5 ? "吸う：坐骨を立てて骨盤を軽く前傾・胸を開く" : "吐く：尾てい骨を丸めて骨盤を後傾・腰をゆるめる"
      };
    }

    case "seat_knee_hug_r":
    case "seat_knee_hug_l": {
      const isRight = animId === "seat_knee_hug_r";
      const k = exPingPong(elapsedSec, 4.8, 0.22);
      const start = {
        head: [102, 33], headR: 11.5,
        spine: [[98, 89], [100, 70], [102, 52]],
        legR: [[98, 89], [132, 89], [135, 118]],
        legL: [[98, 89], [124, 76], [128, 102]],
        armL: [[102, 57], [116, 70], [124, 76]]
      };
      const hug = {
        head: [104, 34], headR: 11.5,
        spine: [[98, 89], [100, 70], [102, 52]],
        legR: [[98, 89], [132, 89], [135, 118]],
        legL: [[98, 89], [114, 64], [118, 88]],
        armL: [[102, 57], [110, 66], [116, 65]]
      };
      const p = exInterpPose(start, hug, k);
      return {
        ...p,
        facing: 1,
        floor: true,
        footR: [[135, 118], [143, 118]],
        chair: "M 72 92 L 118 92 M 78 92 L 78 120 M 113 92 L 113 120 M 72 50 L 72 92",
        pelvicGlow: { cx: 99, cy: 90, rx: exLerp(12, 18, k), ry: exLerp(6, 9, k), color: "primary" },
        arrow: k > 0.3 ? "M 122 68 L 110 56 M 116 55 L 110 56 L 111 62" : "",
        sideBadge: isRight ? "右" : "左",
        motionCue: k > 0.5
          ? `吐く：${isRight ? "右" : "左"}膝を反対側の肩へ斜めに引き寄せる`
          : "吸う：背筋をまっすぐ保って肩の力を抜く"
      };
    }

    case "seat_ham_r":
    case "seat_ham_l": {
      const isRight = animId === "seat_ham_r";
      const k = exPingPong(elapsedSec, 5.0, 0.24);
      const upright = {
        head: [101, 33], headR: 11.5,
        spine: [[97, 89], [99, 70], [101, 52]],
        legR: [[97, 89], [126, 89], [129, 118]],
        legL: [[97, 89], [132, 102], [164, 117]],
        armL: [[101, 57], [113, 73], [122, 86]]
      };
      const hinge = {
        head: [122, 43], headR: 11.5,
        spine: [[97, 89], [108, 73], [118, 59]],
        legR: [[97, 89], [126, 89], [129, 118]],
        legL: [[97, 89], [132, 102], [164, 117]],
        armL: [[118, 63], [127, 79], [137, 94]]
      };
      const p = exInterpPose(upright, hinge, k);
      return {
        ...p,
        facing: 1,
        floor: true,
        footR: [[129, 118], [137, 118]],
        footL: [[164, 117], [167, 109]],
        chair: "M 70 92 L 114 92 M 76 92 L 76 120 M 109 92 L 109 120 M 70 50 L 70 92",
        ring: { cx: 126, cy: 100, r: exLerp(8, 15, k), opacity: exLerp(0.16, 0.48, k) },
        arrow: k > 0.3 ? "M 124 35 L 136 42 M 131 35 L 136 42 L 129 44" : "",
        sideBadge: isRight ? "右" : "左",
        motionCue: k > 0.5
          ? `吐く：つま先を立てて前傾（${isRight ? "右" : "左"}もも裏〜坐骨下を伸ばす）`
          : "吸う：背中を丸めず股関節からゆっくり戻す"
      };
    }

    case "seat_glute_squeeze": {
      const k = exPingPong(elapsedSec, 6.0, 0.3);
      const lift = exLerp(0, -4.5, k);
      return {
        head: [102, 32 + lift], headR: 11.5,
        spine: [[98, 88 + lift * 0.7], [100, 69 + lift * 0.85], [102, 51 + lift]],
        legL: [[98, 88 + lift * 0.7], [132, 89], [135, 118]],
        armL: [[102, 57 + lift], [112, 73 + lift * 0.5], [122, 86]],
        facing: 1,
        floor: true,
        footL: [[135, 118], [143, 118]],
        chair: "M 72 92 L 118 92 M 78 92 L 78 120 M 113 92 L 113 120 M 72 50 L 72 92",
        guideLine: [102, 16, 102, 92],
        pelvicGlow: { cx: 98, cy: 89 + lift * 0.5, rx: exLerp(11, 19, k), ry: exLerp(5.5, 9.5, k), color: k > 0.5 ? "warm" : "primary" },
        arrow: k > 0.4 ? "M 120 42 L 120 26 M 116 31 L 120 26 L 124 31" : "",
        motionCue: k > 0.5 ? "5秒締める：お尻をぎゅっと締め、身長が1cm伸びる意識" : "5秒脱力：ストンと力を抜いて血流を戻す"
      };
    }

    case "seat_hip_abduct": {
      const k = exPingPong(elapsedSec, 6.0, 0.3);
      const spread = exLerp(0, 5, k);
      return {
        head: [110, 31], headR: 11.5,
        torsoWidth: 22,
        spine: [[110, 88], [110, 69], [110, 50]],
        legL: [[102, 88], [93 - spread, 92], [92 - spread * 0.4, 118]],
        legR: [[118, 88], [127 + spread, 92], [128 + spread * 0.4, 118]],
        armL: [[100, 56], [88 - spread * 0.4, 74], [91 - spread, 90]],
        armR: [[120, 56], [132 + spread * 0.4, 74], [129 + spread, 90]],
        frontView: true,
        floor: true,
        chair: "M 82 92 L 138 92 M 86 92 L 86 120 M 134 92 L 134 120 M 84 52 L 136 52 M 84 52 L 84 92 M 136 52 L 136 92",
        pelvicGlow: { cx: 110, cy: 89, rx: exLerp(16, 24, k), ry: 7.5, color: k > 0.5 ? "warm" : "primary" },
        arrow: k > 0.4
          ? "M 86 92 L 73 92 M 78 88 L 73 92 L 78 96 M 134 92 L 147 92 M 142 88 L 147 92 L 142 96"
          : "",
        motionCue: k > 0.5 ? "5秒押し合う：膝を外へ開く力と両手で軽く押し合う（中殿筋活性）" : "5秒脱力：お尻の外側と股関節をふわっと緩める"
      };
    }

    // ========================================================
    // 2. AUTONOMIC WORKOUT (10)
    // ========================================================
    case "pushup": {
      const k = exPingPong(elapsedSec, 3.2, 0.14);
      const up = {
        head: [163, 66], headR: 10.5,
        spine: [[96, 98], [122, 87], [146, 76]],
        legL: [[96, 98], [76, 107], [56, 116]],
        legR: [[99, 99], [80, 107], [62, 116]],
        armL: [[146, 76], [145, 97], [148, 117]],
        armR: [[142, 78], [141, 98], [144, 117]]
      };
      const down = {
        head: [165, 92], headR: 10.5,
        spine: [[96, 108], [122, 103], [146, 98]],
        legL: [[96, 108], [76, 112], [56, 116]],
        legR: [[99, 108], [80, 112], [62, 116]],
        armL: [[146, 98], [129, 107], [148, 117]],
        armR: [[142, 99], [126, 107], [144, 117]]
      };
      const p = exInterpPose(up, down, k);
      return {
        ...p,
        facing: 1,
        mat: true,
        motionCue: k > 0.5 ? "吸う：ゆっくり胸を下ろす" : "吐く：床を押して体を戻す"
      };
    }

    case "plank": {
      const k = exPingPong(elapsedSec, 3.8, 0.15);
      const lift = exLerp(0, -2.5, k);
      return {
        head: [164, 78 + lift], headR: 10.5,
        spine: [[96, 100 + lift], [122, 93 + lift], [146, 86 + lift]],
        legL: [[96, 100 + lift], [74, 108 + lift * 0.5], [54, 116]],
        legR: [[99, 101 + lift], [79, 109 + lift * 0.5], [60, 116]],
        armL: [[146, 86 + lift], [143, 116], [164, 116]],
        facing: 1,
        mat: true,
        guideLine: [50, 91, 174, 73],
        ring: { cx: 118, cy: 95 + lift, r: exLerp(8, 13, k), opacity: exLerp(0.22, 0.5, k) },
        motionCue: k > 0.5 ? "体幹をまっすぐ保って吸う" : "腰を反らさず細く長く吐く"
      };
    }

    case "back_ext": {
      const k = exPingPong(elapsedSec, 3.8, 0.18);
      const flat = {
        head: [167, 108], headR: 10,
        spine: [[104, 113], [128, 113], [150, 111]],
        legL: [[104, 113], [76, 114], [48, 115]],
        armL: [[147, 111], [135, 107], [155, 107]]
      };
      const lifted = {
        head: [165, 86], headR: 10,
        spine: [[104, 113], [128, 109], [149, 95]],
        legL: [[104, 113], [76, 114], [48, 115]],
        armL: [[145, 97], [133, 95], [151, 91]]
      };
      const p = exInterpPose(flat, lifted, k);
      return {
        ...p,
        facing: 1,
        mat: true,
        arrow: k > 0.4 ? "M 176 74 L 176 62 M 172 66 L 176 62 L 180 66" : "",
        motionCue: k > 0.5 ? "吐く：首を長く保ち胸を少し浮かせる" : "吸う：ゆっくりうつ伏せへ戻す"
      };
    }

    case "achilles":
    case "achilles_r":
    case "achilles_l": {
      const isLeft = animId === "achilles_l";
      const k = exPingPong(elapsedSec, 4.0, 0.2);
      const start = {
        head: [119, 31], headR: 10.5,
        spine: [[104, 76], [109, 61], [114, 46]],
        legR: [[104, 76], [88, 97], [72, 118]],
        legL: [[104, 76], [129, 91], [138, 118]],
        armL: [[114, 52], [124, 72], [129, 86]]
      };
      const stretch = {
        head: [130, 33], headR: 10.5,
        spine: [[113, 78], [119, 63], [125, 48]],
        legR: [[113, 78], [92, 98], [72, 118]],
        legL: [[113, 78], [138, 92], [138, 118]],
        armL: [[124, 54], [133, 74], [137, 88]]
      };
      const p = exInterpPose(start, stretch, k);
      const mirPt = (pt) => [220 - pt[0], pt[1]];
      const mirArr = (arr) => arr.map(mirPt);
      const framePose = isLeft ? {
        head: mirPt(p.head),
        headR: p.headR,
        spine: mirArr(p.spine),
        legR: mirArr(p.legR),
        legL: mirArr(p.legL),
        armL: mirArr(p.armL)
      } : p;
      const sideLabel = isLeft ? "左" : "右";
      return {
        ...framePose,
        facing: isLeft ? -1 : 1,
        floor: true,
        footL: isLeft ? [[82, 118], [74, 118]] : [[138, 118], [146, 118]],
        footR: isLeft ? [[148, 118], [140, 118]] : [[72, 118], [80, 118]],
        ring: { cx: isLeft ? 139 : 81, cy: 106, r: exLerp(5, 12, k), opacity: exLerp(0.18, 0.55, k) },
        motionCue: k > 0.5 ? `${sideLabel}かかとを床につけ${sideLabel}ふくらはぎを伸ばす` : "少しゆるめて呼吸を整える"
      };
    }

    case "single_leg":
    case "single_leg_r":
    case "single_leg_l": {
      const isLeft = animId === "single_leg_l";
      const swayDeg = Math.sin(elapsedSec * 1.5) * 2.0;
      const pivot = isLeft ? [114, 118] : [106, 118];
      const base = isLeft ? {
        head: [112, 28],
        spine: [[112, 76], [112, 60], [112, 44]],
        legL: [[114, 76], [114, 97], [114, 118]],
        legR: [[107, 76], [88, 76], [88, 98]],
        armL: [[104, 48], [88, 54], [74, 58]],
        armR: [[120, 48], [136, 54], [150, 58]]
      } : {
        head: [108, 28],
        spine: [[108, 76], [108, 60], [108, 44]],
        legL: [[106, 76], [106, 97], [106, 118]],
        legR: [[113, 76], [132, 76], [132, 98]],
        armL: [[100, 48], [84, 54], [70, 58]],
        armR: [[116, 48], [132, 54], [146, 58]]
      };
      const sideLabel = isLeft ? "左足" : "右足";
      return {
        head: exRotPt(pivot, base.head, swayDeg),
        headR: 11,
        torsoWidth: 20,
        spine: base.spine.map((pt) => exRotPt(pivot, pt, swayDeg)),
        legL: base.legL.map((pt) => exRotPt(pivot, pt, swayDeg)),
        legR: base.legR.map((pt) => exRotPt(pivot, pt, swayDeg)),
        armL: base.armL.map((pt) => exRotPt(pivot, pt, swayDeg)),
        armR: base.armR.map((pt) => exRotPt(pivot, pt, swayDeg)),
        frontView: true,
        floor: true,
        ring: { cx: base.head[0], cy: 66, r: 8 + Math.abs(swayDeg) * 0.8, opacity: 0.38 },
        motionCue: `${sideLabel}でまっすぐ立ち、ゆったり呼吸しながらキープ`
      };
    }

    case "squat": {
      const k = exPingPong(elapsedSec, 3.4, 0.16);
      const stand = {
        head: [112, 23], headR: 10.5,
        spine: [[110, 70], [111, 54], [112, 39]],
        legL: [[110, 70], [112, 94], [112, 118]],
        legR: [[106, 70], [108, 94], [108, 118]]
      };
      const low = {
        head: [117, 48], headR: 10.5,
        spine: [[88, 91], [98, 77], [109, 63]],
        legL: [[88, 91], [118, 94], [112, 118]],
        legR: [[85, 91], [114, 94], [108, 118]]
      };
      const p = exInterpPose(stand, low, k);
      const sh = p.spine[2];
      const armAngle = exLerp(82, -4, k); // swings smoothly forward from down to horizontal
      const el = exRotPt(sh, [sh[0] + 17, sh[1]], armAngle);
      const ha = exRotPt(sh, [sh[0] + 34, sh[1]], armAngle);
      return {
        ...p,
        armL: [sh, el, ha],
        facing: 1,
        floor: true,
        footL: [[112, 118], [121, 118]],
        motionCue: k > 0.5 ? "吸う：お尻を後ろへ引くように下げる" : "吐く：ゆっくり立ち上がる"
      };
    }

    case "shoulder_roll": {
      const a = elapsedSec * 2.1;
      const shL = [96, 58];
      const shR = [124, 58];
      // Smooth circular elbow roll keeping upper arm & forearm length steady
      const swing = Math.sin(a) * 24;
      const depth = Math.cos(a) * 3;
      const elL = exRotPt(shL, [shL[0] - 19, shL[1] + depth], swing);
      const haL = [shL[0] - 3, shL[1] - 4 + depth * 0.6];
      const elR = exRotPt(shR, [shR[0] + 19, shR[1] + depth], -swing);
      const haR = [shR[0] + 3, shR[1] - 4 + depth * 0.6];
      return {
        head: [110, 34], headR: 12,
        torsoWidth: 28,
        spine: [[110, 108], [110, 82], [110, 56]],
        armL: [shL, elL, haL],
        armR: [shR, elR, haR],
        frontView: true,
        ring: { cx: 110, cy: 62, r: 24, opacity: 0.16 },
        motionCue: "肘で大きな円を描くように肩甲骨から回す"
      };
    }

    case "neck_roll": {
      // Gentle natural circular head roll maintaining consistent neck length (~19px)
      const a = elapsedSec * 1.45;
      const hx = 110 + Math.sin(a) * 6.5;
      const hy = 39 + (1 - Math.cos(a)) * 1.8;
      return {
        head: [hx, hy], headR: 12.5,
        torsoWidth: 30,
        spine: [[110, 114], [110, 86], [110, 58]],
        armL: [[95, 62], [85, 86], [83, 112]],
        armR: [[125, 62], [135, 86], [137, 112]],
        frontView: true,
        ring: { cx: 110, cy: 40, r: 17, opacity: 0.18 },
        motionCue: "肩の力を抜き、ゆっくり大きく首を回す"
      };
    }

    case "overhead_stretch": {
      const k = exPingPong(elapsedSec, 4.0, 0.2);
      // Sweep arms outward in a smooth natural arc (constant length!)
      const shY = exLerp(50, 46, k);
      const shL = [100, shY];
      const shR = [120, shY];
      const armDeg = exLerp(10, 166, k); // 10deg down-out -> 90deg horizontal -> 166deg overhead
      const elL = exRotPt(shL, [shL[0], shL[1] + 17], armDeg);
      const haL = exRotPt(shL, [shL[0], shL[1] + 34], armDeg);
      const elR = exRotPt(shR, [shR[0], shR[1] + 17], -armDeg);
      const haR = exRotPt(shR, [shR[0], shR[1] + 34], -armDeg);
      return {
        head: [110, exLerp(34, 30, k)], headR: 10.5,
        torsoWidth: exLerp(20, 19, k),
        spine: [[110, exLerp(80, 77, k)], [110, exLerp(65, 62, k)], [110, shY]],
        legL: [[104, exLerp(80, 77, k)], [103, 98], [102, 118]],
        legR: [[116, exLerp(80, 77, k)], [117, 98], [118, 118]],
        armL: [shL, elL, haL],
        armR: [shR, elR, haR],
        frontView: true,
        floor: true,
        arrow: k > 0.65 ? "M 74 34 L 74 20 M 70 24 L 74 20 L 78 24 M 146 34 L 146 20 M 142 24 L 146 20 L 150 24" : "",
        motionCue: k > 0.5 ? "吸う：両手を高く上げてぐーっと伸びる" : "吐く：腕を下ろしてストンと脱力"
      };
    }

    case "neck_train": {
      const k = exPingPong(elapsedSec, 4.2, 0.22);
      const neutral = {
        head: [110, 31], headR: 11,
        spine: [[105, 80], [106, 64], [108, 48]],
        legL: [[105, 80], [105, 99], [105, 118]],
        armL: [[107, 52], [94, 68], [100, 82]]
      };
      const lift = {
        head: [104, 29], headR: 11,
        spine: [[105, 80], [106, 65], [106, 50]],
        legL: [[105, 80], [105, 99], [105, 118]],
        armL: [[105, 55], [90, 71], [98, 85]]
      };
      const p = exInterpPose(neutral, lift, k);
      return {
        ...p,
        facing: 1,
        floor: true,
        footL: [[105, 118], [114, 118]],
        ring: { cx: 112, cy: 42, r: exLerp(5, 11, k), opacity: exLerp(0.14, 0.48, k) },
        arrow: k > 0.35 ? "M 127 30 L 135 22 M 130 22 L 135 22 L 135 27" : "",
        motionCue: k > 0.5 ? "肩を下げ、あごを上げて首の前を伸ばす" : "ゆっくり正面へ戻してリラックス"
      };
    }

    // ========================================================
    // 2b. TABATA HIIT (5)
    // ========================================================
    case "tabata_dash": {
      const k = exPingPong(elapsedSec, 0.72, 0.06);
      const liftR = {
        head: [112, 26], headR: 10.5,
        spine: [[107, 74], [109, 58], [112, 42]],
        legL: [[107, 74], [108, 96], [106, 118]],
        legR: [[107, 74], [134, 65], [128, 91]],
        armL: [[112, 46], [125, 57], [138, 44]],
        armR: [[109, 46], [95, 59], [85, 69]]
      };
      const liftL = {
        head: [112, 26], headR: 10.5,
        spine: [[107, 74], [109, 58], [112, 42]],
        legR: [[107, 74], [108, 96], [106, 118]],
        legL: [[107, 74], [134, 65], [128, 91]],
        armR: [[112, 46], [125, 57], [138, 44]],
        armL: [[109, 46], [95, 59], [85, 69]]
      };
      const p = exInterpPose(liftR, liftL, k);
      return {
        ...p,
        facing: 1,
        floor: true,
        motionCue: "腕を大きく振り、太ももを高く上げてその場で全力ダッシュ"
      };
    }

    case "tabata_knee": {
      const k = exPingPong(elapsedSec, 1.1, 0.08);
      const liftR = {
        head: [110, 26], headR: 10.5,
        spine: [[108, 74], [109, 58], [110, 42]],
        legL: [[108, 74], [109, 96], [108, 118]],
        legR: [[108, 74], [131, 69], [126, 94]],
        armL: [[110, 46], [122, 58], [134, 48]],
        armR: [[108, 46], [96, 60], [88, 70]]
      };
      const liftL = {
        head: [110, 26], headR: 10.5,
        spine: [[108, 74], [109, 58], [110, 42]],
        legR: [[108, 74], [109, 96], [108, 118]],
        legL: [[108, 74], [131, 69], [126, 94]],
        armR: [[110, 46], [122, 58], [134, 48]],
        armL: [[108, 46], [96, 60], [88, 70]]
      };
      const p = exInterpPose(liftR, liftL, k);
      return {
        ...p,
        facing: 1,
        floor: true,
        motionCue: "背筋を伸ばし、腕を振ってテンポよくもも上げ"
      };
    }

    case "tabata_climber": {
      const k = exPingPong(elapsedSec, 1.0, 0.08);
      const kneeR = {
        head: [163, 68], headR: 10,
        spine: [[96, 98], [122, 88], [146, 78]],
        legL: [[96, 98], [74, 107], [52, 116]],
        legR: [[96, 98], [123, 102], [110, 115]],
        armL: [[146, 78], [146, 98], [148, 116]],
        armR: [[142, 80], [142, 99], [144, 116]]
      };
      const kneeL = {
        head: [163, 68], headR: 10,
        spine: [[96, 98], [122, 88], [146, 78]],
        legR: [[96, 98], [74, 107], [52, 116]],
        legL: [[96, 98], [123, 102], [110, 115]],
        armL: [[146, 78], [146, 98], [148, 116]],
        armR: [[142, 80], [142, 99], [144, 116]]
      };
      const p = exInterpPose(kneeR, kneeL, k);
      return {
        ...p,
        facing: 1,
        mat: true,
        motionCue: "体幹を安定させ、左右の膝をリズムよく胸へ引き寄せる"
      };
    }

    case "tabata_jack": {
      const k = exPingPong(elapsedSec, 1.2, 0.1);
      const closed = {
        head: [110, 29], headR: 10.5,
        spine: [[110, 77], [110, 61], [110, 45]],
        legL: [[106, 77], [105, 97], [104, 118]],
        legR: [[114, 77], [115, 97], [116, 118]],
        armL: [[100, 48], [94, 65], [92, 81]],
        armR: [[120, 48], [126, 65], [128, 81]]
      };
      const open = {
        head: [110, 25], headR: 10.5,
        spine: [[110, 73], [110, 57], [110, 41]],
        legL: [[105, 73], [92, 95], [82, 118]],
        legR: [[115, 73], [128, 95], [138, 118]],
        armL: [[100, 44], [84, 30], [98, 15]],
        armR: [[120, 44], [136, 30], [122, 15]]
      };
      const p = exInterpPose(closed, open, k);
      return {
        ...p,
        torsoWidth: 19,
        frontView: true,
        floor: true,
        motionCue: k > 0.5 ? "パッと手足を開いて大きく呼吸" : "リズミカルに閉じる（片足ステップでもOK）"
      };
    }

    case "tabata_burpee": {
      const u = (((elapsedSec % 2.8) + 2.8) % 2.8) / 2.8;
      const stand = {
        head: [112, 24], headR: 10,
        spine: [[110, 70], [111, 54], [112, 39]],
        legL: [[110, 70], [112, 94], [110, 118]],
        legR: [[106, 70], [108, 94], [106, 118]],
        armL: [[112, 41], [114, 24], [116, 10]],
        armR: [[110, 41], [108, 24], [106, 10]]
      };
      const crouch = {
        head: [128, 72], headR: 10,
        spine: [[96, 98], [108, 90], [120, 82]],
        legL: [[96, 98], [118, 95], [112, 117]],
        legR: [[93, 98], [114, 95], [108, 117]],
        armL: [[120, 82], [127, 99], [130, 117]],
        armR: [[118, 83], [124, 100], [127, 117]]
      };
      const plankPose = {
        head: [162, 70], headR: 10,
        spine: [[96, 98], [122, 89], [146, 80]],
        legL: [[96, 98], [75, 107], [54, 117]],
        legR: [[99, 99], [79, 108], [60, 117]],
        armL: [[146, 80], [146, 98], [148, 117]],
        armR: [[142, 81], [142, 99], [144, 117]]
      };
      let p;
      let cue;
      if (u < 0.25) {
        p = exInterpPose(stand, crouch, exEase(u / 0.25));
        cue = "しゃがんで両手を床につく";
      } else if (u < 0.52) {
        p = exInterpPose(crouch, plankPose, exEase((u - 0.25) / 0.27));
        cue = "足を後ろへ伸ばしてプランク姿勢";
      } else if (u < 0.76) {
        p = exInterpPose(plankPose, crouch, exEase((u - 0.52) / 0.24));
        cue = "足を戻して立ち上がる準備";
      } else {
        p = exInterpPose(crouch, stand, exEase((u - 0.76) / 0.24));
        cue = "吐きながら伸び上がる（背伸びor小ジャンプ）";
      }
      return {
        ...p,
        facing: 1,
        mat: true,
        motionCue: cue
      };
    }

    // ========================================================
    // 2c. IBS & FULL-BODY FLEXIBILITY STRETCHES (10)
    // ========================================================
    case "ibs_gas_hug": {
      const k = exPingPong(elapsedSec, 4.2, 0.2);
      const open = {
        head: [48, 106], headR: 10,
        spine: [[108, 111], [86, 110], [64, 108]],
        legL: [[108, 111], [140, 112], [172, 114]],
        legR: [[108, 111], [132, 92], [154, 113]],
        armL: [[66, 108], [88, 104], [112, 100]]
      };
      const hug = {
        head: [48, 106], headR: 10,
        spine: [[108, 111], [86, 110], [64, 108]],
        legL: [[108, 111], [140, 112], [172, 114]],
        legR: [[108, 111], [94, 78], [116, 86]],
        armL: [[66, 108], [84, 92], [96, 80]]
      };
      const p = exInterpPose(open, hug, k);
      return {
        ...p,
        facing: 1,
        mat: true,
        ring: { cx: 92, cy: 102, r: exLerp(7, 13, k), opacity: exLerp(0.18, 0.45, k) },
        motionCue: k > 0.5 ? "吐く息：膝を胸へやさしく引き寄せる（右→左→両膝）" : "吸う息：少しゆるめてお腹をふわっと広げる"
      };
    }

    case "ibs_twist": {
      const k = exPingPong(elapsedSec, 4.8, 0.2);
      const center = {
        head: [48, 107], headR: 10,
        spine: [[108, 112], [86, 111], [64, 109]],
        legL: [[108, 112], [126, 82], [146, 113]],
        legR: [[108, 112], [122, 84], [142, 113]],
        armL: [[64, 109], [52, 92], [44, 78]]
      };
      const twisted = {
        head: [48, 107], headR: 10,
        spine: [[108, 112], [86, 111], [64, 109]],
        legL: [[108, 112], [134, 102], [158, 114]],
        legR: [[108, 112], [132, 95], [154, 109]],
        armL: [[64, 109], [50, 95], [40, 84]]
      };
      const p = exInterpPose(center, twisted, k);
      return {
        ...p,
        facing: 1,
        mat: true,
        ring: { cx: 98, cy: 107, r: exLerp(6, 12, k), opacity: exLerp(0.16, 0.44, k) },
        motionCue: k > 0.5 ? "吐く息：両膝をゆっくり倒してお腹と腰をひねる" : "吸う息：中央へ戻して反対側へ"
      };
    }

    case "ibs_cat_cow": {
      const k = exPingPong(elapsedSec, 4.4, 0.18);
      const cow = {
        head: [158, 63], headR: 10,
        spine: [[86, 82], [116, 89], [144, 74]],
        legL: [[86, 82], [86, 114], [60, 115]],
        armL: [[144, 74], [145, 95], [146, 115]]
      };
      const cat = {
        head: [154, 83], headR: 10,
        spine: [[86, 84], [116, 62], [144, 76]],
        legL: [[86, 84], [86, 114], [60, 115]],
        armL: [[144, 76], [145, 96], [146, 115]]
      };
      const p = exInterpPose(cow, cat, k);
      return {
        ...p,
        facing: 1,
        mat: true,
        arrow: k > 0.5 ? "M 116 54 L 116 42 M 112 46 L 116 42 L 120 46" : "M 116 96 L 116 106 M 112 102 L 116 106 L 120 102",
        motionCue: k > 0.5 ? "吐く息：おへそを覗き込むように背中を丸める" : "吸う息：胸を軽く開いて目線を前へ"
      };
    }

    case "ibs_shoulder_open": {
      const k = exPingPong(elapsedSec, 4.6, 0.22);
      const start = {
        head: [156, 70], headR: 10,
        spine: [[84, 82], [114, 80], [142, 76]],
        legL: [[84, 82], [84, 114], [58, 115]],
        armL: [[142, 76], [144, 96], [146, 115]],
        armR: [[138, 77], [150, 56], [160, 38]]
      };
      const thread = {
        head: [152, 102], headR: 10,
        spine: [[84, 82], [114, 90], [140, 100]],
        legL: [[84, 82], [84, 114], [58, 115]],
        armL: [[140, 100], [156, 106], [170, 114]],
        armR: [[138, 100], [118, 109], [98, 114]]
      };
      const p = exInterpPose(start, thread, k);
      return {
        ...p,
        facing: 1,
        mat: true,
        ring: { cx: 140, cy: 96, r: exLerp(6, 12, k), opacity: exLerp(0.16, 0.46, k) },
        motionCue: k > 0.5 ? "吐く息：片腕を胸の下へ通し、肩と肩甲骨をじんわり伸ばす" : "吸う息：胸を開いて呼吸を深く入れる"
      };
    }

    case "ibs_happy_baby": {
      const k = exPingPong(elapsedSec, 4.4, 0.2);
      const rest = {
        head: [110, 34], headR: 10.5,
        torsoWidth: 22,
        spine: [[110, 78], [110, 63], [110, 48]],
        legL: [[102, 78], [82, 86], [76, 62]],
        legR: [[118, 78], [138, 86], [144, 62]],
        armL: [[98, 52], [84, 62], [77, 64]],
        armR: [[122, 52], [136, 62], [143, 64]]
      };
      const open = {
        head: [110, 34], headR: 10.5,
        torsoWidth: 22,
        spine: [[110, 78], [110, 63], [110, 48]],
        legL: [[102, 78], [72, 92], [68, 66]],
        legR: [[118, 78], [148, 92], [152, 66]],
        armL: [[98, 52], [80, 64], [70, 67]],
        armR: [[122, 52], [140, 64], [150, 67]]
      };
      const p = exInterpPose(rest, open, k);
      return {
        ...p,
        frontView: true,
        mat: true,
        ring: { cx: 110, cy: 84, r: exLerp(8, 15, k), opacity: exLerp(0.2, 0.48, k) },
        motionCue: k > 0.5 ? "吐く息：股関節と骨盤の底をふわっと脱力" : "吸う息：お腹と骨盤底が広がるイメージ"
      };
    }

    case "ibs_quad_hip": {
      const k = exPingPong(elapsedSec, 4.4, 0.2);
      const start = {
        head: [112, 34], headR: 10.5,
        spine: [[106, 80], [108, 65], [110, 50]],
        legR: [[106, 80], [102, 114], [72, 115]],
        legL: [[106, 80], [136, 84], [138, 116]],
        armL: [[110, 55], [122, 70], [134, 82]]
      };
      const lunge = {
        head: [125, 38], headR: 10.5,
        spine: [[120, 84], [122, 69], [124, 54]],
        legR: [[120, 84], [102, 114], [72, 115]],
        legL: [[120, 84], [148, 86], [146, 116]],
        armL: [[124, 58], [136, 72], [146, 84]]
      };
      const p = exInterpPose(start, lunge, k);
      return {
        ...p,
        facing: 1,
        mat: true,
        ring: { cx: 112, cy: 96, r: exLerp(6, 12, k), opacity: exLerp(0.18, 0.46, k) },
        motionCue: k > 0.5 ? "吐く息：骨盤を前へスライドし、股関節前と前ももを伸ばす" : "吸う息：腰を反らさず軽く戻す（左右交代）"
      };
    }

    case "ibs_hamstring": {
      const k = exPingPong(elapsedSec, 4.4, 0.2);
      const upright = {
        head: [92, 46], headR: 10.5,
        spine: [[92, 98], [92, 81], [92, 63]],
        legL: [[92, 98], [126, 105], [162, 112]],
        legR: [[92, 98], [106, 112], [86, 114]],
        armL: [[92, 68], [110, 82], [126, 94]]
      };
      const fold = {
        head: [122, 64], headR: 10.5,
        spine: [[92, 98], [104, 86], [116, 76]],
        legL: [[92, 98], [126, 105], [162, 112]],
        legR: [[92, 98], [106, 112], [86, 114]],
        armL: [[116, 78], [136, 92], [156, 106]]
      };
      const p = exInterpPose(upright, fold, k);
      return {
        ...p,
        facing: 1,
        mat: true,
        ring: { cx: 128, cy: 108, r: exLerp(6, 11, k), opacity: exLerp(0.16, 0.44, k) },
        motionCue: k > 0.5 ? "吐く息：背筋を伸ばしたまま股関節から前傾し太もも裏を伸ばす" : "吸う息：上体を戻してリラックス（左右交代）"
      };
    }

    case "ibs_achilles": {
      const k = exPingPong(elapsedSec, 4.2, 0.2);
      const start = {
        head: [119, 31], headR: 10.5,
        spine: [[104, 76], [109, 61], [114, 46]],
        legR: [[104, 76], [88, 97], [72, 118]],
        legL: [[104, 76], [129, 91], [138, 118]],
        armL: [[114, 52], [124, 72], [129, 86]]
      };
      const stretch = {
        head: [130, 33], headR: 10.5,
        spine: [[113, 78], [119, 63], [125, 48]],
        legR: [[113, 78], [92, 98], [72, 118]],
        legL: [[113, 78], [138, 92], [138, 118]],
        armL: [[124, 54], [133, 74], [137, 88]]
      };
      const p = exInterpPose(start, stretch, k);
      return {
        ...p,
        facing: 1,
        floor: true,
        ring: { cx: 78, cy: 112, r: exLerp(5, 11, k), opacity: exLerp(0.16, 0.48, k) },
        motionCue: k > 0.5 ? "吐く息：後ろのかかとを床につけアキレス腱・ふくらはぎを伸ばす" : "吸う息：軽く緩めて左右交代"
      };
    }

    case "ibs_prone_roll": {
      const k = exPingPong(elapsedSec, 3.2, 0.14);
      const shift = exLerp(-7, 7, k);
      return {
        head: [164, 106], headR: 10,
        spine: [[100, 112 + shift * 0.25], [124, 112 + shift * 0.15], [148, 110]],
        legL: [[100, 112 + shift * 0.25], [74, 113 + shift * 0.3], [48, 114 + shift * 0.35]],
        legR: [[100, 112 - shift * 0.25], [76, 115 - shift * 0.25], [52, 116 - shift * 0.3]],
        armL: [[148, 110], [160, 115], [174, 112]],
        facing: 1,
        mat: true,
        ring: { cx: 114, cy: 112, r: 9 + Math.abs(shift) * 0.5, opacity: 0.35 },
        motionCue: "うつ伏せで脱力し、腰とお腹を左右へゆらゆら揺らす"
      };
    }

    case "ibs_butterfly": {
      const k = exPingPong(elapsedSec, 5.2, 0.22);
      const exhale = {
        head: [110, 29], headR: 10.5,
        torsoWidth: 21,
        spine: [[110, 74], [110, 59], [110, 44]],
        legL: [[103, 74], [78, 92], [104, 114]],
        legR: [[117, 74], [142, 92], [116, 114]],
        armL: [[98, 48], [92, 64], [105, 68]],
        armR: [[122, 48], [128, 64], [115, 68]]
      };
      const inhale = {
        head: [110, 29], headR: 10.5,
        torsoWidth: 23,
        spine: [[110, 74], [110, 59], [110, 44]],
        legL: [[103, 74], [74, 94], [104, 114]],
        legR: [[117, 74], [146, 94], [116, 114]],
        armL: [[98, 48], [90, 64], [105, 66]],
        armR: [[122, 48], [130, 64], [115, 66]]
      };
      const p = exInterpPose(exhale, inhale, k);
      return {
        ...p,
        frontView: true,
        mat: true,
        ring: { cx: 110, cy: 68, r: exLerp(7, 15, k), opacity: exLerp(0.18, 0.52, k) },
        motionCue: k > 0.5 ? "吸う息（4秒）：手のひらの下のお腹をふわっと膨らませる" : "吐く息（6〜8秒）：細く長く吐いて腸と股関節を脱力"
      };
    }

    case "std_arm_cross": {
      const k = exPingPong(elapsedSec, 4.0, 0.22);
      const start = {
        head: [110, 29], headR: 11,
        torsoWidth: 22,
        spine: [[110, 82], [110, 65], [110, 48]],
        legL: [[105, 82], [104, 100], [103, 118]],
        legR: [[115, 82], [116, 100], [117, 118]],
        armR: [[121, 52], [134, 62], [138, 76]],
        armL: [[99, 52], [88, 66], [92, 80]]
      };
      const pull = {
        head: [110, 29], headR: 11,
        torsoWidth: 22,
        spine: [[110, 82], [110, 65], [110, 48]],
        legL: [[105, 82], [104, 100], [103, 118]],
        legR: [[115, 82], [116, 100], [117, 118]],
        armR: [[121, 52], [106, 55], [88, 55]],
        armL: [[99, 52], [95, 67], [104, 57]]
      };
      const p = exInterpPose(start, pull, k);
      return {
        ...p,
        frontView: true,
        floor: true,
        ring: { cx: 122, cy: 54, r: exLerp(5, 11, k), opacity: exLerp(0.16, 0.46, k) },
        motionCue: k > 0.5 ? "吐く息：肩が上がらないよう腕を胸へ引き寄せる（左右交代）" : "吸う息：肩の力を抜いてリラックス"
      };
    }

    case "std_straddle": {
      const k = exPingPong(elapsedSec, 4.6, 0.22);
      const upright = {
        head: [110, 38], headR: 10.5,
        torsoWidth: 20,
        spine: [[110, 88], [110, 72], [110, 56]],
        legL: [[104, 88], [76, 102], [48, 114]],
        legR: [[116, 88], [144, 102], [172, 114]],
        armL: [[100, 60], [98, 78], [104, 94]],
        armR: [[120, 60], [122, 78], [116, 94]]
      };
      const fold = {
        head: [110, 66], headR: 10.5,
        torsoWidth: 20,
        spine: [[110, 88], [110, 82], [110, 76]],
        legL: [[104, 88], [76, 102], [48, 114]],
        legR: [[116, 88], [144, 102], [172, 114]],
        armL: [[100, 78], [96, 96], [102, 113]],
        armR: [[120, 78], [124, 96], [118, 113]]
      };
      const p = exInterpPose(upright, fold, k);
      return {
        ...p,
        frontView: true,
        mat: true,
        ring: { cx: 110, cy: 96, r: exLerp(7, 14, k), opacity: exLerp(0.18, 0.48, k) },
        motionCue: k > 0.5 ? "吐く息：背筋を伸ばしたまま前へじんわり倒し、内もも・股関節を伸ばす" : "吸う息：上体を少し戻して深呼吸"
      };
    }

    // ========================================================
    // 3. TIBETAN RITES (5) — phase-synced when playing!
    // ========================================================
    case "tibet_1": {
      const a = elapsedSec * 2.0;
      const span = Math.cos(a) * 42;
      const depth = Math.sin(a) * 4;
      return {
        head: [110, 29], headR: 11,
        torsoWidth: 16 + Math.abs(Math.cos(a)) * 6,
        spine: [[110, 78], [110, 62], [110, 45]],
        legL: [[105, 78], [103, 98], [101, 117]],
        legR: [[115, 78], [117, 98], [119, 117]],
        armL: [[110 - span * 0.2, 49], [110 - span * 0.6, 50 + depth * 0.5], [110 - span, 50 + depth]],
        armR: [[110 + span * 0.2, 49], [110 + span * 0.6, 50 - depth * 0.5], [110 + span, 50 - depth]],
        frontView: true,
        chair: "M 74 116 A 36 7 0 1 0 146 116",
        arrow: "M 140 112 L 147 116 L 139 119",
        motionCue: "両腕を真横に広げ、時計回りにゆっくり回転"
      };
    }

    case "tibet_2": {
      const k = state === "playing" ? phaseBlend : exPingPong(elapsedSec, 4.4, 0.16);
      const hip = [120, 113];
      const sh = [78, exLerp(113, 109, k)];
      // Rotate legs smoothly around hip so leg length stays exact 54px!
      const knee = exRotPt(hip, [147, 113], -86 * k);
      const ankle = exRotPt(hip, [174, 113], -86 * k);
      const head = exRotPt(sh, [sh[0] - 17, sh[1]], 36 * k);
      return {
        head, headR: 10,
        spine: [hip, [99, 113], sh],
        legL: [hip, knee, ankle],
        armL: [[82, 115], [100, 115], [118, 115]],
        mat: true,
        motionCue: k > 0.5 ? "吸う：頭と両脚を90度までゆっくり上げる" : "吐く：頭と両脚をゆっくり下ろす"
      };
    }

    case "tibet_3": {
      const k = state === "playing" ? phaseBlend : exPingPong(elapsedSec, 4.4, 0.16);
      const tuck = {
        head: [119, 39], headR: 10.5,
        spine: [[114, 88], [115, 70], [116, 53]],
        legL: [[114, 88], [114, 116], [84, 116]],
        armL: [[115, 58], [110, 74], [112, 88]]
      };
      const arch = {
        head: [94, 42], headR: 10.5,
        spine: [[114, 88], [112, 70], [104, 54]],
        legL: [[114, 88], [114, 116], [84, 116]],
        armL: [[104, 58], [102, 75], [110, 90]]
      };
      const p = exInterpPose(tuck, arch, k);
      return {
        ...p,
        facing: 1,
        mat: true,
        motionCue: k > 0.5 ? "吸う：胸を斜め上へやさしく反らす" : "吐く：元の膝立ちへ戻してあごを引く"
      };
    }

    case "tibet_4": {
      const k = state === "playing" ? phaseBlend : exPingPong(elapsedSec, 4.4, 0.16);
      // Pivot torso around shoulder [88, 84] so hands & feet stay planted on mat (y=116)
      const sh = [88, 84];
      const torsoAngle = exLerp(90, 0, k);
      const hip = exRotPt(sh, [sh[0] + 34, sh[1]], torsoAngle);
      const mid = exRotPt(sh, [sh[0] + 17, sh[1]], torsoAngle);
      const head = exRotPt(sh, [sh[0] - 15, sh[1]], exLerp(82, 0, k));
      const ankle = [142, 116];
      const knee = exLerpPt([115, 115], [146, 86], k);
      return {
        head, headR: 10.5,
        spine: [hip, mid, sh],
        legL: [hip, knee, ankle],
        armL: [sh, [87, 100], [86, 116]],
        mat: true,
        motionCue: k > 0.5 ? "吸う：お尻を持ち上げテーブル姿勢へ" : "吐く：ゆっくり元の座位へ戻す"
      };
    }

    case "tibet_5": {
      const k = state === "playing" ? phaseBlend : exPingPong(elapsedSec, 4.4, 0.16);
      // Downward Dog (k=0) <-> Upward Dog (k=1) with steady spine, limb & neck lengths
      const sh = exLerpPt([134, 90], [146, 82], k);
      const spineAngle = exLerp(-136, -210, k); // smoothly lowers hip from up-left through left to down-left
      const hip = exRotPt(sh, [sh[0] + 44, sh[1]], spineAngle);
      const mid = exLerpPt(hip, sh, 0.5);
      const ankle = exLerpPt([62, 116], [52, 116], k);
      const knee = exLerpPt(hip, ankle, 0.5);
      const head = exRotPt(sh, [sh[0] + 16, sh[1]], exLerp(145, -52, k));
      return {
        head, headR: 10,
        spine: [hip, [mid[0], mid[1] + 5 * k], sh],
        legL: [hip, knee, ankle],
        armL: [sh, exLerpPt(sh, [154, 116], 0.5), [154, 116]],
        mat: true,
        motionCue: k > 0.5 ? "吸う：胸を開いて上向き犬のポーズ" : "吐く：お尻を高く上げ下向き犬へ"
      };
    }

    // ========================================================
    // 4. PELVIC FLOOR (Seated Rhythm)
    // ========================================================
    case "pelvic_floor": {
      const k = exPingPong(elapsedSec, 4.8, 0.16);
      let breathR = exLerp(8, 15, k);
      let glowRx = exLerp(14, 11, k);
      let glowRy = exLerp(5, 7.5, k);
      let glowY = exLerp(91, 88, k);
      let glowColor = "primary";
      let arrow = "";
      let motionCue = k > 0.5 ? "軽く引き上げる（5秒）" : "吸ってゆるめ、完全に脱力（10秒）";

      if (state === "playing") {
        if (phase === "inhale") {
          breathR = 14.5 + Math.sin(elapsedSec * 2) * 1.5;
          glowRx = 14; glowRy = 5.5; glowY = 91;
          motionCue = "吸う：お腹とお尻の底をふわっとゆるめる";
        } else if (phase === "squeeze") {
          breathR = 9;
          glowRx = 11; glowRy = 7.5; glowY = 87;
          glowColor = "warm";
          arrow = "M 100 106 L 100 96 M 96 100 L 100 96 L 104 100";
          motionCue = "吐く：お尻の底を軽く上へ引き上げる";
        } else if (phase === "release") {
          breathR = 11 + Math.sin(elapsedSec * 1.4) * 1.2;
          glowRx = 16.5; glowRy = 4.5; glowY = 92;
          arrow = "M 88 101 Q 100 108 112 101";
          motionCue = "完全脱力：ふーっと力をすべて抜いて休む";
        }
      }

      return {
        head: [103, 34], headR: 11.5,
        spine: [[99, 89], [100, 70], [102, 52]],
        legL: [[99, 89], [131, 89], [135, 118]],
        armL: [[102, 57], [112, 74], [123, 83]],
        facing: 1,
        floor: true,
        footL: [[135, 118], [143, 118]],
        chair: "M 72 92 L 118 92 M 78 92 L 78 120 M 113 92 L 113 120 M 72 50 L 72 92",
        ring: { cx: 113, cy: 67, r: breathR, opacity: 0.44 },
        pelvicGlow: { cx: 100, cy: glowY, rx: glowRx, ry: glowRy, color: glowColor },
        arrow,
        motionCue
      };
    }

    // ========================================================
    // 5. REST / RELAX
    // ========================================================
    case "rest_relax":
    default: {
      const k = exPingPong(elapsedSec, 4.4, 0.15);
      return {
        head: [110, 45 - k * 1.5], headR: 11.5,
        torsoWidth: 24,
        spine: [[110, 102], [110, 83], [110, 63 - k * 1.5]],
        legL: [[104, 102], [90, 114], [82, 111]],
        legR: [[116, 102], [130, 114], [138, 111]],
        armL: [[100, 67], [90, 86], [92, 104]],
        armR: [[120, 67], [130, 86], [128, 104]],
        frontView: true,
        mat: true,
        ring: { cx: 110, cy: 70, r: exLerp(18, 28, k), opacity: exLerp(0.16, 0.42, k) },
        motionCue: k > 0.5 ? "ゆっくり鼻から吸ってリラックス" : "口から細く吐いて肩の力を抜く"
      };
    }
  }
}

function renderSkeletonSvg(frame) {
  const parts = [];
  // Soft ambient wellness backdrop
  parts.push(`<circle cx="110" cy="68" r="50" class="ex-aura" />`);

  // Yoga mat or floor line
  if (frame.mat) {
    parts.push(`<rect x="30" y="117" width="160" height="6" rx="3" class="ex-mat" />`);
  } else if (frame.floor) {
    parts.push(`<line x1="22" y1="120" x2="198" y2="120" class="ex-floor" />`);
  }

  // Chair or floor ring prop
  if (frame.chair) {
    parts.push(`<path d="${frame.chair}" class="ex-prop" />`);
  }
  if (frame.guideLine) {
    const [x1, y1, x2, y2] = frame.guideLine;
    parts.push(`<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" class="ex-guide-line" />`);
  }
  if (frame.ring) {
    parts.push(`<circle cx="${frame.ring.cx.toFixed(1)}" cy="${frame.ring.cy.toFixed(1)}" r="${frame.ring.r.toFixed(1)}" class="ex-guide-ring" style="opacity:${frame.ring.opacity.toFixed(2)}" />`);
  }
  if (frame.pelvicGlow) {
    const g = frame.pelvicGlow;
    const cls = g.color === "warm" ? "ex-pelvic-glow is-warm" : "ex-pelvic-glow";
    parts.push(`<ellipse cx="${g.cx.toFixed(1)}" cy="${g.cy.toFixed(1)}" rx="${g.rx.toFixed(1)}" ry="${g.ry.toFixed(1)}" class="${cls}" />`);
  }

  // Back limbs (muted depth layer so overlapping poses stay crystal clear)
  if (frame.legR) {
    parts.push(`<path d="${exPolyPath(frame.legR)}" class="${frame.frontView ? "ex-leg" : "ex-leg-back"}" />`);
    if (frame.footR) {
      parts.push(`<path d="${exPolyPath(frame.footR)}" class="ex-leg-back" />`);
    }
  }
  if (frame.armR) {
    parts.push(`<path d="${exPolyPath(frame.armR)}" class="${frame.frontView ? "ex-arm" : "ex-arm-back"}" />`);
    const handR = frame.armR[frame.armR.length - 1];
    parts.push(`<circle cx="${handR[0].toFixed(1)}" cy="${handR[1].toFixed(1)}" r="3.4" class="${frame.frontView ? "ex-skin" : "ex-skin-back"}" />`);
  }

  // Torso / Shirt
  if (frame.spine && frame.spine.length === 3) {
    const [hip, mid, shoulder] = frame.spine;
    if (frame.frontView && frame.torsoWidth) {
      // Friendly rounded torso silhouette for front-view poses
      const hw = frame.torsoWidth / 2;
      const topY = shoulder[1] - 3;
      const botY = hip[1] + 2;
      const x = shoulder[0];
      parts.push(`<rect x="${(x - hw).toFixed(1)}" y="${topY.toFixed(1)}" width="${frame.torsoWidth.toFixed(1)}" height="${Math.max(18, botY - topY).toFixed(1)}" rx="${Math.min(12, hw).toFixed(1)}" class="ex-torso-fill" />`);
    } else {
      parts.push(`<path d="${exCurvePath(hip, mid, shoulder)}" class="ex-torso-stroke" />`);
    }
    // Neck (always connected cleanly to head & shoulder)
    if (frame.head) {
      parts.push(`<line x1="${shoulder[0].toFixed(1)}" y1="${shoulder[1].toFixed(1)}" x2="${frame.head[0].toFixed(1)}" y2="${frame.head[1].toFixed(1)}" class="ex-neck-stroke" />`);
    }
  }

  // Front leg (pants color for clear contrast)
  if (frame.legL) {
    parts.push(`<path d="${exPolyPath(frame.legL)}" class="ex-leg" />`);
    if (frame.footL) {
      parts.push(`<path d="${exPolyPath(frame.footL)}" class="ex-leg" />`);
    }
  }

  // Front arm + hand
  if (frame.armL) {
    parts.push(`<path d="${exPolyPath(frame.armL)}" class="ex-arm" />`);
    const handL = frame.armL[frame.armL.length - 1];
    parts.push(`<circle cx="${handL[0].toFixed(1)}" cy="${handL[1].toFixed(1)}" r="3.4" class="ex-skin" />`);
  }

  // Head (warm friendly tone + soft outline)
  if (frame.head) {
    const r = frame.headR || 10.5;
    parts.push(`<circle cx="${frame.head[0].toFixed(1)}" cy="${frame.head[1].toFixed(1)}" r="${r.toFixed(1)}" class="ex-head" />`);
  }

  // Subtle motion guide arrow
  if (frame.arrow) {
    parts.push(`<path d="${frame.arrow}" class="ex-arrow" />`);
  }

  // Side indicator badge (右 / 左) for unilateral stretches
  if (frame.sideBadge) {
    parts.push(`<rect x="174" y="10" width="32" height="20" rx="10" class="psd-hud-bg" /><text x="190" y="23.5" text-anchor="middle" class="psd-label-good">${frame.sideBadge}側</text>`);
  }

  return `<svg viewBox="0 0 220 140" class="ex-svg" aria-hidden="true">${parts.join("")}</svg>`;
}

// --- Active Animation Loop Manager ---
const activeAnimStages = new Map();
let exAnimRafId = null;
let exAnimLastTs = 0;
let exAnimSlowMode = false;

function prefersReducedMotion() {
  return typeof window !== "undefined" &&
    window.matchMedia &&
    window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

function isStageVisible(el) {
  if (!el || !el.isConnected) return false;
  return el.offsetParent !== null;
}

function ensureSpeedToggleButton(container) {
  const info = container.querySelector(".ex-stage-info");
  if (!info || info.querySelector(".ex-speed-btn")) return;

  const topRow = document.createElement("div");
  topRow.className = "ex-stage-toprow";
  const badge = info.querySelector(".ex-stage-badge");
  if (badge) {
    info.insertBefore(topRow, badge);
    topRow.appendChild(badge);
  } else {
    info.prepend(topRow);
  }

  const speedBtn = document.createElement("button");
  speedBtn.type = "button";
  speedBtn.className = "ex-speed-btn";
  speedBtn.title = "アニメーションの再生速度を切り替え（標準 / ゆっくり）";
  speedBtn.textContent = exAnimSlowMode ? "🐢 ゆっくり" : "▶ 標準速度";
  speedBtn.addEventListener("click", () => {
    exAnimSlowMode = !exAnimSlowMode;
    document.querySelectorAll(".ex-speed-btn").forEach((b) => {
      b.textContent = exAnimSlowMode ? "🐢 ゆっくり" : "▶ 標準速度";
      b.classList.toggle("is-slow", exAnimSlowMode);
    });
  });
  topRow.appendChild(speedBtn);

  // Add live motion-sync cue line
  const cueEl = document.createElement("span");
  cueEl.className = "ex-stage-livecue";
  info.appendChild(cueEl);
}

function tickExerciseAnims(ts) {
  if (typeof document !== "undefined" && document.hidden) {
    exAnimRafId = null;
    exAnimLastTs = 0;
    return;
  }
  const rawDt = exAnimLastTs ? Math.min(0.08, (ts - exAnimLastTs) / 1000) : 0.016;
  const dt = exAnimSlowMode ? rawDt * 0.6 : rawDt;
  exAnimLastTs = ts;

  const reduced = prefersReducedMotion();
  let anyActive = false;

  activeAnimStages.forEach((rec, container) => {
    if (!container.isConnected) {
      activeAnimStages.delete(container);
      return;
    }
    if (!isStageVisible(container)) {
      return;
    }
    anyActive = true;

    if (!reduced) {
      rec.elapsed += dt;
      const target = rec.phase === "exhale" ? 0 : 1;
      rec.phaseBlend += (target - rec.phaseBlend) * Math.min(1, rawDt * 3.0);
    }

    const frame = computeExerciseFrame(rec.animId, reduced ? 0.5 : rec.elapsed, rec.state, rec.phase, rec.phaseBlend);
    const figureWrap = container.querySelector(".ex-stage-figure");
    if (figureWrap) {
      figureWrap.innerHTML = renderSkeletonSvg(frame);
    }
    const liveCueEl = container.querySelector(".ex-stage-livecue");
    if (liveCueEl && frame.motionCue && liveCueEl.textContent !== frame.motionCue) {
      liveCueEl.textContent = frame.motionCue;
    }
  });

  if (anyActive && !reduced) {
    exAnimRafId = requestAnimationFrame(tickExerciseAnims);
  } else {
    exAnimRafId = null;
    exAnimLastTs = 0;
  }
}

function ensureExerciseAnimLoop() {
  if (!exAnimRafId && typeof requestAnimationFrame === "function") {
    exAnimLastTs = 0;
    exAnimRafId = requestAnimationFrame(tickExerciseAnims);
  }
}

/**
 * Render/update an exercise animation stage smoothly.
 */
function updateExerciseAnimStage(container, opts) {
  if (!container) return;
  ensureSpeedToggleButton(container);

  const {
    animId = "rest_relax",
    state = "preview", // "preview" | "playing" | "rest" | "done"
    phase = "",        // "" | "inhale" | "exhale" | "spin" | "squeeze" | "release"
    badgeText = "",
    captionText = ""
  } = opts || {};

  let rec = activeAnimStages.get(container);
  if (!rec) {
    rec = { animId, state, phase, elapsed: 0, phaseBlend: phase === "exhale" ? 0 : 1 };
    activeAnimStages.set(container, rec);
  } else {
    if (rec.animId !== animId) {
      rec.animId = animId;
      rec.elapsed = 0;
      rec.phaseBlend = phase === "exhale" ? 0 : 1;
    }
    rec.state = state;
    rec.phase = phase;
  }

  container.dataset.animId = animId;
  container.dataset.state = state;
  if (phase) {
    container.dataset.phase = phase;
  } else {
    delete container.dataset.phase;
  }

  const frame = computeExerciseFrame(rec.animId, rec.elapsed, rec.state, rec.phase, rec.phaseBlend);
  const figureWrap = container.querySelector(".ex-stage-figure");
  if (figureWrap) {
    figureWrap.innerHTML = renderSkeletonSvg(frame);
  }

  const meta = EXERCISE_ANIM_META[animId] || EXERCISE_ANIM_META.rest_relax;
  const badgeEl = container.querySelector(".ex-stage-badge");
  if (badgeEl) {
    badgeEl.textContent = badgeText || (state === "playing" ? "● 実行中" : state === "rest" ? "🌿 休憩中" : state === "done" ? "✨ 完了" : "▶ 動きプレビュー");
  }
  const titleEl = container.querySelector(".ex-stage-title");
  if (titleEl) {
    titleEl.textContent = meta.label;
  }
  const tipEl = container.querySelector(".ex-stage-tip");
  if (tipEl) {
    tipEl.textContent = captionText || meta.tip;
  }
  const liveCueEl = container.querySelector(".ex-stage-livecue");
  if (liveCueEl && frame.motionCue) {
    liveCueEl.textContent = frame.motionCue;
  }

  ensureExerciseAnimLoop();
}

if (typeof document !== "undefined" && typeof document.addEventListener === "function") {
  document.addEventListener("visibilitychange", () => {
    if (!document.hidden && activeAnimStages.size > 0) {
      ensureExerciseAnimLoop();
    }
  });
}
