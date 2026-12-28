// ============================================================
// data.js — マスタデータ・テンプレート・FODMAP DB・IBS詳細・ユーティリティ
// ============================================================
"use strict";

const STORAGE_KEY = "totonou_time_data_v1";
const THEME_KEY = "totonou_time_theme";
const NOTIFY_KEY = "totonou_time_notify";
const MODE_KEY = "totonou_time_mode";
const POSTURE_ENABLED_KEY = "totonou_time_posture_enabled";
const POSTURE_CFG_KEY = "totonou_time_posture_cfg";
const POSTURE_PRESET_KEY = "totonou_time_posture_preset";
const TIBET_ENABLED_KEY = "totonou_time_tibet_enabled";
const TIBET_CFG_KEY = "totonou_time_tibet_cfg";
const WORKOUT_ENABLED_KEY = "totonou_time_workout_enabled";
const WORKOUT_CFG_KEY = "totonou_time_workout_cfg";
const TABATA_CFG_KEY = "totonou_time_tabata_cfg";
const TABATA_PRESET_KEY = "totonou_time_tabata_preset";
const PELVIC_CFG_KEY = "totonou_time_pelvic_cfg";
const PELVIC_STRETCH_ENABLED_KEY = "totonou_time_pelvic_stretch_enabled";
const PELVIC_STRETCH_CFG_KEY = "totonou_time_pelvic_stretch_cfg";
const SEATED_GLUTE_ENABLED_KEY = "totonou_time_seated_glute_enabled";
const SEATED_GLUTE_CFG_KEY = "totonou_time_seated_glute_cfg";
const SEATED_GLUTE_PRESET_KEY = "totonou_time_seated_glute_preset";
const IBS_STRETCH_ENABLED_KEY = "totonou_time_ibs_stretch_enabled";
const IBS_STRETCH_CFG_KEY = "totonou_time_ibs_stretch_cfg";
const IBS_STRETCH_PRESET_KEY = "totonou_time_ibs_stretch_preset";
const IBS_STRETCH_MODE_KEY = "totonou_time_ibs_stretch_mode";
const NORMAL_STRETCH_ENABLED_KEY = "totonou_time_normal_stretch_enabled";
const NORMAL_STRETCH_PRESET_KEY = "totonou_time_normal_stretch_preset";
const ERGO_CHECKS_KEY = "totonou_time_ergo_checks";
const HOUR_HEIGHT = 108; // px per hour (1.8px = 1min, 15min = 27px)

const CATEGORIES = {
  sleep:    { label: "睡眠・休息",       icon: "🌙", color: "var(--cat-sleep-border)" },
  meal:     { label: "食事・水分",       icon: "🍽️", color: "var(--cat-meal-border)" },
  exercise: { label: "運動・ストレッチ", icon: "🏃", color: "var(--cat-exercise-border)" },
  focus:    { label: "仕事・集中",       icon: "💼", color: "var(--cat-focus-border)" },
  relax:    { label: "リラックス・ケア", icon: "🌿", color: "var(--cat-relax-border)" },
  other:    { label: "その他",           icon: "📌", color: "var(--cat-other-border)" }
};

const MOOD_LABELS = {
  1: "つらい",
  2: "やや不調",
  3: "ふつう",
  4: "良好",
  5: "絶好調"
};

const MOOD_EMOJIS = {
  1: "😣",
  2: "😕",
  3: "🙂",
  4: "😊",
  5: "✨"
};

const BLOATING_LABELS = {
  none: "なし（ラク）",
  mild: "少し張る",
  strong: "強い・つらい"
};

const BOWEL_LABELS = {
  none: "出ていない",
  b1:   "タイプ1（コロコロ硬い）",
  b2:   "タイプ2（硬くボコボコ）",
  b3:   "タイプ3（やや硬め）",
  b4:   "タイプ4（理想・バナナ状）",
  b5:   "タイプ5（やや軟便）",
  b6:   "タイプ6（泥状・軟便）",
  b7:   "タイプ7（水様・下痢）",
  // Legacy compatibility
  good:  "タイプ4（理想・バナナ状）",
  hard:  "タイプ2（硬め）",
  loose: "タイプ6（軟便・下痢）"
};

const PAIN_LABELS = {
  none:     "なし",
  mild:     "少し痛い・違和感",
  moderate: "つらい・シクシク痛む",
  strong:   "強い痛み"
};

const STRESS_LABELS = {
  low:  "穏やか・リラックス",
  mid:  "ふつう",
  high: "緊張・ストレス高め"
};

const POSTURE_LABELS = {
  good:   "ラク（姿勢よし）",
  mild:   "少しこる・猫背気味",
  strong: "つらい（首肩ガチガチ）"
};

const SLEEPY_LABELS = {
  none:   "なし（頭スッキリ）",
  mild:   "少し眠い・ぼんやりする",
  strong: "強い眠気・ブレインフォグ"
};

const SITTING_LABELS = {
  short:     "少なめ（6時間未満）",
  mid:       "ふつう（6〜8時間）",
  long:      "長め（8〜10時間）",
  very_long: "とても長い（10時間以上）"
};

const SITTING_ACTIONS = [
  { id: "stand_break",        label: "⏰ 30〜45分ごとに立ち上がった" },
  { id: "seated_move",        label: "🪑 座ったまま坐骨ゆらゆら・かかと上げ" },
  { id: "stand_study",        label: "📖 立ち暗記・書見台を使った" },
  { id: "cushion_foot",       label: "🛋️ 家のクッション・足台を使った" },
  { id: "ergo_setup",         label: "📐 姿勢・モニター環境チェック" },
  { id: "pelvic_hip_stretch", label: "🦵 骨盤底・股関節ストレッチ" },
  { id: "pelvic_relax",       label: "🧘 骨盤底筋・脱力リセット" },
  { id: "warm_loose",         label: "🔥 仙骨・お腹温め／ゆるい服" },
  { id: "hip_gas_release",    label: "🌙 うつ伏せガス抜き" }
];

function normalizeBowel(val) {
  if (val === "good") return "b4";
  if (val === "hard") return "b2";
  if (val === "loose") return "b6";
  return val || "";
}

const SYMPTOM_TAGS = [
  { id: "after_meal_bloat", label: "食後に張り", trigger: true },
  { id: "gas",              label: "ガス多め", trigger: true },
  { id: "school_gas",       label: "学校・静かな場所でガス", trigger: true },
  { id: "clench",           label: "歯の噛みしめ・早食い", trigger: true },
  { id: "bad_posture",      label: "長時間座り・猫背（勉強等）", trigger: true },
  { id: "neck_stiff",       label: "首肩こり・スマホ首", trigger: true },
  { id: "eat_out",          label: "外食", trigger: true },
  { id: "wheat",            label: "小麦を食べた", trigger: true },
  { id: "dairy",            label: "乳製品", trigger: true },
  { id: "fatty",            label: "脂っこい食事", trigger: true },
  { id: "cold_drink",       label: "冷たい飲み物", trigger: true },
  { id: "caffeine",         label: "カフェイン", trigger: true },
  { id: "sweet_spike",      label: "甘い物・糖質単品", trigger: true },
  { id: "after_meal_sleepy", label: "食後の強い眠気・だるさ", trigger: true },
  { id: "brain_fog",        label: "ブレインフォグ（頭がぼんやり）", trigger: true },
  { id: "stress",           label: "ストレス高め", trigger: true },
  { id: "good_sleep",       label: "よく眠れた", trigger: false },
  { id: "light_belly",      label: "お腹が軽い", trigger: false },
  { id: "good_posture",     label: "姿勢・首がラク", trigger: false },
  { id: "private_ok",       label: "自分の時間を持てた", trigger: false }
];

