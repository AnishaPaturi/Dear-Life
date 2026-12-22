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
import { useNutrition } from '../../modules/nutrition/NutritionContext';
import { searchFoodCatalogue } from '../../modules/nutrition/foodCatalogue';
import { askKittyAssistant, type KittyAssistantResponse } from '../../modules/nutrition/kittyAssistant';
import { summarizeDailyNutrition, getFastingElapsedMs } from '../../modules/nutrition/nutritionEngine';
import { getPlatformCapabilities } from '../../platform/capabilities';
import { compressImageFile } from '../../utils/image';
import { Kitchen } from './Kitchen';
import { CustomFoods } from './CustomFoods';
import type { MealSlot } from '../../types/nutrition';
import { toLocalDateKey } from '../../utils/dates';

type KittyTab = 'diary' | 'kitty' | 'kitchen' | 'fasting';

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

  const [tab, setTab] = useState<KittyTab>('diary');
  const [selectedDate, setSelectedDate] = useState(toLocalDateKey(new Date()));
  const [selectedSlot, setSelectedSlot] = useState<MealSlot>('breakfast');
  const [searchQuery, setSearchQuery] = useState('');
  const [aiPrompt, setAiPrompt] = useState('');
  const [aiResponse, setAiResponse] = useState<KittyAssistantResponse | null>(null);
  const [photo, setPhoto] = useState<File | null>(null);
  const [scanMessage, setScanMessage] = useState('');
  const scan = async (file: File) => {
    const Detector = (window as unknown as { BarcodeDetector?: new () => {
      detect: (image: ImageBitmap) => Promise<{rawValue: string}[]>
    } }).BarcodeDetector;
    if (!Detector) {
      setScanMessage('Barcode scanning is unavailable here. Type the number into search.');
      return;
    }
    try {
      const image = await createImageBitmap(file);
      try {
        const codes = await new Detector().detect(image);
        const code = codes.find(c => /^\d{6,14}$/.test(c.rawValue))?.rawValue;
        if (!code) throw new Error();
        setSearchQuery(code);
        setScanMessage('Scanned ' + code + '. Check the match before logging.');
      } finally { image.close(); }
    } catch { setScanMessage('No readable product barcode. Try another photo or type the number.'); }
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
    () => searchFoodCatalogue(searchQuery, customFoods),
    [searchQuery, customFoods],
  );

  const dateLogs = useMemo(
    () => foodLogs.filter((l) => l.loggedDate === selectedDate),
    [foodLogs, selectedDate],
  );

  const summary = useMemo(() => summarizeDailyNutrition(dateLogs), [dateLogs]);
  const [portion, setPortion] = useState('1');
  const validPortion = Number(portion) >= 0.01 && Number(portion) <= 100;

  const handleAskKitty = async () => {
    if (!aiPrompt.trim() && !photo) return;
    setAiLoading(true);
    try {
      const image = photo ? await compressImageFile(photo) : null;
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
    };
    rec.lang = 'en-US';
    rec.onresult = (e) => {
      const transcript = e.results[0]?.[0]?.transcript ?? '';
      if (transcript) setAiPrompt(transcript);
    };
    rec.onerror = () => setAiResponse({ text: 'Voice input failed. Check microphone access or type your meal.', sourceType: 'database' });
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
              Kitty Bites • Nutrition &amp; Wellness
            </p>
            <h1 className="mt-1 font-serif text-2xl font-semibold text-[#2C181A]">
              Nourish Your Day
            </h1>
          </div>
          <div className="flex flex-wrap gap-2">
            {(
              [
                { id: 'diary', label: 'Food Diary', icon: Utensils },
                { id: 'kitty', label: 'Kitty AI', icon: Bot },
                { id: 'kitchen', label: 'Kitchen & Grocery', icon: ChefHat },
                { id: 'fasting', label: 'Fasting', icon: Clock },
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
            <CustomFoods onSaved={setSearchQuery} />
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
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search foods, Telugu/regional names, or barcode..."
                className="w-full rounded-xl border border-[#E6D6D7] bg-[#F8F2EE] py-2 pl-9 pr-3 text-sm text-[#2C181A] placeholder:text-[#6E5658]"
              />
            </div>
            <label className="mt-2 block text-sm">Scan product barcode
              <input type="file" accept="image/*" capture="environment" className="block w-full text-xs"
                onChange={e => { const file = e.target.files?.[0]; if (file) void scan(file); e.target.value = ''; }}/>
            </label>
            <p role="status" className="text-xs">{scanMessage}</p>
            {!catalogueResults.length && <p role="status">No match. Add a custom food below.</p>}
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

      {/* Tab: Kitty AI */}
      {tab === 'kitty' && (
        <div className="rounded-3xl border border-[#E6D6D7] bg-[#FDFBF9] p-6">
          <div className="flex items-center gap-2">
            <Sparkles className="h-5 w-5 text-[#9E1B24]" />
            <h2 className="font-serif text-lg font-semibold text-[#2C181A]">
              Kitty AI Nutrition Assistant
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
            <button className="ml-2 underline" onClick={() => setPhoto(null)}>Remove photo</button></p>}
          <div className="mt-4 flex flex-wrap gap-2">
            <input
              type="text"
              disabled={aiLoading}
              value={aiPrompt}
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
              <Mic className="h-4 w-4" /> Voice
            </button>
            <button
              onClick={handleAskKitty}
              disabled={aiLoading || (!photo && !aiPrompt.trim())}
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
                  <p>{aiResponse.estimate.name} · {aiResponse.estimate.calories} kcal · Protein {aiResponse.estimate.proteinG} g · Carbs {aiResponse.estimate.carbsG} g · Fat {aiResponse.estimate.fatG} g</p>
                  <button className="rounded-xl bg-[#9E1B24] px-4 py-2 text-white" onClick={() => {
                    const { name, ...values } = aiResponse.estimate!;
                    addCustomFoodLog({ ...values, foodName: name, loggedDate: selectedDate, mealSlot: selectedSlot,
                      quantity: 1, unit: 'estimated meal', sourceType: 'ai_estimated',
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
