// ============================================================
// store.js — 状態管理・localStorage永続化・スコア計算・DOM参照・共通UI
// ============================================================
"use strict";

function getIbsType() {
  if (!store.ibsType || !IBS_TYPES[store.ibsType]) {
    store.ibsType = "ibs_c";
  }
  return store.ibsType;
}

function getIbsPhase() {
  if (!store.ibsPhase || !IBS_PHASES[store.ibsPhase]) {
    store.ibsPhase = "p1";
  }
  return store.ibsPhase;
}

function syncHabitsFromEvent(day, ev) {
  if (!ev || !ev.done) return [];
  const text = `${ev.title || ""} ${ev.note || ""}`;
  const syncedNames = [];
  EVENT_HABIT_MATCHERS.forEach((m) => {
    if (m.pattern.test(text) && !day.habits[m.habitId]) {
      day.habits[m.habitId] = true;
      const h = HABITS.find((item) => item.id === m.habitId);
      if (h) syncedNames.push(h.title);
    }
  });
  return syncedNames;
}

const HABIT_DETAILS_KEY = "totonou_time_habit_details";
let habitDetailsExpanded = false;
const expandedHabitIds = new Set();

function initHabitDetailsPref() {
  habitDetailsExpanded = safeGetStorage(HABIT_DETAILS_KEY, "0") === "1";
}

function setHabitDetailsExpanded(expanded) {
  habitDetailsExpanded = Boolean(expanded);
  safeSetStorage(HABIT_DETAILS_KEY, habitDetailsExpanded ? "1" : "0");
}

// --- State ---
let store = loadStore();
let currentDateKey = formatDateKey(new Date());
let currentFilter = "all";
let currentMode = "simple";
let activeSidebarTab = "overview";
const initialDateObj = parseDateKey(currentDateKey);
let calendarYear = initialDateObj.getFullYear();
let calendarMonth = initialDateObj.getMonth();

function syncCalendarToDate(dateKey) {
  const d = parseDateKey(dateKey);
  calendarYear = d.getFullYear();
  calendarMonth = d.getMonth();
}

// --- Safe Storage Helpers (handles strict private browsing / embedded webviews) ---
function safeGetStorage(key, fallback = null) {
  try {
    const val = localStorage.getItem(key);
    return val !== null ? val : fallback;
  } catch (e) {
    console.warn("Storage read failed:", e);
    return fallback;
  }
}

function safeSetStorage(key, value) {
  try {
    localStorage.setItem(key, value);
    return true;
  } catch (e) {
    console.warn("Storage write failed:", e);
    return false;
  }
}

function normalizeStoreObject(parsed) {
  if (!parsed || typeof parsed !== "object") return null;
  if (!parsed.days || typeof parsed.days !== "object") return null;
  if (!parsed.ibsType || !IBS_TYPES[parsed.ibsType]) {
    parsed.ibsType = "ibs_c";
  }
  if (!parsed.ibsPhase || !IBS_PHASES[parsed.ibsPhase]) {
    parsed.ibsPhase = "p1";
  }
  if (!Array.isArray(parsed.customTemplates)) {
    parsed.customTemplates = [];
  }
  if (!parsed.foodRatings || typeof parsed.foodRatings !== "object") {
    parsed.foodRatings = {};
  }
  if (!Array.isArray(parsed.customFoods)) {
    parsed.customFoods = [];
  }
  if (!Array.isArray(parsed.ibsSssHistory)) {
    parsed.ibsSssHistory = [];
  }
  if (!parsed.fodmapChallenge || typeof parsed.fodmapChallenge !== "object") {
    parsed.fodmapChallenge = null;
  }
  if (!Array.isArray(parsed.medsList)) {
    parsed.medsList = [
      { id: "daikenchuto", name: "大建中湯（漢方）" },
      { id: "keishikashakuyakuto", name: "桂枝加芍薬湯（漢方）" },
      { id: "trimebutine", name: "トリメブチン" },
      { id: "polycarbophil", name: "ポリフル／コロネル" },
      { id: "miyabm", name: "ミヤBM・整腸剤" },
      { id: "dimethicone", name: "ジメチコン（ガスコン）" }
    ];
  }
  return parsed;
}

function loadStore() {
  try {
    const raw = safeGetStorage(STORAGE_KEY);
    if (raw) {
      const parsed = normalizeStoreObject(JSON.parse(raw));
      if (parsed) {
        // Auto-migrate legacy single customTemplate if present
        if (Array.isArray(parsed.customTemplate) && parsed.customTemplate.length > 0 && parsed.customTemplates.length === 0) {
          parsed.customTemplates.push({
            id: uid(),
            name: "マイテンプレート（定番）",
            icon: "⭐",
            desc: "保存済みの定番スケジュール",
            items: parsed.customTemplate
          });
          delete parsed.customTemplate;
          saveStore(parsed);
        }
        return parsed;
      }
    }
  } catch (e) {
    console.warn("Storage load failed:", e);
  }
  // First visit: seed today with the IBS / SIBO / MMC wellness routine
  const today = formatDateKey(new Date());
  const seeded = {
    ibsType: "ibs_c",
    ibsPhase: "p1",
    customTemplates: [],
    foodRatings: {},
    customFoods: [],
    ibsSssHistory: [],
    fodmapChallenge: null,
    medsList: [
      { id: "daikenchuto", name: "大建中湯（漢方）" },
      { id: "keishikashakuyakuto", name: "桂枝加芍薬湯（漢方）" },
      { id: "trimebutine", name: "トリメブチン" },
      { id: "polycarbophil", name: "ポリフル／コロネル" },
      { id: "miyabm", name: "ミヤBM・整腸剤" },
      { id: "dimethicone", name: "ジメチコン（ガスコン）" }
    ],
    days: {
      [today]: {
        events: TEMPLATES.ibs_care.map((t) => ({
          id: uid(),
          title: t.title,
          category: t.category,
          start: t.start,
          end: t.end,
          note: t.note,
          done: false
        })),
        checkin: { mood: null, water: 0, sleepQuality: "", bloating: "", pain: "", bowel: "", stress: "", posture: "", sleepy: "", sitting: "", memo: "" },
        habits: {},
        reuteri: false,
        tags: [],
        sittingActions: [],
        medsTaken: []
      }
    }
  };
  saveStore(seeded);
  return seeded;
}

let storageWriteWarned = false;

function saveStore(data = store) {
  const ok = safeSetStorage(STORAGE_KEY, JSON.stringify(data));
  if (!ok && !storageWriteWarned) {
    storageWriteWarned = true;
    if (typeof els !== "undefined" && els.toast) {
      showToast("⚠️ ブラウザ設定や容量上限のため記録を保存できませんでした");
    }
  }
  return ok;
}

