# Combat Mechanics

Source: [Polytopia Fandom — Combat](https://polytopia.fandom.com/wiki/Combat)

This document summarizes the main combat article only. It describes the rules as written on that page and is intended as a reference for implementing game mechanics and damage calculations.

## Basic combat

Combat occurs when two enemy units attack each other.

Each unit has two damage stats:

- **Attack:** determines how much damage the unit deals when it attacks.
- **Defence:** determines how much retaliation damage it deals.

The attack and defence stats are not the final damage values. The final amount of damage is usually larger than either stat. For example, a full-health Warrior has both attack 2 and defence 2, but it can deal 5 or more damage with an attack.

The defender's defence stat also affects how much damage the defending unit takes. The attacker's defence stat and the defending unit's attack stat are irrelevant to the direct attack and retaliation formulas.

For example, a Rider with defence 1 takes much more damage from the same attack than a Defender with defence 3.

### Damage from reduced health

Damaged units are weaker in all respects:

- They deal less offensive damage.
- They deal less defensive/retaliation damage.
- They receive more damage when attacked.

This follows from their current HP being used as a proportion of their maximum HP in the damage formulas below.

### Movement after a kill

If a melee unit, such as a Warrior, kills an adjacent enemy unit, it takes the killed unit's tile, subject to terrain movement restrictions.

This movement can place the melee unit on a friendly port, where it can be carried by a Raft.

Ranged units, such as Archers, do not move after a kill, including when they kill at melee range.

## Battle preview

The battle preview shows the result of an attack.

- On mobile, hold an enemy unit within range to see how much damage will be dealt to each unit.
- On Steam, hover over an enemy unit within range.
- A "sweating" indicator is described as showing that the enemy unit will be killed by the attack.
- A black-and-red ring indicates that the attacking unit will die from retaliation.

The article says only that the battle preview shows predicted damage to both units; it does not provide a separate preview damage formula.

## Defence bonuses

A defending unit on certain tiles receives a defence bonus. The bonus is the same class of bonus for:

- Forest: unlocked by Archery.
- Mountain: unlocked by Climbing.
- Shallow water: unlocked by Aquatism.
- Ocean/deep water: unlocked by Aquatism.

The standard terrain bonus is represented as `1.5` in the damage formula.

Cities without a city wall provide a defence bonus to friendly units, but **do not** provide it to invading units besieging the city. The same standard bonus of `1.5` applies. Uncaptured villages do not provide a city defence bonus.

A city wall provides a stronger defence bonus of `4`.

The article states that cities only provide a defence bonus, with or without a wall, to units with the Fortify skill. A unit that does not have Fortify, such as a Giant, does not receive the city bonus. It may still receive a terrain bonus on a tile that provides one.

The UI indicators described on the article are:

- One shield around the unit's HP: a standard defence bonus.
- Two shields around the unit's HP: a city wall bonus.

A unit with a defence bonus:

- receives less damage from attacks; and
- deals more retaliation damage.

In the formula, `defenceBonus` is applied to `defenceForce`, not directly to `attackResult`.

### Poison interaction with defence bonuses

The article says that, when a unit is poisoned, the corresponding `defenceBonus` values are `0.5`, `0.7`, and `2`, respectively, and that poison reduces defence by 50% but does not prevent the unit from receiving a defence bonus.

The calculator uses `1.5 * 0.5 = 0.75` for a poisoned standard defence bonus. The article's literal value is `0.7`; this discrepancy has not been verified against the game.

Likewise, according to the stated pattern:

- no bonus: `1.0 * 0.5 = 0.5`;
- standard bonus: `1.5 * 0.5 = 0.75`; and
- city wall: `4.0 * 0.5 = 2.0`.

The page does not describe separate poison interactions for Forest, Mountain, Ocean, or city tiles; it states the general defence-bonus multiplication rule.

## Healing

A damaged unit can recover instead of moving and/or attacking on a turn.

- Friendly territory: heal up to 4 HP.
- Neutral territory: heal up to 2 HP.
- Enemy territory: heal up to 2 HP.

Healing cannot raise a unit above its maximum HP.

The Mind Bender can heal all adjacent friendly units by 4 HP instead of moving, attacking, and/or healing itself on a turn, if at least one damaged nearby unit exists.

## Damage formula

The article defines the following variables:

- `attackResult`: damage dealt by the attacker.
- `defenceResult`: amount of retaliation damage dealt by the defender.
- `defenceBonus`: a multiplier applied to the defender's defence force.

The multiplier values are:

- `1` with no defence bonus.
- `1.5` for the standard Forest, Mountain, Ocean, or city bonus.
- `4` for a city wall.

The formulas as written are:

```text
attackForce = attacker.attack * (attacker.health / attacker.maxHealth)
defenseForce = defender.defense * (defender.health / defender.maxHealth) * defenseBonus
totalDamage = attackForce + defenseForce
attackResult = round((attackForce / totalDamage) * attacker.attack * 4.5)
defenseResult = round((defenseForce / totalDamage) * defender.defense * 4.5)
```

Terminology in the formula uses `defenseForce`/`defenseResult`, while the rest of the article uses the British spelling "defence".

Rounding is to the nearest whole number.

The formula is a health-weighted calculation:

1. Attack force uses the attacker's attack stat multiplied by its current HP proportion.
2. Defence force uses the defender's defence stat multiplied by its current HP proportion and then the defence bonus.
3. Both forces are added to determine total damage.
4. The attacker's and defender's shares of the total determine their outgoing damage, each multiplied by the relevant base stat and `4.5`, then rounded.

`defenceBonus` affects `defenceForce`, not `defenceResult` directly. The article explicitly warns that a 2-defence unit with a `1.5` defence bonus takes the same incoming damage as a 3-defence unit with no defence bonus. Its retaliation does not equal the retaliation of a 3-attack unit attacking a 2-defence unit without a bonus.

Retaliation uses the same attack force, defence force and total as the incoming damage calculation. It uses the defender's defence stat and defence bonus, not the defender's attack stat or the attacker's defence stat. No retaliation occurs in the circumstances listed below.

## Splash damage and explosions

Splash and explosion damage are calculated individually.

To calculate them:

```text
attackForce = attacker.attack * (attacker.health / attacker.maxHealth)
defenseForce = defender.defense * (defender.health / defender.maxHealth) * defenseBonus
totalDamage = attackForce + defenseForce
attackResult = round((attackForce / totalDamage) * attacker.attack * 4.5)
attackSplash = attackResult / 2
```

Splash/explosion damage equals the normal `attackResult` divided by 2, **without rounding**.

If `attackResult` is odd, the splash damage is a half value (for example, `n.5`). The article says this results in receiving units having half-HP values, and describes it as a presumed bug:

- The map display rounds an `n.5` HP value up.
- The unit information box rounds an `n.5` HP value down.
- This can make a unit appear to have 0 HP in the information box.

### Calculator behaviour

The calculator deliberately uses whole HP after each attack: it rounds half damage down, so 10 HP minus 3.5 damage becomes 7 HP. Subsequent attacks use that whole HP. This is a simplification chosen for the calculator and differs from the article's description of half HP.

Exida's splash applies poison without dealing damage, and a unit using Explode is destroyed. Attackers with the Poison skill automatically poison the defender, as does a Doomux explosion; this affects defence in subsequent attacks. In the calculator, WALL and the standard defence bonus are mutually exclusive.

The calculator halves the active defence multiplier when poisoned, including WALL and standard defence bonuses.

### Freezing in the calculator

The defender can be marked as frozen initially. An Ice Archer attack freezes a surviving defender and prevents retaliation on that attack. A frozen defender does not retaliate against subsequent attacks, but its defence and damage taken are unchanged. Freeze persists for the rest of the simulated sequence. Movement-based freezing is not simulated.

### Tentacles in the calculator

The Jelly's Tentacles damage is modeled at full attack damage, not half damage. When selected for an attacker, it represents the Jelly moving next to an enemy and damaging that target without retaliation. When a Jelly is defending, it damages an adjacent melee attacker before the attack; a ranged attacker does not trigger Tentacles. If the pre-attack damage defeats the attacker, its attack does not occur. The calculator models one target at a time, so each adjacent enemy must be calculated separately.

### Stomp in the calculator

Stomp is an attacker-only movement option. When enabled, it deals half the normal attack result, rounded down, matching the calculator's Splash damage.

## Retaliation and vision/range

No retaliation occurs when any one of these conditions applies:

- The attacker kills the unit being attacked.
- The attacking unit cannot be reached or seen by the defending unit:
  - the attacker is outside the defender's range; or
  - the attacker is hidden by fog/terrain.
- The defender would deal 0 retaliation damage.
- The defender has the Stiff skill.
- The defender defends from a unit with Surprise.

The article also gives these vision rules:

- Mountains provide extra sight: a two-tile radius instead of the normal one-tile radius.
- Units with the Scout skill can see two tiles in every direction.

## Swarm

The Shaman, unique to the Cymanti tribe, can swarm friendly units.

A swarmed unit receives `+1` movement.

The effect lasts until the boosted unit is attacked.

## Poison

Poison is applied by Cymanti units and buildings.

Poison has these effects:

- Reduces defence by 50%, as described above.
- Does not prevent the unit from receiving any defence bonus.
- Reduces movement by 1, but cannot reduce movement to 0.
- Prevents the unit from being healed.
- When the poisoned unit dies, it causes the unit to drop spores anywhere except occupied resources, such as a crop with a Farm or metal with a Mine.
- In water, a poisoned unit also leaves Algae upon death.

Poison can be removed by:

- self-healing;
- a Mind Bender; or
- a Mycelium.

When poison is removed through one of those methods, the poison is removed but the unit receives no health back.

The article footnote also states:

- Poison does not affect Glide.
- Roads cost 0.5 movement when moving from another Roads tile.
- Consequently, a poisoned Warrior can still move 2 tiles on Roads.
- A poisoned Rider moves 2 fewer tiles there.
