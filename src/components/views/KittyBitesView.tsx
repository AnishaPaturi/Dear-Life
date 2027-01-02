import { validGTIN, fetchProduct } from '../../modules/nutrition/products';
import { decodeProduct } from '../../modules/nutrition/scan';
import type { FoodItem } from '../../types/nutrition';
import React, { useEffect, useMemo, useState } from 'react';
import {
  Bot,
  Calendar,
  Camera,
  Check,
  ChefHat,
  Clock,
  Mic,
  Pause,
  Play,
  Plus,
  Search,
  ShoppingBasket,
  Sparkles,
  Square,
  Trash2,
  Utensils,
} from 'lucide-react';
import { dailyActivity, dailyHydration } from '../../lib/dailyWellness';
import { usePlanner } from '../../store/PlannerContext';
import { useNutrition } from '../../modules/nutrition/NutritionContext';
import { searchFoodCatalogue } from '../../modules/nutrition/foodCatalogue';
import { portionEstimate, askKittyAssistant, type KittyAssistantResponse } from '../../modules/nutrition/kittyAssistant';
import { summarizeDailyNutrition, summarizeNutritionPeriod, getFastingElapsedMs } from '../../modules/nutrition/nutritionEngine';
import { getPlatformCapabilities } from '../../platform/capabilities';
import { compressImageFile } from '../../utils/image';
import { Kitchen } from './Kitchen';
import { CustomFoods } from './CustomFoods';
import type { MealSlot } from '../../types/nutrition';
import { getLastNDates, toLocalDateKey } from '../../utils/dates';

type KittyTab = 'diary' | 'kitty' | 'kitchen' | 'fasting' | 'progress';

const MEAL_SLOTS: { id: MealSlot; label: string }[] = [
  { id: 'breakfast', label: 'Breakfast' },
  { id: 'lunch', label: 'Lunch' },
  { id: 'dinner', label: 'Dinner' },
  { id: 'snacks', label: 'Snacks' },
];