function getDayData(dateKey = currentDateKey) {
  if (!store.days[dateKey]) {
    store.days[dateKey] = {
      events: [],
      checkin: { mood: null, water: 0, sleepQuality: "", bloating: "", pain: "", bowel: "", stress: "", posture: "", sleepy: "", sitting: "", memo: "" },
      habits: {},
      reuteri: false
    };
  }
  const day = store.days[dateKey];
  if (!day.checkin) day.checkin = { mood: null, water: 0, sleepQuality: "", bloating: "", pain: "", bowel: "", stress: "", posture: "", sleepy: "", sitting: "", memo: "" };
  if (day.checkin.bloating === undefined) day.checkin.bloating = "";
  if (day.checkin.pain === undefined) day.checkin.pain = "";
  if (day.checkin.bowel === undefined) day.checkin.bowel = "";
  if (day.checkin.stress === undefined) day.checkin.stress = "";
  if (day.checkin.posture === undefined) day.checkin.posture = "";
  if (day.checkin.sleepy === undefined) day.checkin.sleepy = "";
  if (day.checkin.sitting === undefined) day.checkin.sitting = "";
  if (day.lastMealEnd === undefined) day.lastMealEnd = "";
  if (!day.simpleMeals || typeof day.simpleMeals !== "object") {
    day.simpleMeals = { breakfast: "", lunch: "", dinner: "", snacks: [] };
  }
  if (!Array.isArray(day.simpleMeals.snacks)) {
    day.simpleMeals.snacks = [];
  }
  if (!day.habits) day.habits = {};
  if (day.reuteri === undefined) day.reuteri = false;
  if (!Array.isArray(day.medsTaken)) day.medsTaken = [];
  if (!Array.isArray(day.tags)) day.tags = [];
  if (!Array.isArray(day.sittingActions)) day.sittingActions = [];
  return day;
}

