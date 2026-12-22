import { useState } from 'react';
import { useNutrition } from '../../modules/nutrition/NutritionContext';
import { searchFoodCatalogue } from '../../modules/nutrition/foodCatalogue';
import type { MealPlanEntry } from '../../types/nutrition';

const card = 'min-w-0 space-y-3 rounded-3xl border border-[#E6D6D7] bg-[#FDFBF9] p-5 text-sm';
const input = 'min-w-0 w-full rounded-xl border border-[#E6D6D7] bg-[#F8F2EE] p-2';
const button = 'rounded-xl bg-[#9E1B24] px-3 py-2 text-white';
const title = 'font-serif text-lg font-semibold';

export function Kitchen({ date }: { date: string }) {
  const { recipes, addRecipe, toggleRecipeFavorite, pantryItems, addPantryItem, removeItem,
    addMealPlan, mealPlans, consumePlan, customFoods } = useNutrition();
  const foods = searchFoodCatalogue('', customFoods);
  const [rows, setRows] = useState([0]);
  const [planDate, setDate] = useState(date);
  const [slot, setSlot] = useState<MealPlanEntry['mealSlot']>('dinner');
  return <>
    <section className={card}>
      <h2 className={title}>Pantry</h2>
      <form className="space-y-2" onSubmit={e => {
        e.preventDefault();
        const data = new FormData(e.currentTarget);
        addPantryItem({ name: String(data.get('name')).trim(), quantity: String(data.get('amount')).trim(),
          category: 'Pantry', expiresAt: String(data.get('expiry')) || null });
        e.currentTarget.reset();
      }}>
        <input className={input} name="name" required pattern=".*\S.*" placeholder="Pantry item" aria-label="Pantry item"/>
        <input className={input} name="amount" required pattern=".*\S.*" placeholder="Quantity, e.g. 500 g" aria-label="Quantity"/>
        <label>Use by (optional)<input name="expiry" type="date" className={input}/></label>
        <button className={button}>Add to pantry</button>
      </form>
      {pantryItems.map(item => <p key={item.id}>{item.name} · {item.quantity} {item.expiresAt}
        <button className="ml-2 underline" onClick={() => removeItem('pantryItems', item.id)}>Remove</button></p>)}
    </section>
    <section className={card}>
      <h2 className={title}>Saved Recipes</h2>
      <form className="space-y-2" onSubmit={e => {
        e.preventDefault();
        const data = new FormData(e.currentTarget);
        const servings = Number(data.get('yield'));
        const parts = rows.map(i => {
          const food = foods.find(f => f.id === data.get('item' + i))!;
          const grams = Number(data.get('grams' + i));
          return { food, grams, ratio: grams / food.servingSizeG };
        });
        const per = (field: 'calories' | 'proteinG' | 'fatG' | 'carbsG') =>
          parts.reduce((sum, part) => sum + part.food[field] * part.ratio, 0) / servings;
        addRecipe({ name: String(data.get('name')).trim(), servings, instructions: String(data.get('notes')),
          ingredients: parts.map(({food, grams}) => ({ name: food.name, quantity: grams + ' g' })),
          caloriesPerServing: Math.round(per('calories')), proteinPerServing: +per('proteinG').toFixed(1),
          fatPerServing: +per('fatG').toFixed(1), carbsPerServing: +per('carbsG').toFixed(1), isFavorite: false });
        e.currentTarget.reset();
        setRows([0]);
      }}>
        <input name="name" className={input} placeholder="Recipe name" aria-label="Recipe name" required pattern=".*\S.*"/>
        <label>Makes (servings)<input name="yield" type="number" className={input} required min="1" defaultValue="1"/></label>
        {rows.map(i => <div key={i} className="flex gap-1">
          <select className={input} name={'item'+i} aria-label={'Ingredient '+(i+1)} required defaultValue="">
            <option value="">Choose food</option>
            {foods.map(f => <option key={f.id} value={f.id}>{f.name}</option>)}
          </select>
          <input className="w-20 rounded border p-1" aria-label={'Grams '+(i+1)} type="number" min="0.01" step="any" required name={'grams'+i} placeholder="g"/>
          {i > 0 && <button type="button" aria-label="Remove ingredient" onClick={() => setRows(rows.filter(r => r !== i))}>×</button>}
        </div>)}
        <button type="button" onClick={() => setRows([...rows, Math.max(...rows)+1])}>+ Ingredient</button>
        <textarea className={input} name="notes" placeholder="Instructions"/>
        <button className={button}>Save recipe</button>
      </form>
      {recipes.map(r => <details key={r.id}>
        <summary>{r.isFavorite && '★ '}{r.name} · {r.caloriesPerServing} kcal per serving</summary>
        <p>Makes {r.servings} · {r.ingredients.map(i => i.name + ' ' + i.quantity).join(', ')}</p>
        <p>{r.instructions}</p>
        <button onClick={() => toggleRecipeFavorite(r.id)}>{r.isFavorite ? 'Unfavorite' : 'Favorite'}</button>
        {!mealPlans.some(p => p.recipeId === r.id) && <button className="ml-4" onClick={() => removeItem('recipes',r.id)}>Delete recipe</button>}
      </details>)}
    </section>
    <section className={card}>
      <h2 className={title}>Meal plan</h2>
      <label>Plan date<input className={input} type="date" value={planDate} onChange={e => setDate(e.target.value)}/></label>
      <select className={input} aria-label="Planned meal" value={slot} onChange={e => setSlot(e.target.value as typeof slot)}>
        {['breakfast','lunch','dinner','snacks'].map(s => <option key={s}>{s}</option>)}
      </select>
      {recipes.map(r => <button key={r.id} className={button} disabled={!planDate} onClick={() => addMealPlan({
        planDate, mealSlot: slot, recipeId: r.id, title: r.name, calories: r.caloriesPerServing, isConsumed: false,
      })}>Plan {r.name}</button>)}
      {mealPlans.map(plan => {
        const recipe = recipes.find(r => r.id === plan.recipeId);
        return <div key={plan.id}>
          <p>{plan.planDate} · {plan.mealSlot} · {plan.title}</p>
          {plan.isConsumed ? 'Logged' : recipe && <button className={button} onClick={() => consumePlan(plan,recipe)}>Log serving</button>}
          <button className="ml-2" onClick={() => removeItem('mealPlans',plan.id)}>Remove plan</button>
        </div>;
      })}
    </section>
  </>;
}
