// ============================================================
// modals.js — IBS診断ガイド・FODMAP検索・テンプレート・タイマー・通知・SOSケア
// ============================================================
"use strict";

// --- Interactive IBS Type Guide & Self-Check ---
const selectedSelfChecks = new Set();
let activeIbsDetailTab = "ibs_c";

function openToolsTab(tabName = "breathe") {
  document.querySelectorAll("[data-ttab]").forEach((t) => {
    t.classList.toggle("active", t.dataset.ttab === tabName);
  });
  document.querySelectorAll("[data-tpanel]").forEach((p) => {
    p.hidden = p.dataset.tpanel !== tabName;
  });
  if (tabName !== "breathe") stopBreathing(true);
  if (tabName !== "posture") stopPostureTimer();
  if (tabName !== "workout") stopWorkoutTimer();
  if (tabName !== "pelvic") stopPelvicTimer();
  if (tabName !== "tibet") stopTibetTimer();
  if (tabName !== "toilet") stopToiletTimer();
  if (tabName !== "guthypno" && typeof stopGutHypno === "function") stopGutHypno();
  const body = els.toolsModal?.querySelector(".modal-body");
  if (body) body.scrollTop = 0;
  els.toolsModal.hidden = false;
  if (typeof ensureExerciseAnimLoop === "function") {
    ensureExerciseAnimLoop();
  }
}

function stopAllToolTimers() {
  stopBreathing(true);
  stopPostureTimer();
  stopWorkoutTimer();
  stopPelvicTimer();
  stopTibetTimer();
  stopToiletTimer();
  if (typeof stopGutHypno === "function") stopGutHypno();
}

function openGuideTab(tabName) {
  document.querySelectorAll("[data-gtab]").forEach((t) => {
    t.classList.toggle("active", t.dataset.gtab === tabName);
  });
  document.querySelectorAll("[data-gpanel]").forEach((p) => {
    p.hidden = p.dataset.gpanel !== tabName;
  });
  if (tabName === "ibstype") {
    activeIbsDetailTab = getIbsType();
    renderIbsGuidePanel();
  } else if (tabName === "ibssss" && typeof renderIbsSssPanel === "function") {
    renderIbsSssPanel();
  } else if (tabName === "fodmap" && typeof renderFodmapChallenge === "function") {
    renderFodmapChallenge();
  }
  const body = els.guideModal?.querySelector(".modal-body");
  if (body) body.scrollTop = 0;
  els.guideModal.hidden = false;
}

function applyIbsType(typeKey) {
  if (!IBS_TYPES[typeKey]) return;
  store.ibsType = typeKey;
  saveStore();
  renderHabits();
  renderBalanceAndAdvice();
  renderIbsGuidePanel();
  showToast(`ケアの方向性を「${IBS_TYPES[typeKey].label}」に設定しました🩺`);
}

function renderIbsRecordTrend() {
  const box = els.ibsRecordTrendBox;
  if (!box) return;
  const end = parseDateKey(currentDateKey);
  let constipDays = 0;
  let looseDays = 0;
  let bloatDays = 0;
  let bowelLogged = 0;
  let totalLogged = 0;

  for (let offset = -29; offset <= 0; offset++) {
    const d = new Date(end);
    d.setDate(d.getDate() + offset);
    const saved = store.days[formatDateKey(d)];
    if (!saved || !saved.checkin) continue;
    const c = saved.checkin;
    const nb = normalizeBowel(c.bowel);
    if (nb || c.bloating || c.pain) totalLogged += 1;
    if (nb) {
      bowelLogged += 1;
      if (nb === "none" || nb === "b1" || nb === "b2") constipDays += 1;
      if (nb === "b6" || nb === "b7") looseDays += 1;
    }
    if (c.bloating === "mild" || c.bloating === "strong") bloatDays += 1;
  }

  const curLabel = IBS_TYPES[getIbsType()].label;
  if (totalLogged < 3) {
    box.innerHTML = `<strong>📊 現在の設定：${escapeHtml(curLabel)}</strong><br>体調チェック（便通・張り）を3日以上記録すると、ここに「あなたの記録から見える客観的なIBS傾向」を自動表示します。`;
    return;
  }

  let inferred = "バランス良好〜軽度";
  let inferredKey = null;
  if (constipDays >= 2 && looseDays >= 2) {
    inferred = "混合型（IBS-M）傾向";
    inferredKey = "ibs_m";
  } else if (constipDays >= 2 && constipDays > looseDays) {
    inferred = bloatDays >= 2 ? "便秘型（IBS-C）＋ガス・張り傾向" : "便秘型（IBS-C）傾向";
    inferredKey = "ibs_c";
  } else if (looseDays >= 2 && looseDays > constipDays) {
    inferred = "下痢型（IBS-D）傾向";
    inferredKey = "ibs_d";
  } else if (bloatDays >= 2) {
    inferred = "ガス・張り重視傾向（SIBO/MMCケア向き）";
    inferredKey = "gas";
  }

  box.innerHTML = `
    <strong>📊 あなたの直近30日の記録傾向（記録 ${totalLogged}日）：${escapeHtml(inferred)}</strong><br>
    便秘傾向 ${constipDays}日 ／ 軟便・下痢傾向 ${looseDays}日 ／ お腹の張りあり ${bloatDays}日（現在の設定：<strong>${escapeHtml(curLabel)}</strong>）
  `;
  if (inferredKey && inferredKey !== getIbsType()) {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "btn btn-primary btn-xs";
    btn.style.marginTop = "6px";
    btn.textContent = `「${IBS_TYPES[inferredKey].label}」に設定を切り替える`;
    btn.addEventListener("click", () => applyIbsType(inferredKey));
    box.appendChild(document.createElement("br"));
    box.appendChild(btn);
  }
}

function renderIbsSelfCheck() {
  const list = els.ibsSelfCheckList;
  const resBox = els.ibsSelfCheckResult;
  if (!list || !resBox) return;

  list.innerHTML = "";
  IBS_SELF_CHECKS.forEach((item) => {
    const active = selectedSelfChecks.has(item.id);
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = `ibs-check-btn${active ? " active" : ""}`;
    btn.textContent = `${active ? "☑ " : "☐ "}${item.text}`;
    btn.addEventListener("click", () => {
      if (selectedSelfChecks.has(item.id)) selectedSelfChecks.delete(item.id);
      else selectedSelfChecks.add(item.id);
      renderIbsSelfCheck();
    });
    list.appendChild(btn);
  });

  if (selectedSelfChecks.size === 0) {
    resBox.hidden = true;
    return;
  }

  const totals = { ibs_c: 0, ibs_d: 0, ibs_m: 0, gas: 0 };
  selectedSelfChecks.forEach((id) => {
    const item = IBS_SELF_CHECKS.find((c) => c.id === id);
    if (!item) return;
    Object.entries(item.weights).forEach(([k, w]) => {
      totals[k] = (totals[k] || 0) + w;
    });
  });

  // If both constipation & diarrhea items are checked, boost mixed type
  if (totals.ibs_c >= 2 && totals.ibs_d >= 2) {
    totals.ibs_m += 4;
  }

  const bestKey = Object.entries(totals).sort((a, b) => b[1] - a[1])[0][0];
  const bestMeta = IBS_TYPES[bestKey];

  resBox.hidden = false;
  resBox.innerHTML = `
    <div><strong>診断目安：${escapeHtml(bestMeta.label)}</strong> に近い傾向です（下の詳細タブで対策を確認できます）</div>
  `;

  const actionWrap = document.createElement("div");
  actionWrap.style.display = "flex";
  actionWrap.style.gap = "6px";

  const viewBtn = document.createElement("button");
  viewBtn.type = "button";
  viewBtn.className = "btn btn-soft btn-xs";
  viewBtn.textContent = "詳細を見る";
  viewBtn.addEventListener("click", () => {
    activeIbsDetailTab = bestKey;
    renderIbsDetailTab();
  });

  const applyBtn = document.createElement("button");
  applyBtn.type = "button";
  applyBtn.className = "btn btn-primary btn-xs";
  applyBtn.textContent = getIbsType() === bestKey ? "✓ 設定中" : "このタイプに設定";
  applyBtn.addEventListener("click", () => applyIbsType(bestKey));

  actionWrap.append(viewBtn, applyBtn);
  resBox.appendChild(actionWrap);
}

function renderIbsDetailTab() {
  const container = els.ibsDetailContent;
  if (!container) return;

  document.querySelectorAll("[data-ibsdetail]").forEach((btn) => {
    btn.classList.toggle("active", btn.dataset.ibsdetail === activeIbsDetailTab);
  });

  const d = IBS_TYPE_DETAILS[activeIbsDetailTab] || IBS_TYPE_DETAILS.ibs_c;
  const isCurrent = getIbsType() === activeIbsDetailTab;

  container.innerHTML = `
    <p class="ibs-sub-note" style="color:var(--text) !important; font-weight:600;">${escapeHtml(d.summary)}</p>
    <div class="ibs-detail-grid">
      <div class="ibs-detail-block">
        <h4>🔎 自覚しやすいサイン・特徴</h4>
        <ul>${d.signs.map((s) => `<li>${escapeHtml(s)}</li>`).join("")}</ul>
      </div>
      <div class="ibs-detail-block">
        <h4>🧠 なぜ起きやすい？（仕組み）</h4>
        <ul>${d.mechanism.map((s) => `<li>${escapeHtml(s)}</li>`).join("")}</ul>
      </div>
      <div class="ibs-detail-block">
        <h4>🥗 食生活の具体対策</h4>
        <ul>${d.diet.map((s) => `<li>${escapeHtml(s)}</li>`).join("")}</ul>
      </div>
      <div class="ibs-detail-block">
        <h4>🌿 生活習慣の具体対策</h4>
        <ul>${d.lifestyle.map((s) => `<li>${escapeHtml(s)}</li>`).join("")}</ul>
      </div>
    </div>
  `;

  const footer = document.createElement("div");
  footer.className = "ibs-detail-footer";
  footer.innerHTML = `<span class="subtle-text">${isCurrent ? "✅ 現在あなたのケア設定に選択されています" : "このタイプに設定すると、おすすめ習慣とアドバイスが最適化されます"}</span>`;

  const setBtn = document.createElement("button");
  setBtn.type = "button";
  setBtn.className = isCurrent ? "btn btn-soft btn-sm" : "btn btn-primary btn-sm";
  setBtn.textContent = isCurrent ? `✓ ${d.title} を設定中` : `✅ ${d.title} に設定する`;
  setBtn.addEventListener("click", () => applyIbsType(activeIbsDetailTab));
  footer.appendChild(setBtn);

  container.appendChild(footer);
}

function renderIbsGuidePanel() {
  renderIbsRecordTrend();
  renderIbsSelfCheck();
  renderIbsDetailTab();
}

// --- Interactive FODMAP Food Guide & Personal Ratings ---
let fodmapFilter = "all";
let fodmapQuery = "";

function getFoodRatings() {
  if (!store.foodRatings || typeof store.foodRatings !== "object") {
    store.foodRatings = {};
  }
  return store.foodRatings;
}

function getCustomFoods() {
  if (!Array.isArray(store.customFoods)) {
    store.customFoods = [];
  }
  return store.customFoods;
}

function renderFodmapPanel() {
  if (!els.fodmapFoodList) return;
  const ratings = getFoodRatings();
  const customFoods = getCustomFoods();

  // Build combined list (custom foods first)
  const allItems = [
    ...customFoods.map((cf) => ({
      id: cf.id,
      name: cf.name,
      category: "マイ食材",
      level: "custom",
      note: cf.note || "",
      keywords: cf.name,
      rating: cf.rating || "ok",
      isCustom: true
    })),
    ...FODMAP_FOODS.map((f) => ({
      ...f,
      rating: ratings[f.id] || "",
      isCustom: false
    }))
  ];

  // Summary counts
  const okCount = allItems.filter((it) => it.rating === "ok").length;
  const limitCount = allItems.filter((it) => it.rating === "limit").length;
  const ngCount = allItems.filter((it) => it.rating === "ng").length;
  els.fodmapMySummary.innerHTML = `
    <span class="fodmap-stat-pill is-ok">◎ OK：${okCount}件</span>
    <span class="fodmap-stat-pill is-limit">△ 少量OK：${limitCount}件</span>
    <span class="fodmap-stat-pill is-ng">✕ NG：${ngCount}件</span>
  `;

  // Filter
  const q = fodmapQuery.trim().toLowerCase();
  const filtered = allItems.filter((it) => {
    if (fodmapFilter === "low" && it.level !== "low") return false;
    if (fodmapFilter === "high" && it.level !== "high") return false;
    if (fodmapFilter === "mine" && !it.rating) return false;
    if (q) {
      const hay = `${it.name} ${it.category} ${it.note} ${it.keywords || ""}`.toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  });

  els.fodmapFoodList.innerHTML = "";
  if (filtered.length === 0) {
    els.fodmapFoodList.innerHTML = `<div class="fodmap-empty">条件に合う食材が見つかりませんでした。上のフォームから自分の食材として追加できます。</div>`;
    return;
  }

  const rateDefs = [
    { key: "ok",    label: "◎ OK",    cls: "active-ok" },
    { key: "limit", label: "△ 少量",  cls: "active-limit" },
    { key: "ng",    label: "✕ NG",    cls: "active-ng" }
  ];

  filtered.forEach((it) => {
    const card = document.createElement("div");
    card.className = `fodmap-item level-${it.level}`;

    const badgeHtml = it.level === "low"
      ? `<span class="fodmap-item-badge is-low">低FODMAP</span>`
      : it.level === "high"
        ? `<span class="fodmap-item-badge is-high">高FODMAP・注意</span>`
        : `<span class="fodmap-item-badge is-custom">自分追加</span>`;

    const info = document.createElement("div");
    info.className = "fodmap-item-info";
    info.innerHTML = `
      <div class="fodmap-item-top">
        <span class="fodmap-item-name">${escapeHtml(it.name)}</span>
        <span class="fodmap-item-cat">${escapeHtml(it.category)}</span>
        ${badgeHtml}
      </div>
      ${it.note ? `<div class="fodmap-item-note">${escapeHtml(it.note)}</div>` : ""}
    `;

    const rateGroup = document.createElement("div");
    rateGroup.className = "fodmap-rate-group";

    rateDefs.forEach((rd) => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = `rate-btn${it.rating === rd.key ? ` ${rd.cls}` : ""}`;
      btn.textContent = rd.label;
      btn.addEventListener("click", () => {
        if (it.isCustom) {
          const target = getCustomFoods().find((c) => c.id === it.id);
          if (target) target.rating = rd.key;
        } else {
          const r = getFoodRatings();
          if (r[it.id] === rd.key) {
            delete r[it.id];
          } else {
            r[it.id] = rd.key;
          }
        }
        saveStore();
        renderFodmapPanel();
      });
      rateGroup.appendChild(btn);
    });

    if (it.isCustom) {
      const delBtn = document.createElement("button");
      delBtn.type = "button";
      delBtn.className = "tpl-del-row-btn";
      delBtn.title = "この食材を削除";
      delBtn.textContent = "✕";
      delBtn.addEventListener("click", () => {
        store.customFoods = getCustomFoods().filter((c) => c.id !== it.id);
        saveStore();
        renderFodmapPanel();
        showToast(`「${it.name}」を削除しました`);
      });
      rateGroup.appendChild(delBtn);
    }

    card.append(info, rateGroup);
    els.fodmapFoodList.appendChild(card);
  });
}

