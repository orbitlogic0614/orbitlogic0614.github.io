// ============================================================
// app.js — 全体描画統合・イベントリスナー登録・アプリ初期化
// ============================================================
"use strict";

// --- Render Functions ---
function renderAll() {
  renderDateHeader();
  renderCalendar();
  renderBarometerAndScore();
  renderHabits();
  if (getAppMode() === "schedule") {
    renderTimeline();
  }
  renderCheckin();
  renderBalanceAndAdvice();
  renderNowBanner();
  renderTemplateModalLists();
  renderFodmapPanel();
  renderIbsGuidePanel();
  if (typeof syncPostureHabitButton === "function") syncPostureHabitButton();
  if (typeof renderPostureHourlyTimer === "function") renderPostureHourlyTimer();
  if (typeof renderDashboardSssPill === "function") renderDashboardSssPill();
  if (typeof renderMedsTracker === "function") renderMedsTracker();
  if (typeof renderFodmapChallenge === "function") renderFodmapChallenge();
}

// --- Event Listeners ---
function bindEvents() {
  // Date navigation
  els.prevDayBtn.addEventListener("click", () => {
    const d = parseDateKey(currentDateKey);
    d.setDate(d.getDate() - 1);
    currentDateKey = formatDateKey(d);
    syncCalendarToDate(currentDateKey);
    renderAll();
  });

  els.nextDayBtn.addEventListener("click", () => {
    const d = parseDateKey(currentDateKey);
    d.setDate(d.getDate() + 1);
    currentDateKey = formatDateKey(d);
    syncCalendarToDate(currentDateKey);
    renderAll();
  });

  els.todayBtn.addEventListener("click", () => {
    currentDateKey = formatDateKey(new Date());
    syncCalendarToDate(currentDateKey);
    renderAll();
    scrollToNow(true);
  });

  els.datePicker.addEventListener("change", (e) => {
    if (e.target.value) {
      currentDateKey = e.target.value;
      syncCalendarToDate(currentDateKey);
      renderAll();
    }
  });

  // Monthly calendar navigation
  els.calPrevMonthBtn.addEventListener("click", () => {
    calendarMonth -= 1;
    if (calendarMonth < 0) {
      calendarMonth = 11;
      calendarYear -= 1;
    }
    renderCalendar();
  });

  els.calNextMonthBtn.addEventListener("click", () => {
    calendarMonth += 1;
    if (calendarMonth > 11) {
      calendarMonth = 0;
      calendarYear += 1;
    }
    renderCalendar();
  });

  els.calThisMonthBtn.addEventListener("click", () => {
    const now = new Date();
    currentDateKey = formatDateKey(now);
    calendarYear = now.getFullYear();
    calendarMonth = now.getMonth();
    renderAll();
    scrollToNow(true);
  });

  els.copyPrevDayBtn.addEventListener("click", copyFromPreviousDay);

  // App Mode switcher (Header segmented toggle & Settings modal select)
  document.querySelectorAll("[data-appmode]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const next = btn.dataset.appmode;
      if (next === getAppMode()) return;
      applyAppMode(next, true);
      showToast(next === "simple"
        ? "🌿 シンプルモードに切り替えました（習慣・体調チェック中心）"
        : "🗓️ スケジュールモードに切り替えました（24時間タイムライン表示）"
      );
    });
  });

  if (els.appModeSelect) {
    els.appModeSelect.addEventListener("change", (e) => {
      const next = e.target.value;
      applyAppMode(next, true);
      showToast(next === "simple"
        ? "🌿 シンプルモードに切り替えました"
        : "🗓️ スケジュールモードに切り替えました"
      );
    });
  }

  // Header actions
  els.addEventBtn.addEventListener("click", () => openEventModal());
  els.templateBtn.addEventListener("click", () => {
    els.templateModal.hidden = false;
  });
  if (els.toolsBtn) {
    els.toolsBtn.addEventListener("click", () => openToolsTab("breathe"));
  }
  if (els.settingsBtn) {
    els.settingsBtn.addEventListener("click", () => {
      els.settingsModal.hidden = false;
    });
  }
  if (els.habitViewSwitch) {
    els.habitViewSwitch.querySelectorAll("[data-habit-view]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const wantDetail = btn.dataset.habitView === "detail";
        if (wantDetail === habitDetailsExpanded && (wantDetail || expandedHabitIds.size === 0)) return;
        if (!wantDetail) expandedHabitIds.clear();
        setHabitDetailsExpanded(wantDetail);
        renderHabits();
      });
    });
  }
  if (els.habitIbsPill) {
    els.habitIbsPill.addEventListener("click", () => {
      els.settingsModal.hidden = false;
    });
  }
  if (els.habitPhaseBar) {
    els.habitPhaseBar.querySelectorAll("[data-phase]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const next = btn.dataset.phase;
        if (!IBS_PHASES[next] || next === getIbsPhase()) return;
        store.ibsPhase = next;
        saveStore();
        renderHabits();
        renderBalanceAndAdvice();
        if (typeof updateMountainClimber === "function") updateMountainClimber();
        showToast(`🧭 ${IBS_PHASES[next].label} に切り替えました`);
      });
    });
  }
  const bindSimpleMealInput = (inputEl, key, label) => {
    if (!inputEl) return;
    inputEl.addEventListener("change", (e) => {
      const day = getDayData();
      day.simpleMeals[key] = e.target.value || "";
      saveStore();
      renderBarometerAndScore();
      renderCalendar();
      renderNowBanner();
      if (day.simpleMeals[key]) {
        showToast(`🍽️ ${label}の終了時刻を ${day.simpleMeals[key]} に設定しました🧹`);
      }
    });
  };
  bindSimpleMealInput(els.simpleBreakfastInput, "breakfast", "朝");
  bindSimpleMealInput(els.simpleLunchInput, "lunch", "昼");
  bindSimpleMealInput(els.simpleDinnerInput, "dinner", "夜");

  document.querySelectorAll("[data-clear-meal]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const key = btn.dataset.clearMeal;
      const day = getDayData();
      if (!day.simpleMeals || !day.simpleMeals[key]) return;
      day.simpleMeals[key] = "";
      saveStore();
      renderBarometerAndScore();
      renderCalendar();
      renderNowBanner();
      showToast("🧹 時刻をクリアしました");
    });
  });

  if (els.simpleAddSnackBtn) {
    els.simpleAddSnackBtn.addEventListener("click", () => {
      const day = getDayData();
      day.simpleMeals.snacks.push("");
      saveStore();
      renderSimpleSnackInputs(day, true);
      renderNowBanner();
      // Focus the newly added snack time input for smooth entry
      const inputs = els.simpleSnackList?.querySelectorAll("input[type='time']");
      if (inputs && inputs.length > 0) {
        inputs[inputs.length - 1].focus();
      }
    });
  }
  els.guideBtn.addEventListener("click", () => {
    renderIbsGuidePanel();
    els.guideModal.hidden = false;
  });
  if (els.sosBtn) {
    els.sosBtn.addEventListener("click", openSosModal);
  }
  if (els.checkinSosBtn) {
    els.checkinSosBtn.addEventListener("click", openSosModal);
  }
  const closeSos = () => {
    if (typeof stopCbtExhale === "function") stopCbtExhale();
    if (els.sosModal) els.sosModal.hidden = true;
  };
  if (els.closeSosModal) {
    els.closeSosModal.addEventListener("click", closeSos);
  }
  if (els.sosModal) {
    els.sosModal.addEventListener("click", (e) => {
      if (e.target === els.sosModal) closeSos();
    });
  }
  document.querySelectorAll("[data-sosmode]").forEach((btn) => {
    btn.addEventListener("click", () => {
      activeSosMode = btn.dataset.sosmode;
      renderSosPanel();
    });
  });
  if (els.sosOpenBreatheBtn) {
    els.sosOpenBreatheBtn.addEventListener("click", () => {
      closeSos();
      openToolsTab("breathe");
    });
  }
  if (els.sosOpenPelvicBtn) {
    els.sosOpenPelvicBtn.addEventListener("click", () => {
      closeSos();
      openToolsTab("pelvic");
    });
  }
  if (els.sosOpenPostureBtn) {
    els.sosOpenPostureBtn.addEventListener("click", () => {
      closeSos();
      openToolsTab("posture");
    });
  }
  if (els.sitLivePill) {
    els.sitLivePill.addEventListener("click", () => openToolsTab("pelvic"));
  }
  if (els.postureHourlyLivePill) {
    els.postureHourlyLivePill.addEventListener("click", () => openPosturePreset("hourly_quick"));
  }
  document.querySelectorAll("[data-qtool]").forEach((btn) => {
    btn.addEventListener("click", () => {
      if (btn.dataset.qtool === "workout") setWorkoutSubTab("standard");
      openToolsTab(btn.dataset.qtool);
    });
  });
  if (els.sosApplyGentlePlanBtn) {
    els.sosApplyGentlePlanBtn.addEventListener("click", () => {
      els.sosModal.hidden = true;
      applyScheduleItems(TEMPLATES.sos_gentle, "お腹がつらい日の省エネ腸ケアプラン");
    });
  }
  els.notifyToggleBtn.addEventListener("click", toggleNotifications);
  els.themeToggleBtn.addEventListener("click", () => {
    const cur = document.documentElement.getAttribute("data-theme");
    applyTheme(cur === "dark" ? "light" : "dark");
    if (typeof updateMountainClimber === "function") {
      updateMountainClimber();
    }
  });

  // Timeline controls
  els.categoryFilter.addEventListener("change", (e) => {
    currentFilter = e.target.value;
    renderTimeline();
  });
  els.scrollNowBtn.addEventListener("click", () => scrollToNow(true));
  els.saveDayAsTplBtn.addEventListener("click", () => openTemplateEditor("fromDay"));

  // Check-in controls
  els.moodSelector.querySelectorAll(".mood-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      const val = Number(btn.dataset.value);
      const day = getDayData();
      day.checkin.mood = day.checkin.mood === val ? null : val;
      saveStore();
      renderCheckin();
      renderCalendar();
      renderBarometerAndScore();
      renderBalanceAndAdvice();
      renderNowBanner();
    });
  });

  els.bloatingLevel.addEventListener("change", (e) => {
    const day = getDayData();
    day.checkin.bloating = e.target.value;
    saveStore();
    renderBarometerAndScore();
    renderCalendar();
    renderBalanceAndAdvice();
    renderNowBanner();
  });

  if (els.painLevel) {
    els.painLevel.addEventListener("change", (e) => {
      const day = getDayData();
      day.checkin.pain = e.target.value;
      saveStore();
      renderBarometerAndScore();
      renderCalendar();
      renderBalanceAndAdvice();
      renderNowBanner();
    });
  }

  els.bowelStatus.addEventListener("change", (e) => {
    const day = getDayData();
    day.checkin.bowel = e.target.value;
    saveStore();
    renderBarometerAndScore();
    renderCalendar();
    renderBalanceAndAdvice();
    renderNowBanner();
  });

  if (els.stressLevel) {
    els.stressLevel.addEventListener("change", (e) => {
      const day = getDayData();
      day.checkin.stress = e.target.value;
      saveStore();
      renderBarometerAndScore();
      renderCalendar();
      renderBalanceAndAdvice();
      renderNowBanner();
    });
  }

  if (els.postureLevel) {
    els.postureLevel.addEventListener("change", (e) => {
      const day = getDayData();
      day.checkin.posture = e.target.value;
      saveStore();
      renderBarometerAndScore();
      renderCalendar();
      renderBalanceAndAdvice();
      renderNowBanner();
    });
  }

  if (els.sleepyLevel) {
    els.sleepyLevel.addEventListener("change", (e) => {
      const day = getDayData();
      day.checkin.sleepy = e.target.value;
      saveStore();
      renderBarometerAndScore();
      renderCalendar();
      renderBalanceAndAdvice();
      renderNowBanner();
    });
  }

  if (els.sittingHours) {
    els.sittingHours.addEventListener("change", (e) => {
      const day = getDayData();
      day.checkin.sitting = e.target.value;
      saveStore();
      renderCalendar();
      renderBalanceAndAdvice();
      renderNowBanner();
    });
  }

  els.habitReuteri.addEventListener("change", (e) => {
    const day = getDayData();
    day.reuteri = e.target.checked;
    saveStore();
    renderBarometerAndScore();
    renderNowBanner();
  });

  if (els.ibsTypeSelect) {
    els.ibsTypeSelect.addEventListener("change", (e) => {
      applyIbsType(e.target.value);
    });
  }
  if (els.openIbsGuideBtn) {
    els.openIbsGuideBtn.addEventListener("click", () => {
      if (els.settingsModal) els.settingsModal.hidden = true;
      openGuideTab("ibstype");
    });
  }
  document.querySelectorAll("[data-ibsdetail]").forEach((btn) => {
    btn.addEventListener("click", () => {
      activeIbsDetailTab = btn.dataset.ibsdetail;
      renderIbsDetailTab();
    });
  });

  els.waterMinus.addEventListener("click", () => {
    const day = getDayData();
    day.checkin.water = Math.max(0, (day.checkin.water || 0) - 1);
    saveStore();
    renderCheckin();
    renderBarometerAndScore();
    renderBalanceAndAdvice();
    renderNowBanner();
  });

  els.waterPlus.addEventListener("click", () => {
    const day = getDayData();
    day.checkin.water = Math.min(20, (day.checkin.water || 0) + 1);
    saveStore();
    renderCheckin();
    renderBarometerAndScore();
    renderBalanceAndAdvice();
    renderNowBanner();
  });

  els.sleepQuality.addEventListener("change", (e) => {
    const day = getDayData();
    day.checkin.sleepQuality = e.target.value;
    saveStore();
    renderBarometerAndScore();
    renderCalendar();
    renderBalanceAndAdvice();
    renderNowBanner();
  });

  els.dailyMemo.addEventListener("input", (e) => {
    const day = getDayData();
    day.checkin.memo = e.target.value;
    saveStore();
    renderBarometerAndScore();
    renderNowBanner();
  });

  // Event Modal
  els.closeEventModal.addEventListener("click", closeEventModal);
  els.cancelEventBtn.addEventListener("click", closeEventModal);
  els.deleteEventBtn.addEventListener("click", handleDeleteEvent);
  els.eventForm.addEventListener("submit", handleSaveEvent);

  els.eventModal.addEventListener("click", (e) => {
    if (e.target === els.eventModal) closeEventModal();
  });

  document.querySelectorAll(".quick-durations .chip").forEach((chip) => {
    chip.addEventListener("click", () => {
      const mins = Number(chip.dataset.mins);
      const startM = timeToMins(els.eventStart.value || "09:00");
      const endM = Math.min(1435, startM + mins);
      els.eventEnd.value = minsToTime(endM);
    });
  });

  // Sidebar tabs
  document.querySelectorAll("[data-stab]").forEach((btn) => {
    btn.addEventListener("click", () => {
      setSidebarTab(btn.dataset.stab);
    });
  });

  // Template Manager & Editor Modals
  els.closeTemplateModal.addEventListener("click", () => {
    els.templateModal.hidden = true;
  });
  els.templateModal.addEventListener("click", (e) => {
    if (e.target === els.templateModal) els.templateModal.hidden = true;
  });
  els.createTplFromDayBtn.addEventListener("click", () => openTemplateEditor("fromDay"));
  els.createTplNewBtn.addEventListener("click", () => openTemplateEditor("new"));

  els.closeTplEditorModal.addEventListener("click", closeTemplateEditor);
  els.cancelTplEditorBtn.addEventListener("click", closeTemplateEditor);
  els.templateEditorModal.addEventListener("click", (e) => {
    if (e.target === els.templateEditorModal) closeTemplateEditor();
  });
  els.tplAddRowBtn.addEventListener("click", () => {
    const last = editorItems[editorItems.length - 1];
    const nextStart = last ? Math.min(1380, timeToMins(last.end)) : 540;
    const nextEnd = Math.min(1435, nextStart + 60);
    editorItems.push({
      start: minsToTime(nextStart),
      end: minsToTime(nextEnd),
      category: "focus",
      title: "",
      note: ""
    });
    renderTplEditorRows();
    els.tplItemsList.scrollTop = els.tplItemsList.scrollHeight;
  });
  els.tplSortRowsBtn.addEventListener("click", () => {
    editorItems.sort((a, b) => timeToMins(a.start) - timeToMins(b.start));
    renderTplEditorRows();
    showToast("予定を時刻順に並べ替えました");
  });
  els.templateEditorForm.addEventListener("submit", handleSaveTemplateEditor);

  // Tools & Settings Modals
  if (els.closeToolsModal) {
    els.closeToolsModal.addEventListener("click", () => {
      stopAllToolTimers();
      els.toolsModal.hidden = true;
    });
  }
  if (els.toolsModal) {
    els.toolsModal.addEventListener("click", (e) => {
      if (e.target === els.toolsModal) {
        stopAllToolTimers();
        els.toolsModal.hidden = true;
      }
    });
  }
  document.querySelectorAll("[data-ttab]").forEach((tab) => {
    tab.addEventListener("click", () => openToolsTab(tab.dataset.ttab));
  });
  if (els.closeSettingsModal) {
    els.closeSettingsModal.addEventListener("click", () => {
      els.settingsModal.hidden = true;
    });
  }
  if (els.settingsModal) {
    els.settingsModal.addEventListener("click", (e) => {
      if (e.target === els.settingsModal) els.settingsModal.hidden = true;
    });
  }
  document.querySelectorAll("[data-bmode]").forEach((btn) => {
    btn.addEventListener("click", () => {
      breatheMode = btn.dataset.bmode;
      document.querySelectorAll("[data-bmode]").forEach((b) => b.classList.toggle("active", b === btn));
      stopBreathing(true);
    });
  });
  els.breatheStartBtn.addEventListener("click", startBreathing);
  els.breatheStopBtn.addEventListener("click", () => stopBreathing(true));

  // Guide Modal
  els.closeGuideModal.addEventListener("click", () => {
    els.guideModal.hidden = true;
  });
  els.guideModal.addEventListener("click", (e) => {
    if (e.target === els.guideModal) els.guideModal.hidden = true;
  });
  document.querySelectorAll("[data-gtab]").forEach((tab) => {
    tab.addEventListener("click", () => {
      const target = tab.dataset.gtab;
      document.querySelectorAll("[data-gtab]").forEach((t) => t.classList.toggle("active", t === tab));
      document.querySelectorAll("[data-gpanel]").forEach((p) => {
        p.hidden = p.dataset.gpanel !== target;
      });
      if (target === "ibstype") {
        activeIbsDetailTab = getIbsType();
        renderIbsGuidePanel();
      } else if (target === "ibssss" && typeof renderIbsSssPanel === "function") {
        renderIbsSssPanel();
      } else if (target === "fodmap" && typeof renderFodmapChallenge === "function") {
        renderFodmapChallenge();
      }
      const body = els.guideModal?.querySelector(".modal-body");
      if (body) body.scrollTop = 0;
    });
  });

  // Quick jump buttons inside Guide Modal (e.g., Roadmap -> other guide tabs or care tools)
  document.querySelectorAll("[data-jump-gtab]").forEach((btn) => {
    btn.addEventListener("click", () => {
      openGuideTab(btn.dataset.jumpGtab, btn.dataset.jumpGsub || null, btn.dataset.jumpGsec || null);
    });
  });
  document.querySelectorAll("[data-jump-ttool]").forEach((btn) => {
    btn.addEventListener("click", () => {
      if (els.guideModal) els.guideModal.hidden = true;
      openToolsTab(btn.dataset.jumpTtool);
    });
  });
  document.querySelectorAll("[data-open-report]").forEach((btn) => {
    btn.addEventListener("click", () => {
      if (els.guideModal) els.guideModal.hidden = true;
      openReportModal(currentReportDays);
    });
  });
  document.querySelectorAll("[data-set-phase]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const next = btn.dataset.setPhase;
      if (!IBS_PHASES[next]) return;
      store.ibsPhase = next;
      saveStore();
      renderHabits();
      renderBalanceAndAdvice();
      if (typeof updateMountainClimber === "function") updateMountainClimber();
      if (els.guideModal) els.guideModal.hidden = true;
      showToast(`🧭 ${IBS_PHASES[next].label} に設定しました`);
    });
  });

  // Roadmap & Evidence-Based Approaches sub-tabs
  document.querySelectorAll("[data-rsub]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const target = btn.dataset.rsub;
      document.querySelectorAll("[data-rsub]").forEach((b) => b.classList.toggle("active", b === btn));
      document.querySelectorAll("[data-rsubpanel]").forEach((p) => {
        p.hidden = p.dataset.rsubpanel !== target;
      });
      const body = els.guideModal?.querySelector(".modal-body");
      if (body) body.scrollTop = 0;
    });
  });

  // Autonomic Guide sub-tabs
  document.querySelectorAll("[data-asub]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const target = btn.dataset.asub;
      document.querySelectorAll("[data-asub]").forEach((b) => b.classList.toggle("active", b === btn));
      document.querySelectorAll("[data-asubpanel]").forEach((p) => {
        p.hidden = p.dataset.asubpanel !== target;
      });
      const body = els.guideModal?.querySelector(".modal-body");
      if (body) body.scrollTop = 0;
    });
  });

  // Jump links inside Autonomic Guide (switch sub-tab or practice individual posture step)
  document.querySelectorAll("[data-jump-asub]").forEach((btn) => {
    btn.addEventListener("click", () => {
      openGuideTab("autonomic", btn.dataset.jumpAsub);
    });
  });
  document.querySelectorAll("[data-practice-posture-step]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const stepIdx = Number(btn.dataset.practicePostureStep);
      if (els.guideModal) els.guideModal.hidden = true;
      openPostureToolAtStep(stepIdx);
    });
  });
  document.querySelectorAll("[data-practice-posture-preset]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const presetKey = btn.dataset.practicePosturePreset;
      if (els.guideModal) els.guideModal.hidden = true;
      openPosturePreset(presetKey);
    });
  });

  // School / Gas Leakage Guide sub-tabs
  document.querySelectorAll("[data-sgsub]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const target = btn.dataset.sgsub;
      document.querySelectorAll("[data-sgsub]").forEach((b) => b.classList.toggle("active", b === btn));
      document.querySelectorAll("[data-sgsubpanel]").forEach((p) => {
        p.hidden = p.dataset.sgsubpanel !== target;
      });
      const body = els.guideModal?.querySelector(".modal-body");
      if (body) body.scrollTop = 0;
    });
  });

  // Posture, Sitting & IBS Comprehensive Guide sub-tabs & interactive controls
  document.querySelectorAll("[data-pssub]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const target = btn.dataset.pssub;
      document.querySelectorAll("[data-pssub]").forEach((b) => b.classList.toggle("active", b === btn));
      document.querySelectorAll("[data-pssubpanel]").forEach((p) => {
        p.hidden = p.dataset.pssubpanel !== target;
      });
      const body = els.guideModal?.querySelector(".modal-body");
      if (body) body.scrollTop = 0;
    });
  });

  document.querySelectorAll("[data-psconcern]").forEach((btn) => {
    btn.addEventListener("click", () => {
      activePsConcern = btn.dataset.psconcern;
      renderPsConcernResult();
    });
  });

  const psSimSitRange = document.getElementById("psSimSitRange");
  const psSimMoveRange = document.getElementById("psSimMoveRange");
  if (psSimSitRange) psSimSitRange.addEventListener("input", renderPsSitSimulator);
  if (psSimMoveRange) psSimMoveRange.addEventListener("input", renderPsSitSimulator);

  const postureSitPanel = document.querySelector('[data-gpanel="posturesit"]');
  if (postureSitPanel) {
    postureSitPanel.addEventListener("click", (e) => {
      const jumpBtn = e.target.closest("[data-ps-jump-tool]");
      if (!jumpBtn) return;
      const toolName = jumpBtn.dataset.psJumpTool;
      if (els.guideModal) els.guideModal.hidden = true;
      if (toolName) openToolsTab(toolName);
    });
  }

  const openPostureSitGuideFromToolBtn = document.getElementById("openPostureSitGuideFromToolBtn");
  if (openPostureSitGuideFromToolBtn) {
    openPostureSitGuideFromToolBtn.addEventListener("click", () => {
      stopAllToolTimers();
      if (els.toolsModal) els.toolsModal.hidden = true;
      openGuideTab("posturesit");
    });
  }

  const openPostureSimFromToolBtn = document.getElementById("openPostureSimFromToolBtn");
  if (openPostureSimFromToolBtn) {
    openPostureSimFromToolBtn.addEventListener("click", () => {
      stopAllToolTimers();
      if (els.toolsModal) els.toolsModal.hidden = true;
      openGuideTab("posturesit");
      const sittingBtn = document.querySelector('[data-pssub="sitting"]');
      if (sittingBtn) sittingBtn.click();
    });
  }

  // Real-time Posture Mastery Simulator events
  const postureSimNeckRange = document.getElementById("postureSimNeckRange");
  const postureSimPelvisRange = document.getElementById("postureSimPelvisRange");
  const postureSimScreenRange = document.getElementById("postureSimScreenRange");
  if (postureSimNeckRange) postureSimNeckRange.addEventListener("input", renderLivePostureSimulator);
  if (postureSimPelvisRange) postureSimPelvisRange.addEventListener("input", renderLivePostureSimulator);
  if (postureSimScreenRange) postureSimScreenRange.addEventListener("input", renderLivePostureSimulator);

  document.querySelectorAll("[data-pssimmode]").forEach((btn) => {
    btn.addEventListener("click", () => setPsSimMode(btn.dataset.pssimmode));
  });

  document.querySelectorAll("[data-psscene]").forEach((btn) => {
    btn.addEventListener("click", () => setPsSimScene(btn.dataset.psscene));
  });

  // Interactive Seat Cushion Advisor events
  document.querySelectorAll("[data-cgoal]").forEach((btn) => {
    btn.addEventListener("click", () => {
      activeCushionGoal = btn.dataset.cgoal || "pelvic";
      renderCushionAdvisor();
    });
  });
  document.querySelectorAll("[data-cplace]").forEach((btn) => {
    btn.addEventListener("click", () => {
      activeCushionPlace = btn.dataset.cplace || "home_chair";
      renderCushionAdvisor();
    });
  });

  document.querySelectorAll("[data-psfoot]").forEach((btn) => {
    btn.addEventListener("click", () => {
      psFootState = btn.dataset.psfoot || "flat";
      renderLivePostureSimulator();
    });
  });

  document.querySelectorAll("[data-psdist]").forEach((btn) => {
    btn.addEventListener("click", () => {
      psDistState = btn.dataset.psdist || "just";
      renderLivePostureSimulator();
    });
  });

  document.querySelectorAll("[data-pspreset]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const pre = PS_POSTURE_PRESETS[btn.dataset.pspreset];
      if (!pre) return;
      applyPostureSimValues(pre);
      renderLivePostureSimulator();
    });
  });

  // Interactive FODMAP Guide events
  if (els.fodmapSearchInput) {
    els.fodmapSearchInput.addEventListener("input", (e) => {
      fodmapQuery = e.target.value;
      renderFodmapPanel();
    });
  }
  document.querySelectorAll("[data-ffilter]").forEach((btn) => {
    btn.addEventListener("click", () => {
      fodmapFilter = btn.dataset.ffilter;
      document.querySelectorAll("[data-ffilter]").forEach((b) => b.classList.toggle("active", b === btn));
      renderFodmapPanel();
    });
  });
  if (els.fodmapAddForm) {
    els.fodmapAddForm.addEventListener("submit", (e) => {
      e.preventDefault();
      const name = els.customFoodName.value.trim();
      const rating = els.customFoodRating.value;
      const note = els.customFoodNote.value.trim();
      if (!name) return;
      getCustomFoods().unshift({ id: uid(), name, rating, note });
      saveStore();
      els.customFoodName.value = "";
      els.customFoodNote.value = "";
      renderFodmapPanel();
      showToast(`マイ食材「${name}」を追加しました🥗`);
    });
  }

  // Report Modal
  els.reportBtn.addEventListener("click", () => openReportModal(currentReportDays));
  els.closeReportModal.addEventListener("click", () => {
    els.reportModal.hidden = true;
  });
  els.reportModal.addEventListener("click", (e) => {
    if (e.target === els.reportModal) els.reportModal.hidden = true;
  });
  document.querySelectorAll("[data-rrange]").forEach((btn) => {
    btn.addEventListener("click", () => openReportModal(Number(btn.dataset.rrange)));
  });
  els.copyReportBtn.addEventListener("click", async () => {
    try {
      await navigator.clipboard.writeText(els.reportTextarea.value);
      showToast("振り返りメモをコピーしました");
    } catch {
      els.reportTextarea.select();
      document.execCommand("copy");
      showToast("振り返りメモをコピーしました");
    }
  });
  els.downloadReportBtn.addEventListener("click", () => {
    const blob = new Blob([els.reportTextarea.value], { type: "text/plain;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `totonou-report-${currentDateKey}.txt`;
    a.click();
    URL.revokeObjectURL(url);
    showToast("振り返りメモをテキスト保存しました");
  });

  // Data tools
  els.exportBtn.addEventListener("click", exportData);
  els.importInput.addEventListener("change", (e) => {
    importData(e.target.files[0]);
    e.target.value = "";
  });
  els.clearDayBtn.addEventListener("click", () => {
    if (!confirm(`${formatDateJapanese(currentDateKey)} の予定をすべて削除しますか？`)) return;
    const day = getDayData();
    day.events = [];
    saveStore();
    renderAll();
    showToast("この日の予定をクリアしました");
  });

  // Posture Reset Exercises, Timer & Cross-links between Guide and Tools
  if (els.postureTimerStartBtn) {
    els.postureTimerStartBtn.addEventListener("click", togglePostureTimer);
  }
  if (els.postureTimerNextBtn) {
    els.postureTimerNextBtn.addEventListener("click", nextPostureStep);
  }
  if (els.postureTimerResetBtn) {
    els.postureTimerResetBtn.addEventListener("click", resetPostureTimer);
  }
  if (els.posturePresetBar) {
    els.posturePresetBar.querySelectorAll("[data-posture-preset]").forEach((btn) => {
      btn.addEventListener("click", () => applyPosturePreset(btn.dataset.posturePreset));
    });
  }
  document.querySelectorAll("[data-phmins]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const mins = Number(btn.dataset.phmins) || 60;
      document.querySelectorAll("[data-phmins]").forEach((b) => b.classList.toggle("active", b === btn));
      resetPostureHourlyTimer(mins);
    });
  });
  if (els.postureHourlyStartBtn) {
    els.postureHourlyStartBtn.addEventListener("click", togglePostureHourlyTimer);
  }
  if (els.postureHourlyResetBtn) {
    els.postureHourlyResetBtn.addEventListener("click", () => resetPostureHourlyTimer());
  }
  if (els.postureSecsInput) {
    els.postureSecsInput.addEventListener("change", (e) => updatePostureCfg({ secs: e.target.value }));
  }
  if (els.postureSetsInput) {
    els.postureSetsInput.addEventListener("change", (e) => updatePostureCfg({ sets: e.target.value }));
  }
  if (els.postureRestInput) {
    els.postureRestInput.addEventListener("change", (e) => updatePostureCfg({ rest: e.target.value }));
  }
  if (els.postureResetBtn) {
    els.postureResetBtn.addEventListener("click", () => {
      postureDone.clear();
      resetPostureTimer();
    });
  }
  if (els.postureMarkHabitBtn) {
    els.postureMarkHabitBtn.addEventListener("click", () => {
      const day = getDayData();
      if (day.habits.neck_posture) {
        showToast("今日の習慣「猫背・ストレートネックリセット」はすでに完了済みです✨");
        return;
      }
      day.habits.neck_posture = true;
      saveStore();
      renderHabits();
      renderBarometerAndScore();
      renderCalendar();
      renderBalanceAndAdvice();
      renderNowBanner();
      syncPostureHabitButton();
      showToast("今日の習慣「猫背・ストレートネックリセット」を完了にしました🧍");
    });
  }
  document.addEventListener("visibilitychange", () => {
    if (!document.hidden && typeof tickPostureHourlyTimer === "function") {
      tickPostureHourlyTimer();
    }
  });
  if (els.openAutonomicGuideFromToolBtn) {
    els.openAutonomicGuideFromToolBtn.addEventListener("click", () => {
      stopAllToolTimers();
      if (els.toolsModal) els.toolsModal.hidden = true;
      openGuideTab("autonomic", "posture");
    });
  }
  if (els.openPostureToolFromGuideBtn) {
    els.openPostureToolFromGuideBtn.addEventListener("click", () => {
      if (els.guideModal) els.guideModal.hidden = true;
      openPosturePreset("full");
    });
  }
  if (els.openWorkoutToolFromGuideBtn) {
    els.openWorkoutToolFromGuideBtn.addEventListener("click", () => {
      if (els.guideModal) els.guideModal.hidden = true;
      openToolsTab("workout");
    });
  }
  if (els.openBreatheToolFromGuideBtn) {
    els.openBreatheToolFromGuideBtn.addEventListener("click", () => {
      if (els.guideModal) els.guideModal.hidden = true;
      openToolsTab("breathe");
    });
  }
  if (els.sgOpenPelvicBtn) {
    els.sgOpenPelvicBtn.addEventListener("click", () => {
      if (els.guideModal) els.guideModal.hidden = true;
      openToolsTab("pelvic");
    });
  }
  if (els.sgChairOpenSitTimerBtn) {
    els.sgChairOpenSitTimerBtn.addEventListener("click", () => {
      if (els.guideModal) els.guideModal.hidden = true;
      openToolsTab("pelvic");
    });
  }
  const sgChairOpenPostureBtn = document.getElementById("sgChairOpenPostureBtn");
  if (sgChairOpenPostureBtn) {
    sgChairOpenPostureBtn.addEventListener("click", () => {
      if (els.guideModal) els.guideModal.hidden = true;
      openToolsTab("posture");
    });
  }
  const ergoMarkActionBtn = document.getElementById("ergoMarkActionBtn");
  if (ergoMarkActionBtn) {
    ergoMarkActionBtn.addEventListener("click", () => {
      const day = getDayData();
      if (!Array.isArray(day.sittingActions)) day.sittingActions = [];
      if (!day.sittingActions.includes("ergo_setup")) {
        day.sittingActions.push("ergo_setup");
      }
      day.habits.sit_break = true;
      saveStore();
      renderSittingActions();
      renderHabits();
      renderBarometerAndScore();
      renderCalendar();
      renderBalanceAndAdvice();
      renderNowBanner();
      showToast("着席対策「姿勢・モニター環境チェック」を記録しました📐");
    });
  }
  if (els.sgOpenBreatheBtn) {
    els.sgOpenBreatheBtn.addEventListener("click", () => {
      if (els.guideModal) els.guideModal.hidden = true;
      openToolsTab("breathe");
    });
  }
  if (els.sgOpenPostureBtn) {
    els.sgOpenPostureBtn.addEventListener("click", () => {
      if (els.guideModal) els.guideModal.hidden = true;
      openToolsTab("posture");
    });
  }
  if (els.sgOpenToiletBtn) {
    els.sgOpenToiletBtn.addEventListener("click", () => {
      if (els.guideModal) els.guideModal.hidden = true;
      openToolsTab("toilet");
    });
  }

  // Autonomic Strength Workout Timer & Controls
  if (els.workoutSubSwitch) {
    els.workoutSubSwitch.querySelectorAll("[data-wsub]").forEach((btn) => {
      btn.addEventListener("click", () => setWorkoutSubTab(btn.dataset.wsub));
    });
  }
  if (els.workoutTimerStartBtn) {
    els.workoutTimerStartBtn.addEventListener("click", toggleWorkoutTimer);
  }
  if (els.workoutTimerNextBtn) {
    els.workoutTimerNextBtn.addEventListener("click", nextWorkoutStep);
  }
  if (els.workoutTimerResetBtn) {
    els.workoutTimerResetBtn.addEventListener("click", resetWorkoutTimer);
  }
  if (els.workoutSecsInput) {
    els.workoutSecsInput.addEventListener("change", (e) => updateWorkoutCfg({ secs: e.target.value }));
  }
  if (els.workoutSetsInput) {
    els.workoutSetsInput.addEventListener("change", (e) => updateWorkoutCfg({ sets: e.target.value }));
  }
  if (els.workoutRestInput) {
    els.workoutRestInput.addEventListener("change", (e) => updateWorkoutCfg({ rest: e.target.value }));
  }
  if (els.workoutResetBtn) {
    els.workoutResetBtn.addEventListener("click", () => {
      workoutDone.clear();
      resetWorkoutTimer();
    });
  }
  if (els.workoutMarkHabitBtn) {
    els.workoutMarkHabitBtn.addEventListener("click", () => {
      const day = getDayData();
      day.habits.workout = true;
      saveStore();
      renderHabits();
      renderBarometerAndScore();
      renderCalendar();
      renderBalanceAndAdvice();
      renderNowBanner();
      showToast("今日の習慣「自律神経に効く筋トレ」を完了にしました💪");
    });
  }

  // Tabata HIIT Training Timer & Controls
  if (els.tabataPresetBar) {
    els.tabataPresetBar.querySelectorAll("[data-tabata-preset]").forEach((btn) => {
      btn.addEventListener("click", () => selectTabataPreset(btn.dataset.tabataPreset));
    });
  }
  if (els.tabataWorkInput) {
    els.tabataWorkInput.addEventListener("change", (e) => updateTabataCfg({ work: e.target.value }));
  }
  if (els.tabataRestInput) {
    els.tabataRestInput.addEventListener("change", (e) => updateTabataCfg({ rest: e.target.value }));
  }
  if (els.tabataRoundsInput) {
    els.tabataRoundsInput.addEventListener("change", (e) => updateTabataCfg({ rounds: e.target.value }));
  }
  if (els.tabataBeginnerBtn) {
    els.tabataBeginnerBtn.addEventListener("click", () => {
      updateTabataCfg({ work: 20, rest: 10, rounds: 3 });
      showToast("初心者向け（運動20秒・休憩10秒・3ラウンド）に設定しました🌱");
    });
  }
  if (els.tabataStandardBtn) {
    els.tabataStandardBtn.addEventListener("click", () => {
      updateTabataCfg({ work: 20, rest: 10, rounds: 8 });
      showToast("タバタ標準設定（運動20秒・休憩10秒・8ラウンド）に戻しました🔥");
    });
  }
  if (els.tabataTimerStartBtn) {
    els.tabataTimerStartBtn.addEventListener("click", toggleTabataTimer);
  }
  if (els.tabataTimerNextBtn) {
    els.tabataTimerNextBtn.addEventListener("click", nextTabataRound);
  }
  if (els.tabataTimerResetBtn) {
    els.tabataTimerResetBtn.addEventListener("click", resetTabataTimer);
  }
  if (els.tabataMarkHabitBtn) {
    els.tabataMarkHabitBtn.addEventListener("click", () => {
      const day = getDayData();
      day.habits.workout = true;
      saveStore();
      renderHabits();
      renderBarometerAndScore();
      renderCalendar();
      renderBalanceAndAdvice();
      renderNowBanner();
      showToast("タバタ式完了！今日の習慣「自律神経に効く筋トレ」を完了にしました🔥💪");
    });
  }

  // IBS & Full-Body Flexibility Stretch Timer & Controls
  if (els.ibsStretchModeSwitch) {
    els.ibsStretchModeSwitch.querySelectorAll("[data-stretch-mode]").forEach((btn) => {
      btn.addEventListener("click", () => setIbsStretchMode(btn.dataset.stretchMode));
    });
  }
  if (els.ibsStretchPresetBar) {
    els.ibsStretchPresetBar.addEventListener("click", (e) => {
      const btn = e.target.closest("[data-ibs-preset]");
      if (btn) selectIbsStretchPreset(btn.dataset.ibsPreset);
    });
  }
  if (els.ibsStretchTimerStartBtn) {
    els.ibsStretchTimerStartBtn.addEventListener("click", toggleIbsStretchTimer);
  }
  if (els.ibsStretchTimerNextBtn) {
    els.ibsStretchTimerNextBtn.addEventListener("click", nextIbsStretchStep);
  }
  if (els.ibsStretchTimerResetBtn) {
    els.ibsStretchTimerResetBtn.addEventListener("click", resetIbsStretchTimer);
  }
  if (els.ibsStretchSecsInput) {
    els.ibsStretchSecsInput.addEventListener("change", (e) => updateIbsStretchCfg({ secs: e.target.value }));
  }
  if (els.ibsStretchSetsInput) {
    els.ibsStretchSetsInput.addEventListener("change", (e) => updateIbsStretchCfg({ sets: e.target.value }));
  }
  if (els.ibsStretchRestInput) {
    els.ibsStretchRestInput.addEventListener("change", (e) => updateIbsStretchCfg({ rest: e.target.value }));
  }
  if (els.ibsStretchResetBtn) {
    els.ibsStretchResetBtn.addEventListener("click", () => {
      ibsStretchDone.clear();
      resetIbsStretchTimer();
    });
  }
  if (els.ibsStretchMarkHabitBtn) {
    els.ibsStretchMarkHabitBtn.addEventListener("click", () => {
      const day = getDayData();
      day.habits.tibet = true;
      saveStore();
      renderHabits();
      renderBarometerAndScore();
      renderCalendar();
      renderBalanceAndAdvice();
      renderNowBanner();
      showToast("今日の習慣「チベット体操・軽いストレッチ」を完了にしました🌿✨");
    });
  }

  // Pelvic Floor & Hip Stretch Guided Timer
  if (els.pelvicStretchTimerStartBtn) {
    els.pelvicStretchTimerStartBtn.addEventListener("click", togglePelvicStretchTimer);
  }
  if (els.pelvicStretchTimerNextBtn) {
    els.pelvicStretchTimerNextBtn.addEventListener("click", nextPelvicStretchStep);
  }
  if (els.pelvicStretchTimerResetBtn) {
    els.pelvicStretchTimerResetBtn.addEventListener("click", resetPelvicStretchTimer);
  }
  if (els.pelvicStretchSecsInput) {
    els.pelvicStretchSecsInput.addEventListener("change", (e) => updatePelvicStretchCfg({ secs: e.target.value }));
  }
  if (els.pelvicStretchSetsInput) {
    els.pelvicStretchSetsInput.addEventListener("change", (e) => updatePelvicStretchCfg({ sets: e.target.value }));
  }
  if (els.pelvicStretchRestInput) {
    els.pelvicStretchRestInput.addEventListener("change", (e) => updatePelvicStretchCfg({ rest: e.target.value }));
  }
  if (els.pelvicStretchResetBtn) {
    els.pelvicStretchResetBtn.addEventListener("click", () => {
      pelvicStretchDone.clear();
      resetPelvicStretchTimer();
    });
  }
  if (els.pelvicStretchMarkBtn) {
    els.pelvicStretchMarkBtn.addEventListener("click", () => {
      const day = getDayData();
      if (!Array.isArray(day.sittingActions)) day.sittingActions = [];
      if (!day.sittingActions.includes("pelvic_hip_stretch")) {
        day.sittingActions.push("pelvic_hip_stretch");
      }
      day.habits.sit_break = true;
      saveStore();
      renderSittingActions();
      renderHabits();
      renderBarometerAndScore();
      renderCalendar();
      renderBalanceAndAdvice();
      renderNowBanner();
      showToast("着席対策「骨盤底・股関節ストレッチ」を完了にしました🦵");
    });
  }

  // Seated Glute Relief & Functional Improvement Program
  if (els.seatedGlutePresetBar) {
    els.seatedGlutePresetBar.querySelectorAll("[data-sg-preset]").forEach((btn) => {
      btn.addEventListener("click", () => applySeatedGlutePreset(btn.dataset.sgPreset));
    });
  }
  if (els.seatedGluteTimerStartBtn) {
    els.seatedGluteTimerStartBtn.addEventListener("click", toggleSeatedGluteTimer);
  }
  if (els.seatedGluteTimerNextBtn) {
    els.seatedGluteTimerNextBtn.addEventListener("click", nextSeatedGluteStep);
  }
  if (els.seatedGluteTimerResetBtn) {
    els.seatedGluteTimerResetBtn.addEventListener("click", resetSeatedGluteTimer);
  }
  if (els.seatedGluteSecsInput) {
    els.seatedGluteSecsInput.addEventListener("change", (e) => updateSeatedGluteCfg({ secs: e.target.value }));
  }
  if (els.seatedGluteSetsInput) {
    els.seatedGluteSetsInput.addEventListener("change", (e) => updateSeatedGluteCfg({ sets: e.target.value }));
  }
  if (els.seatedGluteRestInput) {
    els.seatedGluteRestInput.addEventListener("change", (e) => updateSeatedGluteCfg({ rest: e.target.value }));
  }
  if (els.seatedGluteResetBtn) {
    els.seatedGluteResetBtn.addEventListener("click", () => {
      seatedGluteDone.clear();
      resetSeatedGluteTimer();
    });
  }
  if (els.openPostureSitGuideFromSeatedBtn) {
    els.openPostureSitGuideFromSeatedBtn.addEventListener("click", () => {
      stopAllToolTimers();
      if (els.toolsModal) els.toolsModal.hidden = true;
      openGuideTab("posturesit");
    });
  }
  if (els.seatedGluteMarkBtn) {
    els.seatedGluteMarkBtn.addEventListener("click", () => {
      const day = getDayData();
      if (!Array.isArray(day.sittingActions)) day.sittingActions = [];
      if (!day.sittingActions.includes("pelvic_hip_stretch")) {
        day.sittingActions.push("pelvic_hip_stretch");
      }
      day.habits.sit_break = true;
      saveStore();
      renderSittingActions();
      renderHabits();
      renderBarometerAndScore();
      renderCalendar();
      renderBalanceAndAdvice();
      renderNowBanner();
      showToast("着席対策「座ったままストレッチ」を完了にしました🪑");
    });
  }

  // Pelvic Floor Rhythm Timer & Home Sit-Break Timer
  if (els.pelvicSetsInput) {
    els.pelvicSetsInput.addEventListener("change", (e) => {
      stopPelvicTimer();
      updatePelvicCfg(e.target.value);
    });
  }
  if (els.pelvicStartBtn) {
    els.pelvicStartBtn.addEventListener("click", togglePelvicTimer);
  }
  if (els.pelvicResetBtn) {
    els.pelvicResetBtn.addEventListener("click", resetPelvicTimer);
  }
  if (els.pelvicMarkHabitBtn) {
    els.pelvicMarkHabitBtn.addEventListener("click", () => {
      const day = getDayData();
      if (!Array.isArray(day.sittingActions)) day.sittingActions = [];
      if (!day.sittingActions.includes("pelvic_relax")) {
        day.sittingActions.push("pelvic_relax");
      }
      day.habits.sit_break = true;
      saveStore();
      renderSittingActions();
      renderHabits();
      renderBarometerAndScore();
      renderCalendar();
      renderBalanceAndAdvice();
      renderNowBanner();
      showToast("今日の習慣「着席時間対策（骨盤底筋リラックス）」を完了にしました🪑");
    });
  }
  document.querySelectorAll("[data-sitmins]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const mins = Number(btn.dataset.sitmins);
      document.querySelectorAll("[data-sitmins]").forEach((b) => b.classList.toggle("active", b === btn));
      resetSitTimer(mins);
    });
  });
  if (els.sitStartBtn) {
    els.sitStartBtn.addEventListener("click", toggleSitTimer);
  }
  if (els.sitResetBtn) {
    els.sitResetBtn.addEventListener("click", () => resetSitTimer());
  }

  // One-tap tool jump buttons inside Analysis & Advice cards
  if (els.adviceList) {
    els.adviceList.addEventListener("click", (e) => {
      const btn = e.target.closest("[data-advice-tool]");
      if (!btn) return;
      const toolTab = btn.dataset.adviceTool;
      if (toolTab) openToolsTab(toolTab);
    });
  }

  // Tibetan Rites Counter, Rhythm Timer & Toilet Timer
  if (els.tibetTimerStartBtn) {
    els.tibetTimerStartBtn.addEventListener("click", toggleTibetTimer);
  }
  if (els.tibetTimerSkipBtn) {
    els.tibetTimerSkipBtn.addEventListener("click", skipTibetRite);
  }
  if (els.tibetTimerResetBtn) {
    els.tibetTimerResetBtn.addEventListener("click", resetTibetTimer);
  }
  if (els.tibetTargetInput) {
    els.tibetTargetInput.addEventListener("change", (e) => {
      stopTibetTimer();
      updateTibetCfg({ target: e.target.value });
    });
  }
  if (els.tibetPaceInput) {
    els.tibetPaceInput.addEventListener("change", (e) => updateTibetCfg({ pace: e.target.value }));
  }
  if (els.tibetSpinInput) {
    els.tibetSpinInput.addEventListener("change", (e) => updateTibetCfg({ spin: e.target.value }));
  }
  if (els.tibetRestInput) {
    els.tibetRestInput.addEventListener("change", (e) => updateTibetCfg({ rest: e.target.value }));
  }
  document.querySelectorAll("[data-ttarget]").forEach((btn) => {
    btn.addEventListener("click", () => {
      stopTibetTimer();
      updateTibetCfg({ target: Number(btn.dataset.ttarget) });
    });
  });
  els.tibetResetBtn.addEventListener("click", () => {
    tibetCounts = [0, 0, 0, 0, 0];
    resetTibetTimer();
  });
  els.tibetMarkHabitBtn.addEventListener("click", () => {
    const day = getDayData();
    day.habits.tibet = true;
    saveStore();
    renderHabits();
    renderBarometerAndScore();
    renderCalendar();
    renderBalanceAndAdvice();
    renderNowBanner();
    showToast("今日の習慣「チベット体操」を完了にしました🧘");
  });

  els.toiletStartBtn.addEventListener("click", toggleToiletTimer);
  els.toiletResetBtn.addEventListener("click", resetToiletTimer);
  els.toiletMarkHabitBtn.addEventListener("click", () => {
    const day = getDayData();
    day.habits.toilet = true;
    saveStore();
    renderHabits();
    renderBarometerAndScore();
    renderCalendar();
    renderBalanceAndAdvice();
    renderNowBanner();
    showToast("今日の習慣「朝のトイレタイム」を完了にしました🚽");
  });

  // Keyboard shortcuts & ESC closes modals
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape") {
      closeEventModal();
      closeTemplateEditor();
      els.templateModal.hidden = true;
      els.guideModal.hidden = true;
      els.reportModal.hidden = true;
      if (els.sosModal && !els.sosModal.hidden) {
        if (typeof stopCbtExhale === "function") stopCbtExhale();
        els.sosModal.hidden = true;
      }
      if (els.settingsModal) els.settingsModal.hidden = true;
      if (els.toolsModal && !els.toolsModal.hidden) {
        stopAllToolTimers();
        els.toolsModal.hidden = true;
      }
      return;
    }

    const tag = document.activeElement?.tagName;
    const isTyping = tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT";
    const anyModalOpen = !els.eventModal.hidden || !els.templateModal.hidden || !els.templateEditorModal.hidden ||
      (els.toolsModal && !els.toolsModal.hidden) || (els.settingsModal && !els.settingsModal.hidden) ||
      !els.guideModal.hidden || !els.reportModal.hidden || (els.sosModal && !els.sosModal.hidden);
    if (isTyping || anyModalOpen || e.ctrlKey || e.metaKey || e.altKey) return;

    if ((e.key === "n" || e.key === "N") && getAppMode() === "schedule") {
      e.preventDefault();
      openEventModal();
    } else if (e.key === "t" || e.key === "T") {
      e.preventDefault();
      currentDateKey = formatDateKey(new Date());
      syncCalendarToDate(currentDateKey);
      renderAll();
      scrollToNow(true);
    } else if (e.key === "ArrowLeft") {
      e.preventDefault();
      const d = parseDateKey(currentDateKey);
      d.setDate(d.getDate() - 1);
      currentDateKey = formatDateKey(d);
      syncCalendarToDate(currentDateKey);
      renderAll();
    } else if (e.key === "ArrowRight") {
      e.preventDefault();
      const d = parseDateKey(currentDateKey);
      d.setDate(d.getDate() + 1);
      currentDateKey = formatDateKey(d);
      syncCalendarToDate(currentDateKey);
      renderAll();
    }
  });
}

