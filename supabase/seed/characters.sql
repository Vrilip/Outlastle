-- Characters. Run after schema.sql.
-- Re-runnable: existing rows are updated in place, so ids never change.
-- Source: Outlast Wiki, Category:Characters and each character's infobox (read 2026-12-13).
--
-- id          lowercase slug, e.g. 'example-character'. Never change it once added.
-- game_origin one of: 'Outlast', 'Outlast: Whistleblower', 'Outlast 2', 'The Outlast Trials'
--             The first of these four games the wiki lists for the character.
--             Comics and The Murkoff Collections don't count.
-- affiliation a list, even with one group: '{"Ex-Pop"}' or '{"Ex-Pop", "Murkoff"}'
-- career      a list, even with one career: '{"Reagent"}' or '{"Reagent", "Doctor"}'
--             For both lists: all the same → correct, at least one shared → partial.
-- Case doesn't matter when comparing ('Murkoff' matches 'murkoff'),
-- but spell affiliation, gender and careers the same way in every row so the tiles read alike.
-- Rows are separated by commas; only the last line of the statement ends with ;
--
-- Spellings used:
--   affiliation  every group the wiki infobox lists, former ones included; people are left out.
--                Murkoff, Variants, Ex-Pop, Reagents, Testament of the New Ezekiel,
--                Heretics, Scalled, St. Sybil High School, Independent (no group);
--                one-off groups as the wiki names them (CIA, VIRALeaks, Victims, ...)
--   gender       Male, Female, Varies (groups and the Reagents), None (the Walrider)
--   career       Patient = Mount Massive patient; Ex-Pop ranks as the wiki names them
--                (General Ex-Pop, Heavy Ex-Pop, Specialist Ex-Pop, Prime Asset)