// --- Templates Manager & Editor ---
function getCustomTemplates() {
  if (!Array.isArray(store.customTemplates)) {
    store.customTemplates = [];
  }
  return store.customTemplates;
}

function applyScheduleItems(items, labelName) {
  if (!items || items.length === 0) return;
  const day = getDayData();
  if (day.events.length > 0) {
    if (!confirm(`${formatDateJapanese(currentDateKey)} の現在の予定を「${labelName}」で置き換えますか？`)) {
      return;
    }
  }
  day.events = items.map((t) => ({
    id: uid(),
    title: t.title,
    category: t.category || "other",
    start: t.start,
    end: t.end,
    note: t.note || "",
    done: false
  }));
  saveStore();
  els.templateModal.hidden = true;
  renderAll();
  showToast(`「${labelName}」を適用しました🌿`);
}

function renderTemplateModalLists() {
  const customs = getCustomTemplates();
  els.customTplCount.textContent = `${customs.length}件`;
  els.customTemplateList.innerHTML = "";

  if (customs.length === 0) {
    els.customTemplateList.innerHTML = `<div class="tpl-empty-box">まだマイテンプレートはありません。上の「今の1日から作成」や「ゼロから新規作成」、または下の公式プリセットの「複製してアレンジ」から作れます。</div>`;
  } else {
    customs.forEach((tpl) => {
      const card = document.createElement("div");
      card.className = "tpl-card-wrap";

      const main = document.createElement("div");
      main.className = "tpl-card-main";
      main.innerHTML = `
        <div class="template-icon">${escapeHtml(tpl.icon || "⭐")}</div>
        <div class="template-info">
          <h3>${escapeHtml(tpl.name)}</h3>
          <p>${escapeHtml(tpl.desc || `予定 ${tpl.items.length}件`)}（${tpl.items.length}件）</p>
        </div>
      `;

      const actions = document.createElement("div");
      actions.className = "tpl-card-actions";

      const applyBtn = document.createElement("button");
      applyBtn.type = "button";
      applyBtn.className = "btn btn-primary btn-xs";
      applyBtn.textContent = "適用する";
      applyBtn.addEventListener("click", () => applyScheduleItems(tpl.items, tpl.name));

      const editBtn = document.createElement("button");
      editBtn.type = "button";
      editBtn.className = "btn btn-ghost btn-xs";
      editBtn.textContent = "✏️ 編集";
      editBtn.addEventListener("click", () => openTemplateEditor("edit", tpl));

      const dupBtn = document.createElement("button");
      dupBtn.type = "button";
      dupBtn.className = "btn btn-ghost btn-xs";
      dupBtn.textContent = "📋 複製";
      dupBtn.addEventListener("click", () => openTemplateEditor("duplicate", tpl));

      const delBtn = document.createElement("button");
      delBtn.type = "button";
      delBtn.className = "btn btn-danger-ghost btn-xs";
      delBtn.textContent = "🗑️ 削除";
      delBtn.addEventListener("click", () => {
        if (!confirm(`マイテンプレート「${tpl.name}」を削除しますか？`)) return;
        store.customTemplates = customs.filter((c) => c.id !== tpl.id);
        saveStore();
        renderTemplateModalLists();
        showToast(`「${tpl.name}」を削除しました`);
      });

      actions.append(applyBtn, editBtn, dupBtn, delBtn);
      card.append(main, actions);
      els.customTemplateList.appendChild(card);
    });
  }

  // Preset templates
  els.presetTemplateList.innerHTML = "";
  PRESET_META.forEach((preset) => {
    const items = TEMPLATES[preset.key] || [];
    const card = document.createElement("div");
    card.className = `tpl-card-wrap${preset.featured ? " is-featured" : ""}`;

    const main = document.createElement("div");
    main.className = "tpl-card-main";
    main.innerHTML = `
      <div class="template-icon">${preset.icon}</div>
      <div class="template-info">
        <h3>${escapeHtml(preset.name)}</h3>
        <p>${escapeHtml(preset.desc)}</p>
      </div>
    `;

    const actions = document.createElement("div");
    actions.className = "tpl-card-actions";

    const applyBtn = document.createElement("button");
    applyBtn.type = "button";
    applyBtn.className = "btn btn-primary btn-xs";
    applyBtn.textContent = "適用する";
    applyBtn.addEventListener("click", () => applyScheduleItems(items, preset.name));

    const dupBtn = document.createElement("button");
    dupBtn.type = "button";
    dupBtn.className = "btn btn-soft btn-xs";
    dupBtn.textContent = "📋 複製してアレンジ";
    dupBtn.addEventListener("click", () => {
      openTemplateEditor("duplicate", {
        name: `${preset.name}（アレンジ）`,
        icon: preset.icon,
        desc: preset.desc,
        items
      });
    });

    actions.append(applyBtn, dupBtn);
    card.append(main, actions);
    els.presetTemplateList.appendChild(card);
  });
}

// Template Editor State
let editorItems = [];
let editorSelectedIcon = "⭐";

function openTemplateEditor(mode, sourceTpl = null) {
  if (mode === "fromDay") {
    const day = getDayData();
    if (!day.events || day.events.length === 0) {
      showToast("現在の日に予定がありません。「ゼロから新規作成」をお試しください");
      return;
    }
    els.templateEditorTitle.textContent = "💾 今の1日からテンプレートを作成";
    els.tplEditId.value = "";
    els.tplEditName.value = "";
    els.tplEditDesc.value = `${formatDateJapanese(currentDateKey)}のスケジュールをベースに作成`;
    editorSelectedIcon = "⭐";
    editorItems = [...day.events]
      .sort((a, b) => timeToMins(a.start) - timeToMins(b.start))
      .map((ev) => ({
        start: ev.start,
        end: ev.end === "24:00" ? "23:55" : ev.end,
        category: ev.category || "other",
        title: ev.title,
        note: ev.note || ""
      }));
  } else if (mode === "edit" && sourceTpl) {
    els.templateEditorTitle.textContent = "✏️ マイテンプレートを編集";
    els.tplEditId.value = sourceTpl.id;
    els.tplEditName.value = sourceTpl.name;
    els.tplEditDesc.value = sourceTpl.desc || "";
    editorSelectedIcon = sourceTpl.icon || "⭐";
    editorItems = (sourceTpl.items || []).map((it) => ({
      start: it.start,
      end: it.end === "24:00" ? "23:55" : it.end,
      category: it.category || "other",
      title: it.title,
      note: it.note || ""
    }));
  } else if (mode === "duplicate" && sourceTpl) {
    els.templateEditorTitle.textContent = "📋 テンプレートを複製して作成";
    els.tplEditId.value = "";
    els.tplEditName.value = sourceTpl.name.includes("アレンジ") || sourceTpl.name.includes("コピー")
      ? sourceTpl.name
      : `${sourceTpl.name}（コピー）`;
    els.tplEditDesc.value = sourceTpl.desc || "";
    editorSelectedIcon = sourceTpl.icon || "⭐";
    editorItems = (sourceTpl.items || []).map((it) => ({
      start: it.start,
      end: it.end === "24:00" ? "23:55" : it.end,
      category: it.category || "other",
      title: it.title,
      note: it.note || ""
    }));
  } else {
    els.templateEditorTitle.textContent = "📝 新しいテンプレートを作成";
    els.tplEditId.value = "";
    els.tplEditName.value = "";
    els.tplEditDesc.value = "";
    editorSelectedIcon = "🥣";
    editorItems = [
      { start: "06:30", end: "06:45", category: "relax", title: "自家製・電解質ウォーター", note: "白湯＋自然塩＋にがり1〜2滴" },
      { start: "07:15", end: "07:45", category: "meal",  title: "朝食（みそ汁＋お米）", note: "" },
      { start: "12:00", end: "12:45", category: "meal",  title: "昼食", note: "" },
      { start: "18:00", end: "18:45", category: "meal",  title: "夕食", note: "" }
    ];
  }

  renderTplIconPicker();
  renderTplEditorRows();
  els.templateModal.hidden = true;
  els.templateEditorModal.hidden = false;
  els.tplEditName.focus();
}

function closeTemplateEditor() {
  els.templateEditorModal.hidden = true;
}

function renderTplIconPicker() {
  const wrap = els.tplIconPicker;
  wrap.innerHTML = "";
  TEMPLATE_ICONS.forEach((ic) => {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = `icon-pick-btn${editorSelectedIcon === ic ? " active" : ""}`;
    btn.textContent = ic;
    btn.addEventListener("click", () => {
      editorSelectedIcon = ic;
      renderTplIconPicker();
    });
    wrap.appendChild(btn);
  });
}

function renderTplMmcPreview() {
  const box = els.tplMmcPreview;
  box.innerHTML = "";
  const meals = editorItems
    .filter((it) => it.category === "meal" && it.start && it.end && timeToMins(it.end) > timeToMins(it.start))
    .sort((a, b) => timeToMins(a.start) - timeToMins(b.start));

  if (meals.length < 2) {
    box.innerHTML = `<span class="subtle-text">食事カテゴリの予定を2件以上入れると自動で間隔を表示します</span>`;
    return;
  }

  for (let i = 0; i < meals.length - 1; i++) {
    const gap = timeToMins(meals[i + 1].start) - timeToMins(meals[i].end);
    if (gap < 0) continue;
    const isGood = gap >= 240;
    const chip = document.createElement("span");
    chip.className = `mmc-gap-chip ${isGood ? "is-good" : "is-short"}`;
    chip.textContent = `${i + 1}→${i + 2}食目：${formatDuration(gap)} ${isGood ? "◎" : "△"}`;
    box.appendChild(chip);
  }

  const overnight = (1440 - timeToMins(meals[meals.length - 1].end)) + timeToMins(meals[0].start);
  const isNightGood = overnight >= 690;
  const nightChip = document.createElement("span");
  nightChip.className = `mmc-gap-chip ${isNightGood ? "is-good" : "is-short"}`;
  nightChip.textContent = `夜間空腹目安：${formatDuration(overnight)} ${isNightGood ? "◎" : "△"}`;
  box.appendChild(nightChip);
}

function renderTplEditorRows() {
  const list = els.tplItemsList;
  list.innerHTML = "";
  els.tplRowCount.textContent = String(editorItems.length);

  editorItems.forEach((item, idx) => {
    const row = document.createElement("div");
    row.className = "tpl-item-row";

    const top = document.createElement("div");
    top.className = "tpl-item-top";

    const startIn = document.createElement("input");
    startIn.type = "time";
    startIn.className = "input";
    startIn.value = item.start;
    startIn.required = true;
    startIn.addEventListener("change", (e) => {
      editorItems[idx].start = e.target.value;
      renderTplMmcPreview();
    });

    const endIn = document.createElement("input");
    endIn.type = "time";
    endIn.className = "input";
    endIn.value = item.end;
    endIn.required = true;
    endIn.addEventListener("change", (e) => {
      editorItems[idx].end = e.target.value;
      renderTplMmcPreview();
    });

    const catSel = document.createElement("select");
    catSel.className = "select-sm";
    Object.entries(CATEGORIES).forEach(([k, meta]) => {
      const opt = document.createElement("option");
      opt.value = k;
      opt.textContent = `${meta.icon} ${meta.label}`;
      if (k === item.category) opt.selected = true;
      catSel.appendChild(opt);
    });
    catSel.addEventListener("change", (e) => {
      editorItems[idx].category = e.target.value;
      renderTplMmcPreview();
    });

    const titleIn = document.createElement("input");
    titleIn.type = "text";
    titleIn.className = "input";
    titleIn.placeholder = "予定のタイトル";
    titleIn.value = item.title;
    titleIn.required = true;
    titleIn.addEventListener("input", (e) => {
      editorItems[idx].title = e.target.value;
    });

    const delBtn = document.createElement("button");
    delBtn.type = "button";
    delBtn.className = "tpl-del-row-btn";
    delBtn.title = "この行を削除";
    delBtn.textContent = "✕";
    delBtn.addEventListener("click", () => {
      editorItems.splice(idx, 1);
      renderTplEditorRows();
    });

    top.append(startIn, endIn, catSel, titleIn, delBtn);

    const noteIn = document.createElement("input");
    noteIn.type = "text";
    noteIn.className = "input tpl-item-note";
    noteIn.placeholder = "メモ・意識すること（任意）";
    noteIn.value = item.note || "";
    noteIn.addEventListener("input", (e) => {
      editorItems[idx].note = e.target.value;
    });

    row.append(top, noteIn);
    list.appendChild(row);
  });

  renderTplMmcPreview();
}

