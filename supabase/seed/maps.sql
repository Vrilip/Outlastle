-- Trials maps: every Trial and MK-Challenge. Run after schema.sql.
-- Re-runnable: existing rows are updated in place, so ids never change.
-- Source: Outlast Wiki, Category:Trial_Environments, each environment and each trial's page (read 2026-12-16).
--
-- id             lowercase slug (a-z, 0-9 and -), e.g. 'kill-the-snitch'. Never change it once added.
-- name           unique
-- environment    text, required
-- prime_asset    the environment's Prime Asset, spelled like in characters.sql.
--                'All' or 'Multiple' where the wiki says so; null if there is none
-- objectives     how many objectives the wiki lists for the trial. Objectives marked
--                'Introductory difficulty' and sub-objectives aren't counted.
--                If the trial has no objective list: the number of rows in its Hints table
-- release_season 'Season 0' (closed beta and early access, October 2022 to February 2024), 'Full Release' (March 2024 on) or 'Season N'.
--                'Season N.1' and 'Season N.2' are the first and second update after that season's launch to add trials
-- type           'TRIAL' or 'MK-CHALLENGE'
-- Rows are separated by commas; the last row has no comma after it.
--
-- Left out: Escape, 1960 (Waste Tunnel). It's no longer playable and the wiki lists no objectives for it.