const FODMAP_FOODS = [
  // 主食
  { id: "rice",      name: "白米・おにぎり",         category: "主食",       level: "low",  note: "最もお腹に優しく消化しやすい基本の主食", keywords: "ごはん 米 はくまい おにぎり" },
  { id: "oatmeal",   name: "オートミール（少量）",    category: "主食",       level: "low",  note: "水溶性食物繊維が豊富。1食30〜40g程度までが目安", keywords: "おーとみーる 麦" },
  { id: "soba",      name: "十割そば・米粉麺",        category: "主食",       level: "low",  note: "小麦不使用なら低FODMAP（つゆの玉ねぎ・にんにくに注意）", keywords: "そば 蕎麦 めん グルテンフリー" },
  { id: "wheat",     name: "小麦製品（パン・うどん・パスタ）", category: "主食", level: "high", note: "フルクタンを含み張りやすい。食べるなら量と頻度を調整", keywords: "ぱん うどん ぱすた ラーメン 小麦 こむぎ" },
  { id: "brownrice", name: "玄米・もち麦（多量）",    category: "主食",       level: "high", note: "不溶性食物繊維やフルクタンで便秘型でも張ることがある", keywords: "げんまい もちむぎ 雑穀" },

  // 野菜・きのこ
  { id: "spinach",   name: "ほうれん草・小松菜",      category: "野菜",       level: "low",  note: "味噌汁やお浸しに最適。柔らかく火を通すとより安心", keywords: "ほうれんそう こまつな 葉物" },
  { id: "carrot",    name: "にんじん・大根",          category: "野菜",       level: "low",  note: "低FODMAPの定番根菜。味噌汁の具におすすめ", keywords: "にんじん だいこん 根菜" },
  { id: "tomato",    name: "トマト・きゅうり・レタス", category: "野菜",      level: "low",  note: "生野菜は冷えやすいので常温や加熱がベター", keywords: "とまと きゅうり れたす サラダ" },
  { id: "eggplant",  name: "なす・ピーマン・かぼちゃ", category: "野菜",      level: "low",  note: "加熱して柔らかくするとお腹に優しい（かぼちゃは適量）", keywords: "なす ぴーまん かぼちゃ" },
  { id: "potato",    name: "じゃがいも・里芋",        category: "野菜",       level: "low",  note: "お腹に優しいイモ類（さつまいもは少量まで）", keywords: "じゃがいも さといも いも" },
  { id: "onion",     name: "玉ねぎ・長ねぎ（白い部分）", category: "野菜",    level: "high", note: "強い張り・ガスの定番トリガー。ねぎは青い部分だけならOK", keywords: "たまねぎ ねぎ ネギ 玉葱" },
  { id: "garlic",    name: "にんにく・にら",          category: "野菜",       level: "high", note: "少量でもガスが出やすい。風味づけはガーリックオイルで代用可", keywords: "にんにく ニラ ニンニク" },
  { id: "mushroom",  name: "きのこ類（えのき・しめじ・椎茸）", category: "野菜", level: "high", note: "ポリオール（マンニトール）が多く張りやすい", keywords: "きのこ えのき しめじ しいたけ エリンギ" },
  { id: "burdock",   name: "ごぼう・アスパラ・カリフラワー", category: "野菜", level: "high", note: "発酵性食物繊維が多くガスが発生しやすい", keywords: "ごぼう あすぱら かりふらわー" },
  { id: "cabbage",   name: "キャベツ・ブロッコリー（多量）", category: "野菜", level: "high", note: "少量ならOKなことも多いが、食べすぎると張りやすい", keywords: "きゃべつ ぶろっこりー" },

  // タンパク質・大豆・海藻
  { id: "meat_fish", name: "肉類・青魚（鮭・サバ・鶏むね）", category: "タンパク質", level: "low",  note: "低FODMAPで安心。トリプトファン・EPA/DHAが自律神経とセロトニンをサポート", keywords: "にく さかな 鶏肉 豚肉 牛肉 鮭 さば 青魚 イワシ 自律神経" },
  { id: "egg",       name: "卵（ゆで卵・味噌汁）",    category: "タンパク質", level: "low",  note: "低FODMAPで優秀なタンパク源。トリプトファン豊富で朝の自律神経スイッチに最適", keywords: "たまご 玉子 自律神経" },
  { id: "tofu",      name: "木綿豆腐（適量）",        category: "タンパク質", level: "low",  note: "水切りされている木綿は低FODMAP（絹ごしはやや多め注意）", keywords: "とうふ もめん 豆腐" },
  { id: "wakame",    name: "わかめ・あおさ",          category: "海藻",       level: "low",  note: "味噌汁の具に◎。水溶性食物繊維で便通をサポート", keywords: "わかめ あおさ 海藻" },
  { id: "natto",     name: "納豆・大豆・豆乳",        category: "タンパク質", level: "high", note: "オリゴ糖（GOS）が多く張り・ガスの原因になりやすい", keywords: "なっとう だいず とうにゅう 豆" },
  { id: "kombu_lot", name: "昆布の大量摂取・塩昆布・佃煮", category: "海藻",  level: "high", note: "昆布だしは◎だが、昆布本体や甘い佃煮の食べすぎは注意", keywords: "こんぶ しおこんぶ つくだに" },

  // 乳製品・発酵・調味料・外食
  { id: "miso",      name: "味噌・昆布だし",          category: "調味料",     level: "low",  note: "発酵でFODMAPが分解されており適量なら安心", keywords: "みそ だし 味噌汁" },
  { id: "basic_cond", name: "醤油・塩・酢・マヨネーズ・砂糖", category: "調味料", level: "low", note: "シンプルな基本調味料は低FODMAPで使いやすい", keywords: "しょうゆ しお す まよねーず さとう" },
  { id: "oil",       name: "エキストラバージンオリーブオイル", category: "油・調味料", level: "low", note: "便の滑りを良くする良質な脂。味噌汁に小さじ1が定番", keywords: "おりーぶおいる 油 オイル" },
  { id: "mochi",     name: "お餅・米粉パン・塩おにぎり", category: "主食・コンビニ", level: "low", note: "お米ベースで外出先やコンビニでも選びやすい安心食材", keywords: "もち こめこ おにぎり コンビニ" },
  { id: "yakizakana", name: "焼き魚定食・ゆで卵（外食/コンビニ）", category: "外食・コンビニ", level: "low", note: "素材そのままの和食は隠れFODMAPを避けやすい", keywords: "やきざかな ていしょく ゆでたまご コンビニ 外食" },
  { id: "reuteri",   name: "イヌリンなし・ロイテリヨーグルト36時間", category: "乳製品",    level: "low",  note: "イヌリン不使用でSIBO・ガス腹にやさしく、36時間発酵で乳糖・カゼインが分解されやすい。腸内環境・便通・口腔ケアをサポート（常温・小さじ1〜2を食後に様子見）", keywords: "よーぐると ロイテリ 発酵 イヌリンなし 36時間" },
  { id: "cheese",    name: "硬質チーズ（チェダー・パルメザン）", category: "乳製品", level: "low", note: "熟成により乳糖がほぼ抜けており比較的安心", keywords: "ちーず 乳製品" },
  { id: "sauce_mix", name: "市販のめんつゆ・焼肉のタレ・カレールー", category: "調味料・外食", level: "high", note: "隠れFODMAPの代表！玉ねぎ・にんにくエキスや果糖ブドウ糖液糖に注意", keywords: "めんつゆ たれ カレー ドレッシング 調味料" },
  { id: "honey_hfcs", name: "はちみつ・果糖ブドウ糖液糖", category: "甘味料", level: "high", note: "過剰な果糖（フルクトース）でガスや下痢の原因になりやすい", keywords: "はちみつ 蜂蜜 ジュース 甘い" },
  { id: "milk",      name: "牛乳・生クリーム・甘いラテ", category: "乳製品",   level: "high", note: "乳糖（ラクトース）で張り・下痢を起こしやすい", keywords: "ぎゅうにゅう みるく らて カフェラテ アイス" },
  { id: "kimchi",    name: "キムチ・にんにく入り漬物", category: "発酵",      level: "high", note: "唐辛子の刺激＋にんにく・玉ねぎでIBSの引き金になりやすい", keywords: "きむち 漬物 辛い" },

  // 果物・間食・甘味料
  { id: "banana",    name: "やや青めのバナナ・キウイ・みかん", category: "果物", level: "low", note: "低FODMAP果物。キウイは便秘型IBSの改善データあり（食後に少量）", keywords: "ばなな きうい みかん いちご" },
  { id: "senbei",    name: "おせんべい・和菓子・ダークチョコ", category: "間食", level: "low", note: "お米ベースやカカオ高配合は比較的安心（MMCのため食後に少量）", keywords: "せんべい わがし ちょこ お菓子" },
  { id: "nuts_small", name: "アーモンド・くるみ（少量・10粒まで）", category: "間食・栄養", level: "low", note: "マグネシウム・ビタミンEが自律神経の緊張緩和をサポート（多量は高FODMAP注意）", keywords: "あーもんど くるみ ナッツ マグネシウム 自律神経" },
  { id: "apple",     name: "りんご・梨・もも・スイカ", category: "果物",      level: "high", note: "果糖・ソルビトールが多くガスが溜まりやすい", keywords: "りんご なし もも すいか フルーツ" },
  { id: "sweetener", name: "人工甘味料（ソルビトール・キシリトール）", category: "甘味料", level: "high", note: "ガム・のど飴・ゼロカロリー飲料に多く含まれ、強い張りや下痢の原因に", keywords: "あめ がむ ゼロカロリー 甘味料 キシリトール" },

  // 飲み物
  { id: "warm_tea",  name: "白湯（人肌の温かさ）", category: "飲み物",  level: "low",  note: "効能：内臓を温めて胃腸の血流とぜん動を促し、刺激ゼロでMMCと便の水分を保つ基本の飲み物", keywords: "さゆ 白湯 お湯 水 MMC" },
  { id: "hojicha",   name: "温かいほうじ茶（無糖）", category: "飲み物", level: "low", note: "効能：焙煎でカフェイン・タンニンが少なく胃腸にやさしい＋香り成分ピラジンが自律神経リラックスをサポート", keywords: "ほうじちゃ ほうじ茶 お茶 自律神経" },
  { id: "mugicha",   name: "温かい麦茶（無糖）", category: "飲み物", level: "low", note: "効能：ノンカフェイン・低刺激で日中〜夜まで安心。香ばしい香り成分が血流とリラックスを助ける", keywords: "むぎちゃ 麦茶 お茶 ノンカフェイン" },
  { id: "mint_tea",  name: "ペパーミントティー（無糖）", category: "飲み物",  level: "low",  note: "効能：穏やかな抗菌・抗ガス作用と腸の平滑筋をゆるめる働きで張り・けいれん痛を緩和（逆流性食道炎は控えめ）", keywords: "みんと はーぶてぃー ペパーミント SIBO" },
  { id: "ginger_tea", name: "ジンジャーティー（無糖の生姜湯・薄め）", category: "飲み物", level: "low", note: "効能：体を芯から温め、穏やかな抗菌作用＋MMC（腸の掃除）を後押し。市販の甘い生姜湯はNG（胃が弱い日は控えめ）", keywords: "しょうが じんじゃー 生姜湯 SIBO MMC" },
  { id: "herb_tea",  name: "ルイボスティー・カモミールティー（薄め）", category: "飲み物", level: "low", note: "効能：ノンカフェインで自律神経リラックス＆睡眠リズムをサポート（カモミールは濃いめ注意・少量から）", keywords: "るいぼす かもみーる はーぶてぃー 自律神経 リラックス" },
  { id: "thyme_tea", name: "タイムティー・オレガノティー（無糖・薄め）", category: "飲み物", level: "low", note: "効能：穏やかな抗菌成分を含みSIBO時の食間サポートに（濃縮オイルは避け、薄めのお茶で少量から）", keywords: "たいむ おれがの はーぶてぃー SIBO 抗菌" },
  { id: "coffee",    name: "コーヒー・強い緑茶（空腹時）", category: "飲み物", level: "high", note: "カフェインやタンニンが腸を刺激。飲むなら食後に薄めを少量", keywords: "こーひー りょくちゃ カフェイン" },
  { id: "cold_bev",  name: "冷たい飲み物・炭酸飲料",  category: "飲み物",    level: "high", note: "冷えによる腸のけいれん・炭酸ガスによる張りの原因に", keywords: "つめたい たんさん ジュース ビール お酒" }
];

