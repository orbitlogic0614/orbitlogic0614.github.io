// ============================================================
// dashboard.js — カレンダー・バロメーター・習慣・体調・分析・受診用メモ
// ============================================================
"use strict";

function renderBarometerAndScore() {
  const day = getDayData();
  const score = calcDayScore(day);
  const baro = calcBarometer(day);

  // Barometer UI (max 120%)
  if (baro) {
    els.barometerValue.textContent = `${baro.pct}%`;
    els.barometerFill.style.width = `${Math.min(100, Math.round((baro.pct / 120) * 100))}%`;
    els.barometerFill.className = `barometer-fill ${baro.levelClass}`;
    els.barometerStatus.textContent = `状態：${baro.label}（最大120%）`;
  } else {
    els.barometerValue.textContent = "--%";
    els.barometerFill.style.width = "0%";
    els.barometerFill.className = "barometer-fill";
    els.barometerStatus.textContent = "体調を記録すると表示（最大120%）";
  }

  // Score UI (max 140 pts: base 100 + bonus 20 + MMC 20)
  els.scoreValue.innerHTML = `${score.total}<small>点</small>`;
  els.scoreFill.style.width = `${Math.min(100, Math.round((score.total / 140) * 100))}%`;
  els.scoreBreakdown.textContent = score.mode === "simple"
    ? `習慣 ${score.habitPts}/70・リズム ${score.rhythmPts}/30・ボーナス +${score.bonusPts}/20・MMC +${score.mmcPts}/20`
    : `習慣 ${score.habitPts}/50・予定 ${score.schedulePts}/30・リズム ${score.rhythmPts}/20・ボーナス +${score.bonusPts}/20・MMC +${score.mmcPts}/20`;

  let rank = "マイペース";
  let msg = "🫧 まずは朝イチの水や深呼吸から。できることから1つずつで大丈夫です。";
  if (baro && baro.pct < 35) {
    rank = "休息優先";
    msg = "🌿 体調が少し重めのようです。今日は点数にこだわらず、お腹を温めて休むことを最優先にしましょう。";
  } else if (score.total >= 120) {
    rank = "SS 完璧マスター✨";
    msg = "🏆 120点超え！MMCのお掃除リズムまで完璧に整っています！";
  } else if (score.total >= 105) {
    rank = "S 超絶好調✨";
    msg = "🌟 100点超えの絶好調ペース！朝のルーティンや着席対策までバッチリです！";
  } else if (score.total >= 80) {
    rank = "A ばっちり";
    msg = "🌿 とても良いリズムで整っています！この心地よいペースを大切にしましょう。";
  } else if (score.total >= 55) {
    rank = "B いい調子";
    msg = "☀️ 良いペースです。無理のない範囲で水分補給や立ち上がりリセットを続けましょう。";
  } else if (score.total >= 30) {
    rank = "C コツコツ";
    msg = "🌱 マイペースでOKです。朝の水・みそ汁・深呼吸などできそうなものから試してみてください。";
  }
  els.scoreRankBadge.textContent = rank;
  els.scoreMessage.textContent = msg;

  renderTrendChart();
  renderTopHabitsInsight();
  renderTriggerInsight();
  if (typeof renderMedsTracker === "function") {
    renderMedsTracker();
  }
  if (typeof updateMountainClimber === "function") {
    updateMountainClimber();
  }
}

function renderTrendChart() {
  const container = els.trendChart;
  container.innerHTML = "";
  const baseDate = parseDateKey(currentDateKey);

  for (let offset = -6; offset <= 0; offset++) {
    const d = new Date(baseDate);
    d.setDate(d.getDate() + offset);
    const key = formatDateKey(d);
    const saved = store.days[key];
    const baro = calcBarometer(saved);
    const score = calcDayScore(saved, getAppMode(), key);
    const hasSimpleMeals = saved?.simpleMeals && (
      Boolean(saved.simpleMeals.breakfast || saved.simpleMeals.lunch || saved.simpleMeals.dinner) ||
      (Array.isArray(saved.simpleMeals.snacks) && saved.simpleMeals.snacks.some(Boolean))
    );
    const hasAnyAction = saved && (
      (getAppMode() === "schedule" && saved.events && saved.events.length > 0) ||
      Object.values(saved.habits || {}).some(Boolean) ||
      hasSimpleMeals ||
      (saved.checkin && (saved.checkin.water > 0 || Boolean(saved.checkin.sleepQuality)))
    );

    const col = document.createElement("div");
    col.className = `trend-col${key === currentDateKey ? " is-active" : ""}`;
    col.title = `${d.getMonth() + 1}/${d.getDate()} — 体調:${baro ? baro.pct + "%" : "未記録"} / 採点:${hasAnyAction ? score.total + "点" : "未記録"}`;

    const barsWrap = document.createElement("div");
    barsWrap.className = "trend-bars";

    const bodyBar = document.createElement("div");
    bodyBar.className = `trend-bar bar-body${baro ? "" : " is-empty"}`;
    bodyBar.style.height = baro ? `${Math.max(8, Math.round((Math.min(120, baro.pct) / 120) * 52))}px` : "3px";

    const scoreBar = document.createElement("div");
    scoreBar.className = `trend-bar bar-score${hasAnyAction && score.total > 0 ? "" : " is-empty"}`;
    scoreBar.style.height = hasAnyAction && score.total > 0 ? `${Math.max(8, Math.round((Math.min(140, score.total) / 140) * 52))}px` : "3px";

    barsWrap.appendChild(bodyBar);
    barsWrap.appendChild(scoreBar);

    const label = document.createElement("span");
    label.className = "trend-day";
    label.textContent = `${d.getDate()}日`;

    col.appendChild(barsWrap);
    col.appendChild(label);

    col.addEventListener("click", () => {
      currentDateKey = key;
      syncCalendarToDate(key);
      renderAll();
    });

    container.appendChild(col);
  }
}

function inferRecommendedPhase() {
  const end = parseDateKey(currentDateKey);
  let logged = 0;
  let constipDays = 0;
  let bloatDays = 0;
  let strongBloatDays = 0;
  let stressOrSleepDays = 0;
  let upperSignDays = 0;
  let goodDays = 0;

  for (let offset = -6; offset <= 0; offset++) {
    const d = new Date(end);
    d.setDate(d.getDate() + offset);
    const saved = store.days[formatDateKey(d)];
    if (!saved || !saved.checkin) continue;
    const c = saved.checkin;
    const nb = normalizeBowel(c.bowel);
    const tags = Array.isArray(saved.tags) ? saved.tags : [];
    const hasLog = Boolean(nb || c.bloating || c.pain || c.stress || c.mood || c.sleepy || c.posture);
    if (!hasLog) continue;
    logged += 1;

    if (nb === "none" || nb === "b1" || nb === "b2") constipDays += 1;
    if (c.bloating === "mild" || c.bloating === "strong") bloatDays += 1;
    if (c.bloating === "strong" || tags.includes("after_meal_bloat") || tags.includes("school_gas")) strongBloatDays += 1;
    if (c.stress === "high" || (c.sleepQuality && Number(c.sleepQuality) <= 2)) stressOrSleepDays += 1;
    if (c.sleepy === "strong" || c.posture === "strong" || tags.includes("clench") || tags.includes("brain_fog")) upperSignDays += 1;

    const baro = calcBarometer(saved);
    const isGoodBowel = !nb || nb === "b3" || nb === "b4" || nb === "b5";
    const isCalmBloat = !c.bloating || c.bloating === "none";
    if (baro && baro.pct >= 70 && isGoodBowel && isCalmBloat) goodDays += 1;
  }

  if (logged < 2) {
    return { phase: "p1", reason: "記録がまだ少ないため、まずは上流の消化力・自律神経（Phase 1）から始めるのがおすすめです。" };
  }
  if (goodDays >= 3 && constipDays === 0 && strongBloatDays === 0) {
    return { phase: "p4", reason: `直近7日で安定した日が${goodDays}日あります。再導入や体力づくり（Phase 4）へ進める状態です。` };
  }
  if (stressOrSleepDays >= 3 || upperSignDays >= 3) {
    return { phase: "p1", reason: "緊張・寝不足・食後の眠気や噛みしめ/猫背が目立つため、まずは自律神経×上流の消化力（Phase 1）がおすすめです。" };
  }
  if (constipDays >= 2) {
    return { phase: "p2", reason: `直近7日で便秘傾向が${constipDays}日あるため、まず出口の開通とMMC起動（Phase 2）を優先するのがおすすめです。` };
  }
  if (bloatDays >= 2 || strongBloatDays >= 2) {
    return { phase: "p3", reason: `直近7日で張り・ガスが${Math.max(bloatDays, strongBloatDays)}日出ているため、2〜4週間限定のガス鎮静（Phase 3）が合っています。` };
  }
  return { phase: "p1", reason: "まずは土台となる消化力・自律神経（Phase 1）を整えながら記録を続けましょう。" };
}

