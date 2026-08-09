import { test, expect } from '@playwright/test'
import { DamageCalculatorPage } from '../page-objects/DamageCalculatorPage'

/**
 * Expected values — derived from the v116 damage formula.
 *
 * Defender: Defender (atk 1, def 3, HP 15/15) with WALL (×4) + DEF (×1.5).
 * WALL takes priority, so effective defMultiplier = 4.0.
 *
 * Round 1 — Warrior (atk 2, def 2, HP 10/10):
 *   attackForce  = 1 × 2 = 2,  defenceForce = 1 × 3 × 4 = 12,  total = 14
 *   dmgToDefender = round((2/14) × 2 × 4.5) = 1
 *   dmgToAttacker = round((1/3)  × 1 × 4.5) = 2
 *   → Warrior: 8/10,  Defender: 14/15
 *
 * Round 2 — Bomber (atk 3, def 2, HP 10/10, defender now at 14/15):
 *   attackForce  = 1 × 3 = 3,  defenceForce = (14/15) × 3 × 4 ≈ 11.2,  total ≈ 14.2
 *   dmgToDefender = round((3/14.2) × 3 × 4.5) = 3
 *   dmgToAttacker = round((14/15/2.933…) × 1 × 4.5) = 1
 *   → Bomber: 9/10,  Defender: 11/15
 */
test.describe('Damage Calculator', () => {
  test('Warrior + Bomber vs walled & fortified Defender', async ({ page }) => {
    const calc = new DamageCalculatorPage(page)

    await calc.goto()
    await expect(calc.heading).toBeVisible()

    // ── Set up combatants ───────────────────────────────────────────────
    await calc.attackerPickerButton('Warrior').click()
    await calc.attackerPickerButton('Bomber').click()
    await calc.defenderPickerButton('Defender').click()

    // Enable Wall and Fortify on the defender
    await calc.defenderToggle('WALL').click()
    await calc.defenderToggle('DEF').click()

    // ── Round 1: Warrior ────────────────────────────────────────────────
    await expect(calc.dmgToDefender(0)).toHaveText('−1')
    await expect(calc.dmgToAttacker(0)).toHaveText('−2')
    await expect(calc.attackerHpAfter(0)).toHaveText('8/10')
    await expect(calc.defenderHpAfter(0)).toHaveText('14/15')

    // ── Round 2: Bomber ─────────────────────────────────────────────────
    await expect(calc.dmgToDefender(1)).toHaveText('−3')
    await expect(calc.dmgToAttacker(1)).toHaveText('−1')
    await expect(calc.attackerHpAfter(1)).toHaveText('9/10')
    await expect(calc.defenderHpAfter(1)).toHaveText('11/15')
  })
})