const IBS_PHASES = {
  p1: {
    id: "p1",
    short: "Phase 1",
    label: "Phase 1：消化力・自律神経",
    symptoms: "早食い・奥歯の噛みしめ・緊張や寝不足・猫背・食後の強い眠気やだるさ・胃もたれ・食後の張り／何から始めるか迷っている段階",
    actions: "食前の3呼吸（吐く息長め）・1口20〜30回よく噛む・食事中のがぶ飲み回避（水分は食間に温かい飲み物）・温かい汁物から食べる・猫背と噛みしめ解除・30〜45分ごとの立ち上がり・入浴と睡眠の確保",
    mechanism: "副交感神経（消化モード）がONになり胃酸・唾液・膵液の分泌が回復 → 食べ物が胃〜小腸で細かく分解・吸収され、小腸に未消化物が残らなくなる → 悪玉菌の腐敗ガス・SIBO発酵・空気飲み込み（呑気症）の『発生源そのもの』が減っていく",
    nextSign: "食前呼吸・よく噛む・着席リセットが1〜2週間定着し、食後の強い眠気や胃の重さが軽くなったら Phase 2 へ",
    desc: "まずは上流の消化力（食前呼吸・よく噛む・がぶ飲み回避）と自律神経・着席圧迫の解除に集中。他は6割でOKです。",
    recommended: ["sloweat", "relax", "self_wake", "sit_break", "neck_posture"],
    daily: ["electrolyte", "misoshiru", "toilet", "warmtea", "glucose_order", "posture_walk", "private_time"],
    avoid: {
      mmc: "まずは『よく噛む・食前呼吸』が先。空腹我慢で緊張が上がるならPhase 2から本格始動でOK",
      tibet: "まずは呼吸と上流の消化力を整える段階。余裕が出てからPhase 2で追加でOK",
      workout: "自律神経や消化力が弱っている時期は、強い筋トレ負荷より呼吸・姿勢・睡眠の回復を優先"
    },
    reuteriStatus: "avoid",
    reuteriBadge: "⏸️ まだお休み推奨",
    reuteriNote: "イヌリンなし・乳糖分解済みでも、まずは上流の消化力（噛む・食前呼吸・睡眠）を優先。最初から菌を足すと不調の原因が見えにくくなるためPhase 2以降が安心"
  },
  p2: {
    id: "p2",
    short: "Phase 2",
    label: "Phase 2：出口開通・MMC",
    symptoms: "便が出ない・コロコロ硬い（タイプ1〜2）・排便後の残便感・強くいきみがち／間食が多く食間（4〜5時間）が空かない・座るとガスが漏れやすい",
    actions: "朝イチ水分（便秘型は電解質ウォーター／下痢型は白湯）・みそ汁＋オリーブオイル小さじ1・食後30分以内の前かがみ＋足台トイレ（5分以内）・食事間隔4〜5時間＆夜間12時間空腹（MMC）・食後5〜10分歩行・骨盤底筋『5秒締め→10秒完全脱力』",
    mechanism: "朝の水分と胃結腸反射で直腸がスムーズに開き『隠れ便秘（残便）』が解消 → 出口の詰まりが取れることで腸全体の流れが復活し、空腹時の小腸お掃除波（MMC）が食べカスと余分な菌を大腸へ洗い流す → 直腸のRAIR（内側ロック緩み）の頻発とメタンガスの滞留が止まり、張りとガス漏れが減る",
    nextSign: "便通（タイプ3〜5）と食間4〜5時間が定着しても、食後すぐの張り・ガスが残るなら Phase 3 へ（張りが軽ければ Phase 4 へ）",
    desc: "大腸の出口（朝のトイレ・水分・油）と小腸のお掃除波（MMC：食間4〜5時間）を起動し、流れを作る段階です。",
    recommended: ["electrolyte", "misoshiru", "toilet", "mmc", "posture_walk"],
    daily: ["self_wake", "sloweat", "warmtea", "glucose_order", "sit_break", "neck_posture", "private_time", "relax", "tibet"],
    avoid: {
      workout: "出口とMMCのリズム作りが最優先。負荷の高い筋トレはお休みし、軽い歩行やチベット体操を優先"
    },
    reuteriStatus: "caution",
    reuteriBadge: "🧪 少量様子見OK",
    reuteriNote: "イヌリン不使用＆乳糖分解済みのため、便通が動き始めたら常温・小さじ1〜2を食後にテストOK（強い詰まりや張りが出る日はお休み）"
  },
  p3: {
    id: "p3",
    short: "Phase 3",
    label: "Phase 3：SIBO・ガス鎮静",
    symptoms: "食後すぐ〜2時間以内にお腹がパンパンに張る・ゴロゴロ鳴る・おならや学校でのガス漏れ不安が強い・ヨーグルトや食物繊維や玉ねぎで逆に悪化する",
    actions: "2〜4週間限定で高FODMAP（玉ねぎ・にんにく・きのこ・小麦・豆類・乳糖・人工甘味料）を控え、白米・卵・魚肉・低FODMAP野菜中心に。食間はペパーミントティーや無糖の薄め生姜湯＋MMC徹底。改善が乏しければ消化器内科でSIBO呼気試験・消泡剤・漢方（大建中湯等）を相談",
    mechanism: "小腸に増えた細菌・古細菌（SIBO/IMO）の『エサ』を一時的に断つことで、小腸内での急激な水素・メタン・硫化水素ガスの産生と浸透圧による水分引き込みが急減 → パンパンに引き伸ばされていた腸壁の炎症と『内臓知覚過敏（痛みの音量）』が静まり、食後の張り・下痢・ガス漏れ不安が鎮静化する",
    nextSign: "2〜4週間で張りやガスが明らかに軽くなったら Phase 4（再導入）へ（※変化が乏しい時は受診用メモで消化器内科へ相談）",
    desc: "2〜4週間限定で高FODMAPを控えつつMMCと消化力を徹底し、小腸の過剰発酵と過敏さを鎮める段階です。",
    recommended: ["mmc", "sloweat", "warmtea", "posture_walk", "sit_break"],
    daily: ["self_wake", "electrolyte", "misoshiru", "toilet", "glucose_order", "neck_posture", "private_time", "relax", "tibet"],
    avoid: {
      workout: "制限期はエネルギー不足や交感神経の緊張を避けるため、強い筋トレはお休みし軽い歩行・ストレッチに留める"
    },
    reuteriStatus: "caution",
    reuteriBadge: "🧪 少量テストOK",
    reuteriNote: "通常のヨーグルトと違い高FODMAP（イヌリン・乳糖）を抑えているため、SIBO鎮静期でも常温・小さじ1〜2を食後に相性テスト可（ロイテリ菌で楽になる人もいれば一時的に張る人もいるため、2〜3日様子見して悪化するなら中止）"
  },
  p4: {
    id: "p4",
    short: "Phase 4",
    label: "Phase 4：再導入・菌活・維持",
    symptoms: "強い張り・腹痛・便通の乱れが落ち着き（体調70%以上の日が増えた）、食事制限を緩めて食べられる食材や体力・ストレス耐性を広げたい段階",
    actions: "控えていたFODMAP食材を1品ずつ少量からテストして『◎OK／△少量／✕NG』を特定。水溶性食物繊維（PHGG・サイリウム）や菌株指定プロバイオティクス・イヌリンなしロイテリヨーグルト36時間を極少量から相性確認。有酸素運動・チベット体操・自律神経筋トレを週数回プラス",
    mechanism: "出口と小腸が落ち着いた状態で多様な食材と水溶性食物繊維を戻すことで、腸内細菌の多様性が回復し短鎖脂肪酸（酪酸など）が増えて腸粘膜のバリア機能が強化される → 運動でぜん動・血流・副交感神経が底上げされ、多少のストレスや外食でもぶり返しにくい『強い腸（寛解維持）』が定着する",
    nextSign: "体調が揺れた数日だけ Phase 1（消化力・呼吸）や Phase 2（MMC・トイレ）に戻してリセットすればOKです",
    desc: "張りが落ち着いたら1品ずつ再導入して食べられる食材を広げ、筋トレ・菌活（少量から）で強い腸を育てます。",
    recommended: ["sloweat", "mmc", "workout", "tibet"],
    daily: ["self_wake", "electrolyte", "misoshiru", "toilet", "warmtea", "glucose_order", "posture_walk", "sit_break", "neck_posture", "private_time", "relax"],
    avoid: {},
    reuteriStatus: "recommended",
    reuteriBadge: "⭐ Phase 4 推奨",
    reuteriNote: "張りが落ち着いたベストタイミング。常温・小さじ1〜2から食後に続け、問題なければ大さじ1〜2程度まで増やして腸内環境・便通・口腔ケアの維持に活用"
  }
};

