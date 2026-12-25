// ============================================================
// timeline.js — タイムライン描画・MMC帯・ドラッグ/リサイズ・現在バナー・予定CRUD
// ============================================================
"use strict";

// --- Overlap Layout Calculation ---
function layoutEvents(events) {
  const sorted = [...events]
    .map((ev) => ({
      ...ev,
      startM: timeToMins(ev.start),
      endM: Math.max(timeToMins(ev.end), timeToMins(ev.start) + 15)
    }))
    .sort((a, b) => a.startM - b.startM || b.endM - a.endM);

  const positioned = [];
  let cluster = [];
  let clusterEnd = -1;

  function flushCluster() {
    if (cluster.length === 0) return;
    const columns = [];
    cluster.forEach((item) => {
      let placed = false;
      for (let i = 0; i < columns.length; i++) {
        if (columns[i] <= item.startM) {
          columns[i] = item.endM;
          item.col = i;
          placed = true;
          break;
        }
      }
      if (!placed) {
        item.col = columns.length;
        columns.push(item.endM);
      }
    });
    const totalCols = columns.length;
    cluster.forEach((item) => {
      item.totalCols = totalCols;
      positioned.push(item);
    });
    cluster = [];
  }

  sorted.forEach((item) => {
    if (cluster.length === 0 || item.startM < clusterEnd) {
      cluster.push(item);
      clusterEnd = Math.max(clusterEnd, item.endM);
    } else {
      flushCluster();
      cluster.push(item);
      clusterEnd = item.endM;
    }
  });
  flushCluster();

  return positioned;
}

function renderTimeline() {
  const grid = els.timelineGrid;
  grid.innerHTML = "";

  // Render 24 hour rows
  for (let h = 0; h < 24; h++) {
    const row = document.createElement("div");
    row.className = "hour-row";
    row.style.top = `${h * HOUR_HEIGHT}px`;
    row.dataset.hour = String(h);

    const label = document.createElement("span");
    label.className = "hour-label";
    label.textContent = `${String(h).padStart(2, "0")}:00`;
    row.appendChild(label);

    row.addEventListener("click", (e) => {
      const rect = row.getBoundingClientRect();
      const offsetY = e.clientY - rect.top;
      const minsOffset = offsetY >= HOUR_HEIGHT / 2 ? 30 : 0;
      const startMins = h * 60 + minsOffset;
      const endMins = Math.min(1440, startMins + 60);
      openEventModal(null, { start: minsToTime(startMins), end: minsToTime(endMins) });
    });

    grid.appendChild(row);
  }

  // Render MMC cleaning zone bands behind events
  const day = getDayData();
  renderMmcZones(grid, day.events);

  // Current time line (only when viewing today)
  if (currentDateKey === formatDateKey(new Date())) {
    const now = new Date();
    const nowMins = now.getHours() * 60 + now.getMinutes();
    const line = document.createElement("div");
    line.className = "current-time-line";
    line.id = "currentTimeLine";
    line.style.top = `${(nowMins / 60) * HOUR_HEIGHT}px`;
    grid.appendChild(line);
  }

  // Render events
  const filtered = currentFilter === "all"
    ? day.events
    : day.events.filter((ev) => ev.category === currentFilter);

  const laidOut = layoutEvents(filtered);

  laidOut.forEach((ev) => {
    const top = (ev.startM / 60) * HOUR_HEIGHT;
    const durationM = Math.max(10, ev.endM - ev.startM);
    const height = Math.max(24, Math.round((durationM / 60) * HOUR_HEIGHT) - 2);
    const isCompact = height < 44;
    const widthPct = 100 / ev.totalCols;
    const leftPct = ev.col * widthPct;

    const block = document.createElement("div");
    block.className = `event-block cat-${ev.category}${ev.done ? " is-done" : ""}${isCompact ? " is-compact" : ""}`;
    block.style.top = `${top}px`;
    block.style.height = `${height}px`;
    block.style.setProperty("--block-height", `${height}px`);
    block.style.left = `calc(${leftPct}% + 2px)`;
    block.style.width = `calc(${widthPct}% - 4px)`;
    block.title = `${ev.start}–${ev.end} ${ev.title}${ev.note ? `\n${ev.note}` : ""}`;

    const cat = CATEGORIES[ev.category] || CATEGORIES.other;

    const topRow = document.createElement("div");
    topRow.className = "event-top";

    const titleWrap = document.createElement("div");
    titleWrap.className = "event-title-wrap";

    const checkBtn = document.createElement("button");
    checkBtn.type = "button";
    checkBtn.className = "event-check-btn";
    checkBtn.title = ev.done ? "未完了に戻す" : "完了にする";
    checkBtn.textContent = ev.done ? "✓" : "";
    checkBtn.addEventListener("pointerdown", (e) => e.stopPropagation());
    checkBtn.addEventListener("click", (e) => {
      e.stopPropagation();
      toggleEventDone(ev.id);
    });

    const titleEl = document.createElement("span");
    titleEl.className = "event-title";
    titleEl.textContent = `${cat.icon} ${ev.title}`;

    titleWrap.appendChild(checkBtn);
    titleWrap.appendChild(titleEl);

    const timeEl = document.createElement("span");
    timeEl.className = "event-time";
    timeEl.textContent = `${ev.start}–${ev.end}`;

    topRow.appendChild(titleWrap);
    topRow.appendChild(timeEl);
    block.appendChild(topRow);

    if (ev.note) {
      const noteEl = document.createElement("div");
      noteEl.className = "event-note";
      noteEl.textContent = ev.note;
      block.appendChild(noteEl);
    }

    const resizeHandle = document.createElement("div");
    resizeHandle.className = "event-resize-handle";
    resizeHandle.title = "ドラッグで長さを調整";
    block.appendChild(resizeHandle);

    attachEventDragAndResize(block, resizeHandle, timeEl, ev);

    grid.appendChild(block);
  });
}

