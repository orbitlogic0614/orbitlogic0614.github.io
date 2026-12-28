// ============================================================
// modals.js — IBS診断ガイド・FODMAP検索・テンプレート・タイマー・通知・SOSケア
// ============================================================
"use strict";

// --- Interactive IBS Type Guide & Self-Check ---
const selectedSelfChecks = new Set();
let activeIbsDetailTab = "ibs_c";

function scrollToModalSection(modalEl, sectionId) {
  if (!modalEl || !sectionId) return;
  const body = modalEl.querySelector(".modal-body");
  const target = document.getElementById(sectionId);
  if (!body || !target) return;
  const reduceMotion = typeof window.matchMedia === "function" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  requestAnimationFrame(() => {
    const bodyRect = body.getBoundingClientRect();
    const targetRect = target.getBoundingClientRect();
    const nextTop = Math.max(0, body.scrollTop + (targetRect.top - bodyRect.top) - 12);
    body.scrollTo({ top: nextTop, behavior: reduceMotion ? "auto" : "smooth" });
    target.classList.remove("section-jump-highlight");
    void target.offsetWidth;
    target.classList.add("section-jump-highlight");
  });
}

function openToolsTab(tabName = "breathe", sectionId = null) {
  const openTabataDirect = tabName === "tabata";
  const resolvedTab = openTabataDirect ? "workout" : tabName;
  document.querySelectorAll("[data-ttab]").forEach((t) => {
    t.classList.toggle("active", t.dataset.ttab === resolvedTab);
  });
  document.querySelectorAll("[data-tpanel]").forEach((p) => {
    p.hidden = p.dataset.tpanel !== resolvedTab;
  });
  if (resolvedTab !== "breathe") stopBreathing(true);
  if (resolvedTab !== "posture") stopPostureTimer();
  else {
    syncPostureHabitButton();
    renderPostureHourlyTimer();
  }
  if (resolvedTab !== "workout") {
    stopWorkoutTimer();
    stopTabataTimer();
  } else if (openTabataDirect) {
    setWorkoutSubTab("tabata");
  }
  if (resolvedTab !== "ibsStretch") stopIbsStretchTimer();
  if (resolvedTab !== "pelvic") {
    stopPelvicTimer();
    stopPelvicStretchTimer();
  }
  if (resolvedTab !== "seatedGlute") stopSeatedGluteTimer();
  if (resolvedTab !== "tibet") stopTibetTimer();
  if (resolvedTab !== "toilet") stopToiletTimer();
  if (resolvedTab !== "guthypno" && typeof stopGutHypno === "function") stopGutHypno();
  const body = els.toolsModal?.querySelector(".modal-body");
  if (body && !sectionId) body.scrollTop = 0;
  els.toolsModal.hidden = false;
  if (sectionId) scrollToModalSection(els.toolsModal, sectionId);
  if (typeof ensureExerciseAnimLoop === "function") {
    ensureExerciseAnimLoop();
  }
}

function stopAllToolTimers() {
  stopBreathing(true);
  stopPostureTimer();
  stopWorkoutTimer();
  stopTabataTimer();
  stopIbsStretchTimer();
  stopPelvicTimer();
  stopPelvicStretchTimer();
  stopSeatedGluteTimer();
  stopTibetTimer();
  stopToiletTimer();
  if (typeof stopGutHypno === "function") stopGutHypno();
}