const IBS_TYPES = {
  ibs_c: {
    label: "便秘型（IBS-C）",
    hint: "朝イチ電解質ウォーター・味噌汁＋オリーブオイル・食後トイレ・MMC（食事間隔）を重視します。",
    focusHabits: ["electrolyte", "misoshiru", "toilet", "mmc"],
    advice: "【便秘型ケア】朝イチの人肌の電解質ウォーター、オリーブオイル入り味噌汁、食後30分以内の前かがみ＋足台トイレがリズム作りの要です。"
  },
  ibs_d: {
    label: "下痢型（IBS-D）",
    hint: "腸を冷やさず刺激を避けるケア（自分で起きて余裕を作る・温かい白湯・よく噛む・自律神経リラックス）を重視します。にがり・油は控えめでOK。",
    focusHabits: ["self_wake", "warmtea", "sloweat", "relax"],
    advice: "【下痢型ケア】冷たい飲み物・カフェイン・脂っこい食事・人工甘味料を避け、朝の余裕時間＋温かい白湯とお米中心＋深呼吸で腸の過敏さをゆるめましょう（にがり・油は無理に入れなくてOK）。"
  },
  ibs_m: {
    label: "混合型（IBS-M）",
    hint: "自分で起きて体内時計を整え、その日の便通に合わせて油・にがりを調整しつつ生活リズムの一定化を重視します。",
    focusHabits: ["self_wake", "warmtea", "mmc", "relax"],
    advice: "【混合型ケア】毎朝自分で一定時刻に起きて体内時計を整え、硬めの日は水分＋オリーブオイルを足し、ゆるめの日は控えるなど柔軟に調整しましょう。"
  },
  gas: {
    label: "ガス・張り重視",
    hint: "低FODMAP食材選び、よく噛む（空気を飲まない）、食後の軽い歩行・姿勢＆噛みしめ解除、MMC（4〜5時間空腹）を最優先します。",
    focusHabits: ["mmc", "sloweat", "posture_walk", "warmtea"],
    advice: "【ガス・張りケア】玉ねぎ・きのこ・小麦・豆類を控え、食後のトイレリセット＆軽い歩行、食事間隔4〜5時間（MMC）を意識すると張りが軽くなりやすいです。"
  }
};

const IBS_SELF_CHECKS = [
  { id: "c1", text: "便がコロコロ・硬め（タイプ1〜2）や、出ない日が多い", weights: { ibs_c: 3, ibs_m: 1 } },
  { id: "c2", text: "排便後もスッキリせず残便感がある・強くいきみがち", weights: { ibs_c: 2, gas: 1 } },
  { id: "d1", text: "軟便・水様便（タイプ6〜7）が多く、急な便意に襲われる", weights: { ibs_d: 3, ibs_m: 1 } },
  { id: "d2", text: "食後や通勤・緊張する場面でお腹が痛くなりトイレへ駆け込む", weights: { ibs_d: 3 } },
  { id: "m1", text: "数日出ない（硬い）時期と、急にゆるくなる時期を行き来する", weights: { ibs_m: 4 } },
  { id: "g1", text: "食後すぐ〜2時間以内や夕方にお腹がパンパンに張る・ゴロゴロ鳴る", weights: { gas: 3, ibs_c: 1 } },
  { id: "g2", text: "ヨーグルト・食物繊維・玉ねぎ・小麦などで逆に張りやガスが増える", weights: { gas: 3, ibs_c: 1 } },
  { id: "g3", text: "便通の回数よりも、ガス・おなら・お腹の張りの苦しさが一番つらい", weights: { gas: 3 } },
  { id: "g4", text: "家では平気なのに、学校や静かな場所で食後に座っていると無意識にガスが気になる", weights: { gas: 4 } }
];