// --- Init ---
initTheme();
initHabitDetailsPref();
initAppMode();
updateNotifyUI();
syncPostureCfgInputs();
syncWorkoutCfgInputs();
syncTabataCfgInputs();
syncIbsStretchCfgInputs();
syncPelvicCfgInputs();
syncPelvicStretchCfgInputs();
syncSeatedGluteCfgInputs();
syncTibetCfgInputs();
renderPostureTimer();
renderPostureSteps();
renderWorkoutTimer();
renderWorkoutSteps();
renderTabataTimer();
renderTabataSteps();
syncIbsStretchModeUI();
renderIbsStretchTimer();
renderIbsStretchSteps();
renderPelvicStretchTimer();
renderPelvicStretchSteps();
renderSeatedGlutePresets();
renderSeatedGluteTimer();
renderSeatedGluteSteps();
renderErgoChecklist();
setPsSimMode("challenge");
renderCushionAdvisor();
renderPsSitSimulator();
renderPsConcernResult();
renderPsRiskCheck();
renderPelvicTimer();
renderSitTimer();
renderPosturePresets();
renderPostureHourlyTimer();
renderTibetCounters();
renderTibetTimer();
renderToiletTimer();
bindEvents();
if (typeof bindIbsToolsEvents === "function") bindIbsToolsEvents();
initMountainClimber();
renderAll();
scrollToNow(false);

// Update clock, current-time line, midnight rollover & gentle reminders every 30s
let lastObservedTodayKey = formatDateKey(new Date());
setInterval(() => {
  const newTodayKey = formatDateKey(new Date());
  if (newTodayKey !== lastObservedTodayKey) {
    const wasViewingToday = currentDateKey === lastObservedTodayKey;
    lastObservedTodayKey = newTodayKey;
    if (wasViewingToday) {
      currentDateKey = newTodayKey;
      syncCalendarToDate(currentDateKey);
    }
    renderAll();
  } else {
    renderNowBanner();
  }
  checkReminders();
}, 30000);