function renderPhaseSymptomGuide(currentPhaseKey) {
  if (els.habitPhaseSuggest) {
    const rec = inferRecommendedPhase();
    const recMeta = IBS_PHASES[rec.phase];
    els.habitPhaseSuggest.hidden = false;
    if (rec.phase === currentPhaseKey) {
      els.habitPhaseSuggest.innerHTML = `<span>🩺 <strong>直近7日の症状と一致しています（${escapeHtml(recMeta.short)}）</strong>：${escapeHtml(rec.reason)}</span>`;
    } else {
      els.habitPhaseSuggest.innerHTML = `<span>🩺 <strong>最近の症状からの目安：${escapeHtml(recMeta.label)}</strong><br>${escapeHtml(rec.reason)}</span>`;
      const swBtn = document.createElement("button");
      swBtn.type = "button";
      swBtn.className = "btn btn-primary btn-xs";
      swBtn.textContent = `${recMeta.short} へ切替`;
      swBtn.addEventListener("click", () => {
        store.ibsPhase = rec.phase;
        saveStore();
        renderHabits();
        renderBalanceAndAdvice();
        if (typeof updateMountainClimber === "function") updateMountainClimber();
        showToast(`🧭 ${recMeta.label} に切り替えました`);
      });
      els.habitPhaseSuggest.appendChild(swBtn);
    }
  }

  if (els.habitPhaseGuideList) {
    els.habitPhaseGuideList.innerHTML = "";
    Object.values(IBS_PHASES).forEach((p) => {
      const isCur = p.id === currentPhaseKey;
      const card = document.createElement("button");
      card.type = "button";
      card.className = `phase-symptom-card${isCur ? " is-current" : ""}`;
      card.innerHTML = `
        <span class="phase-symptom-head"><span>${escapeHtml(p.label)}</span><span>${isCur ? "✓ 選択中" : "このフェーズにする"}</span></span>
        <span class="phase-symptom-body"><strong>🩺 症状：</strong>${escapeHtml(p.symptoms)}</span>
        <span class="phase-symptom-action"><strong>🛠️ 対策：</strong>${escapeHtml(p.actions)}</span>
        <span class="phase-symptom-mech"><strong>✨ どう改善するか：</strong>${escapeHtml(p.mechanism)}</span>
        <span class="phase-symptom-next"><strong>➡ 次へ進むサイン：</strong>${escapeHtml(p.nextSign)}</span>
      `;
      card.addEventListener("click", () => {
        if (store.ibsPhase === p.id) return;
        store.ibsPhase = p.id;
        saveStore();
        renderHabits();
        renderBalanceAndAdvice();
        if (typeof updateMountainClimber === "function") updateMountainClimber();
        showToast(`🧭 ${p.label} に切り替えました`);
      });
      els.habitPhaseGuideList.appendChild(card);
    });
  }
}

function renderHabits() {
  const day = getDayData();
  const ibsType = getIbsType();
  const ibsMeta = IBS_TYPES[ibsType];
  const phaseKey = getIbsPhase();
  const phaseMeta = IBS_PHASES[phaseKey];

  if (els.ibsTypeSelect) els.ibsTypeSelect.value = ibsType;
  if (els.ibsTypeHint) els.ibsTypeHint.textContent = ibsMeta.hint;
  if (els.habitIbsPill) els.habitIbsPill.textContent = `🩺 ${ibsMeta.label}`;

  if (els.habitPhaseBar) {
    els.habitPhaseBar.querySelectorAll("[data-phase]").forEach((btn) => {
      btn.classList.toggle("active", btn.dataset.phase === phaseKey);
    });
  }
  if (els.habitPhaseHint) {
    els.habitPhaseHint.textContent = phaseMeta.desc;
  }
  renderPhaseSymptomGuide(phaseKey);

  const list = els.habitList;
  list.innerHTML = "";
  list.classList.toggle("is-compact-habits", !habitDetailsExpanded);

  if (els.habitViewSwitch) {
    els.habitViewSwitch.querySelectorAll("[data-habit-view]").forEach((btn) => {
      const isSelected = (btn.dataset.habitView === "detail") === habitDetailsExpanded;
      btn.classList.toggle("active", isSelected);
      btn.setAttribute("aria-pressed", String(isSelected));
    });
  }
  if (els.habitViewStatus) {
    els.habitViewStatus.textContent = habitDetailsExpanded
      ? "すべての効能・ポイントを表示中"
      : (expandedHabitIds.size > 0
        ? `簡潔に表示中（${expandedHabitIds.size}件を個別表示中・スッキリ表示で一括閉じる）`
        : "簡潔に表示中（各行の「詳細」で個別確認）");
  }

  let checkedCount = 0;
  let recCheckedCount = 0;
  const groups = {
    rec: [],
    daily: [],
    avoid: []
  };

  HABITS.forEach((h) => {
    const checked = Boolean(day.habits[h.id]);
    if (checked) checkedCount += 1;

    if (phaseMeta.avoid && phaseMeta.avoid[h.id]) {
      groups.avoid.push(h);
    } else if (phaseMeta.recommended.includes(h.id)) {
      if (checked) recCheckedCount += 1;
      groups.rec.push(h);
    } else {
      groups.daily.push(h);
    }
  });

  const buildHabitRow = (h, tier) => {
    const checked = Boolean(day.habits[h.id]);
    const isFocus = ibsMeta.focusHabits.includes(h.id);
    const avoidReason = tier === "avoid" ? phaseMeta.avoid[h.id] : "";
    const isItemExpanded = expandedHabitIds.has(h.id);

    const row = document.createElement("div");
    row.className = `habit-item is-tier-${tier}${checked ? " is-checked" : ""}${isItemExpanded ? " is-expanded" : ""}`;

    const label = document.createElement("label");
    label.className = "habit-item-main";

    const cb = document.createElement("input");
    cb.type = "checkbox";
    cb.checked = checked;
    cb.addEventListener("change", () => {
      day.habits[h.id] = cb.checked;
      saveStore();
      renderHabits();
      renderBarometerAndScore();
      renderCalendar();
      renderBalanceAndAdvice();
      renderNowBanner();
    });

    let subText = h.sub;
    if (ibsType === "ibs_d" && h.id === "electrolyte") {
      subText = "下痢型・ゆるい日はにがり抜き（常温水・人肌の白湯のみ／冷たすぎ注意）でOK";
    } else if (ibsType === "ibs_d" && h.id === "misoshiru") {
      subText = "昆布だし・低FODMAP具材（油でゆるくなる場合はオイル抜き／数滴から）";
    } else if (ibsType === "gas" && h.id === "sloweat") {
      subText = "食前3呼吸・1口20〜30回よく噛む・食事中のがぶ飲み＆すすり飲みを避ける（胃酸を守り呑気症・未消化ガスを防止）";
    }

    const tierBadge =
      tier === "rec"
        ? `<span class="habit-tier-pill is-rec">⭐ 推奨</span>`
        : tier === "daily"
        ? `<span class="habit-tier-pill is-daily">🌿 日常</span>`
        : `<span class="habit-tier-pill is-avoid">⏸️ 非推奨</span>`;
    const focusBadge = tier !== "avoid" && isFocus ? `<span class="habit-focus-pill">タイプ重視</span>` : "";
    const avoidHtml = avoidReason ? `<span class="habit-avoid-reason">⏸️ 今はお休みOK：${escapeHtml(avoidReason)}</span>` : "";

    const textWrap = document.createElement("span");
    textWrap.className = "habit-text";
    textWrap.innerHTML = `<span class="habit-title">${h.icon} ${h.title}${tierBadge}${focusBadge}</span>${avoidHtml}<span class="habit-sub">${subText}</span>${h.benefit ? `<span class="habit-benefit">✨ 効能：${h.benefit}</span>` : ""}`;

    label.appendChild(cb);
    label.appendChild(textWrap);
    row.appendChild(label);

    const hasActions = Boolean(h.guideLink || h.toolLink || h.benefit || subText);
    if (hasActions) {
      const actionsWrap = document.createElement("div");
      actionsWrap.className = "habit-item-actions";

      if (h.guideLink) {
        const guideBtn = document.createElement("button");
        guideBtn.type = "button";
        guideBtn.className = "btn btn-soft btn-xs habit-action-btn";
        guideBtn.title = h.guideLink.title || "ガイドを開く";
        guideBtn.textContent = h.guideLink.label || "📖 ガイド";
        guideBtn.addEventListener("click", (e) => {
          e.preventDefault();
          e.stopPropagation();
          openGuideTab(h.guideLink.tab, h.guideLink.subTab || null, h.guideLink.sectionId || null);
        });
        actionsWrap.appendChild(guideBtn);
      }

      if (h.toolLink) {
        const toolBtn = document.createElement("button");
        toolBtn.type = "button";
        toolBtn.className = "btn btn-primary btn-xs habit-action-btn";
        toolBtn.title = h.toolLink.title || "実践ツールを開く";
        toolBtn.textContent = h.toolLink.label || "▶ 実践";
        toolBtn.addEventListener("click", (e) => {
          e.preventDefault();
          e.stopPropagation();
          if (h.toolLink.tab === "posture" && h.toolLink.preset && typeof openPosturePreset === "function") {
            openPosturePreset(h.toolLink.preset, h.toolLink.sectionId || null);
          } else {
            if (h.toolLink.tab === "workout" && typeof setWorkoutSubTab === "function") {
              setWorkoutSubTab("standard");
            }
            openToolsTab(h.toolLink.tab, h.toolLink.sectionId || null);
          }
        });
        actionsWrap.appendChild(toolBtn);
      }

      if (h.benefit || subText) {
        const infoBtn = document.createElement("button");
        infoBtn.type = "button";
        infoBtn.className = "habit-info-btn";
        infoBtn.title = isItemExpanded ? "詳細を閉じる" : "ポイント・効能を見る";
        infoBtn.setAttribute("aria-expanded", String(isItemExpanded));
        infoBtn.textContent = isItemExpanded ? "▲" : "詳細";
        infoBtn.addEventListener("click", (e) => {
          e.preventDefault();
          e.stopPropagation();
          if (expandedHabitIds.has(h.id)) expandedHabitIds.delete(h.id);
          else expandedHabitIds.add(h.id);
          row.classList.toggle("is-expanded", expandedHabitIds.has(h.id));
          infoBtn.textContent = expandedHabitIds.has(h.id) ? "▲" : "詳細";
          infoBtn.setAttribute("aria-expanded", String(expandedHabitIds.has(h.id)));
          if (els.habitViewStatus && !habitDetailsExpanded) {
            els.habitViewStatus.textContent = expandedHabitIds.size > 0
              ? `簡潔に表示中（${expandedHabitIds.size}件を個別表示中・スッキリ表示で一括閉じる）`
              : "簡潔に表示中（各行の「詳細」で個別確認）";
          }
        });
        actionsWrap.appendChild(infoBtn);
      }

      row.appendChild(actionsWrap);
    }

    return row;
  };

  const renderGroup = (items, tier, headingText) => {
    if (items.length === 0) return;
    const doneInGroup = items.filter((h) => Boolean(day.habits[h.id])).length;

    const header = document.createElement("div");
    header.className = `habit-group-header is-${tier}`;
    const countText = tier === "avoid" ? `${items.length}件` : `${doneInGroup} / ${items.length}`;
    header.innerHTML = `<span>${headingText}</span><span>${countText}</span>`;
    list.appendChild(header);

    items.forEach((h) => {
      list.appendChild(buildHabitRow(h, tier));
    });
  };

  renderGroup(groups.rec, "rec", `⭐ ${phaseMeta.short} の最優先（まずここだけでOK）`);
  renderGroup(groups.daily, "daily", "🌿 フェーズ共通の日常習慣（できる範囲で）");
  renderGroup(groups.avoid, "avoid", `⏸️ ${phaseMeta.short} は非推奨（今はお休みOK）`);

  els.habitProgressBadge.textContent = `推奨 ${recCheckedCount}/${groups.rec.length} ・ 全体 ${checkedCount}/${HABITS.length}`;
  els.habitReuteri.checked = Boolean(day.reuteri);

  if (els.habitReuteriWrap && els.habitReuteriBadge && els.habitReuteriSub) {
    const status = phaseMeta.reuteriStatus || "avoid";
    const isAvoid = status === "avoid";
    const isCaution = status === "caution";
    const isRec = status === "recommended";
    els.habitReuteriWrap.classList.toggle("is-tier-avoid", isAvoid);
    els.habitReuteriWrap.classList.toggle("is-tier-caution", isCaution);
    els.habitReuteriWrap.classList.toggle("is-tier-rec", isRec);
    els.habitReuteriBadge.className = `habit-tier-pill ${isAvoid ? "is-avoid" : isCaution ? "is-caution" : "is-rec"}`;
    els.habitReuteriBadge.textContent =
      phaseMeta.reuteriBadge || (isAvoid ? "⏸️ 非推奨" : isCaution ? "🧪 少量様子見OK" : "⭐ Phase 4 推奨");
    const prefix = isAvoid ? "⏸️ " : isCaution ? "🧪 " : "✨ ";
    els.habitReuteriSub.textContent = `${prefix}${phaseMeta.reuteriNote}`;
  }

  renderMorningRelay(day);
}