function renderMmcZones(grid, events) {
  const meals = (events || [])
    .filter((ev) => ev.category === "meal")
    .sort((a, b) => timeToMins(a.start) - timeToMins(b.start));

  if (meals.length === 0) return;

  for (let i = 0; i < meals.length - 1; i++) {
    const prevEnd = timeToMins(meals[i].end);
    const nextStart = timeToMins(meals[i + 1].start);
    const zoneStart = prevEnd + 90;
    if (nextStart - zoneStart >= 30) {
      appendMmcZone(grid, zoneStart, nextStart, "🧹 MMCお掃除タイム");
    }
  }

  const lastEnd = timeToMins(meals[meals.length - 1].end);
  if (lastEnd + 90 < 1410) {
    appendMmcZone(grid, lastEnd + 90, 1440, "🧹 夜間MMCタイム");
  }
}

function appendMmcZone(grid, startMins, endMins, labelText) {
  const zone = document.createElement("div");
  zone.className = "mmc-zone";
  zone.style.top = `${(startMins / 60) * HOUR_HEIGHT}px`;
  zone.style.height = `${((endMins - startMins) / 60) * HOUR_HEIGHT}px`;

  const label = document.createElement("span");
  label.className = "mmc-zone-label";
  label.textContent = labelText;
  zone.appendChild(label);
  grid.appendChild(zone);
}

