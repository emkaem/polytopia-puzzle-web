import { test, expect } from '@playwright/test'
import { DamageCalculatorPage } from '../../page-objects/DamageCalculatorPage'

test.use({ viewport: { width: 375, height: 812 }, hasTouch: true })

test('mobile setup, unit selection and attack order work with touch', async ({ page }) => {
  const calc = new DamageCalculatorPage(page)
  await calc.goto()

  await expect(page.getByText('Choose an attacker above to get started.')).toBeVisible()
  await calc.attackerPickerButton('Warrior').tap()
  await calc.attackerPickerButton('Archer').tap()
  await expect(calc.attackerCardAt(0).locator('.unit-card__drag-handle')).toHaveCount(0)
  const removePosition = await calc.attackerCardAt(0).locator('.unit-card__remove').evaluate((button) => {
    const card = button.closest('.unit-card')!.getBoundingClientRect()
    const bounds = button.getBoundingClientRect()
    return { left: bounds.left - card.left, top: bounds.top - card.top }
  })
  expect(removePosition).toEqual({ left: 1, top: 1 })
  await page.getByRole('button', { name: 'Set defender', exact: true }).tap()
  await calc.defenderPickerButton('Giant').tap()
  await expect(calc.roundStripAt(0)).toBeVisible()
  await expect(calc.roundStripAt(1)).toBeVisible()

  await page.getByRole('button', { name: 'Move attacker 2 up' }).tap()
  await expect(calc.attackerCardAt(0).getByRole('button', { name: 'Select unit: Archer' })).toBeVisible()
  await expect(calc.attackerCardAt(1).getByRole('button', { name: 'Select unit: Warrior' })).toBeVisible()
  await expect(page.getByRole('button', { name: 'Move attacker 1 up' })).toBeDisabled()

  await calc.attackerCardAt(0).getByRole('button', { name: 'Select unit: Archer' }).tap()
  await calc.attackerCardAt(0).locator('.unit-select__option').filter({ hasText: 'Rider' }).tap()
  await expect(calc.attackerCardAt(0).getByRole('button', { name: 'Select unit: Rider' })).toBeVisible()

  for (const width of [320, 375, 414]) {
    await page.setViewportSize({ width, height: 812 })
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width)
    const bounds = await calc.roundStripAt(0).locator('.round-strip__hp').last().evaluate((element) => {
      const text = element.getBoundingClientRect()
      const strip = element.closest('.round-strip')!.getBoundingClientRect()
      return { textRight: text.right, stripRight: strip.right }
    })
    expect(bounds.textRight).toBeLessThanOrEqual(bounds.stripRight)
  }

  await calc.attackerCardAt(1).getByTitle('Remove attacker').tap()
  await calc.attackerCardAt(0).getByTitle('Remove attacker').tap()
  await expect(page.getByText('Choose an attacker above to get started.')).toBeVisible()
})

test('mobile picker shows selected counts and fits filters on one line', async ({ page }) => {
  const calc = new DamageCalculatorPage(page)
  await calc.goto()
  const warrior = calc.attackerPickerButton('Warrior')
  const archer = calc.attackerPickerButton('Archer')

  await expect(warrior.locator('.unit-picker__tile-name')).toBeHidden()
  await warrior.tap()
  await warrior.tap()
  await archer.tap()
  await expect(page.locator('.unit-picker__selection')).toHaveText('Attackers: Warrior, Warrior, Archer · Defender: not set')
  await expect(warrior.locator('.unit-picker__tile-count')).toHaveText('2')
  await expect(warrior).toHaveAttribute('aria-description', '2 selected')
  await expect(archer.locator('.unit-picker__tile-count')).toHaveText('1')

  await calc.attackerCardAt(0).getByRole('button', { name: 'Select unit: Warrior' }).tap()
  await calc.attackerCardAt(0).locator('.unit-select__option').filter({ hasText: 'Rider' }).tap()
  await expect(page.locator('.unit-picker__selection')).toHaveText('Attackers: Rider, Warrior, Archer · Defender: not set')
  await expect(warrior.locator('.unit-picker__tile-count')).toHaveText('1')
  await expect(calc.attackerPickerButton('Rider').locator('.unit-picker__tile-count')).toHaveText('1')
  await calc.attackerCardAt(1).getByTitle('Remove attacker').tap()
  await expect(page.locator('.unit-picker__selection')).toHaveText('Attackers: Rider, Archer · Defender: not set')
  await expect(warrior.locator('.unit-picker__tile-count')).toHaveCount(0)

  for (const width of [320, 375, 414]) {
    await page.setViewportSize({ width, height: 812 })
    const filters = page.locator('.unit-picker__col--attacker .unit-picker__filters')
    const size = await filters.evaluate((element) => ({
      scrollWidth: element.scrollWidth,
      clientWidth: element.clientWidth,
    }))
    expect(size.scrollWidth).toBeLessThanOrEqual(size.clientWidth)
    await expect(filters.getByRole('button', { name: 'Polaris' })).toBeVisible()
    const filterBounds = await filters.locator('button').evaluateAll((buttons) =>
      buttons.map((button) => {
        const bounds = button.getBoundingClientRect()
        return { top: bounds.top, right: bounds.right, scrollWidth: button.scrollWidth, clientWidth: button.clientWidth }
      }),
    )
    expect(new Set(filterBounds.map((bounds) => bounds.top)).size).toBe(1)
    const filterRight = await filters.evaluate((element) => element.getBoundingClientRect().right)
    expect(filterBounds[filterBounds.length - 1].right).toBeLessThanOrEqual(filterRight + 0.1)
    for (const bounds of filterBounds) {
      expect(bounds.scrollWidth).toBeLessThanOrEqual(bounds.clientWidth)
    }
  }

  await page.setViewportSize({ width: 1000, height: 812 })
  await expect(warrior.locator('.unit-picker__tile-name')).toBeVisible()
  await expect(calc.attackerCardAt(0).locator('.unit-card__drag-handle')).toHaveCount(0)
  const desktopRemovePosition = await calc.attackerCardAt(0).locator('.unit-card__remove').evaluate((button) => {
    const card = button.closest('.unit-card')!.getBoundingClientRect()
    const bounds = button.getBoundingClientRect()
    return { left: bounds.left - card.left, top: bounds.top - card.top }
  })
  expect(desktopRemovePosition).toEqual({ left: 1, top: 1 })
})
