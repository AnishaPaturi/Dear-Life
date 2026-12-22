import { useState } from 'react';
import { useNutrition } from '../../modules/nutrition/NutritionContext';

const fields = ['Serving (g)', 'Calories', 'Protein (g)', 'Carbs (g)', 'Fat (g)'];

export function CustomFoods({ onSaved }: { onSaved: (name: string) => void }) {
  const { customFoods, addCustomFood, updateFood, removeItem } = useNutrition();
  const [id, select] = useState('');
  const food = customFoods.find(f => f.id === id);
  const defaults = food ? [food.servingSizeG, food.calories, food.proteinG, food.carbsG, food.fatG] : [100];
  const [message, report] = useState('');
  return <details className="mt-3 text-sm">
    <summary className="cursor-pointer font-semibold text-[#9E1B24]">Custom foods</summary>
    <select className="my-2 w-full rounded-xl border p-2" aria-label="Manage foods" value={id}
      onChange={e => { select(e.target.value); report(''); }}>
      <option value="">New food</option>
      {customFoods.map(f => <option key={f.id} value={f.id}>{f.name}</option>)}
    </select>
    <form key={id} className="grid grid-cols-2 gap-2" onSubmit={e => {
      e.preventDefault();
      const data = new FormData(e.currentTarget);
      const name = String(data.get('name')).trim();
      const barcode = String(data.get('barcode')).trim();
      if (!name) return report('Enter a food name.');
      if (barcode && customFoods.some(f => f.id !== id && f.barcode === barcode))
        return report('This barcode belongs to another food.');
      const [servingSizeG, calories, proteinG, carbsG, fatG] = fields.map(k => Number(data.get(k)));
      const values = { name, barcode, servingSizeG, servingLabel: servingSizeG + 'g', calories, proteinG, carbsG, fatG };
      if (food) updateFood({ ...food, ...values });
      else addCustomFood({ ...values, category: 'Custom', fiberG: null, sugarG: null, sodiumMg: null });
      e.currentTarget.reset();
      select('');
      report('Saved ' + name);
      onSaved(name);
    }}>
      <label>Food name<input className="w-full rounded border p-2" required name="name" defaultValue={food?.name}/></label>
      <label>Barcode (optional)<input className="w-full rounded border p-2" name="barcode" inputMode="numeric" pattern="[0-9]+" defaultValue={food?.barcode ?? ''}/></label>
      <p className="col-span-2">Nutrition per serving</p>
      {fields.map((field,i) => <label key={field}>{field}<input className="w-full rounded border p-2" required name={field}
        type="number" step="any" min={i ? 0 : 0.01} defaultValue={defaults[i]}/></label>)}
      <button className="rounded-xl bg-[#9E1B24] p-2 text-white">Save food</button>
      {food && <button type="button" onClick={() => {
        if (!window.confirm('Delete ' + food.name + '? Existing diary entries will stay.')) return;
        removeItem('customFoods', id);
        select('');
        report('Food deleted');
        onSaved('');
      }}>Delete food</button>}
    </form>
    <p role="status">{message}</p>
  </details>;
}