const IBS_TYPE_DETAILS = {
  ibs_c: {
    title: "便秘型（IBS-C）",
    summary: "腸の押し出す動きが弱まり、硬い便・出ない日・お腹の張りが続きやすいタイプ（IMO／メタン優位を伴うことも多い）。",
    signs: [
      "ブリストルタイプ1〜2（コロコロ・ボコボコ硬い）や排便のない日が多い",
      "排便してもスッキリせず残便感があり、お腹の張りや重だるさを伴う",
      "不溶性食物繊維（ごぼう・きのこ・玄米等）を急に増やすとかえって張る"
    ],
    mechanism: [
      "大腸の蠕動運動や小腸の掃除波（MMC）が弱まり、便が長く留まって水分が奪われる",
      "小腸〜大腸でメタン産生菌（IMO）が増えると、メタンガスが腸の動きにブレーキをかける"
    ],
    diet: [
      "朝イチの人肌の電解質ウォーター（白湯＋自然塩＋にがり1〜2滴）で腸に潤いと刺激を",
      "みそ汁（低FODMAP具材1〜2種でOK）＋エキストラバージンオリーブオイル小さじ1",
      "食事間隔を4〜5時間＋夜間12時間あけてMMC（お掃除）を働かせる（間食なし）"
    ],
    lifestyle: [
      "朝空腹時のチベット体操で腹圧と腸の血流をやさしく刺激",
      "朝食後15〜30分以内に「前かがみ＋足台」で5分以内のトイレ習慣（スマホなし）",
      "ぬるめの入浴・深呼吸で副交感神経を優位にし、腸の緊張をゆるめる"
    ]
  },
  ibs_d: {
    title: "下痢型（IBS-D）",
    summary: "腸のぜん動が過剰＋知覚過敏になりやすく、ストレス・冷え・食事の刺激に素早く反応するタイプ。",
    signs: [
      "ブリストルタイプ6〜7（泥状・水様）が多く、1日に何度もトイレへ行く",
      "食後・朝の外出前・緊張する場面で急な腹痛や便意が起きやすい",
      "冷たい飲み物・コーヒー・脂っこい食事・乳製品・人工甘味料で悪化しやすい"
    ],
    mechanism: [
      "自律神経の乱れ（腸脳相関）で腸が過剰に収縮し、水分を吸収する前に押し出してしまう",
      "小腸での水素・硫化水素優位のSIBOや、胆汁酸・乳糖・脂質の刺激が引き金になることも"
    ],
    diet: [
      "冷たい飲料・カフェイン・揚げ物・乳糖・人工甘味料を控え、温かい白湯・麦茶・ほうじ茶を軸に",
      "白米・卵・豆腐・脂の少ない肉魚など消化の良い低FODMAP食を中心に腹八分目",
      "にがりやオリーブオイルは無理に入れず、腸が落ち着いている日に少量から様子を見る"
    ],
    lifestyle: [
      "朝はバタバタせずトイレと深呼吸の余裕をスケジュールに組み込む",
      "4-7-8深呼吸や入浴で交感神経の高ぶり（緊張）を鎮める",
      "お腹・足首を冷やさない服装と、睡眠不足を避ける生活リズムを最優先"
    ]
  },
  ibs_m: {
    title: "混合型（IBS-M）",
    summary: "便秘（硬い・出ない）と下痢（ゆるい・腹痛）を数日〜数週間単位で交互に繰り返すタイプ。",
    signs: [
      "数日コロコロ便が続いたあと、急にゆるい便・腹痛に切り替わる",
      "硬い便が出た直後に、続けて軟便が出ることもある",
      "寝不足・外食・ストレスなど生活リズムの乱れが切り替えの引き金になりやすい"
    ],
    mechanism: [
      "自律神経の波や食事の刺激によって、大腸の動きが「停滞（便秘）」と「過剰（下痢）」の両極端に振れやすい",
      "便が詰まった反動で腸が強く収縮し、一時的に下痢になるケースも多い"
    ],
    diet: [
      "その日のブリストル記録に合わせて微調整：硬めなら水分＋オリーブオイルを足し、ゆるめなら控える",
      "基本は白米・温かい汁物・低FODMAP食材を土台にして腸への刺激を一定に保つ",
      "極端な絶食やドカ食いを避け、決まった時間に腹八分目で食べる"
    ],
    lifestyle: [
      "起床・食事・就寝の時刻をできるだけ一定にして体内時計（自律神経）を安定させる",
      "症状・きっかけタグを記録し、「切り替わる直前に何が起きたか」をトリガー分析で把握する",
      "調子が揺れ動く日は無理せず、深呼吸と入浴でリセットする"
    ]
  },
  gas: {
    title: "ガス・張り重視",
    summary: "便通の回数以上に、食後の膨満感・ゴロゴロ音・学校や静かな場所での無意識なガス不安が目立つタイプ（SIBOや緊張性呑気症と重なりやすい）。",
    signs: [
      "朝は比較的平気でも、食後すぐ〜夕方にかけてお腹がパンパンに張る",
      "家では起きないのに、学校や静かな教室で椅子に座っているとガスが出やすい・気になる",
      "玉ねぎ・にんにく・きのこ・小麦・納豆・ヨーグルト・炭酸・ガム等で逆に苦しくなる"
    ],
    mechanism: [
      "小腸に細菌が増えすぎるSIBOでは食べ物が急速に発酵し、食後の胃結腸反射＋猫背の腹圧で押し出されやすい",
      "緊張による無意識の歯の噛みしめ・早食い（呑気症）や、予期不安・骨盤底筋の疲労が重なって起きる"
    ],
    diet: [
      "MMC（食事間隔4〜5時間・夜間12時間空腹・間食なし）を最優先し、小腸の掃除を止めない",
      "高FODMAP食材（玉ねぎ・きのこ・小麦・豆類・人工甘味料）を控え、マイ相性リストで安全食材を特定",
      "よく噛んでゆっくり食べ、炭酸飲料・ストロー飲み・汁物のすすり飲みを避ける"
    ],
    lifestyle: [
      "昼食後はすぐ座り込まずにトイレでガス抜きリセット＋5〜10分軽く歩く",
      "授業中は「上下の歯を離す・骨盤を立てる・長い息を吐く」＋ウエストの締め付けをゆるめる",
      "1日1回の骨盤底筋ケア（5秒締めて10秒ゆるめる）と、チベット体操・深呼吸で腸の緊張をほぐす"
    ]
  }
};

const EVENT_HABIT_MATCHERS = [
  { habitId: "self_wake",    pattern: /起床|朝日|自分で起/ },
  { habitId: "electrolyte",  pattern: /電解質|白湯/ },
  { habitId: "tibet",        pattern: /チベット/ },
  { habitId: "misoshiru",    pattern: /味噌汁|みそ汁/ },
  { habitId: "toilet",       pattern: /トイレ/ },
  { habitId: "warmtea",      pattern: /麦茶|ほうじ茶|ペパーミント|温かい白湯|生姜|ジンジャー/ },
  { habitId: "posture_walk", pattern: /散歩|歩く|ガス抜き|骨盤/ },
  { habitId: "sit_break",    pattern: /立ち上が|座り|着席|クッション|立ち暗記|骨盤底/ },
  { habitId: "neck_posture", pattern: /姿勢|猫背|首|胸開|チンタック/ },
  { habitId: "workout",      pattern: /筋トレ|腕立て|プランク|背筋|スクワット|肩回し|首回し|片足立ち|背伸び/ },
  { habitId: "private_time", pattern: /プライベート|自由時間|趣味|リフレッシュ|自分の時間/ },
  { habitId: "relax",        pattern: /入浴|湯船|半身浴|深呼吸/ }
];

