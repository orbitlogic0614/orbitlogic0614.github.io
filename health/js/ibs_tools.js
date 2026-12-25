// ============================================================
// ibs_tools.js — IBS根本改善ツール5機能
// 1. 腸指向性リラクゼーション（5分/2分ガイド）
// 2. 予期不安リセット（IBS特化CBTワーク）
// 3. 国際標準 IBS-SSS（重症度スコア）記録・推移
// 4. FODMAP 3日間・1品再導入チャレンジ
// 5. 処方薬・漢方・ロイテリ36h 効き目（翌日比較）トラッカー
// ============================================================
"use strict";

// ------------------------------------------------------------
// 1. 腸指向性リラクゼーション（Gut-Directed Hypnotherapy 応用）
// ------------------------------------------------------------
const GUT_HYPNO_STAGES_5M = [
  {
    title: "① 横隔膜呼吸・肩の脱力",
    secs: 60,
    cue: "鼻から4秒吸って、口から6〜8秒かけて「ふーっ」と長く吐きます。吐くたびに奥歯と肩の力が抜けていくのを感じましょう。",
    image: "🌬️ 長く吐くほど、腸をゆるめる迷走神経がONになります"
  },
  {
    title: "② 手のひらの温かさをみぞおち〜おへそへ",
    secs: 90,
    cue: "両手をお腹の上にそっと当てます。手のひらからじんわりとした温かい光が広がり、冷えて緊張していた胃腸の奥まで優しく包み込むイメージをします。",
    image: "☀️ 温かいぬくもりがお腹の緊張をほどいていきます"
  },
  {
    title: "③ 腸が穏やかな川のように流れるイメージ",
    secs: 90,
    cue: "お腹の中の腸が、急ぎすぎず止まりすぎず、澄んだ穏やかな川のようにゆったりと滑らかに流れている光景を思い浮かべます。余分なガスや張りも自然に流れていきます。",
    image: "🌊 穏やかで規則正しいリズムが戻っていきます"
  },
  {
    title: "④ 痛みの音量ダウン・安心感の定着",
    secs: 60,
    cue: "心の中で『腸の過敏な音量ダイヤルを、ゆっくり下げる』イメージをします。『今の私のお腹は安全で、落ち着いている』と静かに感じて終了します。",
    image: "🎛️ 内臓知覚過敏のボリュームが静かに下がっていきます"
  }
];

const GUT_HYPNO_STAGES_2M = GUT_HYPNO_STAGES_5M.map((s) => ({
  ...s,
  secs: Math.round(s.secs * 0.4)
}));

let gutHypnoMode = "5m";
let gutHypnoRunning = false;
let gutHypnoTimerId = null;
let gutHypnoStageIdx = 0;
let gutHypnoRemaining = GUT_HYPNO_STAGES_5M[0].secs;

function getGutHypnoStages() {
  return gutHypnoMode === "2m" ? GUT_HYPNO_STAGES_2M : GUT_HYPNO_STAGES_5M;
}

function renderGutHypno() {
  const stages = getGutHypnoStages();
  const stage = stages[gutHypnoStageIdx] || stages[0];
  const totalSecs = stages.reduce((sum, s) => sum + s.secs, 0);
  const doneSecs = stages.slice(0, gutHypnoStageIdx).reduce((sum, s) => sum + s.secs, 0) + (stage.secs - gutHypnoRemaining);
  const pct = Math.max(0, Math.min(100, Math.round((doneSecs / totalSecs) * 100)));

  const stageTitleEl = document.getElementById("gutHypnoStageTitle");
  const cueEl = document.getElementById("gutHypnoCue");
  const imgEl = document.getElementById("gutHypnoImage");
  const clockEl = document.getElementById("gutHypnoClock");
  const barEl = document.getElementById("gutHypnoBar");
  const startBtn = document.getElementById("gutHypnoStartBtn");
  const orbEl = document.getElementById("gutHypnoOrb");
  const dotsEl = document.getElementById("gutHypnoDots");

  if (stageTitleEl) stageTitleEl.textContent = stage.title;
  if (cueEl) cueEl.textContent = stage.cue;
  if (imgEl) imgEl.textContent = stage.image;
  if (clockEl) clockEl.textContent = formatTimerClock(gutHypnoRemaining);
  if (barEl) barEl.style.width = `${pct}%`;
  if (startBtn) startBtn.textContent = gutHypnoRunning ? "⏸️ 一時停止" : "▶️ スタート";
  if (orbEl) orbEl.classList.toggle("is-pulsing", gutHypnoRunning);

  if (dotsEl) {
    dotsEl.innerHTML = stages.map((s, idx) => {
      const cls = idx < gutHypnoStageIdx ? "is-done" : idx === gutHypnoStageIdx ? "is-active" : "";
      return `<span class="gut-hypno-dot ${cls}" title="${escapeHtml(s.title)}">${idx + 1}</span>`;
    }).join("");
  }

  document.querySelectorAll("[data-ghmode]").forEach((btn) => {
    btn.classList.toggle("active", btn.dataset.ghmode === gutHypnoMode);
  });
}

function stopGutHypno() {
  if (gutHypnoTimerId) {
    clearInterval(gutHypnoTimerId);
    gutHypnoTimerId = null;
  }
  gutHypnoRunning = false;
  renderGutHypno();
}

function resetGutHypno() {
  stopGutHypno();
  gutHypnoStageIdx = 0;
  gutHypnoRemaining = getGutHypnoStages()[0].secs;
  renderGutHypno();
}