function attachEventDragAndResize(block, resizeHandle, timeEl, ev) {
  let suppressNextClick = false;

  function startInteraction(mode, e) {
    if (e.button !== 0) return;
    e.stopPropagation();

    const startY = e.clientY;
    const origStart = timeToMins(ev.start);
    const origEnd = Math.max(origStart + 15, timeToMins(ev.end));
    const origDur = origEnd - origStart;
    let moved = false;
    let newStart = origStart;
    let newEnd = origEnd;

    const onMove = (evMove) => {
      const dy = evMove.clientY - startY;
      if (!moved && Math.abs(dy) < 6) return;
      if (!moved) {
        moved = true;
        block.classList.add("is-dragging");
      }

      const deltaMins = Math.round(((dy / HOUR_HEIGHT) * 60) / 5) * 5;
      if (mode === "move") {
        newStart = Math.max(0, Math.min(1440 - origDur, origStart + deltaMins));
        newEnd = newStart + origDur;
        block.style.top = `${(newStart / 60) * HOUR_HEIGHT}px`;
      } else {
        newEnd = Math.max(origStart + 15, Math.min(1440, origEnd + deltaMins));
        const h = Math.max(24, Math.round(((newEnd - origStart) / 60) * HOUR_HEIGHT) - 2);
        block.style.height = `${h}px`;
        block.style.setProperty("--block-height", `${h}px`);
      }
      timeEl.textContent = `${minsToTime(newStart)}–${minsToTime(newEnd)}`;
    };

    const onUp = () => {
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", onUp);
      window.removeEventListener("pointercancel", onUp);
      block.classList.remove("is-dragging");

      if (moved) {
        suppressNextClick = true;
        setTimeout(() => { suppressNextClick = false; }, 120);
        const day = getDayData();
        const target = day.events.find((item) => item.id === ev.id);
        if (target) {
          target.start = minsToTime(newStart);
          target.end = minsToTime(newEnd);
          saveStore();
          renderAll();
          showToast(`「${target.title}」を ${target.start}–${target.end} に調整しました`);
        }
      }
    };

    window.addEventListener("pointermove", onMove);
    window.addEventListener("pointerup", onUp);
    window.addEventListener("pointercancel", onUp);
  }

  block.addEventListener("pointerdown", (e) => {
    if (e.target === resizeHandle) return;
    startInteraction("move", e);
  });

  resizeHandle.addEventListener("pointerdown", (e) => {
    startInteraction("resize", e);
  });

  block.addEventListener("click", () => {
    if (suppressNextClick) return;
    openEventModal(ev);
  });
}

function updateMmcLivePill(day, nowMins) {
  const pill = els.mmcLivePill;
  const meals = (day.events || [])
    .filter((ev) => ev.category === "meal")
    .sort((a, b) => timeToMins(a.start) - timeToMins(b.start));

  if (meals.length === 0) {
    pill.hidden = true;
    return;
  }

  const activeMeal = meals.find((ev) => timeToMins(ev.start) <= nowMins && nowMins < timeToMins(ev.end));
  if (activeMeal) {
    pill.hidden = false;
    pill.className = "mmc-live-pill is-digesting";
    pill.textContent = "🍽️ 食事中（よく噛んで）";
    return;
  }

  const pastMeals = meals.filter((ev) => timeToMins(ev.end) <= nowMins);
  if (pastMeals.length === 0) {
    pill.hidden = false;
    pill.className = "mmc-live-pill is-done";
    pill.textContent = "🧹 朝の空腹MMC中（白湯・水分◎）";
    return;
  }

  const lastMeal = pastMeals[pastMeals.length - 1];
  const elapsed = nowMins - timeToMins(lastMeal.end);
  pill.hidden = false;

  if (elapsed < 90) {
    pill.className = "mmc-live-pill is-digesting";
    pill.textContent = `🍽️ 消化中（あと${formatDuration(90 - elapsed)}でMMC）`;
  } else if (elapsed < 240) {
    pill.className = "mmc-live-pill is-active";
    pill.textContent = `🧹 MMC稼働中（食後${formatDuration(elapsed)}）`;
  } else {
    pill.className = "mmc-live-pill is-done";
    pill.textContent = `✨ MMC完了（食後${formatDuration(elapsed)}）`;
  }
}

