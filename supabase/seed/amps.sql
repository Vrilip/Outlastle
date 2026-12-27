-- Amps. Run after schema.sql.
-- Re-runnable: existing rows are updated in place, so ids never change.
-- Source: Outlast Wiki, Amps page (read 2026-12-16).
-- Includes the 6 Imposter Gadgets, the Imposters' version of Amps in Invasion.
--
-- id                  lowercase slug (a-z, 0-9 and -), e.g. 'example-amp'. Never change it once added.
-- name                unique
-- category            Tool, Skill or Medicine: the loadout slot the Amp goes in.
--                     Gadget for the Imposter Gadgets
-- unlock_level        the level the wiki lists for the Amp (10 to 50)
-- has_invasion_effect true or false (no quotes): does the wiki give it an INVASION effect?
--                     Always true for Gadgets, which only exist in Invasion
-- effect_type         what the Amp helps with. The wiki doesn't group Amps this way; these are our own:
--                       Stealth     being heard or seen less
--                       Throwables  better or extra bricks and bottles
--                       Access      getting through doors, locks and door traps
--                       Recharge    night vision battery or Rig cooldown
--                       Items       more room, or an extra starting item
--                       Speed       stamina and movement speed
--                       Healing     health or sanity
--                       Survival    avoiding death, escaping a grab or reviving
--                     Only Gadgets use these:
--                       Disruption  disabling a Reagent's Rig
--                       Trap        holding a Reagent in place
--                       Detection   finding Reagents
--                       Lure        drawing an Ex-Pop to a spot
-- Rows are separated by commas; the last row has no comma after it.

insert into public.amps (id, name, category, unlock_level, has_invasion_effect, effect_type) values
  -- Tool
  ('slippers',          'Slippers',          'Tool',     10, true,  'Stealth'),
  ('cacophony',         'Cacophony',         'Tool',     10, true,  'Throwables'),
  ('noise-reduction',   'Noise Reduction',   'Tool',     10, true,  'Stealth'),
  ('battery-charger',   'Battery Charger',   'Tool',     25, false, 'Recharge'),
  ('lock-breaker',      'Lock Breaker',      'Tool',     25, false, 'Access'),
  ('recycle',           'Recycle',           'Tool',     25, false, 'Throwables'),
  ('key-master',        'Key Master',        'Tool',     40, false, 'Access'),
  ('backpack',          'Backpack',          'Tool',     40, false, 'Items'),
  ('short-circuit',     'Short Circuit',     'Tool',     40, false, 'Recharge'),

  -- Skill
  ('hide-and-breathe',  'Hide and Breathe',  'Skill',    15, false, 'Speed'),
  ('hide-and-heal',     'Hide and Heal',     'Skill',    15, false, 'Healing'),
  ('hide-and-restore',  'Hide and Restore',  'Skill',    15, false, 'Recharge'),
  ('quick-escape',      'Quick Escape',      'Skill',    30, false, 'Speed'),
  ('invisible',         'Invisible',         'Skill',    30, true,  'Stealth'),
  ('door-trap-breaker', 'Door Trap Breaker', 'Skill',    30, false, 'Access'),
  ('smash',             'Smash',             'Skill',    45, false, 'Access'),
  ('strong-arm',        'Strong Arm',        'Skill',    45, true,  'Throwables'),
  ('evasive-maneuver',  'Evasive Maneuver',  'Skill',    45, true,  'Survival'),

  -- Medicine
  ('double-doses',      'Double Doses',      'Medicine', 20, false, 'Survival'),
  ('antitoxin',         'Antitoxin',         'Medicine', 20, false, 'Healing'),
  ('surplus',           'Surplus',           'Medicine', 20, false, 'Items'),
  ('last-chance',       'Last Chance',       'Medicine', 35, true,  'Survival'),
  ('incognito',         'Incognito',         'Medicine', 35, false, 'Speed'),
  ('good-job',          'Good Job',          'Medicine', 35, false, 'Healing'),
  ('boosted',           'Boosted',           'Medicine', 50, false, 'Items'),
  ('self-revive',       'Self Revive',       'Medicine', 50, true,  'Survival'),
  ('bandage-expert',    'Bandage Expert',    'Medicine', 50, false, 'Healing'),

  -- Imposter Gadgets
  ('mimic',             'Mimic',             'Gadget',   30, true,  'Stealth'),
  ('stim',              'Stim',              'Gadget',   30, true,  'Speed'),
  ('neuroshock',        'Neuroshock',        'Gadget',   30, true,  'Disruption'),
  ('steel-trap',        'Steel Trap',        'Gadget',   30, true,  'Trap'),
  ('motion-sensor',     'Motion Sensor',     'Gadget',   30, true,  'Detection'),
  ('ex-pop-bait',       'Ex-Pop Bait',       'Gadget',   30, true,  'Lure')
on conflict (id) do update set
  name                = excluded.name,
  category            = excluded.category,
  unlock_level        = excluded.unlock_level,
  has_invasion_effect = excluded.has_invasion_effect,
  effect_type         = excluded.effect_type;

-- On a brand-new database, count these rows as launch items, or the first cycle would be
-- empty and there would be no daily answer. Does nothing once the table has launch items,
-- so it never backdates an item added later.
update public.amps set added_on = '2026-12-13'
where not exists (select from public.amps where added_on <= '2026-12-13');