// --- DOM Elements ---
const els = {
  datePicker: document.getElementById("datePicker"),
  dateLabel: document.getElementById("dateLabel"),
  prevDayBtn: document.getElementById("prevDayBtn"),
  nextDayBtn: document.getElementById("nextDayBtn"),
  todayBtn: document.getElementById("todayBtn"),
  addEventBtn: document.getElementById("addEventBtn"),
  templateBtn: document.getElementById("templateBtn"),
  toolsBtn: document.getElementById("toolsBtn"),
  guideBtn: document.getElementById("guideBtn"),
  settingsBtn: document.getElementById("settingsBtn"),
  sosBtn: document.getElementById("sosBtn"),
  checkinSosBtn: document.getElementById("checkinSosBtn"),
  sosModal: document.getElementById("sosModal"),
  closeSosModal: document.getElementById("closeSosModal"),
  sosStepsWrap: document.getElementById("sosStepsWrap"),
  sosOpenBreatheBtn: document.getElementById("sosOpenBreatheBtn"),
  sosOpenPelvicBtn: document.getElementById("sosOpenPelvicBtn"),
  sosOpenPostureBtn: document.getElementById("sosOpenPostureBtn"),
  sosApplyGentlePlanBtn: document.getElementById("sosApplyGentlePlanBtn"),
  notifyToggleBtn: document.getElementById("notifyToggleBtn"),
  themeToggleBtn: document.getElementById("themeToggleBtn"),

  liveTime: document.getElementById("liveTime"),
  nowStatusText: document.getElementById("nowStatusText"),
  mmcLivePill: document.getElementById("mmcLivePill"),
  sitLivePill: document.getElementById("sitLivePill"),
  postureHourlyLivePill: document.getElementById("postureHourlyLivePill"),
  completionSummary: document.getElementById("completionSummary"),
  completionBar: document.getElementById("completionBar"),
  mountainBanner: document.getElementById("mountainBanner"),
  mountainScene: document.getElementById("mountainScene"),
  mountainStatusPill: document.getElementById("mountainStatusPill"),
  mountainMetaPill: document.getElementById("mountainMetaPill"),
  mountainNoteText: document.getElementById("mountainNoteText"),
  mountainToggleBtn: document.getElementById("mountainToggleBtn"),

  categoryFilter: document.getElementById("categoryFilter"),
  saveDayAsTplBtn: document.getElementById("saveDayAsTplBtn"),
  scrollNowBtn: document.getElementById("scrollNowBtn"),
  timelinePanel: document.getElementById("timelinePanel"),
  simpleMainSlot: document.getElementById("simpleMainSlot"),
  sidebar: document.getElementById("sidebar"),
  overviewPane: document.querySelector('[data-spanel="overview"]'),
  recordPane: document.querySelector('[data-spanel="record"]'),
  analysisPane: document.querySelector('[data-spanel="analysis"]'),
  recordTabBtn: document.querySelector('[data-stab="record"]'),
  timelineViewport: document.getElementById("timelineViewport"),
  timelineGrid: document.getElementById("timelineGrid"),

  appModeSelect: document.getElementById("appModeSelect"),
  appModeHint: document.getElementById("appModeHint"),
  calendarLegendDotLabel: document.getElementById("calendarLegendDotLabel"),
  balanceCardTitle: document.getElementById("balanceCardTitle"),
  mmcSummaryBox: document.getElementById("mmcSummaryBox"),

  calendarTitle: document.getElementById("calendarTitle"),
  calendarGrid: document.getElementById("calendarGrid"),
  calPrevMonthBtn: document.getElementById("calPrevMonthBtn"),
  calNextMonthBtn: document.getElementById("calNextMonthBtn"),
  calThisMonthBtn: document.getElementById("calThisMonthBtn"),
  copyPrevDayBtn: document.getElementById("copyPrevDayBtn"),
  streakDaysVal: document.getElementById("streakDaysVal"),
  monthAvgBaroVal: document.getElementById("monthAvgBaroVal"),
  monthAvgScoreVal: document.getElementById("monthAvgScoreVal"),

  conditionBadge: document.getElementById("conditionBadge"),
  moodSelector: document.getElementById("moodSelector"),
  bloatingLevel: document.getElementById("bloatingLevel"),
  painLevel: document.getElementById("painLevel"),
  bowelStatus: document.getElementById("bowelStatus"),
  stressLevel: document.getElementById("stressLevel"),
  postureLevel: document.getElementById("postureLevel"),
  sleepyLevel: document.getElementById("sleepyLevel"),
  sittingHours: document.getElementById("sittingHours"),
  sittingActionSelector: document.getElementById("sittingActionSelector"),
  symptomTagSelector: document.getElementById("symptomTagSelector"),
  waterCount: document.getElementById("waterCount"),
  waterMinus: document.getElementById("waterMinus"),
  waterPlus: document.getElementById("waterPlus"),
  sleepQuality: document.getElementById("sleepQuality"),
  dailyMemo: document.getElementById("dailyMemo"),

  scoreRankBadge: document.getElementById("scoreRankBadge"),
  barometerValue: document.getElementById("barometerValue"),
  barometerFill: document.getElementById("barometerFill"),
  barometerStatus: document.getElementById("barometerStatus"),
  scoreValue: document.getElementById("scoreValue"),
  scoreFill: document.getElementById("scoreFill"),
  scoreBreakdown: document.getElementById("scoreBreakdown"),
  scoreMessage: document.getElementById("scoreMessage"),
  trendChart: document.getElementById("trendChart"),

  habitProgressBadge: document.getElementById("habitProgressBadge"),
  habitViewSwitch: document.getElementById("habitViewSwitch"),
  habitViewStatus: document.getElementById("habitViewStatus"),
  habitIbsPill: document.getElementById("habitIbsPill"),
  habitPhaseBar: document.getElementById("habitPhaseBar"),
  habitPhaseHint: document.getElementById("habitPhaseHint"),
  habitPhaseSuggest: document.getElementById("habitPhaseSuggest"),
  habitPhaseGuideList: document.getElementById("habitPhaseGuideList"),
  morningRelayBox: document.getElementById("morningRelayBox"),
  habitList: document.getElementById("habitList"),
  habitReuteri: document.getElementById("habitReuteri"),
  habitReuteriWrap: document.getElementById("habitReuteriWrap"),
  habitReuteriBadge: document.getElementById("habitReuteriBadge"),
  habitReuteriSub: document.getElementById("habitReuteriSub"),
  simpleMmcBox: document.getElementById("simpleMmcBox"),
  simpleMmcStatus: document.getElementById("simpleMmcStatus"),
  simpleBreakfastInput: document.getElementById("simpleBreakfastInput"),
  simpleLunchInput: document.getElementById("simpleLunchInput"),
  simpleDinnerInput: document.getElementById("simpleDinnerInput"),
  simpleSnackList: document.getElementById("simpleSnackList"),
  simpleAddSnackBtn: document.getElementById("simpleAddSnackBtn"),
  simpleMmcGaps: document.getElementById("simpleMmcGaps"),
  ibsTypeSelect: document.getElementById("ibsTypeSelect"),
  ibsTypeHint: document.getElementById("ibsTypeHint"),
  openIbsGuideBtn: document.getElementById("openIbsGuideBtn"),
  ibsRecordTrendBox: document.getElementById("ibsRecordTrendBox"),
  ibsSelfCheckList: document.getElementById("ibsSelfCheckList"),
  ibsSelfCheckResult: document.getElementById("ibsSelfCheckResult"),
  ibsDetailContent: document.getElementById("ibsDetailContent"),

  totalPlannedTime: document.getElementById("totalPlannedTime"),
  balanceBars: document.getElementById("balanceBars"),
  mmcGaps: document.getElementById("mmcGaps"),
  adviceList: document.getElementById("adviceList"),
  insightDaysBadge: document.getElementById("insightDaysBadge"),
  insightDesc: document.getElementById("insightDesc"),
  topHabitsList: document.getElementById("topHabitsList"),
  triggerDaysBadge: document.getElementById("triggerDaysBadge"),
  triggerDesc: document.getElementById("triggerDesc"),
  topTriggersList: document.getElementById("topTriggersList"),

  fodmapSearchInput: document.getElementById("fodmapSearchInput"),
  fodmapMySummary: document.getElementById("fodmapMySummary"),
  fodmapAddForm: document.getElementById("fodmapAddForm"),
  customFoodName: document.getElementById("customFoodName"),
  customFoodRating: document.getElementById("customFoodRating"),
  customFoodNote: document.getElementById("customFoodNote"),
  fodmapFoodList: document.getElementById("fodmapFoodList"),

  // Template Manager & Editor
  createTplFromDayBtn: document.getElementById("createTplFromDayBtn"),
  createTplNewBtn: document.getElementById("createTplNewBtn"),
  customTplCount: document.getElementById("customTplCount"),
  customTemplateList: document.getElementById("customTemplateList"),
  presetTemplateList: document.getElementById("presetTemplateList"),

  templateEditorModal: document.getElementById("templateEditorModal"),
  templateEditorTitle: document.getElementById("templateEditorTitle"),
  closeTplEditorModal: document.getElementById("closeTplEditorModal"),
  cancelTplEditorBtn: document.getElementById("cancelTplEditorBtn"),
  templateEditorForm: document.getElementById("templateEditorForm"),
  tplEditId: document.getElementById("tplEditId"),
  tplEditName: document.getElementById("tplEditName"),
  tplIconPicker: document.getElementById("tplIconPicker"),
  tplEditDesc: document.getElementById("tplEditDesc"),
  tplMmcPreview: document.getElementById("tplMmcPreview"),
  tplRowCount: document.getElementById("tplRowCount"),
  tplSortRowsBtn: document.getElementById("tplSortRowsBtn"),
  tplAddRowBtn: document.getElementById("tplAddRowBtn"),
  tplItemsList: document.getElementById("tplItemsList"),

  reportBtn: document.getElementById("reportBtn"),
  exportBtn: document.getElementById("exportBtn"),
  importInput: document.getElementById("importInput"),
  clearDayBtn: document.getElementById("clearDayBtn"),

  // Guide Modal
  guideModal: document.getElementById("guideModal"),
  closeGuideModal: document.getElementById("closeGuideModal"),
  tibetCounterGrid: document.getElementById("tibetCounterGrid"),
  tibetIncludeChecks: document.getElementById("tibetIncludeChecks"),
  tibetTargetInput: document.getElementById("tibetTargetInput"),
  tibetPaceInput: document.getElementById("tibetPaceInput"),
  tibetSpinInput: document.getElementById("tibetSpinInput"),
  tibetRestInput: document.getElementById("tibetRestInput"),
  tibetResetBtn: document.getElementById("tibetResetBtn"),
  tibetMarkHabitBtn: document.getElementById("tibetMarkHabitBtn"),
  tibetTimerTitle: document.getElementById("tibetTimerTitle"),
  tibetTimerMsg: document.getElementById("tibetTimerMsg"),
  tibetTimerDisplay: document.getElementById("tibetTimerDisplay"),
  tibetTimerBar: document.getElementById("tibetTimerBar"),
  tibetAnimStage: document.getElementById("tibetAnimStage"),
  tibetTimerStartBtn: document.getElementById("tibetTimerStartBtn"),
  tibetTimerSkipBtn: document.getElementById("tibetTimerSkipBtn"),
  tibetTimerResetBtn: document.getElementById("tibetTimerResetBtn"),
  posturePresetBar: document.getElementById("posturePresetBar"),
  postureStepPills: document.getElementById("postureStepPills"),
  postureConfigSummary: document.getElementById("postureConfigSummary"),
  postureProgressText: document.getElementById("postureProgressText"),
  postureIncludeChecks: document.getElementById("postureIncludeChecks"),
  postureSecsInput: document.getElementById("postureSecsInput"),
  postureSetsInput: document.getElementById("postureSetsInput"),
  postureRestInput: document.getElementById("postureRestInput"),
  postureStepList: document.getElementById("postureStepList"),
  postureResetBtn: document.getElementById("postureResetBtn"),
  postureMarkHabitBtn: document.getElementById("postureMarkHabitBtn"),
  postureTimerTitle: document.getElementById("postureTimerTitle"),
  postureTimerMsg: document.getElementById("postureTimerMsg"),
  postureTimerDisplay: document.getElementById("postureTimerDisplay"),
  postureTimerBar: document.getElementById("postureTimerBar"),
  postureAnimStage: document.getElementById("postureAnimStage"),
  postureTimerStartBtn: document.getElementById("postureTimerStartBtn"),
  postureTimerNextBtn: document.getElementById("postureTimerNextBtn"),
  postureTimerResetBtn: document.getElementById("postureTimerResetBtn"),
  postureHourlyCountBadge: document.getElementById("postureHourlyCountBadge"),
  postureHourlyTimerMsg: document.getElementById("postureHourlyTimerMsg"),
  postureHourlyTimerDisplay: document.getElementById("postureHourlyTimerDisplay"),
  postureHourlyTimerBar: document.getElementById("postureHourlyTimerBar"),
  postureHourlyStartBtn: document.getElementById("postureHourlyStartBtn"),
  postureHourlyResetBtn: document.getElementById("postureHourlyResetBtn"),
  postureHourlyRepeat: document.getElementById("postureHourlyRepeat"),
  workoutSubSwitch: document.getElementById("workoutSubSwitch"),
  workoutStandardPane: document.getElementById("workoutStandardPane"),
  workoutTabataPane: document.getElementById("workoutTabataPane"),
  workoutProgressText: document.getElementById("workoutProgressText"),
  workoutIncludeChecks: document.getElementById("workoutIncludeChecks"),
  workoutSecsInput: document.getElementById("workoutSecsInput"),
  workoutSetsInput: document.getElementById("workoutSetsInput"),
  workoutRestInput: document.getElementById("workoutRestInput"),
  workoutStepList: document.getElementById("workoutStepList"),
  workoutResetBtn: document.getElementById("workoutResetBtn"),
  workoutMarkHabitBtn: document.getElementById("workoutMarkHabitBtn"),
  workoutTimerTitle: document.getElementById("workoutTimerTitle"),
  workoutTimerMsg: document.getElementById("workoutTimerMsg"),
  workoutTimerDisplay: document.getElementById("workoutTimerDisplay"),
  workoutTimerBar: document.getElementById("workoutTimerBar"),
  workoutAnimStage: document.getElementById("workoutAnimStage"),
  workoutTimerStartBtn: document.getElementById("workoutTimerStartBtn"),
  workoutTimerNextBtn: document.getElementById("workoutTimerNextBtn"),
  workoutTimerResetBtn: document.getElementById("workoutTimerResetBtn"),
  tabataPresetBar: document.getElementById("tabataPresetBar"),
  tabataPresetDesc: document.getElementById("tabataPresetDesc"),
  tabataCourseGuide: document.getElementById("tabataCourseGuide"),
  tabataGuideSummary: document.getElementById("tabataGuideSummary"),
  tabataGuideList: document.getElementById("tabataGuideList"),
  tabataWorkInput: document.getElementById("tabataWorkInput"),
  tabataRestInput: document.getElementById("tabataRestInput"),
  tabataRoundsInput: document.getElementById("tabataRoundsInput"),
  tabataBeginnerBtn: document.getElementById("tabataBeginnerBtn"),
  tabataStandardBtn: document.getElementById("tabataStandardBtn"),
  tabataTimerBox: document.getElementById("tabataTimerBox"),
  tabataPhaseBadge: document.getElementById("tabataPhaseBadge"),
  tabataTimerTitle: document.getElementById("tabataTimerTitle"),
  tabataTimerMsg: document.getElementById("tabataTimerMsg"),
  tabataTimerDisplay: document.getElementById("tabataTimerDisplay"),
  tabataTimerBar: document.getElementById("tabataTimerBar"),
  tabataRoundDots: document.getElementById("tabataRoundDots"),
  tabataAnimStage: document.getElementById("tabataAnimStage"),
  tabataTimerStartBtn: document.getElementById("tabataTimerStartBtn"),
  tabataTimerNextBtn: document.getElementById("tabataTimerNextBtn"),
  tabataTimerResetBtn: document.getElementById("tabataTimerResetBtn"),
  tabataStepList: document.getElementById("tabataStepList"),
  tabataMarkHabitBtn: document.getElementById("tabataMarkHabitBtn"),
  ibsStretchModeSwitch: document.getElementById("ibsStretchModeSwitch"),
  ibsStretchNote: document.getElementById("ibsStretchNote"),
  ibsStretchPresetWrap: document.getElementById("ibsStretchPresetWrap"),
  ibsStretchProgressText: document.getElementById("ibsStretchProgressText"),
  ibsStretchResetBtn: document.getElementById("ibsStretchResetBtn"),
  ibsStretchPresetBar: document.getElementById("ibsStretchPresetBar"),
  ibsStretchPresetDesc: document.getElementById("ibsStretchPresetDesc"),
  ibsStretchIncludeChecks: document.getElementById("ibsStretchIncludeChecks"),
  ibsStretchSecsInput: document.getElementById("ibsStretchSecsInput"),
  ibsStretchSetsInput: document.getElementById("ibsStretchSetsInput"),
  ibsStretchRestInput: document.getElementById("ibsStretchRestInput"),
  ibsStretchTimerTitle: document.getElementById("ibsStretchTimerTitle"),
  ibsStretchTimerMsg: document.getElementById("ibsStretchTimerMsg"),
  ibsStretchTimerDisplay: document.getElementById("ibsStretchTimerDisplay"),
  ibsStretchTimerBar: document.getElementById("ibsStretchTimerBar"),
  ibsStretchAnimStage: document.getElementById("ibsStretchAnimStage"),
  ibsStretchTimerStartBtn: document.getElementById("ibsStretchTimerStartBtn"),
  ibsStretchTimerNextBtn: document.getElementById("ibsStretchTimerNextBtn"),
  ibsStretchTimerResetBtn: document.getElementById("ibsStretchTimerResetBtn"),
  ibsStretchStepList: document.getElementById("ibsStretchStepList"),
  ibsStretchMarkHabitBtn: document.getElementById("ibsStretchMarkHabitBtn"),
  pelvicTimerTitle: document.getElementById("pelvicTimerTitle"),
  pelvicTimerMsg: document.getElementById("pelvicTimerMsg"),
  pelvicTimerDisplay: document.getElementById("pelvicTimerDisplay"),
  pelvicTimerBar: document.getElementById("pelvicTimerBar"),
  pelvicAnimStage: document.getElementById("pelvicAnimStage"),
  pelvicSetsInput: document.getElementById("pelvicSetsInput"),
  pelvicRepProgress: document.getElementById("pelvicRepProgress"),
  pelvicStartBtn: document.getElementById("pelvicStartBtn"),
  pelvicResetBtn: document.getElementById("pelvicResetBtn"),
  pelvicMarkHabitBtn: document.getElementById("pelvicMarkHabitBtn"),
  pelvicStretchProgressText: document.getElementById("pelvicStretchProgressText"),
  pelvicStretchResetBtn: document.getElementById("pelvicStretchResetBtn"),
  pelvicStretchIncludeChecks: document.getElementById("pelvicStretchIncludeChecks"),
  pelvicStretchSecsInput: document.getElementById("pelvicStretchSecsInput"),
  pelvicStretchSetsInput: document.getElementById("pelvicStretchSetsInput"),
  pelvicStretchRestInput: document.getElementById("pelvicStretchRestInput"),
  pelvicStretchTimerTitle: document.getElementById("pelvicStretchTimerTitle"),
  pelvicStretchTimerMsg: document.getElementById("pelvicStretchTimerMsg"),
  pelvicStretchTimerDisplay: document.getElementById("pelvicStretchTimerDisplay"),
  pelvicStretchTimerBar: document.getElementById("pelvicStretchTimerBar"),
  pelvicStretchAnimStage: document.getElementById("pelvicStretchAnimStage"),
  pelvicStretchTimerStartBtn: document.getElementById("pelvicStretchTimerStartBtn"),
  pelvicStretchTimerNextBtn: document.getElementById("pelvicStretchTimerNextBtn"),
  pelvicStretchTimerResetBtn: document.getElementById("pelvicStretchTimerResetBtn"),
  pelvicStretchStepList: document.getElementById("pelvicStretchStepList"),
  pelvicStretchMarkBtn: document.getElementById("pelvicStretchMarkBtn"),
  seatedGluteProgressText: document.getElementById("seatedGluteProgressText"),
  seatedGluteResetBtn: document.getElementById("seatedGluteResetBtn"),
  seatedGlutePresetBar: document.getElementById("seatedGlutePresetBar"),
  seatedGlutePartChips: document.getElementById("seatedGlutePartChips"),
  seatedGluteIncludeChecks: document.getElementById("seatedGluteIncludeChecks"),
  seatedGluteSecsInput: document.getElementById("seatedGluteSecsInput"),
  seatedGluteSetsInput: document.getElementById("seatedGluteSetsInput"),
  seatedGluteRestInput: document.getElementById("seatedGluteRestInput"),
  seatedGluteTimerTitle: document.getElementById("seatedGluteTimerTitle"),
  seatedGluteTimerMsg: document.getElementById("seatedGluteTimerMsg"),
  seatedGluteTimerDisplay: document.getElementById("seatedGluteTimerDisplay"),
  seatedGluteTimerBar: document.getElementById("seatedGluteTimerBar"),
  seatedGluteAnimStage: document.getElementById("seatedGluteAnimStage"),
  seatedGluteTimerStartBtn: document.getElementById("seatedGluteTimerStartBtn"),
  seatedGluteTimerNextBtn: document.getElementById("seatedGluteTimerNextBtn"),
  seatedGluteTimerResetBtn: document.getElementById("seatedGluteTimerResetBtn"),
  seatedGluteStepList: document.getElementById("seatedGluteStepList"),
  seatedGluteMarkBtn: document.getElementById("seatedGluteMarkBtn"),
  openPostureSitGuideFromSeatedBtn: document.getElementById("openPostureSitGuideFromSeatedBtn"),
  sitTimerMsg: document.getElementById("sitTimerMsg"),
  sitTimerDisplay: document.getElementById("sitTimerDisplay"),
  sitTimerBar: document.getElementById("sitTimerBar"),
  sitStartBtn: document.getElementById("sitStartBtn"),
  sitResetBtn: document.getElementById("sitResetBtn"),
  openAutonomicGuideFromToolBtn: document.getElementById("openAutonomicGuideFromToolBtn"),
  openPostureToolFromGuideBtn: document.getElementById("openPostureToolFromGuideBtn"),
  openWorkoutToolFromGuideBtn: document.getElementById("openWorkoutToolFromGuideBtn"),
  openBreatheToolFromGuideBtn: document.getElementById("openBreatheToolFromGuideBtn"),
  sgOpenPelvicBtn: document.getElementById("sgOpenPelvicBtn"),
  sgChairOpenSitTimerBtn: document.getElementById("sgChairOpenSitTimerBtn"),
  sgOpenBreatheBtn: document.getElementById("sgOpenBreatheBtn"),
  sgOpenPostureBtn: document.getElementById("sgOpenPostureBtn"),
  sgOpenToiletBtn: document.getElementById("sgOpenToiletBtn"),
  toiletTimerDisplay: document.getElementById("toiletTimerDisplay"),
  toiletTimerBar: document.getElementById("toiletTimerBar"),
  toiletTimerMsg: document.getElementById("toiletTimerMsg"),
  toiletStartBtn: document.getElementById("toiletStartBtn"),
  toiletResetBtn: document.getElementById("toiletResetBtn"),
  toiletMarkHabitBtn: document.getElementById("toiletMarkHabitBtn"),

  // Report Modal
  reportModal: document.getElementById("reportModal"),
  closeReportModal: document.getElementById("closeReportModal"),
  reportSummaryMeta: document.getElementById("reportSummaryMeta"),
  reportTextarea: document.getElementById("reportTextarea"),
  copyReportBtn: document.getElementById("copyReportBtn"),
  downloadReportBtn: document.getElementById("downloadReportBtn"),

  // Event Modal
  eventModal: document.getElementById("eventModal"),
  eventModalTitle: document.getElementById("eventModalTitle"),
  closeEventModal: document.getElementById("closeEventModal"),
  cancelEventBtn: document.getElementById("cancelEventBtn"),
  deleteEventBtn: document.getElementById("deleteEventBtn"),
  eventForm: document.getElementById("eventForm"),
  eventId: document.getElementById("eventId"),
  eventTitle: document.getElementById("eventTitle"),
  eventCategory: document.getElementById("eventCategory"),
  eventStart: document.getElementById("eventStart"),
  eventEnd: document.getElementById("eventEnd"),
  eventNote: document.getElementById("eventNote"),
  eventDone: document.getElementById("eventDone"),

  // Template Modal
  templateModal: document.getElementById("templateModal"),
  closeTemplateModal: document.getElementById("closeTemplateModal"),

  // Tools & Settings Modals
  toolsModal: document.getElementById("toolsModal"),
  closeToolsModal: document.getElementById("closeToolsModal"),
  settingsModal: document.getElementById("settingsModal"),
  closeSettingsModal: document.getElementById("closeSettingsModal"),
  breatheCircle: document.getElementById("breatheCircle"),
  breathePhase: document.getElementById("breathePhase"),
  breatheCount: document.getElementById("breatheCount"),
  breatheTip: document.getElementById("breatheTip"),
  breatheStartBtn: document.getElementById("breatheStartBtn"),
  breatheStopBtn: document.getElementById("breatheStopBtn"),

  toast: document.getElementById("toast")
};

