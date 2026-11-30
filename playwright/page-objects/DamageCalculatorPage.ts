import { type Page, type Locator } from '@playwright/test'

export class DamageCalculatorPage {
  readonly page: Page
  readonly heading: Locator

  private readonly attackerPickerCol: Locator
  private readonly defenderPickerCol: Locator
  readonly defenderCard: Locator

  constructor(page: Page) {
    this.page = page
    this.heading = page.getByRole('heading', { name: 'Damage Calculator' })
    this.attackerPickerCol = page.locator('.unit-picker__col--attacker')
    this.defenderPickerCol = page.locator('.unit-picker__col--defender')
    this.defenderCard = page.locator('.calc-grid__defender-cell')
  }

  async goto() {
    await this.page.goto('/calculator')
  }

  /** Picker button to add an attacker unit by display name. */
  attackerPickerButton(unitName: string): Locator {
    return this.attackerPickerCol.getByRole('button', { name: `Pick ${unitName}` })
  }

  /** Picker button to set the defender unit by display name. */
  defenderPickerButton(unitName: string): Locator {
    return this.defenderPickerCol.getByRole('button', { name: `Pick ${unitName}` })
  }

  /** Defence toggle button inside the defender card. */
  defenderToggle(label: 'WALL' | 'defence bonus' | 'POIS' | 'FROZEN'): Locator {
    return this.defenderCard.getByRole('button', { name: label, exact: true })
  }

  /** Attacker card cell at a 0-based index. */
  attackerCardAt(index: number): Locator {
    return this.page.locator('.calc-grid__attacker-cell').nth(index)
  }

  /** Round-strip container at a 0-based index (one per attacker row). */
  roundStripAt(index: number): Locator {
    return this.page.locator('.calc-grid__strip-cell').nth(index)
  }

  /** Damage dealt to the defender shown in a round strip (e.g. "−3"). */
  dmgToDefender(stripIndex: number): Locator {
    return this.roundStripAt(stripIndex).locator('.round-strip__dmg--hit')
  }

  /** Retaliation damage taken by the attacker shown in a round strip (e.g. "−2" or "range"). */
  dmgToAttacker(stripIndex: number): Locator {
    return this.roundStripAt(stripIndex).locator('.round-strip__dmg--retaliation')
  }

  /** Attacker remaining HP shown in a round strip (e.g. "8/10"). */
  attackerHpAfter(stripIndex: number): Locator {
    return this.roundStripAt(stripIndex).locator('.round-strip__side--attacker .round-strip__hp')
  }

  /** Defender remaining HP shown in a round strip (e.g. "14/15"). */
  defenderHpAfter(stripIndex: number): Locator {
    return this.roundStripAt(stripIndex).locator('.round-strip__side--defender .round-strip__hp')
  }
}