function renderMorningRelay(day) {
  const box = els.morningRelayBox;
  if (!box) return;
  const steps = [
    { id: "self_wake",   icon: "⏰", label: "① 自分で起床" },
    { id: "electrolyte", icon: "💧", label: "② 朝イチ水分" },
    { id: "misoshiru",   icon: "🥣", label: "③ 温かい朝食" },
    { id: "toilet",      icon: "🚽", label: "④ 食後トイレ" }
  ];
  const doneCount = steps.filter((s) => Boolean(day.habits[s.id])).length;
  const isComplete = doneCount === steps.length;
  box.classList.toggle("is-complete", isComplete);

  let msg = "「待ち」ではなく自分から整える朝の4ステップ（タップでON/OFF）";
  if (isComplete) {
    msg = "✨ 朝の攻めルーティン完了！自分で腸を整えてスタートできました。";
  } else if (doneCount >= 2) {
    msg = `いい流れです！あと${steps.length - doneCount}ステップで朝の準備が整います。`;
  }

  box.innerHTML = `
    <div class="morning-relay-head">
      <span>🌅 攻めの朝ルーティン</span>
      <span class="morning-relay-status">${doneCount} / ${steps.length}${isComplete ? " 達成!" : ""}</span>
    </div>
    <div class="morning-relay-steps"></div>
    <p class="morning-relay-msg">${msg}</p>
  `;

  const stepsWrap = box.querySelector(".morning-relay-steps");
  steps.forEach((st) => {
    const done = Boolean(day.habits[st.id]);
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = `morning-step-pill${done ? " is-done" : ""}`;
    btn.innerHTML = `<span class="morning-step-icon">${done ? "✓" : st.icon}</span><span>${st.label}</span>`;
    btn.addEventListener("click", () => {
      day.habits[st.id] = !done;
      saveStore();
      renderHabits();
      renderBarometerAndScore();
      renderCalendar();
      renderBalanceAndAdvice();
      renderNowBanner();
      if (steps.every((s) => Boolean(day.habits[s.id]))) {
        playGentleChime();
        showToast("🌅 攻めの朝ルーティン4ステップ達成！今日も良いスタートです✨");
      }
    });
    stepsWrap.appendChild(btn);
  });
}

function renderDateHeader() {
  els.datePicker.value = currentDateKey;
  els.dateLabel.textContent = formatDateJapanese(currentDateKey);
}

function renderCalendar() {
  els.calendarTitle.textContent = `${calendarYear}年${calendarMonth + 1}月`;
  const grid = els.calendarGrid;
  grid.innerHTML = "";

  const firstDay = new Date(calendarYear, calendarMonth, 1);
  const startWeekday = firstDay.getDay(); // 0 (Sun) - 6 (Sat)
  const daysInMonth = new Date(calendarYear, calendarMonth + 1, 0).getDate();
  const totalCells = Math.ceil((startWeekday + daysInMonth) / 7) * 7;
  const todayKey = formatDateKey(new Date());

  for (let i = 0; i < totalCells; i++) {
    const cellDate = new Date(calendarYear, calendarMonth, 1 - startWeekday + i);
    const cellKey = formatDateKey(cellDate);
    const isOutside = cellDate.getMonth() !== calendarMonth;
    const weekday = cellDate.getDay();
    const savedDay = store.days[cellKey];
    const mode = getAppMode();
    const eventCount = savedDay?.events?.length || 0;
    const allDone = eventCount > 0 && savedDay.events.every((ev) => ev.done);
    const habitCount = savedDay?.habits
      ? HABITS.filter((h) => Boolean(savedDay.habits[h.id])).length
      : 0;
    const mood = savedDay?.checkin?.mood || null;

    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "cal-day";
    if (isOutside) btn.classList.add("is-outside");
    if (weekday === 0) btn.classList.add("is-sun");
    if (weekday === 6) btn.classList.add("is-sat");
    if (cellKey === todayKey) btn.classList.add("is-today");
    if (cellKey === currentDateKey) btn.classList.add("is-selected");

    const parts = [`${cellDate.getMonth() + 1}月${cellDate.getDate()}日`];
    const cellScore = savedDay ? calcDayScore(savedDay, mode, cellKey) : null;
    const cellBaro = savedDay ? calcBarometer(savedDay) : null;
    if (mode === "schedule" && eventCount > 0) parts.push(`予定${eventCount}件`);
    if (mode === "simple" && habitCount > 0) parts.push(`習慣${habitCount}/${HABITS.length}`);
    if (cellScore && cellScore.total > 0) parts.push(`採点:${cellScore.total}点`);
    if (cellBaro) parts.push(`体調:${cellBaro.pct}%`);
    if (mood) parts.push(`気分:${MOOD_LABELS[mood]}`);
    btn.title = parts.join(" / ");
    btn.setAttribute("aria-label", parts.join(" "));

    const numSpan = document.createElement("span");
    numSpan.className = "cal-num";
    numSpan.textContent = String(cellDate.getDate());
    btn.appendChild(numSpan);

    const ind = document.createElement("span");
    ind.className = "cal-indicators";
    if (mode === "schedule" && eventCount > 0) {
      const dot = document.createElement("span");
      dot.className = `cal-dot${allDone ? " is-complete" : ""}`;
      ind.appendChild(dot);
    } else if (mode === "simple" && habitCount > 0) {
      const dot = document.createElement("span");
      dot.className = `cal-dot${habitCount >= Math.ceil(HABITS.length * 0.7) ? " is-complete" : ""}`;
      ind.appendChild(dot);
    }
    if (mood && MOOD_EMOJIS[mood]) {
      const moodEl = document.createElement("span");
      moodEl.className = "cal-mood";
      moodEl.textContent = MOOD_EMOJIS[mood];
      ind.appendChild(moodEl);
    }
    btn.appendChild(ind);

    btn.addEventListener("click", () => {
      currentDateKey = cellKey;
      syncCalendarToDate(cellKey);
      renderAll();
    });

    grid.appendChild(btn);
  }

  renderMonthStats();
}