function getSimpleMealEntries(day) {
  const sm = day.simpleMeals || { breakfast: "", lunch: "", dinner: "", snacks: [] };
  const entries = [];
  if (sm.breakfast) entries.push({ label: "朝", time: sm.breakfast, mins: timeToMins(sm.breakfast), isSnack: false });
  if (sm.lunch) entries.push({ label: "昼", time: sm.lunch, mins: timeToMins(sm.lunch), isSnack: false });
  if (sm.dinner) entries.push({ label: "夜", time: sm.dinner, mins: timeToMins(sm.dinner), isSnack: false });
  (sm.snacks || []).forEach((t, idx) => {
    if (t) entries.push({ label: `間食${idx + 1}`, time: t, mins: timeToMins(t), isSnack: true });
  });
  return entries.sort((a, b) => a.mins - b.mins);
}

function renderSimpleSnackInputs(day, force = false) {
  const wrap = els.simpleSnackList;
  if (!wrap) return;
  const sm = day.simpleMeals;
  // Avoid rebuilding DOM while user is actively typing in a snack time input
  if (
    !force &&
    document.activeElement &&
    wrap.contains(document.activeElement) &&
    document.activeElement.tagName === "INPUT"
  ) {
    return;
  }
  wrap.innerHTML = "";
  (sm.snacks || []).forEach((val, idx) => {
    const row = document.createElement("div");
    row.className = "simple-snack-item";

    const tag = document.createElement("span");
    tag.className = "simple-snack-tag";
    tag.textContent = `間食${idx + 1}`;

    const inp = document.createElement("input");
    inp.type = "time";
    inp.className = "simple-mmc-time-input";
    inp.value = val || "";
    inp.setAttribute("aria-label", `間食${idx + 1}の時刻`);
    inp.addEventListener("change", (e) => {
      day.simpleMeals.snacks[idx] = e.target.value || "";
      saveStore();
      renderBarometerAndScore();
      renderCalendar();
      renderNowBanner();
    });

    const del = document.createElement("button");
    del.type = "button";
    del.className = "simple-time-clear-btn";
    del.title = `間食${idx + 1}を削除`;
    del.setAttribute("aria-label", `間食${idx + 1}を削除`);
    del.textContent = "✕";
    del.addEventListener("click", () => {
      del.blur();
      day.simpleMeals.snacks.splice(idx, 1);
      saveStore();
      renderSimpleSnackInputs(day, true);
      renderBarometerAndScore();
      renderCalendar();
      renderNowBanner();
      showToast(`🍪 間食${idx + 1}を削除しました`);
    });

    row.append(tag, inp, del);
    wrap.appendChild(row);
  });
}

