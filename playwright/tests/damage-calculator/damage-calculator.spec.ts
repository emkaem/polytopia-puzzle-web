import { test, expect } from '@playwright/test'
import { DamageCalculatorPage } from '../../page-objects/DamageCalculatorPage'


test.describe('Damage Calculator v116', () => {
  test('wall bonus is available only to defenders with Fortify', async ({ page }) => {
    const calc = new DamageCalculatorPage(page)
    await calc.goto()
    await calc.attackerPickerButton('Warrior').click()
    await calc.defenderPickerButton('Warrior').click()

    const wall = calc.defenderToggle('WALL')
    await expect(wall).toBeVisible()
    await wall.click()
    await expect(calc.dmgToDefender(0)).toHaveText('−2')
    await expect(calc.dmgToAttacker(0)).toHaveText('−7')
    await expect(calc.attackerHpAfter(0)).toHaveText('3/10')

    await calc.defenderCard.getByRole('button', { name: 'Select unit: Warrior' }).click()
    await calc.defenderCard.locator('.unit-select__option').filter({ hasText: 'Rider' }).click()
    await expect(wall).toHaveClass(/unit-card__toggle--active/)

    await calc.defenderCard.getByRole('button', { name: 'Select unit: Rider' }).click()
    await calc.defenderCard.locator('.unit-select__option').filter({ hasText: 'Giant' }).click()
    await expect(wall).toHaveCount(0)
    await calc.defenderCard.locator('input[type="number"]').fill('40')
    await expect(calc.dmgToDefender(0)).toHaveText('−3')

    await calc.defenderToggle('defence bonus').click()
    await expect(calc.dmgToDefender(0)).toHaveText('−2')

    await calc.defenderCard.getByRole('button', { name: 'Select unit: Giant' }).click()
    await calc.defenderCard.locator('.unit-select__option').filter({ hasText: 'Warrior' }).click()
    await expect(wall).toBeVisible()
    await expect(wall).not.toHaveClass(/unit-card__toggle--active/)
  })

  test('Rammer versus Bomber shows the full defender HP in the result', async ({ page }) => {
    const calc = new DamageCalculatorPage(page)
    await calc.goto()
    await calc.attackerPickerButton('Rammer').click()
    await calc.defenderPickerButton('Bomber').click()
    await calc.defenderCard.getByRole('group', { name: 'Water unit maximum HP' })
      .getByRole('button', { name: '20', exact: true }).click()
    await calc.defenderCard.locator('input[type="number"]').fill('20')

    const defenderHp = calc.defenderHpAfter(0)
    await expect(defenderHp).toHaveText('12/20')
    async function checkBounds(index: number) {
      for (const width of [375, 960, 1280, 1920]) {
        await page.setViewportSize({ width, height: 900 })
        const bounds = await calc.defenderHpAfter(index).evaluate((element) => {
          const text = element.getBoundingClientRect()
          const strip = element.closest('.round-strip')!.getBoundingClientRect()
          const cell = element.closest('.calc-grid__strip-cell')!.getBoundingClientRect()
          return { textLeft: text.left, textRight: text.right, stripLeft: strip.left, stripRight: strip.right, cellLeft: cell.left, cellRight: cell.right }
        })
        expect(bounds.textLeft, `viewport ${width}, result ${index}`).toBeGreaterThanOrEqual(Math.max(bounds.stripLeft, bounds.cellLeft))
        expect(bounds.textRight, `viewport ${width}, result ${index}`).toBeLessThanOrEqual(Math.min(bounds.stripRight, bounds.cellRight))
      }
    }
    await checkBounds(0)
    await calc.attackerPickerButton('Dagger').click()
    await calc.defenderPickerButton('Giant').click()
    await expect(calc.dmgToAttacker(1)).toHaveText('surprise')
    await checkBounds(1)
  })

  test('water defender maximum HP is exclusive and affects damage', async ({ page }) => {
    const calc = new DamageCalculatorPage(page)
    await calc.goto()
    await calc.attackerPickerButton('Warrior').click()
    await calc.defenderPickerButton('Scout').click()

    const hpSelector = calc.defenderCard.getByRole('group', { name: 'Water unit maximum HP' })
    const hp = calc.defenderCard.locator('input[type="number"]')
    const option = (value: number) => hpSelector.getByRole('button', { name: String(value), exact: true })

    await expect(option(10)).toHaveAttribute('aria-pressed', 'true')
    await expect(calc.dmgToDefender(0)).toHaveText('−6')
    await option(20).click()
    await expect(option(10)).toHaveAttribute('aria-pressed', 'false')
    await expect(option(20)).toHaveAttribute('aria-pressed', 'true')
    await expect(hp).toHaveValue('10')
    await expect(hp).toHaveAttribute('max', '20')
    await expect(calc.dmgToDefender(0)).toHaveText('−7')

    await hp.fill('19')
    await option(15).click()
    await expect(hp).toHaveValue('15')
    await expect(hp).toHaveAttribute('max', '15')
    await calc.defenderToggle('POIS').click()
    await expect(option(15)).toHaveAttribute('aria-pressed', 'true')

    await calc.defenderCard.getByRole('button', { name: 'Select unit: Scout' }).click()
    await calc.defenderCard.locator('.unit-select__option').filter({ hasText: 'Rammer' }).click()
    await expect(option(15)).toHaveAttribute('aria-pressed', 'true')
    await calc.defenderPickerButton('Warrior').click()
    await expect(hpSelector).toHaveCount(0)
    await calc.defenderPickerButton('Bomber').click()
    await expect(option(10)).toHaveAttribute('aria-pressed', 'true')
  })

  test('water attacker maximum HP survives other option changes', async ({ page }) => {
    const calc = new DamageCalculatorPage(page)
    await calc.goto()
    await calc.attackerPickerButton('Bomber').click()
    const card = calc.attackerCardAt(0)
    const hpSelector = card.getByRole('group', { name: 'Water unit maximum HP' })
    await hpSelector.getByRole('button', { name: '20', exact: true }).click()
    await card.getByRole('button', { name: 'MELEE' }).click()
    await expect(hpSelector.getByRole('button', { name: '20', exact: true })).toHaveAttribute('aria-pressed', 'true')
    await expect(card.locator('input[type="number"]')).toHaveAttribute('max', '20')
  })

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
    await calc.defenderToggle('defence bonus').click()

    // ── Round 1: Warrior ────────────────────────────────────────────────
    await expect(calc.dmgToDefender(0)).toHaveText('−1')
    await expect(calc.dmgToAttacker(0)).toHaveText('−12')
    await expect(calc.attackerHpAfter(0)).toHaveText('✕')
    await expect(calc.defenderHpAfter(0)).toHaveText('14/15')

    // ── Round 2: Bomber ─────────────────────────────────────────────────

    await expect(calc.dmgToDefender(1)).toHaveText('−3')
    await expect(calc.dmgToAttacker(1)).toHaveText('−11')
    await expect(calc.attackerHpAfter(1)).toHaveText('✕')
    await expect(calc.defenderHpAfter(1)).toHaveText('11/15')
  })
})