function hasRecordedActivity(saved) {
  if (!saved) return false;
  const baro = calcBarometer(saved);
  const score = calcDayScore(saved);
  const hasWater = Boolean(saved.checkin && saved.checkin.water > 0);
  const hasDoneEvent = getAppMode() === "schedule" && Boolean(saved.events && saved.events.some((e) => e.done));
  const hasSimpleMeals = Boolean(
    saved.simpleMeals && (
      saved.simpleMeals.breakfast ||
      saved.simpleMeals.lunch ||
      saved.simpleMeals.dinner ||
      (Array.isArray(saved.simpleMeals.snacks) && saved.simpleMeals.snacks.some(Boolean))
    )
  );
  const hasMedsOrReuteri = Boolean(saved.reuteri || (Array.isArray(saved.medsTaken) && saved.medsTaken.length > 0));
  return Boolean(baro || score.checkedCount > 0 || hasWater || hasDoneEvent || hasSimpleMeals || hasMedsOrReuteri);
}

function renderMonthStats() {
  // Continuous streak ending today (or yesterday if today not yet logged)
  const today = new Date();
  let streak = 0;
  const probe = new Date(today);
  if (!hasRecordedActivity(store.days[formatDateKey(probe)])) {
    probe.setDate(probe.getDate() - 1);
  }
  while (streak < 365 && hasRecordedActivity(store.days[formatDateKey(probe)])) {
    streak += 1;
    probe.setDate(probe.getDate() - 1);
  }
  els.streakDaysVal.textContent = `${streak}日`;

  // Monthly averages for currently displayed calendar month
  const daysInMonth = new Date(calendarYear, calendarMonth + 1, 0).getDate();
  const baros = [];
  const scores = [];
  for (let d = 1; d <= daysInMonth; d++) {
    const key = formatDateKey(new Date(calendarYear, calendarMonth, d));
    const saved = store.days[key];
    if (!saved) continue;
    const b = calcBarometer(saved);
    if (b) baros.push(b.pct);
    if (hasRecordedActivity(saved)) {
      scores.push(calcDayScore(saved, getAppMode(), key).total);
    }
  }

  els.monthAvgBaroVal.textContent = baros.length > 0
    ? `${Math.round(baros.reduce((a, b) => a + b, 0) / baros.length)}%`
    : "--%";
  els.monthAvgScoreVal.textContent = scores.length > 0
    ? `${Math.round(scores.reduce((a, b) => a + b, 0) / scores.length)}点`
    : "--点";
}

function copyFromPreviousDay() {
  const prevDate = parseDateKey(currentDateKey);
  prevDate.setDate(prevDate.getDate() - 1);
  const prevKey = formatDateKey(prevDate);
  const prevEvents = store.days[prevKey]?.events || [];

  if (prevEvents.length === 0) {
    showToast("前日にコピーできる予定がありません");
    return;
  }

  const curDay = getDayData();
  if (curDay.events.length > 0) {
    if (!confirm("この日の現在の予定を、前日の予定で置き換えますか？")) return;
  }

  curDay.events = prevEvents.map((ev) => ({
    id: uid(),
    title: ev.title,
    category: ev.category,
    start: ev.start,
    end: ev.end,
    note: ev.note || "",
    done: false
  }));
  saveStore();
  renderAll();
  showToast(`前日（${prevDate.getMonth() + 1}/${prevDate.getDate()}）の予定をコピーしました`);
}

function renderCheckin() {
  const { checkin } = getDayData();

  // Mood buttons
  els.moodSelector.querySelectorAll(".mood-btn").forEach((btn) => {
    const val = Number(btn.dataset.value);
    btn.classList.toggle("active", checkin.mood === val);
  });

  els.conditionBadge.textContent = checkin.mood ? MOOD_LABELS[checkin.mood] : "未記録";
  els.bloatingLevel.value = checkin.bloating || "";
  if (els.painLevel) els.painLevel.value = checkin.pain || "";
  els.bowelStatus.value = normalizeBowel(checkin.bowel);
  if (els.stressLevel) els.stressLevel.value = checkin.stress || "";
  if (els.postureLevel) els.postureLevel.value = checkin.posture || "";
  if (els.sleepyLevel) els.sleepyLevel.value = checkin.sleepy || "";
  if (els.sittingHours) els.sittingHours.value = checkin.sitting || "";
  els.waterCount.textContent = String(checkin.water || 0);
  els.sleepQuality.value = checkin.sleepQuality || "";
  els.dailyMemo.value = checkin.memo || "";
  renderSittingActions();
  renderSymptomTags();
}

function renderSittingActions() {
  const wrap = els.sittingActionSelector;
  if (!wrap) return;
  const day = getDayData();
  wrap.innerHTML = "";

  SITTING_ACTIONS.forEach((act) => {
    const active = day.sittingActions.includes(act.id);
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = `tag-chip${active ? " active" : ""}`;
    btn.textContent = act.label;
    btn.addEventListener("click", () => {
      const wasHabitOn = Boolean(day.habits.sit_break);
      if (day.sittingActions.includes(act.id)) {
        day.sittingActions = day.sittingActions.filter((id) => id !== act.id);
      } else {
        day.sittingActions.push(act.id);
      }
      day.habits.sit_break = day.sittingActions.length > 0;
      saveStore();
      renderSittingActions();
      renderHabits();
      renderBarometerAndScore();
      renderCalendar();
      renderBalanceAndAdvice();
      renderNowBanner();
      if (!wasHabitOn && day.habits.sit_break) {
        showToast("🪑 習慣「着席時間対策」も自動チェックしました（スコアに反映✨）");
      }
    });
    wrap.appendChild(btn);
  });
}

function renderSymptomTags() {
  const day = getDayData();
  const wrap = els.symptomTagSelector;
  wrap.innerHTML = "";

  SYMPTOM_TAGS.forEach((tag) => {
    const active = day.tags.includes(tag.id);
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = `tag-chip${tag.trigger ? " is-trigger" : ""}${active ? " active" : ""}`;
    btn.textContent = tag.label;
    btn.addEventListener("click", () => {
      if (day.tags.includes(tag.id)) {
        day.tags = day.tags.filter((t) => t !== tag.id);
      } else {
        day.tags.push(tag.id);
      }
      saveStore();
      renderSymptomTags();
      renderBarometerAndScore();
      renderTriggerInsight();
      renderBalanceAndAdvice();
      renderNowBanner();
    });
    wrap.appendChild(btn);
  });
}