function skipGutHypnoStage() {
  const stages = getGutHypnoStages();
  if (gutHypnoStageIdx < stages.length - 1) {
    gutHypnoStageIdx += 1;
    gutHypnoRemaining = stages[gutHypnoStageIdx].secs;
    playGentleChime();
    renderGutHypno();
  } else {
    finishGutHypno();
  }
}

function finishGutHypno() {
  stopGutHypno();
  playGentleChime();
  const cueEl = document.getElementById("gutHypnoCue");
  const imgEl = document.getElementById("gutHypnoImage");
  const barEl = document.getElementById("gutHypnoBar");
  if (cueEl) cueEl.textContent = "✨ セッション完了です。お腹の温かさと静けさを感じたまま、ゆっくり目を開けましょう。";
  if (imgEl) imgEl.textContent = "🌿 よく取り組めました（続けていくほど脳腸の過敏さが落ち着きやすくなります）";
  if (barEl) barEl.style.width = "100%";
  showToast("🧠 腸指向性リラクゼーションを完了しました");
}

function toggleGutHypno() {
  if (gutHypnoRunning) {
    stopGutHypno();
    return;
  }
  const stagesInit = getGutHypnoStages();
  if (gutHypnoRemaining <= 0) {
    gutHypnoStageIdx = 0;
    gutHypnoRemaining = stagesInit[0].secs;
  }
  gutHypnoRunning = true;
  renderGutHypno();
  gutHypnoTimerId = setInterval(() => {
    gutHypnoRemaining -= 1;
    if (gutHypnoRemaining <= 0) {
      const stages = getGutHypnoStages();
      if (gutHypnoStageIdx < stages.length - 1) {
        gutHypnoStageIdx += 1;
        gutHypnoRemaining = stages[gutHypnoStageIdx].secs;
        playGentleChime();
      } else {
        finishGutHypno();
        return;
      }
    }
    renderGutHypno();
  }, 1000);
}

// ------------------------------------------------------------
// 2. 予期不安リセット（IBS特化CBTミニワーク）
// ------------------------------------------------------------
const IBS_CBT_SCENARIOS = [
  {
    id: "quiet_place",
    label: "🏫 静かな場所で鳴ったら・ガスが出たらどうしよう",
    autoThought: "「もし音が出たら全員に注目されて、取り返しのつかないことになる」",
    reframe: "周囲の人は自分の作業やスマホに集中しており、小さなお腹の音はほとんど気にしていません。音は腸が掃除（MMC）をしている正常なサイン。不安で力を入れるほど腹圧が上がり逆効果なので、肩を落として長く息を吐くのが一番の対策です。",
    action: "① 奥歯を離して肩をストンと落とす → ② 鼻から3秒吸って、口から6秒細く吐く（3回） → ③ 骨盤底をふっと脱力する"
  },
  {
    id: "no_toilet",
    label: "🚃 トイレに行けなかったらどうしよう（移動・会議）",
    autoThought: "「急にお腹が痛くなって、間に合わなくなったら終わりだ」",
    reframe: "「トイレがないかも」と警戒すると交感神経が急上昇し、腸がけいれんして本当に便意を招きます。実際には途中駅・コンビニ・一時退席など逃げ道は必ずあります。『いざとなったら途中で降りていい』と許可を出すだけで腸のけいれんは弱まります。",
    action: "① 『いつでも退席していい』と心の中で唱える → ② みぞおちを温めるように手を当てる → ③ 6秒かけてゆっくり息を吐く"
  },
  {
    id: "post_meal_bloat",
    label: "🍽️ 食べたらまたパンパンに張って苦しくなるかも",
    autoThought: "「何を食べても張る気がする。食べるのが怖い」",
    reframe: "食べる前の強い恐怖心そのものが胃酸と消化酵素を減らし、未消化ガスを増やします。張りが出たとしても一時的な現象で、数時間〜翌日には必ず引きます。まずは食前の3呼吸とよく噛むことだけに意識を向けましょう。",
    action: "① 食べる前に3回ゆっくり息を吐く → ② 1口目だけ20〜30回よく噛む → ③ 食後は5分だけ軽く歩いてガスを流す"
  },
  {
    id: "never_heal",
    label: "🌧️ このお腹の不調は一生治らないのでは…",
    autoThought: "「今日も少し張った。結局ぜんぜん良くなっていない」",
    reframe: "IBSの回復は一直線ではなく、良い日と揺れる日を波のように行き来しながら底上げされていきます。揺れた日があるのは失敗ではなく『今は休む・消化力を戻すサイン』。今日できる1つ（呼吸や白湯）だけで十分前進しています。",
    action: "① 今日の点数は気にせず『省エネモード』に切り替える → ② 温かい白湯を一口飲む → ③ 今夜は少し早めに休む"
  }
];

let activeCbtId = IBS_CBT_SCENARIOS[0].id;
let cbtExhaleTimerId = null;
let cbtExhaleSecs = 0;
let cbtReliefLevel = 5;

function stopCbtExhale() {
  if (cbtExhaleTimerId) {
    clearInterval(cbtExhaleTimerId);
    cbtExhaleTimerId = null;
  }
  cbtExhaleSecs = 0;
}

function updateCbtExhaleButton() {
  const exhaleBtn = document.getElementById("cbtExhaleBtn");
  if (!exhaleBtn) return;
  exhaleBtn.textContent = cbtExhaleSecs > 0
    ? `🌬️ ゆっくり吐く… 残り ${cbtExhaleSecs}秒`
    : "🌬️ 18秒・脱力呼吸ガイド（6秒×3回）";
}