const HABITS = [
  {
    id: "self_wake",
    icon: "⏰",
    title: "自分で起きて朝日を浴び、余裕をもって動く",
    sub: "アラームで自分で起きる・カーテンを開ける・朝イチ水分とトイレの余裕時間を確保",
    benefit: "体内時計と自律神経の切り替えを穏やかに整え、「待ち」ではなく「自分で腸をコントロールしている」という安心感が朝のバタバタや学校での予期不安を防ぎます",
    guideLink: { tab: "autonomic", subTab: "food", sectionId: "guideAutonomicMorning", label: "📖 ガイド", title: "朝の自律神経スイッチ（起床・朝日）ガイドを開く" }
  },
  {
    id: "electrolyte",
    icon: "💧",
    title: "朝イチの水（常温・冷水・白湯）／自家製電解質ウォーター",
    sub: "手軽な常温水・冷たい水でもOK（＋自然塩ひとつまみ＋にがり1〜2滴／下痢型は水・白湯のみ）",
    benefit: "睡眠中の水分を補い胃結腸反射（腸のスイッチ）を入れます。便秘型は冷たい水の刺激が効くことも（下痢型・冷えやすい日は常温〜白湯が安心）",
    guideLink: { tab: "recipes", sectionId: "guideRecipeElectrolyte", label: "📖 ガイド", title: "朝イチの水・自家製電解質ウォーターのガイドを開く" }
  },
  {
    id: "tibet",
    icon: "🧘",
    title: "チベット体操・軽いストレッチ（空腹時）",
    sub: "各3〜5回など無理のない回数で（めまい時は第1を省略OK）",
    benefit: "お腹周りの血流と腹圧を整え、腸の押し出す動き（蠕動運動）と自律神経の切り替えを助けます",
    toolLink: { tab: "tibet", sectionId: "toolTibetPanel", label: "🧘 実践", title: "チベット体操ガイド＆タイマーを開く" }
  },
  {
    id: "misoshiru",
    icon: "🥣",
    title: "みそ汁（低FODMAP・具は1〜2種でOK）",
    sub: "昆布だし・汁控えめ（わかめ・木綿豆腐・卵・ほうれん草・大根・にんじん・里芋・青ねぎ等／おすすめトッピング：オリーブオイルなどの良質な油を小さじ1）",
    benefit: "わかめ(便軟化・Mg)／豆腐・卵(自律神経・血糖安定)／ほうれん草(疲労回復)／大根・にんじん(消化・粘膜保護)で無理なく腸を整えます（お好みで良質な油を足すと便の滑りもサポート）",
    guideLink: { tab: "recipes", sectionId: "guideRecipeMisoshiru", label: "📖 ガイド", title: "低FODMAPみそ汁×オリーブオイルのガイドを開く" }
  },
  {
    id: "toilet",
    icon: "🚽",
    title: "食後30分以内のトイレタイム（5分以内）",
    sub: "前かがみ＋足台・スマホなし・出なくても5分で切り上げ",
    benefit: "食後の「胃結腸反射」を活かし、直腸をまっすぐにして骨盤底筋を守りながら自然な排便・ガス抜きリズムを作ります",
    guideLink: { tab: "posturesit", subTab: "sitting", sectionId: "guideToiletPosture", label: "📖 ガイド", title: "トイレ（排便姿勢）ガイドを開く" },
    toolLink: { tab: "toilet", sectionId: "toolToiletTimerBox", label: "🚽 実践", title: "朝のトイレ5分タイマーを開く" }
  },
  {
    id: "warmtea",
    icon: "🍵",
    title: "日中の適度な水分補給（◎最も効果的：無糖の温かい飲み物）",
    sub: "こまめにひと口ずつ目安6〜8杯（一気飲みNG）。常温〜温かい飲み物を基本に（◎ベスト：白湯・温かいほうじ茶・麦茶・ルイボス／張り時はペパーミント・無糖生姜湯／食後に薄い緑茶）。冷たい飲み物は暑い日・外出先などで氷少なめ・ひと口ずつならOK",
    benefit: "【最も効能が高い方法】人肌〜温かい無糖飲料をこまめに飲むことで内臓を冷やさず腸の血流・便の水分・MMC・副交感神経リラックスを最大限にサポート（冷たい飲み物の一気飲みは腸のけいれんや呑気症を招きやすいため、冷たい時は口で温めながらゆっくり）",
    guideLink: { tab: "recipes", sectionId: "guideRecipeDrinks", label: "📖 ガイド", title: "日中のおすすめ飲み物と効能ガイドを開く" }
  },
  {
    id: "glucose_order",
    icon: "📈",
    title: "血糖値ケア（汁・タンパク質→主食の順で食べる）",
    sub: "温かい味噌汁・卵・魚肉を先に数口→白米へ／糖質単品食い・朝食抜きを避ける",
    benefit: "食後の血糖値スパイクを防ぎ、強い眠気・だるさ・イライラと交感神経の過剰反応を抑え、朝のタンパク質で自律神経も整えます",
    guideLink: { tab: "autonomic", subTab: "glucose", sectionId: "guideGlucoseSpike", label: "📖 ガイド", title: "血糖値スパイク対策ガイドを開く" }
  },
  {
    id: "mmc",
    icon: "🧹",
    title: "食事間隔4〜5時間＋おやつは食後少量（MMC）",
    sub: "空腹間食なし（甘みは食後すぐ少量）・就寝3〜4時間前までに夕食",
    benefit: "小腸のお掃除波（MMC）と血糖値の安定を両立させ、SIBO・ガス溜まり・食後の張りの元を洗い流します",
    guideLink: { tab: "mmc", sectionId: "guideMmcOverview", label: "📖 ガイド", title: "MMC（腸のお掃除）ガイドを開く" }
  },
  {
    id: "sloweat",
    icon: "🍚",
    title: "消化力ケア（食前呼吸・よく噛む・食事中がぶ飲みしない）",
    sub: "食前に3回吐く・1口20〜30回よく噛む・食事中の水分は控えめに（胃酸を薄めない）・すすらず腹八分目",
    benefit: "副交感神経（消化モード）をONにして胃酸・消化酵素の働きを高め、小腸に未消化物を残さないことで、悪玉菌の腐敗ガス・SIBO発酵・呑気症をまとめて防ぎます",
    guideLink: { tab: "roadmap", subTab: "plan", sectionId: "guideUpperDigestion", label: "📖 ガイド", title: "上流の消化力ケア5ルールを開く" }
  },
  {
    id: "posture_walk",
    icon: "🚶",
    title: "食後10分以内に少し歩く・骨盤立て＆噛みしめ解除",
    sub: "食後5〜10分立つ／歩く・坐骨で骨盤を立てる・上下の歯を離す",
    benefit: "食後高血糖の予防とガス抜きの一石二鳥になり、猫背による腹圧や無意識の噛みしめ呑気症を和らげます",
    guideLink: { tab: "schoolgas", subTab: "school", sectionId: "guideAfterMealRule", label: "📖 ガイド", title: "食後の5分ルール＆噛みしめ解除ガイドを開く" }
  },
  {
    id: "sit_break",
    icon: "🪑",
    title: "着席時間対策（30〜45分ごとに立ち上がる・座り環境ケア）",
    sub: "家勉強は30〜45分ごとに2分立つ／立ち暗記・授業中は座ったまま坐骨ゆらゆら＆かかと上げ・足を組まない坐骨座り",
    benefit: "連続座位による陰部神経・骨盤底筋の圧迫疲労と血流低下を防ぎ、無意識のガス漏れ予防・下半身の巡り・集中力リセットにつながります",
    guideLink: { tab: "posturesit", subTab: "sitting", sectionId: "guideSittingSimulator", label: "📖 ガイド", title: "適切な座り方・着座環境ガイドを開く" },
    toolLink: { tab: "pelvic", sectionId: "sitTimerBox", label: "🪑 実践", title: "30/45分 立ち上がりリセットタイマーを開く" }
  },
  {
    id: "neck_posture",
    icon: "🧍",
    title: "猫背・ストレートネックリセット（胸開き・あご引き）",
    sub: "1時間に1回胸を開く・チンタック・スマホやPC画面を目線に近づける",
    benefit: "胸郭・横隔膜と首の迷走神経への圧迫をほどき、深い呼吸・首肩こり予防・副交感神経の安定につなげます",
    guideLink: { tab: "autonomic", subTab: "posture", sectionId: "guidePostureOverview", label: "📖 ガイド", title: "姿勢・猫背・スマホ首ガイドを開く" },
    toolLink: { tab: "posture", preset: "hourly_quick", sectionId: "posturePresetBar", label: "🧍 実践", title: "1時間に1回・胸開き＆チンタックを実践する" }
  },
  {
    id: "workout",
    icon: "💪",
    title: "自律神経に効く筋トレ（腕立て・プランク・スクワット等）",
    sub: "10種目からできるものを選んで無理なく実践（筋トレ＋首肩・背伸び・首トレ）",
    benefit: "大きな筋肉と体幹を動かすことで血流促進・セロトニン活性・血糖値安定・姿勢改善につながり、自律神経の切り替えと深い睡眠を支えます",
    guideLink: { tab: "autonomic", subTab: "exercise", sectionId: "guideWorkoutList", label: "📖 ガイド", title: "自律神経に効く筋トレ10種ガイドを開く" },
    toolLink: { tab: "workout", sectionId: "workoutStandardPane", label: "💪 実践", title: "自律神経筋トレ（12ステップ）を開く" }
  },
  {
    id: "private_time",
    icon: "🕊️",
    title: "自分のためのプライベートタイム（脳と心をオフにする）",
    sub: "15〜30分でも義務やSNS比較から離れ、好きな音楽・趣味・ぼーっとする時間を罪悪感なく味わう",
    benefit: "「休んでもいい」という安心感が脳の過緊張とコルチゾールを下げ、副交感神経（迷走神経）を優位に。腸脳相関によるお腹の張り・過敏さ・噛みしめを和らげ、睡眠の質と回復力を高めます",
    guideLink: { tab: "autonomic", subTab: "food", sectionId: "guidePrivateTime", label: "📖 ガイド", title: "質の高いプライベートタイムのコツを開く" }
  },
  {
    id: "relax",
    icon: "🛁",
    title: "入浴・深呼吸・十分な睡眠で自律神経ケア",
    sub: "ぬるめの入浴・4-7-8呼吸・起床と就寝のリズムを整える",
    benefit: "副交感神経（迷走神経）を優位にして腸の知覚過敏やけいれんを鎮め、夜間のMMCと翌日の便通を整えます",
    guideLink: { tab: "autonomic", subTab: "food", sectionId: "guideAutonomicNight", label: "📖 ガイド", title: "夜の自律神経ケア（入浴・睡眠）ガイドを開く" },
    toolLink: { tab: "breathe", sectionId: "toolBreathePanel", label: "🫧 実践", title: "4-7-8 深呼吸タイマーを開く" }
  }
];