function renderTopHabitsInsight() {
  const list = els.topHabitsList;
  list.innerHTML = "";
  const end = parseDateKey(currentDateKey);
  const recordedDays = [];

  for (let offset = -29; offset <= 0; offset++) {
    const d = new Date(end);
    d.setDate(d.getDate() + offset);
    const saved = store.days[formatDateKey(d)];
    if (!saved) continue;
    const baro = calcBarometer(saved);
    if (baro) {
      recordedDays.push({ baro: baro.pct, habits: saved.habits || {} });
    }
  }

  els.insightDaysBadge.textContent = `記録 ${recordedDays.length}日`;

  if (recordedDays.length < 2) {
    els.insightDesc.textContent = "体調チェックと習慣チェックを2日以上記録すると、「体調が良い日に共通する習慣トップ3」が自動で表示されます。";
    return;
  }

  const stats = HABITS.map((h) => {
    const withHabit = recordedDays.filter((r) => Boolean(r.habits[h.id]));
    if (withHabit.length === 0) return null;
    const withoutHabit = recordedDays.filter((r) => !r.habits[h.id]);
    const avg = Math.round(withHabit.reduce((sum, r) => sum + r.baro, 0) / withHabit.length);
    const withoutAvg = withoutHabit.length > 0
      ? Math.round(withoutHabit.reduce((sum, r) => sum + r.baro, 0) / withoutHabit.length)
      : null;
    const diff = withoutAvg !== null ? avg - withoutAvg : null;
    const goodDays = withHabit.filter((r) => r.baro >= 65).length;
    const reliable = withHabit.length >= 2;
    const rankScore = diff !== null ? avg + diff * 0.5 : avg;
    return { habit: h, avg, withoutAvg, diff, count: withHabit.length, goodDays, reliable, rankScore };
  }).filter(Boolean).sort((a, b) => {
    if (a.reliable !== b.reliable) return a.reliable ? -1 : 1;
    return b.rankScore - a.rankScore || b.avg - a.avg || b.count - a.count;
  });

  if (stats.length === 0) {
    els.insightDesc.textContent = "習慣チェックをONにすると、体調バロメーターとの相性を自動で分析します。";
    return;
  }

  const hasReliable = stats.some((s) => s.reliable);
  els.insightDesc.textContent = hasReliable
    ? "直近30日で2日以上実践し、未実施日との比較でも体調が高かった習慣トップ3です。"
    : "直近30日で体調が高かった習慣です（2日以上実践すると未実施日との比較精度が上がります）。";

  stats.slice(0, 3).forEach((st, idx) => {
    const row = document.createElement("div");
    row.className = "insight-row";
    const metaParts = [`実践 ${st.count}日（良好以上 ${st.goodDays}日）`];
    if (st.diff !== null) {
      metaParts.push(`未実施比 ${st.diff >= 0 ? "+" : ""}${st.diff}%`);
    } else if (st.count === recordedDays.length && st.count >= 2) {
      metaParts.push("毎日継続");
    }
    if (!st.reliable) {
      metaParts.push("参考値");
    }
    row.innerHTML = `
      <span class="insight-rank">${idx + 1}</span>
      <div class="insight-info">
        <div class="insight-title">${st.habit.icon} ${st.habit.title}</div>
        <div class="insight-meta">${metaParts.join(" ／ ")}</div>
      </div>
      <span class="insight-score">平均 ${st.avg}%</span>
    `;
    list.appendChild(row);
  });
}

function renderTriggerInsight() {
  const list = els.topTriggersList;
  if (!list) return;
  list.innerHTML = "";
  const end = parseDateKey(currentDateKey);
  const recordedDays = [];

  for (let offset = -29; offset <= 0; offset++) {
    const d = new Date(end);
    d.setDate(d.getDate() + offset);
    const saved = store.days[formatDateKey(d)];
    if (!saved) continue;
    const baro = calcBarometer(saved);
    const tags = Array.isArray(saved.tags) ? saved.tags : [];
    const bloated = saved.checkin?.bloating === "mild" || saved.checkin?.bloating === "strong";
    if (baro || tags.length > 0) {
      recordedDays.push({ baro: baro ? baro.pct : null, tags, bloated });
    }
  }

  const withBaro = recordedDays.filter((r) => r.baro !== null);
  const overallAvg = withBaro.length > 0
    ? Math.round(withBaro.reduce((s, r) => s + r.baro, 0) / withBaro.length)
    : null;

  const triggerTags = SYMPTOM_TAGS.filter((t) => t.trigger);
  const taggedDaysCount = recordedDays.filter((r) => r.tags.some((id) => triggerTags.some((t) => t.id === id))).length;
  els.triggerDaysBadge.textContent = `記録 ${taggedDaysCount}日`;

  if (taggedDaysCount < 2) {
    els.triggerDesc.textContent = getAppMode() === "simple"
      ? "「今日の体調チェック」で症状・きっかけタグを2日以上記録すると、不調や張りにつながりやすい原因トップ3を自動分析します。"
      : "「✅ 習慣・体調」タブで症状・きっかけタグを2日以上記録すると、不調や張りにつながりやすい原因トップ3を自動分析します。";
    return;
  }

  const stats = triggerTags.map((tag) => {
    const matched = recordedDays.filter((r) => r.tags.includes(tag.id));
    if (matched.length === 0) return null;
    const matchedBaros = matched.filter((r) => r.baro !== null);
    const avg = matchedBaros.length > 0
      ? Math.round(matchedBaros.reduce((s, r) => s + r.baro, 0) / matchedBaros.length)
      : null;
    const bloatCount = matched.filter((r) => r.bloated).length;
    const diff = (avg !== null && overallAvg !== null) ? avg - overallAvg : null;
    return { tag, count: matched.length, avg, bloatCount, diff };
  }).filter(Boolean).sort((a, b) => {
    const scoreA = a.avg !== null ? a.avg : 100;
    const scoreB = b.avg !== null ? b.avg : 100;
    return scoreA - scoreB || b.count - a.count;
  });

  if (stats.length === 0) {
    els.triggerDesc.textContent = "きっかけタグを記録すると、体調やお腹の張りとの関連を自動で集計します。";
    return;
  }

  els.triggerDesc.textContent = "直近30日で、記録した日の体調が低め・張りが出やすかったきっかけ上位です。";

  stats.slice(0, 3).forEach((st, idx) => {
    const row = document.createElement("div");
    row.className = "insight-row";
    const diffText = st.diff !== null && st.diff < 0 ? `（全体比 ${st.diff}%）` : "";
    const metaParts = [`記録 ${st.count}日`];
    if (st.bloatCount > 0) metaParts.push(`張りあり ${st.bloatCount}日`);
    if (diffText) metaParts.push(diffText);
    row.innerHTML = `
      <span class="insight-rank">${idx + 1}</span>
      <div class="insight-info">
        <div class="insight-title">${escapeHtml(st.tag.label)}</div>
        <div class="insight-meta">${metaParts.join(" ／ ")}</div>
      </div>
      <span class="insight-score">${st.avg !== null ? `平均 ${st.avg}%` : `${st.count}回`}</span>
    `;
    list.appendChild(row);
  });
}