function renderSosCbtPanel() {
  const wrap = els.sosStepsWrap;
  if (!wrap) return;
  const sc = IBS_CBT_SCENARIOS.find((s) => s.id === activeCbtId) || IBS_CBT_SCENARIOS[0];

  wrap.innerHTML = `
    <div class="cbt-box">
      <div class="cbt-step-label">Step 1. いま浮かんでいる不安を選ぶ</div>
      <div class="cbt-scenario-chips">
        ${IBS_CBT_SCENARIOS.map((item) => `
          <button type="button" class="chip ${item.id === sc.id ? "active" : ""}" data-cbtid="${item.id}">${escapeHtml(item.label)}</button>
        `).join("")}
      </div>

      <div class="cbt-card is-thought">
        <span class="cbt-badge">⚡ 脳腸パニックの自動思考</span>
        <p>${escapeHtml(sc.autoThought)}</p>
      </div>

      <div class="cbt-card is-reframe">
        <span class="cbt-badge">💡 Step 2. 現実的な視点へ切り替え（リフレーミング）</span>
        <p>${escapeHtml(sc.reframe)}</p>
      </div>

      <div class="cbt-card is-action">
        <span class="cbt-badge">🫧 Step 3. 30秒の身体リセット</span>
        <p>${escapeHtml(sc.action)}</p>
        <div class="cbt-reset-row">
          <button type="button" class="btn btn-primary btn-xs" id="cbtExhaleBtn">
            ${cbtExhaleSecs > 0 ? `🌬️ ゆっくり吐く… 残り ${cbtExhaleSecs}秒` : "🌬️ 18秒・脱力呼吸ガイド（6秒×3回）"}
          </button>
          <button type="button" class="btn btn-soft btn-xs" id="cbtOpenGutHypnoBtn">🧠 5分・腸リラックスへ</button>
        </div>
      </div>

      <div class="cbt-meter-row">
        <label for="cbtReliefSlider">今の不安レベル（0=落ち着き 〜 10=強い不安）：<strong id="cbtReliefVal">${cbtReliefLevel}</strong></label>
        <input type="range" id="cbtReliefSlider" min="0" max="10" value="${cbtReliefLevel}" />
      </div>
    </div>
  `;

  wrap.querySelectorAll("[data-cbtid]").forEach((btn) => {
    btn.addEventListener("click", () => {
      stopCbtExhale();
      activeCbtId = btn.dataset.cbtid;
      renderSosCbtPanel();
    });
  });

  const exhaleBtn = document.getElementById("cbtExhaleBtn");
  if (exhaleBtn) {
    exhaleBtn.addEventListener("click", () => {
      if (cbtExhaleTimerId) {
        stopCbtExhale();
        updateCbtExhaleButton();
        return;
      }
      cbtExhaleSecs = 18;
      updateCbtExhaleButton();
      cbtExhaleTimerId = setInterval(() => {
        cbtExhaleSecs -= 1;
        if (cbtExhaleSecs <= 0) {
          stopCbtExhale();
          playGentleChime();
          showToast("🫧 脱力呼吸おつかれさまでした。少し肩の力を抜いて過ごしましょう");
        }
        updateCbtExhaleButton();
      }, 1000);
    });
  }

  const hypnoBtn = document.getElementById("cbtOpenGutHypnoBtn");
  if (hypnoBtn) {
    hypnoBtn.addEventListener("click", () => {
      stopCbtExhale();
      if (els.sosModal) els.sosModal.hidden = true;
      openToolsTab("guthypno");
    });
  }

  const slider = document.getElementById("cbtReliefSlider");
  const valEl = document.getElementById("cbtReliefVal");
  if (slider && valEl) {
    slider.addEventListener("input", () => {
      cbtReliefLevel = Number(slider.value);
      valEl.textContent = slider.value;
    });
  }
}

// ------------------------------------------------------------
// 3. 国際標準 IBS-SSS（重症度スコア：500点満点）
// ------------------------------------------------------------
function getIbsSssLevel(total) {
  if (total < 75) return { label: "寛解域（正常範囲）", cls: "is-remission", emoji: "🌟" };
  if (total < 175) return { label: "軽症", cls: "is-mild", emoji: "🌿" };
  if (total < 300) return { label: "中等症", cls: "is-moderate", emoji: "🟠" };
  return { label: "重症", cls: "is-severe", emoji: "🔴" };
}

function getIbsSssHistory() {
  if (!Array.isArray(store.ibsSssHistory)) store.ibsSssHistory = [];
  return store.ibsSssHistory;
}

function updateIbsSssLivePreview() {
  const q1 = Number(document.getElementById("sssPainSeverity")?.value || 0);
  const q2 = Number(document.getElementById("sssPainDays")?.value || 0);
  const q3 = Number(document.getElementById("sssBloatSeverity")?.value || 0);
  const q4 = Number(document.getElementById("sssBowelDissat")?.value || 0);
  const q5 = Number(document.getElementById("sssLifeImpact")?.value || 0);
  const total = q1 + q2 * 10 + q3 + q4 + q5;
  const lv = getIbsSssLevel(total);

  const setTxt = (id, val) => { const el = document.getElementById(id); if (el) el.textContent = val; };
  setTxt("sssPainSeverityVal", `${q1}点`);
  setTxt("sssPainDaysVal", `${q2}日（${q2 * 10}点）`);
  setTxt("sssBloatSeverityVal", `${q3}点`);
  setTxt("sssBowelDissatVal", `${q4}点`);
  setTxt("sssLifeImpactVal", `${q5}点`);
  setTxt("sssTotalPreview", `${total} / 500点`);

  const badge = document.getElementById("sssLevelPreview");
  if (badge) {
    badge.className = `sss-level-pill ${lv.cls}`;
    badge.textContent = `${lv.emoji} ${lv.label}`;
  }
}