// --- Toast ---
let toastTimer = null;
function showToast(msg) {
  els.toast.textContent = msg;
  els.toast.classList.add("show");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => {
    els.toast.classList.remove("show");
  }, 2400);
}

// --- Theme ---
function initTheme() {
  const saved = safeGetStorage(THEME_KEY, "light");
  applyTheme(saved === "dark" ? "dark" : "light");
}

function applyTheme(theme) {
  document.documentElement.setAttribute("data-theme", theme);
  const themeMeta = document.querySelector('meta[name="theme-color"]');
  if (themeMeta) {
    themeMeta.setAttribute("content", theme === "dark" ? "#18201c" : "#34714e");
  }
  if (els.themeToggleBtn) {
    els.themeToggleBtn.textContent = theme === "dark" ? "☀️ ライトへ" : "🌙 ダークへ";
  }
  safeSetStorage(THEME_KEY, theme);
}

// --- App Mode (Simple / Schedule) ---
function getAppMode() {
  return currentMode === "schedule" ? "schedule" : "simple";
}

function setSidebarTab(target) {
  const mode = getAppMode();
  const safeTarget = (mode === "simple" && target === "record") ? "overview" : target;
  activeSidebarTab = safeTarget;

  document.querySelectorAll("[data-stab]").forEach((b) => {
    const isAct = b.dataset.stab === safeTarget;
    b.classList.toggle("active", isAct);
    b.setAttribute("aria-selected", String(isAct));
  });

  if (els.overviewPane) els.overviewPane.hidden = safeTarget !== "overview";
  if (els.analysisPane) els.analysisPane.hidden = safeTarget !== "analysis";
  if (els.recordPane) {
    els.recordPane.hidden = mode === "simple" ? false : safeTarget !== "record";
  }
}

