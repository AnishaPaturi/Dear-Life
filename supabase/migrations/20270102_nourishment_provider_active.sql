-- Additive provider correction for the first-party Nourishment module.
-- Keeps the legacy kitty_bites integration ID for historical rows and sync compatibility.

update public.integration_providers
set
  name = 'Nourishment',
  description = 'Food logs, hydration, fasting, recipes, groceries and mindful nourishment check-ins.',
  category = 'nutrition',
  availability = 'active',
  updated_at = now()
where id = 'kitty_bites';