function renderDashboardSssPill() {
  const pill = document.getElementById("dashboardSssStatus");
  if (!pill) return;
  const hist = getIbsSssHistory();
  if (hist.length === 0) {
    pill.textContent = "📊 IBS-SSS（重症度）：未記録";
    pill.className = "btn btn-soft btn-xs sss-dash-btn";
    return;
  }
  const latest = hist[hist.length - 1];
  const lv = getIbsSssLevel(latest.total);
  let diffTxt = "";
  if (hist.length >= 2) {
    const prev = hist[hist.length - 2];
    const diff = latest.total - prev.total;
    diffTxt = diff === 0 ? "（±0）" : diff < 0 ? `（${diff}点改善）` : `（+${diff}点）`;
  }
  pill.textContent = `📊 IBS-SSS ${latest.total}点・${lv.label}${diffTxt}`;
  pill.className = `btn btn-soft btn-xs sss-dash-btn ${lv.cls}`;
}

let sssSlidersSeeded = false;

function seedIbsSssSlidersFromLatest() {
  if (sssSlidersSeeded) return;
  const hist = getIbsSssHistory();
  if (hist.length === 0) return;
  const latest = hist.slice().sort((a, b) => a.date.localeCompare(b.date)).pop();
  if (!latest) return;
  const setVal = (id, v) => { const el = document.getElementById(id); if (el && v !== undefined) el.value = v; };
  setVal("sssPainSeverity", latest.painSeverity);
  setVal("sssPainDays", latest.painDays);
  setVal("sssBloatSeverity", latest.bloatingSeverity);
  setVal("sssBowelDissat", latest.bowelDissatisfaction);
  setVal("sssLifeImpact", latest.lifeInterference);
  sssSlidersSeeded = true;
}

function renderIbsSssPanel() {
  seedIbsSssSlidersFromLatest();
  updateIbsSssLivePreview();
  const listEl = document.getElementById("sssHistoryList");
  const summaryEl = document.getElementById("sssTrendSummary");
  if (!listEl) return;

  const hist = getIbsSssHistory().slice().sort((a, b) => a.date.localeCompare(b.date));
  if (hist.length === 0) {
    if (summaryEl) summaryEl.textContent = "週1回ほど記録すると、重症度の変化（50点以上の減少が臨床的な有意改善の目安）がグラフで見える化され、受診レポートにも自動反映されます。";
    listEl.innerHTML = `<p class="subtle-text">まだ記録がありません。上のスライダーで現在の状態を記録してみましょう。</p>`;
    return;
  }

  const latest = hist[hist.length - 1];
  const first = hist[0];
  const lvLatest = getIbsSssLevel(latest.total);
  if (summaryEl) {
    if (hist.length >= 2) {
      const delta = latest.total - first.total;
      const deltaMsg = delta <= -50
        ? `初回比 ${delta}点（✨ 臨床的な有意改善の目安−50点以上を達成！）`
        : delta < 0
        ? `初回比 ${delta}点（改善傾向）`
        : delta === 0
        ? "初回と同じスコア"
        : `初回比 +${delta}点（無理せずPhase 1〜2の基本に戻して整えましょう）`;
      summaryEl.textContent = `最新：${latest.total}点（${lvLatest.label}） ／ ${deltaMsg}`;
    } else {
      summaryEl.textContent = `最新：${latest.total}点（${lvLatest.label}） — 次回は1週間後に記録すると回復の推移が見えます。`;
    }
  }

  listEl.innerHTML = hist.slice().reverse().map((item) => {
    const lv = getIbsSssLevel(item.total);
    const barPct = Math.min(100, Math.round((item.total / 500) * 100));
    return `
      <div class="sss-hist-row">
        <div class="sss-hist-top">
          <span class="sss-hist-date">${escapeHtml(item.date)}</span>
          <span class="sss-level-pill ${lv.cls}">${lv.emoji} ${item.total}点（${lv.label}）</span>
          <button type="button" class="icon-btn sss-del-btn" data-sssdel="${item.id}" title="削除" aria-label="記録を削除">✕</button>
        </div>
        <div class="sss-bar-track"><div class="sss-bar-fill ${lv.cls}" style="width:${barPct}%"></div></div>
        <div class="sss-hist-detail">腹痛:${item.painSeverity} / 日数:${item.painDays}日 / 張り:${item.bloatingSeverity} / 排便不満:${item.bowelDissatisfaction} / 生活支障:${item.lifeInterference}</div>
      </div>
    `;
  }).join("");

  listEl.querySelectorAll("[data-sssdel]").forEach((btn) => {
    btn.addEventListener("click", () => {
      store.ibsSssHistory = getIbsSssHistory().filter((x) => x.id !== btn.dataset.sssdel);
      saveStore();
      renderIbsSssPanel();
      renderDashboardSssPill();
      showToast("IBS-SSS記録を削除しました");
    });
  });
}

// ------------------------------------------------------------
// 4. FODMAP「1品ずつ3日間・再導入チャレンジ」
// ------------------------------------------------------------
const CHALLENGE_DAY_LABELS = {
  1: { label: "Day 1（少量）", hint: "通常の1/3〜1/2量でテスト" },
  2: { label: "Day 2（中量）", hint: "通常の2/3量でテスト" },
  3: { label: "Day 3（通常量）", hint: "普段の1食分でテスト" }
};