function initAppMode() {
  const saved = safeGetStorage(MODE_KEY, "simple");
  const initialMode = saved === "schedule" ? "schedule" : "simple";
  applyAppMode(initialMode, false);
}

function applyAppMode(mode, shouldRender = true) {
  const nextMode = mode === "schedule" ? "schedule" : "simple";
  currentMode = nextMode;
  document.documentElement.setAttribute("data-mode", nextMode);
  safeSetStorage(MODE_KEY, nextMode);

  // Update header segmented toggle buttons
  document.querySelectorAll("[data-appmode]").forEach((btn) => {
    const isAct = btn.dataset.appmode === nextMode;
    btn.classList.toggle("active", isAct);
    btn.setAttribute("aria-pressed", String(isAct));
  });

  // Update settings modal selector & hint
  if (els.appModeSelect) els.appModeSelect.value = nextMode;
  if (els.appModeHint) {
    els.appModeHint.textContent = nextMode === "simple"
      ? "現在：シンプルモード（習慣・体調チェックを中心に、毎日ラクに続けられる構成です）"
      : "現在：スケジュールモード（24時間タイムラインやMMC食事間隔まで細かく管理できます）";
  }

  // Move recordPane cleanly between simple main slot and sidebar
  if (els.recordPane && els.simpleMainSlot && els.sidebar && els.analysisPane) {
    if (nextMode === "simple") {
      if (els.recordPane.parentElement !== els.simpleMainSlot) {
        els.simpleMainSlot.appendChild(els.recordPane);
      }
      els.recordPane.hidden = false;
      els.simpleMainSlot.hidden = false;
      if (els.timelinePanel) els.timelinePanel.hidden = true;
    } else {
      if (els.recordPane.parentElement !== els.sidebar) {
        els.sidebar.insertBefore(els.recordPane, els.analysisPane);
      }
      els.simpleMainSlot.hidden = true;
      if (els.timelinePanel) els.timelinePanel.hidden = false;
    }
  }

  // Sync sidebar tabs (if in simple mode and record tab was active, switch to overview)
  setSidebarTab(activeSidebarTab);

  // Update calendar legend & analysis title
  if (els.calendarLegendDotLabel) {
    els.calendarLegendDotLabel.textContent = nextMode === "simple" ? "習慣記録" : "予定あり";
  }
  if (els.balanceCardTitle) {
    els.balanceCardTitle.textContent = nextMode === "simple" ? "🌿 今日の整えアドバイス" : "生活リズム・バランス";
  }

  if (shouldRender) {
    renderAll();
    if (nextMode === "schedule") {
      scrollToNow(false);
    }
  }
}

