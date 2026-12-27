-- Rigs and their 8 upgrade tiers. Run after schema.sql.
-- Re-runnable: existing rows are updated in place, so ids never change.
-- Source: Outlast Wiki, Rigs page (read 2026-12-13). See RIGS_DATA.md.
-- Values are cumulative: each tier includes every upgrade bought before it.
-- cooldown_seconds and range_m are text: one number, or two as 'a, b'.
-- duration_seconds (read 2026-12-17) is how long the effect lasts: one number,
-- or 'Unlimited' (Barricade). Jammer has no duration, so it holds its hack speed instead
-- (most targets; a Secret Room door takes 6, then 5).
-- The Knife (Imposter rig) is left out for now.

insert into public.rigs (id, name) values
  ('stun-rig',      'Stun'),
  ('blind-rig',     'Blind'),
  ('heal-rig',      'Heal'),
  ('x-ray-rig',     'X-Ray'),
  ('barricade-rig', 'Barricade'),
  ('jammer-rig',    'Jammer')
on conflict (id) do update set name = excluded.name;

insert into public.rig_tiers
  (rig_id, tier, upgrade_name, cooldown_seconds, uses, range_m, duration_seconds)
values
  -- Stun
  ('stun-rig', 1, 'Activate',           '200', 1, '3', '5'),
  ('stun-rig', 2, 'Expanded Radius',    '200', 1, '6', '5'),
  ('stun-rig', 3, 'Disarm',             '200', 1, '6', '5'),
  ('stun-rig', 4, 'Extended Duration',  '200', 1, '6', '8'),
  ('stun-rig', 5, 'Restore',            '200', 1, '6', '8'),
  ('stun-rig', 6, 'Electric Boost',     '200', 1, '6', '8'),
  ('stun-rig', 7, 'Decreased Cooldown', '170', 1, '6', '8'),
  ('stun-rig', 8, 'Prepared',           '170', 1, '6', '8'),

  -- Blind: range_m is 'smoke range, trigger range'; from Recharge (tier 5) on,
  -- cooldown_seconds has a second value (30)
  ('blind-rig', 1, 'Activate',           '180', 1, '2.25, 1.5', '15'),
  ('blind-rig', 2, 'Expanded Radius',    '180', 1, '4.25, 1.5', '15'),
  ('blind-rig', 3, 'Deploy Technique',   '180', 1, '4.25, 1.5', '15'),
  ('blind-rig', 4, 'Extended Duration',  '180', 1, '4.25, 1.5', '20'),
  ('blind-rig', 5, 'Recharge',           '180, 30', 2, '4.25, 1.5', '20'),
  ('blind-rig', 6, 'Frenzy',             '180, 30', 2, '4.25, 1.5', '20'),
  ('blind-rig', 7, 'Decreased Cooldown', '144, 30', 2, '4.25, 1.5', '20'),
  ('blind-rig', 8, 'Prepared',           '144, 30', 2, '4.25, 1.5', '20'),

  -- Heal
  ('heal-rig', 1, 'Activate',           '180', 1, '2', '2'),
  ('heal-rig', 2, 'Expanded Radius',    '180', 1, '4', '2'),
  ('heal-rig', 3, 'Silent Help',        '180', 1, '4', '2'),
  ('heal-rig', 4, 'Extended Duration',  '180', 1, '4', '4'),
  ('heal-rig', 5, 'Detox',              '180', 1, '4', '4'),
  ('heal-rig', 6, 'Poison',             '180', 1, '4', '4'),
  ('heal-rig', 7, 'Decreased Cooldown', '144', 1, '4', '4'),
  ('heal-rig', 8, 'Prepared',           '144', 1, '4', '4'),

  -- X-Ray: a toggle, so cooldown_seconds holds its total charge, then a second value (8)
  ('x-ray-rig', 1, 'Activate',              '10, 8', 1, '15', '8'),
  ('x-ray-rig', 2, 'Ping Through',          '10, 8', 1, '15', '8'),
  ('x-ray-rig', 3, 'Recon',                 '10, 8', 1, '15', '8'),
  ('x-ray-rig', 4, 'Electromagnetic Field', '10, 8', 1, '15', '8'),
  ('x-ray-rig', 5, 'Increased Capacity',    '20, 8', 1, '15', '8'),
  ('x-ray-rig', 6, 'Battery Transfer',      '20, 8', 1, '15', '8'),
  ('x-ray-rig', 7, 'Faster Recharge',       '20, 8', 1, '15', '8'),
  ('x-ray-rig', 8, 'Prepared',              '20, 8', 1, '15', '8'),

  -- Barricade: cooldown_seconds is 'cooldown, install time'; placed directly on a
  -- doorway, so range 0; uses = barricades carried
  ('barricade-rig', 1, 'Activate',             '90, 3.5', 2, '0', 'Unlimited'),
  ('barricade-rig', 2, 'Decreased Cooldown',   '72, 3.5', 2, '0', 'Unlimited'),
  ('barricade-rig', 3, 'Increased Resistance', '72, 3.5', 2, '0', 'Unlimited'),
  ('barricade-rig', 4, 'Quick Installation',   '72, 2.5', 2, '0', 'Unlimited'),
  ('barricade-rig', 5, 'Incoming Warning',     '72, 2.5', 2, '0', 'Unlimited'),
  ('barricade-rig', 6, 'Breach & Rush',        '72, 2.5', 2, '0', 'Unlimited'),
  ('barricade-rig', 7, 'Extra Barricade',      '72, 2.5', 3, '0', 'Unlimited'),
  ('barricade-rig', 8, 'Prepared',             '72, 2.5', 3, '0', 'Unlimited'),

  -- Jammer: cooldown_seconds is the start cooldown; the real one depends on the target
  ('jammer-rig', 1, 'Activate',           '90', 1, '2', '4'),
  ('jammer-rig', 2, 'Pacemaker',          '90', 1, '2', '4'),
  ('jammer-rig', 3, 'Decreased Cooldown', '45', 1, '2', '4'),
  ('jammer-rig', 4, 'Improved Jammer',    '45', 1, '2', '2.5'),
  ('jammer-rig', 5, 'Long Distance',      '45', 1, '8', '2.5'),
  ('jammer-rig', 6, 'Rewire',             '45', 1, '8', '2.5'),
  ('jammer-rig', 7, 'Corrupt Enemies',    '45', 1, '8', '2.5'),
  ('jammer-rig', 8, 'Prepared',           '45', 1, '8', '2.5')
on conflict (rig_id, tier) do update set
  upgrade_name     = excluded.upgrade_name,
  cooldown_seconds = excluded.cooldown_seconds,
  uses             = excluded.uses,
  range_m          = excluded.range_m,
  duration_seconds = excluded.duration_seconds;

-- On a brand-new database, count these rows as launch items, or the first cycle would be
-- empty and there would be no daily answer. Does nothing once the table has launch items,
-- so it never backdates an item added later.
update public.rig_tiers set added_on = '2026-12-13'
where not exists (select from public.rig_tiers where added_on <= '2026-12-13');