function computeChallengeVerdict(ch) {
  if (!ch || !ch.days) return null;
  const d1 = ch.days[1]?.status || "";
  const d2 = ch.days[2]?.status || "";
  const d3 = ch.days[3]?.status || "";
  if (d1 === "bad") return { rating: "ng", text: "✕ NG（少量でも症状が出たため、今は控えめ推奨）" };
  if (d1 === "ok" && d2 === "ok" && d3 === "ok") return { rating: "ok", text: "◎ OK（通常量まで安心！食べられる食材が増えました）" };
  if (d1 === "ok" && (d2 === "mild" || d2 === "bad" || d3 === "mild" || d3 === "bad")) {
    return { rating: "limit", text: "△ 少量OK（Day 1の少量なら安心。食べすぎなければ楽しめます）" };
  }
  if (d1 === "mild" && (d2 === "bad" || d3 === "bad")) {
    return { rating: "ng", text: "✕ NG（量を増やすと症状が強いため、今は控えめ推奨）" };
  }
  if (d1 === "mild" && (!d2 || d2 === "mild" || d2 === "ok")) {
    return { rating: "limit", text: "△ 少量OK（様子を見ながら少量にとどめるのが安心）" };
  }
  return null;
}

function renderFodmapChallenge() {
  const box = document.getElementById("fodmapChallengeBox");
  if (!box) return;
  const ch = store.fodmapChallenge;

  if (!ch) {
    const highFoods = FODMAP_FOODS.filter((f) => f.level === "high");
    box.innerHTML = `
      <div class="fodmap-ch-head">
        <strong>🧪 Phase 4：1品ずつ「3日間・再導入チャレンジ」</strong>
        <span class="subtle-text">張りが落ち着いたら1食材だけ選び、少量→中量→通常量で安全にテスト</span>
      </div>
      <div class="fodmap-ch-start-row">
        <select id="challengeFoodSelect" class="select-sm">
          ${highFoods.map((f) => `<option value="${f.id}">${escapeHtml(f.name)}</option>`).join("")}
          <option value="__custom__">✏️ 自由入力で食材を指定...</option>
        </select>
        <input type="text" id="challengeCustomName" class="input" placeholder="食材名（例：納豆1/3パック）" hidden />
        <button type="button" class="btn btn-primary btn-xs" id="challengeStartBtn">🧪 3日間テスト開始</button>
      </div>
    `;

    const sel = document.getElementById("challengeFoodSelect");
    const customInp = document.getElementById("challengeCustomName");
    if (sel && customInp) {
      sel.addEventListener("change", () => {
        customInp.hidden = sel.value !== "__custom__";
        if (!customInp.hidden) customInp.focus();
      });
    }
    const startBtn = document.getElementById("challengeStartBtn");
    if (startBtn) {
      startBtn.addEventListener("click", () => {
        const val = sel.value;
        let foodId = val;
        let foodName = "";
        if (val === "__custom__") {
          foodName = (customInp.value || "").trim();
          if (!foodName) {
            showToast("テストする食材名を入力してください");
            return;
          }
          foodId = null;
        } else {
          const found = FODMAP_FOODS.find((f) => f.id === val);
          foodName = found ? found.name : val;
        }
        store.fodmapChallenge = {
          foodId,
          foodName,
          startDate: currentDateKey,
          days: { 1: { status: "", note: "" }, 2: { status: "", note: "" }, 3: { status: "", note: "" } }
        };
        saveStore();
        renderFodmapChallenge();
        showToast(`🧪「${foodName}」の3日間チャレンジを開始しました`);
      });
    }
    return;
  }

  const verdict = computeChallengeVerdict(ch);
  box.innerHTML = `
    <div class="fodmap-ch-head">
      <div>
        <strong>🧪 再導入テスト中：${escapeHtml(ch.foodName)}</strong>
        <span class="subtle-text">（開始日：${escapeHtml(ch.startDate)} ／ 強い症状が出たらその時点で中止して判定OK）</span>
      </div>
      <button type="button" class="btn btn-ghost btn-xs" id="challengeCancelBtn">中止</button>
    </div>
    <div class="fodmap-ch-days">
      ${[1, 2, 3].map((d) => {
        const cur = ch.days[d]?.status || "";
        return `
          <div class="fodmap-ch-day">
            <div class="fodmap-ch-day-title">
              <strong>${CHALLENGE_DAY_LABELS[d].label}</strong>
              <span>${CHALLENGE_DAY_LABELS[d].hint}</span>
            </div>
            <div class="fodmap-ch-btns">
              <button type="button" class="rate-btn ${cur === "ok" ? "active-ok" : ""}" data-chday="${d}" data-chval="ok">◎ 症状なし</button>
              <button type="button" class="rate-btn ${cur === "mild" ? "active-limit" : ""}" data-chday="${d}" data-chval="mild">△ 軽い張り</button>
              <button type="button" class="rate-btn ${cur === "bad" ? "active-ng" : ""}" data-chday="${d}" data-chval="bad">✕ 強い症状</button>
            </div>
          </div>
        `;
      }).join("")}
    </div>
    ${verdict ? `
      <div class="fodmap-ch-verdict">
        <span>判定案：<strong>${escapeHtml(verdict.text)}</strong></span>
        <button type="button" class="btn btn-primary btn-xs" id="challengeApplyBtn">✅ マイ相性リストに反映して完了</button>
      </div>
    ` : `<p class="subtle-text" style="margin:6px 0 0;">各日の食後〜翌日の様子をタップすると自動で判定が出ます。</p>`}
  `;

  box.querySelectorAll("[data-chday]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const d = Number(btn.dataset.chday);
      const val = btn.dataset.chval;
      if (!store.fodmapChallenge.days[d]) store.fodmapChallenge.days[d] = { status: "", note: "" };
      store.fodmapChallenge.days[d].status = store.fodmapChallenge.days[d].status === val ? "" : val;
      saveStore();
      renderFodmapChallenge();
    });
  });

  const cancelBtn = document.getElementById("challengeCancelBtn");
  if (cancelBtn) {
    cancelBtn.addEventListener("click", () => {
      store.fodmapChallenge = null;
      saveStore();
      renderFodmapChallenge();
      showToast("再導入チャレンジを終了しました");
    });
  }

  const applyBtn = document.getElementById("challengeApplyBtn");
  if (applyBtn && verdict) {
    applyBtn.addEventListener("click", () => {
      if (ch.foodId) {
        const ratings = getFoodRatings();
        ratings[ch.foodId] = verdict.rating;
      } else {
        const custom = getCustomFoods();
        const existing = custom.find((x) => x.name === ch.foodName);
        if (existing) {
          existing.rating = verdict.rating;
          existing.note = `3日間再導入テスト(${ch.startDate})より判定`;
        } else {
          custom.unshift({
            id: uid(),
            name: ch.foodName,
            rating: verdict.rating,
            note: `3日間再導入テスト(${ch.startDate})より判定`
          });
        }
      }
      const testedName = ch.foodName;
      store.fodmapChallenge = null;
      saveStore();
      renderFodmapChallenge();
      renderFodmapPanel();
      showToast(`✅「${testedName}」をマイ相性リストに反映しました`);
    });
  }
}