function handleSaveTemplateEditor(e) {
  e.preventDefault();
  const name = els.tplEditName.value.trim();
  const desc = els.tplEditDesc.value.trim();
  if (!name) {
    showToast("テンプレート名を入力してください");
    return;
  }

  const validItems = editorItems
    .map((it) => ({
      start: it.start,
      end: it.end,
      category: it.category || "other",
      title: (it.title || "").trim(),
      note: (it.note || "").trim()
    }))
    .filter((it) => it.title && it.start && it.end && timeToMins(it.end) > timeToMins(it.start))
    .sort((a, b) => timeToMins(a.start) - timeToMins(b.start));

  if (validItems.length === 0) {
    showToast("開始より終了が後の有効な予定を1件以上入れてください");
    return;
  }

  const customs = getCustomTemplates();
  const editId = els.tplEditId.value;
  if (editId) {
    const target = customs.find((c) => c.id === editId);
    if (target) {
      Object.assign(target, { name, icon: editorSelectedIcon, desc, items: validItems });
    }
    showToast(`マイテンプレート「${name}」を更新しました⭐`);
  } else {
    customs.unshift({
      id: uid(),
      name,
      icon: editorSelectedIcon,
      desc,
      items: validItems
    });
    showToast(`マイテンプレート「${name}」を作成しました⭐`);
  }

  saveStore();
  closeTemplateEditor();
  renderTemplateModalLists();
  els.templateModal.hidden = false;
}

// --- Breathing Timer ---
const BREATHE_MODES = {
  "478": [
    { phase: "吸う", secs: 4, cls: "inhale", tip: "鼻からゆっくり息を吸い込みます" },
    { phase: "止める", secs: 7, cls: "hold", tip: "息をやさしくキープします" },
    { phase: "吐く", secs: 8, cls: "exhale", tip: "口から細く長く息を吐き切ります" }
  ],
  "444": [
    { phase: "吸う", secs: 4, cls: "inhale", tip: "鼻から4秒かけて吸い込みます" },
    { phase: "止める", secs: 4, cls: "hold", tip: "肩の力を抜いてキープします" },
    { phase: "吐く", secs: 4, cls: "exhale", tip: "4秒かけてゆっくり吐き出します" }
  ]
};

let breatheMode = "478";
let breatheTimerId = null;
let breatheStepIdx = 0;
let breatheRemain = 0;

function startBreathing() {
  stopBreathing(false);
  breatheStepIdx = 0;
  els.breatheStartBtn.hidden = true;
  els.breatheStopBtn.hidden = false;
  runBreatheStep();
}

function runBreatheStep() {
  const steps = BREATHE_MODES[breatheMode];
  const step = steps[breatheStepIdx % steps.length];
  breatheRemain = step.secs;
  updateBreatheUI(step, breatheRemain);

  breatheTimerId = setInterval(() => {
    breatheRemain -= 1;
    if (breatheRemain <= 0) {
      clearInterval(breatheTimerId);
      breatheStepIdx += 1;
      runBreatheStep();
    } else {
      updateBreatheUI(step, breatheRemain);
    }
  }, 1000);
}

function updateBreatheUI(step, count) {
  els.breatheCircle.className = `breathe-circle ${step.cls}`;
  els.breathePhase.textContent = step.phase;
  els.breatheCount.textContent = String(count);
  els.breatheTip.textContent = step.tip;
}

function stopBreathing(resetUI = true) {
  if (breatheTimerId) {
    clearInterval(breatheTimerId);
    breatheTimerId = null;
  }
  if (resetUI) {
    els.breatheCircle.className = "breathe-circle";
    els.breathePhase.textContent = "準備";
    els.breatheCount.textContent = "−";
    els.breatheTip.textContent = "肩の力を抜いて、スタートを押してください。";
    els.breatheStartBtn.hidden = false;
    els.breatheStopBtn.hidden = true;
  }
}

// --- Notifications ---
let notifyEnabled = safeGetStorage(NOTIFY_KEY, "off") === "on";
const notifiedKeys = new Set();

function updateNotifyUI() {
  if (!els.notifyToggleBtn) return;
  els.notifyToggleBtn.textContent = notifyEnabled ? "🔔 ON" : "🔕 OFF";
  els.notifyToggleBtn.classList.toggle("btn-soft", notifyEnabled);
  els.notifyToggleBtn.classList.toggle("btn-ghost", !notifyEnabled);
  els.notifyToggleBtn.title = notifyEnabled
    ? "リマインダー通知：ON（クリックでOFF）"
    : "リマインダー通知：OFF（クリックでON）";
}

async function toggleNotifications() {
  if (notifyEnabled) {
    notifyEnabled = false;
    safeSetStorage(NOTIFY_KEY, "off");
    updateNotifyUI();
    showToast("リマインダー通知をOFFにしました");
    return;
  }

  if ("Notification" in window && Notification.permission === "default") {
    try {
      await Notification.requestPermission();
    } catch {
      // Fallback to in-app toast + chime
    }
  }
  notifyEnabled = true;
  safeSetStorage(NOTIFY_KEY, "on");
  updateNotifyUI();
  playGentleChime();
  showToast("やさしいリマインダー通知をONにしました🔔");
}

function fireGentleReminder(key, title, body) {
  if (notifiedKeys.has(key)) return;
  notifiedKeys.add(key);
  playGentleChime();
  showToast(`${title} ${body}`);
  if ("Notification" in window && Notification.permission === "granted") {
    try {
      new Notification(title, { body });
    } catch {
      // Ignore if file:// blocks native notifications
    }
  }
}

function checkReminders() {
  if (!notifyEnabled || getAppMode() !== "schedule") return;
  const now = new Date();
  const todayKey = formatDateKey(now);
  const todayData = store.days[todayKey];
  if (!todayData || !todayData.events) return;

  const nowMins = now.getHours() * 60 + now.getMinutes();

  // Event start reminders (allow 0–3 min catch-up window if tab was throttled)
  todayData.events.forEach((ev) => {
    if (ev.done) return;
    const diff = nowMins - timeToMins(ev.start);
    if (diff >= 0 && diff <= 3) {
      fireGentleReminder(`ev_${todayKey}_${ev.id}`, `⏰ ${ev.start} の予定`, ev.title);
    }
  });

  // MMC start reminder (90 mins after meal end, 0–3 min catch-up window)
  todayData.events
    .filter((ev) => ev.category === "meal")
    .forEach((meal) => {
      const diff = nowMins - (timeToMins(meal.end) + 90);
      if (diff >= 0 && diff <= 3) {
        fireGentleReminder(
          `mmc_${todayKey}_${meal.id}`,
          "🧹 MMCお掃除スタート",
          "食後90分たちました。無糖の白湯や麦茶でお腹を休めましょう"
        );
      }
    });
}

// --- Posture & Autonomic Reset Exercises + Guided Timer ---
const POSTURE_STEPS = [
  {
    id: "chest_open",
    shortLabel: "① 胸開き",
    tag: "猫背・呼吸",
    secs: 30,
    title: "① 胸開き＆肩甲骨寄せ（W字ストレッチ）",
    meta: "30秒（5秒×3〜5回）",
    cue: "肘を曲げてW字 → 吸いながら胸を斜め上へ開いてキープ、吐いて脱力",
    desc: "肘を曲げてW字を作り、息を吸いながら胸を斜め上に開いて肩甲骨を寄せます。吐きながらストンと脱力。"
  },
  {
    id: "chin_tuck",
    shortLabel: "② あご引き",
    tag: "スマホ首",
    secs: 30,
    title: "② あご引き＆首の後ろ伸ばし（チンタック）",
    meta: "30秒（5秒×3〜5回）",
    cue: "目線は水平のまま、あごを軽く後ろへ引いて首の後ろをスーッと伸ばす",
    desc: "目線を水平に保ったまま、あごを軽く後ろへ水平に引きます。スマホ首と首元の緊張をゆるめます。"
  },
  {
    id: "pelvis_diaphragm",
    shortLabel: "③ 骨盤立て",
    tag: "お腹の張り",
    secs: 30,
    title: "③ 坐骨で骨盤立て ＋ 横隔膜ほぐし呼吸",
    meta: "30秒（長い吐息×3回）",
    cue: "お尻の坐骨で座面を押して骨盤を立て、みぞおちをさすりながら長く吐く",
    desc: "お尻の2つの骨（坐骨）で椅子を押して骨盤を立て、みぞおち周りをやさしくさすりながら長く息を吐きます。"
  },
  {
    id: "cat_cow",
    shortLabel: "④ 背骨ゆらし",
    tag: "背骨・自律神経",
    secs: 40,
    title: "④ キャット＆カウ（背骨ゆらし体操）",
    meta: "40秒（ゆっくり5〜8往復）",
    cue: "吐きながら背中を丸め、吸いながら胸を開く動きをゆっくり往復",
    desc: "四つん這い（または椅子で膝に手を置く）で、吐きながら背中を丸め、吸いながら胸を開く動きを往復します。"
  },
  {
    id: "neck_release",
    shortLabel: "⑤ 首ほぐし",
    tag: "首の緊張",
    secs: 30,
    title: "⑤ 首の付け根ほぐし（ストレートネック対策）",
    meta: "30秒（10秒×3箇所）",
    cue: "後頭部と首の境目のくぼみに指の腹を当て、頭を軽く預けてゆるめる",
    desc: "後頭部と首の境目のくぼみに指の腹を当て、頭を軽く後ろへ預けてやさしくゆるめます（強く揉まない・寝る前のバスタオル首枕も◎）。"
  }
];

function loadEnabledFlags(storageKey, length) {
  try {
    const raw = safeGetStorage(storageKey);
    if (raw) {
      const arr = JSON.parse(raw);
      if (Array.isArray(arr) && arr.length === length) {
        return arr.map(Boolean);
      }
    }
  } catch {
    // Fallback to all enabled
  }
  return Array(length).fill(true);
}

function clampInt(val, min, max, fallback) {
  const n = Math.round(Number(val));
  if (!Number.isFinite(n)) return fallback;
  return Math.max(min, Math.min(max, n));
}

function loadTimerCfg(storageKey, defaults) {
  try {
    const raw = safeGetStorage(storageKey);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed && typeof parsed === "object") {
        return { ...defaults, ...parsed };
      }
    }
  } catch {
    // Fallback to defaults
  }
  return { ...defaults };
}

let postureEnabled = loadEnabledFlags(POSTURE_ENABLED_KEY, POSTURE_STEPS.length);
let postureCfg = loadTimerCfg(POSTURE_CFG_KEY, { secs: 30, sets: 1, rest: 3 });
postureCfg.secs = clampInt(postureCfg.secs, 10, 180, 30);
postureCfg.sets = clampInt(postureCfg.sets, 1, 5, 1);
postureCfg.rest = clampInt(postureCfg.rest, 0, 30, 3);
let postureDone = new Set();
let postureStepIdx = 0;
let postureCurrentSet = 1;
let postureIsRest = false;
let postureRemainSecs = postureCfg.secs;
let postureTimerId = null;

function syncPostureCfgInputs() {
  if (els.postureSecsInput) els.postureSecsInput.value = String(postureCfg.secs);
  if (els.postureSetsInput) els.postureSetsInput.value = String(postureCfg.sets);
  if (els.postureRestInput) els.postureRestInput.value = String(postureCfg.rest);
}

function updatePostureCfg(partial) {
  postureCfg = {
    secs: clampInt(partial.secs ?? postureCfg.secs, 10, 180, 30),
    sets: clampInt(partial.sets ?? postureCfg.sets, 1, 5, 1),
    rest: clampInt(partial.rest ?? postureCfg.rest, 0, 30, 3)
  };
  safeSetStorage(POSTURE_CFG_KEY, JSON.stringify(postureCfg));
  syncPostureCfgInputs();
  if (!postureTimerId) {
    postureIsRest = false;
    postureCurrentSet = 1;
    postureRemainSecs = postureCfg.secs;
  }
  renderPostureTimer();
  renderPostureSteps();
}

function getFirstEnabledPostureIdx(fromIdx = 0) {
  for (let i = fromIdx; i < POSTURE_STEPS.length; i++) {
    if (postureEnabled[i]) return i;
  }
  return -1;
}

function formatTimerClock(secs) {
  const safe = Math.max(0, secs);
  const m = Math.floor(safe / 60);
  const s = safe % 60;
  return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
}