// --- Scoring & Barometer Calculations (Max 120 pts / 120%) ---
function calcBonusScore(day) {
  let bonus = 0;
  const habits = day.habits || {};
  const morningDone = ["self_wake", "electrolyte", "misoshiru", "toilet"].every((id) => Boolean(habits[id]));
  if (morningDone) bonus += 8;

  const sitCount = Array.isArray(day.sittingActions) ? day.sittingActions.length : 0;
  bonus += Math.min(6, sitCount * 2);

  const water = day.checkin?.water || 0;
  if (water >= 8) bonus += 3;

  const hasExtraLog = Boolean(
    (day.checkin?.memo && day.checkin.memo.trim()) ||
    day.reuteri ||
    (Array.isArray(day.tags) && day.tags.some((tid) => {
      const def = SYMPTOM_TAGS.find((t) => t.id === tid);
      return def && !def.trigger;
    }))
  );
  if (hasExtraLog) bonus += 3;

  return Math.min(20, bonus);
}

function getSortedMealTimesForScore(day, mode) {
  if (!day) return [];
  if (mode === "simple") {
    const sm = day.simpleMeals || {};
    const mins = [];
    if (sm.breakfast) mins.push(timeToMins(sm.breakfast));
    if (sm.lunch) mins.push(timeToMins(sm.lunch));
    if (sm.dinner) mins.push(timeToMins(sm.dinner));
    if (Array.isArray(sm.snacks)) {
      sm.snacks.forEach((t) => {
        if (t) mins.push(timeToMins(t));
      });
    }
    return mins.sort((a, b) => a - b);
  }
  return (day.events || [])
    .filter((ev) => ev.category === "meal" && ev.end)
    .map((ev) => timeToMins(ev.end))
    .sort((a, b) => a - b);
}