insert into public.maps (id, name, environment, prime_asset, objectives, release_season, type) values
  -- Mansion
  ('introduction',               'Introduction',               'Mansion', 'All', 4, 'Season 0', 'TRIAL'),
  ('farewell',                   'Farewell',                   'Mansion', 'All', 4, 'Season 0', 'TRIAL'),

  -- Police Station
  ('kill-the-snitch',            'Kill the Snitch',            'Police Station', 'Leland Coyle', 13, 'Season 0', 'TRIAL'),
  ('cancel-the-autopsy',         'Cancel the Autopsy',         'Police Station', 'Leland Coyle', 4, 'Season 0', 'MK-CHALLENGE'),
  ('sabotage-the-lockdown',      'Sabotage the Lockdown',      'Police Station', 'Leland Coyle', 4, 'Season 0', 'MK-CHALLENGE'),
  ('release-the-prisoners',      'Release the Prisoners',      'Police Station', 'Leland Coyle', 4, 'Season 0', 'MK-CHALLENGE'),
  ('teach-the-police-officer',   'Teach the Police Officer',   'Police Station', 'Leland Coyle', 4, 'Season 1', 'MK-CHALLENGE'),
  ('eliminate-the-past',         'Eliminate the Past',         'Police Station', 'Leland Coyle', 3, 'Season 1.2', 'MK-CHALLENGE'),
  ('seize-the-narcotics',        'Seize the Narcotics',        'Police Station', 'Leland Coyle', 5, 'Season 5', 'MK-CHALLENGE'),

  -- Orphanage
  ('cleanse-the-orphans',        'Cleanse the Orphans',        'Orphanage', 'Mother Gooseberry', 14, 'Season 0', 'TRIAL'),
  ('feed-the-children',          'Feed the Children',          'Orphanage', 'Mother Gooseberry', 6, 'Season 0', 'MK-CHALLENGE'),
  ('foster-the-orphans',         'Foster the Orphans',         'Orphanage', 'Mother Gooseberry', 5, 'Season 0', 'MK-CHALLENGE'),
  ('gather-the-children-of-god', 'Gather the Children of God', 'Orphanage', 'Mother Gooseberry', 4, 'Season 0', 'MK-CHALLENGE'),
  ('reunite-the-family',         'Reunite the Family',         'Orphanage', 'Mother Gooseberry', 4, 'Season 2', 'MK-CHALLENGE'),
  ('compel-the-children',        'Compel the Children',        'Orphanage', 'Mother Gooseberry', 5, 'Season 7.2', 'MK-CHALLENGE'),

  -- Fun Park
  ('grind-the-bad-apples',       'Grind the Bad Apples',       'Fun Park', 'Mother Gooseberry', 11, 'Season 0', 'TRIAL'),
  ('punish-the-miscreants',      'Punish the Miscreants',      'Fun Park', 'Mother Gooseberry', 4, 'Season 0', 'MK-CHALLENGE'),
  ('open-the-gates',             'Open the Gates',             'Fun Park', 'Mother Gooseberry', 4, 'Season 0', 'MK-CHALLENGE'),
  ('drill-the-futterman',        'Drill the Futterman',        'Fun Park', 'Mother Gooseberry', 4, 'Season 0', 'MK-CHALLENGE'),
  ('deface-the-futtermans',      'Deface the Futtermans',      'Fun Park', 'Mother Gooseberry', 2, 'Season 2', 'MK-CHALLENGE'),
  ('redeem-your-freedom',        'Redeem your Freedom',        'Fun Park', 'Mother Gooseberry', 4, 'Season 3.1', 'MK-CHALLENGE'),
  ('beguile-the-children',       'Beguile the Children',       'Fun Park', 'Mother Gooseberry', 4, 'Season 4.2', 'MK-CHALLENGE'),
  ('win-the-truth',              'Win the Truth',              'Fun Park', 'Mother Gooseberry', 5, 'Season 6.1', 'MK-CHALLENGE'),

  -- Courthouse
  ('vindicate-the-guilty',       'Vindicate the Guilty',       'Courthouse', 'Leland Coyle', 14, 'Season 0', 'TRIAL'),
  ('escape-the-courthouse',      'Escape the Courthouse',      'Courthouse', 'Leland Coyle', 4, 'Season 0', 'MK-CHALLENGE'),
  ('destroy-the-evidence',       'Destroy the Evidence',       'Courthouse', 'Leland Coyle', 4, 'Season 0', 'MK-CHALLENGE'),
  ('tilt-the-scales-of-justice', 'Tilt the Scales of Justice', 'Courthouse', 'Leland Coyle', 5, 'Full Release', 'MK-CHALLENGE'),
  ('fuel-the-release',           'Fuel the Release',           'Courthouse', 'Leland Coyle', 4, 'Season 1', 'MK-CHALLENGE'),
  ('sentence-the-prosecuted',    'Sentence the Prosecuted',    'Courthouse', 'Leland Coyle', 5, 'Season 4', 'MK-CHALLENGE'),
  ('bribe-the-judges',           'Bribe the Judges',           'Courthouse', 'Leland Coyle', 5, 'Season 7', 'MK-CHALLENGE'),

  -- Toy Factory
  ('pervert-the-futterman',      'Pervert the Futterman',      'Toy Factory', 'Mother Gooseberry', 11, 'Full Release', 'TRIAL'),
  ('crush-the-sex-toys',         'Crush the Sex Toys',         'Toy Factory', 'Mother Gooseberry', 4, 'Full Release', 'MK-CHALLENGE'),
  ('incinerate-the-sex-toys',    'Incinerate the Sex Toys',    'Toy Factory', 'Mother Gooseberry', 4, 'Full Release', 'MK-CHALLENGE'),
  ('shutdown-the-factory',       'Shutdown the Factory',       'Toy Factory', 'Mother Gooseberry', 4, 'Full Release', 'MK-CHALLENGE'),
  ('fumigate-the-factory',       'Fumigate the Factory',       'Toy Factory', 'Mother Gooseberry', 5, 'Season 3.1', 'MK-CHALLENGE'),
  ('flatten-the-foreman',        'Flatten the Foreman',        'Toy Factory', 'Mother Gooseberry', 4, 'Season 5.1', 'MK-CHALLENGE'),
  ('sanitize-the-factory',       'Sanitize the Factory',       'Toy Factory', 'Mother Gooseberry', 5, 'Season 7.2', 'MK-CHALLENGE'),

  -- The Docks
  ('poison-the-medicine',        'Poison the Medicine',        'The Docks', 'Franco Barbi', 13, 'Season 1', 'TRIAL'),
  ('empty-the-vault',            'Empty the Vault',            'The Docks', 'Franco Barbi', 7, 'Season 1.1', 'MK-CHALLENGE'),
  ('poison-the-cattle',          'Poison the Cattle',          'The Docks', 'Franco Barbi', 4, 'Season 1.1', 'MK-CHALLENGE'),
  ('stash-the-contraband',       'Stash the Contraband',       'The Docks', 'Franco Barbi', 4, 'Season 2.1', 'MK-CHALLENGE'),
  ('cook-the-informant',         'Cook the Informant',         'The Docks', 'Franco Barbi', 5, 'Season 3', 'MK-CHALLENGE'),

  -- Downtown
  ('pleasure-the-prosecutor',    'Pleasure the Prosecutor',    'Downtown', 'Franco Barbi', 9, 'Season 2', 'TRIAL'),
  ('kidnap-the-mistress',        'Kidnap the Mistress',        'Downtown', 'Franco Barbi', 6, 'Season 2.1', 'MK-CHALLENGE'),
  ('spread-the-disease',         'Spread the Disease',         'Downtown', 'Franco Barbi', 4, 'Season 3', 'MK-CHALLENGE'),
  ('traffick-the-product',       'Traffick the Product',       'Downtown', 'Franco Barbi', 5, 'Season 4.1', 'MK-CHALLENGE'),

  -- The Suburbs
  ('liquidate-the-union',        'Liquidate the Union',        'The Suburbs', 'Franco Barbi', 9, 'Season 3', 'TRIAL'),
  ('get-out-the-vote',           'Get Out the Vote',           'The Suburbs', 'Franco Barbi', 4, 'Season 4', 'MK-CHALLENGE'),
  ('disrupt-the-neighborhood',   'Disrupt the Neighborhood',   'The Suburbs', 'Franco Barbi', 4, 'Season 4.1', 'MK-CHALLENGE'),
  ('eliminate-the-legacy',       'Eliminate the Legacy',       'The Suburbs', 'Franco Barbi', 2, 'Season 5.1', 'MK-CHALLENGE'),

  -- Shopping Mall
  ('kill-the-politician',        'Kill the Politician',        'Shopping Mall', 'Otto and Arora Kress', 12, 'Season 4', 'TRIAL'),
  ('investigate-the-minotaur',   'Investigate the Minotaur',   'Shopping Mall', 'Otto and Arora Kress', 5, 'Season 4.2', 'MK-CHALLENGE'),
  ('fabricate-the-scandal',      'Fabricate the Scandal',      'Shopping Mall', 'Otto and Arora Kress', 4, 'Season 5', 'MK-CHALLENGE'),
  ('fund-the-campaign',          'Fund the Campaign',          'Shopping Mall', 'Otto and Arora Kress', 4, 'Season 7.1', 'MK-CHALLENGE'),

  -- Resort
  ('despoil-the-auction',        'Despoil the Auction',        'Resort', 'Liliya Bogomolova', 9, 'Season 5', 'TRIAL'),
  ('solve-the-murder',           'Solve the Murder',           'Resort', 'Liliya Bogomolova', 2, 'Season 6', 'MK-CHALLENGE'),
  ('incinerate-the-relic',       'Incinerate the Relic',       'Resort', 'Liliya Bogomolova', 6, 'Season 6.1', 'MK-CHALLENGE'),
  ('escape-the-beloved',         'Escape the Beloved',         'Resort', 'Liliya Bogomolova', 3, 'Season 8', 'MK-CHALLENGE'),

  -- Television Studio
  ('silence-the-idol',           'Silence the Idol',           'Television Studio', 'Otto and Arora Kress', 24, 'Season 6', 'TRIAL'),
  ('cancel-the-broadcast',       'Cancel the Broadcast',       'Television Studio', 'Otto and Arora Kress', 5, 'Season 7', 'MK-CHALLENGE'),
  ('change-the-program',         'Change the Program',         'Television Studio', 'Otto and Arora Kress', 5, 'Season 7.1', 'MK-CHALLENGE'),

  -- Prison Farm
  ('locksock-the-warden',        'Locksock the Warden',        'Prison Farm', 'Leland Coyle', 8, 'Season 7', 'TRIAL'),
  ('exfiltrate-the-prison',      'Exfiltrate the Prison',      'Prison Farm', 'Leland Coyle', 3, 'Season 8', 'MK-CHALLENGE'),

  -- Bunker Laboratory
  ('defile-the-blood-bag',       'Defile the Blood Bag',       'Bunker Laboratory', 'Prescott Whitehorn and Clyde Perry', 10, 'Season 8', 'TRIAL'),

  -- Waste Tunnel
  ('escape-the-lies',            'Escape the Lies',            'Waste Tunnel', 'All', 5, 'Season 6', 'MK-CHALLENGE'),

  -- Sinyala Facility
  ('escape-1961',                'Escape, 1961',               'Sinyala Facility', 'Multiple', 8, 'Season 7.2', 'TRIAL')
on conflict (id) do update set
  name           = excluded.name,
  environment    = excluded.environment,
  prime_asset    = excluded.prime_asset,
  objectives     = excluded.objectives,
  release_season = excluded.release_season,
  type           = excluded.type;

-- On a brand-new database, count these rows as launch items, or the first cycle would be
-- empty and there would be no daily answer. Does nothing once the table has launch items,
-- so it never backdates an item added later.
update public.maps set added_on = '2026-12-13'
where not exists (select from public.maps where added_on <= '2026-12-13');