function renderPostureIncludeChecks() {
  const wrap = els.postureIncludeChecks;
  if (!wrap) return;
  wrap.innerHTML = "";
  POSTURE_STEPS.forEach((step, idx) => {
    const label = document.createElement("label");
    label.className = `tool-include-chip${postureEnabled[idx] ? " is-on" : ""}`;
    const cb = document.createElement("input");
    cb.type = "checkbox";
    cb.checked = postureEnabled[idx];
    cb.addEventListener("change", () => {
      postureEnabled[idx] = cb.checked;
      safeSetStorage(POSTURE_ENABLED_KEY, JSON.stringify(postureEnabled));
      if (!postureEnabled[postureStepIdx]) {
        const nextIdx = getFirstEnabledPostureIdx(postureStepIdx + 1);
        const fallbackIdx = nextIdx !== -1 ? nextIdx : getFirstEnabledPostureIdx(0);
        if (fallbackIdx === -1) {
          stopPostureTimer();
        } else {
          postureStepIdx = fallbackIdx;
          postureIsRest = false;
          postureRemainSecs = postureCfg.secs;
        }
      }
      renderPostureIncludeChecks();
      renderPostureTimer();
      renderPostureSteps();
    });
    const span = document.createElement("span");
    span.textContent = step.shortLabel;
    label.append(cb, span);
    wrap.appendChild(label);
  });
}

function renderPostureTimer() {
  if (!els.postureTimerDisplay) return;
  const enabledCount = postureEnabled.filter(Boolean).length;
  if (enabledCount === 0) {
    els.postureTimerDisplay.textContent = "--:--";
    if (els.postureTimerBar) els.postureTimerBar.style.width = "0%";
    if (els.postureTimerTitle) els.postureTimerTitle.textContent = "⏱️ 実施する体操が選択されていません";
    if (els.postureTimerMsg) els.postureTimerMsg.textContent = "上のチェックボックスから実施したい体操を1つ以上選んでください。";
    if (els.postureTimerStartBtn) els.postureTimerStartBtn.textContent = "▶ スタート";
    if (typeof updateExerciseAnimStage === "function") {
      updateExerciseAnimStage(els.postureAnimStage, {
        animId: "rest_relax",
        state: "rest",
        badgeText: "未選択",
        captionText: "実施したい体操をチェックすると動きが表示されます"
      });
    }
    return;
  }
  if (!postureEnabled[postureStepIdx]) {
    const first = getFirstEnabledPostureIdx(0);
    if (first !== -1) {
      postureStepIdx = first;
      postureRemainSecs = postureCfg.secs;
    }
  }
  const step = POSTURE_STEPS[postureStepIdx] || POSTURE_STEPS[0];
  const totalSecs = postureIsRest ? Math.max(1, postureCfg.rest) : postureCfg.secs;
  const setSuffix = postureCfg.sets > 1 ? `（${postureCurrentSet}/${postureCfg.sets}セット）` : "";
  els.postureTimerDisplay.textContent = formatTimerClock(postureRemainSecs);
  if (els.postureTimerBar) {
    els.postureTimerBar.style.width = `${Math.round((postureRemainSecs / totalSecs) * 100)}%`;
  }
  if (els.postureTimerTitle) {
    els.postureTimerTitle.textContent = postureIsRest
      ? `🌿 次の体操へ準備中...${setSuffix}`
      : `⏱️ ${step.title}${setSuffix}`;
  }
  if (els.postureTimerMsg) {
    if (postureIsRest) {
      const nextIdx = getFirstEnabledPostureIdx(postureStepIdx + 1);
      const nextStep = nextIdx !== -1
        ? POSTURE_STEPS[nextIdx]
        : (postureCurrentSet < postureCfg.sets ? POSTURE_STEPS[getFirstEnabledPostureIdx(0)] : null);
      els.postureTimerMsg.textContent = nextStep ? `つぎ：${nextStep.title}` : "まもなく完了です";
    } else if (postureTimerId) {
      els.postureTimerMsg.textContent = step.cue;
    } else {
      const totalSteps = enabledCount * postureCfg.sets;
      const estSecs = totalSteps * postureCfg.secs + Math.max(0, totalSteps - 1) * postureCfg.rest;
      const setsText = postureCfg.sets > 1 ? ` × ${postureCfg.sets}セット` : "";
      els.postureTimerMsg.textContent = `選択中の ${enabledCount}種（各${postureCfg.secs}秒${setsText}・合計約${formatTimerClock(estSecs)}）をチャイムで案内します。`;
    }
  }
  if (els.postureTimerStartBtn) {
    els.postureTimerStartBtn.textContent = postureTimerId ? "⏸ 一時停止" : "▶ スタート";
  }
  if (typeof updateExerciseAnimStage === "function") {
    const isCompleted = !postureTimerId && postureRemainSecs === 0;
    updateExerciseAnimStage(els.postureAnimStage, {
      animId: postureIsRest || isCompleted ? "rest_relax" : step.id,
      state: postureIsRest ? "rest" : (postureTimerId ? "playing" : (isCompleted ? "done" : "preview")),
      badgeText: postureIsRest ? "🌿 休憩中" : (postureTimerId ? "● 実行中" : (isCompleted ? "✨ 完了" : "▶ 動きプレビュー")),
      captionText: postureIsRest ? "肩の力を抜いて次の体操へ準備しましょう" : step.cue
    });
  }
}

function stopPostureTimer() {
  if (postureTimerId) {
    clearInterval(postureTimerId);
    postureTimerId = null;
  }
  renderPostureTimer();
  renderPostureSteps();
}

function resetPostureTimer() {
  stopPostureTimer();
  const first = getFirstEnabledPostureIdx(0);
  postureStepIdx = first !== -1 ? first : 0;
  postureCurrentSet = 1;
  postureIsRest = false;
  postureRemainSecs = postureCfg.secs;
  renderPostureTimer();
  renderPostureSteps();
}

function nextPostureStep() {
  const first = getFirstEnabledPostureIdx(0);
  if (first === -1) {
    showToast("実施する体操を1つ以上チェックしてください");
    return;
  }
  const wasRunning = Boolean(postureTimerId);
  postureIsRest = false;
  const nextIdx = getFirstEnabledPostureIdx(postureStepIdx + 1);
  if (nextIdx !== -1) {
    postureStepIdx = nextIdx;
    postureRemainSecs = postureCfg.secs;
  } else if (postureCurrentSet < postureCfg.sets) {
    postureCurrentSet += 1;
    postureStepIdx = first;
    postureRemainSecs = postureCfg.secs;
  } else {
    postureCurrentSet = 1;
    postureStepIdx = first;
    postureRemainSecs = postureCfg.secs;
    if (wasRunning) stopPostureTimer();
  }
  renderPostureTimer();
  renderPostureSteps();
}

function togglePostureTimer() {
  if (postureTimerId) {
    stopPostureTimer();
    return;
  }
  const first = getFirstEnabledPostureIdx(0);
  if (first === -1) {
    showToast("実施する体操を1つ以上チェックしてください");
    return;
  }
  if (!postureEnabled[postureStepIdx] || postureRemainSecs <= 0) {
    postureStepIdx = first;
    postureCurrentSet = 1;
    postureIsRest = false;
    postureRemainSecs = postureCfg.secs;
  }
  postureTimerId = setInterval(() => {
    postureRemainSecs -= 1;
    if (postureRemainSecs <= 0) {
      if (postureIsRest) {
        const nextIdx = getFirstEnabledPostureIdx(postureStepIdx + 1);
        if (nextIdx !== -1) {
          postureStepIdx = nextIdx;
        } else if (postureCurrentSet < postureCfg.sets) {
          postureCurrentSet += 1;
          postureDone.clear();
          postureStepIdx = getFirstEnabledPostureIdx(0);
        } else {
          stopPostureTimer();
          return;
        }
        postureIsRest = false;
        postureRemainSecs = postureCfg.secs;
      } else {
        const curStep = POSTURE_STEPS[postureStepIdx];
        postureDone.add(curStep.id);
        playGentleChime();
        const nextIdx = getFirstEnabledPostureIdx(postureStepIdx + 1);
        const hasMore = nextIdx !== -1 || postureCurrentSet < postureCfg.sets;
        if (!hasMore) {
          stopPostureTimer();
          postureRemainSecs = 0;
          const enabledCount = postureEnabled.filter(Boolean).length;
          if (els.postureTimerTitle) els.postureTimerTitle.textContent = `✨ 姿勢リセット体操（${enabledCount}種×${postureCfg.sets}セット）完了！`;
          if (els.postureTimerMsg) els.postureTimerMsg.textContent = "お疲れさまでした！下のボタンで今日の習慣を完了にできます。";
          renderPostureSteps();
          showToast(`姿勢リセット体操（${enabledCount}種）完了！呼吸とお腹が軽くなりました🧍✨`);
          return;
        }
        if (postureCfg.rest > 0) {
          postureIsRest = true;
          postureRemainSecs = postureCfg.rest;
        } else {
          if (nextIdx !== -1) {
            postureStepIdx = nextIdx;
          } else {
            postureCurrentSet += 1;
            postureDone.clear();
            postureStepIdx = getFirstEnabledPostureIdx(0);
          }
          postureRemainSecs = postureCfg.secs;
        }
      }
      renderPostureSteps();
    }
    renderPostureTimer();
  }, 1000);
  renderPostureTimer();
  renderPostureSteps();
}

function renderPostureSteps() {
  renderPostureIncludeChecks();
  const list = els.postureStepList;
  if (!list) return;
  list.innerHTML = "";
  const enabledSteps = POSTURE_STEPS.filter((_, i) => postureEnabled[i]);
  const doneCount = enabledSteps.filter((s) => postureDone.has(s.id)).length;
  if (els.postureProgressText) {
    els.postureProgressText.textContent = enabledSteps.length > 0
      ? `姿勢リセット進捗：${doneCount} / ${enabledSteps.length}${doneCount === enabledSteps.length ? " ✨完了!" : ""}`
      : "姿勢リセット進捗：実施項目なし";
  }

  POSTURE_STEPS.forEach((step, idx) => {
    const isEnabled = postureEnabled[idx];
    const isDone = isEnabled && postureDone.has(step.id);
    const isCurrent = isEnabled && Boolean(postureTimerId) && !postureIsRest && idx === postureStepIdx;
    const card = document.createElement("button");
    card.type = "button";
    card.className = `posture-step-card${isDone ? " is-done" : ""}${isCurrent ? " is-current" : ""}${!isEnabled ? " is-excluded" : ""}`;
    card.disabled = !isEnabled;
    card.innerHTML = `
      <span class="posture-check">${isDone ? "✓" : (!isEnabled ? "−" : "")}</span>
      <div class="posture-step-body">
        <div class="posture-step-top">
          <strong>${escapeHtml(step.title)}</strong>
          <div class="posture-step-badges">
            ${isEnabled ? `<span role="button" tabindex="0" class="posture-preview-btn${idx === postureStepIdx ? " is-active" : ""}" data-preview-posture="${idx}" title="この体操の動きをプレビュー">${idx === postureStepIdx ? "▶ 表示中" : "🎬 動き"}</span>` : ""}
            <span class="posture-step-tag">${isEnabled ? escapeHtml(step.tag) : "省略中"}</span>
            <span class="posture-step-meta">${postureCfg.secs}秒</span>
          </div>
        </div>
        <p>${escapeHtml(step.desc)}</p>
      </div>
    `;
    const prevBtn = card.querySelector("[data-preview-posture]");
    if (prevBtn) {
      const triggerPreview = (e) => {
        e.stopPropagation();
        if (!isEnabled) return;
        stopPostureTimer();
        postureStepIdx = idx;
        postureIsRest = false;
        postureRemainSecs = postureCfg.secs;
        renderPostureTimer();
        renderPostureSteps();
        els.postureAnimStage?.scrollIntoView({ behavior: "smooth", block: "nearest" });
      };
      prevBtn.addEventListener("click", triggerPreview);
      prevBtn.addEventListener("keydown", (e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          triggerPreview(e);
        }
      });
    }
    card.addEventListener("click", () => {
      if (!isEnabled) return;
      if (postureDone.has(step.id)) {
        postureDone.delete(step.id);
      } else {
        postureDone.add(step.id);
      }
      renderPostureSteps();
      const nowEnabled = POSTURE_STEPS.filter((_, i) => postureEnabled[i]);
      if (nowEnabled.length > 0 && nowEnabled.every((s) => postureDone.has(s.id))) {
        playGentleChime();
        showToast(`姿勢リセット体操（${nowEnabled.length}種）完了！呼吸とお腹が軽くなりました🧍✨`);
      }
    });
    list.appendChild(card);
  });
}

