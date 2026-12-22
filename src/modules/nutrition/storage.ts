// Legacy records have no owner. Never import them into a signed-in account implicitly.
export function nutritionKey(scope: string) {
  const base = 'dear_life_nutrition_v1';
  return scope === 'local-preview' ? base : base + ':' + scope;
}