const PRESET_META = [
  {
    key: "ibs_care",
    icon: "🥣",
    name: "腸内環境スケジュール（IBS-C / SIBO / MMC最適化）",
    desc: "朝イチ電解質ウォーター、チベット体操、昆布だしみそ汁＋オリーブオイル、食後トイレ、食事間隔4〜5時間＋夜間12.5時間空腹（MMC）を最適化。",
    featured: true
  },
  {
    key: "sos_gentle",
    icon: "🛌",
    name: "お腹がつらい日の省エネ腸ケアプラン",
    desc: "張り・腹痛・不調の日に無理せず腸を休める省エネ設計。温かい白湯、消化の良いお米中心、こまめな深呼吸・温め・早めの就寝を優先。",
    featured: false
  },
  {
    key: "school_gas",
    icon: "🏫",
    name: "学校・通学日のガス＆腸ケアプラン",
    desc: "朝のトイレリセット、昼食後のガス抜き＋軽い歩行、授業中の噛みしめ解除・呼吸リセット、帰宅後のリラックスと夜間MMCを組み込んだ通学向けプラン。",
    featured: false
  },
  {
    key: "weekday",
    icon: "☀️",
    name: "基本の整えルーティン（平日）",
    desc: "朝の日光・白湯、3食、午後の小休憩・ストレッチ、入浴・デジタルデトックス、7.5時間睡眠のバランス型。",
    featured: false
  },
  {
    key: "recovery",
    icon: "🌿",
    name: "疲労回復・ゆったり休日",
    desc: "十分な睡眠と15分のパワーナップ、軽い散歩、湯船でリラックスする回復重視プラン。",
    featured: false
  },
  {
    key: "focus",
    icon: "⚡",
    name: "集中＆パフォーマンス重視",
    desc: "90分集中＋15分休憩のリズムで疲れを溜めず、運動と早めの就寝で翌日へつなぐプラン。",
    featured: false
  }
];

const TEMPLATE_ICONS = ["🥣", "🌿", "☀️", "💼", "🛌", "🏃", "⚡", "🌙", "⭐", "🍵"];