// --- Autonomic Nervous System Strength & Mobility Workout + Guided Timer ---
const WORKOUT_STEPS = [
  {
    id: "pushup",
    shortLabel: "① 腕立て伏せ",
    tag: "胸開き・血流",
    title: "① 腕立て伏せ（ひざつきOK）",
    cue: "下ろす時に吸って、押す時に吐く（呼吸を止めずにゆっくり）",
    desc: "胸・腕・体幹を連動させて上半身の血流を促進。猫背改善とセロトニン活性に◎（壁立て伏せ・ひざつきでもOK）。"
  },
  {
    id: "plank",
    shortLabel: "② プランク",
    tag: "体幹・腸支え",
    title: "② プランク",
    cue: "頭からかかとまで一直線・腰を反らさず、細く長く呼吸を続ける",
    desc: "体幹（腹横筋）を安定させて骨盤と内臓の位置を整え、深い呼吸と腸のぜん動を支えます。"
  },
  {
    id: "back_ext",
    shortLabel: "③ 背筋",
    tag: "猫背・背骨",
    title: "③ 背筋（うつ伏せバックエクステンション）",
    cue: "反らしすぎず、首を長く保って吐きながら胸を少し浮かせる",
    desc: "丸まりやすい背中を起こし、背骨沿いの自律神経の巡りと胸郭の広がりを整えます。"
  },
  {
    id: "achilles_r",
    shortLabel: "④右 アキレス腱(右)",
    tag: "血流・副交感",
    title: "④-右 アキレス腱伸ばし（右脚）",
    cue: "右脚を後ろに引き、右かかとを床につけてふくらはぎを心地よく伸ばす",
    desc: "第二の心臓・右ふくらはぎをじっくり伸ばして下半身の血流を流し、緊張をゆるめて副交感神経を優位にします。"
  },
  {
    id: "achilles_l",
    shortLabel: "④左 アキレス腱(左)",
    tag: "血流・副交感",
    title: "④-左 アキレス腱伸ばし（左脚）",
    cue: "左脚を後ろに引き、左かかとを床につけてふくらはぎを心地よく伸ばす",
    desc: "左ふくらはぎも同様にじっくり伸ばし、左右バランスよく血流とリラックスを促します。"
  },
  {
    id: "single_leg_r",
    shortLabel: "⑤右 片足立ち(右)",
    tag: "体幹・集中力",
    title: "⑤-右 体幹片足立ち（右足立ち・壁支えOK）",
    cue: "おへそを軽く引き上げて右足でまっすぐ立つ（ふらつく時は壁に手OK）",
    desc: "右足での片足バランスで体幹と小脳・自律神経の調整力を刺激し、姿勢安定とブレインフォグ解消に役立ちます。"
  },
  {
    id: "single_leg_l",
    shortLabel: "⑤左 片足立ち(左)",
    tag: "体幹・集中力",
    title: "⑤-左 体幹片足立ち（左足立ち・壁支えOK）",
    cue: "おへそを軽く引き上げて左足でまっすぐ立つ（ふらつく時は壁に手OK）",
    desc: "左足でも同様にバランスを取り、左右の体幹と姿勢の安定感を整えます。"
  },
  {
    id: "squat",
    shortLabel: "⑥ スクワット",
    tag: "血糖・自律神経",
    title: "⑥ スクワット",
    cue: "お尻を後ろへ引くように下げ、息を吐きながらゆっくり立ち上がる",
    desc: "太もも・お尻の大きな筋肉を使うことで血流促進・血糖値安定・セロトニン活性・深い睡眠に直結します。"
  },
  {
    id: "shoulder_roll",
    shortLabel: "⑦ 肩回し",
    tag: "首肩・迷走神経",
    title: "⑦ 肩回し（前回し・後ろ回し）",
    cue: "肘で大きな円を描くように肩甲骨からゆっくり回す（後ろ回し多め）",
    desc: "スマホ首・猫背で固まった首肩の緊張と迷走神経周りのこわばりをほぐし、呼吸を深くします。"
  },
  {
    id: "neck_roll",
    shortLabel: "⑧ 首回し",
    tag: "首・血流",
    title: "⑧ 首回し（ゆっくり）",
    cue: "肩の力を抜き、左右ゆっくり大きく回す（後ろに倒しすぎず痛みのない範囲で）",
    desc: "首周りの筋肉と血流をやさしくほぐし、ストレートネックによる緊張と迷走神経のこわばりをゆるめます。"
  },
  {
    id: "overhead_stretch",
    shortLabel: "⑨ 手を上げて背伸び",
    tag: "胸郭・深呼吸",
    title: "⑨ 手を上げて背伸び（全身伸ばし）",
    cue: "両手を高く上げて吸いながらぐーっと伸び、吐きながらストンと脱力",
    desc: "縮こまった背骨・肋骨・お腹を縦に伸ばすことで横隔膜が動きやすくなり、深い呼吸と副交感神経の切り替えを促します。"
  },
  {
    id: "neck_train",
    shortLabel: "⑩ 首トレ・ストレッチ",
    tag: "首トレ・仕上げ",
    title: "⑩ 首のトレーニング＆ストレッチ（お尻に手・あご突き出し上向き）",
    cue: "両手をお尻につけて肩を下へ → あごを突き出して上を向き、さらに肩を後ろ＆下へ引いて気持ちよくキープ → 繰り返す",
    desc: "両手をお尻につけて肩を下に引き下げたまま、あごを突き出して首を後ろへ傾けて上を向き、さらに肩を後ろ・下へ引き下げて心地よく維持→戻すを繰り返します。首の前側・胸元・肩が気持ちよく伸び、スマホ首と緊張をスッキリほぐします（※痛みのない範囲で）。"
  }
];

function loadWorkoutEnabledFlags() {
  try {
    const raw = safeGetStorage(WORKOUT_ENABLED_KEY);
    if (raw) {
      const arr = JSON.parse(raw);
      if (Array.isArray(arr) && arr.length === WORKOUT_STEPS.length) {
        return arr.map(Boolean);
      }
      // Migrate legacy 10-step workout enabled flags -> 12-step (split achilles & single_leg into R/L)
      if (Array.isArray(arr) && arr.length === 10) {
        const migrated = [
          Boolean(arr[0]),
          Boolean(arr[1]),
          Boolean(arr[2]),
          Boolean(arr[3]),
          Boolean(arr[3]),
          Boolean(arr[4]),
          Boolean(arr[4]),
          Boolean(arr[5]),
          Boolean(arr[6]),
          Boolean(arr[7]),
          Boolean(arr[8]),
          Boolean(arr[9])
        ];
        safeSetStorage(WORKOUT_ENABLED_KEY, JSON.stringify(migrated));
        return migrated;
      }
    }
  } catch {
    // Fallback to all enabled
  }
  return Array(WORKOUT_STEPS.length).fill(true);
}

let workoutEnabled = loadWorkoutEnabledFlags();
let workoutCfg = loadTimerCfg(WORKOUT_CFG_KEY, { secs: 30, sets: 1, rest: 10 });
workoutCfg.secs = clampInt(workoutCfg.secs, 10, 180, 30);
workoutCfg.sets = clampInt(workoutCfg.sets, 1, 5, 1);
workoutCfg.rest = clampInt(workoutCfg.rest, 0, 30, 10);
let workoutDone = new Set();
let workoutStepIdx = 0;
let workoutCurrentSet = 1;
let workoutIsRest = false;
let workoutRemainSecs = workoutCfg.secs;
let workoutTimerId = null;

function getFirstEnabledWorkoutIdx(fromIdx = 0) {
  for (let i = fromIdx; i < WORKOUT_STEPS.length; i++) {
    if (workoutEnabled[i]) return i;
  }
  return -1;
}

function syncWorkoutCfgInputs() {
  if (els.workoutSecsInput) els.workoutSecsInput.value = String(workoutCfg.secs);
  if (els.workoutSetsInput) els.workoutSetsInput.value = String(workoutCfg.sets);
  if (els.workoutRestInput) els.workoutRestInput.value = String(workoutCfg.rest);
}

function updateWorkoutCfg(partial) {
  workoutCfg = {
    secs: clampInt(partial.secs ?? workoutCfg.secs, 10, 180, 30),
    sets: clampInt(partial.sets ?? workoutCfg.sets, 1, 5, 1),
    rest: clampInt(partial.rest ?? workoutCfg.rest, 0, 30, 10)
  };
  safeSetStorage(WORKOUT_CFG_KEY, JSON.stringify(workoutCfg));
  syncWorkoutCfgInputs();
  if (!workoutTimerId) {
    workoutIsRest = false;
    workoutCurrentSet = 1;
    workoutRemainSecs = workoutCfg.secs;
  }
  renderWorkoutTimer();
  renderWorkoutSteps();
}

function renderWorkoutIncludeChecks() {
  const wrap = els.workoutIncludeChecks;
  if (!wrap) return;
  wrap.innerHTML = "";
  WORKOUT_STEPS.forEach((step, idx) => {
    const label = document.createElement("label");
    label.className = `tool-include-chip${workoutEnabled[idx] ? " is-on" : ""}`;
    const cb = document.createElement("input");
    cb.type = "checkbox";
    cb.checked = workoutEnabled[idx];
    cb.addEventListener("change", () => {
      workoutEnabled[idx] = cb.checked;
      safeSetStorage(WORKOUT_ENABLED_KEY, JSON.stringify(workoutEnabled));
      if (!workoutEnabled[workoutStepIdx]) {
        const nextIdx = getFirstEnabledWorkoutIdx(workoutStepIdx + 1);
        const fallbackIdx = nextIdx !== -1 ? nextIdx : getFirstEnabledWorkoutIdx(0);
        if (fallbackIdx === -1) {
          stopWorkoutTimer();
        } else {
          workoutStepIdx = fallbackIdx;
          workoutIsRest = false;
          workoutRemainSecs = workoutCfg.secs;
        }
      }
      renderWorkoutIncludeChecks();
      renderWorkoutTimer();
      renderWorkoutSteps();
    });
    const span = document.createElement("span");
    span.textContent = step.shortLabel;
    label.append(cb, span);
    wrap.appendChild(label);
  });
}

function renderWorkoutTimer() {
  if (!els.workoutTimerDisplay) return;
  const enabledCount = workoutEnabled.filter(Boolean).length;
  if (enabledCount === 0) {
    els.workoutTimerDisplay.textContent = "--:--";
    if (els.workoutTimerBar) els.workoutTimerBar.style.width = "0%";
    if (els.workoutTimerTitle) els.workoutTimerTitle.textContent = "⏱️ 実施する種目が選択されていません";
    if (els.workoutTimerMsg) els.workoutTimerMsg.textContent = "上のチェックボックスから実施したい種目を1つ以上選んでください。";
    if (els.workoutTimerStartBtn) els.workoutTimerStartBtn.textContent = "▶ スタート";
    if (typeof updateExerciseAnimStage === "function") {
      updateExerciseAnimStage(els.workoutAnimStage, {
        animId: "rest_relax",
        state: "rest",
        badgeText: "未選択",
        captionText: "実施したい種目をチェックすると動きが表示されます"
      });
    }
    return;
  }
  if (!workoutEnabled[workoutStepIdx]) {
    const first = getFirstEnabledWorkoutIdx(0);
    if (first !== -1) {
      workoutStepIdx = first;
      workoutRemainSecs = workoutCfg.secs;
    }
  }
  const step = WORKOUT_STEPS[workoutStepIdx] || WORKOUT_STEPS[0];
  const totalSecs = workoutIsRest ? Math.max(1, workoutCfg.rest) : workoutCfg.secs;
  const setSuffix = workoutCfg.sets > 1 ? `（${workoutCurrentSet}/${workoutCfg.sets}セット）` : "";
  els.workoutTimerDisplay.textContent = formatTimerClock(workoutRemainSecs);
  if (els.workoutTimerBar) {
    els.workoutTimerBar.style.width = `${Math.round((workoutRemainSecs / totalSecs) * 100)}%`;
  }
  if (els.workoutTimerTitle) {
    els.workoutTimerTitle.textContent = workoutIsRest
      ? `🌿 休憩・次の種目へ準備...${setSuffix}`
      : `⏱️ ${step.title}${setSuffix}`;
  }
  if (els.workoutTimerMsg) {
    if (workoutIsRest) {
      const nextIdx = getFirstEnabledWorkoutIdx(workoutStepIdx + 1);
      const nextStep = nextIdx !== -1
        ? WORKOUT_STEPS[nextIdx]
        : (workoutCurrentSet < workoutCfg.sets ? WORKOUT_STEPS[getFirstEnabledWorkoutIdx(0)] : null);
      els.workoutTimerMsg.textContent = nextStep ? `つぎ：${nextStep.title}` : "まもなく完了です";
    } else if (workoutTimerId) {
      els.workoutTimerMsg.textContent = step.cue;
    } else {
      const totalSteps = enabledCount * workoutCfg.sets;
      const estSecs = totalSteps * workoutCfg.secs + Math.max(0, totalSteps - 1) * workoutCfg.rest;
      const setsText = workoutCfg.sets > 1 ? ` × ${workoutCfg.sets}セット` : "";
      els.workoutTimerMsg.textContent = `選択中の ${enabledCount}種（各${workoutCfg.secs}秒${setsText}・合計約${formatTimerClock(estSecs)}）をチャイムで案内します。`;
    }
  }
  if (els.workoutTimerStartBtn) {
    els.workoutTimerStartBtn.textContent = workoutTimerId ? "⏸ 一時停止" : "▶ スタート";
  }
  if (typeof updateExerciseAnimStage === "function") {
    const isCompleted = !workoutTimerId && workoutRemainSecs === 0;
    updateExerciseAnimStage(els.workoutAnimStage, {
      animId: workoutIsRest || isCompleted ? "rest_relax" : step.id,
      state: workoutIsRest ? "rest" : (workoutTimerId ? "playing" : (isCompleted ? "done" : "preview")),
      badgeText: workoutIsRest ? "🌿 休憩中" : (workoutTimerId ? "● 実行中" : (isCompleted ? "✨ 完了" : "▶ 動きプレビュー")),
      captionText: workoutIsRest ? "呼吸を整えて次の種目へ準備しましょう" : step.cue
    });
  }
}

