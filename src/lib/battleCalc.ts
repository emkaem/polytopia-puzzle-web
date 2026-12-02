import { UNIT_MAP } from '../data/units'

/**
 * Polytopia v116 damage formula — pure TypeScript, no React dependency.
 *
 * Formula reference (extracted from v116 "Splash Rework"):
 *   attackForce  = (currentHP / maxHP) × attackStat
 *   defenceForce = (currentHP / maxHP) × defenceStat × defMultiplier
 *   totalDamage  = attackForce + defenceForce
 *   defenderLoss = round((attackForce  / totalDamage) × attackStat  × 4.5)
 *   attackerLoss = round((defenceForce / totalDamage) × defenceStat × 4.5)
 *
 * Where round(x) = Math.round(x + 1e-10) to avoid floating-point drift.
 */

// ── Types ──────────────────────────────────────────────────────────────────

export interface DefenderBonuses {
  /** Behind a city wall — defMultiplier × 4.0 */
  wall: boolean
  /** Fortified in city or used Fortify — defMultiplier × 1.5 (requires fortify skill) */
  def: boolean
  /** Poisoned — halves the effective defence multiplier */
  poisoned: boolean
  /** Frozen — prevents retaliation without changing defence */
  frozen: boolean
}

export interface AttackerBonuses {
  /** Veteran — maxHP +5 */
  veteran: boolean
  /** Rammer, Scout, and Bomber maximum HP inherited from the land unit */
  waterUnitHp: 10 | 15 | 20
  /** Ranged mode — the defender deals no retaliation damage */
  ranged: boolean
  /** Splash attack — half damage, or poison only for Exida */
  splash: boolean
  /** Stomp movement attack — half damage */
  stomp: boolean
  /** Jelly movement attack — full damage and no retaliation */
  tentacles: boolean
  /** Explosion attack — half damage and the attacker is destroyed */
  explode: boolean
}

export interface DefenderConfig {
  unitId: string
  name: string
  currentHp: number
  maxHp: number
  attack: number
  defence: number
  bonuses: DefenderBonuses
}

export interface AttackerConfig {
  id: string
  unitId: string
  name: string
  currentHp: number
  maxHp: number
  attack: number
  defence: number
  bonuses: AttackerBonuses
}

export interface RoundResult {
  /** Damage dealt to the defender this round */
  dmgToDefender: number
  /** Damage taken by the attacker this round (retaliation) */
  dmgToAttacker: number
  /** Defender HP remaining after this round (clamped to ≥ 0) */
  defenderHpAfter: number
  /** Attacker HP remaining after this round (clamped to ≥ 0) */
  attackerHpAfter: number
  /** Whether this attack applied poison to the defender */
  poisonApplied: boolean
  /** Whether the defender was poisoned when this round began */
  defenderPoisonedBefore: boolean
  /** Whether this attack froze the surviving defender */
  freezeApplied: boolean
  /** Whether the defender was frozen when this round began */
  defenderFrozenBefore: boolean
  /** Reason retaliation was prevented, or null when retaliation occurred */
  retaliationReason: 'killed' | 'ranged' | 'stiff' | 'surprise' | 'frozen' | 'tentacles' | null
}

// ── Internal helpers ───────────────────────────────────────────────────────

/** Polytopia-safe rounding: avoids floating-point drift seen in the original. */
function polyRound(x: number): number {
  return Math.round(x + 1e-10)
}

function calcDamageForAttack(
  attackerCurrentHp: number,
  attackerMaxHp: number,
  attackerAttack: number,
  defenderCurrentHp: number,
  defenderMaxHp: number,
  defenderDefence: number,
  defenceMultiplier: number,
): { attackDamage: number; retaliationDamage: number } {
  const attackForce = (attackerCurrentHp / attackerMaxHp) * attackerAttack
  const defenceForce = (defenderCurrentHp / defenderMaxHp) * defenderDefence * defenceMultiplier
  const totalDamage = attackForce + defenceForce

  return {
    attackDamage: polyRound((attackForce / totalDamage) * attackerAttack * 4.5),
    retaliationDamage: polyRound((defenceForce / totalDamage) * defenderDefence * 4.5),
  }
}

// ── Exported formula functions ─────────────────────────────────────────────

/** Create an attacker with the default options for its unit; ranged units start in ranged mode. */
export function createAttackerConfig(unitId: string, id: string): AttackerConfig {
  const unit = UNIT_MAP[unitId] ?? UNIT_MAP['warrior']
  return {
    id,
    unitId: unit.id,
    name: unit.name,
    currentHp: unit.maxHealth,
    maxHp: unit.maxHealth,
    attack: unit.attack,
    defence: unit.defence,
    bonuses: {
      veteran: false,
      waterUnitHp: 10,
      ranged: unit.skills.includes('ranged'),
      splash: false,
      stomp: false,
      tentacles: false,
      explode: false,
    },
  }
}

/**
 * Calculate the effective defence multiplier for a unit.
 * WALL takes priority over DEF. POISON halves the active multiplier.
 */
export function calcDefMultiplier(bonuses: DefenderBonuses): number {
  const multiplier = bonuses.wall ? 4.0 : bonuses.def ? 1.5 : 1.0
  return bonuses.poisoned ? multiplier * 0.5 : multiplier
}

/**
 * Calculate a single combat round between one attacker and one defender.
 *
 * @param attackerHp   Current HP of the attacker entering this round
 * @param defender     Full defender config (bonuses etc.)
 * @param attacker     Full attacker config (bonuses etc.)
 * @returns            { dmgToDefender, dmgToAttacker }
 */