// ------------------------------------------------------------
// 5. 処方薬・漢方・ロイテリ36h「効き目（翌日比較）」トラッカー
// ------------------------------------------------------------
function getMedsList() {
  if (!Array.isArray(store.medsList)) store.medsList = [];
  return store.medsList;
}

function computeNextDayEfficacy(daysRange = 30) {
  const end = parseDateKey(currentDateKey);
  const targets = [
    { id: "__reuteri__", name: "🥄 イヌリンなしロイテリ36h", isReuteri: true },
    ...getMedsList().map((m) => ({ id: m.id, name: `💊 ${m.name}`, isReuteri: false }))
  ];

  // Overall baseline next-day barometer & bloat rate
  const allBaros = [];
  let allBloatCount = 0;
  let allBloatDenom = 0;

  for (let offset = -(daysRange - 1); offset <= 0; offset++) {
    const d = new Date(end);
    d.setDate(d.getDate() + offset);
    const saved = store.days[formatDateKey(d)];
    if (!saved) continue;
    const b = calcBarometer(saved);
    if (b) allBaros.push(b.pct);
    if (saved.checkin?.bloating) {
      allBloatDenom += 1;
      if (saved.checkin.bloating === "mild" || saved.checkin.bloating === "strong") allBloatCount += 1;
    }
  }
  const overallAvg = allBaros.length > 0 ? Math.round(allBaros.reduce((a, b) => a + b, 0) / allBaros.length) : null;
  const overallBloatRate = allBloatDenom > 0 ? Math.round((allBloatCount / allBloatDenom) * 100) : null;

  return targets.map((t) => {
    let takenDays = 0;
    let nextRecorded = 0;
    const nextBaros = [];
    let nextBloat = 0;
    let nextStrongBloat = 0;
    let nextIdealBowel = 0;

    for (let offset = -(daysRange - 1); offset <= 0; offset++) {
      const d = new Date(end);
      d.setDate(d.getDate() + offset);
      const saved = store.days[formatDateKey(d)];
      if (!saved) continue;
      const took = t.isReuteri
        ? Boolean(saved.reuteri)
        : Array.isArray(saved.medsTaken) && saved.medsTaken.includes(t.id);
      if (!took) continue;

      takenDays += 1;
      const nextDate = new Date(d);
      nextDate.setDate(nextDate.getDate() + 1);
      const nextSaved = store.days[formatDateKey(nextDate)];
      if (!nextSaved) continue;
      const nbBaro = calcBarometer(nextSaved);
      const nc = nextSaved.checkin || {};
      const nb = normalizeBowel(nc.bowel);
      if (nbBaro || nc.bloating || nc.bowel) {
        nextRecorded += 1;
        if (nbBaro) nextBaros.push(nbBaro.pct);
        if (nc.bloating === "mild" || nc.bloating === "strong") nextBloat += 1;
        if (nc.bloating === "strong") nextStrongBloat += 1;
        if (nb === "b3" || nb === "b4" || nb === "b5") nextIdealBowel += 1;
      }
    }

    if (takenDays === 0) return null;
    const nextAvg = nextBaros.length > 0 ? Math.round(nextBaros.reduce((a, b) => a + b, 0) / nextBaros.length) : null;
    const diff = (nextAvg !== null && overallAvg !== null) ? nextAvg - overallAvg : null;
    const bloatRate = nextRecorded > 0 ? Math.round((nextBloat / nextRecorded) * 100) : null;

    let verdict = { label: "記録収集中", cls: "is-daily" };
    if (nextRecorded >= 2) {
      if ((diff !== null && diff >= 3) || (nextAvg !== null && nextAvg >= 70 && bloatRate <= 35)) {
        verdict = { label: "◎ 良好傾向", cls: "is-rec" };
      } else if (nextStrongBloat >= 2 || (bloatRate !== null && bloatRate >= 65) || (diff !== null && diff <= -8)) {
        verdict = { label: "✕ 張り/不調増傾向", cls: "is-avoid" };
      } else {
        verdict = { label: "△ 様子見", cls: "is-caution" };
      }
    }

    return {
      ...t,
      takenDays,
      nextRecorded,
      nextAvg,
      diff,
      nextBloat,
      nextStrongBloat,
      nextIdealBowel,
      bloatRate,
      overallBloatRate,
      verdict
    };
  }).filter(Boolean);
}