function stopWorkoutTimer() {
  if (workoutTimerId) {
    clearInterval(workoutTimerId);
    workoutTimerId = null;
  }
  renderWorkoutTimer();
  renderWorkoutSteps();
}

function resetWorkoutTimer() {
  stopWorkoutTimer();
  const first = getFirstEnabledWorkoutIdx(0);
  workoutStepIdx = first !== -1 ? first : 0;
  workoutCurrentSet = 1;
  workoutIsRest = false;
  workoutRemainSecs = workoutCfg.secs;
  renderWorkoutTimer();
  renderWorkoutSteps();
}

function nextWorkoutStep() {
  const first = getFirstEnabledWorkoutIdx(0);
  if (first === -1) {
    showToast("実施する種目を1つ以上チェックしてください");
    return;
  }
  const wasRunning = Boolean(workoutTimerId);
  workoutIsRest = false;
  const nextIdx = getFirstEnabledWorkoutIdx(workoutStepIdx + 1);
  if (nextIdx !== -1) {
    workoutStepIdx = nextIdx;
    workoutRemainSecs = workoutCfg.secs;
  } else if (workoutCurrentSet < workoutCfg.sets) {
    workoutCurrentSet += 1;
    workoutStepIdx = first;
    workoutRemainSecs = workoutCfg.secs;
  } else {
    workoutCurrentSet = 1;
    workoutStepIdx = first;
    workoutRemainSecs = workoutCfg.secs;
    if (wasRunning) stopWorkoutTimer();
  }
  renderWorkoutTimer();
  renderWorkoutSteps();
}

function toggleWorkoutTimer() {
  if (workoutTimerId) {
    stopWorkoutTimer();
    return;
  }
  const first = getFirstEnabledWorkoutIdx(0);
  if (first === -1) {
    showToast("実施する種目を1つ以上チェックしてください");
    return;
  }
  if (!workoutEnabled[workoutStepIdx] || workoutRemainSecs <= 0) {
    workoutStepIdx = first;
    workoutCurrentSet = 1;
    workoutIsRest = false;
    workoutRemainSecs = workoutCfg.secs;
  }
  workoutTimerId = setInterval(() => {
    workoutRemainSecs -= 1;
    if (workoutRemainSecs <= 0) {
      if (workoutIsRest) {
        const nextIdx = getFirstEnabledWorkoutIdx(workoutStepIdx + 1);
        if (nextIdx !== -1) {
          workoutStepIdx = nextIdx;
        } else if (workoutCurrentSet < workoutCfg.sets) {
          workoutCurrentSet += 1;
          workoutDone.clear();
          workoutStepIdx = getFirstEnabledWorkoutIdx(0);
        } else {
          stopWorkoutTimer();
          return;
        }
        workoutIsRest = false;
        workoutRemainSecs = workoutCfg.secs;
      } else {
        const curStep = WORKOUT_STEPS[workoutStepIdx];
        workoutDone.add(curStep.id);
        playGentleChime();
        const nextIdx = getFirstEnabledWorkoutIdx(workoutStepIdx + 1);
        const hasMore = nextIdx !== -1 || workoutCurrentSet < workoutCfg.sets;
        if (!hasMore) {
          stopWorkoutTimer();
          workoutRemainSecs = 0;
          const enabledCount = workoutEnabled.filter(Boolean).length;
          if (els.workoutTimerTitle) els.workoutTimerTitle.textContent = `✨ 自律神経筋トレ（${enabledCount}種×${workoutCfg.sets}セット）完了！`;
          if (els.workoutTimerMsg) els.workoutTimerMsg.textContent = "お疲れさまでした！下のボタンで今日の習慣を完了にできます。";
          renderWorkoutSteps();
          showToast(`自律神経筋トレ（${enabledCount}種）完了！血流と自律神経が整いました💪✨`);
          return;
        }
        if (workoutCfg.rest > 0) {
          workoutIsRest = true;
          workoutRemainSecs = workoutCfg.rest;
        } else {
          if (nextIdx !== -1) {
            workoutStepIdx = nextIdx;
          } else {
            workoutCurrentSet += 1;
            workoutDone.clear();
            workoutStepIdx = getFirstEnabledWorkoutIdx(0);
          }
          workoutRemainSecs = workoutCfg.secs;
        }
      }
      renderWorkoutSteps();
    }
    renderWorkoutTimer();
  }, 1000);
  renderWorkoutTimer();
  renderWorkoutSteps();
}

function renderWorkoutSteps() {
  renderWorkoutIncludeChecks();
  const list = els.workoutStepList;
  if (!list) return;
  list.innerHTML = "";
  const enabledSteps = WORKOUT_STEPS.filter((_, i) => workoutEnabled[i]);
  const doneCount = enabledSteps.filter((s) => workoutDone.has(s.id)).length;
  if (els.workoutProgressText) {
    els.workoutProgressText.textContent = enabledSteps.length > 0
      ? `自律神経筋トレ進捗：${doneCount} / ${enabledSteps.length}${doneCount === enabledSteps.length ? " ✨完了!" : ""}`
      : "自律神経筋トレ進捗：実施項目なし";
  }

  WORKOUT_STEPS.forEach((step, idx) => {
    const isEnabled = workoutEnabled[idx];
    const isDone = isEnabled && workoutDone.has(step.id);
    const isCurrent = isEnabled && Boolean(workoutTimerId) && !workoutIsRest && idx === workoutStepIdx;
    const card = document.createElement("button");
    card.type = "button";
    card.className = `posture-step-card${isDone ? " is-done" : ""}${isCurrent ? " is-current" : ""}${!isEnabled ? " is-excluded" : ""}`;
    card.disabled = !isEnabled;
    card.innerHTML = `
      <span class="posture-check">${isDone ? "✓" : (!isEnabled ? "−" : "")}</span>
      <div class="posture-step-body">
        <div class="posture-step-top">
          <strong>${escapeHtml(step.title)}</strong>
          <div class="posture-step-badges">
            ${isEnabled ? `<span role="button" tabindex="0" class="posture-preview-btn${idx === workoutStepIdx ? " is-active" : ""}" data-preview-workout="${idx}" title="この種目の動きをプレビュー">${idx === workoutStepIdx ? "▶ 表示中" : "🎬 動き"}</span>` : ""}
            <span class="posture-step-tag">${isEnabled ? escapeHtml(step.tag) : "省略中"}</span>
            <span class="posture-step-meta">${workoutCfg.secs}秒</span>
          </div>
        </div>
        <p>${escapeHtml(step.desc)}</p>
      </div>
    `;
    const prevBtn = card.querySelector("[data-preview-workout]");
    if (prevBtn) {
      const triggerPreview = (e) => {
        e.stopPropagation();
        if (!isEnabled) return;
        stopWorkoutTimer();
        workoutStepIdx = idx;
        workoutIsRest = false;
        workoutRemainSecs = workoutCfg.secs;
        renderWorkoutTimer();
        renderWorkoutSteps();
        els.workoutAnimStage?.scrollIntoView({ behavior: "smooth", block: "nearest" });
      };
      prevBtn.addEventListener("click", triggerPreview);
      prevBtn.addEventListener("keydown", (e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          triggerPreview(e);
        }
      });
    }
    card.addEventListener("click", () => {
      if (!isEnabled) return;
      if (workoutDone.has(step.id)) {
        workoutDone.delete(step.id);
      } else {
        workoutDone.add(step.id);
      }
      renderWorkoutSteps();
      const nowEnabled = WORKOUT_STEPS.filter((_, i) => workoutEnabled[i]);
      if (nowEnabled.length > 0 && nowEnabled.every((s) => workoutDone.has(s.id))) {
        playGentleChime();
        showToast(`自律神経筋トレ（${nowEnabled.length}種）完了！血流と自律神経が整いました💪✨`);
      }
    });
    list.appendChild(card);
  });
}

// --- Tibetan Rites Counter + Rhythm Guide Timer ---
const TIBET_RITES = [
  { id: 1, name: "第1", sub: "回転",     isSpin: true,  inhaleCue: "両腕を広げてゆっくり時計回りに1回転", exhaleCue: "" },
  { id: 2, name: "第2", sub: "脚上げ",   isSpin: false, inhaleCue: "吸いながら：頭と両脚をゆっくり上げる", exhaleCue: "吐きながら：頭と両脚をゆっくり下ろす" },
  { id: 3, name: "第3", sub: "反らし",   isSpin: false, inhaleCue: "吸いながら：胸を斜め上へやさしく開く", exhaleCue: "吐きながら：元の姿勢へ戻してあごを引く" },
  { id: 4, name: "第4", sub: "テーブル", isSpin: false, inhaleCue: "吸いながら：お尻を持ち上げテーブル姿勢へ", exhaleCue: "吐きながら：ゆっくり元の座位へ戻す" },
  { id: 5, name: "第5", sub: "犬ポーズ", isSpin: false, inhaleCue: "吸いながら：胸を開いて上向き犬のポーズ", exhaleCue: "吐きながら：お尻を高く上げ下向き犬へ" }
];
let tibetEnabled = loadEnabledFlags(TIBET_ENABLED_KEY, TIBET_RITES.length);
let tibetCfg = loadTimerCfg(TIBET_CFG_KEY, { target: 3, pace: 4, spin: 3, rest: 5 });
tibetCfg.target = clampInt(tibetCfg.target, 1, 21, 3);
tibetCfg.pace = clampInt(tibetCfg.pace, 2, 10, 4);
tibetCfg.spin = clampInt(tibetCfg.spin, 2, 8, 3);
tibetCfg.rest = clampInt(tibetCfg.rest, 0, 30, 5);
let tibetTarget = tibetCfg.target;
let tibetCounts = [0, 0, 0, 0, 0];
let tibetRiteIdx = 0;
let tibetPhase = "inhale"; // "inhale" | "exhale" | "rest"
let tibetRemainSecs = tibetCfg.spin;
let tibetTimerId = null;

function syncTibetCfgInputs() {
  if (els.tibetTargetInput) els.tibetTargetInput.value = String(tibetTarget);
  if (els.tibetPaceInput) els.tibetPaceInput.value = String(tibetCfg.pace);
  if (els.tibetSpinInput) els.tibetSpinInput.value = String(tibetCfg.spin);
  if (els.tibetRestInput) els.tibetRestInput.value = String(tibetCfg.rest);
  document.querySelectorAll("[data-ttarget]").forEach((b) => {
    b.classList.toggle("active", Number(b.dataset.ttarget) === tibetTarget);
  });
}

function updateTibetCfg(partial) {
  tibetCfg = {
    target: clampInt(partial.target ?? tibetCfg.target, 1, 21, 3),
    pace: clampInt(partial.pace ?? tibetCfg.pace, 2, 10, 4),
    spin: clampInt(partial.spin ?? tibetCfg.spin, 2, 8, 3),
    rest: clampInt(partial.rest ?? tibetCfg.rest, 0, 30, 5)
  };
  tibetTarget = tibetCfg.target;
  tibetCounts = tibetCounts.map((c) => Math.min(c, tibetTarget));
  safeSetStorage(TIBET_CFG_KEY, JSON.stringify(tibetCfg));
  syncTibetCfgInputs();
  if (!tibetTimerId) {
    tibetPhase = "inhale";
    tibetRemainSecs = getTibetPhaseSecs(tibetRiteIdx, "inhale");
  }
  renderTibetTimer();
  renderTibetCounters();
}

function getFirstEnabledTibetIdx(fromIdx = 0) {
  for (let i = fromIdx; i < TIBET_RITES.length; i++) {
    if (tibetEnabled[i]) return i;
  }
  return -1;
}

function getTibetPhaseSecs(riteIdx, phase) {
  if (phase === "rest") return tibetCfg.rest;
  const rite = TIBET_RITES[riteIdx];
  if (rite && rite.isSpin) return tibetCfg.spin;
  return tibetCfg.pace;
}

function renderTibetIncludeChecks() {
  const wrap = els.tibetIncludeChecks;
  if (!wrap) return;
  wrap.innerHTML = "";
  TIBET_RITES.forEach((rite, idx) => {
    const label = document.createElement("label");
    label.className = `tool-include-chip${tibetEnabled[idx] ? " is-on" : ""}`;
    const cb = document.createElement("input");
    cb.type = "checkbox";
    cb.checked = tibetEnabled[idx];
    cb.addEventListener("change", () => {
      tibetEnabled[idx] = cb.checked;
      safeSetStorage(TIBET_ENABLED_KEY, JSON.stringify(tibetEnabled));
      if (!tibetEnabled[tibetRiteIdx]) {
        const nextIdx = getFirstEnabledTibetIdx(tibetRiteIdx + 1);
        const fallbackIdx = nextIdx !== -1 ? nextIdx : getFirstEnabledTibetIdx(0);
        if (fallbackIdx === -1) {
          stopTibetTimer();
        } else {
          tibetRiteIdx = fallbackIdx;
          tibetPhase = "inhale";
          tibetRemainSecs = getTibetPhaseSecs(fallbackIdx, "inhale");
        }
      }
      renderTibetIncludeChecks();
      renderTibetTimer();
      renderTibetCounters();
    });
    const span = document.createElement("span");
    span.textContent = `${rite.name} ${rite.sub}`;
    label.append(cb, span);
    wrap.appendChild(label);
  });
}

