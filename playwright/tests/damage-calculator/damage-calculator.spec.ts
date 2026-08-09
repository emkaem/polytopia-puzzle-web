import { test, expect } from '@playwright/test'
import { DamageCalculatorPage } from '../../page-objects/DamageCalculatorPage'


test.describe('Damage Calculator v116', () => {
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