const MED_BENEFITS = {
  daikenchuto: "お腹を温めて腸の血流を促し、冷えに伴う腹痛・お腹の張り（ガス溜まり）・腸の動きの停滞をやわらげます。",
  keishikashakuyakuto: "緊張やけいれんによる腹痛・しぶり腹（残便感）を鎮め、便秘・下痢どちらの過敏さにも穏やかに働きかけます。",
  trimebutine: "消化管の動きを調整（弱すぎるときは促し、過剰なときは抑える）し、便秘型・下痢型・混合型のいずれにも使われます。",
  polycarbophil: "腸内で水分を吸収・保持して便の水分バランスを整え、硬い便はやわらかく・ゆるい便は適度にまとめます。",
  miyabm: "酪酸菌が腸内フローラと腸粘膜バリアを整え、ガスや便通の乱れを穏やかにサポートします（胃酸に強く届きやすい整腸剤）。",
  dimethicone: "腸内にたまった細かい気泡（ガス）をまとまりやすくして排出を助け、お腹の張り・ゴロゴロ感をやわらげます。",
  reuteri: "イヌリン不使用＆36時間発酵で乳糖・カゼインを抑え、腸内環境・便通・口腔ケアをやさしくサポートします（※相性に個人差あり）。"
};

function getMedBenefitText(med) {
  if (!med) return "";
  if (med.benefit && String(med.benefit).trim()) return String(med.benefit).trim();
  if (MED_BENEFITS[med.id]) return MED_BENEFITS[med.id];
  return "カスタム登録の薬・漢方・サプリ（翌日の体調・張り・便通の変化を自動で比較中）";
}

function renderMedsTracker() {
  const chipsEl = document.getElementById("medsChipsWrap");
  const benefitEl = document.getElementById("medsBenefitBox");
  const effEl = document.getElementById("medsEfficacyList");
  if (!chipsEl) return;

  const day = getDayData();
  const taken = Array.isArray(day.medsTaken) ? day.medsTaken : [];
  const meds = getMedsList();
  if (typeof updateCheckinAccordionBadges === "function") updateCheckinAccordionBadges();

  chipsEl.innerHTML = meds.map((m) => {
    const active = taken.includes(m.id);
    const isCustom = String(m.id).startsWith("med_");
    const benefitHint = getMedBenefitText(m);
    return `
      <span class="med-chip-wrap">
        <button type="button" class="tag-chip ${active ? "active" : ""}" data-medid="${m.id}" title="${escapeHtml(benefitHint)}">💊 ${escapeHtml(m.name)}</button>${isCustom ? `<button type="button" class="med-del-btn" data-meddel="${m.id}" title="削除" aria-label="${escapeHtml(m.name)}を削除">×</button>` : ""}
      </span>
    `;
  }).join("");

  if (benefitEl) {
    const selectedItems = meds
      .filter((m) => taken.includes(m.id))
      .map((m) => ({ icon: "💊", name: m.name, benefit: getMedBenefitText(m) }));
    if (day.reuteri) {
      selectedItems.push({
        icon: "🥄",
        name: "ロイテリヨーグルト36時間（イヌリンなし）",
        benefit: MED_BENEFITS.reuteri
      });
    }
    if (selectedItems.length === 0) {
      benefitEl.hidden = true;
      benefitEl.innerHTML = "";
    } else {
      benefitEl.hidden = false;
      benefitEl.innerHTML = `
        <div class="meds-benefit-head">✨ 選択中の効能・働き（目安）</div>
        <ul class="meds-benefit-list">
          ${selectedItems.map((it) => `
            <li class="med-benefit-item">
              <strong>${it.icon} ${escapeHtml(it.name)}</strong>：<span>${escapeHtml(it.benefit)}</span>
            </li>
          `).join("")}
        </ul>
        <p class="med-benefit-note">※一般的な働きです。服用量・飲み合わせは医師・薬剤師の指示に従ってください。</p>
      `;
    }
  }

  chipsEl.querySelectorAll("[data-medid]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const id = btn.dataset.medid;
      const d = getDayData();
      if (!Array.isArray(d.medsTaken)) d.medsTaken = [];
      const idx = d.medsTaken.indexOf(id);
      if (idx >= 0) d.medsTaken.splice(idx, 1);
      else d.medsTaken.push(id);
      saveStore();
      renderMedsTracker();
      renderCalendar();
    });
  });

  chipsEl.querySelectorAll("[data-meddel]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const id = btn.dataset.meddel;
      store.medsList = getMedsList().filter((m) => m.id !== id);
      Object.values(store.days || {}).forEach((d) => {
        if (Array.isArray(d.medsTaken)) {
          d.medsTaken = d.medsTaken.filter((x) => x !== id);
        }
      });
      saveStore();
      renderMedsTracker();
      showToast("追加した薬・漢方を削除しました");
    });
  });

  if (!effEl) return;
  const rows = computeNextDayEfficacy(30);
  if (rows.length === 0) {
    effEl.innerHTML = `<p class="subtle-text" style="margin:4px 0 0;">服用した薬・漢方やロイテリ36hをチェックすると、「翌日の体調・張り・便通」を自動で比較します。</p>`;
    return;
  }

  effEl.innerHTML = rows.map((r) => {
    const diffTxt = r.diff !== null ? `（全体比 ${r.diff >= 0 ? "+" : ""}${r.diff}%）` : "";
    const detail = r.nextRecorded > 0
      ? `翌日記録 ${r.nextRecorded}日：平均体調 ${r.nextAvg !== null ? r.nextAvg + "%" : "--"}${diffTxt} ／ 張り ${r.nextBloat}日 ／ 理想便通 ${r.nextIdealBowel}日`
      : `摂取 ${r.takenDays}日（翌日の体調記録がつくと自動判定します）`;
    return `
      <div class="med-eff-row">
        <div class="med-eff-top">
          <strong>${escapeHtml(r.name)}</strong>
          <span class="habit-tier-pill ${r.verdict.cls}">${r.verdict.label}</span>
        </div>
        <div class="med-eff-meta">${detail}</div>
      </div>
    `;
  }).join("");
}