function renderBalanceAndAdvice() {
  renderPhaseSymptomGuide(getIbsPhase());
  const day = getDayData();
  const mode = getAppMode();
  const tips = [];

  if (mode === "schedule") {
    const totals = { sleep: 0, meal: 0, exercise: 0, focus: 0, relax: 0, other: 0 };
    let grandTotal = 0;

    day.events.forEach((ev) => {
      const dur = Math.max(0, timeToMins(ev.end) - timeToMins(ev.start));
      const cat = totals[ev.category] !== undefined ? ev.category : "other";
      totals[cat] += dur;
      grandTotal += dur;
    });

    els.totalPlannedTime.textContent = `合計 ${formatDuration(grandTotal)}`;

    // Render balance bars
    els.balanceBars.innerHTML = "";
    Object.entries(CATEGORIES).forEach(([key, meta]) => {
      const mins = totals[key];
      const pct = Math.min(100, (mins / (24 * 60)) * 100);

      const row = document.createElement("div");
      row.className = "balance-row";
      row.innerHTML = `
        <div class="balance-meta">
          <span class="balance-name">${meta.icon} ${meta.label}</span>
          <span class="balance-hours">${formatDuration(mins)}</span>
        </div>
        <div class="balance-track">
          <div class="balance-fill" style="width:${pct}%; background:${meta.color}"></div>
        </div>
      `;
      els.balanceBars.appendChild(row);
    });

    if (day.events.length === 0) {
      tips.push("予定がまだありません。右上の<strong>「テンプレート」</strong>から体調を整える1日の型を読み込むと手軽です。");
    } else {
      // Sleep check
      if (totals.sleep === 0) {
        tips.push("<strong>睡眠時間</strong>が登録されていません。起床・就寝時間を決めると自律神経が安定します。");
      } else if (totals.sleep < 390) {
        tips.push(`睡眠・休息が <strong>${formatDuration(totals.sleep)}</strong> と少なめです。可能なら7時間前後または15分の仮眠を取り入れましょう。`);
      } else {
        tips.push(`睡眠・休息が <strong>${formatDuration(totals.sleep)}</strong> 確保できています。良いリズムです！`);
      }

      // Exercise check
      if (totals.exercise === 0) {
        tips.push("<strong>運動・ストレッチ</strong>の予定がありません。5〜10分の軽い散歩や肩回しを入れると血流と気分が整います。");
      }

      // Relax check
      if (totals.relax === 0) {
        tips.push("<strong>リラックス・ケア</strong>の時間が見当たりません。入浴や深呼吸の時間を15分でも確保すると疲れが残りにくくなります。");
      }

      // Long continuous focus block check
      const longFocus = day.events.find(
        (ev) => ev.category === "focus" && timeToMins(ev.end) - timeToMins(ev.start) > 120
      );
      if (longFocus) {
        tips.push(`「<strong>${escapeHtml(longFocus.title)}</strong>」が2時間を超えています。90分ごとに5〜15分の休憩を挟むと集中力が続きます。`);
      }

      // Meals check & MMC intervals
      const meals = day.events
        .filter((ev) => ev.category === "meal")
        .sort((a, b) => timeToMins(a.start) - timeToMins(b.start));

      renderMmcSummary(meals);

      if (meals.length < 2) {
        tips.push("食事の予定が少なめです。決まった時間に食事をとることで体内時計がリセットされます。");
      } else {
        for (let i = 0; i < meals.length - 1; i++) {
          const gap = timeToMins(meals[i + 1].start) - timeToMins(meals[i].end);
          if (gap > 0 && gap < 240) {
            tips.push(`食事の間隔が <strong>${formatDuration(gap)}</strong> と短めの箇所があります。小腸のお掃除（MMC）のため<strong>4〜5時間</strong>あけるのがおすすめです。`);
            break;
          }
        }
      }
    }

    if (day.events.length === 0) {
      renderMmcSummary([]);
    }
  } else {
    // Simple mode: sleep satisfaction advice (without timeline sleep blocks)
    const sq = Number(day.checkin.sleepQuality || 0);
    if (sq === 1 || sq === 2) {
      tips.push("睡眠が少し浅め・不足気味のようです。今日は無理をせず、<strong>15分の仮眠や早めの入浴・就寝</strong>を意識しましょう。");
    } else if (sq >= 4) {
      tips.push("しっかり眠れているようです！良い睡眠は自律神経と腸のリズムを整える一番の土台です。");
    }
  }

  // Morning Active Routine positive feedback
  const morningDone = ["self_wake", "electrolyte", "misoshiru", "toilet"].every((id) => Boolean(day.habits[id]));
  if (morningDone) {
    tips.unshift("🌅 <strong>攻めの朝ルーティン達成！</strong> 自分で起きて白湯・食事・トイレまで整えられました。自信を持って過ごしましょう。");
  }

  // Stress / Gut-Brain axis advice
  if (day.checkin.stress === "high") {
    const privateHint = day.habits.private_time
      ? "プライベートタイムを確保できていて素晴らしいです！"
      : "<strong>15分でも義務やSNSから離れるプライベートタイム</strong>と、";
    tips.unshift(`<strong>緊張・ストレス高め</strong>の日です。交感神経が優位になると腸の過敏さやMMC低下が起きやすいため、${privateHint}<strong>4-7-8深呼吸</strong>・歯の噛みしめ解除で頭と心をオフにしましょう。`);
  }

  // Blood sugar spike & Brain fog specific advice
  const hasSleepySign = day.checkin.sleepy === "mild" || day.checkin.sleepy === "strong";
  const hasBrainFogTag = Array.isArray(day.tags) && day.tags.includes("brain_fog");
  if (hasBrainFogTag || day.checkin.sleepy === "strong") {
    tips.unshift("<strong>ブレインフォグ対策</strong>：頭のぼんやりは「血糖値・腸（SIBO）・首の血流・脳疲労」のサインかも。<strong>水分補給＋チンタック＆深呼吸＋15分の画面オフ（プライベートタイム）</strong>、食事は<strong>汁・タンパク質→主食＋食後歩行</strong>を意識しましょう。");
  } else if (hasSleepySign || (Array.isArray(day.tags) && (day.tags.includes("sweet_spike") || day.tags.includes("after_meal_sleepy")))) {
    tips.unshift("<strong>血糖値スパイク対策</strong>：食後の眠気やぼんやりは血糖値の急変動サインかも。<strong>「温かい汁物・タンパク質→白米」の食べる順番</strong>と、<strong>食後10分以内の5〜10分歩行</strong>で自律神経と血糖を安定させましょう。");
  }

  // Long sitting time specific advice
  const isLongSit = day.checkin.sitting === "long" || day.checkin.sitting === "very_long";
  const hasPostureStrain = day.checkin.posture === "mild" || day.checkin.posture === "strong";
  const hasBloatOrStrainedPosture = day.checkin.bloating === "mild" || day.checkin.bloating === "strong" || hasPostureStrain;

  if (isLongSit) {
    const label = day.checkin.sitting === "very_long" ? "10時間以上" : "8〜10時間";
    const doneActs = Array.isArray(day.sittingActions) ? day.sittingActions.length : 0;
    if (doneActs > 0) {
      tips.unshift(`<strong>着席時間が長め（${label}）</strong>でしたが、着席対策を <strong>${doneActs}つ実践</strong>できていて素晴らしいです！仕上げに深部殿筋と股関節を緩めて血流を保ちましょう。<div class="advice-jump-row"><button type="button" class="btn btn-soft btn-xs advice-jump-btn" data-advice-tool="pelvic">🦵 骨盤底・股関節ストレッチを開く</button></div>`);
    } else if (hasBloatOrStrainedPosture) {
      tips.unshift(`<strong>長時間着座（${label}）× 張り・姿勢負担</strong>が重なっています。腹圧と骨盤底のうっ血をほどくため、4の字ストレッチ・チャイルドポーズ呼吸・座位ドローインで一度リセットしましょう。<div class="advice-jump-row"><button type="button" class="btn btn-soft btn-xs advice-jump-btn" data-advice-tool="pelvic">🦵 骨盤底・股関節ストレッチ</button><button type="button" class="btn btn-soft btn-xs advice-jump-btn" data-advice-tool="posture">🧍 姿勢リセット体操</button></div>`);
    } else {
      tips.unshift(`<strong>着席時間が長め（${label}）</strong>です。骨盤底と陰部神経の圧迫疲労を防ぐため、<strong>30〜45分ごとの2分立ち上がり</strong>と<strong>骨盤底・股関節ストレッチ</strong>で血流をリセットしましょう。<div class="advice-jump-row"><button type="button" class="btn btn-soft btn-xs advice-jump-btn" data-advice-tool="pelvic">🦵 骨盤底・股関節ストレッチを開く</button></div>`);
    }
  }

  // Posture / Straight neck specific advice
  if (hasPostureStrain || (Array.isArray(day.tags) && (day.tags.includes("bad_posture") || day.tags.includes("neck_stiff")))) {
    tips.unshift(`<strong>猫背・ストレートネック対策</strong>：頭が前に出ると首の迷走神経や横隔膜が圧迫され、自律神経の乱れや張りにつながります。<strong>チンタック・胸開き・座位ドローイン</strong>でほぐしましょう。<div class="advice-jump-row"><button type="button" class="btn btn-soft btn-xs advice-jump-btn" data-advice-tool="posture">🧍 姿勢リセット体操（6種）を開く</button></div>`);
  }

  // School / sitting involuntary gas specific advice
  if (Array.isArray(day.tags) && (day.tags.includes("school_gas") || day.tags.includes("clench"))) {
    tips.unshift("<strong>学校・静かな場所でのガスケア</strong>：昼食後のトイレリセット＆5分歩行、授業中の<strong>歯の噛みしめ解除・骨盤を立てる・長い吐息</strong>が効果的です（詳しくは📖 整えガイド「学校・ガス漏れ対策」へ）。");
  }

  // IBS-C / SIBO / Pain specific advice
  if (day.checkin.pain === "strong" || day.checkin.pain === "moderate") {
    tips.unshift("<strong>腹痛</strong>があるようです。お腹を温めて刺激物・冷たい飲み物を避け、無理をせず休息を優先してください（強い痛みが続く場合は消化器内科へ）。");
  }

  if (day.checkin.bloating === "strong") {
    tips.unshift("<strong>お腹の張り</strong>が強めのようです。食前の3呼吸とよく噛むケア（上流の消化力）を意識し、玉ねぎ・きのこ・ごぼう・冷たい飲み物や食事中のがぶ飲みを控え、温かい白湯やほうじ茶＋深呼吸で腸を緩めましょう。");
  } else if (day.checkin.bloating === "mild") {
    tips.push("お腹が少し張っているようです。食前の深呼吸・よく噛む・食事中のがぶ飲み＆すすり飲み回避で消化力を助け、食後に軽く歩くとガスが抜けやすくなります。");
  }

  const normBowel = normalizeBowel(day.checkin.bowel);
  if (normBowel === "none" || normBowel === "b1" || normBowel === "b2") {
    tips.push("便通ケア（硬め・便秘傾向）：朝イチの<strong>人肌の電解質ウォーター</strong>、みそ汁＋オリーブオイル、食後30分以内の<strong>前かがみ＋足台トイレ</strong>がおすすめです。");
  } else if (normBowel === "b6" || normBowel === "b7") {
    tips.push("便通ケア（軟便・下痢傾向）：にがりやオリーブオイル・カフェインは一旦お休みし、温かい白湯と消化の良いお米中心で腸を休めましょう。");
  }

  // Water check
  const water = day.checkin.water || 0;
  if (water < 4 && currentDateKey === formatDateKey(new Date())) {
    tips.push(`現在の水分記録は <strong>コップ${water}杯</strong> です。日中は塩分抜きの<strong>温かい白湯・麦茶・ほうじ茶</strong>をこまめに補給しましょう。`);
  }

  // Mood empathy
  if (day.checkin.mood === 1 || day.checkin.mood === 2) {
    tips.unshift("体調が少し重めのようです。今日は無理に予定を詰め込まず、<strong>休息や深呼吸</strong>を最優先にしてください。");
  }

  // IBS type personalized baseline tip
  const ibsType = getIbsType();
  const ibsMeta = IBS_TYPES[ibsType];
  if (ibsMeta && tips.length < 4) {
    tips.push(ibsMeta.advice);
  }

  els.adviceList.innerHTML = tips.slice(0, 4).map((t) => `<li>${t}</li>`).join("");
}