export function calcRound(
  attackerCurrentHp: number,
  attacker: Pick<AttackerConfig, 'unitId' | 'attack' | 'defence' | 'maxHp' | 'bonuses'>,
  defenderCurrentHp: number,
  defender: Pick<DefenderConfig, 'unitId' | 'attack' | 'defence' | 'maxHp' | 'bonuses'>,
): { dmgToDefender: number; dmgToAttacker: number; retaliationReason: RoundResult['retaliationReason'] } {
  // If defender is already dead, no combat
  if (defenderCurrentHp <= 0) {
    return { dmgToDefender: 0, dmgToAttacker: 0, retaliationReason: 'killed' }
  }

  const defenderHasTentacles = !!UNIT_MAP[defender.unitId]?.skills.includes('tentacles')
  const tentaclesDamage = defenderHasTentacles && !attacker.bonuses.ranged
    ? calcDamageForAttack(
      defenderCurrentHp,
      defender.maxHp,
      defender.attack,
      attackerCurrentHp,
      attacker.maxHp,
      attacker.defence,
      1,
    ).attackDamage
    : 0
  const attackerHpAfterTentacles = Math.max(0, attackerCurrentHp - tentaclesDamage)
  if (attackerHpAfterTentacles <= 0) {
    return { dmgToDefender: 0, dmgToAttacker: tentaclesDamage, retaliationReason: 'tentacles' }
  }

  const defMultiplier = calcDefMultiplier(defender.bonuses)
  const { attackDamage: attackResult, retaliationDamage } = calcDamageForAttack(
    attackerHpAfterTentacles,
    attacker.maxHp,
    attacker.attack,
    defenderCurrentHp,
    defender.maxHp,
    defender.defence,
    defMultiplier,
  )
  const dmgToDefender = attacker.bonuses.tentacles
    ? attackResult
    : attacker.unitId === 'exida' && attacker.bonuses.splash
    ? 0
    : attacker.bonuses.splash || attacker.bonuses.stomp || attacker.bonuses.explode
      ? Math.floor(attackResult / 2)
      : attackResult

  if (attacker.bonuses.tentacles) {
    return { dmgToDefender, dmgToAttacker: tentaclesDamage, retaliationReason: 'tentacles' }
  }

  if (dmgToDefender >= defenderCurrentHp) {
    return { dmgToDefender, dmgToAttacker: tentaclesDamage, retaliationReason: 'killed' }
  }

  if (defender.bonuses.frozen || attacker.unitId === 'iceArcher') {
    return { dmgToDefender, dmgToAttacker: tentaclesDamage, retaliationReason: 'frozen' }
  }

  if (attacker.bonuses.ranged) {
    return { dmgToDefender, dmgToAttacker: tentaclesDamage, retaliationReason: 'ranged' }
  }

  if (UNIT_MAP[defender.unitId]?.skills.includes('stiff')) {
    return { dmgToDefender, dmgToAttacker: tentaclesDamage, retaliationReason: 'stiff' }
  }

  if (UNIT_MAP[attacker.unitId]?.skills.includes('surprise')) {
    return { dmgToDefender, dmgToAttacker: tentaclesDamage, retaliationReason: 'surprise' }
  }

  return { dmgToDefender, dmgToAttacker: tentaclesDamage + retaliationDamage, retaliationReason: null }
}

/**
 * Simulate a full battle: multiple attackers attacking a single defender in sequence.
 * Each attacker sees the defender's updated HP from previous rounds.
 *
 * @param attackers  Ordered list of attacker configs
 * @param defender   Defender config
 * @returns          Array of RoundResult, one per attacker
 */
export function simulateBattle(
  attackers: AttackerConfig[],
  defender: DefenderConfig,
): RoundResult[] {
  let defenderHp = defender.currentHp
  let poisoned = defender.bonuses.poisoned
  let frozen = defender.bonuses.frozen

  return attackers.map((attacker) => {
    if (defenderHp <= 0) {
      // Defender already dead — no combat, no damage in either direction
      return {
        dmgToDefender: 0,
        dmgToAttacker: 0,
        defenderHpAfter: 0,
        attackerHpAfter: attacker.currentHp,
        poisonApplied: false,
        defenderPoisonedBefore: poisoned,
        freezeApplied: false,
        defenderFrozenBefore: frozen,
        retaliationReason: 'killed',
      }
    }

    const defenderPoisonedBefore = poisoned
    const defenderFrozenBefore = frozen
    const { dmgToDefender, dmgToAttacker, retaliationReason } = calcRound(
      attacker.currentHp,
      attacker,
      defenderHp,
      { ...defender, bonuses: { ...defender.bonuses, poisoned, frozen } },
    )

    defenderHp = Math.max(0, defenderHp - dmgToDefender)
    const attackerHpAfter = attacker.bonuses.explode ? 0 : Math.max(0, attacker.currentHp - dmgToAttacker)
    const poisonApplied = !!UNIT_MAP[attacker.unitId]?.skills.includes('poison')
      || (attacker.unitId === 'doomux' && attacker.bonuses.explode)
    if (poisonApplied) poisoned = true
    const freezeApplied = attacker.unitId === 'iceArcher' && defenderHp > 0
    if (freezeApplied) frozen = true

    return {
      dmgToDefender,
      dmgToAttacker,
      defenderHpAfter: defenderHp,
      attackerHpAfter,
      poisonApplied,
      defenderPoisonedBefore,
      freezeApplied,
      defenderFrozenBefore,
      retaliationReason,
    }
  })
}