const TEMPLATES = {
  ibs_care: [
    { title: "睡眠（朝まで・夜間MMC）",     category: "sleep",    start: "00:00", end: "06:30", note: "夜間の空腹時間で小腸のお掃除（MMC）がしっかり働きます" },
    { title: "自分で起床・朝日・電解質ウォーター", category: "relax", start: "06:30", end: "06:45", note: "自分で起きて朝日を浴び、白湯200〜250ml＋自然塩ひとつまみ＋にがり1〜2滴をゆっくり" },
    { title: "チベット体操（空腹時）",      category: "exercise", start: "06:50", end: "07:05", note: "各3〜5回から無理なく。めまい時は第1を省略OK" },
    { title: "朝食（みそ汁＋お米）",        category: "meal",     start: "07:15", end: "07:45", note: "昆布だし・汁控えめ・家にある低FODMAP具材1〜2種＋オリーブオイル小さじ1" },
    { title: "朝のトイレタイム",           category: "relax",    start: "07:55", end: "08:05", note: "食後30分以内・5分以内・前かがみ＋足台・スマホなし" },
    { title: "午前の集中タイム①（MMC中）",  category: "focus",    start: "09:00", end: "10:30", note: "食後90〜120分でMMCお掃除開始。間食なしでキープ" },
    { title: "小休憩・温かい白湯／麦茶",    category: "relax",    start: "10:30", end: "10:45", note: "無糖の温かい飲み物のみ（MMCを止めない）＋伸び・深呼吸" },
    { title: "午前の集中タイム②",           category: "focus",    start: "10:45", end: "12:00", note: "朝食から4時間15分あけて昼食へ" },
    { title: "昼食（お米＋低FODMAP中心）",  category: "meal",     start: "12:00", end: "12:45", note: "よく噛んでゆっくり。食後は軽く歩くとガスが抜けやすい" },
    { title: "食後の軽い散歩・目休め",      category: "exercise", start: "12:50", end: "13:10", note: "軽く歩くとガスが抜けやすい" },
    { title: "午後の作業タイム①（MMC中）",  category: "focus",    start: "13:30", end: "15:00", note: "食後90分〜お掃除タイム。間食は控える" },
    { title: "温かいほうじ茶休憩（無糖）",   category: "relax",    start: "15:00", end: "15:15", note: "無糖のほうじ茶や白湯でひと息（おやつなしでMMC維持）" },
    { title: "午後の作業タイム②",           category: "focus",    start: "15:15", end: "17:15", note: "昼食から5時間15分あけて夕食へ" },
    { title: "夕食（お米＋温かい汁物）",    category: "meal",     start: "18:00", end: "18:45", note: "腹八分目。イヌリンなし・ロイテリ36hを食べるなら食後すぐ常温・小さじ1〜2で（就寝3〜4時間前までに終えて夜間MMC確保）" },
    { title: "入浴（お腹を温める）",        category: "relax",    start: "21:00", end: "21:40", note: "ぬるめのお湯で副交感神経を優位に" },
    { title: "深呼吸・就寝準備",           category: "relax",    start: "22:00", end: "22:45", note: "照明を落としスマホを控える" },
    { title: "就寝",                       category: "sleep",    start: "23:00", end: "24:00", note: "おやすみなさい" }
  ],
  sos_gentle: [
    { title: "たっぷり睡眠・起床はゆっくり", category: "sleep",    start: "00:00", end: "07:30", note: "無理に早起きせず体を休める" },
    { title: "温かい白湯（ゆっくり1杯）",    category: "relax",    start: "07:30", end: "07:50", note: "下痢や腹痛がある日はにがり抜きで人肌の白湯のみ" },
    { title: "消化に優しい朝食（おかゆ・味噌汁）", category: "meal", start: "08:00", end: "08:30", note: "よく噛んで少量から。冷たい飲み物・カフェインはお休み" },
    { title: "お腹を温めて深呼吸・横になる", category: "relax",    start: "09:30", end: "10:15", note: "4-7-8呼吸＋「の」の字マッサージまたはカイロで温め" },
    { title: "軽めの作業・最低限の用事のみ", category: "focus",    start: "10:30", end: "12:00", note: "今日は完璧を目指さず6割でOK" },
    { title: "昼食（白米＋消化の良い具材）", category: "meal",     start: "12:30", end: "13:15", note: "腹七〜八分目。脂っこいもの・高FODMAPは避ける" },
    { title: "食後の休息・軽い散歩（無理なく）", category: "relax", start: "13:30", end: "14:15", note: "横になって休むか、張りが気になれば室内で軽く歩く" },
    { title: "温かいほうじ茶／ペパーミントティー", category: "relax", start: "15:30", end: "15:50", note: "無糖の温かい飲み物で腸をゆるめる（間食はお休み）" },
    { title: "早めの夕食（お腹に優しいメニュー）", category: "meal", start: "18:00", end: "18:45", note: "温かい汁物とお米中心。寝るまでに腸をしっかり休める" },
    { title: "ぬるめの入浴（お腹を温める）", category: "relax",    start: "20:30", end: "21:10", note: "38〜40℃で副交感神経を優位に" },
    { title: "スマホOFF・深呼吸",            category: "relax",    start: "21:30", end: "22:00", note: "今日もよく頑張りました。早めに休む準備を" },
    { title: "早めの就寝",                  category: "sleep",    start: "22:00", end: "24:00", note: "しっかり回復" }
  ],
  school_gas: [
    { title: "睡眠（朝まで・夜間MMC）",     category: "sleep",    start: "00:00", end: "06:30", note: "夜間の空腹時間で小腸のガス・食べカスをリセット" },
    { title: "自分で起床・朝日・温かい白湯", category: "relax",    start: "06:30", end: "06:45", note: "自分で起きてカーテンを開け、白湯をゆっくり1杯。登校前のトイレ余裕時間を確保" },
    { title: "朝食（白米＋低FODMAP中心）",  category: "meal",     start: "06:55", end: "07:20", note: "よく噛んで汁物はすすらない。牛乳・小麦・玉ねぎは控えめ" },
    { title: "登校前のトイレ・ガスリセット", category: "relax",    start: "07:25", end: "07:35", note: "食後の胃結腸反射を活用。前かがみ＋足台・5分以内" },
    { title: "登校・午前の授業（噛みしめ注意）", category: "focus", start: "08:30", end: "12:15", note: "休み時間ごとに上下の歯を離す・骨盤を立てる・長い息を吐く" },
    { title: "昼食（よく噛んで・すすらない）", category: "meal",    start: "12:15", end: "12:45", note: "早食いによる空気飲み込み（呑気症）を防止。冷たい飲料は控えめ" },
    { title: "昼休みトイレリセット＆少し歩く", category: "exercise", start: "12:45", end: "13:05", note: "5時間目前にトイレでガス抜き＋廊下を少し歩いて腹圧を解放" },
    { title: "午後の授業（こっそり深呼吸）", category: "focus",    start: "13:15", end: "15:30", note: "不安になったら「鼻4秒→口7秒吐く」＆ウエストを少し緩める" },
    { title: "帰宅・温かいほうじ茶＆ガス抜き", category: "relax",   start: "16:30", end: "17:00", note: "間食なしでMMCキープ。仰向けガス抜きポーズや骨盤底筋ケア" },
    { title: "夕食（お米＋温かい汁物）",    category: "meal",     start: "18:30", end: "19:15", note: "腹八分目・低FODMAP中心。翌朝まで11〜12時間の夜間MMC確保" },
    { title: "入浴（お腹を温める）",        category: "relax",    start: "21:00", end: "21:35", note: "学校の緊張を湯船でリセット" },
    { title: "深呼吸・就寝準備",            category: "relax",    start: "22:00", end: "22:30", note: "スマホを控え、リラックスして眠りへ" },
    { title: "就寝",                       category: "sleep",    start: "22:30", end: "24:00", note: "おやすみなさい" }
  ],
  weekday: [
    { title: "睡眠（朝まで）",         category: "sleep",    start: "00:00", end: "06:30", note: "起きる時間を一定にすると体内時計が整います" },
    { title: "起床・白湯・朝日を浴びる", category: "relax",    start: "06:30", end: "07:00", note: "カーテンを開けてコップ1杯の白湯を飲む" },
    { title: "軽いストレッチ・散歩",    category: "exercise", start: "07:00", end: "07:25", note: "肩甲骨と股関節をほぐす" },
    { title: "朝食",                   category: "meal",     start: "07:30", end: "08:00", note: "タンパク質と温かい汁物を意識" },
    { title: "午前の集中タイム①",       category: "focus",    start: "09:00", end: "10:30", note: "大事なタスクから着手" },
    { title: "小休憩・水分補給",        category: "relax",    start: "10:30", end: "10:45", note: "立ち上がって遠くを見る・深呼吸" },
    { title: "午前の集中タイム②",       category: "focus",    start: "10:45", end: "12:15", note: "" },
    { title: "昼食（ゆっくり咀嚼）",     category: "meal",     start: "12:15", end: "13:00", note: "スマホを置いて食べる" },
    { title: "パワーナップ（仮眠・目休め）", category: "sleep", start: "13:00", end: "13:20", note: "15〜20分以内で午後の眠気を防ぐ" },
    { title: "午後の作業タイム①",       category: "focus",    start: "13:30", end: "15:15", note: "" },
    { title: "おやつ・肩首ストレッチ",   category: "exercise", start: "15:15", end: "15:30", note: "水分補給も忘れずに" },
    { title: "午後の作業タイム②",       category: "focus",    start: "15:30", end: "17:30", note: "明日の予定を軽く整理して終了" },
    { title: "夕食",                   category: "meal",     start: "19:00", end: "19:45", note: "就寝3時間前までに済ませると快眠" },
    { title: "入浴（湯船でリラックス）", category: "relax",    start: "21:00", end: "21:40", note: "38〜40℃のお湯に15分ほど浸かる" },
    { title: "デジタルデトックス・読書", category: "relax",    start: "22:00", end: "22:50", note: "照明を少し落として副交感神経を優位に" },
    { title: "就寝",                   category: "sleep",    start: "23:00", end: "24:00", note: "おやすみなさい" }
  ],
  recovery: [
    { title: "たっぷり睡眠",           category: "sleep",    start: "00:00", end: "08:00", note: "アラームなし・または穏やかな音で起床" },
    { title: "白湯・深呼吸・ゆっくり朝食", category: "meal",   start: "08:15", end: "09:00", note: "胃腸にやさしいメニュー" },
    { title: "自然の中を散歩",         category: "exercise", start: "10:00", end: "10:45", note: "マイペースに歩いてセロトニン補給" },
    { title: "好きなこと・のんびり時間", category: "relax",    start: "11:00", end: "12:30", note: "音楽・読書・カフェなど" },
    { title: "昼食",                   category: "meal",     start: "12:30", end: "13:30", note: "" },
    { title: "お昼寝（リラックス）",     category: "sleep",    start: "14:00", end: "14:30", note: "30分以内で夜の睡眠を妨げないように" },
    { title: "軽いヨガ・ストレッチ",    category: "exercise", start: "16:30", end: "17:00", note: "呼吸を止めずにじんわり伸ばす" },
    { title: "夕食",                   category: "meal",     start: "18:30", end: "19:30", note: "" },
    { title: "長めの半身浴・セルフケア", category: "relax",    start: "20:30", end: "21:30", note: "アロマや保湿でゆったり" },
    { title: "就寝前の静かな時間",      category: "relax",    start: "21:45", end: "22:30", note: "今日のよかったことを1つ思い出す" },
    { title: "早めの就寝",             category: "sleep",    start: "22:30", end: "24:00", note: "しっかり回復" }
  ],
  focus: [
    { title: "睡眠（朝まで）",         category: "sleep",    start: "00:00", end: "06:00", note: "" },
    { title: "起床・朝日・水分補給",    category: "relax",    start: "06:00", end: "06:20", note: "" },
    { title: "朝トレ・有酸素運動",      category: "exercise", start: "06:20", end: "07:00", note: "脳の血流をアップして集中力向上" },
    { title: "朝食（高タンパク）",      category: "meal",     start: "07:10", end: "07:45", note: "" },
    { title: "ディープワーク①",         category: "focus",    start: "08:30", end: "10:00", note: "通知オフで最重要タスクに集中" },
    { title: "リフレッシュ休憩",        category: "relax",    start: "10:00", end: "10:15", note: "深呼吸＋コップ1杯の水" },
    { title: "ディープワーク②",         category: "focus",    start: "10:15", end: "11:45", note: "" },
    { title: "昼食（血糖値ゆるやか）",   category: "meal",     start: "12:00", end: "12:45", note: "野菜から先に食べると午後の眠気防止" },
    { title: "パワーナップ",           category: "sleep",    start: "12:50", end: "13:10", note: "15〜20分目を閉じる" },
    { title: "ディープワーク③",         category: "focus",    start: "13:30", end: "15:00", note: "" },
    { title: "ストレッチ＆小休憩",      category: "exercise", start: "15:00", end: "15:15", note: "肩回し・屈伸" },
    { title: "ミーティング・連絡・整理", category: "focus",    start: "15:15", end: "17:00", note: "" },
    { title: "夕食",                   category: "meal",     start: "18:30", end: "19:15", note: "" },
    { title: "入浴・クールダウン",      category: "relax",    start: "20:30", end: "21:15", note: "" },
    { title: "自由時間・明日の準備",    category: "relax",    start: "21:15", end: "22:20", note: "" },
    { title: "就寝",                   category: "sleep",    start: "22:30", end: "24:00", note: "7.5時間睡眠を確保" }
  ]
};

// --- Utilities ---
function formatDateKey(date) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

function parseDateKey(key) {
  const [y, m, d] = key.split("-").map(Number);
  return new Date(y, m - 1, d);
}

function formatDateJapanese(key) {
  const date = parseDateKey(key);
  const weekdays = ["日", "月", "火", "水", "木", "金", "土"];
  const m = date.getMonth() + 1;
  const d = date.getDate();
  const w = weekdays[date.getDay()];
  const todayKey = formatDateKey(new Date());
  const suffix = key === todayKey ? "（今日）" : "";
  return `${m}月${d}日 (${w})${suffix}`;
}

function timeToMins(timeStr) {
  if (!timeStr) return 0;
  const [h, m] = timeStr.split(":").map(Number);
  return h * 60 + m;
}

function minsToTime(mins) {
  const clamped = Math.max(0, Math.min(1440, mins));
  const h = Math.floor(clamped / 60);
  const m = clamped % 60;
  return `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}`;
}

function formatDuration(mins) {
  if (mins <= 0) return "0分";
  const h = Math.floor(mins / 60);
  const m = mins % 60;
  if (h === 0) return `${m}分`;
  if (m === 0) return `${h}時間`;
  return `${h}時間${m}分`;
}

function uid() {
  return "ev_" + Date.now().toString(36) + "_" + Math.random().toString(36).slice(2, 7);
}

function escapeHtml(str) {
  return String(str)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}