function renderMmcSummary(meals) {
  const box = els.mmcGaps;
  box.innerHTML = "";
  if (!meals || meals.length < 2) {
    box.innerHTML = `<span class="subtle-text">食事の予定を2件以上入れると、MMC（食事間隔）を自動計算します</span>`;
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

  // Overnight fasting estimate (last meal end -> next day's first meal start)
  const firstStart = timeToMins(meals[0].start);
  const lastEnd = timeToMins(meals[meals.length - 1].end);
  const overnight = (1440 - lastEnd) + firstStart;
  const isNightGood = overnight >= 690; // 11.5h+
  const nightChip = document.createElement("span");
  nightChip.className = `mmc-gap-chip ${isNightGood ? "is-good" : "is-short"}`;
  nightChip.textContent = `夜間空腹目安：${formatDuration(overnight)} ${isNightGood ? "◎" : "△"}`;
  box.appendChild(nightChip);
}

// --- Report / Medical Memo Export ---
let currentReportDays = 7;

function buildReportText(daysCount) {
  const end = parseDateKey(currentDateKey);
  const startKey = formatDateKey(new Date(end.getFullYear(), end.getMonth(), end.getDate() - (daysCount - 1)));
  const dailyLines = [];

  let recordedDays = 0;
  const baros = [];
  const scores = [];
  let bloatDays = 0;
  let strongBloatDays = 0;
  let painDays = 0;
  let highStressDays = 0;
  let postureStrainDays = 0;
  let brainFogDays = 0;
  let longSitDays = 0;
  let bowelIdeal = 0;
  let bowelConstip = 0;
  let bowelLoose = 0;
  let reuteriDays = 0;
  let reuteriNextDays = 0;
  const reuteriNextBaros = [];
  let reuteriNextBloat = 0;
  let reuteriNextStrongBloat = 0;
  let reuteriNextIdealBowel = 0;
  const triggerCounts = {};
  const habitGoodCounts = {};

  for (let offset = -(daysCount - 1); offset <= 0; offset++) {
    const d = new Date(end);
    d.setDate(d.getDate() + offset);
    const key = formatDateKey(d);
    const saved = store.days[key];
    if (!saved) continue;

    const baro = calcBarometer(saved);
    const score = calcDayScore(saved, getAppMode(), key);
    const c = saved.checkin || {};
    const hasInfo = baro || score.total > 0 || (c.memo && c.memo.trim()) || saved.reuteri || (Array.isArray(saved.tags) && saved.tags.length > 0) || (Array.isArray(saved.medsTaken) && saved.medsTaken.length > 0);
    if (!hasInfo) continue;

    recordedDays += 1;
    if (baro) baros.push(baro.pct);
    if (score.total > 0) scores.push(score.total);
    if (c.bloating === "mild" || c.bloating === "strong") bloatDays += 1;
    if (c.bloating === "strong") strongBloatDays += 1;
    if (c.pain && c.pain !== "none") painDays += 1;
    if (c.stress === "high") highStressDays += 1;
    if (c.posture === "mild" || c.posture === "strong") postureStrainDays += 1;
    if (c.sleepy === "mild" || c.sleepy === "strong") brainFogDays += 1;
    if (c.sitting === "long" || c.sitting === "very_long") longSitDays += 1;

    const nb = normalizeBowel(c.bowel);
    if (nb === "b3" || nb === "b4" || nb === "b5") bowelIdeal += 1;
    else if (nb === "none" || nb === "b1" || nb === "b2") bowelConstip += 1;
    else if (nb === "b6" || nb === "b7") bowelLoose += 1;

    if (saved.reuteri) {
      reuteriDays += 1;
      const nextDate = new Date(d);
      nextDate.setDate(nextDate.getDate() + 1);
      const nextSaved = store.days[formatDateKey(nextDate)];
      if (nextSaved) {
        const nextBaro = calcBarometer(nextSaved);
        const nc = nextSaved.checkin || {};
        const nextBloat = nc.bloating === "mild" || nc.bloating === "strong";
        const nextNb = normalizeBowel(nc.bowel);
        if (nextBaro || nc.bloating || nc.bowel) {
          reuteriNextDays += 1;
          if (nextBaro) reuteriNextBaros.push(nextBaro.pct);
          if (nextBloat) reuteriNextBloat += 1;
          if (nc.bloating === "strong") reuteriNextStrongBloat += 1;
          if (nextNb === "b3" || nextNb === "b4" || nextNb === "b5") reuteriNextIdealBowel += 1;
        }
      }
    }

    if (Array.isArray(saved.tags)) {
      saved.tags.forEach((tid) => {
        const def = SYMPTOM_TAGS.find((t) => t.id === tid && t.trigger);
        if (def) triggerCounts[def.label] = (triggerCounts[def.label] || 0) + 1;
      });
    }
    if (baro && baro.pct >= 65 && saved.habits) {
      HABITS.forEach((h) => {
        if (saved.habits[h.id]) {
          habitGoodCounts[h.title] = (habitGoodCounts[h.title] || 0) + 1;
        }
      });
    }

    const summaryParts = [];
    if (baro) summaryParts.push(`体調:${baro.pct}%(${baro.label})`);
    if (c.mood) summaryParts.push(`気分:${MOOD_LABELS[c.mood]}`);
    if (c.bloating) summaryParts.push(`張り:${BLOATING_LABELS[c.bloating]}`);
    if (c.pain) summaryParts.push(`腹痛:${PAIN_LABELS[c.pain]}`);
    if (c.bowel) summaryParts.push(`便通:${BOWEL_LABELS[c.bowel] || c.bowel}`);
    if (c.stress) summaryParts.push(`ストレス:${STRESS_LABELS[c.stress] || c.stress}`);
    if (c.posture) summaryParts.push(`姿勢・首肩:${POSTURE_LABELS[c.posture] || c.posture}`);
    if (c.sleepy) summaryParts.push(`眠気・ブレインフォグ:${SLEEPY_LABELS[c.sleepy] || c.sleepy}`);
    if (c.sitting) summaryParts.push(`着席:${SITTING_LABELS[c.sitting] || c.sitting}`);
    if (c.water) summaryParts.push(`水分:${c.water}杯`);
    summaryParts.push(`採点:${score.total}点(習慣${score.checkedCount}/${HABITS.length})`);
    if (saved.reuteri) summaryParts.push(`イヌリンなしロイテリ36h:済`);
    if (Array.isArray(saved.medsTaken) && saved.medsTaken.length > 0 && typeof getMedsList === "function") {
      const medsMap = getMedsList();
      const medNames = saved.medsTaken.map((id) => medsMap.find((m) => m.id === id)?.name).filter(Boolean);
      if (medNames.length > 0) summaryParts.push(`服薬/漢方:${medNames.join("・")}`);
    }

    dailyLines.push(`■ ${formatDateJapanese(key)}`);
    dailyLines.push(`  ${summaryParts.join(" / ")}`);
    if (Array.isArray(saved.sittingActions) && saved.sittingActions.length > 0) {
      const actLabels = saved.sittingActions
        .map((id) => SITTING_ACTIONS.find((a) => a.id === id)?.label)
        .filter(Boolean);
      if (actLabels.length > 0) dailyLines.push(`  着席対策: ${actLabels.join("・")}`);
    }
    if (Array.isArray(saved.tags) && saved.tags.length > 0) {
      const tagLabels = saved.tags
        .map((id) => SYMPTOM_TAGS.find((t) => t.id === id)?.label)
        .filter(Boolean);
      if (tagLabels.length > 0) dailyLines.push(`  タグ: ${tagLabels.join("・")}`);
    }
    if (c.memo && c.memo.trim()) {
      dailyLines.push(`  メモ: ${c.memo.trim().replace(/\n/g, " ")}`);
    }
  }

  const ibsType = getIbsType();
  const ibsMeta = IBS_TYPES[ibsType];
  const phaseMeta = IBS_PHASES[getIbsPhase()];
  const lines = [
    `【体調管理アプリ IBS体調・腸ケア振り返り／受診用メモ（直近${daysCount}日間）】`,
    `対象期間: ${startKey} 〜 ${currentDateKey}（記録日数: ${recordedDays}日）`,
    `ケアの方向性（IBSタイプ）: ${ibsMeta.label}`,
    `現在の取り組みフェーズ: ${phaseMeta.label}`,
    ""
  ];

  if (recordedDays > 0) {
    const avgBaro = baros.length > 0 ? `${Math.round(baros.reduce((a, b) => a + b, 0) / baros.length)}%` : "--";
    const avgScore = scores.length > 0 ? `${Math.round(scores.reduce((a, b) => a + b, 0) / scores.length)}点` : "--";
    lines.push("【期間サマリー】");
    lines.push(`・平均体調バロメーター: ${avgBaro} ／ 平均ととのいスコア: ${avgScore}`);
    lines.push(`・お腹の症状: 張りあり ${bloatDays}日（うち強い張り ${strongBloatDays}日） ／ 腹痛あり ${painDays}日 ／ 緊張・ストレス高め ${highStressDays}日`);
    if (postureStrainDays > 0 || brainFogDays > 0 || longSitDays > 0) {
      lines.push(`・姿勢・座位・自律神経サイン: 首肩こり/猫背気味 ${postureStrainDays}日 ／ 食後の眠気・ブレインフォグ ${brainFogDays}日 ／ 長時間着席(8時間以上) ${longSitDays}日`);
    }
    lines.push(`・便通傾向（ブリストル分類）: 理想(T3-5) ${bowelIdeal}日 ／ 便秘傾向(なし・T1-2) ${bowelConstip}日 ／ 軟便・下痢(T6-7) ${bowelLoose}日`);

    const topTriggers = Object.entries(triggerCounts).sort((a, b) => b[1] - a[1]).slice(0, 3);
    if (topTriggers.length > 0) {
      lines.push(`・多かったきっかけタグ: ${topTriggers.map(([k, v]) => `${k}(${v}日)`).join("、")}`);
    }

    const topHabits = Object.entries(habitGoodCounts).sort((a, b) => b[1] - a[1]).slice(0, 3);
    if (topHabits.length > 0) {
      lines.push(`・調子が良かった日の習慣: ${topHabits.map(([k, v]) => `${k}(${v}日)`).join("、")}`);
    }

    if (reuteriDays > 0) {
      if (reuteriNextDays > 0) {
        const nextAvg = reuteriNextBaros.length > 0
          ? `${Math.round(reuteriNextBaros.reduce((a, b) => a + b, 0) / reuteriNextBaros.length)}%`
          : "--";
        const strongTxt = reuteriNextStrongBloat > 0 ? `・うち強い張り${reuteriNextStrongBloat}日` : "";
        lines.push(`・イヌリンなしロイテリ36h: 摂取 ${reuteriDays}日（翌日の記録 ${reuteriNextDays}日：平均体調 ${nextAvg} ／ 張りあり ${reuteriNextBloat}日${strongTxt} ／ 理想便通 ${reuteriNextIdealBowel}日）`);
      } else {
        lines.push(`・イヌリンなしロイテリ36h: 摂取 ${reuteriDays}日（翌日の体調記録はまだなし）`);
      }
    }

    // IBS-SSS severity trend summary
    if (typeof getIbsSssHistory === "function") {
      const sssHist = getIbsSssHistory().slice().sort((a, b) => a.date.localeCompare(b.date));
      if (sssHist.length > 0) {
        const latestSss = sssHist[sssHist.length - 1];
        const firstSss = sssHist[0];
        const diffSss = sssHist.length >= 2 ? `（初回${firstSss.total}点から ${latestSss.total - firstSss.total >= 0 ? "+" : ""}${latestSss.total - firstSss.total}点）` : "";
        lines.push(`・IBS-SSS（国際重症度スコア）: 最新 ${latestSss.total}/500点（${latestSss.severity}・${latestSss.date}）${diffSss}`);
      }
    }

    // Meds / Kampo next-day efficacy summary
    if (typeof computeNextDayEfficacy === "function") {
      const medRows = computeNextDayEfficacy(daysCount);
      if (medRows.length > 0) {
        const medSummaries = medRows.map((r) => {
          const avgTxt = r.nextAvg !== null ? `翌日平均${r.nextAvg}%` : `服用${r.takenDays}日`;
          return `${r.name.replace(/^💊\s*/, "")}(${r.takenDays}日・${avgTxt}・${r.verdict.label})`;
        });
        lines.push(`・処方薬・漢方の服用と翌日傾向: ${medSummaries.join("、")}`);
      }
    }

    // Personal FODMAP NG / Limit / OK summary
    const ratings = getFoodRatings();
    const customFoods = getCustomFoods();
    const ngFoods = [
      ...customFoods.filter((c) => c.rating === "ng").map((c) => c.name),
      ...FODMAP_FOODS.filter((f) => ratings[f.id] === "ng").map((f) => f.name)
    ];
    const limitFoods = [
      ...customFoods.filter((c) => c.rating === "limit").map((c) => c.name),
      ...FODMAP_FOODS.filter((f) => ratings[f.id] === "limit").map((f) => f.name)
    ];
    const okFoods = [
      ...customFoods.filter((c) => c.rating === "ok").map((c) => c.name),
      ...FODMAP_FOODS.filter((f) => ratings[f.id] === "ok").map((f) => f.name)
    ];
    if (ngFoods.length > 0) {
      const extraNg = ngFoods.length > 10 ? ` ほか${ngFoods.length - 10}品` : "";
      lines.push(`・合わない食材（NG記録）: ${ngFoods.slice(0, 10).join("、")}${extraNg}`);
    }
    if (limitFoods.length > 0) {
      const extraLimit = limitFoods.length > 10 ? ` ほか${limitFoods.length - 10}品` : "";
      lines.push(`・少量OKの食材: ${limitFoods.slice(0, 10).join("、")}${extraLimit}`);
    }
    if (okFoods.length > 0) {
      const extraOk = okFoods.length > 8 ? ` ほか${okFoods.length - 8}品` : "";
      lines.push(`・安心だった食材（◎OK記録）: ${okFoods.slice(0, 8).join("、")}${extraOk}`);
    }

    // Consultation checklist based on IBS type & logged patterns
    const consultItems = [];
    if (bloatDays >= 2 || ibsType === "gas") {
      consultItems.push("SIBO/IMO（小腸内細菌・メタン産生菌）や糖質不耐症の可能性・呼気試験の適応、消泡剤（ジメチコン）や漢方（大建中湯等）の相談");
    }
    if (reuteriNextBloat >= 2) {
      consultItems.push("イヌリンなし・乳糖分解済みロイテリ36h摂取の翌日に張りが出やすいため、プロバイオティクスや乳タンパク（カゼイン）との相性について相談");
    }
    if (bowelConstip >= 2 || ibsType === "ibs_c" || ibsType === "ibs_m") {
      consultItems.push("骨盤底筋協調運動障害（出口の詰まり）の有無、粘膜上皮機能変容薬や消化管運動機能調節薬・漢方（桂枝加芍薬湯等）の相談");
    }
    if (bowelLoose >= 2 || ibsType === "ibs_d" || ibsType === "ibs_m") {
      consultItems.push("胆汁酸下痢症（BAD）や顕微鏡的大腸炎などIBSミミックの除外、高分子重合体・セロトニン受容体拮抗薬等の相談");
    }
    if (highStressDays >= 2) {
      consultItems.push("脳腸相関へのアプローチ（腸指向性催眠療法・IBS特化CBTや低用量神経調節薬の適応など）");
    }
    if (consultItems.length === 0) {
      consultItems.push("現在のIBSタイプに合う薬物療法・漢方や、必要に応じた鑑別検査（SIBO・糖質不耐症等）の相談");
    }
    lines.push("", "【医師に相談・確認したいポイント（メモ）】");
    consultItems.forEach((item) => lines.push(`□ ${item}`));

    lines.push("", "【日別の記録】", ...dailyLines);
  } else {
    lines.push("（この期間の記録はまだありません）");
  }

  els.reportSummaryMeta.textContent = `記録のある日：${recordedDays}日`;
  return lines.join("\n");
}

function openReportModal(daysCount = currentReportDays) {
  currentReportDays = daysCount;
  document.querySelectorAll("[data-rrange]").forEach((b) => {
    b.classList.toggle("active", Number(b.dataset.rrange) === currentReportDays);
  });
  els.reportTextarea.value = buildReportText(currentReportDays);
  els.reportModal.hidden = false;
}