function updateSimpleMmcUi(day, nowMins, isToday) {
  const pill = els.mmcLivePill;
  const statusEl = els.simpleMmcStatus;
  const gapsEl = els.simpleMmcGaps;
  const sm = day.simpleMeals || { breakfast: "", lunch: "", dinner: "", snacks: [] };

  if (els.simpleBreakfastInput && document.activeElement !== els.simpleBreakfastInput) {
    els.simpleBreakfastInput.value = sm.breakfast || "";
  }
  if (els.simpleLunchInput && document.activeElement !== els.simpleLunchInput) {
    els.simpleLunchInput.value = sm.lunch || "";
  }
  if (els.simpleDinnerInput && document.activeElement !== els.simpleDinnerInput) {
    els.simpleDinnerInput.value = sm.dinner || "";
  }
  renderSimpleSnackInputs(day);

  const entries = getSimpleMealEntries(day);

  // Render intervals between consecutive meals / snacks
  if (gapsEl) {
    if (entries.length >= 2) {
      gapsEl.hidden = false;
      gapsEl.innerHTML = "";
      for (let i = 0; i < entries.length - 1; i++) {
        const a = entries[i];
        const b = entries[i + 1];
        const gap = b.mins - a.mins;
        const chip = document.createElement("span");
        const isGood = gap >= 240;
        const isOk = gap >= 180;
        chip.className = `mmc-gap-chip ${isGood ? "is-good" : isOk ? "" : "is-short"}`;
        const mark = isGood ? "◎MMC十分" : isOk ? "○お掃除中" : "△短め";
        chip.textContent = `${a.label}(${a.time})→${b.label}(${b.time}): ${formatDuration(gap)} ${mark}`;
        gapsEl.appendChild(chip);
      }
    } else {
      gapsEl.hidden = true;
      gapsEl.innerHTML = "";
    }
  }

  if (entries.length === 0) {
    if (pill) pill.hidden = true;
    if (statusEl) {
      statusEl.className = "simple-mmc-status";
      statusEl.textContent = "朝・昼・夜や間食の時刻を入力すると自動計算";
    }
    return;
  }

  if (!isToday) {
    if (pill) pill.hidden = true;
    if (statusEl) {
      statusEl.className = "simple-mmc-status";
      const last = entries[entries.length - 1];
      statusEl.textContent = `記録済み ${entries.length}件（最終：${last.label} ${last.time}）`;
    }
    return;
  }

  const pastEntries = entries.filter((e) => e.mins <= nowMins);
  let stateClass = "is-done";
  let pillText = "";
  let detailText = "";

  if (pastEntries.length === 0) {
    const first = entries[0];
    stateClass = "is-done";
    pillText = `🧹 空腹MMC中（次 ${first.label} ${first.time}）`;
    detailText = `🧹 朝の空腹MMC中（次は ${first.label} ${first.time}）`;
  } else {
    const last = pastEntries[pastEntries.length - 1];
    const elapsed = nowMins - last.mins;
    if (elapsed < 90) {
      stateClass = "is-digesting";
      pillText = `🍽️ 消化中（食後${formatDuration(elapsed)}・MMCまで${formatDuration(90 - elapsed)}）`;
      detailText = `🍽️ 消化中（${last.label} ${last.time}から${formatDuration(elapsed)}｜あと${formatDuration(90 - elapsed)}でMMC開始）`;
    } else if (elapsed < 240) {
      stateClass = "is-active";
      pillText = `🧹 MMC稼働中（食後${formatDuration(elapsed)}・残り${formatDuration(240 - elapsed)}）`;
      detailText = `🧹 MMC稼働中（${last.label} ${last.time}から${formatDuration(elapsed)}｜4時間まであと${formatDuration(240 - elapsed)}）`;
    } else {
      stateClass = "is-done";
      pillText = `✨ MMC完了（食後${formatDuration(elapsed)}・食事OK）`;
      detailText = `✨ MMC完了（${last.label} ${last.time}から${formatDuration(elapsed)}・次の食事OK）`;
    }
  }

  if (pill) {
    pill.hidden = false;
    pill.className = `mmc-live-pill ${stateClass}`;
    pill.textContent = pillText;
  }
  if (statusEl) {
    statusEl.className = `simple-mmc-status ${stateClass}`;
    statusEl.textContent = detailText;
  }
}