function renderTibetTimer() {
  if (!els.tibetTimerDisplay) return;
  const enabledCount = tibetEnabled.filter(Boolean).length;
  if (enabledCount === 0) {
    els.tibetTimerDisplay.textContent = "--:--";
    if (els.tibetTimerBar) els.tibetTimerBar.style.width = "0%";
    if (els.tibetTimerTitle) els.tibetTimerTitle.textContent = "⏱️ 実施する儀式が選択されていません";
    if (els.tibetTimerMsg) els.tibetTimerMsg.textContent = "上のチェックボックスから実施したい儀式を1つ以上選んでください。";
    if (els.tibetTimerStartBtn) els.tibetTimerStartBtn.textContent = "▶ スタート";
    if (typeof updateExerciseAnimStage === "function") {
      updateExerciseAnimStage(els.tibetAnimStage, {
        animId: "rest_relax",
        state: "rest",
        badgeText: "未選択",
        captionText: "実施したい儀式をチェックすると動きが表示されます"
      });
    }
    return;
  }
  if (!tibetEnabled[tibetRiteIdx]) {
    const first = getFirstEnabledTibetIdx(0);
    if (first !== -1) {
      tibetRiteIdx = first;
      tibetPhase = "inhale";
      tibetRemainSecs = getTibetPhaseSecs(first, "inhale");
    }
  }
  const rite = TIBET_RITES[tibetRiteIdx] || TIBET_RITES[0];
  const totalSecs = Math.max(1, getTibetPhaseSecs(tibetRiteIdx, tibetPhase));
  els.tibetTimerDisplay.textContent = formatTimerClock(tibetRemainSecs);
  if (els.tibetTimerBar) {
    els.tibetTimerBar.style.width = `${Math.round((tibetRemainSecs / totalSecs) * 100)}%`;
  }
  if (els.tibetTimerTitle) {
    if (tibetPhase === "rest") {
      els.tibetTimerTitle.textContent = `🌿 ひと呼吸おく（次の儀式へ準備）`;
    } else {
      const curCount = Math.min(tibetTarget, tibetCounts[tibetRiteIdx] + (tibetTimerId ? 1 : 0));
      els.tibetTimerTitle.textContent = `⏱️ ${rite.name}の儀式（${rite.sub}）— ${curCount} / ${tibetTarget}回目`;
    }
  }
  if (els.tibetTimerMsg) {
    if (tibetPhase === "rest") {
      const nextIdx = getFirstEnabledTibetIdx(tibetRiteIdx + 1);
      const nextRite = nextIdx !== -1 ? TIBET_RITES[nextIdx] : null;
      els.tibetTimerMsg.textContent = nextRite
        ? `つぎ：${nextRite.name}の儀式（${nextRite.sub}）の準備をしましょう`
        : "まもなく完了です";
    } else if (tibetTimerId) {
      els.tibetTimerMsg.textContent = tibetPhase === "exhale" ? rite.exhaleCue : rite.inhaleCue;
    } else {
      els.tibetTimerMsg.textContent = `選択中の ${enabledCount}つの儀式（各${tibetTarget}回）を「吸う・吐く」ペースで自動カウントします。`;
    }
  }
  if (els.tibetTimerStartBtn) {
    els.tibetTimerStartBtn.textContent = tibetTimerId ? "⏸ 一時停止" : "▶ スタート";
  }
  if (typeof updateExerciseAnimStage === "function") {
    const isCompleted = !tibetTimerId && tibetRemainSecs === 0;
    const isRest = tibetPhase === "rest";
    const animId = isRest || isCompleted ? "rest_relax" : `tibet_${rite.id}`;
    const phase = isRest ? "" : (rite.isSpin ? "spin" : tibetPhase);
    let badgeText = "▶ 動きプレビュー";
    if (isRest) badgeText = "🌿 ひと呼吸";
    else if (isCompleted) badgeText = "✨ 完了";
    else if (tibetTimerId) {
      badgeText = rite.isSpin ? "● 回転中" : (tibetPhase === "exhale" ? "● 吐く" : "● 吸う");
    }
    const caption = isRest
      ? "呼吸を整えて次の儀式の準備をしましょう"
      : (tibetPhase === "exhale" && !rite.isSpin ? rite.exhaleCue : rite.inhaleCue);
    updateExerciseAnimStage(els.tibetAnimStage, {
      animId,
      state: isRest ? "rest" : (tibetTimerId ? "playing" : (isCompleted ? "done" : "preview")),
      phase: tibetTimerId ? phase : "",
      badgeText,
      captionText: caption
    });
  }
}

function stopTibetTimer() {
  if (tibetTimerId) {
    clearInterval(tibetTimerId);
    tibetTimerId = null;
  }
  renderTibetTimer();
  renderTibetCounters();
}

function resetTibetTimer() {
  stopTibetTimer();
  const first = getFirstEnabledTibetIdx(0);
  tibetRiteIdx = first !== -1 ? first : 0;
  tibetPhase = "inhale";
  tibetRemainSecs = getTibetPhaseSecs(tibetRiteIdx, "inhale");
  renderTibetTimer();
  renderTibetCounters();
}

function skipTibetRite() {
  const first = getFirstEnabledTibetIdx(0);
  if (first === -1) {
    showToast("実施する儀式を1つ以上チェックしてください");
    return;
  }
  tibetPhase = "inhale";
  const nextIdx = getFirstEnabledTibetIdx(tibetRiteIdx + 1);
  if (nextIdx !== -1) {
    tibetRiteIdx = nextIdx;
    tibetRemainSecs = getTibetPhaseSecs(tibetRiteIdx, "inhale");
    showToast(`${TIBET_RITES[tibetRiteIdx].name}の儀式（${TIBET_RITES[tibetRiteIdx].sub}）へ進みました`);
  } else {
    stopTibetTimer();
    tibetRiteIdx = first;
    tibetRemainSecs = getTibetPhaseSecs(tibetRiteIdx, "inhale");
  }
  renderTibetTimer();
  renderTibetCounters();
}

function toggleTibetTimer() {
  if (tibetTimerId) {
    stopTibetTimer();
    return;
  }
  const first = getFirstEnabledTibetIdx(0);
  if (first === -1) {
    showToast("実施する儀式を1つ以上チェックしてください");
    return;
  }
  if (!tibetEnabled[tibetRiteIdx] || tibetCounts[tibetRiteIdx] >= tibetTarget) {
    const nextIncomplete = TIBET_RITES.findIndex((_, i) => tibetEnabled[i] && tibetCounts[i] < tibetTarget);
    if (nextIncomplete === -1) {
      tibetCounts = [0, 0, 0, 0, 0];
      tibetRiteIdx = first;
    } else {
      tibetRiteIdx = nextIncomplete;
    }
    tibetPhase = "inhale";
    tibetRemainSecs = getTibetPhaseSecs(tibetRiteIdx, "inhale");
  }

  tibetTimerId = setInterval(() => {
    tibetRemainSecs -= 1;
    if (tibetRemainSecs <= 0) {
      const rite = TIBET_RITES[tibetRiteIdx];
      if (tibetPhase === "rest") {
        const nextIdx = getFirstEnabledTibetIdx(tibetRiteIdx + 1);
        if (nextIdx === -1) {
          stopTibetTimer();
          return;
        }
        tibetRiteIdx = nextIdx;
        tibetPhase = "inhale";
        tibetRemainSecs = getTibetPhaseSecs(tibetRiteIdx, "inhale");
      } else if (!rite.isSpin && tibetPhase === "inhale") {
        tibetPhase = "exhale";
        tibetRemainSecs = getTibetPhaseSecs(tibetRiteIdx, "exhale");
      } else {
        tibetCounts[tibetRiteIdx] = Math.min(tibetTarget, tibetCounts[tibetRiteIdx] + 1);
        renderTibetCounters();
        if (tibetCounts[tibetRiteIdx] >= tibetTarget) {
          playGentleChime();
          const nextIdx = getFirstEnabledTibetIdx(tibetRiteIdx + 1);
          if (nextIdx === -1) {
            stopTibetTimer();
            tibetRemainSecs = 0;
            const enabledCount = tibetEnabled.filter(Boolean).length;
            if (els.tibetTimerTitle) els.tibetTimerTitle.textContent = `✨ チベット体操（${enabledCount}つの儀式）完了！`;
            if (els.tibetTimerMsg) els.tibetTimerMsg.textContent = "お疲れさまでした！下のボタンで今日の習慣を完了にできます。";
            showToast(`チベット体操（${enabledCount}つの儀式）を達成しました🧘✨`);
            return;
          }
          if (tibetCfg.rest > 0) {
            tibetPhase = "rest";
            tibetRemainSecs = tibetCfg.rest;
          } else {
            tibetRiteIdx = nextIdx;
            tibetPhase = "inhale";
            tibetRemainSecs = getTibetPhaseSecs(tibetRiteIdx, "inhale");
          }
        } else {
          tibetPhase = "inhale";
          tibetRemainSecs = getTibetPhaseSecs(tibetRiteIdx, "inhale");
        }
      }
      renderTibetCounters();
    }
    renderTibetTimer();
  }, 1000);
  renderTibetTimer();
  renderTibetCounters();
}

function renderTibetCounters() {
  renderTibetIncludeChecks();
  const grid = els.tibetCounterGrid;
  grid.innerHTML = "";
  TIBET_RITES.forEach((rite, idx) => {
    const isEnabled = tibetEnabled[idx];
    const count = tibetCounts[idx];
    const isDone = isEnabled && count >= tibetTarget;
    const isCurrent = isEnabled && Boolean(tibetTimerId) && tibetPhase !== "rest" && idx === tibetRiteIdx;
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = `tibet-rite-btn${isDone ? " is-done" : ""}${isCurrent ? " is-current" : ""}${!isEnabled ? " is-excluded" : ""}`;
    btn.disabled = !isEnabled;
    btn.innerHTML = `
      <span class="tibet-rite-name">${rite.name}</span>
      <span class="tibet-rite-count">${isEnabled ? `${count}/${tibetTarget}` : "−"}</span>
      <span class="tibet-rite-sub">${!isEnabled ? "省略" : (isDone ? "✓ 完了" : rite.sub)}</span>
    `;
    btn.addEventListener("click", () => {
      if (!isEnabled) return;
      tibetCounts[idx] = tibetCounts[idx] >= tibetTarget ? 0 : tibetCounts[idx] + 1;
      if (!tibetTimerId) {
        tibetRiteIdx = idx;
        tibetPhase = "inhale";
        tibetRemainSecs = getTibetPhaseSecs(idx, "inhale");
        renderTibetTimer();
      }
      renderTibetCounters();
      const allEnabledDone = TIBET_RITES.every((_, i) => !tibetEnabled[i] || tibetCounts[i] >= tibetTarget);
      if (tibetEnabled.some(Boolean) && allEnabledDone) {
        playGentleChime();
        showToast("選択したチベット体操を達成しました🧘✨");
      }
    });
    grid.appendChild(btn);
  });
}

// --- Pelvic Floor Coordination (Relax -> 5s Squeeze -> 10s Full Release) & Home Sit-Break Timer ---
const PELVIC_PHASES = [
  { key: "inhale",  secs: 4,  title: "① 吸う・ふわっとゆるめる（4秒）", cue: "鼻からやさしく吸いながら、お腹とお尻の底を広げて力を抜きます" },
  { key: "squeeze", secs: 5,  title: "② 吐く・軽く締める（5秒）",       cue: "口から細く吐きながら、お尻の穴を軽く上へ引き上げます（全力で力まない）" },
  { key: "release", secs: 10, title: "③ 完全に脱力する（10秒）",        cue: "ふーっと完全に力を抜いて休みます（過緊張リセットの一番大切な時間）" }
];

let pelvicCfg = loadTimerCfg(PELVIC_CFG_KEY, { sets: 5 });
pelvicCfg.sets = clampInt(pelvicCfg.sets, 3, 15, 5);
let pelvicRep = 0;
let pelvicPhaseIdx = 0;
let pelvicRemainSecs = PELVIC_PHASES[0].secs;
let pelvicTimerId = null;

function syncPelvicCfgInputs() {
  if (els.pelvicSetsInput) els.pelvicSetsInput.value = String(pelvicCfg.sets);
}

function updatePelvicCfg(setsVal) {
  pelvicCfg.sets = clampInt(setsVal, 3, 15, 5);
  pelvicRep = Math.min(pelvicRep, pelvicCfg.sets);
  safeSetStorage(PELVIC_CFG_KEY, JSON.stringify(pelvicCfg));
  syncPelvicCfgInputs();
  renderPelvicTimer();
}

