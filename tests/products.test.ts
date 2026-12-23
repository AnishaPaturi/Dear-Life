import assert from 'node:assert/strict';
import test from 'node:test';
import { packagedFood, validGTIN } from '../src/modules/nutrition/products';
import { scaleFoodItem } from '../src/modules/nutrition/nutritionEngine';

const code = '3017620422003';
const product = {code, product_name:'Spread', nutriments:{
  'energy-kcal_100g':539, proteins_100g:6.3, carbohydrates_100g:57.5, fat_100g:30.9, sodium_100g:0.041,
}};

test('validates retail check digits and rejects wrong products or incomplete labels', () => {
  for (const valid of [code, '036000291452', '96385074']) assert.ok(validGTIN(valid));
  for (const invalid of ['3017620422004','abc','12345']) assert.ok(!validGTIN(invalid));
  assert.equal(packagedFood(code,{...product, code:'036000291452'}),null);
  assert.equal(packagedFood(code,{...product,nutriments:{'energy-kcal_100g':100}}),null);
});

test('packaged food scales by serving and preserves missing nutrients', () => {
  const food = packagedFood(code,product)!;
  assert.equal(food.sodiumMg,41);
  assert.equal(food.fiberG,null);
  assert.equal(scaleFoodItem(food,0.25).calories,135);
  const drink = packagedFood(code,{...product, product_quantity_unit:'ml',
    nutriments:{'energy-kj_100g':418.4, proteins_100g:0, carbohydrates_100g:25, fat_100g:0}});
  assert.equal(drink?.servingLabel,'100 ml');
  assert.equal(drink?.calories,100);
});