function calcMmcScore(day, dateKey = currentDateKey, mode = getAppMode()) {
  if (!day) return { mmcPts: 0, mmcCount: 0, isFull: false };
  const times = getSortedMealTimesForScore(day, mode);
  if (times.length === 0) return { mmcPts: 0, mmcCount: 0, isFull: false };

  let count = 0;
  let hasShortGap = false;

  // 1) Consecutive meal/snack intervals >= 4 hours (240 min)
  for (let i = 0; i < times.length - 1; i++) {
    const gap = times[i + 1] - times[i];
    if (gap >= 240) {
      count += 1;
    } else {
      hasShortGap = true;
    }
  }

  // 2) Elapsed >= 4 hours after the last meal/snack (up to now if today, or 24:00 if past day)
  const now = new Date();
  const todayKey = formatDateKey(now);
  const lastTime = times[times.length - 1];
  let postLastAchieved = false;
  if (dateKey === todayKey) {
    const nowMins = now.getHours() * 60 + now.getMinutes();
    if (nowMins - lastTime >= 240) {
      count += 1;
      postLastAchieved = true;
    }
  } else if (dateKey && dateKey < todayKey) {
    if (1440 - lastTime >= 240) {
      count += 1;
      postLastAchieved = true;
    }
  }

  // Detect snack within 4 hours after dinner (simple mode)
  let snackWithin4hAfterDinner = false;
  if (mode === "simple" && day.simpleMeals && day.simpleMeals.dinner) {
    const dinnerMins = timeToMins(day.simpleMeals.dinner);
    const snacks = Array.isArray(day.simpleMeals.snacks) ? day.simpleMeals.snacks : [];
    snackWithin4hAfterDinner = snacks.some((t) => {
      if (!t) return false;
      const sm = timeToMins(t);
      return sm >= dinnerMins && sm - dinnerMins < 240;
    });
  }

  // Base points: 5 pts per 4h+ interval, up to 3 intervals = 15 pts
  const baseCount = Math.min(3, count);
  let pts = baseCount * 5;

  // Full achievement (+5 bonus => 20 pts):
  // Achieved 3+ intervals (e.g. 朝→昼, 昼→夜, 夜後4h+) with NO short gaps and NO snack within 4h after dinner
  const isFull = count >= 3 && postLastAchieved && !hasShortGap && !snackWithin4hAfterDinner;
  if (isFull) {
    pts = 20;
  } else if (snackWithin4hAfterDinner) {
    pts = Math.min(15, pts);
  }

  return { mmcPts: pts, mmcCount: baseCount, isFull };
}

function calcDayScore(day, mode = getAppMode(), dateKey = currentDateKey) {
  if (!day) {
    return { total: 0, habitPts: 0, schedulePts: 0, rhythmPts: 0, bonusPts: 0, mmcPts: 0, mmcCount: 0, checkedCount: 0, mode };
  }
  const habits = day.habits || {};
  const checkedCount = HABITS.filter((h) => Boolean(habits[h.id])).length;
  const water = day.checkin?.water || 0;
  const sleepQ = Number(day.checkin?.sleepQuality || 0);
  const bonusPts = calcBonusScore(day);
  const { mmcPts, mmcCount } = calcMmcScore(day, dateKey, mode);

  if (mode === "simple") {
    const habitPts = Math.round((checkedCount / HABITS.length) * 70);
    const waterPts = Math.min(15, Math.round((water / 6) * 15));
    const sleepPts = sleepQ > 0 ? Math.round((sleepQ / 5) * 15) : 0;
    const rhythmPts = waterPts + sleepPts;
    const total = Math.min(140, habitPts + rhythmPts + bonusPts + mmcPts);
    return { total, habitPts, schedulePts: 0, rhythmPts, bonusPts, mmcPts, mmcCount, checkedCount, mode: "simple" };
  }

  const habitPts = Math.round((checkedCount / HABITS.length) * 50);

  const events = day.events || [];
  const doneEvents = events.filter((ev) => ev.done).length;
  const schedulePts = events.length > 0 ? Math.round((doneEvents / events.length) * 30) : 0;

  const waterPts = Math.min(10, Math.round((water / 6) * 10));

  let sleepMins = 0;
  events.forEach((ev) => {
    if (ev.category === "sleep") {
      sleepMins += Math.max(0, timeToMins(ev.end) - timeToMins(ev.start));
    }
  });
  let sleepPts = 0;
  if (sleepMins >= 390) sleepPts = 10;
  else if (sleepMins >= 300) sleepPts = 6;
  else if (sleepQ > 0) sleepPts = Math.round((sleepQ / 5) * 10);

  const rhythmPts = waterPts + sleepPts;
  const total = Math.min(140, habitPts + schedulePts + rhythmPts + bonusPts + mmcPts);
  return { total, habitPts, schedulePts, rhythmPts, bonusPts, mmcPts, mmcCount, checkedCount, mode: "schedule" };
}