function renderNowBanner() {
  const now = new Date();
  const hh = String(now.getHours()).padStart(2, "0");
  const mm = String(now.getMinutes()).padStart(2, "0");
  els.liveTime.textContent = `${hh}:${mm}`;

  const day = getDayData();
  const todayKey = formatDateKey(now);

  // Simple Mode Banner: Habit progress & today's condition summary
  if (getAppMode() === "simple") {
    const nowMins = now.getHours() * 60 + now.getMinutes();
    updateSimpleMmcUi(day, nowMins, currentDateKey === todayKey);
    const score = calcDayScore(day, "simple");
    const baro = calcBarometer(day);
    const totalHabits = HABITS.length;
    const doneHabits = score.checkedCount;
    const pct = totalHabits === 0 ? 0 : Math.round((doneHabits / totalHabits) * 100);
    els.completionSummary.textContent = `習慣 ${doneHabits} / ${totalHabits}`;
    els.completionBar.style.width = `${pct}%`;

    if (currentDateKey !== todayKey) {
      const baroPart = baro ? ` ／ 体調 <strong>${baro.pct}%（${baro.label}）</strong>` : "";
      els.nowStatusText.innerHTML = `${formatDateJapanese(currentDateKey)} の記録を表示中（習慣 ${doneHabits}/${totalHabits}${baroPart}）`;
      return;
    }

    if (baro) {
      els.nowStatusText.innerHTML = `今日の体調: <strong>${baro.pct}%（${baro.label}）</strong>　／　ととのいスコア: <strong>${score.total}点</strong>`;
    } else if (doneHabits > 0) {
      els.nowStatusText.innerHTML = `今日の習慣を <strong>${doneHabits} / ${totalHabits}</strong> 件チェック済み。体調もひとこと記録してみましょう🌿`;
    } else {
      els.nowStatusText.textContent = "🌿 まずはできる習慣チェックと、今の体調を1つずつ記録してみましょう。";
    }
    return;
  }

  // Schedule Mode Banner: Current/Next event & MMC status
  const total = day.events.length;
  const done = day.events.filter((ev) => ev.done).length;
  const pct = total === 0 ? 0 : Math.round((done / total) * 100);
  els.completionSummary.textContent = `達成 ${done} / ${total}`;
  els.completionBar.style.width = `${pct}%`;

  if (currentDateKey !== todayKey) {
    els.nowStatusText.innerHTML = `${formatDateJapanese(currentDateKey)} のスケジュールを表示中（予定 ${total}件）`;
    els.mmcLivePill.hidden = true;
    return;
  }

  const nowMins = now.getHours() * 60 + now.getMinutes();
  updateMmcLivePill(day, nowMins);
  const sorted = [...day.events].sort((a, b) => timeToMins(a.start) - timeToMins(b.start));
  const currentEv = sorted.find((ev) => timeToMins(ev.start) <= nowMins && nowMins < timeToMins(ev.end));
  const nextEv = sorted.find((ev) => timeToMins(ev.start) > nowMins);

  if (currentEv) {
    const cat = CATEGORIES[currentEv.category] || CATEGORIES.other;
    const remain = timeToMins(currentEv.end) - nowMins;
    let html = `いま: <strong>${cat.icon} ${escapeHtml(currentEv.title)}</strong>（残り${formatDuration(remain)}）`;
    if (nextEv) {
      html += `　／　つぎ: ${nextEv.start} ${escapeHtml(nextEv.title)}`;
    }
    els.nowStatusText.innerHTML = html;
  } else if (nextEv) {
    const wait = timeToMins(nextEv.start) - nowMins;
    const cat = CATEGORIES[nextEv.category] || CATEGORIES.other;
    els.nowStatusText.innerHTML = `つぎの予定: <strong>${nextEv.start} ${cat.icon} ${escapeHtml(nextEv.title)}</strong>（あと${formatDuration(wait)}）`;
  } else {
    els.nowStatusText.textContent = total > 0
      ? "本日の予定はすべて終了しました。お疲れさまでした🌿"
      : "今日の予定を追加して、心地よい1日のリズムを作りましょう。";
  }

  // Update current time red line position if present
  const line = document.getElementById("currentTimeLine");
  if (line) {
    line.style.top = `${(nowMins / 60) * HOUR_HEIGHT}px`;
  }
}

function scrollToNow(smooth = true) {
  if (getAppMode() !== "schedule" || !els.timelineViewport) return;
  const now = new Date();
  const targetHour = currentDateKey === formatDateKey(now) ? Math.max(0, now.getHours() - 2) : 6;
  els.timelineViewport.scrollTo({
    top: targetHour * HOUR_HEIGHT,
    behavior: smooth ? "smooth" : "auto"
  });
}

