# Rig data (for the Supabase `rig_tiers` table)

Source: [Outlast Wiki: Rigs](https://outlast.fandom.com/wiki/Rigs), read on Dec 13, 2026. Reference only: the game reads `supabase/seed/rigs.sql`.

Values are **cumulative**: each tier includes every upgrade bought before it. Every rig unlocks at level 2 and every upgrade costs 2 vouchers. The Knife (Imposter rig) is left out for now.

- **cooldown_s**: seconds before the rig can be used again
- **uses**: uses before the cooldown starts
- **range_m**: effect range in metres

---

## Stun

| tier | upgrade | cooldown_s | uses | range_m |
| --- | --- | --- | --- | --- |
| 1 | Activate | 200 | 1 | 3 |
| 2 | Expanded Radius | 200 | 1 | 6 |
| 3 | Disarm | 200 | 1 | 6 |
| 4 | Extended Duration | 200 | 1 | 6 |
| 5 | Restore | 200 | 1 | 6 |
| 6 | Electric Boost | 200 | 1 | 6 |
| 7 | Decreased Cooldown | 170 | 1 | 6 |
| 8 | Prepared | 170 | 1 | 6 |

## Blind

Two ranges: **trigger range** (how close an enemy must get) and **smoke range** (size of the smoke cloud).

| tier | upgrade | cooldown_s | uses | trigger_range_m | smoke_range_m |
| --- | --- | --- | --- | --- | --- |
| 1 | Activate | 180 | 1 | 1.5 | 2.25 |
| 2 | Expanded Radius | 180 | 1 | 1.5 | 4.25 |
| 3 | Deploy Technique | 180 | 1 | 1.5 | 4.25 |
| 4 | Extended Duration | 180 | 1 | 1.5 | 4.25 |
| 5 | Recharge | 180 | 2 | 1.5 | 4.25 |
| 6 | Frenzy | 180 | 2 | 1.5 | 4.25 |
| 7 | Decreased Cooldown | 144 | 2 | 1.5 | 4.25 |
| 8 | Prepared | 144 | 2 | 1.5 | 4.25 |

## Heal

| tier | upgrade | cooldown_s | uses | range_m |
| --- | --- | --- | --- | --- |
| 1 | Activate | 180 | 1 | 2 |
| 2 | Expanded Radius | 180 | 1 | 4 |
| 3 | Silent Help | 180 | 1 | 4 |
| 4 | Extended Duration | 180 | 1 | 4 |
| 5 | Detox | 180 | 1 | 4 |
| 6 | Poison | 180 | 1 | 4 |
| 7 | Decreased Cooldown | 144 | 1 | 4 |
| 8 | Prepared | 144 | 1 | 4 |

## X-Ray

X-Ray is a **toggle**: a charge drains while it's on and refills while it's off. Here **cooldown_s** holds its **total charge** (seconds of X-Ray it can run), and **uses** is 1.

| tier | upgrade | cooldown_s | uses | range_m |
| --- | --- | --- | --- | --- |
| 1 | Activate | 10 | 1 | 15 |
| 2 | Ping Through | 10 | 1 | 15 |
| 3 | Recon | 10 | 1 | 15 |
| 4 | Electromagnetic Field | 10 | 1 | 15 |
| 5 | Increased Capacity | 20 | 1 | 15 |
| 6 | Battery Transfer | 20 | 1 | 15 |
| 7 | Faster Recharge | 20 | 1 | 15 |
| 8 | Prepared | 20 | 1 | 15 |

## Barricade

Range is set to **0 m**, as it's placed directly on a doorway, gate, window or pathway. **uses** = barricades carried. The cooldown column shows `cooldown, install time` in seconds. The cooldown only starts once every barricade is placed (3 s if installation is interrupted).

| tier | upgrade | cooldown_s, install_time_s | uses | range_m |
| --- | --- | --- | --- | --- |
| 1 | Activate | 90, 3.5 | 2 | 0 |
| 2 | Decreased Cooldown | 72, 3.5 | 2 | 0 |
| 3 | Increased Resistance | 72, 3.5 | 2 | 0 |
| 4 | Quick Installation | 72, 2.5 | 2 | 0 |
| 5 | Incoming Warning | 72, 2.5 | 2 | 0 |
| 6 | Breach & Rush | 72, 2.5 | 2 | 0 |
| 7 | Extra Barricade | 72, 2.5 | 3 | 0 |
| 8 | Prepared | 72, 2.5 | 3 | 0 |

## Jammer

The Jammer's cooldown depends on what you hack. **cooldown_s** here is the **start cooldown**. The real cooldown depends on the target, e.g. 60 s for a TV or 120 s for a secret door at tier 1.

| tier | upgrade | cooldown_s | uses | range_m |
| --- | --- | --- | --- | --- |
| 1 | Activate | 90 | 1 | 2 |
| 2 | Pacemaker | 90 | 1 | 2 |
| 3 | Decreased Cooldown | 45 | 1 | 2 |
| 4 | Improved Jammer | 45 | 1 | 2 |
| 5 | Long Distance | 45 | 1 | 8 |
| 6 | Rewire | 45 | 1 | 8 |
| 7 | Corrupt Enemies | 45 | 1 | 8 |
| 8 | Prepared | 45 | 1 | 8 |

---

## Things to decide before building the table

- **One table or extra columns?** Blind has two ranges and Barricade has an install time. Either add nullable columns (`trigger_range_m`, `smoke_range_m`, `install_time_s`) or store them in one text column like Barricade's `90, 3.5`.
- **Jammer:** the start cooldown stands in for a single number; the real cooldown depends on the target.
- **Stun tier 5 / Blind tier 5:** conditional effects (cooldown halved on a miss, one re-arm) aren't stored in the table. Decide whether the game should treat them as different values.