function calcBarometer(day) {
  if (!day || !day.checkin) return null;
  const c = day.checkin;
  const scores = [];

  if (c.mood) {
    const moodMap = { 1: 12, 2: 34, 3: 56, 4: 78, 5: 100 };
    scores.push(moodMap[c.mood] ?? 56);
  }
  if (c.bloating) {
    const bloatMap = { none: 100, mild: 55, strong: 15 };
    if (bloatMap[c.bloating] !== undefined) scores.push(bloatMap[c.bloating]);
  }
  if (c.pain) {
    const painMap = { none: 100, mild: 65, moderate: 35, strong: 10 };
    if (painMap[c.pain] !== undefined) scores.push(painMap[c.pain]);
  }
  if (c.bowel) {
    const bowelMap = {
      b4: 100, good: 100,
      b3: 80,  b5: 80,
      b2: 50,  b6: 50, hard: 50, loose: 45,
      none: 30,
      b1: 25,  b7: 20
    };
    if (bowelMap[c.bowel] !== undefined) scores.push(bowelMap[c.bowel]);
  }
  if (c.sleepQuality) {
    const sqMap = { 1: 15, 2: 36, 3: 60, 4: 82, 5: 100 };
    const val = sqMap[Number(c.sleepQuality)];
    if (val !== undefined) scores.push(val);
  }
  if (c.stress) {
    const stressMap = { low: 100, mid: 65, high: 28 };
    if (stressMap[c.stress] !== undefined) scores.push(stressMap[c.stress]);
  }
  if (c.posture) {
    const postureMap = { good: 100, mild: 60, strong: 25 };
    if (postureMap[c.posture] !== undefined) scores.push(postureMap[c.posture]);
  }
  if (c.sleepy) {
    const sleepyMap = { none: 100, mild: 60, strong: 25 };
    if (sleepyMap[c.sleepy] !== undefined) scores.push(sleepyMap[c.sleepy]);
  }

  if (scores.length === 0) return null;
  const basePct = Math.round(scores.reduce((a, b) => a + b, 0) / scores.length);
  let boost = 0;
  if (basePct >= 80) {
    if (c.mood === 5) boost += 8;
    const posTags = Array.isArray(day.tags)
      ? day.tags.filter((tid) => {
          const def = SYMPTOM_TAGS.find((t) => t.id === tid);
          return def && !def.trigger;
        }).length
      : 0;
    boost += Math.min(12, posTags * 3);
  }
  const pct = Math.min(120, basePct + boost);

  let label = "ふつう";
  let levelClass = "lvl-mid";
  if (pct >= 105) { label = "超絶好調✨"; levelClass = "lvl-great"; }
  else if (pct >= 80) { label = "絶好調"; levelClass = "lvl-great"; }
  else if (pct >= 65) { label = "良好"; levelClass = "lvl-good"; }
  else if (pct >= 45) { label = "ふつう"; levelClass = "lvl-mid"; }
  else if (pct >= 30) { label = "お疲れ気味"; levelClass = "lvl-low"; }
  else { label = "要ケア（休息優先）"; levelClass = "lvl-low"; }

  return { pct, label, levelClass };
}

// --- Gentle Chime (Web Audio API with shared AudioContext) ---
let sharedAudioCtx = null;
function unlockAudioCtx() {
  try {
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;
    if (!sharedAudioCtx || sharedAudioCtx.state === "closed") {
      sharedAudioCtx = new AudioCtx();
    }
    if (sharedAudioCtx.state === "suspended") {
      sharedAudioCtx.resume().catch(() => {});
    }
  } catch {
    // Ignore audio errors if blocked
  }
}

function playGentleChime() {
  try {
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;
    if (!sharedAudioCtx || sharedAudioCtx.state === "closed") {
      sharedAudioCtx = new AudioCtx();
    }
    if (sharedAudioCtx.state === "suspended") {
      sharedAudioCtx.resume().catch(() => {});
    }
    const ctx = sharedAudioCtx;
    const notes = [523.25, 659.25]; // C5 -> E5 soft chime
    notes.forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "sine";
      osc.frequency.value = freq;
      gain.gain.setValueAtTime(0.001, ctx.currentTime + i * 0.18);
      gain.gain.exponentialRampToValueAtTime(0.08, ctx.currentTime + i * 0.18 + 0.04);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + i * 0.18 + 0.45);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(ctx.currentTime + i * 0.18);
      osc.stop(ctx.currentTime + i * 0.18 + 0.48);
    });
  } catch {
    // Ignore audio errors if blocked
  }
}

function playTabataTone(kind = "tick") {
  try {
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;
    if (!sharedAudioCtx || sharedAudioCtx.state === "closed") {
      sharedAudioCtx = new AudioCtx();
    }
    if (sharedAudioCtx.state === "suspended") {
      sharedAudioCtx.resume().catch(() => {});
    }
    const ctx = sharedAudioCtx;
    const seq =
      kind === "work"
        ? [{ f: 783.99, t: 0, d: 0.14 }, { f: 1046.5, t: 0.12, d: 0.28 }]
        : kind === "rest"
        ? [{ f: 659.25, t: 0, d: 0.16 }, { f: 493.88, t: 0.14, d: 0.3 }]
        : kind === "finish"
        ? [{ f: 523.25, t: 0, d: 0.14 }, { f: 659.25, t: 0.13, d: 0.14 }, { f: 783.99, t: 0.26, d: 0.16 }, { f: 1046.5, t: 0.4, d: 0.42 }]
        : [{ f: 880, t: 0, d: 0.09 }];
    seq.forEach(({ f, t, d }) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = kind === "tick" ? "triangle" : "sine";
      osc.frequency.value = f;
      gain.gain.setValueAtTime(0.001, ctx.currentTime + t);
      gain.gain.exponentialRampToValueAtTime(0.085, ctx.currentTime + t + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + t + d);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(ctx.currentTime + t);
      osc.stop(ctx.currentTime + t + d + 0.03);
    });
  } catch {
    // Ignore audio errors if blocked
  }
}

// --- Backup / Restore ---
function exportData() {
  const blob = new Blob([JSON.stringify(store, null, 2)], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `totonou-time-backup-${formatDateKey(new Date())}.json`;
  a.click();
  URL.revokeObjectURL(url);
  showToast("バックアップファイルを保存しました");
}

function importData(file) {
  if (!file) return;
  const reader = new FileReader();
  reader.onload = () => {
    try {
      const parsed = normalizeStoreObject(JSON.parse(String(reader.result)));
      if (!parsed) {
        throw new Error("invalid format");
      }
      store = parsed;
      saveStore();
      renderAll();
      if (typeof resetIbsToolsAfterImport === "function") resetIbsToolsAfterImport();
      showToast("バックアップを復元しました");
    } catch {
      showToast("ファイルの読み込みに失敗しました");
    }
  };
  reader.readAsText(file);
}