export const KittyBitesView: React.FC = () => {
  const {
    foodLogs,
    customFoods,
    removeItem,
    groceryItems,
    goals,
    bodyMeasurements,
    updateGoals,
    addBodyMeasurement,

    activeFasting,
    logFoodFromItem,
    addCustomFoodLog,
    deleteFoodLog,
    addGroceryItem,
    toggleGroceryItem,
    startFasting,
    pauseFasting,
    resumeFasting,
    endFasting,
  } = useNutrition();

  const { state: plannerState, addWater } = usePlanner();
  const [tab, setTab] = useState<KittyTab>('diary');
  const [selectedDate, setSelectedDate] = useState(toLocalDateKey(new Date()));
  const [selectedSlot, setSelectedSlot] = useState<MealSlot>('breakfast');
  const [goalCalories, setGoalCalories] = useState(String(goals.calorieGoal));
  const [goalProtein, setGoalProtein] = useState(String(goals.proteinGoalG));
  const [measurementWeight, setMeasurementWeight] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [aiPrompt, setAiPrompt] = useState('');
  const [aiResponse, setAiResponse] = useState<KittyAssistantResponse | null>(null);
  const [share, setShare] = useState('100');
  const serving = aiResponse?.estimate && portionEstimate(aiResponse.estimate, Number(share) / 100);
  const voice = React.useRef<{abort?: () => void} | null>(null);
  const [listening, setListening] = useState(false);
  useEffect(() => () => {
    const current = voice.current;
    voice.current = null;
    current?.abort?.();
  }, [tab]);
  useEffect(() => { setListening(false); }, [tab]);
  const [photo, setPhoto] = useState<File | null>(null);
  const [scanMessage, setScanMessage] = useState('');
  const [product, setProduct] = useState<FoodItem | null>(null);
  const lookup = React.useRef<AbortController | null>(null);
  useEffect(() => () => lookup.current?.abort(), []);
  const changeSearch = (query: string) => {
    lookup.current?.abort();
    setProduct(null);
    setScanMessage('');
    setSearchQuery(query);
  };
  const lookupCode = async (code: string, scanned = false) => {
    changeSearch(code);
    const prefix = scanned ? 'Scanned ' + code + '. ' : '';
    if (customFoods.some(f => f.barcode === code)) {
      setScanMessage(prefix + 'Found in your custom foods.');
      return;
    }
    if (!validGTIN(code)) {
      setScanMessage(prefix + 'Check the barcode digits.');
      return;
    }
    const controller = new AbortController();
    lookup.current = controller;
    const timer = setTimeout(() => {
      if (!controller.signal.aborted) {
        controller.abort();
        setScanMessage('Lookup timed out. Retry or add a custom food.');
      }
    }, 12000);
    setScanMessage(prefix + 'Looking up product…');
    try {
      const result = await fetchProduct(code, controller.signal);
      if (controller.signal.aborted) return;
      setProduct(result);
      setScanMessage(prefix + (result ? 'Check the label and serving size before logging.' :
        'No complete nutrition label found. Enter the label in Custom foods.'));
    } catch {
      if (!controller.signal.aborted) setScanMessage('Cannot reach Open Food Facts. Retry or use Custom foods.');
    } finally { clearTimeout(timer); }
  };
  const scan = async (file: File) => {
    changeSearch('');
    const controller = new AbortController();
    lookup.current = controller;
    setScanMessage('Reading barcode…');
    try {
      const code = await decodeProduct(file);
      if (!controller.signal.aborted) await lookupCode(code, true);
    } catch {
      if (!controller.signal.aborted) setScanMessage('No readable barcode. Try another photo or type the number.');
    }
  };
  const [aiLoading, setAiLoading] = useState(false);
  const [newGroceryName, setNewGroceryName] = useState('');
  const [fastingNow, setFastingNow] = useState(Date.now());
  const capabilities = useMemo(() => getPlatformCapabilities(), []);

  useEffect(() => {
    if (!activeFasting || activeFasting.status !== 'active') return;
    const id = window.setInterval(() => setFastingNow(Date.now()), 1000);
    return () => window.clearInterval(id);
  }, [activeFasting]);

  const catalogueResults = useMemo(
    () => product && product.barcode === searchQuery ? [product] : searchFoodCatalogue(searchQuery, customFoods),
    [searchQuery, customFoods, product],
  );

  const dateLogs = useMemo(
    () => foodLogs.filter((l) => l.loggedDate === selectedDate),
    [foodLogs, selectedDate],
  );

  const activity = useMemo(() => dailyActivity(plannerState.workouts ?? [], selectedDate), [plannerState.workouts, selectedDate]);
  const waterMl = dailyHydration(plannerState.waterLogs?.[selectedDate] ?? []);

  const summary = useMemo(() => summarizeDailyNutrition(dateLogs), [dateLogs]);
  const periodDates = useMemo(() => getLastNDates(7, selectedDate), [selectedDate]);
  const periodSummary = useMemo(
    () => summarizeNutritionPeriod(foodLogs, periodDates),
    [foodLogs, periodDates],
  );
  const [portion, setPortion] = useState('1');
  const validPortion = Number(portion) >= 0.01 && Number(portion) <= 100;

  const handleAskKitty = async () => {
    if (!aiPrompt.trim() && !photo) return;
    setAiResponse(null);
    setShare('100');
    setAiLoading(true);
    try {
      const image = photo ? await compressImageFile(photo, 768, 0.76) : null;
      const res = image
        ? await askKittyAssistant('analyze_image', aiPrompt.trim() || 'Identify this meal and estimate nutrition per portion.', {
            mimeType: image.slice(5, image.indexOf(';')), imageBase64: image.split(',')[1],
          })
        : await askKittyAssistant('parse_meal', aiPrompt, { customFoods });
      setAiResponse(res);
    } catch {
      setAiResponse({ text: "Could not read the meal. Try another photo or type a description.", sourceType: "database" });
    } finally {
      setAiLoading(false);
    }
  };

  const handleVoiceInput = () => {
    if (voice.current) {
      const current = voice.current;
      voice.current = null;
      current.abort?.();
      setListening(false);
      return;
    }
    setTab('kitty');
    if (!capabilities.speechRecognition) {
      setAiResponse({
        text: 'Speech recognition is not supported in this browser. Type your meal above and Kitty will parse it.',
        sourceType: 'database',
      });
      return;
    }
    const SpeechRec =
      (window as unknown as { SpeechRecognition?: new () => unknown; webkitSpeechRecognition?: new () => unknown })
        .SpeechRecognition ||
      (window as unknown as { webkitSpeechRecognition?: new () => unknown }).webkitSpeechRecognition;
    if (!SpeechRec) return;
    const rec = new SpeechRec() as {
      lang: string;
      onresult: (e: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void;
      onerror: () => void;
      start: () => void;
      abort?: () => void;
      onend: () => void;
    };
    voice.current = rec;
    setListening(true);
    setAiResponse(null);
    rec.lang = navigator.language || 'en-US';
    rec.onend = () => {
      if (voice.current !== rec) return;
      voice.current = null;
      setListening(false);
    };
    rec.onresult = (e) => {
      if (voice.current !== rec) return;
      const transcript = e.results[0]?.[0]?.transcript ?? '';
      if (transcript) { setAiResponse(null); setAiPrompt(transcript); }
    };
    rec.onerror = () => {
      if (voice.current !== rec) return;
      rec.onend();
      setAiResponse({ text: 'Voice input failed. Check microphone access or type your meal.', sourceType: 'database' });
    };
    try { rec.start(); } catch { rec.onerror(); }
  };

  const elapsedMs = activeFasting ? getFastingElapsedMs(activeFasting, fastingNow) : 0;
  const elapsedHours = Math.floor(elapsedMs / 3600000);
  const elapsedMins = Math.floor((elapsedMs % 3600000) / 60000);
  const elapsedSecs = Math.floor((elapsedMs % 60000) / 1000);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="rounded-3xl border border-[#E6D6D7] bg-[#FDFBF9] p-6 shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#9E1B24]">
              Nourishment • Food &amp; Wellness
            </p>
            <h1 className="mt-1 font-serif text-2xl font-semibold text-[#2C181A]">
              Nourish Your Day
            </h1>
          </div>
          <div className="flex flex-wrap gap-2">
            {(
              [
                { id: 'diary', label: 'Food Diary', icon: Utensils },
                { id: 'kitty', label: 'Nourishment AI Coach', icon: Bot },
                { id: 'kitchen', label: 'Kitchen & Grocery', icon: ChefHat },
                { id: 'fasting', label: 'Fasting', icon: Clock },
                { id: 'progress', label: 'Progress', icon: Calendar },
              ] as const
            ).map(({ id, label, icon: Icon }) => (
              <button
                key={id}
                onClick={() => setTab(id)}
                className={`inline-flex items-center gap-2 rounded-full px-4 py-2 text-sm font-medium transition ${
                  tab === id
                    ? 'bg-[#9E1B24] text-[#FDFBF9] shadow-sm'
                    : 'bg-[#F3EAEB] text-[#2C181A] hover:bg-[#EFE6E7]'
                }`}
              >
                <Icon className="h-4 w-4" />
                {label}
              </button>
            ))}
          </div>
        </div>

        <section className="mt-4 rounded-2xl border border-[#E6D6D7] p-3 text-sm">
          <h2 className="font-semibold">Recorded movement · {selectedDate}</h2>
          <p>{activity.count} workouts · {activity.minutes} active minutes</p>
          <p>{activity.calories === null ? 'No workout energy recorded' : activity.calories + ' kcal recorded for ' + activity.energyCount + ' workout(s)'}</p>
          <p className="text-xs text-[#6E5658]">Workout energy is shown separately from food intake and does not automatically change your nutrition goals.{activity.energyCount > 0 && activity.energyCount < activity.count ? ' Some workouts have no recorded energy.' : ''}</p>
          <p className="mt-2">Hydration: {waterMl} / {plannerState.settings.waterGoalMl} ml</p>
          <p className="text-xs opacity-75">Shared with your Wellness water log.</p>
          <button type="button" className="mt-2 rounded-lg border border-[#E6D6D7] px-3 py-2 text-[#9E1B24]" disabled={!Number.isFinite(plannerState.settings.servingSizeMl) || plannerState.settings.servingSizeMl <= 0} onClick={() => addWater(plannerState.settings.servingSizeMl, selectedDate)}>Log {plannerState.settings.servingSizeMl} ml for {selectedDate}</button>
          <p className="text-xs opacity-75">Workout energy is separate from food intake. Your nutrition targets are unchanged.</p>
        </section>

        {/* Daily Macro Summary Strip */}
        <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-4">
          <div className="rounded-2xl bg-[#F8F2EE] p-3">
            <p className="text-xs text-[#6E5658]">Calories</p>
            <p className="mt-1 text-lg font-semibold text-[#2C181A]">
              {summary.calories} <span className="text-xs font-normal text-[#6E5658]">/ {goals.calorieGoal} kcal</span>
            </p>
          </div>
          <div className="rounded-2xl bg-[#F8F2EE] p-3">
            <p className="text-xs text-[#6E5658]">Protein</p>
            <p className="mt-1 text-lg font-semibold text-[#2C181A]">
              {summary.proteinG}g <span className="text-xs font-normal text-[#6E5658]">/ {goals.proteinGoalG}g</span>
            </p>
          </div>
          <div className="rounded-2xl bg-[#F8F2EE] p-3">
            <p className="text-xs text-[#6E5658]">Carbs</p>
            <p className="mt-1 text-lg font-semibold text-[#2C181A]">
              {summary.carbsG}g <span className="text-xs font-normal text-[#6E5658]">/ {goals.carbsGoalG}g</span>
            </p>
          </div>
          <div className="rounded-2xl bg-[#F8F2EE] p-3">
            <p className="text-xs text-[#6E5658]">Fat</p>
            <p className="mt-1 text-lg font-semibold text-[#2C181A]">
              {summary.fatG}g <span className="text-xs font-normal text-[#6E5658]">/ {goals.fatGoalG}g</span>
            </p>
          </div>
        </div>
      </div>

      {/* Tab: Food Diary */}
      {tab === 'diary' && (
        <div className="grid gap-6 lg:grid-cols-2">
          <div className="rounded-3xl border border-[#E6D6D7] bg-[#FDFBF9] p-5">
            <div className="flex items-center justify-between gap-3">
              <h2 className="font-serif text-lg font-semibold text-[#2C181A]">Food Catalogue</h2>
              <select
                aria-label="Meal" value={selectedSlot}
                onChange={(e) => setSelectedSlot(e.target.value as MealSlot)}
                className="rounded-xl border border-[#E6D6D7] bg-[#F8F2EE] px-3 py-1.5 text-sm text-[#2C181A]"
              >
                {MEAL_SLOTS.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.label}
                  </option>
                ))}
              </select>
            </div>
            <CustomFoods onSaved={changeSearch} />
            <label className="mt-3 flex items-center gap-2 text-sm">Servings
              <input className="w-20 rounded-xl border p-2" type="number" min="0.01" max="100" step="any"
                value={portion} onChange={e => setPortion(e.target.value)} />
              {!validPortion && <span role="alert">Enter 0.01 to 100 servings</span>}
            </label>
            <div className="relative mt-3">
              <Search className="absolute left-3 top-2.5 h-4 w-4 text-[#6E5658]" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => changeSearch(e.target.value)}
                onKeyDown={e => { if (e.key === 'Enter' && /^\d+$/.test(searchQuery.trim())) void lookupCode(searchQuery.trim()); }}
                placeholder="Search foods, Telugu/regional names, or barcode..."
                className="w-full rounded-xl border border-[#E6D6D7] bg-[#F8F2EE] py-2 pl-9 pr-3 text-sm text-[#2C181A] placeholder:text-[#6E5658]"
              />
            </div>
            <p className="mt-2 text-xs">Scanning or looking up a product sends only its barcode to Open Food Facts. Photos stay on this device.</p>
            {/^\d+$/.test(searchQuery.trim()) && <button className="mt-2 rounded-lg bg-[#9E1B24] px-3 py-2 text-sm text-white"
              onClick={() => void lookupCode(searchQuery.trim())}>Look up barcode</button>}
            <label className="mt-2 block text-sm">Scan product barcode
              <input type="file" accept="image/*" capture="environment" className="block w-full text-xs"
                onChange={e => { const file = e.target.files?.[0]; if (file) void scan(file); e.target.value = ''; }}/>
            </label>
            <p role="status" className="text-xs">{scanMessage}</p>
            {product && <a className="text-xs underline" target="_blank" rel="noreferrer"
              href={'https://world.openfoodfacts.org/product/' + product.barcode}>Open Food Facts · ODbL</a>}
            {!scanMessage && !catalogueResults.length && <p role="status">No local match. Try a barcode lookup or add a custom food.</p>}
            <div className="mt-4 max-h-96 space-y-2 overflow-y-auto pr-1">
              {catalogueResults.map((item) => (
                <div
                  key={item.id}
                  className="flex items-center justify-between rounded-2xl border border-[#EFE6E7] bg-[#F8F2EE] p-3"
                >
                  <div>
                    <p className="text-sm font-medium text-[#2C181A]">{item.name}</p>
                    <p className="text-xs text-[#6E5658]">
                      {item.servingLabel} • {item.calories} kcal • P {item.proteinG}g / C {item.carbsG}g / F {item.fatG}g
                    </p>
                  </div>
                  <button
                    disabled={!validPortion}
                    onClick={() => logFoodFromItem(item, Number(portion), selectedSlot, selectedDate)}
                    className="inline-flex items-center gap-1 rounded-full bg-[#9E1B24] px-3 py-1.5 text-xs font-medium text-[#FDFBF9] hover:bg-[#7A1219]"
                  >
                    <Plus className="h-3.5 w-3.5" /> Log
                  </button>
                </div>
              ))}
            </div>
          </div>

          <div className="rounded-3xl border border-[#E6D6D7] bg-[#FDFBF9] p-5">
            <div className="flex items-center justify-between">
              <h2 className="font-serif text-lg font-semibold text-[#2C181A]">Daily Diary</h2>
              <div className="flex items-center gap-2">
                <Calendar className="h-4 w-4 text-[#6E5658]" />
                <input
                  type="date"
                  aria-label="Diary date" value={selectedDate}
                  onChange={(e) => setSelectedDate(e.target.value || toLocalDateKey(new Date()))}
                  className="rounded-xl border border-[#E6D6D7] bg-[#F8F2EE] px-2.5 py-1 text-xs text-[#2C181A]"
                />
              </div>
            </div>
            <div className="mt-4 space-y-3">
              {dateLogs.length === 0 ? (
                <p className="rounded-2xl bg-[#F8F2EE] p-6 text-center text-sm text-[#6E5658]">
                  No meals logged for {selectedDate} yet.
                </p>
              ) : (
                dateLogs.map((log) => (
                  <div
                    key={log.id}
                    className="flex items-center justify-between rounded-2xl border border-[#EFE6E7] bg-[#F8F2EE] p-3"
                  >
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="rounded-full bg-[#F3D8D6] px-2 py-0.5 text-[10px] font-semibold uppercase text-[#9E1B24]">
                          {log.mealSlot}
                        </span>
                        <p className="text-sm font-medium text-[#2C181A]">{log.foodName}</p>
                        {log.sourceType === 'ai_estimated' && (
                          <span className="rounded-full bg-[#FDF3E6] px-2 py-0.5 text-[10px] text-[#B4690E]">
                            AI-estimated
                          </span>
                        )}
                      </div>
                      <p className="mt-1 text-xs text-[#6E5658]">
                        {log.quantity} × {log.unit} • {log.calories} kcal (P {log.proteinG}g / C {log.carbsG}g / F {log.fatG}g)
                      </p>
                    </div>
                    <button
                      onClick={() => deleteFoodLog(log.id)}
                      aria-label={`Delete ${log.foodName}`}
                      className="rounded-full p-1.5 text-[#6E5658] hover:bg-[#EFE6E7] hover:text-[#9E1B24]"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}

      {/* Tab: Nourishment AI Coach */}
      {tab === 'kitty' && (
        <div className="rounded-3xl border border-[#E6D6D7] bg-[#FDFBF9] p-6">
          <div className="flex items-center gap-2">
            <Sparkles className="h-5 w-5 text-[#9E1B24]" />
            <h2 className="font-serif text-lg font-semibold text-[#2C181A]">
              Nourishment AI Coach
            </h2>
          </div>
          <p className="mt-1 text-sm text-[#6E5658]">
            Describe what you ate in plain language or use voice input. AI-estimated values are always clearly marked for your confirmation.
          </p>
          <label className="mt-3 block text-sm">Meal photo
            <input className="block w-full text-xs" type="file" accept="image/*" capture="environment" disabled={aiLoading}
              onChange={e => { setPhoto(e.target.files?.[0] ?? null); setAiResponse(null); e.target.value = ''; }}/>
          </label>
          {photo && <p className="break-all text-sm">{photo.name} · Analyze Meal sends this photo to Gemini for review.
            <button className="ml-2 underline" disabled={aiLoading} onClick={() => { setPhoto(null); setAiResponse(null); }}>Remove photo</button></p>}
          <div className="mt-4 flex flex-wrap gap-2">
            <input
              type="text"
              disabled={aiLoading || listening}
              maxLength={2000} value={aiPrompt}
              onChange={(e) => { setAiPrompt(e.target.value); setAiResponse(null); }}
              placeholder='e.g. "150 g brown rice and 1 plain dosa"'
              className="min-w-[240px] flex-1 rounded-xl border border-[#E6D6D7] bg-[#F8F2EE] px-4 py-2.5 text-sm text-[#2C181A]"
            />
            <button
              disabled={aiLoading}
              onClick={handleVoiceInput}
              title="Voice food logging"
              className="inline-flex items-center gap-1.5 rounded-xl border border-[#E6D6D7] bg-[#F8F2EE] px-3 py-2.5 text-sm text-[#2C181A] hover:bg-[#EFE6E7]"
            >
              <Mic className="h-4 w-4" /> {listening ? 'Stop listening' : 'Voice'}
            </button>
            <button
              onClick={handleAskKitty}
              disabled={listening || aiLoading || (!photo && !aiPrompt.trim())}
              className="inline-flex items-center gap-2 rounded-xl bg-[#9E1B24] px-5 py-2.5 text-sm font-medium text-[#FDFBF9] hover:bg-[#7A1219] disabled:opacity-60"
            >
              <Camera className="h-4 w-4" />
              {aiLoading ? 'Thinking...' : 'Analyze Meal'}
            </button>
          </div>
          {aiResponse && (
            <div className="mt-4 rounded-2xl border border-[#E6D6D7] bg-[#F8F2EE] p-4">
              <p className="text-sm text-[#2C181A]">{aiResponse.text}</p>
              {aiResponse.disclaimer && (
                <p className="mt-1 text-xs text-[#B4690E]">{aiResponse.disclaimer}</p>
              )}
              {aiResponse.estimate && (
                <div className="mt-3 space-y-2 text-sm">
                  <label className="flex flex-wrap items-center gap-2">Portion eaten (% of estimate)
                    <input type="number" min="0.01" max="100" step="any" className="w-24 rounded-lg border bg-white p-2"
                      value={share} onChange={e => setShare(e.target.value)} />
                  </label>
                  {serving ? <p aria-live="polite">{serving.name} · {serving.calories} kcal · Protein {serving.proteinG} g · Carbs {serving.carbsG} g · Fat {serving.fatG} g</p>
                    : <p role="alert">Enter a percentage above 0 and up to 100.</p>}
                  <button disabled={aiLoading || !serving} className="rounded-xl bg-[#9E1B24] px-4 py-2 text-white" onClick={() => {
                    if (!serving) return;
                    const { name, ...values } = serving;
                    addCustomFoodLog({ ...values, foodName: name, loggedDate: selectedDate, mealSlot: selectedSlot,
                      quantity: Number(share) / 100, unit: 'estimated meal', sourceType: 'ai_estimated',
                      fiberG: null, sugarG: null, sodiumMg: null });
                    setAiResponse({ text: name + ' logged for ' + selectedDate, sourceType: 'ai_estimated' });
                    setPhoto(null);
                    setAiPrompt('');
                  }}>Confirm estimate · {selectedSlot} · {selectedDate}</button>
                </div>
              )}
              {aiResponse.suggestedFoods && aiResponse.suggestedFoods.length > 0 && (
                <div className="mt-3 flex flex-wrap gap-2">
                  {aiResponse.suggestedFoods.map(({ item, quantity }, index) => (
                    <button
                      key={item.id + index}
                      onClick={() => {
                        logFoodFromItem(item, quantity, selectedSlot, selectedDate);
                        setAiResponse({ ...aiResponse, text: item.name + ' logged for ' + selectedDate,
                          suggestedFoods: aiResponse.suggestedFoods?.filter((_, i) => i !== index) });
                      }}
                      className="inline-flex items-center gap-1.5 rounded-full bg-[#9E1B24] px-3 py-1.5 text-xs font-medium text-[#FDFBF9]"
                    >
                      <Check className="h-3.5 w-3.5" /> Confirm {quantity}× {item.name} ({item.servingLabel})
                    </button>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {/* Tab: Kitchen & Grocery */}
      {tab === 'kitchen' && (
        <div className="grid gap-6 lg:grid-cols-2">
          <div className="rounded-3xl border border-[#E6D6D7] bg-[#FDFBF9] p-5">
            <h2 className="font-serif text-lg font-semibold text-[#2C181A]">Grocery List</h2>
            <div className="mt-3 flex gap-2">
              <input
                type="text"
                value={newGroceryName}
                onChange={(e) => setNewGroceryName(e.target.value)}
                placeholder="Add grocery item..."
                className="min-w-0 flex-1 rounded-xl border border-[#E6D6D7] bg-[#F8F2EE] px-3 py-2 text-sm text-[#2C181A]"
              />
              <button
                onClick={() => {
                  if (!newGroceryName.trim()) return;
                  addGroceryItem({
                    name: newGroceryName.trim(),
                    quantity: '1',
                    category: 'Produce',
                    isChecked: false,
                  });
                  setNewGroceryName('');
                }}
                className="rounded-xl bg-[#9E1B24] px-4 py-2 text-sm font-medium text-[#FDFBF9]"
              >
                Add
              </button>
            </div>
            <div className="mt-4 space-y-2">
              {groceryItems.length === 0 ? (
                <p className="text-sm text-[#6E5658]">Your grocery list is empty.</p>
              ) : (
                groceryItems.map((g) => (
                  <div key={g.id} className="flex gap-2">
                  <button aria-pressed={g.isChecked}
                    onClick={() => toggleGroceryItem(g.id)}
                    className="flex w-full items-center justify-between rounded-xl bg-[#F8F2EE] px-3 py-2 text-left text-sm"
                  >
                    <span className={g.isChecked ? 'line-through text-[#6E5658]' : 'text-[#2C181A]'}>
                      {g.name}
                    </span>
                    <ShoppingBasket className="h-4 w-4 text-[#9E1B24]" />
                  </button>
                  <button aria-label={'Remove ' + g.name} onClick={() => removeItem('groceryItems', g.id)}><Trash2 size={16}/></button>
                  </div>
                ))
              )}
            </div>
          </div>

          <Kitchen date={selectedDate} />
        </div>
      )}

      {/* Tab: Progress */}
      {tab === 'progress' && (
        <div className="grid gap-6 lg:grid-cols-2">
          <section className="rounded-3xl border border-[#E6D6D7] bg-[#FDFBF9] p-5">
            <h2 className="font-serif text-lg font-semibold text-[#493951]">7-day Nourishment review</h2>
            <p className="mt-1 text-sm text-[#806F91]">
              {periodSummary.datesWithLogs} of 7 dates have logged food.
            </p>
            <div className="mt-4 grid grid-cols-2 gap-3">
              {[
                ['Calories', periodSummary.averageCalories, 'kcal/day'],
                ['Protein', periodSummary.averageProteinG, 'g/day'],
                ['Carbs', periodSummary.averageCarbsG, 'g/day'],
                ['Fat', periodSummary.averageFatG, 'g/day'],
              ].map(([label, value, unit]) => (
                <div key={String(label)} className="rounded-2xl bg-[#F7F1FF] p-4">
                  <p className="text-xs text-[#806F91]">{label}</p>
                  <p className="mt-1 text-xl font-semibold text-[#493951]">{value} <span className="text-xs font-normal">{unit}</span></p>
                </div>
              ))}
            </div>
            {periodSummary.hasAiEstimates && (
              <p className="mt-3 rounded-xl bg-[#FFF8EF] p-3 text-xs text-[#806F91]">
                This period includes AI-estimated meals. Confirm portions and treat estimates as guidance, not exact measurements.
              </p>
            )}
          </section>

          <section className="space-y-5 rounded-3xl border border-[#E6D6D7] bg-[#FDFBF9] p-5">
            <div>
              <h2 className="font-serif text-lg font-semibold text-[#493951]">Nutrition targets</h2>
              <div className="mt-3 grid grid-cols-2 gap-3">
                <label className="text-xs font-semibold text-[#806F91]">
                  Calories/day
                  <input type="number" min="1" max="10000" value={goalCalories} onChange={(event) => setGoalCalories(event.target.value)} className="mt-1 w-full rounded-xl border border-[#D8CBEA] px-3 py-2 text-sm" />
                </label>
                <label className="text-xs font-semibold text-[#806F91]">
                  Protein grams/day
                  <input type="number" min="1" max="1000" value={goalProtein} onChange={(event) => setGoalProtein(event.target.value)} className="mt-1 w-full rounded-xl border border-[#D8CBEA] px-3 py-2 text-sm" />
                </label>
              </div>
              <button
                type="button"
                onClick={() => {
                  const calories = Number(goalCalories);
                  const protein = Number(goalProtein);
                  if (!Number.isFinite(calories) || calories <= 0 || !Number.isFinite(protein) || protein <= 0) return;
                  updateGoals({ calorieGoal: Math.round(calories), proteinGoalG: Math.round(protein) });
                }}
                className="mt-3 inline-flex min-h-[40px] items-center rounded-xl bg-[#493951] px-4 text-sm font-bold text-white"
              >
                Save targets
              </button>
            </div>

            <div className="border-t border-[#E8DFF1] pt-4">
              <h3 className="font-serif text-base font-semibold text-[#493951]">Body measurement</h3>
              <form
                onSubmit={(event) => {
                  event.preventDefault();
                  const weight = Number(measurementWeight);
                  if (!Number.isFinite(weight) || weight <= 0) return;
                  addBodyMeasurement({ measuredDate: selectedDate, weightKg: weight, notes: '' });
                  setMeasurementWeight('');
                }}
                className="mt-3 flex gap-2"
              >
                <input type="number" min="1" max="1000" step="0.1" value={measurementWeight} onChange={(event) => setMeasurementWeight(event.target.value)} placeholder="Weight kg" className="min-w-0 flex-1 rounded-xl border border-[#D8CBEA] px-3 py-2 text-sm" />
                <button type="submit" className="rounded-xl bg-[#493951] px-4 text-sm font-bold text-white">Save</button>
              </form>
              {bodyMeasurements.length > 0 && (
                <p className="mt-3 text-xs text-[#806F91]">
                  Latest: {bodyMeasurements[0].measuredDate} · {bodyMeasurements[0].weightKg ?? '—'} kg
                </p>
              )}
            </div>
          </section>
        </div>
      )}

      {/* Tab: Fasting */}
      {tab === 'fasting' && (
        <div className="rounded-3xl border border-[#E6D6D7] bg-[#FDFBF9] p-6">
          <h2 className="font-serif text-lg font-semibold text-[#2C181A]">Intermittent Fasting</h2>
          <p className="mt-1 text-sm text-[#6E5658]">
            Persisted timestamp-based timer — stays accurate across tab closes, reloads, and offline periods.
          </p>
          {activeFasting ? (
            <div className="mt-5 rounded-2xl bg-[#F8F2EE] p-6 text-center">
              <p className="text-xs font-semibold uppercase tracking-widest text-[#9E1B24]">
                {activeFasting.protocol} • Target {activeFasting.targetHours}h
              </p>
              <p className="mt-2 font-mono text-4xl font-semibold text-[#2C181A]">
                {String(elapsedHours).padStart(2, '0')}:{String(elapsedMins).padStart(2, '0')}:
                {String(elapsedSecs).padStart(2, '0')}
              </p>
              <div className="mt-4 flex justify-center gap-3">
                {activeFasting.status === 'active' ? (
                  <button
                    onClick={pauseFasting}
                    className="inline-flex items-center gap-2 rounded-full bg-[#EFE6E7] px-4 py-2 text-sm font-medium text-[#2C181A]"
                  >
                    <Pause className="h-4 w-4" /> Pause
                  </button>
                ) : (
                  <button
                    onClick={resumeFasting}
                    className="inline-flex items-center gap-2 rounded-full bg-[#9E1B24] px-4 py-2 text-sm font-medium text-[#FDFBF9]"
                  >
                    <Play className="h-4 w-4" /> Resume
                  </button>
                )}
                <button
                  onClick={() => endFasting(true)}
                  className="inline-flex items-center gap-2 rounded-full bg-[#4A7C59] px-4 py-2 text-sm font-medium text-[#FDFBF9]"
                >
                  <Square className="h-4 w-4" /> Complete Fast
                </button>
              </div>
            </div>
          ) : (
            <div className="mt-5 flex flex-wrap gap-3">
              {[
                { protocol: '14:10', hours: 14 },
                { protocol: '16:8', hours: 16 },
                { protocol: '18:6', hours: 18 },
              ].map((p) => (
                <button
                  key={p.protocol}
                  onClick={() => startFasting(p.protocol, p.hours)}
                  className="inline-flex items-center gap-2 rounded-full bg-[#9E1B24] px-5 py-2.5 text-sm font-medium text-[#FDFBF9] hover:bg-[#7A1219]"
                >
                  <Play className="h-4 w-4" /> Start {p.protocol} Fast
                </button>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
};