insert into public.characters (id, name, affiliation, game_origin, gender, career) values
  -- Outlast
  ('miles-upshur',       'Miles Upshur',       '{"Independent"}', 'Outlast', 'Male', '{"Journalist"}'),
  ('william-hope',       'William Hope',       '{"Murkoff"}',     'Outlast', 'Male', '{"Patient", "Test Subject"}'),
  ('rudolf-wernicke',    'Rudolf Wernicke',    '{"Murkoff"}',     'Outlast', 'Male', '{"Scientist", "Director"}'),
  ('richard-trager',     'Richard Trager',     '{"Murkoff"}',     'Outlast', 'Male', '{"Executive", "Patient"}'),
  ('stephenson',         'Stephenson',         '{"Murkoff"}',     'Outlast', 'Male', '{"Soldier"}'),
  ('the-walrider',       'The Walrider',       '{"Murkoff"}',     'Outlast', 'None', '{"Experiment"}'),
  ('chris-walker',       'Chris Walker',       '{"Murkoff", "Variants"}',    'Outlast', 'Male', '{"Military Police", "Security Guard", "Patient"}'),
  ('martin-archimbaud',  'Martin Archimbaud',  '{"Variants"}',    'Outlast', 'Male', '{"Patient", "Preacher"}'),
  ('the-twins',          'The Twins',          '{"Variants"}',    'Outlast', 'Male', '{"Patient"}'),

  -- Outlast: Whistleblower
  ('waylon-park',        'Waylon Park',        '{"Murkoff"}',     'Outlast: Whistleblower', 'Male', '{"Software Engineer"}'),
  ('jeremy-blaire',      'Jeremy Blaire',      '{"Murkoff"}',     'Outlast: Whistleblower', 'Male', '{"Executive"}'),
  ('andrew',             'Andrew',             '{"Murkoff"}',     'Outlast: Whistleblower', 'Male', '{"Scientist"}'),
  ('simon-peacock',      'Simon Peacock',      '{"Murkoff", "Reagents", "VIRALeaks"}',    'Outlast: Whistleblower', 'Male', '{"Murkoff Employee", "Test Subject", "Journalist"}'),
  ('eddie-gluskin',      'Eddie Gluskin',      '{"Variants"}',    'Outlast: Whistleblower', 'Male', '{"Patient", "Enforcer"}'),
  ('frank-manera',       'Frank Manera',       '{"Variants"}',    'Outlast: Whistleblower', 'Male', '{"Patient", "Cannibal"}'),
  ('dennis',             'Dennis',             '{"Variants"}',    'Outlast: Whistleblower', 'Male', '{"Patient"}'),

  -- Outlast 2
  ('nick-tremblay',      'Nick Tremblay',      '{"Scalled"}',     'Outlast 2', 'Male',   '{"Enforcer"}'),
  ('blake-langermann',   'Blake Langermann',   '{"Independent"}', 'Outlast 2', 'Male',   '{"Journalist", "Cameraman"}'),
  ('lynn-langermann',    'Lynn Langermann',    '{"Independent"}', 'Outlast 2', 'Female', '{"Journalist"}'),
  ('ethan',              'Ethan',              '{"Testament of the New Ezekiel"}', 'Outlast 2', 'Male',   '{"Villager"}'),
  ('sullivan-knoth',     'Sullivan Knoth',     '{"Reagents", "Testament of the New Ezekiel"}', 'Outlast 2', 'Male',   '{"Reagent", "Shoe Salesman", "Preacher"}'),
  ('marta',              'Marta',              '{"Testament of the New Ezekiel"}', 'Outlast 2', 'Female', '{"Enforcer"}'),
  ('laird-byron',        'Laird Byron',        '{"Scalled", "Testament of the New Ezekiel"}',     'Outlast 2', 'Male',   '{"Deacon"}'),
  ('val',                'Val',                '{"Heretics", "Testament of the New Ezekiel"}',    'Outlast 2', 'Female', '{"Heretic", "Leader"}'),
  ('josiah',             'Josiah',             '{"Heretics", "Testament of the New Ezekiel"}',    'Outlast 2', 'Male',   '{"Heretic"}'),
  ('mary',               'Mary',               '{"Heretics", "Testament of the New Ezekiel"}',    'Outlast 2', 'Female', '{"Heretic"}'),
  ('loutermilch',        'Loutermilch',        '{"St. Sybil High School"}', 'Outlast 2', 'Male',   '{"Teacher"}'),
  ('jessica-gray',       'Jessica Gray',       '{"St. Sybil High School"}', 'Outlast 2', 'Female', '{"Student"}'),

  -- The Outlast Trials: Murkoff
  ('a-bradley-avellanos',       'A. Bradley Avellanos',      '{"Murkoff"}', 'The Outlast Trials', 'Female', '{"Executive", "Supervisor"}'),
  ('hendrick-joliet-easterman', 'Hendrick Joliet Easterman', '{"Murkoff"}', 'The Outlast Trials', 'Male',   '{"Psychologist", "Director", "Patient"}'),
  ('skinner-man',               'Skinner Man',               '{"Murkoff"}', 'The Outlast Trials', 'Male',   '{"Thought Form"}'),

  -- The Outlast Trials: Reagents
  ('reagents',           'Reagents',           '{"Reagents"}',    'The Outlast Trials', 'Varies', '{"Reagent"}'),
  ('amelia-collier',     'Amelia Collier',     '{"Reagents"}',    'The Outlast Trials', 'Female', '{"Con Artist", "Reagent", "Resistance Leader"}'),
  ('cornelius-noakes',   'Cornelius Noakes',   '{"Reagents", "Murkoff"}',    'The Outlast Trials', 'Male',   '{"Engineer", "Receptionist", "Reagent"}'),
  ('dorris-ritter',      'Dorris Ritter',      '{"Reagents"}',    'The Outlast Trials', 'Female', '{"Reagent", "Amps Dealer"}'),
  ('emily-barlow',       'Emily Barlow',       '{"Reagents", "Murkoff"}',    'The Outlast Trials', 'Female', '{"Nurse", "Receptionist", "Reagent"}'),

  -- The Outlast Trials: Ex-Pop
  ('mother-gooseberry',  'Mother Gooseberry',  '{"Ex-Pop"}', 'The Outlast Trials', 'Female', '{"Dental Assistant", "TV Host", "Prime Asset"}'),
  ('leland-coyle',       'Leland Coyle',       '{"Ex-Pop", "US Marine Corps", "Ku Klux Klan", "Blackwell Police"}', 'The Outlast Trials', 'Male',   '{"Marine", "Police Officer", "Prime Asset"}'),
  ('franco-barbi',       'Franco Barbi',       '{"Ex-Pop", "Martino Crime Family"}', 'The Outlast Trials', 'Male',   '{"Gangster", "Prime Asset"}'),
  ('liliya-bogomolova',  'Liliya Bogomolova',  '{"Ex-Pop"}', 'The Outlast Trials', 'Female', '{"Priestess", "Patient", "Prime Asset"}'),
  ('clyde-perry',        'Clyde Perry',        '{"Ex-Pop", "Murkoff"}', 'The Outlast Trials', 'Male',   '{"Agent", "Director", "Prime Asset"}'),
  ('prescott-whitehorn', 'Prescott Whitehorn', '{"Ex-Pop", "Whitehorn Corp", "CIA", "Private Militia"}', 'The Outlast Trials', 'Male',   '{"CEO", "General", "Prime Asset"}'),
  ('henrietta-grubbs',   'Henrietta Grubbs',   '{"Ex-Pop", "Reagents"}', 'The Outlast Trials', 'Female', '{"Reagent", "Heavy Ex-Pop", "Specialist Ex-Pop"}'),
  ('grunts',             'Grunts',             '{"Ex-Pop"}', 'The Outlast Trials', 'Varies', '{"Civilian", "Patient", "General Ex-Pop"}'),
  ('big-grunts',         'Big Grunts',         '{"Ex-Pop"}', 'The Outlast Trials', 'Varies', '{"Test Subject", "Reagent", "Patient", "Heavy Ex-Pop"}'),
  ('imposters',          'Imposters',          '{"Ex-Pop"}', 'The Outlast Trials', 'Varies', '{"Civilian", "Patient", "General Ex-Pop", "Specialist Ex-Pop"}'),
  ('berserker',          'Berserker',          '{"Ex-Pop"}', 'The Outlast Trials', 'Male',   '{"Prisoner", "Test Subject", "Specialist Ex-Pop"}'),
  ('biter',              'Biter',              '{"Ex-Pop"}', 'The Outlast Trials', 'Varies', '{"Prisoner", "Specialist Ex-Pop"}'),
  ('pitcher',            'Pitcher',            '{"Ex-Pop"}', 'The Outlast Trials', 'Male',   '{"Soldier", "Specialist Ex-Pop"}'),
  ('pusher',             'Pusher',             '{"Ex-Pop", "Murkoff"}', 'The Outlast Trials', 'Male',   '{"Murkoff Employee", "Specialist Ex-Pop"}'),
  ('scapegoat',          'Scapegoat',          '{"Ex-Pop", "Reagents", "Victims"}', 'The Outlast Trials', 'Male',   '{"Reagent", "Specialist Ex-Pop"}'),
  ('night-hunter',       'Night Hunter',       '{"Ex-Pop"}', 'The Outlast Trials', 'Male',   '{"Soldier", "Test Subject", "Specialist Ex-Pop"}'),
  ('otto-and-arora-kress', 'Otto and Arora Kress', '{"Ex-Pop", "Murkoff", "Kress Chemical"}', 'The Outlast Trials', 'Varies', '{"Politician", "Chemist", "Executive", "Test Subject", "Prime Asset"}'),
  ('pouncer',            'Pouncer',            '{"Ex-Pop"}', 'The Outlast Trials', 'Female', '{"Patient", "Specialist Ex-Pop"}'),
  ('screamer',           'Screamer',           '{"Ex-Pop"}', 'The Outlast Trials', 'Male',   '{"Test Subject", "Specialist Ex-Pop"}')
on conflict (id) do update set
  name        = excluded.name,
  affiliation = excluded.affiliation,
  game_origin = excluded.game_origin,
  gender      = excluded.gender,
  career      = excluded.career;

-- On a brand-new database, count these rows as launch items, or the first cycle would be
-- empty and there would be no daily answer. Does nothing once the table has launch items,
-- so it never backdates an item added later.
update public.characters set added_on = '2026-12-13'
where not exists (select from public.characters where added_on <= '2026-12-13');