function resetIbsToolsAfterImport() {
  sssSlidersSeeded = false;
  renderIbsSssPanel();
  renderDashboardSssPill();
  renderFodmapChallenge();
  renderMedsTracker();
}

// ------------------------------------------------------------
// Bind Events & Init
// ------------------------------------------------------------
function bindIbsToolsEvents() {
  // 1. Gut-directed relaxation
  document.querySelectorAll("[data-ghmode]").forEach((btn) => {
    btn.addEventListener("click", () => {
      gutHypnoMode = btn.dataset.ghmode;
      resetGutHypno();
    });
  });
  const ghStart = document.getElementById("gutHypnoStartBtn");
  const ghReset = document.getElementById("gutHypnoResetBtn");
  const ghSkip = document.getElementById("gutHypnoSkipBtn");
  const ghMark = document.getElementById("gutHypnoMarkHabitBtn");
  if (ghStart) ghStart.addEventListener("click", toggleGutHypno);
  if (ghReset) ghReset.addEventListener("click", resetGutHypno);
  if (ghSkip) ghSkip.addEventListener("click", skipGutHypnoStage);
  if (ghMark) {
    ghMark.addEventListener("click", () => {
      const day = getDayData();
      day.habits.relax = true;
      saveStore();
      renderHabits();
      renderBarometerAndScore();
      renderCalendar();
      renderBalanceAndAdvice();
      renderNowBanner();
      showToast("✅ 今日の「入浴・リラックス」習慣を完了にしました");
    });
  }

  // 2. SOS CBT shortcut button
  const sosGutBtn = document.getElementById("sosOpenGutHypnoBtn");
  if (sosGutBtn) {
    sosGutBtn.addEventListener("click", () => {
      stopCbtExhale();
      if (els.sosModal) els.sosModal.hidden = true;
      openToolsTab("guthypno");
    });
  }

  // 3. IBS-SSS sliders & save
  ["sssPainSeverity", "sssPainDays", "sssBloatSeverity", "sssBowelDissat", "sssLifeImpact"].forEach((id) => {
    const el = document.getElementById(id);
    if (el) el.addEventListener("input", updateIbsSssLivePreview);
  });
  const sssForm = document.getElementById("ibsSssForm");
  if (sssForm) {
    sssForm.addEventListener("submit", (e) => {
      e.preventDefault();
      const painSeverity = Number(document.getElementById("sssPainSeverity")?.value || 0);
      const painDays = Number(document.getElementById("sssPainDays")?.value || 0);
      const bloatingSeverity = Number(document.getElementById("sssBloatSeverity")?.value || 0);
      const bowelDissatisfaction = Number(document.getElementById("sssBowelDissat")?.value || 0);
      const lifeInterference = Number(document.getElementById("sssLifeImpact")?.value || 0);
      const total = painSeverity + painDays * 10 + bloatingSeverity + bowelDissatisfaction + lifeInterference;
      const lv = getIbsSssLevel(total);

      const hist = getIbsSssHistory();
      const existingIdx = hist.findIndex((x) => x.date === currentDateKey);
      const entry = {
        id: existingIdx >= 0 ? hist[existingIdx].id : uid(),
        date: currentDateKey,
        painSeverity,
        painDays,
        bloatingSeverity,
        bowelDissatisfaction,
        lifeInterference,
        total,
        severity: lv.label
      };
      if (existingIdx >= 0) hist[existingIdx] = entry;
      else hist.push(entry);
      saveStore();
      renderIbsSssPanel();
      renderDashboardSssPill();
      showToast(`📊 IBS-SSS（${total}点・${lv.label}）を記録しました`);
    });
  }

  // 5. Add custom med/Kampo
  const addMedForm = document.getElementById("addMedForm");
  if (addMedForm) {
    addMedForm.addEventListener("submit", (e) => {
      e.preventDefault();
      const inp = document.getElementById("customMedName");
      const benInp = document.getElementById("customMedBenefit");
      const name = (inp?.value || "").trim();
      const benefit = (benInp?.value || "").trim();
      if (!name) return;
      const meds = getMedsList();
      const existing = meds.find((m) => m.name === name);
      const day = getDayData();
      if (!Array.isArray(day.medsTaken)) day.medsTaken = [];
      let toastMsg = "";
      if (existing) {
        if (benefit) existing.benefit = benefit;
        if (!day.medsTaken.includes(existing.id)) {
          day.medsTaken.push(existing.id);
          saveStore();
          toastMsg = `💊「${existing.name}」は登録済みのためチェックをONにしました`;
        } else {
          if (benefit) saveStore();
          toastMsg = benefit
            ? `💊「${existing.name}」の効能メモを更新しました`
            : `💊「${existing.name}」はすでに登録・チェック済みです`;
        }
      } else {
        const newMed = { id: `med_${uid()}`, name, ...(benefit ? { benefit } : {}) };
        meds.push(newMed);
        day.medsTaken.push(newMed.id);
        saveStore();
        toastMsg = `💊「${name}」を追加してチェックしました`;
      }
      inp.value = "";
      if (benInp) benInp.value = "";
      renderMedsTracker();
      renderCalendar();
      renderNowBanner();
      showToast(toastMsg);
    });
  }

  renderGutHypno();
  renderDashboardSssPill();
  renderIbsSssPanel();
  renderFodmapChallenge();
  renderMedsTracker();
}