// --- Event CRUD ---
function toggleEventDone(id) {
  const day = getDayData();
  const ev = day.events.find((item) => item.id === id);
  if (!ev) return;
  ev.done = !ev.done;
  const synced = ev.done ? syncHabitsFromEvent(day, ev) : [];
  saveStore();
  renderTimeline();
  renderHabits();
  renderCalendar();
  renderBarometerAndScore();
  renderNowBanner();
  if (ev.done && synced.length > 0) {
    const extra = synced.length > 1 ? `ほか${synced.length - 1}件` : "";
    showToast(`「${ev.title}」完了！（習慣「${synced[0]}」${extra}も自動チェック✨）`);
  } else {
    showToast(ev.done ? `「${ev.title}」を完了にしました` : `「${ev.title}」を未完了に戻しました`);
  }
}

function openEventModal(ev = null, defaults = null) {
  if (ev) {
    els.eventModalTitle.textContent = "予定を編集";
    els.eventId.value = ev.id;
    els.eventTitle.value = ev.title;
    els.eventCategory.value = ev.category;
    els.eventStart.value = ev.start;
    els.eventEnd.value = ev.end === "24:00" ? "23:59" : ev.end;
    els.eventNote.value = ev.note || "";
    els.eventDone.checked = Boolean(ev.done);
    els.deleteEventBtn.hidden = false;
  } else {
    els.eventModalTitle.textContent = "予定を追加";
    els.eventId.value = "";
    els.eventTitle.value = "";
    els.eventCategory.value = "focus";
    const now = new Date();
    const defaultStart = defaults?.start || `${String(now.getHours()).padStart(2, "0")}:00`;
    const defaultEnd = defaults?.end || minsToTime(Math.min(1435, timeToMins(defaultStart) + 60));
    els.eventStart.value = defaultStart;
    els.eventEnd.value = defaultEnd === "24:00" ? "23:55" : defaultEnd;
    els.eventNote.value = "";
    els.eventDone.checked = false;
    els.deleteEventBtn.hidden = true;
  }
  els.eventModal.hidden = false;
  els.eventTitle.focus();
}

function closeEventModal() {
  els.eventModal.hidden = true;
}

function handleSaveEvent(e) {
  e.preventDefault();
  const title = els.eventTitle.value.trim();
  const category = els.eventCategory.value;
  const start = els.eventStart.value;
  const end = els.eventEnd.value;
  const note = els.eventNote.value.trim();
  const done = els.eventDone.checked;

  if (!title) return;
  if (timeToMins(end) <= timeToMins(start)) {
    showToast("終了時刻は開始時刻より後に設定してください");
    return;
  }

  const day = getDayData();
  const editId = els.eventId.value;
  let savedEv = null;
  if (editId) {
    const target = day.events.find((item) => item.id === editId);
    if (target) {
      Object.assign(target, { title, category, start, end, note, done });
      savedEv = target;
    }
  } else {
    savedEv = { id: uid(), title, category, start, end, note, done };
    day.events.push(savedEv);
  }

  const synced = done && savedEv ? syncHabitsFromEvent(day, savedEv) : [];
  saveStore();
  closeEventModal();
  renderAll();
  if (synced.length > 0) {
    const extra = synced.length > 1 ? `ほか${synced.length - 1}件` : "";
    showToast(`${editId ? "予定を更新" : "予定を追加"}しました（習慣「${synced[0]}」${extra}も自動チェック✨）`);
  } else {
    showToast(editId ? "予定を更新しました" : "予定を追加しました");
  }
}

function handleDeleteEvent() {
  const editId = els.eventId.value;
  if (!editId) return;
  const day = getDayData();
  day.events = day.events.filter((item) => item.id !== editId);
  saveStore();
  closeEventModal();
  renderAll();
  showToast("予定を削除しました");
}