function openGuideTab(tabName, subTab = null, sectionId = null) {
  document.querySelectorAll("[data-gtab]").forEach((t) => {
    t.classList.toggle("active", t.dataset.gtab === tabName);
  });
  document.querySelectorAll("[data-gpanel]").forEach((p) => {
    p.hidden = p.dataset.gpanel !== tabName;
  });
  if (subTab) {
    const subAttrMap = {
      autonomic: ["asub", "asubpanel"],
      posturesit: ["pssub", "pssubpanel"],
      roadmap: ["rsub", "rsubpanel"],
      schoolgas: ["sgsub", "sgsubpanel"]
    };
    const pair = subAttrMap[tabName];
    if (pair) {
      const [btnAttr, panelAttr] = pair;
      document.querySelectorAll(`[data-${btnAttr}]`).forEach((b) => {
        b.classList.toggle("active", b.dataset[btnAttr] === subTab);
      });
      document.querySelectorAll(`[data-${panelAttr}]`).forEach((p) => {
        p.hidden = p.dataset[panelAttr] !== subTab;
      });
    }
  }
  if (tabName === "ibstype") {
    activeIbsDetailTab = getIbsType();
    renderIbsGuidePanel();
  } else if (tabName === "ibssss" && typeof renderIbsSssPanel === "function") {
    renderIbsSssPanel();
  } else if (tabName === "fodmap" && typeof renderFodmapChallenge === "function") {
    renderFodmapChallenge();
  }
  const body = els.guideModal?.querySelector(".modal-body");
  if (body && !sectionId) body.scrollTop = 0;
  els.guideModal.hidden = false;
  if (sectionId) scrollToModalSection(els.guideModal, sectionId);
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
    tag: "猫背・巻き肩",
    secs: 30,
    title: "① 胸開き＆肩甲骨寄せ（W字ストレッチ）",
    meta: "30秒（5秒×3〜5回）",
    cue: "肘を曲げてW字 → 吸いながら胸を開き肩甲骨を下げてキープ、吐いて脱力",
    desc: "肘を曲げてW字を作り、息を吸いながら胸を斜め上に開いて肩甲骨を軽く下げながら寄せます。巻き肩をほどき呼吸を深めます。"
  },
  {
    id: "chin_tuck",
    shortLabel: "② あご引き",
    tag: "ストレートネック",
    secs: 30,
    title: "② あご引き＆深頸屈筋トレ（チンタック）",
    meta: "30秒（3〜5秒キープ×数回）",
    cue: "耳の穴を肩の真上へ・目線は水平のままあごを後ろへスライド",
    desc: "目線を水平に保ったまま、あごを軽く後ろへ水平にスライドさせます。首の奥のインナーマッスル（深頸屈筋）を活性化します。"
  },
  {
    id: "pelvis_diaphragm",
    shortLabel: "③ 骨盤立て",
    tag: "お腹の張り",
    secs: 30,
    title: "③ 坐骨で骨盤立て ＋ 横隔膜ほぐし呼吸",
    meta: "30秒（長い吐息×3回）",
    cue: "左右の坐骨で均等に座面を押して骨盤を立て、みぞおちをさすりながら長く吐く",
    desc: "お尻の下の左右の骨（坐骨）で椅子を押して骨盤を立て、みぞおち周りをやさしくさすりながら長く息を吐きます。"
  },
  {
    id: "cat_cow",
    shortLabel: "④ 背骨ゆらし",
    tag: "胸椎・自律神経",
    secs: 40,
    title: "④ キャット＆カウ（背骨ゆらし体操）",
    meta: "40秒（ゆっくり5〜8往復）",
    cue: "吐きながら背中を丸め、吸いながらみぞおちの裏（胸椎）から胸を開く",
    desc: "四つん這い（または椅子で膝に手を置く）で、腰だけでなく硬くなりやすい胸椎を意識して丸める⇔開くを往復します。"
  },
  {
    id: "neck_release",
    shortLabel: "⑤ 首ほぐし",
    tag: "首の緊張",
    secs: 30,
    title: "⑤ 首の付け根ほぐし（ストレートネック対策）",
    meta: "30秒（10秒×3箇所）",
    cue: "後頭部と首の境目のくぼみに指の腹を当て、頭を軽く預けてゆるめる",
    desc: "後頭部と首の境目のくぼみに指の腹を当て、頭を軽く後ろへ預けてやさしくゆるめます（強く揉まない・しびれがある時は中止）。"
  },
  {
    id: "seat_drawin",
    shortLabel: "⑥ 座位ドローイン",
    tag: "骨盤支え体幹",
    secs: 30,
    title: "⑥ 座位ドローイン（骨盤を立てて支える体幹トレ）",
    meta: "30秒（5〜10秒キープ×3回）",
    cue: "坐骨で座り、細く吐きながらおへそを背骨へ薄く引き込みキープ",
    desc: "骨盤を立てたまま鼻から吸い、口から細く吐きながらお腹を薄くへこませます。腹横筋を目覚めさせ、仙骨座り（骨盤後傾）を防ぎます。"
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

const POSTURE_PRESETS = {
  hourly_quick: {
    label: "⏰ 1時間に1回・胸開き＆チンタック",
    enabled: [true, true, false, false, false, false],
    secs: 30,
    sets: 1,
    rest: 3
  },
  neck_focus: {
    label: "📱 スマホ首・首肩集中",
    enabled: [true, true, false, false, true, false],
    secs: 30,
    sets: 1,
    rest: 3
  },
  full: {
    label: "🧍 姿勢リセット全6種（フル）",
    enabled: [true, true, true, true, true, true],
    secs: 30,
    sets: 1,
    rest: 3
  }
};

let postureEnabled = loadEnabledFlags(POSTURE_ENABLED_KEY, POSTURE_STEPS.length);
let postureCfg = loadTimerCfg(POSTURE_CFG_KEY, { secs: 30, sets: 1, rest: 3 });
postureCfg.secs = clampInt(postureCfg.secs, 10, 180, 30);
postureCfg.sets = clampInt(postureCfg.sets, 1, 5, 1);
postureCfg.rest = clampInt(postureCfg.rest, 0, 30, 3);
const _savedPosturePreset = safeGetStorage(POSTURE_PRESET_KEY);
let posturePreset = (_savedPosturePreset && (POSTURE_PRESETS[_savedPosturePreset] || _savedPosturePreset === "custom"))
  ? _savedPosturePreset
  : (postureEnabled.every(Boolean) ? "full" : "custom");
let postureDone = new Set();
let postureStepIdx = 0;
let postureCurrentSet = 1;
let postureIsRest = false;
let postureRemainSecs = postureCfg.secs;
let postureTimerId = null;

function renderPosturePresets() {
  const bar = els.posturePresetBar;
  if (!bar) return;
  bar.querySelectorAll("[data-posture-preset]").forEach((btn) => {
    const isActive = btn.dataset.posturePreset === posturePreset;
    btn.classList.toggle("is-active", isActive);
    btn.setAttribute("aria-pressed", String(isActive));
  });
}

function applyPosturePreset(presetKey, silent = false) {
  const preset = POSTURE_PRESETS[presetKey];
  if (!preset) return;
  stopPostureTimer();
  posturePreset = presetKey;
  postureEnabled = preset.enabled.slice();
  postureCfg = { secs: preset.secs, sets: preset.sets, rest: preset.rest };
  safeSetStorage(POSTURE_PRESET_KEY, presetKey);
  safeSetStorage(POSTURE_ENABLED_KEY, JSON.stringify(postureEnabled));
  safeSetStorage(POSTURE_CFG_KEY, JSON.stringify(postureCfg));
  syncPostureCfgInputs();
  postureCurrentSet = 1;
  postureIsRest = false;
  const firstIdx = getFirstEnabledPostureIdx(0);
  postureStepIdx = firstIdx === -1 ? 0 : firstIdx;
  postureRemainSecs = postureCfg.secs;
  renderPosturePresets();
  renderPostureTimer();
  renderPostureSteps();
  if (!silent) {
    showToast(`${preset.label}メニューに切り替えました`);
  }
}

function openPosturePreset(presetKey, sectionId = null) {
  applyPosturePreset(presetKey, true);
  openToolsTab("posture", sectionId);
}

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
      posturePreset = "custom";
      safeSetStorage(POSTURE_PRESET_KEY, "custom");
      safeSetStorage(POSTURE_ENABLED_KEY, JSON.stringify(postureEnabled));
      renderPosturePresets();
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

function renderPostureStepPills() {
  const wrap = els.postureStepPills;
  if (!wrap) return;
  wrap.innerHTML = "";
  POSTURE_STEPS.forEach((step, idx) => {
    if (!postureEnabled[idx]) return;
    const isDone = postureDone.has(step.id);
    const isCurrent = idx === postureStepIdx;
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = `posture-step-pill${isCurrent ? " is-active" : ""}${isDone ? " is-done" : ""}`;
    btn.textContent = `${isDone ? "✓ " : ""}${step.shortLabel}`;
    btn.title = `${step.title} に移動`;
    btn.addEventListener("click", () => {
      stopPostureTimer();
      postureStepIdx = idx;
      postureIsRest = false;
      postureRemainSecs = postureCfg.secs;
      renderPostureTimer();
      renderPostureSteps();
    });
    wrap.appendChild(btn);
  });
}

function renderPostureConfigSummary() {
  if (!els.postureConfigSummary) return;
  const enabledCount = postureEnabled.filter(Boolean).length;
  els.postureConfigSummary.textContent = `⚙️ 種目・秒数をカスタマイズ（現在：${enabledCount}種・各${postureCfg.secs}秒・${postureCfg.sets}セット）`;
}

function syncPostureHabitButton() {
  const btn = els.postureMarkHabitBtn;
  if (!btn) return;
  const day = getDayData();
  const isDone = Boolean(day?.habits?.neck_posture);
  btn.classList.toggle("is-completed", isDone);
  btn.textContent = isDone
    ? "✓ 今日の習慣「猫背・ストレートネックリセット」は完了済み✨"
    : "✅ 今日の習慣「猫背・ストレートネックリセット」を完了にする";
}

function renderPostureTimer() {
  if (!els.postureTimerDisplay) return;
  renderPostureConfigSummary();
  renderPostureStepPills();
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

function openPostureToolAtStep(stepIdx) {
  if (typeof stepIdx === "number" && stepIdx >= 0 && stepIdx < POSTURE_STEPS.length) {
    if (!postureEnabled[stepIdx]) {
      postureEnabled[stepIdx] = true;
      posturePreset = "custom";
      safeSetStorage(POSTURE_PRESET_KEY, "custom");
      safeSetStorage(POSTURE_ENABLED_KEY, JSON.stringify(postureEnabled));
      renderPosturePresets();
      renderPostureIncludeChecks();
    }
    stopPostureTimer();
    postureStepIdx = stepIdx;
    postureCurrentSet = 1;
    postureIsRest = false;
    postureRemainSecs = postureCfg.secs;
    renderPostureTimer();
    renderPostureSteps();
  }
  openToolsTab("posture");
}

function nextPostureStep() {
  const first = getFirstEnabledPostureIdx(0);
  if (first === -1) {
    showToast("実施する体操を1つ以上チェックしてください");
    return;
  }
  if (typeof unlockAudioCtx === "function") unlockAudioCtx();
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
  if (typeof unlockAudioCtx === "function") unlockAudioCtx();
  const allEnabledDone = POSTURE_STEPS.every((s, i) => !postureEnabled[i] || postureDone.has(s.id));
  if (postureRemainSecs <= 0 || allEnabledDone) {
    postureDone.clear();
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
          const day = getDayData();
          day.postureResetCount = (day.postureResetCount || 0) + 1;
          const wasChecked = Boolean(day.habits.neck_posture);
          day.habits.neck_posture = true;
          saveStore();
          renderHabits();
          renderBarometerAndScore();
          renderCalendar();
          renderBalanceAndAdvice();
          renderNowBanner();
          renderPostureHourlyTimer();
          if (els.postureTimerTitle) els.postureTimerTitle.textContent = `✨ 姿勢リセット体操（${enabledCount}種×${postureCfg.sets}セット）完了！`;
          if (els.postureTimerMsg) els.postureTimerMsg.textContent = `お疲れさまでした！本日 ${day.postureResetCount}回目のリセット完了です。`;
          renderPostureSteps();
          showToast(wasChecked
            ? `姿勢リセット体操（${enabledCount}種）完了！本日 ${day.postureResetCount}回目です🧍✨`
            : `姿勢リセット体操（${enabledCount}種）完了！習慣「猫背・ストレートネックリセット」も自動チェックしました🧍✨`
          );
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
  renderPostureConfigSummary();
  renderPostureStepPills();
  syncPostureHabitButton();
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

  const hideExcluded = posturePreset !== "full" && posturePreset !== "custom";

  POSTURE_STEPS.forEach((step, idx) => {
    const isEnabled = postureEnabled[idx];
    if (hideExcluded && !isEnabled) return;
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
let workoutCfg = loadTimerCfg(WORKOUT_CFG_KEY, { secs: 20, sets: 1, rest: 5 });
workoutCfg.secs = clampInt(workoutCfg.secs, 10, 180, 20);
workoutCfg.sets = clampInt(workoutCfg.sets, 1, 5, 1);
workoutCfg.rest = clampInt(workoutCfg.rest, 0, 30, 5);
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
    secs: clampInt(partial.secs ?? workoutCfg.secs, 10, 180, 20),
    sets: clampInt(partial.sets ?? workoutCfg.sets, 1, 5, 1),
    rest: clampInt(partial.rest ?? workoutCfg.rest, 0, 30, 5)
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
  if (workoutRemainSecs <= 0) {
    workoutDone.clear();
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

// --- Workout Sub-tab Switcher (Standard 12-step vs Tabata 4-min HIIT) ---
let activeWorkoutSubTab = "standard";

function setWorkoutSubTab(sub = "standard") {
  activeWorkoutSubTab = sub === "tabata" ? "tabata" : "standard";
  if (activeWorkoutSubTab === "tabata") {
    stopWorkoutTimer();
  } else {
    stopTabataTimer();
  }
  if (els.workoutStandardPane) els.workoutStandardPane.hidden = activeWorkoutSubTab !== "standard";
  if (els.workoutTabataPane) els.workoutTabataPane.hidden = activeWorkoutSubTab !== "tabata";
  if (els.workoutSubSwitch) {
    els.workoutSubSwitch.querySelectorAll("[data-wsub]").forEach((btn) => {
      const isAct = btn.dataset.wsub === activeWorkoutSubTab;
      btn.classList.toggle("active", isAct);
      btn.setAttribute("aria-selected", String(isAct));
    });
  }
  if (activeWorkoutSubTab === "tabata") {
    renderTabataTimer();
    renderTabataSteps();
  } else {
    renderWorkoutTimer();
    renderWorkoutSteps();
  }
}

// --- Tabata HIIT Training Timer (20s Work / 10s Rest x 8 Rounds) ---
const TABATA_PRESETS = {
  kodenmako: {
    label: "🧬 小伝馬子さん式（その場ダッシュ）",
    desc: "「20秒間その場で足を高く上げて全力ダッシュ ＋ 10秒休憩」を8ラウンド（計4分）繰り返す小伝馬子さん式タバタ。器具不要でVO2MAX向上・腸活・ミトコンドリア活性を狙います。",
    guideTitle: "🧬 小伝馬子さん式「その場もも上げダッシュ」のポイント（週2回・4分）",
    guidePoints: [
      "<strong>やり方</strong>：<strong>20秒間その場で足を高く上げて全力ダッシュ → 10秒しっかり休憩</strong>を6〜8ラウンド（約3〜4分）繰り返します。",
      "<strong>ねらい</strong>：最大酸素摂取量（VO2MAX）向上・腸内環境（酪酸菌など短鎖脂肪酸産生菌や腸のぜん動）サポート・リーキーガット予防・血糖値＆インスリン安定・ミトコンドリア活性・BDNF分泌。",
      "<strong>頻度とコツ</strong>：まずは<strong>週2回</strong>でOK。体力に不安がある日は<strong>初心者(3本)</strong>からスタートしても大丈夫です。前後のウォームアップ＆深呼吸クールダウンを忘れずに。"
    ],
    exercises: [
      {
        animId: "tabata_dash",
        tag: "その場ダッシュ・VO2MAX",
        title: "その場もも上げ全力ダッシュ",
        cue: "腕をしっかり振り、太ももを高く上げて20秒間その場で全力ダッシュ！（息を止めずに）",
        desc: "20秒間その場で足を高く上げて全力ダッシュ → 10秒完全休息を繰り返します。下半身の大筋群・腸腰筋・心肺（VO2MAX）を一気に刺激し、腸のめぐりと代謝を高めます。"
      }
    ]
  },
  balanced: {
    label: "🌿 標準バランス",
    desc: "スクワット・腕立て・もも上げ・マウンテンクライマーで全身と心肺をバランスよく刺激します。",
    guideTitle: "🌿 「標準バランス」コースのポイント（4種目×2周・計4分）",
    guidePoints: [
      "<strong>やり方</strong>：<strong>スクワット → 腕立て伏せ → ハイニー → マウンテンクライマー</strong>の4種目を各20秒運動＋10秒休憩で2周（全8ラウンド）行います。",
      "<strong>ねらい</strong>：下半身・上半身・心肺・体幹をまんべんなく動かし、全身の血流促進・自律神経の切り替え・基礎代謝と持久力アップをバランスよく狙えます。",
      "<strong>頻度とコツ</strong>：週2〜3回が目安。腕立てはひざつき・壁立てでもOK。スピードよりも「息を止めずに20秒動き続けること」を意識しましょう。"
    ],
    exercises: [
      {
        animId: "squat",
        tag: "下半身・代謝",
        title: "テンポスクワット",
        cue: "お尻を後ろへ引き、息を吐きながらテンポよく立ち上がる",
        desc: "太ももとお尻の大きな筋肉をリズミカルに動かし、血流と代謝を一気に高めます。"
      },
      {
        animId: "pushup",
        tag: "上半身・胸",
        title: "腕立て伏せ（ひざつきOK）",
        cue: "息を止めずにテンポよく（ひざつき・壁立てでもOK）",
        desc: "胸・肩・体幹を使って上半身の血流と姿勢を支える筋力を鍛えます。"
      },
      {
        animId: "tabata_knee",
        tag: "心肺・腸刺激",
        title: "ハイニー（その場もも上げ）",
        cue: "腕をしっかり振り、太ももを腰の高さまでリズミカルに上げる",
        desc: "腸腰筋と心肺を刺激し、下半身のポンプ機能と全身のめぐりを活性化します。"
      },
      {
        animId: "tabata_climber",
        tag: "体幹・全身",
        title: "マウンテンクライマー",
        cue: "プランク姿勢から左右の膝を交互にテンポよく胸へ引き寄せる",
        desc: "体幹を保ちながら心拍数を上げる全身運動。スピードは体調に合わせて調整OK。"
      }
    ]
  },
  gentle: {
    label: "🪶 やさしい低衝撃",
    desc: "ジャンプなし・騒音控えめ。集合住宅や体調を整えたい日・初心者におすすめの4分間です。",
    guideTitle: "🪶 「やさしい低衝撃」コースのポイント（ジャンプなし・静音4分）",
    guidePoints: [
      "<strong>やり方</strong>：<strong>スロースクワット → リズミカル足踏み → プランクキープ → 背筋</strong>の4種目を各20秒運動＋10秒休憩で2周（全8ラウンド）行います。",
      "<strong>ねらい</strong>：ジャンプ動作を省いて関節や床への衝撃を抑えながら、大きな筋肉と体幹をしっかり刺激。集合住宅・夜間・運動初心者や体調調整日に最適です。",
      "<strong>頻度とコツ</strong>：足音を立てず静かに動き、プランクや背筋では息を止めず細く長く吐き続けましょう。つらい日は<strong>初心者(3本)</strong>から無理なく始めてOKです。"
    ],
    exercises: [
      {
        animId: "squat",
        tag: "下半身・低衝撃",
        title: "スロースクワット",
        cue: "ひざがつま先より前に出すぎないよう、お尻を後ろへ引いて繰り返す",
        desc: "ジャンプなしで大きな筋肉をしっかり刺激。血糖値安定と下半身強化に◎。"
      },
      {
        animId: "tabata_knee",
        tag: "有酸素・静音",
        title: "リズミカル足踏み（もも上げ）",
        cue: "足音を立てず静かに、腕を振って太ももをしっかり引き上げる",
        desc: "ジャンプなしで心拍数を心地よく上げ、自律神経のリズムと血流を整えます。"
      },
      {
        animId: "plank",
        tag: "体幹・静音",
        title: "プランクキープ",
        cue: "頭からかかとまで一直線・息を止めず細く長く呼吸を続ける",
        desc: "20秒間の体幹キープで姿勢と腹圧を安定させます（ひざつきでもOK）。"
      },
      {
        animId: "back_ext",
        tag: "背中・猫背ケア",
        title: "バックエクステンション（背筋）",
        cue: "反らしすぎず、首を長く保って吐きながら胸を軽く浮かせる",
        desc: "丸まりがちな背中を起こし、胸郭と背骨沿いの巡りを整えます。"
      }
    ]
  },
  intense: {
    label: "🔥 しっかり燃焼",
    desc: "心肺と全身をしっかり追い込む本格HIITコース（無理のない範囲で・水分補給を忘れずに）。",
    guideTitle: "🔥 「しっかり燃焼」コースのポイント（高強度HIIT・4分）",
    guidePoints: [
      "<strong>やり方</strong>：<strong>ジャンピングジャック → ハイテンポスクワット → マウンテンクライマー → 簡易バーピー</strong>の4種目を各20秒全力＋10秒休憩で2周（全8ラウンド）行います。",
      "<strong>ねらい</strong>：全身の大筋群と心肺機能を高負荷で追い込み、短時間で脂肪燃焼・アフターバーン効果（運動後の代謝アップ）・VO2MAX向上を狙います。",
      "<strong>頻度とコツ</strong>：負荷が高いため<strong>週2回（中1〜2日の回復日）</strong>が目安。前後のウォームアップ＆水分補給・深呼吸クールダウンを必ず行い、食後2時間以内やお腹が不調な日は避けましょう。"
    ],
    exercises: [
      {
        animId: "tabata_jack",
        tag: "全身・心肺",
        title: "ジャンピングジャック",
        cue: "手足を大きくリズムよく開閉（きつければ片足ステップでもOK）",
        desc: "肩甲骨と股関節を大きく動かし、短時間で心拍数と体温を引き上げます。"
      },
      {
        animId: "squat",
        tag: "下半身・燃焼",
        title: "ハイテンポスクワット",
        cue: "フォームを保ちながらテンポよく上下運動を繰り返す",
        desc: "下半身の大筋群を連続刺激し、タバタ式特有の代謝アップ効果を引き出します。"
      },
      {
        animId: "tabata_climber",
        tag: "体幹・腹筋",
        title: "マウンテンクライマー",
        cue: "お尻が上がらないよう体幹を締めて、左右の膝を素早く引き寄せる",
        desc: "体幹と心肺を同時に追い込む高効率インターバル種目です。"
      },
      {
        animId: "tabata_burpee",
        tag: "全身HIIT",
        title: "簡易バーピー（ジャンプ任意）",
        cue: "しゃがむ→足を後ろへ→戻して伸び上がる（背伸びor小ジャンプ）",
        desc: "全身の筋肉を総動員するタバタ定番種目。着地はやさしくコントロールしましょう。"
      }
    ]
  }
};

function loadTabataPresetKey() {
  const saved = safeGetStorage(TABATA_PRESET_KEY, "balanced");
  return TABATA_PRESETS[saved] ? saved : "balanced";
}

let tabataPresetKey = loadTabataPresetKey();
let tabataCfg = loadTimerCfg(TABATA_CFG_KEY, { work: 20, rest: 10, rounds: 8 });
tabataCfg.work = clampInt(tabataCfg.work, 10, 60, 20);
tabataCfg.rest = clampInt(tabataCfg.rest, 5, 30, 10);
tabataCfg.rounds = clampInt(tabataCfg.rounds, 3, 12, 8);

let tabataPhase = "ready"; // "ready" | "prep" | "work" | "rest" | "done"
let tabataRoundIdx = 0; // 0-based
let tabataRemainSecs = tabataCfg.work;
let tabataTimerId = null;
let lastTabataGuidePreset = "";
let lastTabataDotsSig = "";

function getTabataExerciseForRound(roundIdx) {
  const preset = TABATA_PRESETS[tabataPresetKey] || TABATA_PRESETS.balanced;
  const list = preset.exercises;
  return list[((roundIdx % list.length) + list.length) % list.length];
}

function getTabataTotalSecs() {
  return tabataCfg.rounds * tabataCfg.work + Math.max(0, tabataCfg.rounds - 1) * tabataCfg.rest;
}

function syncTabataCfgInputs() {
  if (els.tabataWorkInput) els.tabataWorkInput.value = String(tabataCfg.work);
  if (els.tabataRestInput) els.tabataRestInput.value = String(tabataCfg.rest);
  if (els.tabataRoundsInput) els.tabataRoundsInput.value = String(tabataCfg.rounds);
}

function updateTabataCfg(partial) {
  tabataCfg = {
    work: clampInt(partial.work ?? tabataCfg.work, 10, 60, 20),
    rest: clampInt(partial.rest ?? tabataCfg.rest, 5, 30, 10),
    rounds: clampInt(partial.rounds ?? tabataCfg.rounds, 3, 12, 8)
  };
  safeSetStorage(TABATA_CFG_KEY, JSON.stringify(tabataCfg));
  syncTabataCfgInputs();
  if (!tabataTimerId) {
    tabataPhase = "ready";
    tabataRoundIdx = 0;
    tabataRemainSecs = tabataCfg.work;
  } else if (tabataRoundIdx >= tabataCfg.rounds) {
    stopTabataTimer();
    tabataPhase = "ready";
    tabataRoundIdx = 0;
    tabataRemainSecs = tabataCfg.work;
  }
  renderTabataTimer();
  renderTabataSteps();
}

function selectTabataPreset(key) {
  if (!TABATA_PRESETS[key]) return;
  tabataPresetKey = key;
  safeSetStorage(TABATA_PRESET_KEY, key);
  stopTabataTimer();
  tabataPhase = "ready";
  tabataRoundIdx = 0;
  tabataRemainSecs = tabataCfg.work;
  renderTabataTimer();
  renderTabataSteps();
}

function renderTabataRoundDots() {
  const wrap = els.tabataRoundDots;
  if (!wrap) return;
  const sig = `${tabataPresetKey}|${tabataCfg.rounds}|${tabataRoundIdx}|${tabataPhase}`;
  if (sig === lastTabataDotsSig) return;
  lastTabataDotsSig = sig;
  wrap.innerHTML = "";
  for (let i = 0; i < tabataCfg.rounds; i++) {
    const dot = document.createElement("span");
    let cls = "tabata-round-dot";
    if (tabataPhase === "done" || i < tabataRoundIdx) {
      cls += " is-done";
    } else if (i === tabataRoundIdx && tabataPhase === "work") {
      cls += " is-current-work";
    } else if (i === tabataRoundIdx && tabataPhase === "rest") {
      cls += " is-current-rest";
    }
    dot.className = cls;
    dot.textContent = `R${i + 1}`;
    dot.title = `ラウンド ${i + 1}：${getTabataExerciseForRound(i).title}`;
    wrap.appendChild(dot);
  }
}

function renderTabataTimer() {
  const preset = TABATA_PRESETS[tabataPresetKey] || TABATA_PRESETS.balanced;
  if (lastTabataGuidePreset !== tabataPresetKey) {
    lastTabataGuidePreset = tabataPresetKey;
    if (els.tabataPresetBar) {
      els.tabataPresetBar.querySelectorAll("[data-tabata-preset]").forEach((btn) => {
        btn.classList.toggle("active", btn.dataset.tabataPreset === tabataPresetKey);
      });
    }
    if (els.tabataPresetDesc) {
      els.tabataPresetDesc.textContent = preset.desc;
    }
    if (els.tabataGuideSummary && preset.guideTitle) {
      els.tabataGuideSummary.textContent = preset.guideTitle;
    }
    if (els.tabataGuideList && Array.isArray(preset.guidePoints)) {
      els.tabataGuideList.innerHTML = preset.guidePoints.map((pt) => `<li>${pt}</li>`).join("");
    }
  }
  if (!els.tabataTimerDisplay) return;

  const ex = getTabataExerciseForRound(tabataRoundIdx);
  const nextEx = tabataRoundIdx + 1 < tabataCfg.rounds ? getTabataExerciseForRound(tabataRoundIdx + 1) : null;
  const totalPhaseSecs =
    tabataPhase === "prep" ? 3 :
    tabataPhase === "rest" ? Math.max(1, tabataCfg.rest) :
    tabataCfg.work;

  if (els.tabataTimerBox) {
    els.tabataTimerBox.dataset.phase = tabataPhase;
  }
  els.tabataTimerDisplay.textContent = tabataPhase === "done" ? "00:00" : formatTimerClock(tabataRemainSecs);
  if (els.tabataTimerBar) {
    const pct = tabataPhase === "done" ? 100 : Math.round((tabataRemainSecs / totalPhaseSecs) * 100);
    els.tabataTimerBar.style.width = `${Math.max(0, Math.min(100, pct))}%`;
  }

  if (els.tabataPhaseBadge) {
    if (tabataPhase === "prep") els.tabataPhaseBadge.textContent = "⏳ 準備カウントダウン";
    else if (tabataPhase === "work") els.tabataPhaseBadge.textContent = `🔥 WORK（全力 ${tabataCfg.work}秒）`;
    else if (tabataPhase === "rest") {
      els.tabataPhaseBadge.textContent = (tabataRemainSecs <= 3 && nextEx)
        ? `⚡ まもなく R${tabataRoundIdx + 2} 開始！`
        : `🌿 REST（休憩 ${tabataCfg.rest}秒）`;
    }
    else if (tabataPhase === "done") els.tabataPhaseBadge.textContent = "✨ タバタ完走！";
    else els.tabataPhaseBadge.textContent = `⏱️ 待機中（合計 ${formatTimerClock(getTabataTotalSecs())}）`;
  }

  if (els.tabataTimerTitle) {
    if (tabataPhase === "prep") {
      els.tabataTimerTitle.textContent = `まもなく開始：R${tabataRoundIdx + 1} ${ex.title}`;
    } else if (tabataPhase === "work") {
      els.tabataTimerTitle.textContent = `🔥 R${tabataRoundIdx + 1}/${tabataCfg.rounds}：${ex.title}`;
    } else if (tabataPhase === "rest") {
      els.tabataTimerTitle.textContent = `🌿 休憩（R${tabataRoundIdx + 1} 完了）`;
    } else if (tabataPhase === "done") {
      els.tabataTimerTitle.textContent = `✨ タバタ式（${tabataCfg.rounds}ラウンド・${preset.label}）完走！`;
    } else {
      els.tabataTimerTitle.textContent = `🔥 R${tabataRoundIdx + 1}/${tabataCfg.rounds}：${ex.title}`;
    }
  }

  if (els.tabataTimerMsg) {
    if (tabataPhase === "prep") {
      els.tabataTimerMsg.textContent = `姿勢を整えて… ${ex.cue}`;
    } else if (tabataPhase === "work") {
      els.tabataTimerMsg.textContent = ex.cue;
    } else if (tabataPhase === "rest") {
      els.tabataTimerMsg.textContent = nextEx ? `呼吸を整えて… つぎ（R${tabataRoundIdx + 2}）：${nextEx.title}` : "まもなくフィニッシュ！";
    } else if (tabataPhase === "done") {
      els.tabataTimerMsg.textContent = "ナイスファイト！水分補給と深呼吸で心拍数を落ち着かせましょう。下のボタンで今日の習慣を完了にできます。";
    } else {
      els.tabataTimerMsg.textContent = `${tabataCfg.work}秒運動＋${tabataCfg.rest}秒休憩 × ${tabataCfg.rounds}本（合計${formatTimerClock(getTabataTotalSecs())}）。切替3秒前から音で合図します。`;
    }
  }

  if (els.tabataTimerStartBtn) {
    if (tabataTimerId) {
      els.tabataTimerStartBtn.textContent = "⏸ 一時停止";
    } else if (tabataPhase === "work" || tabataPhase === "rest" || tabataPhase === "prep") {
      els.tabataTimerStartBtn.textContent = "▶ 再開";
    } else {
      els.tabataTimerStartBtn.textContent = "▶ スタート（3秒準備）";
    }
  }

  renderTabataRoundDots();

  if (typeof updateExerciseAnimStage === "function") {
    const showRestAnim = tabataPhase === "rest" || tabataPhase === "done";
    updateExerciseAnimStage(els.tabataAnimStage, {
      animId: showRestAnim ? "rest_relax" : ex.animId,
      state:
        tabataPhase === "rest" ? "rest" :
        tabataPhase === "work" ? (tabataTimerId ? "playing" : "preview") :
        tabataPhase === "done" ? "done" : "preview",
      badgeText:
        tabataPhase === "prep" ? "⏳ まもなく開始" :
        tabataPhase === "work" ? (tabataTimerId ? "🔥 WORK 実行中" : "⏸ 一時停止中") :
        tabataPhase === "rest" ? "🌿 REST 休憩中" :
        tabataPhase === "done" ? "✨ 完走" : "▶ 動きプレビュー",
      captionText:
        tabataPhase === "rest"
          ? (nextEx ? `つぎ：${nextEx.title}` : "ゆっくり深呼吸しましょう")
          : tabataPhase === "done"
          ? "お疲れさまでした！深呼吸してクールダウン"
          : ex.cue
    });
  }
}

function stopTabataTimer() {
  if (tabataTimerId) {
    clearInterval(tabataTimerId);
    tabataTimerId = null;
  }
  renderTabataTimer();
  renderTabataSteps();
}

function resetTabataTimer() {
  if (tabataTimerId) {
    clearInterval(tabataTimerId);
    tabataTimerId = null;
  }
  tabataPhase = "ready";
  tabataRoundIdx = 0;
  tabataRemainSecs = tabataCfg.work;
  renderTabataTimer();
  renderTabataSteps();
}

function nextTabataRound() {
  if (tabataRoundIdx + 1 < tabataCfg.rounds) {
    tabataRoundIdx += 1;
    tabataPhase = tabataTimerId ? "work" : "ready";
    tabataRemainSecs = tabataCfg.work;
    if (tabataTimerId) playTabataTone("work");
  } else {
    resetTabataTimer();
    return;
  }
  renderTabataTimer();
  renderTabataSteps();
}

function toggleTabataTimer() {
  if (tabataTimerId) {
    stopTabataTimer();
    return;
  }
  if (typeof unlockAudioCtx === "function") unlockAudioCtx();
  if (tabataPhase === "ready" || tabataPhase === "done") {
    if (tabataPhase === "done") tabataRoundIdx = 0;
    tabataPhase = "prep";
    tabataRemainSecs = 3;
    playTabataTone("tick");
  }
  tabataTimerId = setInterval(() => {
    tabataRemainSecs -= 1;
    if (tabataRemainSecs > 0 && tabataRemainSecs <= 3) {
      playTabataTone("tick");
    }
    if (tabataRemainSecs <= 0) {
      if (tabataPhase === "prep") {
        tabataPhase = "work";
        tabataRemainSecs = tabataCfg.work;
        playTabataTone("work");
      } else if (tabataPhase === "work") {
        if (tabataRoundIdx + 1 >= tabataCfg.rounds) {
          clearInterval(tabataTimerId);
          tabataTimerId = null;
          tabataPhase = "done";
          tabataRemainSecs = 0;
          playTabataTone("finish");
          renderTabataTimer();
          renderTabataSteps();
          showToast(`🔥 タバタ式トレーニング（${tabataCfg.rounds}ラウンド）完走！お疲れさまでした✨`);
          return;
        }
        tabataPhase = "rest";
        tabataRemainSecs = tabataCfg.rest;
        playTabataTone("rest");
      } else if (tabataPhase === "rest") {
        tabataRoundIdx += 1;
        tabataPhase = "work";
        tabataRemainSecs = tabataCfg.work;
        playTabataTone("work");
      }
      renderTabataSteps();
    }
    renderTabataTimer();
  }, 1000);
  renderTabataTimer();
  renderTabataSteps();
}

function renderTabataSteps() {
  const list = els.tabataStepList;
  if (!list) return;
  list.innerHTML = "";
  for (let i = 0; i < tabataCfg.rounds; i++) {
    const ex = getTabataExerciseForRound(i);
    const isDone = tabataPhase === "done" || i < tabataRoundIdx;
    const isCurrent = i === tabataRoundIdx && (tabataPhase === "work" || tabataPhase === "prep");
    const card = document.createElement("button");
    card.type = "button";
    card.className = `posture-step-card${isDone ? " is-done" : ""}${isCurrent ? " is-current" : ""}`;
    card.innerHTML = `
      <span class="posture-check">${isDone ? "✓" : `R${i + 1}`}</span>
      <div class="posture-step-body">
        <div class="posture-step-top">
          <strong>R${i + 1}：${escapeHtml(ex.title)}</strong>
          <div class="posture-step-badges">
            <span class="posture-preview-btn${i === tabataRoundIdx ? " is-active" : ""}">${i === tabataRoundIdx ? "▶ 表示中" : "🎬 動き"}</span>
            <span class="posture-step-tag">${escapeHtml(ex.tag)}</span>
            <span class="posture-step-meta">${tabataCfg.work}秒 / 休${tabataCfg.rest}秒</span>
          </div>
        </div>
        <p>${escapeHtml(ex.desc)}</p>
      </div>
    `;
    card.addEventListener("click", () => {
      stopTabataTimer();
      tabataRoundIdx = i;
      tabataPhase = "ready";
      tabataRemainSecs = tabataCfg.work;
      renderTabataTimer();
      renderTabataSteps();
      els.tabataAnimStage?.scrollIntoView({ behavior: "smooth", block: "nearest" });
    });
    list.appendChild(card);
  }
}

// --- IBS & Full-Body Flexibility Stretch Routine (10 steps) ---
const IBS_STRETCH_STEPS = [
  {
    id: "ibs_gas_hug",
    shortLabel: "① ガス抜き抱え",
    tag: "ガス抜き・腰",
    title: "① ガス抜き抱え（右膝 → 左膝 → 両膝）",
    cue: "まず右膝→次に左膝→最後に両膝を胸へ抱え、吐く息でお腹をやさしくゆるめる",
    desc: "大腸の流れ（右下の上行結腸→左下の下行結腸）に沿ってやさしく圧迫・解放することで、溜まったガスや便の移動を助け、腰の張りもほぐします。"
  },
  {
    id: "ibs_twist",
    bilateral: true,
    shortLabel: "② 仰向け腸ひねり",
    tag: "ぜん動・腰背骨",
    title: "② 仰向けワニのポーズ（やさしい腸ひねり・左右）",
    cue: "両膝を立てて吐く息でゆっくり左右へ倒し、顔は反対側へ向けて深呼吸（折り返し音で左右交代）",
    desc: "お腹と腰の深層筋をやさしくひねって腸のぜん動と血流を促し、背骨周りの自律神経の緊張をほぐします。"
  },
  {
    id: "ibs_cat_cow",
    shortLabel: "③ キャット＆カウ",
    tag: "背骨・自律神経",
    title: "③ キャット＆カウ（背骨・胸・横隔膜）",
    cue: "四つん這いで吸って胸を軽く開き、吐いておへそを覗き込むように背中を丸める",
    desc: "背骨・横隔膜・骨盤底を連動させてしなやかに動かすことで、脳腸相関の過敏さを鎮め、腸が動きやすい副交感神経優位へ導きます。"
  },
  {
    id: "ibs_shoulder_open",
    bilateral: true,
    shortLabel: "④ 肩・胸ひらき",
    tag: "肩・胸郭・迷走神経",
    title: "④ 肩＆胸ひらき（糸通しストレッチ・左右）",
    cue: "四つん這いから片腕を胸の下へ通して肩を床へ預け、肩甲骨と胸郭を伸ばす（折り返し音で左右交代）",
    desc: "猫背や緊張で固まりやすい肩・肩甲骨・胸郭を深くほぐし、呼吸を深くして首〜胸を通る迷走神経の働きを整えます。"
  },
  {
    id: "ibs_happy_baby",
    shortLabel: "⑤ ハッピーベイビー",
    tag: "股関節・骨盤底",
    title: "⑤ ハッピーベイビー（股関節＆骨盤底ゆるめ）",
    cue: "仰向けで両膝を大きく開き、足裏またはすねを持って脱力・吸う息で骨盤底が広がるイメージ",
    desc: "お腹を圧迫せずに股関節を深く開き、骨盤底筋の過緊張をほどきます。ガスが抜けにくい時や残便感ケアにも◎。"
  },
  {
    id: "ibs_quad_hip",
    bilateral: true,
    shortLabel: "⑥ 股関節・前もも",
    tag: "股関節前・太もも前",
    title: "⑥ 腸腰筋＆前もも伸ばし（ローランジ・左右）",
    cue: "片膝立ちから腰を反らさず骨盤を前へスライドし、後ろ脚の付け根と前ももを伸ばす（折り返し音で左右交代）",
    desc: "座りっぱなしで縮みやすい股関節前面（腸腰筋）と太もも前側を伸ばし、骨盤の傾き・内臓の圧迫・姿勢の崩れをリセットします。"
  },
  {
    id: "ibs_hamstring",
    bilateral: true,
    shortLabel: "⑦ 太もも裏伸ばし",
    tag: "太もも裏・骨盤",
    title: "⑦ 太もも裏（ハムストリングス）伸ばし（左右）",
    cue: "片脚を前へ伸ばし、背筋を保ったまま股関節からゆっくり前傾（折り返し音で左右交代）",
    desc: "硬くなりやすい太もも裏〜膝裏をしなやかに伸ばすことで骨盤が立ちやすくなり、下半身の血流と腰の負担軽減に役立ちます。"
  },
  {
    id: "ibs_achilles",
    bilateral: true,
    shortLabel: "⑧ アキレス腱",
    tag: "アキレス腱・血流",
    title: "⑧ アキレス腱＆ふくらはぎ伸ばし（左右）",
    cue: "後ろ脚のかかとを床にしっかりつけ、ふくらはぎとアキレス腱を心地よく伸ばす（折り返し音で左右交代）",
    desc: "「第二の心臓」ふくらはぎとアキレス腱・足首を伸ばして下半身の血流を促し、冷え改善と副交感神経のリラックスを後押しします。"
  },
  {
    id: "ibs_prone_roll",
    shortLabel: "⑨ うつ伏せガス抜き",
    tag: "重力ガス抜き",
    title: "⑨ うつ伏せゴロゴロ（重力ガス抜き）",
    cue: "うつ伏せで全身の力を抜き、腰とお腹を左右にゆっくりゆらゆら揺らす（腹痛・下痢時はスキップOK）",
    desc: "重力を利用して腸の曲がり角に溜まったガスを移動させやすくする定番のガス抜き法。朝の便秘や夜の張りケアにおすすめです。"
  },
  {
    id: "ibs_butterfly",
    shortLabel: "⑩ バタフライ呼吸",
    tag: "内もも・迷走神経",
    title: "⑩ 仰向けバタフライ＋「長い吐く息」腹式呼吸",
    cue: "仰向けで足裏を合わせて膝を外へ開き、温かい両手をおへそに当てて「4秒吸う → 6〜8秒細く吐く」",
    desc: "股関節と内ももをやさしく開きながら下腹部を温め、長い呼気で迷走神経を鎮めます。下痢・腹痛・けいれんがある日でも安心の仕上げです。"
  }
];

const NORMAL_STRETCH_STEPS = [
  {
    id: "std_neck_side",
    animId: "seat_neck_side_r",
    bilateral: true,
    shortLabel: "① 首すじ伸ばし",
    tag: "首・肩こり",
    title: "① 首すじ・肩の側面伸ばし（左右）",
    cue: "片手で頭をやさしく横へ傾け、反対の肩を下げて首の横をじんわり伸ばす（折り返し音で左右交代）",
    desc: "デスクワークやスマホ姿勢で張りやすい首筋〜僧帽筋上部をほぐし、肩こりと頭の重だるさを和らげます。"
  },
  {
    id: "std_arm_cross",
    animId: "std_arm_cross",
    bilateral: true,
    shortLabel: "② 腕クロス肩うら",
    tag: "肩・肩甲骨",
    title: "② 腕クロス・肩うら伸ばし（左右）",
    cue: "片腕を胸の前へ伸ばし、反対の腕で抱えて肩が上がらないよう引き寄せる（折り返し音で左右交代）",
    desc: "肩の外側（三角筋）と肩甲骨まわりを気持ちよく伸ばし、腕の疲れと背中の張りをゆるめます。"
  },
  {
    id: "std_chest_open",
    animId: "chest_open",
    shortLabel: "③ 胸ひらきW字",
    tag: "胸・猫背",
    title: "③ 胸ひらき＆肩甲骨寄せ（W字・背面組手）",
    cue: "吸いながら肘を後ろへ引いて胸を大きく開き、吐きながら肩の力を抜く",
    desc: "縮こまりやすい胸の筋肉（大胸筋）と肩の前側を広げ、猫背リセットと深い呼吸を助けます。"
  },
  {
    id: "std_side_bend",
    animId: "seat_side_bend",
    bilateral: true,
    shortLabel: "④ 体側伸ばし",
    tag: "脇腹・背中",
    title: "④ 体側伸ばし（バンザイ横倒し・左右）",
    cue: "片腕を頭上へ高く伸ばし、吐く息でゆっくり真横へ倒して肋骨の間を広げる（折り返し音で左右交代）",
    desc: "脇腹・広背筋・肋骨まわりを縦に大きく伸ばし、呼吸のしやすさと上半身の柔軟性を高めます。"
  },
  {
    id: "std_forward_fold",
    animId: "ibs_hamstring",
    shortLabel: "⑤ 座位前屈",
    tag: "太もも裏・腰",
    title: "⑤ 座位前屈（長座・太もも裏＆腰）",
    cue: "脚を前へ伸ばし、膝は少し曲がってOK・背筋を保って股関節からゆっくり前傾",
    desc: "太もも裏（ハムストリングス）から腰・背中まで身体の背面全体をまとめて伸ばす王道ストレッチです。"
  },
  {
    id: "std_straddle",
    animId: "std_straddle",
    shortLabel: "⑥ 開脚ストレッチ",
    tag: "股関節・内もも",
    title: "⑥ 開脚ストレッチ（内もも＆股関節）",
    cue: "両脚を無理のない幅に開き、背筋を伸ばしたまま吐く息で少しずつ前へ倒す",
    desc: "硬くなりやすい内もも（内転筋）と股関節まわりをじっくりほぐし、下半身の可動域と巡りを高めます。"
  },
  {
    id: "std_figure4",
    animId: "figure4_r",
    bilateral: true,
    shortLabel: "⑦ お尻4の字",
    tag: "お尻・腰",
    title: "⑦ お尻・梨状筋伸ばし（4の字・左右）",
    cue: "仰向けまたは椅子で片足首を反対の膝へ乗せ、息を吐きながらじんわり伸ばす（折り返し音で左右交代）",
    desc: "長時間座ることで固まりやすいお尻の深部（大殿筋・梨状筋）をほぐし、腰の重だるさを予防します。"
  },
  {
    id: "std_quad_hip",
    animId: "ibs_quad_hip",
    bilateral: true,
    shortLabel: "⑧ 前もも・股関節",
    tag: "太もも前・股関節",
    title: "⑧ 太もも前＆股関節前面伸ばし（左右）",
    cue: "片膝立ちで腰を反らさず骨盤を前へスライドし、前ももと付け根を伸ばす（折り返し音で左右交代）",
    desc: "太もも前側（大腿四頭筋）と腸腰筋をしっかり伸ばし、反り腰や下半身の疲労蓄積をケアします。"
  },
  {
    id: "std_achilles",
    animId: "ibs_achilles",
    bilateral: true,
    shortLabel: "⑨ アキレス腱",
    tag: "アキレス腱・足首",
    title: "⑨ アキレス腱＆ふくらはぎ伸ばし（左右）",
    cue: "後ろ脚のかかとを床につけて重心を前へ移し、アキレス腱とふくらはぎを伸ばす（折り返し音で左右交代）",
    desc: "足首・アキレス腱・ふくらはぎの柔軟性を高め、むくみ・冷え対策と歩きやすさをサポートします。"
  },
  {
    id: "std_full_extend",
    animId: "overhead_stretch",
    shortLabel: "⑩ 全身背伸び",
    tag: "全身・仕上げ",
    title: "⑩ 全身のびのび背伸び＆脱力",
    cue: "両手を高く上げて吸いながら全身をぐーっと伸ばし、吐きながらストンと脱力",
    desc: "指先から足先まで全身を縦に大きく伸ばしてから一気に脱力し、巡りとリラックス感を仕上げます。"
  }
];

const IBS_STRETCH_PRESETS = {
  full: {
    label: "🌟 全身＋IBSフル（10種）",
    desc: "腸ケア6種＋肩・股関節・太もも（前/裏）・アキレス腱まで全身をしなやかにほぐすフルコース（約5分30秒）。",
    ids: IBS_STRETCH_STEPS.map((s) => s.id)
  },
  gas: {
    label: "🫧 ガス・張りスッキリ（6種）",
    desc: "大腸の流れに沿ったガス抜き抱え・腸ひねり・うつ伏せゴロゴロ＋股関節＆アキレス腱で張りを逃がします。",
    ids: ["ibs_gas_hug", "ibs_twist", "ibs_happy_baby", "ibs_achilles", "ibs_prone_roll", "ibs_butterfly"]
  },
  constipation: {
    label: "🌿 便秘・全身めぐり（7種）",
    desc: "背骨・腸腰筋・太もも・ふくらはぎまで下半身と体幹の巡りを高め、自然なぜん動と排便リズムを後押しします。",
    ids: ["ibs_gas_hug", "ibs_twist", "ibs_cat_cow", "ibs_happy_baby", "ibs_quad_hip", "ibs_hamstring", "ibs_achilles"]
  },
  diarrhea: {
    label: "😣 下痢・腹痛やさしい（5種）",
    desc: "お腹を圧迫する種目を省き、肩・背骨・太もも裏・アキレス腱ほぐし＋長い吐く息で迷走神経と腸のけいれんを鎮めます。",
    ids: ["ibs_cat_cow", "ibs_shoulder_open", "ibs_hamstring", "ibs_achilles", "ibs_butterfly"]
  }
};

const NORMAL_STRETCH_PRESETS = {
  normal_full: {
    label: "🌟 全身やわらかフル（10種）",
    desc: "首・肩・胸・体側・前屈・開脚・お尻・太もも・アキレス腱まで全身をまんべんなくほぐすフルコース（約5分30秒）。",
    ids: NORMAL_STRETCH_STEPS.map((s) => s.id)
  },
  normal_upper: {
    label: "💆 首・肩こり＆猫背（5種）",
    desc: "デスクワークやスマホ疲れで固まりやすい首・肩・胸・脇腹を集中ケアして呼吸を深くする上半身コース。",
    ids: ["std_neck_side", "std_arm_cross", "std_chest_open", "std_side_bend", "std_full_extend"]
  },
  normal_lower: {
    label: "🦵 股関節・腰＆下半身（5種）",
    desc: "座り疲れ・腰の重だるさ・脚のむくみを解消する、前屈・開脚・お尻・太もも前・アキレス腱の下半身コース。",
    ids: ["std_forward_fold", "std_straddle", "std_figure4", "std_quad_hip", "std_achilles"]
  },
  normal_relax: {
    label: "🌙 寝る前リラックス（6種）",
    desc: "1日の疲労をやさしく抜き、首・胸・股関節・お尻・足首をゆるめて深い睡眠へ導く就寝前コース。",
    ids: ["std_neck_side", "std_chest_open", "std_straddle", "std_figure4", "std_achilles", "std_full_extend"]
  }
};

function loadIbsStretchEnabledFlags() {
  try {
    const raw = safeGetStorage(IBS_STRETCH_ENABLED_KEY);
    if (raw) {
      const arr = JSON.parse(raw);
      if (Array.isArray(arr) && arr.length === IBS_STRETCH_STEPS.length) {
        return arr.map(Boolean);
      }
    }
  } catch {
    // Fallback
  }
  return Array(IBS_STRETCH_STEPS.length).fill(true);
}

function loadNormalStretchEnabledFlags() {
  try {
    const raw = safeGetStorage(NORMAL_STRETCH_ENABLED_KEY);
    if (raw) {
      const arr = JSON.parse(raw);
      if (Array.isArray(arr) && arr.length === NORMAL_STRETCH_STEPS.length) {
        return arr.map(Boolean);
      }
    }
  } catch {
    // Fallback
  }
  return Array(NORMAL_STRETCH_STEPS.length).fill(true);
}

let ibsStretchMode = safeGetStorage(IBS_STRETCH_MODE_KEY, "ibs") === "normal" ? "normal" : "ibs";
let ibsStretchPresetKey = (() => {
  const saved = safeGetStorage(IBS_STRETCH_PRESET_KEY, "full");
  return IBS_STRETCH_PRESETS[saved] ? saved : "full";
})();
let normalStretchPresetKey = (() => {
  const saved = safeGetStorage(NORMAL_STRETCH_PRESET_KEY, "normal_full");
  return NORMAL_STRETCH_PRESETS[saved] ? saved : "normal_full";
})();
let ibsStretchEnabled = loadIbsStretchEnabledFlags();
let normalStretchEnabled = loadNormalStretchEnabledFlags();
let ibsStretchCfg = loadTimerCfg(IBS_STRETCH_CFG_KEY, { secs: 30, sets: 1, rest: 5 });
ibsStretchCfg.secs = clampInt(ibsStretchCfg.secs, 15, 120, 30);
ibsStretchCfg.sets = clampInt(ibsStretchCfg.sets, 1, 3, 1);
ibsStretchCfg.rest = clampInt(ibsStretchCfg.rest, 0, 30, 5);
let ibsStretchDone = new Set();
let ibsStretchStepIdx = 0;
let ibsStretchCurrentSet = 1;
let ibsStretchIsRest = false;
let ibsStretchRemainSecs = ibsStretchCfg.secs;
let ibsStretchTimerId = null;

function getActiveStretchSteps() {
  return ibsStretchMode === "normal" ? NORMAL_STRETCH_STEPS : IBS_STRETCH_STEPS;
}

function getActiveStretchEnabled() {
  return ibsStretchMode === "normal" ? normalStretchEnabled : ibsStretchEnabled;
}

function getActiveStretchPresets() {
  return ibsStretchMode === "normal" ? NORMAL_STRETCH_PRESETS : IBS_STRETCH_PRESETS;
}

function getActiveStretchPresetKey() {
  return ibsStretchMode === "normal" ? normalStretchPresetKey : ibsStretchPresetKey;
}

function syncIbsStretchModeUI() {
  if (els.ibsStretchModeSwitch) {
    els.ibsStretchModeSwitch.querySelectorAll("[data-stretch-mode]").forEach((btn) => {
      const isAct = btn.dataset.stretchMode === ibsStretchMode;
      btn.classList.toggle("active", isAct);
      btn.setAttribute("aria-selected", String(isAct));
    });
  }
  if (els.ibsStretchPresetWrap) {
    els.ibsStretchPresetWrap.hidden = false;
  }
  if (els.ibsStretchNote) {
    els.ibsStretchNote.innerHTML = ibsStretchMode === "normal"
      ? "<strong>ねらい</strong>：毎日の疲労回復・肩こり・腰痛予防・柔軟性アップのための<strong>王道・全身ストレッチ10種</strong>（首・肩・胸・体側・前屈・開脚・お尻・太もも・アキレス腱・全身背伸び）です。<br><small>※ お風呂上がりや起床後・寝る前に、呼吸を止めず「痛気持ちいい範囲」でじっくり伸ばしましょう。</small>"
      : "<strong>ねらい</strong>：過敏性腸症候群（IBS）の<strong>ガス抜き・ぜん動調整・骨盤底リラックス・自律神経の鎮静</strong>に、<strong>肩・背骨・股関節・太もも（前/裏）・アキレス腱</strong>の全身柔軟を組み合わせた10種目メニューです。<br><small>※ 食後1〜2時間以内は避け、息を止めずに「痛気持ちいい手前」で行いましょう。</small>";
  }
}

function setIbsStretchMode(mode = "ibs") {
  const next = mode === "normal" ? "normal" : "ibs";
  if (next === ibsStretchMode) return;
  stopIbsStretchTimer();
  ibsStretchMode = next;
  safeSetStorage(IBS_STRETCH_MODE_KEY, ibsStretchMode);
  ibsStretchDone.clear();
  const first = getFirstEnabledIbsStretchIdx(0);
  ibsStretchStepIdx = first !== -1 ? first : 0;
  ibsStretchCurrentSet = 1;
  ibsStretchIsRest = false;
  ibsStretchRemainSecs = ibsStretchCfg.secs;
  syncIbsStretchModeUI();
  renderIbsStretchTimer();
  renderIbsStretchSteps();
}

function getFirstEnabledIbsStretchIdx(fromIdx = 0) {
  const steps = getActiveStretchSteps();
  const flags = getActiveStretchEnabled();
  for (let i = fromIdx; i < steps.length; i++) {
    if (flags[i]) return i;
  }
  return -1;
}

function syncIbsStretchCfgInputs() {
  if (els.ibsStretchSecsInput) els.ibsStretchSecsInput.value = String(ibsStretchCfg.secs);
  if (els.ibsStretchSetsInput) els.ibsStretchSetsInput.value = String(ibsStretchCfg.sets);
  if (els.ibsStretchRestInput) els.ibsStretchRestInput.value = String(ibsStretchCfg.rest);
}

function updateIbsStretchCfg(partial) {
  ibsStretchCfg = {
    secs: clampInt(partial.secs ?? ibsStretchCfg.secs, 15, 120, 30),
    sets: clampInt(partial.sets ?? ibsStretchCfg.sets, 1, 3, 1),
    rest: clampInt(partial.rest ?? ibsStretchCfg.rest, 0, 30, 5)
  };
  safeSetStorage(IBS_STRETCH_CFG_KEY, JSON.stringify(ibsStretchCfg));
  syncIbsStretchCfgInputs();
  if (!ibsStretchTimerId) {
    ibsStretchIsRest = false;
    ibsStretchCurrentSet = 1;
    ibsStretchRemainSecs = ibsStretchCfg.secs;
  }
  renderIbsStretchTimer();
  renderIbsStretchSteps();
}

function selectIbsStretchPreset(key) {
  const presets = getActiveStretchPresets();
  const preset = presets[key];
  if (!preset) return;
  if (ibsStretchMode === "normal") {
    normalStretchPresetKey = key;
    safeSetStorage(NORMAL_STRETCH_PRESET_KEY, key);
    normalStretchEnabled = NORMAL_STRETCH_STEPS.map((s) => preset.ids.includes(s.id));
    safeSetStorage(NORMAL_STRETCH_ENABLED_KEY, JSON.stringify(normalStretchEnabled));
  } else {
    ibsStretchPresetKey = key;
    safeSetStorage(IBS_STRETCH_PRESET_KEY, key);
    ibsStretchEnabled = IBS_STRETCH_STEPS.map((s) => preset.ids.includes(s.id));
    safeSetStorage(IBS_STRETCH_ENABLED_KEY, JSON.stringify(ibsStretchEnabled));
  }
  stopIbsStretchTimer();
  ibsStretchDone.clear();
  const first = getFirstEnabledIbsStretchIdx(0);
  ibsStretchStepIdx = first !== -1 ? first : 0;
  ibsStretchCurrentSet = 1;
  ibsStretchIsRest = false;
  ibsStretchRemainSecs = ibsStretchCfg.secs;
  renderIbsStretchTimer();
  renderIbsStretchSteps();
}

function findMatchingStretchPresetKey() {
  const steps = getActiveStretchSteps();
  const flags = getActiveStretchEnabled();
  const presets = getActiveStretchPresets();
  for (const [key, meta] of Object.entries(presets)) {
    const exactMatch = steps.every((s, idx) => Boolean(flags[idx]) === meta.ids.includes(s.id));
    if (exactMatch) return key;
  }
  return null;
}

function renderIbsStretchPresetBar() {
  const bar = els.ibsStretchPresetBar;
  if (!bar) return;
  const presets = getActiveStretchPresets();
  const matchedKey = findMatchingStretchPresetKey();
  bar.innerHTML = "";
  Object.entries(presets).forEach(([key, meta]) => {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = `tabata-preset-btn${key === matchedKey ? " active" : ""}`;
    btn.dataset.ibsPreset = key;
    btn.textContent = meta.label;
    bar.appendChild(btn);
  });
  if (els.ibsStretchPresetDesc) {
    if (matchedKey && presets[matchedKey]) {
      els.ibsStretchPresetDesc.textContent = presets[matchedKey].desc;
    } else {
      const count = getActiveStretchEnabled().filter(Boolean).length;
      els.ibsStretchPresetDesc.textContent = `カスタム選択中（${count}種を選択・上のコースボタンでいつでも一括切替できます）。`;
    }
  }
}

function renderIbsStretchIncludeChecks() {
  const wrap = els.ibsStretchIncludeChecks;
  if (!wrap) return;
  const steps = getActiveStretchSteps();
  const flags = getActiveStretchEnabled();
  wrap.innerHTML = "";
  steps.forEach((step, idx) => {
    const label = document.createElement("label");
    label.className = `tool-include-chip${flags[idx] ? " is-on" : ""}`;
    const cb = document.createElement("input");
    cb.type = "checkbox";
    cb.checked = flags[idx];
    cb.addEventListener("change", () => {
      flags[idx] = cb.checked;
      if (ibsStretchMode === "normal") {
        safeSetStorage(NORMAL_STRETCH_ENABLED_KEY, JSON.stringify(normalStretchEnabled));
      } else {
        safeSetStorage(IBS_STRETCH_ENABLED_KEY, JSON.stringify(ibsStretchEnabled));
      }
      if (!flags[ibsStretchStepIdx]) {
        const nextIdx = getFirstEnabledIbsStretchIdx(ibsStretchStepIdx + 1);
        const fallbackIdx = nextIdx !== -1 ? nextIdx : getFirstEnabledIbsStretchIdx(0);
        if (fallbackIdx === -1) {
          stopIbsStretchTimer();
        } else {
          ibsStretchStepIdx = fallbackIdx;
          ibsStretchIsRest = false;
          ibsStretchRemainSecs = ibsStretchCfg.secs;
        }
      }
      renderIbsStretchIncludeChecks();
      renderIbsStretchTimer();
      renderIbsStretchSteps();
    });
    const span = document.createElement("span");
    span.textContent = step.shortLabel;
    label.append(cb, span);
    wrap.appendChild(label);
  });
}

function renderIbsStretchTimer() {
  const steps = getActiveStretchSteps();
  const flags = getActiveStretchEnabled();
  if (!els.ibsStretchTimerDisplay) return;

  const enabledCount = flags.filter(Boolean).length;
  if (enabledCount === 0) {
    els.ibsStretchTimerDisplay.textContent = "--:--";
    if (els.ibsStretchTimerBar) els.ibsStretchTimerBar.style.width = "0%";
    if (els.ibsStretchTimerTitle) els.ibsStretchTimerTitle.textContent = "⏱️ 実施するストレッチが選択されていません";
    if (els.ibsStretchTimerMsg) els.ibsStretchTimerMsg.textContent = "上のチェックボックスから1つ以上選んでください。";
    if (els.ibsStretchTimerStartBtn) els.ibsStretchTimerStartBtn.textContent = "▶ スタート";
    if (typeof updateExerciseAnimStage === "function") {
      updateExerciseAnimStage(els.ibsStretchAnimStage, {
        animId: "rest_relax",
        state: "rest",
        badgeText: "未選択",
        captionText: "実施したいストレッチをチェックすると動きが表示されます"
      });
    }
    return;
  }
  if (!flags[ibsStretchStepIdx]) {
    const first = getFirstEnabledIbsStretchIdx(0);
    if (first !== -1) {
      ibsStretchStepIdx = first;
      ibsStretchRemainSecs = ibsStretchCfg.secs;
    }
  }
  const step = steps[ibsStretchStepIdx] || steps[0];
  const totalSecs = ibsStretchIsRest ? Math.max(1, ibsStretchCfg.rest) : ibsStretchCfg.secs;
  const setSuffix = ibsStretchCfg.sets > 1 ? `（${ibsStretchCurrentSet}/${ibsStretchCfg.sets}セット）` : "";
  els.ibsStretchTimerDisplay.textContent = formatTimerClock(ibsStretchRemainSecs);
  if (els.ibsStretchTimerBar) {
    els.ibsStretchTimerBar.style.width = `${Math.round((ibsStretchRemainSecs / totalSecs) * 100)}%`;
  }
  if (els.ibsStretchTimerTitle) {
    els.ibsStretchTimerTitle.textContent = ibsStretchIsRest
      ? `🌿 ひと呼吸・次のストレッチへ...${setSuffix}`
      : `⏱️ ${step.title}${setSuffix}`;
  }
  if (els.ibsStretchTimerMsg) {
    if (ibsStretchIsRest) {
      const nextIdx = getFirstEnabledIbsStretchIdx(ibsStretchStepIdx + 1);
      const nextStep = nextIdx !== -1
        ? steps[nextIdx]
        : (ibsStretchCurrentSet < ibsStretchCfg.sets ? steps[getFirstEnabledIbsStretchIdx(0)] : null);
      els.ibsStretchTimerMsg.textContent = nextStep ? `つぎ：${nextStep.title}` : "まもなく完了です";
    } else if (ibsStretchTimerId) {
      const halfway = Math.floor(ibsStretchCfg.secs / 2);
      const isSecondHalf = Boolean(step.bilateral) && ibsStretchCfg.secs >= 20 && ibsStretchRemainSecs <= halfway;
      els.ibsStretchTimerMsg.textContent = isSecondHalf
        ? `🔄 折り返し！反対側へ交代してじっくり伸ばしましょう（残り${ibsStretchRemainSecs}秒）`
        : step.cue;
    } else {
      const totalSteps = enabledCount * ibsStretchCfg.sets;
      const estSecs = totalSteps * ibsStretchCfg.secs + Math.max(0, totalSteps - 1) * ibsStretchCfg.rest;
      const setsText = ibsStretchCfg.sets > 1 ? ` × ${ibsStretchCfg.sets}セット` : "";
      els.ibsStretchTimerMsg.textContent = `選択中の ${enabledCount}種（各${ibsStretchCfg.secs}秒${setsText}・合計約${formatTimerClock(estSecs)}）をチャイムで案内します。`;
    }
  }
  if (els.ibsStretchTimerStartBtn) {
    els.ibsStretchTimerStartBtn.textContent = ibsStretchTimerId ? "⏸ 一時停止" : "▶ スタート";
  }
  if (typeof updateExerciseAnimStage === "function") {
    const isCompleted = !ibsStretchTimerId && ibsStretchRemainSecs === 0;
    updateExerciseAnimStage(els.ibsStretchAnimStage, {
      animId: ibsStretchIsRest || isCompleted ? "rest_relax" : (step.animId || step.id),
      state: ibsStretchIsRest ? "rest" : (ibsStretchTimerId ? "playing" : (isCompleted ? "done" : "preview")),
      badgeText: ibsStretchIsRest ? "🌿 休憩中" : (ibsStretchTimerId ? "● 実行中" : (isCompleted ? "✨ 完了" : "▶ 動きプレビュー")),
      captionText: ibsStretchIsRest ? "ゆったり呼吸して次の種目へ準備しましょう" : step.cue
    });
  }
}

function stopIbsStretchTimer() {
  if (ibsStretchTimerId) {
    clearInterval(ibsStretchTimerId);
    ibsStretchTimerId = null;
  }
  renderIbsStretchTimer();
  renderIbsStretchSteps();
}

function resetIbsStretchTimer() {
  stopIbsStretchTimer();
  const first = getFirstEnabledIbsStretchIdx(0);
  ibsStretchStepIdx = first !== -1 ? first : 0;
  ibsStretchCurrentSet = 1;
  ibsStretchIsRest = false;
  ibsStretchRemainSecs = ibsStretchCfg.secs;
  renderIbsStretchTimer();
  renderIbsStretchSteps();
}

function nextIbsStretchStep() {
  const first = getFirstEnabledIbsStretchIdx(0);
  if (first === -1) {
    showToast("実施するストレッチを1つ以上チェックしてください");
    return;
  }
  const wasRunning = Boolean(ibsStretchTimerId);
  ibsStretchIsRest = false;
  const nextIdx = getFirstEnabledIbsStretchIdx(ibsStretchStepIdx + 1);
  if (nextIdx !== -1) {
    ibsStretchStepIdx = nextIdx;
    ibsStretchRemainSecs = ibsStretchCfg.secs;
  } else if (ibsStretchCurrentSet < ibsStretchCfg.sets) {
    ibsStretchCurrentSet += 1;
    ibsStretchStepIdx = first;
    ibsStretchRemainSecs = ibsStretchCfg.secs;
  } else {
    ibsStretchCurrentSet = 1;
    ibsStretchStepIdx = first;
    ibsStretchRemainSecs = ibsStretchCfg.secs;
    if (wasRunning) stopIbsStretchTimer();
  }
  renderIbsStretchTimer();
  renderIbsStretchSteps();
}

function toggleIbsStretchTimer() {
  if (ibsStretchTimerId) {
    stopIbsStretchTimer();
    return;
  }
  if (typeof unlockAudioCtx === "function") unlockAudioCtx();
  const first = getFirstEnabledIbsStretchIdx(0);
  if (first === -1) {
    showToast("実施するストレッチを1つ以上チェックしてください");
    return;
  }
  if (ibsStretchRemainSecs <= 0) {
    ibsStretchDone.clear();
  }
  if (!getActiveStretchEnabled()[ibsStretchStepIdx] || ibsStretchRemainSecs <= 0) {
    ibsStretchStepIdx = first;
    ibsStretchCurrentSet = 1;
    ibsStretchIsRest = false;
    ibsStretchRemainSecs = ibsStretchCfg.secs;
  }
  ibsStretchTimerId = setInterval(() => {
    const steps = getActiveStretchSteps();
    const flags = getActiveStretchEnabled();
    const modeLabel = ibsStretchMode === "normal" ? "通常ストレッチ" : "IBS＆全身ストレッチ";
    ibsStretchRemainSecs -= 1;
    if (!ibsStretchIsRest && ibsStretchRemainSecs > 0) {
      const curStep = steps[ibsStretchStepIdx];
      const halfway = Math.floor(ibsStretchCfg.secs / 2);
      if (curStep && curStep.bilateral && ibsStretchCfg.secs >= 20 && ibsStretchRemainSecs === halfway) {
        if (typeof playTabataTone === "function") playTabataTone("tick");
      }
    }
    if (ibsStretchRemainSecs <= 0) {
      if (ibsStretchIsRest) {
        const nextIdx = getFirstEnabledIbsStretchIdx(ibsStretchStepIdx + 1);
        if (nextIdx !== -1) {
          ibsStretchStepIdx = nextIdx;
        } else if (ibsStretchCurrentSet < ibsStretchCfg.sets) {
          ibsStretchCurrentSet += 1;
          ibsStretchDone.clear();
          ibsStretchStepIdx = getFirstEnabledIbsStretchIdx(0);
        } else {
          stopIbsStretchTimer();
          return;
        }
        ibsStretchIsRest = false;
        ibsStretchRemainSecs = ibsStretchCfg.secs;
      } else {
        const curStep = steps[ibsStretchStepIdx];
        ibsStretchDone.add(curStep.id);
        playGentleChime();
        const nextIdx = getFirstEnabledIbsStretchIdx(ibsStretchStepIdx + 1);
        const hasMore = nextIdx !== -1 || ibsStretchCurrentSet < ibsStretchCfg.sets;
        if (!hasMore) {
          stopIbsStretchTimer();
          ibsStretchRemainSecs = 0;
          const enabledCount = flags.filter(Boolean).length;
          if (els.ibsStretchTimerTitle) els.ibsStretchTimerTitle.textContent = `✨ ${modeLabel}（${enabledCount}種）完了！`;
          if (els.ibsStretchTimerMsg) els.ibsStretchTimerMsg.textContent = "お疲れさまでした！全身がやわらかくほぐれました。";
          renderIbsStretchSteps();
          showToast(`${modeLabel}（${enabledCount}種）完了！全身がほぐれました🌿✨`);
          return;
        }
        if (ibsStretchCfg.rest > 0) {
          ibsStretchIsRest = true;
          ibsStretchRemainSecs = ibsStretchCfg.rest;
        } else {
          if (nextIdx !== -1) {
            ibsStretchStepIdx = nextIdx;
          } else {
            ibsStretchCurrentSet += 1;
            ibsStretchDone.clear();
            ibsStretchStepIdx = getFirstEnabledIbsStretchIdx(0);
          }
          ibsStretchRemainSecs = ibsStretchCfg.secs;
        }
      }
      renderIbsStretchSteps();
    }
    renderIbsStretchTimer();
  }, 1000);
  renderIbsStretchTimer();
  renderIbsStretchSteps();
}

function renderIbsStretchSteps() {
  renderIbsStretchPresetBar();
  renderIbsStretchIncludeChecks();
  const list = els.ibsStretchStepList;
  if (!list) return;
  const steps = getActiveStretchSteps();
  const flags = getActiveStretchEnabled();
  const modeLabel = ibsStretchMode === "normal" ? "通常ストレッチ" : "IBS＆全身ストレッチ";
  list.innerHTML = "";
  const enabledSteps = steps.filter((_, i) => flags[i]);
  const doneCount = enabledSteps.filter((s) => ibsStretchDone.has(s.id)).length;
  if (els.ibsStretchProgressText) {
    els.ibsStretchProgressText.textContent = enabledSteps.length > 0
      ? `${modeLabel}進捗：${doneCount} / ${enabledSteps.length}${doneCount === enabledSteps.length ? " ✨完了!" : ""}`
      : `${modeLabel}進捗：実施項目なし`;
  }

  steps.forEach((step, idx) => {
    const isEnabled = flags[idx];
    const isDone = isEnabled && ibsStretchDone.has(step.id);
    const isCurrent = isEnabled && Boolean(ibsStretchTimerId) && !ibsStretchIsRest && idx === ibsStretchStepIdx;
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
            ${isEnabled ? `<span role="button" tabindex="0" class="posture-preview-btn${idx === ibsStretchStepIdx ? " is-active" : ""}" data-preview-ibs="${idx}" title="このストレッチの動きをプレビュー">${idx === ibsStretchStepIdx ? "▶ 表示中" : "🎬 動き"}</span>` : ""}
            <span class="posture-step-tag">${isEnabled ? escapeHtml(step.tag) : "省略中"}</span>
            <span class="posture-step-meta">${ibsStretchCfg.secs}秒</span>
          </div>
        </div>
        <p>${escapeHtml(step.desc)}</p>
      </div>
    `;
    const prevBtn = card.querySelector("[data-preview-ibs]");
    if (prevBtn) {
      const triggerPreview = (e) => {
        e.stopPropagation();
        if (!isEnabled) return;
        stopIbsStretchTimer();
        ibsStretchStepIdx = idx;
        ibsStretchIsRest = false;
        ibsStretchRemainSecs = ibsStretchCfg.secs;
        renderIbsStretchTimer();
        renderIbsStretchSteps();
        els.ibsStretchAnimStage?.scrollIntoView({ behavior: "smooth", block: "nearest" });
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
      if (ibsStretchDone.has(step.id)) {
        ibsStretchDone.delete(step.id);
      } else {
        ibsStretchDone.add(step.id);
      }
      renderIbsStretchSteps();
      const nowEnabled = steps.filter((_, i) => flags[i]);
      if (nowEnabled.length > 0 && nowEnabled.every((s) => ibsStretchDone.has(s.id))) {
        playGentleChime();
        showToast(`${modeLabel}（${nowEnabled.length}種）完了！全身がほぐれました🌿✨`);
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

// --- Interactive Seat Cushion Advisor (Pelvic Floor + Posture + Study) ---
const CUSHION_CATALOG = {
  u_cutout: {
    name: "U字カットアウト／中央スリット型クッション",
    tag: "骨盤底・うっ血対策の最有力",
    iconSvg: `<svg viewBox="0 0 64 44" class="ps-cushion-svg" aria-hidden="true"><path d="M 10 8 Q 32 4 54 8 Q 58 22 54 36 L 40 36 L 40 24 Q 32 18 24 24 L 24 36 L 10 36 Q 6 22 10 8 Z" class="psc-shape-fill" /><text x="32" y="34" text-anchor="middle" class="psc-mini-txt">U字</text></svg>`,
    why: "後方がU字に開いているため、尾てい骨〜肛門・会陰部が座面に直接当たらず、骨盤底筋と陰部神経への圧迫・うっ血を大幅に軽減します。",
    points: [
      "沈み込みすぎない「高反発ウレタン」または「高反発＋ゲル二層」を選ぶ",
      "左右の坐骨がしっかり乗る幅（40cm前後）があるものを選ぶ",
      "椅子が高くなりすぎる場合は足台（フットレスト）を併用して膝90°を保つ"
    ]
  },
  wedge_tilt: {
    name: "前下がりウェッジ（傾斜5〜8°）＋中央スリット型",
    tag: "勉強・ノート記入＆猫背対策◎",
    iconSvg: `<svg viewBox="0 0 64 44" class="ps-cushion-svg" aria-hidden="true"><path d="M 8 34 L 56 34 L 56 26 L 8 14 Z" class="psc-shape-fill" /><text x="32" y="12" text-anchor="middle" class="psc-mini-txt">前傾斜5〜8°</text></svg>`,
    why: "座面が前方にゆるやかに傾くことで、意識しなくても自然に骨盤が立ち（オープンヒップ）、股関節からの軽い前傾が取りやすくなります。腹腔の折り畳みも防げます。",
    points: [
      "傾斜がきつすぎると前へ滑りやすいので、滑り止め付き・傾斜5〜8°が目安",
      "勉強時は「傾斜ボード（書見台）」と組み合わせると首への負担が激減",
      "足裏がしっかり床（または足台）に着く高さに調整して使う"
    ]
  },
  pelvic_hold: {
    name: "立体骨盤ホールド型（坐骨サポート・硬め）",
    tag: "仙骨座り・ストレートネック矯正◎",
    iconSvg: `<svg viewBox="0 0 64 44" class="ps-cushion-svg" aria-hidden="true"><path d="M 8 14 Q 16 32 32 30 Q 48 32 56 14 L 54 36 L 10 36 Z" class="psc-shape-fill" /><circle cx="22" cy="24" r="4" class="psc-dot" /><circle cx="42" cy="24" r="4" class="psc-dot" /></svg>`,
    why: "左右の坐骨を立体的に包み込み、骨盤が後ろへ倒れる（仙骨座り）のを物理的に防ぎます。土台が安定するため、耳・肩・骨盤の一直線を保ちやすくなります。",
    points: [
      "腰の後ろを軽く支える形状で、深く腰掛けても背中が丸まりにくい",
      "足を組むクセがある方の重心矯正にも相性が良い",
      "お尻の底に痛みがある日はU字カットアウト型を優先する"
    ]
  },
  gel_honeycomb: {
    name: "体圧分散ハニカム／ゲルクッション（薄型〜標準）",
    tag: "硬い椅子・長時間着座の底付き防止",
    iconSvg: `<svg viewBox="0 0 64 44" class="ps-cushion-svg" aria-hidden="true"><rect x="8" y="10" width="48" height="24" rx="6" class="psc-shape-fill" /><path d="M 18 10 L 18 34 M 32 10 L 32 34 M 46 10 L 46 34 M 8 22 L 56 22" class="psc-grid" /></svg>`,
    why: "硬い木製・樹脂製の椅子で起きる「坐骨・骨盤底への一点圧迫」を面で分散します。通気性が良く蒸れにくいのもメリットです。",
    points: [
      "薄すぎると底付きするため、厚み3〜4cm以上の高密度タイプが安心",
      "カバー裏に滑り止めがあると仙骨座りへのズレを防げる",
      "自宅ではU字カットアウト型と使い分けるとさらに快適"
    ]
  },
  floor_seiza: {
    name: "高反発サポート座布団（厚み10〜15cm）／正座椅子",
    tag: "床座り専用・骨盤立て＆圧迫回避",
    iconSvg: `<svg viewBox="0 0 64 44" class="ps-cushion-svg" aria-hidden="true"><rect x="10" y="12" width="44" height="22" rx="7" class="psc-shape-fill" /><line x1="6" y1="36" x2="58" y2="36" class="psc-grid" /><text x="32" y="26" text-anchor="middle" class="psc-mini-txt">厚10-15cm</text></svg>`,
    why: "床に直接あぐらや横座りをすると骨盤底が床に強く押し付けられます。お尻の下に十分な高さを作って骨盤を立てることで、股関節と骨盤底の負担を減らします。",
    points: [
      "床座りでは「あぐら・横座り・ぺたんこ座り」を避け、短時間の正座を基本にする",
      "どうしてもあぐらになる時は、お尻の後ろ半分に高反発クッションを敷いて骨盤を立てる",
      "床座りは冷えやすいため、30分ごとに立ち上がって血流を戻す"
    ]
  },
  deodorant_combo: {
    name: "U字カットアウト型 ＋ 活性炭消臭・消音カバー（お守り併用）",
    tag: "腹圧軽減＋予期不安の安心ケア",
    iconSvg: `<svg viewBox="0 0 64 44" class="ps-cushion-svg" aria-hidden="true"><path d="M 10 8 Q 32 4 54 8 Q 58 22 54 36 L 40 36 L 40 24 Q 32 18 24 24 L 24 36 L 10 36 Q 6 22 10 8 Z" class="psc-shape-fill" /><text x="32" y="18" text-anchor="middle" class="psc-mini-txt">消臭◎</text></svg>`,
    why: "物理的な骨盤底圧迫と腹圧をU字／前傾形状で減らしつつ、活性炭入りカバーや消臭インナーを「お守り」にすることで予期不安が下がり、結果的に緊張性のガスが落ち着きやすくなります。",
    points: [
      "まずは家の椅子でU字／前傾クッションを使い、骨盤底の疲労を毎日リセット",
      "ウエストを締め付けない服装＋食後5分歩行をセットにすると効果的",
      "持ち運べる薄型タイプは静かな環境での安心材料にもなる"
    ]
  }
};

let activeCushionGoal = "pelvic";
let activeCushionPlace = "home_chair";

function getCushionRecommendation(goal, place) {
  if (place === "floor") {
    return {
      best: CUSHION_CATALOG.floor_seiza,
      sub: goal === "pelvic" ? CUSHION_CATALOG.u_cutout : CUSHION_CATALOG.wedge_tilt,
      avoid: "⚠️ 床で避けたいもの：薄い座布団1枚だけでのあぐら・横座り・ぺたんこ座り（お尻と骨盤底が床に直接圧迫され、うっ血と猫背を招きます）。"
    };
  }
  if (place === "hard_chair") {
    if (goal === "pelvic") {
      return {
        best: CUSHION_CATALOG.u_cutout,
        sub: CUSHION_CATALOG.gel_honeycomb,
        avoid: "⚠️ 避けたいもの：普通の丸いドーナツ型（円座）や柔らかすぎる低反発（穴の縁に組織が挟まってうっ血したり、底付きして骨盤が後ろに倒れたりします）。"
      };
    }
    if (goal === "gas") {
      return {
        best: CUSHION_CATALOG.deodorant_combo,
        sub: CUSHION_CATALOG.gel_honeycomb,
        avoid: "⚠️ 避けたいもの：底付きする薄いクッションや丸穴円座（硬い座面での陰部神経圧迫と仙骨座りを防ぎきれません）。"
      };
    }
    return {
      best: CUSHION_CATALOG.gel_honeycomb,
      sub: goal === "study" ? CUSHION_CATALOG.wedge_tilt : CUSHION_CATALOG.pelvic_hold,
      avoid: "⚠️ 避けたいもの：滑りやすいカバーや柔らかすぎる低反発クッション（お尻が前に滑って仙骨座りになりやすいです）。"
    };
  }
  // home_chair
  if (goal === "study") {
    return {
      best: CUSHION_CATALOG.wedge_tilt,
      sub: CUSHION_CATALOG.u_cutout,
      avoid: "⚠️ 避けたいもの：深く沈み込むソファ調クッション（骨盤が後ろに倒れて猫背・腹腔圧迫・首の前傾が強まります）。"
    };
  }
  if (goal === "posture") {
    return {
      best: CUSHION_CATALOG.pelvic_hold,
      sub: CUSHION_CATALOG.wedge_tilt,
      avoid: "⚠️ 避けたいもの：柔らかすぎる低反発クッション（坐骨が支えられず、時間とともに仙骨座りへ崩れます）。"
    };
  }
  if (goal === "gas") {
    return {
      best: CUSHION_CATALOG.deodorant_combo,
      sub: CUSHION_CATALOG.wedge_tilt,
      avoid: "⚠️ 避けたいもの：普通の丸いドーナツ型（円座）。穴の縁が圧迫やうっ血を強めることがあるため、後ろが開いたU字型・スリット型を優先しましょう。"
    };
  }
  // default: home_chair + pelvic
  return {
    best: CUSHION_CATALOG.u_cutout,
    sub: CUSHION_CATALOG.wedge_tilt,
    avoid: "⚠️ 避けたいもの：普通の丸いドーナツ型（円座）と柔らかすぎる低反発。丸穴は縁の圧迫でかえってうっ血することがあるため、後ろが開いたU字型・中央スリット型が安心です。"
  };
}

function renderCushionAdvisor() {
  const wrap = document.getElementById("psCushionResult");
  if (!wrap) return;
  document.querySelectorAll("[data-cgoal]").forEach((btn) => {
    btn.classList.toggle("active", btn.dataset.cgoal === activeCushionGoal);
  });
  document.querySelectorAll("[data-cplace]").forEach((btn) => {
    btn.classList.toggle("active", btn.dataset.cplace === activeCushionPlace);
  });

  const rec = getCushionRecommendation(activeCushionGoal, activeCushionPlace);
  wrap.innerHTML = `
    <div class="ps-cushion-rec-grid">
      <div class="ps-cushion-rec-card is-best">
        <div class="ps-cushion-head">
          <div>
            <span class="snack-scene-badge is-best">◎ いちばんおすすめ</span>
            <h4>${escapeHtml(rec.best.name)}</h4>
            <span class="ps-cushion-tag">${escapeHtml(rec.best.tag)}</span>
          </div>
          ${rec.best.iconSvg || ""}
        </div>
        <p>${escapeHtml(rec.best.why)}</p>
        <ul class="ps-cushion-points">
          ${rec.best.points.map((pt) => `<li>${escapeHtml(pt)}</li>`).join("")}
        </ul>
      </div>
      <div class="ps-cushion-rec-card is-sub">
        <div class="ps-cushion-head">
          <div>
            <span class="snack-scene-badge is-sub">○ 次点・併用候補</span>
            <h4>${escapeHtml(rec.sub.name)}</h4>
            <span class="ps-cushion-tag">${escapeHtml(rec.sub.tag)}</span>
          </div>
          ${rec.sub.iconSvg || ""}
        </div>
        <p>${escapeHtml(rec.sub.why)}</p>
        <div class="ps-cushion-avoid">${escapeHtml(rec.avoid)}</div>
      </div>
    </div>
    <div class="roadmap-actions" style="margin-top:10px;">
      <button type="button" class="btn btn-soft btn-xs" id="psCushionMarkActionBtn">✅ 今日の着席対策「家のクッション・足台を使った」を記録</button>
      <button type="button" class="btn btn-ghost btn-xs" data-ps-jump-tool="pelvic">🦵 骨盤底・股関節ストレッチを開く</button>
    </div>
  `;

  const markBtn = document.getElementById("psCushionMarkActionBtn");
  if (markBtn) {
    markBtn.addEventListener("click", () => {
      const day = getDayData();
      if (!Array.isArray(day.sittingActions)) day.sittingActions = [];
      if (!day.sittingActions.includes("cushion_foot")) day.sittingActions.push("cushion_foot");
      day.habits.sit_break = true;
      saveStore();
      renderSittingActions();
      renderHabits();
      renderBarometerAndScore();
      renderCalendar();
      renderBalanceAndAdvice();
      renderNowBanner();
      showToast("着席対策「家のクッション・足台を使った」を記録しました🛋️");
    });
  }
}

// --- Real-Time Posture Mastery Simulator (4-Axis SVG + 4-Stage Interactive Challenge) ---
const POSTURE_MASTER_KEY = "totonou_time_posture_master";

const PS_POSTURE_PRESETS = {
  ideal:      { scene: "monitor", neck: 0,  pelvis: 0,  screen: 100, foot: "flat",     dist: "just" },
  laptop:     { scene: "monitor", neck: 30, pelvis: 45, screen: 30,  foot: "dangling", dist: "far" },
  study_good: { scene: "study",   neck: 15, pelvis: 10, screen: 90,  foot: "flat",     dist: "just" },
  study_bad:  { scene: "study",   neck: 50, pelvis: 85, screen: 10,  foot: "crossed",  dist: "far" },
  slouch:     { scene: "monitor", neck: 45, pelvis: 85, screen: 20,  foot: "crossed",  dist: "far" }
};

const PS_MASTER_STAGES = [
  {
    id: "desk_basic",
    short: "Stage 1",
    scene: "monitor",
    title: "Stage 1：デスクワークの基本「坐骨座り＆椅子の引き方」をマスター",
    scenario: "椅子が机から遠く、浅座り＋低い画面＋かかと浮きの状態です。5つの操作で理想の配列（100点）へ整えてみましょう。",
    initial: { scene: "monitor", pelvis: 60, neck: 25, screen: 30, foot: "dangling", dist: "far" },
    successMsg: "🎉 Stage 1 クリア！お腹と机の間を「こぶし1個分」まで引き、坐骨で座ると上半身がラクに安定します。"
  },
  {
    id: "laptop_neck",
    short: "Stage 2",
    scene: "monitor",
    title: "Stage 2：ノートPC・スマホ首（ストレートネック）を矯正",
    scenario: "低い画面を45°見下ろし、椅子も遠いため首に約22kgもの負荷がかかっています。距離・視線・首角度を戻しましょう。",
    initial: { scene: "monitor", pelvis: 50, neck: 45, screen: 10, foot: "flat", dist: "far" },
    successMsg: "🎉 Stage 2 クリア！画面上端を目線へ上げ、椅子をこぶし1個分まで引くと首の負荷が約5kgまで下がります。"
  },
  {
    id: "pelvic_care",
    short: "Stage 3",
    scene: "monitor",
    title: "Stage 3：骨盤底のうっ血を防ぐ座り方をマスター",
    scenario: "仙骨座り＋足組みで、骨盤底（肛門周囲）に圧迫とうっ血が集中しています。均等支持の座り方へ修正しましょう。",
    initial: { scene: "monitor", pelvis: 85, neck: 20, screen: 60, foot: "crossed", dist: "far" },
    successMsg: "🎉 Stage 3 クリア！足を組まず左右の坐骨に均等に体重を乗せることで、骨盤底の血流が守られます。"
  },
  {
    id: "ibs_after_meal",
    short: "Stage 4",
    scene: "monitor",
    title: "Stage 4：食後・IBSの張りを防ぐ「お腹を圧迫しない座り方」",
    scenario: "椅子を机に詰めすぎてお腹が机の縁に当たり、さらに猫背＋足組みで腹圧が上がっています。こぶし1個分のゆとりを作りましょう！",
    initial: { scene: "monitor", pelvis: 80, neck: 35, screen: 30, foot: "crossed", dist: "close" },
    successMsg: "🎉 Stage 4 クリア！お腹と机の間にこぶし1個分のゆとりを保ち、横隔膜を解放すると食後の張りを防げます。"
  },
  {
    id: "study_note",
    short: "Stage 5",
    scene: "study",
    title: "Stage 5：勉強・ノート記入の理想姿勢をマスター",
    scenario: "椅子が遠く平置きノートを首50°で覗き込み、猫背＋足組みで書き込んでいます。椅子を引いて書見台・傾斜を活用しましょう。",
    initial: { scene: "study", pelvis: 85, neck: 50, screen: 10, foot: "crossed", dist: "far" },
    successMsg: "🏅 Stage 5 クリア！椅子をこぶし1個分まで引き、ノートに傾斜をつけて両前腕を机へ預けると首とお腹の負担が激減します。"
  }
];

function loadMasteredStages() {
  try {
    const raw = safeGetStorage(POSTURE_MASTER_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) return new Set(parsed);
    }
  } catch {
    // ignore
  }
  return new Set();
}

const psMasteredStages = loadMasteredStages();
let psSimMode = "challenge"; // "challenge" | "free"
let psSimScene = "monitor";  // "monitor" | "study"
let psActiveStageIdx = 0;
let psFootState = "flat"; // "crossed" | "dangling" | "flat"
let psDistState = "just"; // "far" | "just" | "close"
let psStageJustCleared = false;

function calcNeckLoadKg(deg) {
  const pts = [
    [0, 5.0],
    [15, 12.0],
    [30, 18.0],
    [45, 22.0],
    [60, 27.0]
  ];
  const d = Math.max(0, Math.min(60, Number(deg) || 0));
  for (let i = 0; i < pts.length - 1; i++) {
    const [d0, w0] = pts[i];
    const [d1, w1] = pts[i + 1];
    if (d <= d1) {
      const ratio = (d - d0) / (d1 - d0);
      return Number((w0 + (w1 - w0) * ratio).toFixed(1));
    }
  }
  return 27.0;
}

function getNeckLoadAnalogy(kg) {
  if (kg <= 7) return "ボーリング球 約1個分（標準）";
  if (kg <= 14) return "ボーリング球 約2個分";
  if (kg <= 19) return "幼児1人分ほど";
  if (kg <= 23) return "小学1年生1人分ほど";
  return "小学2〜3年生1人分ほど（高負荷）";
}

function getScreenLabel(val, scene = "monitor") {
  if (scene === "study") {
    if (val >= 70) return "傾斜15〜20°・距離◎";
    if (val >= 40) return "やや傾斜あり";
    return "平置き・近すぎ";
  }
  if (val >= 80) return "目線と同じ（画面上端◎）";
  if (val >= 50) return "やや低め";
  return "低い（見下ろし姿勢）";
}

function getFootLabel(foot, scene = "monitor") {
  if (foot === "flat") return scene === "study" ? "両足90°＋前腕を机へ◎" : "両足裏全面・90°◎";
  if (foot === "dangling") return "かかと浮き（不安定）";
  return scene === "study" ? "足組み・片肘つき" : "足組み（骨盤ゆがみ）";
}

function getDistLabel(dist) {
  if (dist === "just") return "こぶし1個分◎（約8〜10cm）";
  if (dist === "close") return "近すぎ（お腹が机に圧迫）";
  return "遠すぎ（引き不足で猫背誘発）";
}

function applyPostureSimValues({ scene, pelvis, neck, screen, foot, dist }) {
  if (scene) psSimScene = scene === "study" ? "study" : "monitor";
  const pelvisRange = document.getElementById("postureSimPelvisRange");
  const neckRange = document.getElementById("postureSimNeckRange");
  const screenRange = document.getElementById("postureSimScreenRange");
  if (pelvisRange) pelvisRange.value = String(pelvis);
  if (neckRange) neckRange.value = String(neck);
  if (screenRange) screenRange.value = String(screen);
  psFootState = foot || "flat";
  psDistState = dist || "just";
}

function setPsSimScene(scene) {
  psSimScene = scene === "study" ? "study" : "monitor";
  if (psSimMode === "challenge") {
    const targetIdx = psSimScene === "study"
      ? PS_MASTER_STAGES.findIndex((s) => s.scene === "study")
      : (PS_MASTER_STAGES[psActiveStageIdx]?.scene === "study" ? 0 : psActiveStageIdx);
    if (targetIdx !== -1 && targetIdx !== psActiveStageIdx) {
      loadPsMasterStage(targetIdx);
      return;
    }
  } else {
    applyPostureSimValues(psSimScene === "study" ? PS_POSTURE_PRESETS.study_good : PS_POSTURE_PRESETS.ideal);
  }
  renderLivePostureSimulator();
}

function loadPsMasterStage(idx) {
  psActiveStageIdx = Math.max(0, Math.min(PS_MASTER_STAGES.length - 1, idx));
  psStageJustCleared = false;
  applyPostureSimValues(PS_MASTER_STAGES[psActiveStageIdx].initial);
  renderLivePostureSimulator();
}

function setPsSimMode(mode) {
  psSimMode = mode === "free" ? "free" : "challenge";
  document.querySelectorAll("[data-pssimmode]").forEach((btn) => {
    btn.classList.toggle("active", btn.dataset.pssimmode === psSimMode);
  });
  const banner = document.getElementById("psChallengeBanner");
  const presetRow = document.getElementById("psFreePresetRow");
  if (banner) banner.hidden = psSimMode !== "challenge";
  if (presetRow) presetRow.hidden = psSimMode !== "free";
  if (psSimMode === "challenge") {
    const firstUnmastered = PS_MASTER_STAGES.findIndex((st) => !psMasteredStages.has(st.id));
    loadPsMasterStage(firstUnmastered !== -1 ? firstUnmastered : psActiveStageIdx);
  } else {
    renderLivePostureSimulator();
  }
}

function evaluatePostureMastery(neckDeg, pelvisPct, screenPct, foot, scene = "monitor", dist = "just") {
  const isStudy = scene === "study";
  const condPelvis = pelvisPct <= 15;
  const condNeck = isStudy ? neckDeg <= 20 : neckDeg <= 10;
  const condScreen = isStudy ? screenPct >= 70 : screenPct >= 80;
  const condFoot = foot === "flat";
  const condDist = dist === "just";

  const pelvisScore = Math.max(0, Math.round(20 * (1 - pelvisPct / 100)));
  const neckEff = isStudy ? Math.max(0, neckDeg - 15) : neckDeg;
  const neckScore = Math.max(0, Math.round(20 * (1 - neckEff / (60 - (isStudy ? 15 : 0)))));
  const screenScore = Math.max(0, Math.round(20 * (screenPct / 100)));
  const footScore = foot === "flat" ? 20 : (foot === "dangling" ? 8 : 0);
  const distScore = dist === "just" ? 20 : 5;

  const allPassed = condPelvis && condNeck && condScreen && condFoot && condDist;
  const score = allPassed ? 100 : Math.min(96, pelvisScore + neckScore + screenScore + footScore + distScore);

  const distCheck = {
    ok: condDist,
    label: "椅子の引き方：お腹と机の間を「こぶし1個分」にする",
    hint: dist === "close"
      ? "⑤椅子の引き方が近すぎてお腹が机に当たっています。「こぶし1個分◎」へ少し引きましょう"
      : "⑤椅子が机から遠く猫背になりやすい状態です。「こぶし1個分◎」までしっかり引き寄せましょう"
  };

  return {
    score,
    allPassed,
    checks: isStudy
      ? [
          { ok: condPelvis, label: "坐骨で骨盤を立てて股関節から軽く前傾（後傾15%以下）", hint: "①骨盤の後傾スライダーを左（0〜15%）へ戻し、腰を丸めず股関節から前傾しましょう" },
          { ok: condNeck,   label: "首の折り曲げを20°以内に抑える（目線でノートを追う）", hint: "②首の前傾角度を20°以下へ戻し、首だけで覗き込まないようにしましょう" },
          { ok: condScreen, label: "ノート傾斜15〜20°（書見台・傾斜板）＆距離30〜40cm", hint: "③ノート傾斜・距離を右（70〜100%）へ上げて視線角度を浅くしましょう" },
          { ok: condFoot,   label: "両足裏90°接地＋両前腕を机へ預ける（足組み解除）",   hint: "④足裏・脚の姿勢を「両足90°◎」にして体幹を安定させましょう" },
          distCheck
        ]
      : [
          { ok: condPelvis, label: "坐骨で骨盤を立てる（後傾15%以下）",                   hint: "①骨盤の後傾スライダーを左（0〜15%）へ戻しましょう" },
          { ok: condNeck,   label: "耳を肩の真上へ（首前傾10°以下）",                     hint: "②首の前傾角度を左（0〜10°）へ引き戻しましょう" },
          { ok: condScreen, label: "画面上端を目線の高さへ（80%以上）",                   hint: "③画面の高さを右（80〜100%）へ上げて視線を水平にしましょう" },
          { ok: condFoot,   label: "両足裏を床・足台へ接地（足組み解除）",                hint: "④足裏・脚の姿勢を「両足90°◎」に切り替えましょう" },
          distCheck
        ]
  };
}

function buildLivePostureSvg(neckDeg, pelvisPct, screenPct, foot, scene = "monitor", dist = "just") {
  const isStudy = scene === "study";
  const p = Math.max(0, Math.min(100, pelvisPct)) / 100;
  const s = Math.max(0, Math.min(100, screenPct)) / 100;
  const lerp = (a, b, t) => a + (b - a) * t;

  // Clean 264x178 coordinate space:
  // Top HUD strip: y=0..24 | Main scene: y=26..152 | Bottom HUD strip: y=156..176
  // Desk edge fixed at x=150 so distance bracket between belly and desk is crystal clear.
  const deskEdgeX = 150;
  const dx = dist === "far" ? -16 : (dist === "close" ? 16 : 0);

  const hipX = lerp(98, 108, p) + dx;
  const hipY = lerp(110, 114, p);
  const midX = (isStudy ? lerp(106, 84, p) : lerp(104, 82, p)) + dx;
  const midY = lerp(88, 92, p);
  const shX = (isStudy ? lerp(111, 116, p) : lerp(102, 112, p)) + dx;
  const shY = isStudy ? lerp(68, 73, p) : lerp(66, 71, p);

  const rad = ((neckDeg + pelvisPct * 0.12) * Math.PI) / 180;
  const neckLen = 21;
  const headX = shX + Math.sin(rad) * neckLen;
  const headY = shY - Math.cos(rad) * neckLen;

  const kneeX = lerp(142, 150, p) + dx;
  const kneeY = lerp(110, 116, p);
  const ankleX = (foot === "dangling" ? 136 : lerp(146, 156, p)) + dx;
  const ankleY = foot === "dangling" ? 141 : 150;

  let legMarkup = `<path d="M ${hipX.toFixed(1)} ${hipY.toFixed(1)} L ${kneeX.toFixed(1)} ${kneeY.toFixed(1)} L ${ankleX.toFixed(1)} ${ankleY} L ${(ankleX + 12).toFixed(1)} ${ankleY}" class="psd-leg" />`;
  if (foot === "crossed") {
    legMarkup = `
      <path d="M ${hipX.toFixed(1)} ${hipY.toFixed(1)} L ${kneeX.toFixed(1)} ${(kneeY + 3).toFixed(1)} L ${(ankleX - 2).toFixed(1)} 150 L ${(ankleX + 10).toFixed(1)} 150" class="psd-leg" style="opacity:0.42" />
      <path d="M ${hipX.toFixed(1)} ${hipY.toFixed(1)} L ${(kneeX + 4).toFixed(1)} ${(kneeY - 7).toFixed(1)} L ${(ankleX + 12).toFixed(1)} 136 L ${(ankleX + 20).toFixed(1)} 139" class="psd-leg-warn" />
    `;
  }

  const evalRes = evaluatePostureMastery(neckDeg, pelvisPct, screenPct, foot, scene, dist);
  const toneClass = evalRes.allPassed ? "good" : (evalRes.score >= 60 ? "warn" : "bad");
  const abdR = lerp(0, 13, Math.max(p, dist === "close" ? 0.9 : 0));
  const pelvRx = lerp(13, 18, Math.max(p, foot === "crossed" ? 0.7 : 0));
  const pelvRy = lerp(4.5, 7, Math.max(p, foot === "crossed" ? 0.7 : 0));

  let propMarkup = "";
  let armMarkup = "";
  let sightMarkup = "";
  let extraTag = "";

  if (isStudy) {
    const noteX1 = deskEdgeX + 22;
    const noteY1 = 94;
    const noteX2 = deskEdgeX + 66;
    const noteY2 = lerp(94, 78, s);
    const noteMidX = (noteX1 + noteX2) / 2;
    const noteMidY = (noteY1 + noteY2) / 2;
    propMarkup = `
      <path d="M ${deskEdgeX} 96 L 248 96 M 238 96 L 238 152" class="psd-desk" />
      ${s >= 0.3 ? `<path d="M ${noteX2} ${noteY2.toFixed(1)} L ${noteX2} 96 L ${noteX1} 96" class="psd-stand" />` : ""}
      <line x1="${noteX1}" y1="${noteY1}" x2="${noteX2}" y2="${noteY2.toFixed(1)}" class="psd-note" />
      <line x1="${(noteMidX - 4).toFixed(1)}" y1="${(noteMidY - 1).toFixed(1)}" x2="${(noteMidX + 4).toFixed(1)}" y2="${(noteMidY - 11).toFixed(1)}" class="psd-pen" />
    `;
    const elbowX = dist === "far" ? shX + 32 : (dist === "close" ? shX + 10 : shX + 22);
    const elbowY = dist === "close" ? 86 : 92;
    const handX = noteMidX - 6;
    const handY = noteMidY - 2;
    armMarkup = `<path d="M ${shX.toFixed(1)} ${(shY + 6).toFixed(1)} L ${elbowX.toFixed(1)} ${elbowY} L ${handX.toFixed(1)} ${handY.toFixed(1)}" class="psd-arm" />`;
    sightMarkup = `<line x1="${(headX + 8).toFixed(1)}" y1="${(headY + 3).toFixed(1)}" x2="${noteMidX.toFixed(1)}" y2="${noteMidY.toFixed(1)}" class="psd-sight-${toneClass}" />`;
    extraTag = s >= 0.7
      ? `<text x="196" y="70" text-anchor="middle" class="psd-label-good">傾斜15〜20°◎</text>`
      : `<text x="196" y="82" text-anchor="middle" class="psd-label-bad">平置き注意</text>`;
  } else {
    const monitorY = lerp(80, 34, s);
    const gazeEndY = monitorY + 12;
    propMarkup = `
      <path d="M ${deskEdgeX} 96 L 246 96 M 238 96 L 238 152" class="psd-desk" />
      <rect x="206" y="${monitorY.toFixed(1)}" width="10" height="38" rx="2" class="psd-monitor" />
      <line x1="201" y1="${(monitorY + 38).toFixed(1)}" x2="222" y2="${(monitorY + 38).toFixed(1)}" class="psd-chair" />
    `;
    const elbowX = dist === "far" ? shX + 32 : (dist === "close" ? shX + 10 : shX + 22);
    const elbowY = dist === "close" ? 87 : 92;
    armMarkup = `<path d="M ${shX.toFixed(1)} ${(shY + 6).toFixed(1)} L ${elbowX.toFixed(1)} ${elbowY} L 176 93" class="psd-arm" />`;
    sightMarkup = `<line x1="${(headX + 10).toFixed(1)}" y1="${headY.toFixed(1)}" x2="206" y2="${gazeEndY.toFixed(1)}" class="psd-sight-${toneClass}" />`;
  }

  // Visual distance bracket between belly front and desk edge
  const bellyFrontX = Math.min(deskEdgeX - 2, midX + 14);
  const gapClass = dist === "just" ? "good" : "bad";
  const gapMarkup = dist === "close"
    ? `<circle cx="${deskEdgeX - 4}" cy="95" r="8.5" class="psd-pressure" />`
    : `<line x1="${bellyFrontX.toFixed(1)}" y1="101" x2="${(deskEdgeX - 2).toFixed(1)}" y2="101" class="psd-gap-${gapClass}" />`;

  const topLeftText = `${isStudy ? "✏️ 勉強・ノート" : "💻 モニター"} ｜ 首負荷 約${calcNeckLoadKg(neckDeg)}kg（${neckDeg}°）`;
  const bottomLeftText = dist === "far"
    ? "距離：遠すぎ（猫背誘発）"
    : (dist === "close" ? "距離：近すぎ（お腹圧迫↑）" : "距離：こぶし1個分◎");
  const bottomRightText = foot === "dangling"
    ? "足：浮き不安定"
    : (foot === "crossed" ? "足：足組みNG" : "足：両足裏90°◎");
  const bottomRightCls = foot === "flat" ? "psd-label-good" : (foot === "dangling" ? "psd-label-warn" : "psd-label-bad");

  return `
    <svg viewBox="0 0 264 178" class="ps-live-svg" aria-hidden="true">
      <rect x="6" y="4" width="252" height="19" rx="6" class="psd-hud-bg" />
      <text x="14" y="16.5" class="psd-label-${toneClass}">${topLeftText}</text>

      <line x1="14" y1="152" x2="250" y2="152" class="psd-floor" />
      <path d="M ${(60 + dx).toFixed(1)} 116 L ${(126 + dx).toFixed(1)} 116 M ${(66 + dx).toFixed(1)} 116 L ${(66 + dx).toFixed(1)} 152 M ${(120 + dx).toFixed(1)} 116 L ${(120 + dx).toFixed(1)} 152 M ${(60 + dx).toFixed(1)} 60 L ${(60 + dx).toFixed(1)} 116" class="psd-chair" />
      ${propMarkup}
      ${!isStudy ? `<line x1="${(98 + dx).toFixed(1)}" y1="28" x2="${(98 + dx).toFixed(1)}" y2="116" class="psd-axis-good" />` : ""}
      ${sightMarkup}
      ${gapMarkup}
      ${abdR > 2.5 ? `<circle cx="${(midX + 6).toFixed(1)}" cy="${(midY + 2).toFixed(1)}" r="${abdR.toFixed(1)}" class="psd-pressure" />` : ""}
      <ellipse cx="${hipX.toFixed(1)}" cy="${(hipY + 2).toFixed(1)}" rx="${pelvRx.toFixed(1)}" ry="${pelvRy.toFixed(1)}" class="psd-pelvis-${toneClass}" />
      <path d="M ${hipX.toFixed(1)} ${hipY.toFixed(1)} Q ${midX.toFixed(1)} ${midY.toFixed(1)} ${shX.toFixed(1)} ${shY.toFixed(1)}" class="psd-body-${toneClass}" />
      <line x1="${shX.toFixed(1)}" y1="${shY.toFixed(1)}" x2="${headX.toFixed(1)}" y2="${headY.toFixed(1)}" class="psd-neck-${toneClass}" />
      ${legMarkup}
      ${armMarkup}
      <circle cx="${headX.toFixed(1)}" cy="${headY.toFixed(1)}" r="12" class="psd-head-${toneClass}" />
      ${extraTag}
      ${(p >= 0.45 || dist === "close") ? `<text x="10" y="96" class="psd-label-bad">腹圧↑</text>` : `<text x="10" y="96" class="psd-label-good">${isStudy ? "前傾◎" : "呼吸◎"}</text>`}
      ${(p >= 0.45 || foot === "crossed") ? `<text x="10" y="132" class="psd-label-bad">うっ血↑</text>` : `<text x="10" y="132" class="psd-label-good">坐骨◎</text>`}

      <rect x="6" y="156" width="252" height="18" rx="6" class="psd-hud-bg" />
      <text x="14" y="168" class="psd-label-${gapClass}">${bottomLeftText}</text>
      <text x="250" y="168" text-anchor="end" class="${bottomRightCls}">${bottomRightText}</text>
    </svg>
  `;
}

function renderPsChallengeHeader() {
  const pillsWrap = document.getElementById("psStagePills");
  const taskWrap = document.getElementById("psChallengeTask");
  const masterBadge = document.getElementById("postureMasterBadge");
  if (masterBadge) {
    const allDone = psMasteredStages.size >= PS_MASTER_STAGES.length;
    masterBadge.textContent = allDone
      ? "🏆 座り方マスター認定！"
      : `🏅 習得 ${psMasteredStages.size} / ${PS_MASTER_STAGES.length}`;
    masterBadge.classList.toggle("is-mastered", allDone);
  }
  if (!pillsWrap || !taskWrap) return;

  pillsWrap.innerHTML = "";
  PS_MASTER_STAGES.forEach((st, idx) => {
    const done = psMasteredStages.has(st.id);
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = `chip${idx === psActiveStageIdx ? " active" : ""}${done ? " is-stage-done" : ""}`;
    btn.textContent = `${done ? "✓ " : ""}${st.short}`;
    btn.addEventListener("click", () => loadPsMasterStage(idx));
    pillsWrap.appendChild(btn);
  });
  if (psMasteredStages.size > 0) {
    const resetBtn = document.createElement("button");
    resetBtn.type = "button";
    resetBtn.className = "btn btn-ghost btn-xs";
    resetBtn.textContent = "🔄 進捗リセット";
    resetBtn.addEventListener("click", () => {
      psMasteredStages.clear();
      safeSetStorage(POSTURE_MASTER_KEY, "[]");
      loadPsMasterStage(0);
      showToast("座り方マスターの進捗をリセットしました");
    });
    pillsWrap.appendChild(resetBtn);
  }

  const cur = PS_MASTER_STAGES[psActiveStageIdx];
  taskWrap.innerHTML = `
    <strong>${escapeHtml(cur.title)}</strong>
    <p>${escapeHtml(cur.scenario)}</p>
  `;
}

function renderLivePostureSimulator() {
  const neckRange = document.getElementById("postureSimNeckRange");
  const pelvisRange = document.getElementById("postureSimPelvisRange");
  const screenRange = document.getElementById("postureSimScreenRange");
  const neckVal = document.getElementById("postureSimNeckVal");
  const pelvisVal = document.getElementById("postureSimPelvisVal");
  const screenVal = document.getElementById("postureSimScreenVal");
  const footVal = document.getElementById("postureSimFootVal");
  const scoreEl = document.getElementById("postureSimScore");
  const checklistEl = document.getElementById("postureSimChecklist");
  const svgWrap = document.getElementById("postureSimSvgWrap");
  const metricsWrap = document.getElementById("postureSimMetrics");
  const adviceWrap = document.getElementById("postureSimAdvice");
  if (!neckRange || !pelvisRange || !screenRange || !svgWrap || !metricsWrap || !adviceWrap) return;

  const neckDeg = Number(neckRange.value) || 0;
  const pelvisPct = Number(pelvisRange.value) || 0;
  const screenPct = Number(screenRange.value) || 0;

  document.querySelectorAll("[data-psscene]").forEach((btn) => {
    btn.classList.toggle("active", btn.dataset.psscene === psSimScene);
  });

  const pelvisLabelEl = document.getElementById("postureSimPelvisLabel");
  if (pelvisLabelEl) {
    pelvisLabelEl.innerHTML = `${psSimScene === "study" ? "① 骨盤の後傾（腰丸め度・目安15%以下）" : "① 骨盤の後傾（仙骨座り度）"}：<strong id="postureSimPelvisVal">${pelvisPct}%</strong>`;
  } else if (pelvisVal) {
    pelvisVal.textContent = `${pelvisPct}%`;
  }
  const neckLabelEl = document.getElementById("postureSimNeckLabel");
  if (neckLabelEl) {
    neckLabelEl.innerHTML = `${psSimScene === "study" ? "② 首の折り曲げ角度（目安20°以内）" : "② 首の前傾角度（目安10°以内）"}：<strong id="postureSimNeckVal">${neckDeg}°</strong>`;
  } else if (neckVal) {
    neckVal.textContent = `${neckDeg}°`;
  }
  const screenLabelEl = document.getElementById("postureSimScreenLabel");
  if (screenLabelEl) {
    screenLabelEl.innerHTML = `${psSimScene === "study" ? "③ ノート傾斜・距離" : "③ 画面・目線の高さ"}：<strong id="postureSimScreenVal">${escapeHtml(getScreenLabel(screenPct, psSimScene))}</strong>`;
  } else if (screenVal) {
    screenVal.textContent = getScreenLabel(screenPct, psSimScene);
  }
  if (footVal) footVal.textContent = getFootLabel(psFootState, psSimScene);
  const distVal = document.getElementById("postureSimDistVal");
  if (distVal) distVal.textContent = getDistLabel(psDistState);

  document.querySelectorAll("[data-psfoot]").forEach((btn) => {
    btn.classList.toggle("active", btn.dataset.psfoot === psFootState);
  });

  document.querySelectorAll("[data-psdist]").forEach((btn) => {
    btn.classList.toggle("active", btn.dataset.psdist === psDistState);
  });

  document.querySelectorAll("[data-pspreset]").forEach((btn) => {
    const pre = PS_POSTURE_PRESETS[btn.dataset.pspreset];
    btn.classList.toggle(
      "active",
      Boolean(pre && pre.scene === psSimScene && pre.neck === neckDeg && pre.pelvis === pelvisPct && pre.screen === screenPct && pre.foot === psFootState && pre.dist === psDistState)
    );
  });

  const evalRes = evaluatePostureMastery(neckDeg, pelvisPct, screenPct, psFootState, psSimScene, psDistState);

  // Check stage clear in challenge mode
  if (psSimMode === "challenge" && evalRes.allPassed && !psStageJustCleared) {
    psStageJustCleared = true;
    const curStage = PS_MASTER_STAGES[psActiveStageIdx];
    const wasNew = !psMasteredStages.has(curStage.id);
    psMasteredStages.add(curStage.id);
    safeSetStorage(POSTURE_MASTER_KEY, JSON.stringify([...psMasteredStages]));
    if (typeof playGentleChime === "function") playGentleChime();
    if (psMasteredStages.size >= PS_MASTER_STAGES.length && wasNew) {
      showToast("🏆 全5ステージ達成！適切な座り方マスター認定です！");
    } else if (wasNew) {
      showToast(`🎉 ${curStage.short} クリア！理想の座り方を再現できました`);
    }
  } else if (!evalRes.allPassed) {
    psStageJustCleared = false;
  }

  renderPsChallengeHeader();

  if (scoreEl) {
    scoreEl.textContent = `${evalRes.score}点`;
    scoreEl.className = `ps-score-val ${evalRes.allPassed ? "is-good" : (evalRes.score >= 60 ? "is-warn" : "is-bad")}`;
  }

  svgWrap.innerHTML = buildLivePostureSvg(neckDeg, pelvisPct, screenPct, psFootState, psSimScene, psDistState);

  if (checklistEl) {
    checklistEl.innerHTML = evalRes.checks.map((c) => `
      <div class="ps-check-row ${c.ok ? "is-ok" : ""}">
        <span class="ps-check-dot">${c.ok ? "✓" : "・"}</span>
        <span>${escapeHtml(c.label)}</span>
      </div>
    `).join("");
  }

  const neckKg = calcNeckLoadKg(neckDeg);
  const neckPct = Math.round(((neckKg - 5) / 22) * 100);
  const distAbdPenalty = psDistState === "close" ? 22 : (psDistState === "far" ? 10 : 0);
  const distPelvicPenalty = psDistState === "far" ? 12 : 0;
  const abdRisk = Math.min(100, Math.round(pelvisPct * 0.72 + (neckDeg / 60) * 10 + (psFootState === "crossed" ? 8 : 0) + distAbdPenalty));
  const pelvicRisk = Math.min(100, Math.round(pelvisPct * 0.75 + (psFootState === "crossed" ? 20 : psFootState === "dangling" ? 8 : 0) + distPelvicPenalty));
  const breathRoom = Math.max(20, Math.round(100 - pelvisPct * 0.58 - (neckDeg / 60) * 14 - (psDistState === "close" ? 12 : 0)));

  const barTone = (pct, invert = false) => {
    const v = invert ? 100 - pct : pct;
    if (v < 35) return "is-good";
    if (v < 68) return "is-warn";
    return "is-bad";
  };

  metricsWrap.innerHTML = `
    <div class="ps-metric-row">
      <div class="ps-metric-head"><span>🦴 首への推定負荷</span><strong>約${neckKg}kg（${getNeckLoadAnalogy(neckKg)}）</strong></div>
      <div class="ps-metric-track"><div class="ps-metric-fill ${barTone(neckPct)}" style="width:${Math.max(12, neckPct)}%"></div></div>
    </div>
    <div class="ps-metric-row">
      <div class="ps-metric-head"><span>🎈 腹腔圧迫・IBS張りリスク</span><strong>${abdRisk}%</strong></div>
      <div class="ps-metric-track"><div class="ps-metric-fill ${barTone(abdRisk)}" style="width:${Math.max(8, abdRisk)}%"></div></div>
    </div>
    <div class="ps-metric-row">
      <div class="ps-metric-head"><span>🪑 骨盤底の圧迫・うっ血リスク</span><strong>${pelvicRisk}%</strong></div>
      <div class="ps-metric-track"><div class="ps-metric-fill ${barTone(pelvicRisk)}" style="width:${Math.max(8, pelvicRisk)}%"></div></div>
    </div>
    <div class="ps-metric-row">
      <div class="ps-metric-head"><span>🫁 横隔膜・呼吸のゆとり</span><strong>${breathRoom}%</strong></div>
      <div class="ps-metric-track"><div class="ps-metric-fill ${barTone(breathRoom, true)}" style="width:${breathRoom}%"></div></div>
    </div>
  `;

  const nextFix = evalRes.checks.find((c) => !c.ok);
  const curStage = PS_MASTER_STAGES[psActiveStageIdx];
  const hasNextStage = psSimMode === "challenge" && psActiveStageIdx < PS_MASTER_STAGES.length - 1;
  const allMastered = psMasteredStages.size >= PS_MASTER_STAGES.length;

  if (evalRes.allPassed) {
    adviceWrap.innerHTML = `
      <div class="ps-sim-top">
        <span class="snack-scene-badge is-best">${allMastered && psSimMode === "challenge" ? "🏆 全5ステージ達成！座り方マスター認定" : "✨ 100点！理想の坐骨座りを達成"}</span>
      </div>
      <p class="ps-sim-desc">${escapeHtml(psSimMode === "challenge" ? curStage.successMsg : (psSimScene === "study" ? "ノートに傾斜をつけ、坐骨で骨盤を立てたまま股関節から軽く前傾した理想の勉強姿勢です。30〜45分ごとに一度立ち上がるとさらに完璧です。" : "耳・肩・骨盤が一直線、画面上端＝目線、両足裏90°の理想姿勢です。30〜60分ごとに一度立ち上がるとさらに完璧です。"))}</p>
      <div class="roadmap-actions" style="margin-top:8px;">
        ${hasNextStage ? `<button type="button" class="btn btn-primary btn-xs" id="psNextStageBtn">次のステージへ進む →</button>` : ""}
        ${allMastered && psSimMode === "challenge" ? `<button type="button" class="btn btn-primary btn-xs" id="psRecordMasterActionBtn">✅ 今日の着席対策に記録する</button>` : ""}
        <button type="button" class="btn btn-soft btn-xs" data-ps-jump-tool="posture">🧍 姿勢リセット体操（6種）</button>
        <button type="button" class="btn btn-soft btn-xs" data-ps-jump-tool="pelvic">🦵 骨盤底・股関節ストレッチ</button>
      </div>
    `;
    const nextBtn = document.getElementById("psNextStageBtn");
    if (nextBtn) {
      nextBtn.addEventListener("click", () => loadPsMasterStage(psActiveStageIdx + 1));
    }
    const recordBtn = document.getElementById("psRecordMasterActionBtn");
    if (recordBtn) {
      recordBtn.addEventListener("click", () => {
        const day = getDayData();
        if (!Array.isArray(day.sittingActions)) day.sittingActions = [];
        if (!day.sittingActions.includes("ergo_setup")) day.sittingActions.push("ergo_setup");
        day.habits.sit_break = true;
        saveStore();
        renderSittingActions();
        renderHabits();
        renderBarometerAndScore();
        renderCalendar();
        renderBalanceAndAdvice();
        renderNowBanner();
        showToast("🏆 着席対策「姿勢・モニター環境チェック」を記録しました！");
      });
    }
  } else {
    adviceWrap.innerHTML = `
      <div class="ps-sim-top">
        <span class="snack-scene-badge ${evalRes.score >= 60 ? "is-sub" : "is-avoid"}">💡 次に直すポイント</span>
      </div>
      <p class="ps-sim-desc">${nextFix ? escapeHtml(nextFix.hint) : "4つのチェック項目がすべて ✓ になるよう調整してみましょう。"}</p>
      <div class="roadmap-actions" style="margin-top:8px;">
        <button type="button" class="btn btn-soft btn-xs" id="psAutoIdealBtn">✨ お手本（100点）を見る</button>
        <button type="button" class="btn btn-ghost btn-xs" data-ps-jump-tool="posture">🧍 姿勢リセット体操</button>
        <button type="button" class="btn btn-ghost btn-xs" data-ps-jump-tool="pelvic">🦵 骨盤底・股関節ストレッチ</button>
      </div>
    `;
    const idealBtn = document.getElementById("psAutoIdealBtn");
    if (idealBtn) {
      idealBtn.addEventListener("click", () => {
        applyPostureSimValues(psSimScene === "study" ? PS_POSTURE_PRESETS.study_good : PS_POSTURE_PRESETS.ideal);
        renderLivePostureSimulator();
      });
    }
  }
}

// --- Interactive Posture, Sitting & IBS Comprehensive Guide Tool ---
const PS_CONCERN_GUIDES = {
  neck: {
    title: "📱 首肩こり・ストレートネック優先ルート",
    focus: "土台の骨盤と胸椎をほぐしてから、首の深部筋（深頸屈筋）を目覚めさせるのが近道です。",
    steps: [
      "① 胸開きW字ストレッチ（巻き肩をほどく）",
      "② キャット＆カウ（丸まった胸椎を動かす）",
      "③ チンタック／あご引き体操（耳を肩の真上へ）",
      "④ 座位ドローイン（骨盤を立てて支える）"
    ],
    avoid: "⚠️ 避けたいこと：首だけを力任せに後ろへ反らすこと、ノートPCを低い画面のまま長時間見下ろすこと（しびれがある場合は中止し整形外科へ）。",
    tool: "posture",
    toolLabel: "🧍 姿勢リセット体操（6種）を開く"
  },
  bloat: {
    title: "🎈 長時間座りで張る・ガスが溜まる優先ルート",
    focus: "腹腔の折り畳みを解除し、APD（横隔膜が下がって前腹壁が突き出る反射）を呼吸と立位歩行でリセットします。",
    steps: [
      "① 30〜45分ごとに2分立ち上がり＋軽く歩く",
      "② 坐骨で骨盤立て＋横隔膜ほぐし呼吸",
      "③ 食後すぐの猫背を避け、5〜10分の軽い歩行",
      "④ 寝る前のチャイルドポーズ＋腹式呼吸"
    ],
    avoid: "⚠️ 避けたいこと：食後すぐ前かがみで座り込むこと、お腹を締め付けるベルトやズボン、浅い胸呼吸のまま緊張し続けること。",
    tool: "pelvic",
    toolLabel: "⏰ 立ち上がりタイマー＆ストレッチを開く"
  },
  pelvic: {
    title: "🪑 骨盤底の違和感・うっ血ケア優先ルート",
    focus: "「鍛えて締める」よりも、まず圧迫された殿部・股関節の血流を回復し、過緊張をほどくことを最優先にします。",
    steps: [
      "① 4の字ストレッチ（左右・大殿筋と梨状筋を緩める）",
      "② チャイルドポーズ＋腹式呼吸（骨盤底の脱力）",
      "③ 腸腰筋ストレッチ（左右・翌日の坐骨座りを楽に）",
      "④ 痛みが落ち着いたら骨盤底筋リズム（5秒締め＋10秒脱力）"
    ],
    avoid: "⚠️ 避けたいこと：強い違和感や痛みがある時に無理に締め続ける筋トレ、あぐら・横座り、足を組む座り方（出血・強い腫れは肛門科へ）。",
    tool: "pelvic",
    toolLabel: "🦵 骨盤底・股関節ストレッチを開く"
  },
  constip: {
    title: "🚽 便秘傾向・残便感ケア優先ルート",
    focus: "直腸肛門角を直線に近づける排便姿勢と、腸のぜん動を助ける股関節・体幹の動きを組み合わせます。",
    steps: [
      "① トイレで足台（15〜20cm）＋上体30〜45度前傾",
      "② 息を止めずに「ふーっ」と吐き、5分以内で切り上げる",
      "③ キャット＆カウ＋腸腰筋ストレッチで骨盤内の巡りを促す",
      "④ 朝の常温水〜白湯＋食後の5分歩行で胃結腸反射を活かす"
    ],
    avoid: "⚠️ 避けたいこと：トイレでのスマホ長居、息を止めた強いいきみ（骨盤底の疲労や痔核の原因になります）。",
    tool: "toilet",
    toolLabel: "🚽 朝のトイレ5分タイマーを開く"
  }
};

let activePsConcern = "neck";

function renderPsConcernResult() {
  const wrap = document.getElementById("psConcernResult");
  if (!wrap) return;
  document.querySelectorAll("[data-psconcern]").forEach((btn) => {
    btn.classList.toggle("active", btn.dataset.psconcern === activePsConcern);
  });
  const g = PS_CONCERN_GUIDES[activePsConcern] || PS_CONCERN_GUIDES.neck;
  wrap.innerHTML = `
    <div class="ps-concern-box">
      <h4>${escapeHtml(g.title)}</h4>
      <p class="ps-concern-focus">${escapeHtml(g.focus)}</p>
      <ul class="ps-concern-steps">
        ${g.steps.map((s) => `<li>${escapeHtml(s)}</li>`).join("")}
      </ul>
      <div class="sos-avoid-strip" style="margin-top:8px;">${escapeHtml(g.avoid)}</div>
      <div class="roadmap-actions" style="margin-top:10px;">
        <button type="button" class="btn btn-primary btn-xs" data-ps-jump-tool="${escapeHtml(g.tool)}">${escapeHtml(g.toolLabel)}</button>
        <button type="button" class="btn btn-soft btn-xs" data-ps-jump-tool="breathe">🫧 深呼吸タイマー</button>
      </div>
    </div>
  `;
}

function renderPsSitSimulator() {
  const sitRange = document.getElementById("psSimSitRange");
  const moveRange = document.getElementById("psSimMoveRange");
  const sitVal = document.getElementById("psSimSitVal");
  const moveVal = document.getElementById("psSimMoveVal");
  const result = document.getElementById("psSimResult");
  if (!sitRange || !moveRange || !result) return;

  const sitHours = Number(sitRange.value) || 8;
  const moveMins = Number(moveRange.value) || 45;
  if (sitVal) sitVal.textContent = `${sitHours}時間`;
  if (moveVal) moveVal.textContent = `${moveMins}分`;

  const netSitMins = Math.max(0, sitHours * 60 - moveMins);
  const netH = Math.floor(netSitMins / 60);
  const netM = netSitMins % 60;
  const breakCount = Math.max(3, Math.round(moveMins / 5));

  let levelBadge = "◎ バランス良好";
  let levelClass = "is-best";
  let summary = "";
  if (moveMins >= 60) {
    levelBadge = "◎ 疫学目安（60分置換）クリア";
    levelClass = "is-best";
    summary = "1日60分以上の座位を軽い歩行や立位に置き換えるペースは、大規模コホート研究の推定でもIBSリスク軽減・腸管蠕動・骨盤底血流の回復に非常に有効な水準です。";
  } else if (moveMins >= 30) {
    levelBadge = "○ 現実的で続けやすい目標";
    levelClass = "is-sub";
    summary = "まずは1日30〜45分を「食後5〜10分歩行＋30〜45分ごとの2分立ち上がり」に分散させるだけで、腹腔の連続圧迫と骨盤底のうっ血を大きく減らせます。";
  } else {
    levelBadge = "△ まずは小さな中断から";
    levelClass = "is-avoid";
    summary = "短時間でも「座りっぱなしの連続」を断つことが大切です。食後の5分歩行を1回足すだけでも、腸のガス移動と血流が変わり始めます。";
  }

  const highSitNote = sitHours >= 9
    ? `<p class="ps-sim-note">⚠️ 総着座が${sitHours}時間と長めのため、<strong>家の椅子にU字・体圧分散クッション＋足台</strong>を併用し、夜は「骨盤底・股関節ストレッチ」で血流をリセットするのがおすすめです。</p>`
    : `<p class="ps-sim-note">💡 目安プラン：1日 <strong>${breakCount}回</strong>ほど立ち上がり（各2〜3分）＋食後の軽い歩行を組み合わせると無理なく達成できます。</p>`;

  const moveRatio = Math.min(100, Math.round((moveMins / Math.max(1, sitHours * 60)) * 100));

  result.innerHTML = `
    <div class="ps-sim-top">
      <span class="snack-scene-badge ${levelClass}">${levelBadge}</span>
      <span class="ps-sim-net">置換後の実座位：<strong>約${netH}時間${netM > 0 ? `${netM}分` : ""}</strong>（${moveRatio}%を活動へ置換）</span>
    </div>
    <div class="ps-sim-ratio-bar" aria-hidden="true">
      <div class="ps-sim-ratio-move" style="width:${Math.max(5, moveRatio)}%"></div>
    </div>
    <p class="ps-sim-desc">${summary}</p>
    ${highSitNote}
  `;
}

const PS_RISK_ITEMS = [
  { id: "sit_8h",       cat: "ibs",    label: "1日の着座時間が8時間以上ある（連続1時間以上座りがち）" },
  { id: "slouch_pc",    cat: "neck",   label: "ノートPCやスマホをうつむき姿勢で見ることが多い" },
  { id: "cross_legs",   cat: "pelvic", label: "座る時に足を組む／浅く座って背もたれに崩れる（仙骨座り）" },
  { id: "floor_sit",    cat: "pelvic", label: "床であぐら・横座り・ぺたんこ座りを長時間しがち" },
  { id: "toilet_phone", cat: "pelvic", label: "トイレにスマホを持ち込み5分以上座る・強くいきむ" },
  { id: "bloat_day",    cat: "ibs",    label: "夕方に向けてお腹が張りやすく、横になると少し楽になる" }
];

const PS_RISK_KEY = "totonou_time_ps_risk";

function loadPsRiskSelected() {
  try {
    const raw = safeGetStorage(PS_RISK_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) return new Set(parsed);
    }
  } catch {
    // ignore
  }
  return new Set();
}

const psRiskSelected = loadPsRiskSelected();

function renderPsRiskCheck() {
  const list = document.getElementById("psRiskList");
  const summary = document.getElementById("psRiskSummary");
  if (!list || !summary) return;

  list.innerHTML = "";
  PS_RISK_ITEMS.forEach((item) => {
    const active = psRiskSelected.has(item.id);
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = `ergo-check-item${active ? " is-checked" : ""}`;
    btn.setAttribute("aria-pressed", String(active));
    btn.innerHTML = `
      <span class="ergo-check-box" aria-hidden="true">${active ? "✓" : ""}</span>
      <span class="ergo-check-text"><strong>${escapeHtml(item.label)}</strong></span>
    `;
    btn.addEventListener("click", () => {
      if (psRiskSelected.has(item.id)) psRiskSelected.delete(item.id);
      else psRiskSelected.add(item.id);
      safeSetStorage(PS_RISK_KEY, JSON.stringify([...psRiskSelected]));
      renderPsRiskCheck();
    });
    list.appendChild(btn);
  });

  const count = psRiskSelected.size;
  if (count === 0) {
    summary.innerHTML = `<p class="ibs-sub-note" style="margin:0;">当てはまる項目をタップすると、あなた向けの優先アドバイスを表示します。</p>`;
    return;
  }

  const hasNeck = psRiskSelected.has("slouch_pc");
  const hasPelvic = psRiskSelected.has("cross_legs") || psRiskSelected.has("floor_sit") || psRiskSelected.has("toilet_phone");
  const hasIbs = psRiskSelected.has("sit_8h") || psRiskSelected.has("bloat_day");

  const focusList = [];
  if (hasIbs) focusList.push("<strong>IBS・APD対策</strong>：30〜45分ごとの立ち上がり＋横隔膜呼吸で腹圧と日中の張りをリセット");
  if (hasPelvic) focusList.push("<strong>骨盤底の保護</strong>：坐骨座り＋足を組まない＋「骨盤底・股関節ストレッチ」でうっ血予防");
  if (hasNeck) focusList.push("<strong>ストレートネック予防</strong>：画面上端を目線へ上げ、チンタック＋胸開きで首負荷を軽減");

  const levelText = count >= 4
    ? `⚠️ 負担が蓄積しやすい状態（${count} / 6項目該当）`
    : count >= 2
      ? `🌿 要ケアサインあり（${count} / 6項目該当）`
      : `✨ 軽度サイン（${count} / 6項目該当）`;

  summary.innerHTML = `
    <div class="ps-risk-box">
      <div class="ps-sim-top">
        <strong>${levelText}</strong>
        <button type="button" class="btn btn-ghost btn-xs" id="psRiskResetBtn">🔄 診断リセット</button>
      </div>
      <ul class="ps-concern-steps" style="margin-top:6px;">
        ${focusList.map((f) => `<li>${f}</li>`).join("")}
      </ul>
      <div class="roadmap-actions" style="margin-top:8px;">
        ${hasPelvic || hasIbs ? `<button type="button" class="btn btn-primary btn-xs" data-ps-jump-tool="pelvic">🦵 骨盤底・股関節ストレッチを開く</button>` : ""}
        ${hasNeck ? `<button type="button" class="btn btn-soft btn-xs" data-ps-jump-tool="posture">🧍 姿勢リセット体操を開く</button>` : ""}
      </div>
    </div>
  `;
  const resetBtn = document.getElementById("psRiskResetBtn");
  if (resetBtn) {
    resetBtn.addEventListener("click", () => {
      psRiskSelected.clear();
      safeSetStorage(PS_RISK_KEY, "[]");
      renderPsRiskCheck();
    });
  }
}

// --- Seated Ergonomics Self-Checklist (Straight Neck + Pelvic Floor Protection) ---
const ERGO_CHECK_ITEMS = [
  {
    id: "monitor_top",
    title: "モニターの上端＝目線の高さ（〜わずかに下）",
    desc: "視線が下がらず、うつむき・ストレートネックを防げます"
  },
  {
    id: "laptop_stand",
    title: "ノートPCはスタンド＋外付けキーボード／マウス",
    desc: "画面を上げつつ、肩や腕の余計な力みを防ぎます"
  },
  {
    id: "foot_90",
    title: "足裏全体が床（足台）に着き、膝・股関節は約90度",
    desc: "下半身が安定し、骨盤が後ろへ倒れにくくなります"
  },
  {
    id: "sit_bones",
    title: "左右の坐骨に均等に体重を乗せ、足を組まない",
    desc: "骨盤底や会陰部への直接圧迫・うっ血を避けられます"
  },
  {
    id: "ear_shoulder",
    title: "耳の穴が肩の真上・あごを軽く引く",
    desc: "頭（約4〜6kg）の負荷を首の筋肉にかけない配列です"
  },
  {
    id: "floor_posture",
    title: "床座りはあぐら・横座りを避け、短時間の正座＋座布団",
    desc: "殿部・骨盤底が床に押し付けられる負担を減らします"
  }
];

function loadErgoChecks() {
  try {
    const raw = safeGetStorage(ERGO_CHECKS_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) return new Set(parsed);
    }
  } catch {
    // ignore
  }
  return new Set();
}

const ergoChecksSet = loadErgoChecks();

function renderErgoChecklist() {
  const wrap = document.getElementById("ergoCheckList");
  const badge = document.getElementById("ergoCheckProgress");
  if (!wrap) return;
  if (badge) {
    badge.textContent = `${ergoChecksSet.size} / ${ERGO_CHECK_ITEMS.length} 達成`;
  }
  wrap.innerHTML = "";
  ERGO_CHECK_ITEMS.forEach((item) => {
    const checked = ergoChecksSet.has(item.id);
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = `ergo-check-item${checked ? " is-checked" : ""}`;
    btn.setAttribute("aria-pressed", String(checked));
    btn.innerHTML = `
      <span class="ergo-check-box" aria-hidden="true">${checked ? "✓" : ""}</span>
      <span class="ergo-check-text">
        <strong>${escapeHtml(item.title)}</strong>
        <span>${escapeHtml(item.desc)}</span>
      </span>
    `;
    btn.addEventListener("click", () => {
      if (ergoChecksSet.has(item.id)) {
        ergoChecksSet.delete(item.id);
      } else {
        ergoChecksSet.add(item.id);
      }
      safeSetStorage(ERGO_CHECKS_KEY, JSON.stringify([...ergoChecksSet]));
      renderErgoChecklist();
    });
    wrap.appendChild(btn);
  });
}

// --- Pelvic Floor & Hip Stretch Guided Routine (5 steps) ---
const PELVIC_STRETCH_STEPS = [
  {
    id: "figure4_r",
    shortLabel: "① 4の字(右)",
    tag: "深部殿筋・血流",
    secs: 30,
    title: "① 4の字ストレッチ（右殿部・梨状筋）",
    meta: "30秒（椅子または仰向け）",
    cue: "右足首を左膝へ乗せ、背筋を伸ばしたまま股関節からゆっくり前傾",
    desc: "椅子に浅めに座るか仰向けで右足首を左膝に乗せ、背筋を伸ばして上体を前へ倒します。着座で圧迫された大殿筋・梨状筋を緩め、骨盤内の血流を促します。"
  },
  {
    id: "figure4_l",
    shortLabel: "② 4の字(左)",
    tag: "深部殿筋・血流",
    secs: 30,
    title: "② 4の字ストレッチ（左殿部・梨状筋）",
    meta: "30秒（椅子または仰向け）",
    cue: "左足首を右膝へ乗せ、呼吸を止めず痛気持ちいい所でキープ",
    desc: "反対側も同様に左足首を右膝に乗せて前傾します。左右差を感じながら、吐く息に合わせて殿部の力みを抜いていきましょう。"
  },
  {
    id: "child_pose",
    shortLabel: "③ チャイルド呼吸",
    tag: "骨盤底リラクセーション",
    secs: 40,
    title: "③ チャイルドポーズ＋腹式呼吸",
    meta: "40秒（ゆっくり5〜8呼吸）",
    cue: "膝を少し開いて上体を預け、吸う息で骨盤の底がふわっと広がるイメージ",
    desc: "正座から膝を少し開き、額を床やクッションへ預けて脱力します。横隔膜と連動して骨盤底筋群の無意識な過緊張をほどきます。"
  },
  {
    id: "hip_flexor_r",
    shortLabel: "④ 腸腰筋(右)",
    tag: "股関節前面",
    secs: 30,
    title: "④ 腸腰筋ストレッチ（右股関節前面）",
    meta: "30秒（片膝立ち）",
    cue: "左脚を前へ出して片膝立ちになり、背筋を伸ばしたまま骨盤を前へスライド",
    desc: "長時間の着座で縮みやすい右股関節の前側（腸腰筋）を伸ばします。腰を反らしすぎず、お尻を軽く締めて前に体重を移すと効果的です。"
  },
  {
    id: "hip_flexor_l",
    shortLabel: "⑤ 腸腰筋(左)",
    tag: "股関節前面",
    secs: 30,
    title: "⑤ 腸腰筋ストレッチ（左股関節前面）",
    meta: "30秒（片膝立ち）",
    cue: "右脚を前へ出して片膝立ちになり、左脚の付け根をじんわり伸ばす",
    desc: "反対側の左股関節前面も同様に伸ばします。股関節の硬さが取れると、翌日の「坐骨座り」で骨盤をまっすぐ立てやすくなります。"
  }
];

const pelvicStretchDone = new Set();
let pelvicStretchEnabled = loadEnabledFlags(PELVIC_STRETCH_ENABLED_KEY, PELVIC_STRETCH_STEPS.length);
let pelvicStretchCfg = loadTimerCfg(PELVIC_STRETCH_CFG_KEY, { secs: 30, sets: 1, rest: 5 });
pelvicStretchCfg.secs = clampInt(pelvicStretchCfg.secs, 15, 120, 30);
pelvicStretchCfg.sets = clampInt(pelvicStretchCfg.sets, 1, 3, 1);
pelvicStretchCfg.rest = clampInt(pelvicStretchCfg.rest, 0, 20, 5);

let pelvicStretchStepIdx = 0;
let pelvicStretchCurrentSet = 1;
let pelvicStretchRemainSecs = pelvicStretchCfg.secs;
let pelvicStretchIsRest = false;
let pelvicStretchTimerId = null;

function getFirstEnabledPelvicStretchIdx(fromIdx = 0) {
  for (let i = fromIdx; i < PELVIC_STRETCH_STEPS.length; i++) {
    if (pelvicStretchEnabled[i]) return i;
  }
  return -1;
}

function getEnabledPelvicStretchCount() {
  return pelvicStretchEnabled.filter(Boolean).length;
}

function syncPelvicStretchCfgInputs() {
  if (els.pelvicStretchSecsInput) els.pelvicStretchSecsInput.value = String(pelvicStretchCfg.secs);
  if (els.pelvicStretchSetsInput) els.pelvicStretchSetsInput.value = String(pelvicStretchCfg.sets);
  if (els.pelvicStretchRestInput) els.pelvicStretchRestInput.value = String(pelvicStretchCfg.rest);
}

function updatePelvicStretchCfg(partial) {
  pelvicStretchCfg = {
    secs: clampInt(partial.secs !== undefined ? partial.secs : pelvicStretchCfg.secs, 15, 120, 30),
    sets: clampInt(partial.sets !== undefined ? partial.sets : pelvicStretchCfg.sets, 1, 3, 1),
    rest: clampInt(partial.rest !== undefined ? partial.rest : pelvicStretchCfg.rest, 0, 20, 5)
  };
  safeSetStorage(PELVIC_STRETCH_CFG_KEY, JSON.stringify(pelvicStretchCfg));
  syncPelvicStretchCfgInputs();
  if (!pelvicStretchTimerId) {
    pelvicStretchRemainSecs = pelvicStretchCfg.secs;
    pelvicStretchIsRest = false;
    pelvicStretchCurrentSet = 1;
  }
  renderPelvicStretchTimer();
}

function renderPelvicStretchIncludeChecks() {
  const wrap = els.pelvicStretchIncludeChecks;
  if (!wrap) return;
  wrap.innerHTML = "";
  PELVIC_STRETCH_STEPS.forEach((step, idx) => {
    const lbl = document.createElement("label");
    lbl.className = `tool-include-chip${pelvicStretchEnabled[idx] ? " is-on" : ""}`;
    lbl.innerHTML = `<input type="checkbox" ${pelvicStretchEnabled[idx] ? "checked" : ""} /><span>${escapeHtml(step.shortLabel)}</span>`;
    const cb = lbl.querySelector("input");
    cb.addEventListener("change", () => {
      pelvicStretchEnabled[idx] = cb.checked;
      safeSetStorage(PELVIC_STRETCH_ENABLED_KEY, JSON.stringify(pelvicStretchEnabled));
      stopPelvicStretchTimer();
      pelvicStretchCurrentSet = 1;
      pelvicStretchIsRest = false;
      const firstIdx = getFirstEnabledPelvicStretchIdx(0);
      pelvicStretchStepIdx = firstIdx === -1 ? 0 : firstIdx;
      pelvicStretchRemainSecs = pelvicStretchCfg.secs;
      renderPelvicStretchSteps();
      renderPelvicStretchTimer();
    });
    wrap.appendChild(lbl);
  });
}

function renderPelvicStretchTimer() {
  if (!els.pelvicStretchTimerDisplay) return;
  const enabledCount = getEnabledPelvicStretchCount();
  if (enabledCount === 0) {
    els.pelvicStretchTimerDisplay.textContent = "--:--";
    if (els.pelvicStretchTimerBar) els.pelvicStretchTimerBar.style.width = "0%";
    if (els.pelvicStretchTimerTitle) els.pelvicStretchTimerTitle.textContent = "🦵 骨盤底・股関節ストレッチ（種目が未選択です）";
    if (els.pelvicStretchTimerMsg) els.pelvicStretchTimerMsg.textContent = "上のチェックボックスから実施したいストレッチを1つ以上選んでください。";
    if (els.pelvicStretchTimerStartBtn) els.pelvicStretchTimerStartBtn.textContent = "▶ スタート";
    if (typeof updateExerciseAnimStage === "function") {
      updateExerciseAnimStage(els.pelvicStretchAnimStage, {
        animId: "rest_relax",
        state: "rest",
        badgeText: "未選択",
        captionText: "実施したいストレッチをチェックすると動きが表示されます"
      });
    }
    return;
  }
  if (!pelvicStretchEnabled[pelvicStretchStepIdx]) {
    const first = getFirstEnabledPelvicStretchIdx(0);
    if (first !== -1) {
      pelvicStretchStepIdx = first;
      pelvicStretchRemainSecs = pelvicStretchCfg.secs;
    }
  }
  const step = PELVIC_STRETCH_STEPS[pelvicStretchStepIdx] || PELVIC_STRETCH_STEPS[0];
  const totalSecs = pelvicStretchIsRest ? Math.max(1, pelvicStretchCfg.rest) : pelvicStretchCfg.secs;
  const setSuffix = pelvicStretchCfg.sets > 1 ? `（${pelvicStretchCurrentSet}/${pelvicStretchCfg.sets}セット）` : "";
  els.pelvicStretchTimerDisplay.textContent = formatTimerClock(pelvicStretchRemainSecs);
  if (els.pelvicStretchTimerBar) {
    els.pelvicStretchTimerBar.style.width = `${Math.round((pelvicStretchRemainSecs / totalSecs) * 100)}%`;
  }
  if (els.pelvicStretchTimerTitle) {
    els.pelvicStretchTimerTitle.textContent = pelvicStretchIsRest
      ? `🌿 次のストレッチへ準備中...${setSuffix}`
      : `🦵 ${step.title}${setSuffix}`;
  }
  if (els.pelvicStretchTimerMsg) {
    if (pelvicStretchIsRest) {
      const nextIdx = getFirstEnabledPelvicStretchIdx(pelvicStretchStepIdx + 1);
      const nextStep = nextIdx !== -1
        ? PELVIC_STRETCH_STEPS[nextIdx]
        : (pelvicStretchCurrentSet < pelvicStretchCfg.sets ? PELVIC_STRETCH_STEPS[getFirstEnabledPelvicStretchIdx(0)] : null);
      els.pelvicStretchTimerMsg.textContent = nextStep ? `つぎ：${nextStep.title}` : "まもなく完了です";
    } else if (pelvicStretchTimerId) {
      els.pelvicStretchTimerMsg.textContent = step.cue;
    } else {
      const totalSteps = enabledCount * pelvicStretchCfg.sets;
      const estSecs = totalSteps * pelvicStretchCfg.secs + Math.max(0, totalSteps - 1) * pelvicStretchCfg.rest;
      const setsText = pelvicStretchCfg.sets > 1 ? ` × ${pelvicStretchCfg.sets}セット` : "";
      els.pelvicStretchTimerMsg.textContent = `選択中の ${enabledCount}種（各${pelvicStretchCfg.secs}秒${setsText}・合計約${formatTimerClock(estSecs)}）をチャイムで案内します。`;
    }
  }
  if (els.pelvicStretchTimerStartBtn) {
    els.pelvicStretchTimerStartBtn.textContent = pelvicStretchTimerId ? "⏸ 一時停止" : "▶ スタート";
  }
  if (typeof updateExerciseAnimStage === "function") {
    const isCompleted = !pelvicStretchTimerId && pelvicStretchRemainSecs === 0;
    updateExerciseAnimStage(els.pelvicStretchAnimStage, {
      animId: pelvicStretchIsRest || isCompleted ? "rest_relax" : step.id,
      state: pelvicStretchIsRest ? "rest" : (pelvicStretchTimerId ? "playing" : (isCompleted ? "done" : "preview")),
      badgeText: pelvicStretchIsRest ? "🌿 休憩中" : (pelvicStretchTimerId ? "● 実行中" : (isCompleted ? "✨ 完了" : "▶ 動きプレビュー")),
      captionText: pelvicStretchIsRest ? "呼吸を整えて次のストレッチへ準備しましょう" : step.cue
    });
  }
}

function stopPelvicStretchTimer() {
  if (pelvicStretchTimerId) {
    clearInterval(pelvicStretchTimerId);
    pelvicStretchTimerId = null;
  }
  renderPelvicStretchTimer();
  renderPelvicStretchSteps();
}

function resetPelvicStretchTimer() {
  stopPelvicStretchTimer();
  const firstIdx = getFirstEnabledPelvicStretchIdx(0);
  pelvicStretchStepIdx = firstIdx === -1 ? 0 : firstIdx;
  pelvicStretchCurrentSet = 1;
  pelvicStretchIsRest = false;
  pelvicStretchRemainSecs = pelvicStretchCfg.secs;
  renderPelvicStretchTimer();
  renderPelvicStretchSteps();
}

function advancePelvicStretchAfterStep(markDone = false) {
  if (markDone && PELVIC_STRETCH_STEPS[pelvicStretchStepIdx]) {
    pelvicStretchDone.add(PELVIC_STRETCH_STEPS[pelvicStretchStepIdx].id);
  }
  const nextIdx = getFirstEnabledPelvicStretchIdx(pelvicStretchStepIdx + 1);
  if (nextIdx !== -1) {
    pelvicStretchStepIdx = nextIdx;
    pelvicStretchIsRest = false;
    pelvicStretchRemainSecs = pelvicStretchCfg.secs;
    return true;
  }
  if (pelvicStretchCurrentSet < pelvicStretchCfg.sets) {
    pelvicStretchCurrentSet += 1;
    pelvicStretchStepIdx = getFirstEnabledPelvicStretchIdx(0);
    pelvicStretchIsRest = false;
    pelvicStretchRemainSecs = pelvicStretchCfg.secs;
    return true;
  }
  return false;
}

function nextPelvicStretchStep() {
  if (getEnabledPelvicStretchCount() === 0) return;
  const hasMore = advancePelvicStretchAfterStep(false);
  if (!hasMore) {
    pelvicStretchCurrentSet = 1;
    pelvicStretchStepIdx = getFirstEnabledPelvicStretchIdx(0);
    pelvicStretchIsRest = false;
    pelvicStretchRemainSecs = pelvicStretchCfg.secs;
  }
  renderPelvicStretchSteps();
  renderPelvicStretchTimer();
}

function togglePelvicStretchTimer() {
  if (pelvicStretchTimerId) {
    stopPelvicStretchTimer();
    return;
  }
  if (pelvicTimerId) stopPelvicTimer();
  if (getEnabledPelvicStretchCount() === 0) {
    showToast("実施したいストレッチを1つ以上チェックしてください");
    return;
  }
  if (pelvicStretchRemainSecs <= 0) {
    pelvicStretchDone.clear();
    pelvicStretchCurrentSet = 1;
    pelvicStretchStepIdx = getFirstEnabledPelvicStretchIdx(0);
    pelvicStretchIsRest = false;
    pelvicStretchRemainSecs = pelvicStretchCfg.secs;
  }
  if (!pelvicStretchEnabled[pelvicStretchStepIdx]) {
    pelvicStretchStepIdx = getFirstEnabledPelvicStretchIdx(0);
    pelvicStretchIsRest = false;
    pelvicStretchRemainSecs = pelvicStretchCfg.secs;
  }
  pelvicStretchTimerId = setInterval(() => {
    pelvicStretchRemainSecs -= 1;
    if (pelvicStretchRemainSecs <= 0) {
      if (!pelvicStretchIsRest) {
        const curStep = PELVIC_STRETCH_STEPS[pelvicStretchStepIdx];
        if (curStep) pelvicStretchDone.add(curStep.id);
        const hasNextInSet = getFirstEnabledPelvicStretchIdx(pelvicStretchStepIdx + 1) !== -1;
        const hasNextSet = pelvicStretchCurrentSet < pelvicStretchCfg.sets;
        if (hasNextInSet || hasNextSet) {
          playGentleChime();
          if (pelvicStretchCfg.rest > 0) {
            pelvicStretchIsRest = true;
            pelvicStretchRemainSecs = pelvicStretchCfg.rest;
          } else {
            advancePelvicStretchAfterStep(false);
          }
        } else {
          playGentleChime();
          stopPelvicStretchTimer();
          pelvicStretchRemainSecs = 0;
          if (els.pelvicStretchTimerTitle) {
            els.pelvicStretchTimerTitle.textContent = `✨ 骨盤底・股関節ストレッチ完了！（${getEnabledPelvicStretchCount()}種×${pelvicStretchCfg.sets}セット）`;
          }
          if (els.pelvicStretchTimerMsg) {
            els.pelvicStretchTimerMsg.textContent = "お疲れさまでした！骨盤まわりが温まり、坐骨座りもしやすくなります。";
          }
          renderPelvicStretchSteps();
          showToast("骨盤底・股関節ストレッチ完了しました🦵✨");
          return;
        }
      } else {
        advancePelvicStretchAfterStep(false);
      }
    }
    renderPelvicStretchTimer();
    renderPelvicStretchSteps();
  }, 1000);
  renderPelvicStretchTimer();
  renderPelvicStretchSteps();
}

function renderPelvicStretchSteps() {
  renderPelvicStretchIncludeChecks();
  const list = els.pelvicStretchStepList;
  if (!list) return;
  const enabledSteps = PELVIC_STRETCH_STEPS.filter((_, i) => pelvicStretchEnabled[i]);
  const doneCount = enabledSteps.filter((s) => pelvicStretchDone.has(s.id)).length;
  if (els.pelvicStretchProgressText) {
    els.pelvicStretchProgressText.textContent = `🦵 骨盤底・股関節ストレッチ進捗：${doneCount} / ${enabledSteps.length}`;
  }
  list.innerHTML = "";
  PELVIC_STRETCH_STEPS.forEach((step, idx) => {
    const isEnabled = pelvicStretchEnabled[idx];
    const done = pelvicStretchDone.has(step.id);
    const isActive = isEnabled && !pelvicStretchIsRest && idx === pelvicStretchStepIdx && pelvicStretchTimerId !== null;
    const item = document.createElement("div");
    item.className = `posture-step-item${done ? " is-done" : ""}${isActive ? " is-active" : ""}${!isEnabled ? " is-disabled" : ""}`;
    item.innerHTML = `
      <div class="posture-step-check">${!isEnabled ? "−" : (done ? "✓" : "")}</div>
      <div class="posture-step-body">
        <div class="posture-step-top">
          <h4>${escapeHtml(step.title)}</h4>
          <span class="posture-step-tag">${escapeHtml(step.tag)}</span>
        </div>
        <p>${escapeHtml(step.desc)}</p>
        <span class="posture-step-meta">目安：${escapeHtml(step.meta)}</span>
      </div>
    `;
    item.addEventListener("click", () => {
      if (!isEnabled) return;
      if (pelvicStretchDone.has(step.id)) {
        pelvicStretchDone.delete(step.id);
      } else {
        pelvicStretchDone.add(step.id);
      }
      if (!pelvicStretchTimerId) {
        pelvicStretchStepIdx = idx;
        pelvicStretchRemainSecs = pelvicStretchCfg.secs;
      }
      renderPelvicStretchSteps();
      renderPelvicStretchTimer();
      const nowEnabled = PELVIC_STRETCH_STEPS.filter((_, i) => pelvicStretchEnabled[i]);
      if (nowEnabled.length > 0 && nowEnabled.every((s) => pelvicStretchDone.has(s.id))) {
        showToast("選択中の骨盤底・股関節ストレッチをすべて完了しました🦵✨");
      }
    });
    list.appendChild(item);
  });
}

// --- Seated Full-Body (Neck, Shoulder, Back, Glute, Leg) Stretch Program (16 steps, 100% seated) ---
const SEATED_GLUTE_STEPS = [
  {
    id: "seat_neck_side_r",
    phase: "①【首】首筋・肩上部のこわばり解放",
    shortLabel: "① 首横(右)",
    tag: "首・僧帽筋上部",
    secs: 25,
    title: "① 首の横伸ばし（右側）",
    meta: "25秒（反対の肩を下げてキープ）",
    cue: "左手で頭をやさしく左へ傾け、右手は座面を軽くつかんで右肩を下げる",
    desc: "デスクワークで張りやすい右の首筋〜肩の付け根（僧帽筋上部・斜角筋）を伸ばします。強く引っ張らず、手の重みだけでじんわり伸ばしましょう。"
  },
  {
    id: "seat_neck_side_l",
    phase: "①【首】首筋・肩上部のこわばり解放",
    shortLabel: "② 首横(左)",
    tag: "首・僧帽筋上部",
    secs: 25,
    title: "② 首の横伸ばし（左側）",
    meta: "25秒（反対の肩を下げてキープ）",
    cue: "右手で頭をやさしく右へ傾け、左肩を下げながら長く吐く",
    desc: "左側も同様に首筋を伸ばします。あごが上がりすぎないよう正面を向き、呼吸に合わせて首の力みをほどきます。"
  },
  {
    id: "seat_shoulder_open",
    phase: "②【肩】肩甲骨・胸の可動域アップ",
    shortLabel: "③ 肩甲骨回し",
    tag: "肩・肩甲骨・胸",
    secs: 30,
    title: "③ 座位・肩甲骨ぐるぐる回し＆胸開き",
    meta: "30秒（後ろ回し8〜10回）",
    cue: "両指先を肩に添え、肘で大きな円を描いて後ろへ回しながら胸を開く",
    desc: "巻き肩や猫背で固まった肩甲骨まわりの血流を一気に改善します。肘が後ろを通るときに肩甲骨を中央へ寄せて胸を開くのがポイントです。"
  },
  {
    id: "seat_side_bend",
    phase: "③【腰】体側・背骨・骨盤のゆるめ",
    shortLabel: "④ 体側＆腰のび",
    tag: "腰・わき腹（腰方形筋）",
    secs: 30,
    title: "④ 座位・体側＆腰のびストレッチ（左右交互）",
    meta: "30秒（左右ゆっくり2〜3往復）",
    cue: "片手を頭上へ伸ばし、お尻を座面につけたまま吐きながら反対側へ倒す（半分で左右切替）",
    desc: "腰の横側（腰方形筋）と肋骨まわりを伸ばし、座り姿勢で縮んだ体幹を広げます。お尻が浮かない範囲で気持ちよく伸ばしましょう。"
  },
  {
    id: "seat_spine_twist",
    phase: "③【腰】体側・背骨・骨盤のゆるめ",
    shortLabel: "⑤ 腰ねじり",
    tag: "腰・背骨モビリティ",
    secs: 30,
    title: "⑤ 座位・やさしい腰ねじり（左右交互）",
    meta: "30秒（左右ゆっくり2〜3往復）",
    cue: "坐骨でまっすぐ座り、反対の膝と背もたれに手を添えて胸からゆっくりひねる（半分で左右切替）",
    desc: "背骨（胸椎〜腰椎）の回旋をやさしく取り戻し、腰まわりのこわばりと自律神経の緊張をほぐします。腰だけ急にひねらず胸から回すのがコツです。"
  },
  {
    id: "seat_pelvic_tilt",
    phase: "③【腰】体側・背骨・骨盤のゆるめ",
    shortLabel: "⑥ 骨盤ゆらし",
    tag: "腰・骨盤可動域",
    secs: 30,
    title: "⑥ 座位ペルビックチルト（腰・骨盤ゆらし）",
    meta: "30秒（呼吸に合わせて6〜8往復）",
    cue: "吐いて骨盤を後ろへ丸め、吸って坐骨をまっすぐ立てて胸を軽く開く",
    desc: "両手を太ももに置き、息を吐きながら尾てい骨を丸めて腰〜お尻をゆるめ、吸いながら坐骨で座面を押すように骨盤を立てます。仙骨座りのリセットに最適です。"
  },
  {
    id: "seat_weight_shift",
    phase: "④【尻】お尻の負担軽減・深部ストレッチ＆機能改善",
    shortLabel: "⑦ 坐骨ゆらし",
    tag: "尻・除圧＆血流",
    secs: 30,
    title: "⑦ 坐骨ゆらし＆左右体重シフト",
    meta: "30秒（左右交互にゆっくり5〜6往復）",
    cue: "背筋を軽く伸ばし、左右の坐骨へ交互に体重を移して反対側のお尻を数ミリ浮かせる",
    desc: "右の坐骨に体重を乗せて左のお尻をふわっと浮かせて3秒、次は左へ移して右を浮かせて3秒。坐骨への一点圧迫を交互に抜き、お尻の血流を回復させます。"
  },
  {
    id: "seat_fig4_r",
    phase: "④【尻】お尻の負担軽減・深部ストレッチ＆機能改善",
    shortLabel: "⑧ 4の字(右)",
    tag: "尻・梨状筋",
    secs: 30,
    title: "⑧ 座位4の字ストレッチ（右・梨状筋）",
    meta: "30秒（背筋を伸ばして前傾キープ）",
    cue: "右足首を左膝に乗せ（足首は軽く曲げる）、背筋を伸ばしたまま股関節からゆっくり前傾",
    desc: "座りっぱなしで硬くなりやすい右のお尻の奥（梨状筋・深層外旋六筋）を狙います。背中を丸めず股関節から前に倒し、痛気持ちいい所で呼吸を続けましょう。"
  },
  {
    id: "seat_fig4_l",
    phase: "④【尻】お尻の負担軽減・深部ストレッチ＆機能改善",
    shortLabel: "⑨ 4の字(左)",
    tag: "尻・梨状筋",
    secs: 30,
    title: "⑨ 座位4の字ストレッチ（左・梨状筋）",
    meta: "30秒（背筋を伸ばして前傾キープ）",
    cue: "左足首を右膝に乗せ、吐く息に合わせて左のお尻の奥の力みを抜く",
    desc: "反対側も同様に行います。膝を無理に手で押し下げず、上体の重みでじんわり伸ばすのが坐骨神経を刺激しないコツです。"
  },
  {
    id: "seat_knee_hug_r",
    phase: "④【尻】お尻の負担軽減・深部ストレッチ＆機能改善",
    shortLabel: "⑩ 膝抱え(右)",
    tag: "尻・大殿筋",
    secs: 30,
    title: "⑩ 座位ななめ膝抱え（右・大殿筋）",
    meta: "30秒（反対側の肩方向へ引き寄せ）",
    cue: "右膝を両手で抱え、左肩の方向へ斜めにじんわり引き寄せる",
    desc: "椅子に浅く座り、右膝を「左肩の方向」へ斜めに引き寄せます。4の字ストレッチより広い範囲の大殿筋〜お尻の外側をやさしく伸ばせます。"
  },
  {
    id: "seat_knee_hug_l",
    phase: "④【尻】お尻の負担軽減・深部ストレッチ＆機能改善",
    shortLabel: "⑪ 膝抱え(左)",
    tag: "尻・大殿筋",
    secs: 30,
    title: "⑪ 座位ななめ膝抱え（左・大殿筋）",
    meta: "30秒（反対側の肩方向へ引き寄せ）",
    cue: "左膝を両手で抱え、右肩の方向へ斜めに引き寄せながら深く吐く",
    desc: "反対側も同様に左膝を右肩方向へ引き寄せます。肩の力を抜いてお尻全体のこわばりを取りましょう。"
  },
  {
    id: "seat_glute_squeeze",
    phase: "④【尻】お尻の負担軽減・深部ストレッチ＆機能改善",
    shortLabel: "⑫ お尻締め",
    tag: "尻・大殿筋活性",
    secs: 30,
    title: "⑫ 座位グルートスクイーズ（大殿筋アイソメトリック）",
    meta: "30秒（5秒締める ⇔ 5秒完全脱力 ×3回）",
    cue: "坐骨でまっすぐ座り、お尻に5秒ぎゅっと力を入れて（身長が1cm伸びる感覚）→5秒完全脱力",
    desc: "長時間座ってサボり癖がついた大殿筋（Gluteal Amnesia）を神経レベルで再起動します。締める→緩めるのポンプ作用で血流が改善し、立ち上がり時の腰負担も減らします。"
  },
  {
    id: "seat_hip_abduct",
    phase: "④【尻】お尻の負担軽減・深部ストレッチ＆機能改善",
    shortLabel: "⑬ 外押し活性",
    tag: "尻・中殿筋活性",
    secs: 30,
    title: "⑬ 座位ヒップアブダクション（中殿筋・股関節安定）",
    meta: "30秒（5秒外へ押し合う ⇔ 5秒脱力 ×3回）",
    cue: "両膝の外側に手を当てて軽く押さえながら、膝を外へ開こうと5秒押し合う→5秒脱力",
    desc: "骨盤を左右から支える中殿筋を座ったまま活性化します。お尻の横側がじわっと温まる程度のやさしい力で十分。片側への体重偏りの改善に役立ちます。"
  },
  {
    id: "seat_ham_r",
    phase: "⑤【足】もも裏・ふくらはぎ・足首の血流改善",
    shortLabel: "⑭ もも裏(右)",
    tag: "足・ハムストリングス",
    secs: 30,
    title: "⑭ 座位ハムストリングス伸ばし（右・もも裏）",
    meta: "30秒（かかとを床へ・つま先を立てる）",
    cue: "右脚を前へ伸ばしてかかとを床につけ、背筋を伸ばしたまま股関節から軽く前傾",
    desc: "坐骨に付着するもも裏（ハムストリングス）が硬いと骨盤が後ろへ引っ張られ腰・お尻に負担がかかります。膝は軽く緩めてOK、背筋を保ったまま前傾します。"
  },
  {
    id: "seat_ham_l",
    phase: "⑤【足】もも裏・ふくらはぎ・足首の血流改善",
    shortLabel: "⑮ もも裏(左)",
    tag: "足・ハムストリングス",
    secs: 30,
    title: "⑮ 座位ハムストリングス伸ばし（左・もも裏）",
    meta: "30秒（かかとを床へ・つま先を立てる）",
    cue: "左脚を前へ伸ばしてかかとを床へ、お尻の付け根〜もも裏をじんわり伸ばす",
    desc: "左脚も同様に行います。もも裏の張りが抜けると、坐骨でまっすぐ座りやすくなります。"
  },
  {
    id: "seat_ankle_pump",
    phase: "⑤【足】もも裏・ふくらはぎ・足首の血流改善",
    shortLabel: "⑯ 足首ポンプ",
    tag: "足・ふくらはぎ血流",
    secs: 30,
    title: "⑯ 座位・ふくらはぎ＆足首ポンプ（むくみ流し）",
    meta: "30秒（かかと上げ⇔つま先上げを10〜15回）",
    cue: "かかとを高く上げてふくらはぎをキュッと縮め、下ろしたらつま先を上げてすねを伸ばす",
    desc: "「第2の心臓」と呼ばれるふくらはぎと足首を動かすことで、座りっぱなしで足先にたまった血液・リンパを押し戻し、足の冷えやだるさをスッキリ解消します。"
  }
];

const SEATED_GLUTE_PRESETS = {
  allbody: {
    label: "🌟 全身スッキリ（首・肩・腰・尻・足）",
    // ①首右 ②首左 ③肩甲骨 ④体側 ⑤腰ねじり ⑥骨盤 ⑦坐骨 ⑧4の字右 ⑨4の字左 ⑯足首ポンプ
    enabled: [true, true, true, true, true, true, true, true, true, false, false, false, false, false, false, true],
    secs: 25,
    sets: 1,
    rest: 3
  },
  glute: {
    label: "🍑 お尻・腰 負担軽減＆機能改善",
    // ⑥骨盤 ⑦坐骨 ⑧4の字右 ⑨4の字左 ⑩膝抱え右 ⑪膝抱え左 ⑫お尻締め ⑬外押し ⑭もも裏右 ⑮もも裏左
    enabled: [false, false, false, false, false, true, true, true, true, true, true, true, true, true, true, false],
    secs: 30,
    sets: 1,
    rest: 4
  },
  upper: {
    label: "💻 首・肩・腰 デスクワーク集中",
    // ①首右 ②首左 ③肩甲骨 ④体側 ⑤腰ねじり ⑥骨盤
    enabled: [true, true, true, true, true, true, false, false, false, false, false, false, false, false, false, false],
    secs: 25,
    sets: 1,
    rest: 3
  },
  full: {
    label: "🔄 全16種フルプログラム（首〜足）",
    enabled: [true, true, true, true, true, true, true, true, true, true, true, true, true, true, true, true],
    secs: 25,
    sets: 1,
    rest: 4
  }
};

function loadSeatedGluteEnabled() {
  const raw = safeGetStorage(SEATED_GLUTE_ENABLED_KEY);
  if (raw) {
    try {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed) && parsed.length === SEATED_GLUTE_STEPS.length) {
        return parsed.map(Boolean);
      }
    } catch (_) { /* ignore */ }
  }
  return SEATED_GLUTE_PRESETS.allbody.enabled.slice();
}

const seatedGluteDone = new Set();
let seatedGluteEnabled = loadSeatedGluteEnabled();
let seatedGluteCfg = loadTimerCfg(SEATED_GLUTE_CFG_KEY, { secs: 25, sets: 1, rest: 3 });
seatedGluteCfg.secs = clampInt(seatedGluteCfg.secs, 15, 120, 25);
seatedGluteCfg.sets = clampInt(seatedGluteCfg.sets, 1, 3, 1);
seatedGluteCfg.rest = clampInt(seatedGluteCfg.rest, 0, 20, 3);
const _savedSgPreset = safeGetStorage(SEATED_GLUTE_PRESET_KEY);
let seatedGlutePreset = (_savedSgPreset && (SEATED_GLUTE_PRESETS[_savedSgPreset] || _savedSgPreset === "custom"))
  ? _savedSgPreset
  : "allbody";

let seatedGluteStepIdx = 0;
let seatedGluteCurrentSet = 1;
let seatedGluteRemainSecs = seatedGluteCfg.secs;
let seatedGluteIsRest = false;
let seatedGluteTimerId = null;

function getFirstEnabledSeatedGluteIdx(fromIdx = 0) {
  for (let i = fromIdx; i < SEATED_GLUTE_STEPS.length; i++) {
    if (seatedGluteEnabled[i]) return i;
  }
  return -1;
}

function getEnabledSeatedGluteCount() {
  return seatedGluteEnabled.filter(Boolean).length;
}

function syncSeatedGluteCfgInputs() {
  if (els.seatedGluteSecsInput) els.seatedGluteSecsInput.value = String(seatedGluteCfg.secs);
  if (els.seatedGluteSetsInput) els.seatedGluteSetsInput.value = String(seatedGluteCfg.sets);
  if (els.seatedGluteRestInput) els.seatedGluteRestInput.value = String(seatedGluteCfg.rest);
}

function renderSeatedGlutePresets() {
  const bar = els.seatedGlutePresetBar;
  if (!bar) return;
  bar.querySelectorAll("[data-sg-preset]").forEach((btn) => {
    btn.classList.toggle("is-active", btn.dataset.sgPreset === seatedGlutePreset);
  });
}

function applySeatedGlutePreset(presetKey) {
  const preset = SEATED_GLUTE_PRESETS[presetKey];
  if (!preset) return;
  stopSeatedGluteTimer();
  seatedGlutePreset = presetKey;
  seatedGluteEnabled = preset.enabled.slice();
  seatedGluteCfg = { secs: preset.secs, sets: preset.sets, rest: preset.rest };
  safeSetStorage(SEATED_GLUTE_PRESET_KEY, presetKey);
  safeSetStorage(SEATED_GLUTE_ENABLED_KEY, JSON.stringify(seatedGluteEnabled));
  safeSetStorage(SEATED_GLUTE_CFG_KEY, JSON.stringify(seatedGluteCfg));
  syncSeatedGluteCfgInputs();
  seatedGluteCurrentSet = 1;
  seatedGluteIsRest = false;
  const firstIdx = getFirstEnabledSeatedGluteIdx(0);
  seatedGluteStepIdx = firstIdx === -1 ? 0 : firstIdx;
  seatedGluteRemainSecs = seatedGluteCfg.secs;
  renderSeatedGlutePresets();
  renderSeatedGluteSteps();
  renderSeatedGluteTimer();
  showToast(`${preset.label}コースに切り替えました`);
}

function updateSeatedGluteCfg(partial) {
  seatedGluteCfg = {
    secs: clampInt(partial.secs !== undefined ? partial.secs : seatedGluteCfg.secs, 15, 120, 30),
    sets: clampInt(partial.sets !== undefined ? partial.sets : seatedGluteCfg.sets, 1, 3, 1),
    rest: clampInt(partial.rest !== undefined ? partial.rest : seatedGluteCfg.rest, 0, 20, 4)
  };
  seatedGlutePreset = "custom";
  safeSetStorage(SEATED_GLUTE_PRESET_KEY, seatedGlutePreset);
  safeSetStorage(SEATED_GLUTE_CFG_KEY, JSON.stringify(seatedGluteCfg));
  syncSeatedGluteCfgInputs();
  renderSeatedGlutePresets();
  if (!seatedGluteTimerId) {
    seatedGluteRemainSecs = seatedGluteCfg.secs;
    seatedGluteIsRest = false;
    seatedGluteCurrentSet = 1;
  }
  renderSeatedGluteTimer();
}

const SEATED_GLUTE_PARTS = [
  { key: "neck",     label: "首", indices: [0, 1] },
  { key: "shoulder", label: "肩", indices: [2] },
  { key: "back",     label: "腰", indices: [3, 4, 5] },
  { key: "glute",    label: "尻", indices: [6, 7, 8, 9, 10, 11, 12] },
  { key: "leg",      label: "足", indices: [13, 14, 15] }
];

function renderSeatedGlutePartChips() {
  const wrap = els.seatedGlutePartChips;
  if (!wrap) return;
  wrap.innerHTML = "";
  SEATED_GLUTE_PARTS.forEach((part) => {
    const onCount = part.indices.filter((i) => seatedGluteEnabled[i]).length;
    const allOn = onCount === part.indices.length;
    const partial = onCount > 0 && !allOn;
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = `seated-part-chip${allOn ? " is-on" : (partial ? " is-partial" : "")}`;
    btn.textContent = `${part.label} (${onCount}/${part.indices.length})`;
    btn.title = `${part.label}の種目をまとめて${allOn ? "OFF" : "ON"}にする`;
    btn.addEventListener("click", () => {
      const nextVal = !allOn;
      part.indices.forEach((i) => {
        seatedGluteEnabled[i] = nextVal;
      });
      seatedGlutePreset = "custom";
      safeSetStorage(SEATED_GLUTE_PRESET_KEY, seatedGlutePreset);
      safeSetStorage(SEATED_GLUTE_ENABLED_KEY, JSON.stringify(seatedGluteEnabled));
      stopSeatedGluteTimer();
      seatedGluteCurrentSet = 1;
      seatedGluteIsRest = false;
      const firstIdx = getFirstEnabledSeatedGluteIdx(0);
      seatedGluteStepIdx = firstIdx === -1 ? 0 : firstIdx;
      seatedGluteRemainSecs = seatedGluteCfg.secs;
      renderSeatedGlutePresets();
      renderSeatedGluteSteps();
      renderSeatedGluteTimer();
    });
    wrap.appendChild(btn);
  });
}

function renderSeatedGluteIncludeChecks() {
  renderSeatedGlutePartChips();
  const wrap = els.seatedGluteIncludeChecks;
  if (!wrap) return;
  wrap.innerHTML = "";
  SEATED_GLUTE_STEPS.forEach((step, idx) => {
    const lbl = document.createElement("label");
    lbl.className = `tool-include-chip${seatedGluteEnabled[idx] ? " is-on" : ""}`;
    lbl.innerHTML = `<input type="checkbox" ${seatedGluteEnabled[idx] ? "checked" : ""} /><span>${escapeHtml(step.shortLabel)}</span>`;
    const cb = lbl.querySelector("input");
    cb.addEventListener("change", () => {
      seatedGluteEnabled[idx] = cb.checked;
      seatedGlutePreset = "custom";
      safeSetStorage(SEATED_GLUTE_PRESET_KEY, seatedGlutePreset);
      safeSetStorage(SEATED_GLUTE_ENABLED_KEY, JSON.stringify(seatedGluteEnabled));
      stopSeatedGluteTimer();
      seatedGluteCurrentSet = 1;
      seatedGluteIsRest = false;
      const firstIdx = getFirstEnabledSeatedGluteIdx(0);
      seatedGluteStepIdx = firstIdx === -1 ? 0 : firstIdx;
      seatedGluteRemainSecs = seatedGluteCfg.secs;
      renderSeatedGlutePresets();
      renderSeatedGluteSteps();
      renderSeatedGluteTimer();
    });
    wrap.appendChild(lbl);
  });
}

function renderSeatedGluteTimer() {
  if (!els.seatedGluteTimerDisplay) return;
  const enabledCount = getEnabledSeatedGluteCount();
  if (enabledCount === 0) {
    els.seatedGluteTimerDisplay.textContent = "--:--";
    if (els.seatedGluteTimerBar) els.seatedGluteTimerBar.style.width = "0%";
    if (els.seatedGluteTimerTitle) els.seatedGluteTimerTitle.textContent = "🪑 座ったままストレッチ（種目が未選択です）";
    if (els.seatedGluteTimerMsg) els.seatedGluteTimerMsg.textContent = "上のコースまたはチェックボックスから種目を1つ以上選んでください。";
    if (els.seatedGluteTimerStartBtn) els.seatedGluteTimerStartBtn.textContent = "▶ スタート";
    if (typeof updateExerciseAnimStage === "function") {
      updateExerciseAnimStage(els.seatedGluteAnimStage, {
        animId: "rest_relax",
        state: "rest",
        badgeText: "未選択",
        captionText: "実施したい種目をチェックすると動きが表示されます"
      });
    }
    return;
  }
  if (!seatedGluteEnabled[seatedGluteStepIdx]) {
    const first = getFirstEnabledSeatedGluteIdx(0);
    if (first !== -1) {
      seatedGluteStepIdx = first;
      seatedGluteRemainSecs = seatedGluteCfg.secs;
    }
  }
  const step = SEATED_GLUTE_STEPS[seatedGluteStepIdx] || SEATED_GLUTE_STEPS[0];
  const enabledIndices = SEATED_GLUTE_STEPS.map((_, i) => i).filter((i) => seatedGluteEnabled[i]);
  const posInEnabled = Math.max(1, enabledIndices.indexOf(seatedGluteStepIdx) + 1);
  const progressTag = `[${posInEnabled}/${enabledCount}] `;
  const totalSecs = seatedGluteIsRest ? Math.max(1, seatedGluteCfg.rest) : seatedGluteCfg.secs;
  const setSuffix = seatedGluteCfg.sets > 1 ? `（${seatedGluteCurrentSet}/${seatedGluteCfg.sets}セット）` : "";
  const isCompleted = !seatedGluteTimerId && seatedGluteRemainSecs === 0;
  els.seatedGluteTimerDisplay.textContent = formatTimerClock(seatedGluteRemainSecs);
  if (els.seatedGluteTimerBar) {
    els.seatedGluteTimerBar.style.width = `${Math.round((seatedGluteRemainSecs / totalSecs) * 100)}%`;
  }
  if (els.seatedGluteTimerTitle) {
    if (isCompleted) {
      els.seatedGluteTimerTitle.textContent = `✨ 座ったままストレッチ完了！（${enabledCount}種×${seatedGluteCfg.sets}セット）`;
    } else if (seatedGluteIsRest) {
      els.seatedGluteTimerTitle.textContent = `🌿 次の種目へ準備中...${setSuffix}`;
    } else {
      els.seatedGluteTimerTitle.textContent = `🪑 ${progressTag}${step.title}${setSuffix}`;
    }
  }
  if (els.seatedGluteTimerMsg) {
    if (isCompleted) {
      els.seatedGluteTimerMsg.textContent = "お疲れさまでした！首・肩・腰・尻・足の血流と動きがスッキリ整いました。";
    } else if (seatedGluteIsRest) {
      const nextIdx = getFirstEnabledSeatedGluteIdx(seatedGluteStepIdx + 1);
      const nextStep = nextIdx !== -1
        ? SEATED_GLUTE_STEPS[nextIdx]
        : (seatedGluteCurrentSet < seatedGluteCfg.sets ? SEATED_GLUTE_STEPS[getFirstEnabledSeatedGluteIdx(0)] : null);
      els.seatedGluteTimerMsg.textContent = nextStep ? `つぎ：${nextStep.title}` : "まもなく完了です";
    } else if (seatedGluteTimerId) {
      els.seatedGluteTimerMsg.textContent = step.cue;
    } else {
      const totalSteps = enabledCount * seatedGluteCfg.sets;
      const estSecs = totalSteps * seatedGluteCfg.secs + Math.max(0, totalSteps - 1) * seatedGluteCfg.rest;
      const setsText = seatedGluteCfg.sets > 1 ? ` × ${seatedGluteCfg.sets}セット` : "";
      els.seatedGluteTimerMsg.textContent = `選択中の ${enabledCount}種（各${seatedGluteCfg.secs}秒${setsText}・合計約${formatTimerClock(estSecs)}）を着席したままチャイムで案内します。`;
    }
  }
  if (els.seatedGluteTimerStartBtn) {
    els.seatedGluteTimerStartBtn.textContent = seatedGluteTimerId ? "⏸ 一時停止" : "▶ スタート";
  }
  if (typeof updateExerciseAnimStage === "function") {
    updateExerciseAnimStage(els.seatedGluteAnimStage, {
      animId: seatedGluteIsRest || isCompleted ? "rest_relax" : step.id,
      state: seatedGluteIsRest ? "rest" : (seatedGluteTimerId ? "playing" : (isCompleted ? "done" : "preview")),
      badgeText: seatedGluteIsRest ? "🌿 休憩中" : (seatedGluteTimerId ? "● 実行中" : (isCompleted ? "✨ 完了" : "▶ 動きプレビュー")),
      captionText: seatedGluteIsRest ? "呼吸を整えて次のストレッチへ準備しましょう" : (isCompleted ? "お疲れさまでした！ひと呼吸おいて楽に座りましょう" : step.cue)
    });
  }
}

function stopSeatedGluteTimer() {
  if (seatedGluteTimerId) {
    clearInterval(seatedGluteTimerId);
    seatedGluteTimerId = null;
  }
  renderSeatedGluteTimer();
  renderSeatedGluteSteps();
}

function resetSeatedGluteTimer() {
  stopSeatedGluteTimer();
  const firstIdx = getFirstEnabledSeatedGluteIdx(0);
  seatedGluteStepIdx = firstIdx === -1 ? 0 : firstIdx;
  seatedGluteCurrentSet = 1;
  seatedGluteIsRest = false;
  seatedGluteRemainSecs = seatedGluteCfg.secs;
  renderSeatedGluteTimer();
  renderSeatedGluteSteps();
}

function advanceSeatedGluteAfterStep(markDone = false) {
  if (markDone && SEATED_GLUTE_STEPS[seatedGluteStepIdx]) {
    seatedGluteDone.add(SEATED_GLUTE_STEPS[seatedGluteStepIdx].id);
  }
  const nextIdx = getFirstEnabledSeatedGluteIdx(seatedGluteStepIdx + 1);
  if (nextIdx !== -1) {
    seatedGluteStepIdx = nextIdx;
    seatedGluteIsRest = false;
    seatedGluteRemainSecs = seatedGluteCfg.secs;
    return true;
  }
  if (seatedGluteCurrentSet < seatedGluteCfg.sets) {
    seatedGluteCurrentSet += 1;
    seatedGluteStepIdx = getFirstEnabledSeatedGluteIdx(0);
    seatedGluteIsRest = false;
    seatedGluteRemainSecs = seatedGluteCfg.secs;
    return true;
  }
  return false;
}

function nextSeatedGluteStep() {
  if (getEnabledSeatedGluteCount() === 0) return;
  const hasMore = advanceSeatedGluteAfterStep(false);
  if (!hasMore) {
    seatedGluteCurrentSet = 1;
    seatedGluteStepIdx = getFirstEnabledSeatedGluteIdx(0);
    seatedGluteIsRest = false;
    seatedGluteRemainSecs = seatedGluteCfg.secs;
  }
  renderSeatedGluteSteps();
  renderSeatedGluteTimer();
}

function toggleSeatedGluteTimer() {
  if (seatedGluteTimerId) {
    stopSeatedGluteTimer();
    return;
  }
  if (getEnabledSeatedGluteCount() === 0) {
    showToast("実施したい種目を1つ以上チェックしてください");
    return;
  }
  if (seatedGluteRemainSecs <= 0) {
    seatedGluteDone.clear();
    seatedGluteCurrentSet = 1;
    seatedGluteStepIdx = getFirstEnabledSeatedGluteIdx(0);
    seatedGluteIsRest = false;
    seatedGluteRemainSecs = seatedGluteCfg.secs;
  }
  if (!seatedGluteEnabled[seatedGluteStepIdx]) {
    seatedGluteStepIdx = getFirstEnabledSeatedGluteIdx(0);
    seatedGluteIsRest = false;
    seatedGluteRemainSecs = seatedGluteCfg.secs;
  }
  seatedGluteTimerId = setInterval(() => {
    seatedGluteRemainSecs -= 1;
    if (seatedGluteRemainSecs <= 0) {
      if (!seatedGluteIsRest) {
        const curStep = SEATED_GLUTE_STEPS[seatedGluteStepIdx];
        if (curStep) seatedGluteDone.add(curStep.id);
        const hasNextInSet = getFirstEnabledSeatedGluteIdx(seatedGluteStepIdx + 1) !== -1;
        const hasNextSet = seatedGluteCurrentSet < seatedGluteCfg.sets;
        if (hasNextInSet || hasNextSet) {
          playGentleChime();
          if (seatedGluteCfg.rest > 0) {
            seatedGluteIsRest = true;
            seatedGluteRemainSecs = seatedGluteCfg.rest;
          } else {
            advanceSeatedGluteAfterStep(false);
          }
        } else {
          playGentleChime();
          seatedGluteRemainSecs = 0;
          seatedGluteIsRest = false;
          stopSeatedGluteTimer();
          showToast("座ったままストレッチを完了しました🪑✨");
          return;
        }
      } else {
        advanceSeatedGluteAfterStep(false);
      }
    }
    renderSeatedGluteTimer();
    renderSeatedGluteSteps();
  }, 1000);
  renderSeatedGluteTimer();
  renderSeatedGluteSteps();
}

function renderSeatedGluteSteps() {
  renderSeatedGluteIncludeChecks();
  const list = els.seatedGluteStepList;
  if (!list) return;
  const enabledSteps = SEATED_GLUTE_STEPS.filter((_, i) => seatedGluteEnabled[i]);
  const doneCount = enabledSteps.filter((s) => seatedGluteDone.has(s.id)).length;
  if (els.seatedGluteProgressText) {
    els.seatedGluteProgressText.textContent = `🪑 座ったままストレッチ進捗：${doneCount} / ${enabledSteps.length}`;
  }
  list.innerHTML = "";
  let lastPhase = "";
  SEATED_GLUTE_STEPS.forEach((step, idx) => {
    if (step.phase !== lastPhase) {
      lastPhase = step.phase;
      const ph = document.createElement("div");
      ph.className = "seated-phase-header";
      ph.textContent = step.phase;
      list.appendChild(ph);
    }
    const isEnabled = seatedGluteEnabled[idx];
    const done = seatedGluteDone.has(step.id);
    const isActive = isEnabled && !seatedGluteIsRest && idx === seatedGluteStepIdx && seatedGluteTimerId !== null;
    const item = document.createElement("div");
    item.className = `posture-step-item${done ? " is-done" : ""}${isActive ? " is-active" : ""}${!isEnabled ? " is-disabled" : ""}`;
    item.innerHTML = `
      <div class="posture-step-check">${!isEnabled ? "−" : (done ? "✓" : "")}</div>
      <div class="posture-step-body">
        <div class="posture-step-top">
          <h4>${escapeHtml(step.title)}</h4>
          <span class="posture-step-tag">${escapeHtml(step.tag)}</span>
        </div>
        <p>${escapeHtml(step.desc)}</p>
        <span class="posture-step-meta">目安：${escapeHtml(step.meta)}</span>
      </div>
    `;
    item.addEventListener("click", () => {
      if (!isEnabled) return;
      if (seatedGluteDone.has(step.id)) {
        seatedGluteDone.delete(step.id);
      } else {
        seatedGluteDone.add(step.id);
      }
      if (!seatedGluteTimerId) {
        seatedGluteStepIdx = idx;
        seatedGluteRemainSecs = seatedGluteCfg.secs;
      }
      renderSeatedGluteSteps();
      renderSeatedGluteTimer();
      const nowEnabled = SEATED_GLUTE_STEPS.filter((_, i) => seatedGluteEnabled[i]);
      if (nowEnabled.length > 0 && nowEnabled.every((s) => seatedGluteDone.has(s.id))) {
        showToast("選択中の座ったままストレッチをすべて完了しました🪑✨");
      }
    });
    list.appendChild(item);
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
  if (pelvicStretchTimerId) stopPelvicStretchTimer();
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

// Hourly Chest-Open & Chin-Tuck Reminder Timer (default 60 min, wall-clock accurate even in background tabs)
let postureHourlyTotalSecs = 60 * 60;
let postureHourlyRemainSecs = postureHourlyTotalSecs;
let postureHourlyEndAt = 0;
let postureHourlyTimerId = null;

function renderPostureHourlyTimer() {
  if (!els.postureHourlyTimerDisplay) return;
  const clockStr = formatTimerClock(postureHourlyRemainSecs);
  els.postureHourlyTimerDisplay.textContent = clockStr;
  if (els.postureHourlyTimerBar) {
    els.postureHourlyTimerBar.style.width = `${Math.round((postureHourlyRemainSecs / Math.max(1, postureHourlyTotalSecs)) * 100)}%`;
  }
  if (els.postureHourlyStartBtn) {
    els.postureHourlyStartBtn.textContent = postureHourlyTimerId ? "⏸ 一時停止" : "▶ スタート";
  }
  if (els.postureHourlyCountBadge) {
    const day = getDayData();
    const count = day?.postureResetCount || 0;
    els.postureHourlyCountBadge.textContent = `本日 ${count}回実践`;
    els.postureHourlyCountBadge.classList.toggle("has-count", count > 0);
  }
  if (els.postureHourlyLivePill) {
    els.postureHourlyLivePill.hidden = !postureHourlyTimerId;
    if (postureHourlyTimerId) {
      els.postureHourlyLivePill.textContent = `🧍 胸開き・あご引き ${clockStr}`;
    }
  }
}

function stopPostureHourlyTimer() {
  if (postureHourlyTimerId) {
    if (postureHourlyEndAt > 0) {
      postureHourlyRemainSecs = Math.max(0, Math.ceil((postureHourlyEndAt - Date.now()) / 1000));
    }
    clearInterval(postureHourlyTimerId);
    postureHourlyTimerId = null;
    postureHourlyEndAt = 0;
  }
  renderPostureHourlyTimer();
}

function formatPostureHourlyIntervalLabel() {
  const mins = Math.round(postureHourlyTotalSecs / 60);
  return mins === 60 ? "1時間" : `${mins}分`;
}

function resetPostureHourlyTimer(mins = null) {
  stopPostureHourlyTimer();
  if (mins !== null) {
    postureHourlyTotalSecs = mins * 60;
  }
  postureHourlyRemainSecs = postureHourlyTotalSecs;
  if (els.postureHourlyTimerMsg) {
    const label = formatPostureHourlyIntervalLabel();
    els.postureHourlyTimerMsg.textContent = `起動しておくと${label}ごとにチャイムでお知らせし、「胸開き＆チンタック（約1分）」をすぐ実践できます（画面を閉じても継続）。`;
  }
  renderPostureHourlyTimer();
}

function tickPostureHourlyTimer() {
  if (!postureHourlyTimerId) return;
  postureHourlyRemainSecs = Math.max(0, Math.ceil((postureHourlyEndAt - Date.now()) / 1000));
  renderPostureHourlyTimer();
  if (postureHourlyRemainSecs <= 0) {
    const label = formatPostureHourlyIntervalLabel();
    playGentleChime();
    applyPosturePreset("hourly_quick", true);
    if (typeof Notification !== "undefined" && Notification.permission === "granted" && safeGetStorage(NOTIFY_KEY) === "on") {
      try {
        new Notification("⏰ 胸開き＆チンタックの時間です", {
          body: `${label}経過しました！約1分の胸開き＆チンタックで猫背・スマホ首をリセットしましょう。`
        });
      } catch {
        // Ignore notification failure
      }
    }
    showToast(`⏰ ${label}経過！胸開き＆チンタック（約1分）で猫背・スマホ首をリセットしましょう🧍`);
    const shouldRepeat = Boolean(els.postureHourlyRepeat && els.postureHourlyRepeat.checked);
    if (shouldRepeat) {
      postureHourlyRemainSecs = postureHourlyTotalSecs;
      postureHourlyEndAt = Date.now() + postureHourlyTotalSecs * 1000;
      if (els.postureHourlyTimerMsg) {
        els.postureHourlyTimerMsg.textContent = `✨ 時間です！上の「▶ スタート」で胸開き＆チンタックを実践しましょう（次の${label}を自動計測中）。`;
      }
      renderPostureHourlyTimer();
    } else {
      stopPostureHourlyTimer();
      if (els.postureHourlyTimerMsg) {
        els.postureHourlyTimerMsg.textContent = "✨ 時間です！上の「▶ スタート」で胸開き＆チンタック（約1分）を実践しましょう。";
      }
    }
  }
}

function togglePostureHourlyTimer() {
  if (postureHourlyTimerId) {
    stopPostureHourlyTimer();
    return;
  }
  if (postureHourlyRemainSecs <= 0) {
    postureHourlyRemainSecs = postureHourlyTotalSecs;
  }
  if (typeof unlockAudioCtx === "function") unlockAudioCtx();
  postureHourlyEndAt = Date.now() + postureHourlyRemainSecs * 1000;
  if (els.postureHourlyTimerMsg) {
    els.postureHourlyTimerMsg.textContent = "計測中（別タブ作業中でも正確に計測します）。時間になったらチャイムでお知らせします🧍";
  }
  postureHourlyTimerId = setInterval(tickPostureHourlyTimer, 1000);
  renderPostureHourlyTimer();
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