function renderPelvicTimer() {
  if (!els.pelvicTimerDisplay) return;
  const phase = PELVIC_PHASES[pelvicPhaseIdx] || PELVIC_PHASES[0];
  els.pelvicTimerDisplay.textContent = formatTimerClock(pelvicRemainSecs);
  if (els.pelvicTimerBar) {
    els.pelvicTimerBar.style.width = `${Math.round((pelvicRemainSecs / phase.secs) * 100)}%`;
  }
  if (els.pelvicRepProgress) {
    els.pelvicRepProgress.textContent = `進捗：${pelvicRep} / ${pelvicCfg.sets}回`;
  }
  if (els.pelvicTimerTitle) {
    els.pelvicTimerTitle.textContent = pelvicTimerId
      ? `🪑 ${phase.title}（${Math.min(pelvicCfg.sets, pelvicRep + 1)}/${pelvicCfg.sets}回目）`
      : `🪑 骨盤底筋リズム（吸ってゆるむ → 5秒締める → 10秒脱力）`;
  }
  if (els.pelvicTimerMsg) {
    els.pelvicTimerMsg.textContent = pelvicTimerId
      ? phase.cue
      : "全力で力まず、最後の「10秒完全に脱力」でゆるむ感覚を覚えるのがポイントです。";
  }
  if (els.pelvicStartBtn) {
    els.pelvicStartBtn.textContent = pelvicTimerId ? "⏸ 一時停止" : "▶ スタート";
  }
  if (typeof updateExerciseAnimStage === "function") {
    const isCompleted = !pelvicTimerId && pelvicRemainSecs === 0;
    const phaseBadges = {
      inhale: "● 吸ってゆるめる",
      squeeze: "● 軽く締める",
      release: "● 完全に脱力"
    };
    updateExerciseAnimStage(els.pelvicAnimStage, {
      animId: isCompleted ? "rest_relax" : "pelvic_floor",
      state: pelvicTimerId ? "playing" : (isCompleted ? "done" : "preview"),
      phase: pelvicTimerId ? phase.key : "",
      badgeText: pelvicTimerId ? (phaseBadges[phase.key] || "● 実行中") : (isCompleted ? "✨ 完了" : "▶ 動きプレビュー"),
      captionText: pelvicTimerId ? phase.cue : "吸ってゆるむ → 5秒軽く締める → 10秒完全脱力"
    });
  }
}

function stopPelvicTimer() {
  if (pelvicTimerId) {
    clearInterval(pelvicTimerId);
    pelvicTimerId = null;
  }
  renderPelvicTimer();
}

function resetPelvicTimer() {
  stopPelvicTimer();
  pelvicRep = 0;
  pelvicPhaseIdx = 0;
  pelvicRemainSecs = PELVIC_PHASES[0].secs;
  renderPelvicTimer();
}

function togglePelvicTimer() {
  if (pelvicTimerId) {
    stopPelvicTimer();
    return;
  }
  if (pelvicRep >= pelvicCfg.sets) {
    pelvicRep = 0;
    pelvicPhaseIdx = 0;
    pelvicRemainSecs = PELVIC_PHASES[0].secs;
  }
  pelvicTimerId = setInterval(() => {
    pelvicRemainSecs -= 1;
    if (pelvicRemainSecs <= 0) {
      if (pelvicPhaseIdx < PELVIC_PHASES.length - 1) {
        pelvicPhaseIdx += 1;
        pelvicRemainSecs = PELVIC_PHASES[pelvicPhaseIdx].secs;
      } else {
        pelvicRep += 1;
        pelvicPhaseIdx = 0;
        if (pelvicRep >= pelvicCfg.sets) {
          playGentleChime();
          stopPelvicTimer();
          pelvicRemainSecs = 0;
          if (els.pelvicTimerTitle) els.pelvicTimerTitle.textContent = `✨ 骨盤底筋ケア ${pelvicCfg.sets}回完了！`;
          if (els.pelvicTimerMsg) els.pelvicTimerMsg.textContent = "お疲れさまでした！お尻の底がふわっとゆるんだ感覚を大切にしましょう。";
          showToast(`骨盤底筋・過緊張リセット（${pelvicCfg.sets}回）完了しました🪑✨`);
          return;
        }
        pelvicRemainSecs = PELVIC_PHASES[0].secs;
      }
    }
    renderPelvicTimer();
  }, 1000);
  renderPelvicTimer();
}

// Home Sit-Break Timer (30 / 45 min, intentionally continues when modal closes)
let sitTotalSecs = 30 * 60;
let sitRemainSecs = sitTotalSecs;
let sitTimerId = null;

function renderSitTimer() {
  if (!els.sitTimerDisplay) return;
  const clockStr = formatTimerClock(sitRemainSecs);
  els.sitTimerDisplay.textContent = clockStr;
  if (els.sitTimerBar) {
    els.sitTimerBar.style.width = `${Math.round((sitRemainSecs / Math.max(1, sitTotalSecs)) * 100)}%`;
  }
  if (els.sitStartBtn) {
    els.sitStartBtn.textContent = sitTimerId ? "⏸ 一時停止" : "▶ スタート";
  }
  if (els.sitLivePill) {
    els.sitLivePill.hidden = !sitTimerId;
    if (sitTimerId) {
      els.sitLivePill.textContent = `🪑 立ち上がりまで ${clockStr}`;
    }
  }
}

function stopSitTimer() {
  if (sitTimerId) {
    clearInterval(sitTimerId);
    sitTimerId = null;
  }
  renderSitTimer();
}

function resetSitTimer(mins = null) {
  stopSitTimer();
  if (mins !== null) {
    sitTotalSecs = mins * 60;
  }
  sitRemainSecs = sitTotalSecs;
  if (els.sitTimerMsg) {
    els.sitTimerMsg.textContent = "家の勉強や作業中に起動しておくと、時間になったらチャイムで「2分立ち上がり」をお知らせします（画面を閉じても継続）。";
  }
  renderSitTimer();
}

function toggleSitTimer() {
  if (sitTimerId) {
    stopSitTimer();
    return;
  }
  if (sitRemainSecs <= 0) {
    sitRemainSecs = sitTotalSecs;
  }
  if (els.sitTimerMsg) {
    els.sitTimerMsg.textContent = "計測中（画面を閉じても動きます）。時間になったらチャイムでお知らせします🪑";
  }
  sitTimerId = setInterval(() => {
    sitRemainSecs -= 1;
    renderSitTimer();
    if (sitRemainSecs <= 0) {
      stopSitTimer();
      playGentleChime();
      if (els.sitTimerMsg) {
        els.sitTimerMsg.textContent = "✨ 時間です！2分ほど立って歩き、歯の噛みしめ解除＆骨盤の血流をリセットしましょう。";
      }
      showToast("🪑 立ち上がりタイム！2分ほど立って歩き、骨盤の血流と噛みしめをリセットしましょう🌿");
    }
  }, 1000);
  renderSitTimer();
}

// --- Morning Toilet 5-Minute Timer ---
const TOILET_TOTAL_SECS = 300;
let toiletRemainSecs = TOILET_TOTAL_SECS;
let toiletIntervalId = null;

function renderToiletTimer() {
  const m = Math.floor(toiletRemainSecs / 60);
  const s = toiletRemainSecs % 60;
  els.toiletTimerDisplay.textContent = `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
  els.toiletTimerBar.style.width = `${Math.round((toiletRemainSecs / TOILET_TOTAL_SECS) * 100)}%`;
}

function stopToiletTimer() {
  if (toiletIntervalId) {
    clearInterval(toiletIntervalId);
    toiletIntervalId = null;
  }
  els.toiletStartBtn.textContent = "スタート";
}

function toggleToiletTimer() {
  if (toiletIntervalId) {
    stopToiletTimer();
    return;
  }
  if (toiletRemainSecs <= 0) {
    toiletRemainSecs = TOILET_TOTAL_SECS;
  }
  els.toiletStartBtn.textContent = "一時停止";
  els.toiletTimerMsg.textContent = "お腹の力を抜いて、「ふーっ」と長く息を吐きましょう。";
  toiletIntervalId = setInterval(() => {
    toiletRemainSecs -= 1;
    renderToiletTimer();
    if (toiletRemainSecs <= 0) {
      stopToiletTimer();
      playGentleChime();
      els.toiletTimerMsg.textContent = "5分たちました。出なくても切り上げてOKです🌿";
      showToast("トイレタイム5分終了。無理せず切り上げましょう🌿");
    }
  }, 1000);
}

function resetToiletTimer() {
  stopToiletTimer();
  toiletRemainSecs = TOILET_TOTAL_SECS;
  els.toiletTimerMsg.textContent = "便座は5分以内を目安に、リラックスして深く息を吐きましょう。";
  renderToiletTimer();
}

// --- SOS Abdominal Care Modal ---
const SOS_GUIDES = {
  bloat: {
    steps: [
      { title: "ガス抜きのポーズ（仰向けで両膝を抱える）", desc: "仰向けになり両膝を胸に引き寄せて20〜30秒キープ。息を「ふーっ」と長く吐きながら、左右にゆらゆら揺れるとガスが移動しやすくなります。" },
      { title: "時計回りの「の」の字マッサージ", desc: "温かい手のひらでおへその周りを、右下→右上→左上→左下の順に「の」の字を描くようにやさしく10〜20回なでます（強く押さない）。" },
      { title: "温かい白湯 or ペパーミントティーを少しずつ", desc: "ペパーミントは腸の平滑筋の緊張をゆるめます。空気を飲まないよう、すすらずにひと口ずつゆっくり飲みましょう。" }
    ],
    avoid: "⚠️ いま避けたいこと：炭酸飲料・冷たい飲み物・ガムや飴（人工甘味料）・お腹を締め付けるベルトやズボン・間食（MMCが止まります）"
  },
  school: {
    steps: [
      { title: "上下の歯を離し、骨盤を立てて座り直す", desc: "緊張で奥歯を噛みしめると空気を大量に飲み込みます（呑気症）。あごの力を抜き、猫背をやめて骨盤を立て、ウエストの締め付けを少しゆるめましょう。" },
      { title: "椅子に座ったまま「こっそり長い息を吐く」", desc: "鼻から4秒軽く吸い、口から細く7〜8秒かけて吐き切ります。吐く息で副交感神経が優位になり、胃結腸反射や緊張による腸の過敏さが落ち着きます。" },
      { title: "「出たかも」を実況リセット＋次の休み時間にトイレへ", desc: "緊張時は感覚が過敏になり誤作動も起きます。「今は緊張のサイン」と心でつぶやいて黒板・ノートへ意識を戻し、次の休み時間にトイレで一度ガス抜き＋少し歩きましょう。" }
    ],
    avoid: "⚠️ 学校で避けたいこと：早食い・汁物のすすり飲み・冷たい飲み物や炭酸・昼食後すぐ猫背で座り込むこと・「絶対に出さない」と力を入れ続けること"
  },
  pain: {
    steps: [
      { title: "まずお腹を温めて、締め付けをゆるめる", desc: "カイロ・湯たんぽ・温かい手のひらでお腹を覆い、ズボンや下着の締め付けをゆるめます。温めると腸の過剰なけいれんが和らぎやすいです。" },
      { title: "4-7-8 深呼吸で自律神経（腸脳相関）を鎮める", desc: "痛みや不安で交感神経が高ぶると腸の収縮がさらに強まります。下のボタンから深呼吸を3〜5サイクル行い、吐く息を長くしてみてください。" },
      { title: "食事は無理せず、温かい白湯＋消化の良いもの少量", desc: "食欲がなければ白湯だけでOK。食べるなら白米・おかゆ・具の少ない温かい汁物を少しずつ。にがりやオリーブオイルはいったんお休みしましょう。" }
    ],
    avoid: "⚠️ いま避けたいこと：冷たい水・コーヒーや濃い緑茶・脂っこい食事・乳製品・唐辛子などの刺激物・無理な運動"
  },
  constip: {
    steps: [
      { title: "人肌の白湯（または電解質ウォーター）をゆっくり1杯", desc: "冷たい水は腸が縮こまる原因になります。温かい飲み物を数分かけて飲むことで、腸のぜん動スイッチをやさしく入れます。" },
      { title: "仰向け腰ひねり ＋ 時計回りマッサージ", desc: "仰向けで両膝を立てて左右にパタンパタンとゆっくり倒す動きを10回ほど。そのあと時計回りに「の」の字マッサージを行うと腸が動きやすくなります。" },
      { title: "焦らず、次の食後15〜30分に「5分だけ」座る", desc: "出ないのに長くいきみ続けると骨盤底が緊張します。次の食事で起きる「胃結腸反射」を待ち、足台＋前かがみで5分以内だけ試しましょう。" }
    ],
    avoid: "⚠️ いま避けたいこと：トイレでの長時間の強いりきみ・ごぼうや玄米など不溶性食物繊維の一気食い（かえって詰まりや張りが悪化することがあります）"
  }
};

let activeSosMode = "bloat";

function renderSosPanel() {
  if (!els.sosStepsWrap) return;
  document.querySelectorAll("[data-sosmode]").forEach((btn) => {
    btn.classList.toggle("active", btn.dataset.sosmode === activeSosMode);
  });
  if (activeSosMode === "cbt" && typeof renderSosCbtPanel === "function") {
    renderSosCbtPanel();
    return;
  }
  if (typeof stopCbtExhale === "function") stopCbtExhale();
  const guide = SOS_GUIDES[activeSosMode] || SOS_GUIDES.bloat;
  els.sosStepsWrap.innerHTML = guide.steps.map((st, idx) => `
    <div class="sos-step-card">
      <span class="sos-step-num">${idx + 1}</span>
      <div class="sos-step-body">
        <h4>${escapeHtml(st.title)}</h4>
        <p>${escapeHtml(st.desc)}</p>
      </div>
    </div>
  `).join("") + `<div class="sos-avoid-strip">${escapeHtml(guide.avoid)}</div>`;
}

function openSosModal() {
  const day = getDayData();
  const nb = normalizeBowel(day.checkin?.bowel);
  if (Array.isArray(day.tags) && day.tags.includes("school_gas")) {
    activeSosMode = "school";
  } else if (day.checkin?.pain === "moderate" || day.checkin?.pain === "strong" || nb === "b6" || nb === "b7") {
    activeSosMode = "pain";
  } else if (day.checkin?.bloating === "mild" || day.checkin?.bloating === "strong") {
    activeSosMode = "bloat";
  } else if (nb === "none" || nb === "b1" || nb === "b2") {
    activeSosMode = "constip";
  }
  renderSosPanel();
  els.sosModal.hidden = false;
}
