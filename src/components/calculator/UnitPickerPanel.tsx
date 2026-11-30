import { useState } from 'react'
import { UNITS, UNIT_MAP } from '../../data/units'
import type { Tribe } from '../../data/units'

interface UnitPickerPanelProps {
  onPickAttacker: (unitId: string) => void
  onPickDefender: (unitId: string) => void
  attackerDisabled: boolean
  attackerCount: number
  attackerUnitIds: string[]
  defenderName?: string
}

type FilterOption = 'all' | Tribe

const FILTER_OPTIONS: { value: FilterOption; label: string }[] = [
  { value: 'all', label: 'All' },
  { value: 'normal', label: 'Normal' },
  { value: 'cymanti', label: 'Cymanti' },
  { value: 'aquarion', label: 'Aquarion' },
  { value: 'elyrion', label: 'Elyrion' },
  { value: 'polaris', label: 'Polaris' },
]

interface UnitGridProps {
  onPick: (unitId: string) => void
  disabled: boolean
  useDefenderImage?: boolean
  excludeZeroAttack?: boolean
  selectedUnitIds?: string[]
}

function UnitGrid({ onPick, disabled, useDefenderImage, excludeZeroAttack, selectedUnitIds = [] }: UnitGridProps) {
  const [activeFilter, setActiveFilter] = useState<FilterOption>('all')

  const selectedCounts = selectedUnitIds.reduce<Record<string, number>>((counts, id) => {
    counts[id] = (counts[id] ?? 0) + 1
    return counts
  }, {})
  const filteredUnits = activeFilter === 'all'
    ? UNITS
    : UNITS.filter((u) => u.tribe === activeFilter)
  const visibleUnits = excludeZeroAttack
    ? filteredUnits.filter((u) => u.attack > 0)
    : filteredUnits

  return (
    <>
      <div className="unit-picker__filters">
        {FILTER_OPTIONS.map((opt) => (
          <button
            key={opt.value}
            type="button"
            className={`unit-picker__filter-btn${activeFilter === opt.value ? ' unit-picker__filter-btn--active' : ''}`}
            onClick={() => setActiveFilter(opt.value)}
          >
            {opt.label}
          </button>
        ))}
      </div>

      <div className="unit-picker__grid">
        {visibleUnits.map((unit) => (
          <button
            key={unit.id}
            type="button"
            className={`unit-picker__tile${disabled ? ' unit-picker__tile--disabled' : ''}${selectedCounts[unit.id] ? ' unit-picker__tile--selected' : ''}`}
            onClick={() => !disabled && onPick(unit.id)}
            title={unit.name}
            aria-label={`Pick ${unit.name}`}
            aria-description={selectedCounts[unit.id] ? `${selectedCounts[unit.id]} selected` : undefined}
            disabled={disabled}
          >
            <img
              src={useDefenderImage ? unit.defenderImage : unit.image}
              alt={unit.name}
              className={`unit-picker__tile-img${useDefenderImage ? ' unit-picker__tile-img--flipped' : ''}`}
            />
            <span className="unit-picker__tile-name">{unit.name}</span>
            {!!selectedCounts[unit.id] && (
              <span className="unit-picker__tile-count" aria-hidden="true">{selectedCounts[unit.id]}</span>
            )}
          </button>
        ))}
      </div>
    </>
  )
}

export function UnitPickerPanel({ onPickAttacker, onPickDefender, attackerDisabled, attackerCount, attackerUnitIds, defenderName }: UnitPickerPanelProps) {
  const [mobileRole, setMobileRole] = useState<'attacker' | 'defender'>('attacker')

  return (
    <div className="unit-picker">
      <div className="unit-picker__mobile-header">
        <h2>Choose units</h2>
        <p>Pick units here; scroll down to adjust them and see results.</p>
        <div className="unit-picker__role-switch" role="group" aria-label="Choose unit role">
          <button type="button" aria-pressed={mobileRole === 'attacker'} onClick={() => setMobileRole('attacker')}>Add attacker</button>
          <button type="button" aria-pressed={mobileRole === 'defender'} onClick={() => setMobileRole('defender')}>Set defender</button>
        </div>
        <p className="unit-picker__selection" aria-live="polite">
          Attackers: {attackerCount ? attackerUnitIds.map((id) => UNIT_MAP[id].name).join(', ') : 'none'} · Defender: {defenderName ?? 'not set'}
          {attackerDisabled && ' · Maximum attackers reached'}
        </p>
      </div>
      <div className="unit-picker__columns">
        {/* Attacker column — matches calc-grid col 1+2 width */}
        <div className={`unit-picker__col unit-picker__col--attacker${mobileRole === 'attacker' ? ' unit-picker__col--mobile-active' : ''}`}>
          <div className="unit-picker__col-header">
            <span className="unit-picker__label">Add attacker</span>
            {attackerDisabled && (
              <span className="unit-picker__cap-hint">Maximum reached ({30})</span>
            )}
          </div>
          <UnitGrid onPick={onPickAttacker} disabled={attackerDisabled} excludeZeroAttack selectedUnitIds={attackerUnitIds} />
        </div>

        {/* Divider */}
        <div className="unit-picker__divider" />

        {/* Defender column — matches calc-grid col 3 width */}
        <div className={`unit-picker__col unit-picker__col--defender${mobileRole === 'defender' ? ' unit-picker__col--mobile-active' : ''}`}>
          <div className="unit-picker__col-header">
            <span className="unit-picker__label">Set defender</span>
          </div>
          <UnitGrid onPick={onPickDefender} disabled={false} useDefenderImage />
        </div>
      </div>
    </div>
  )
}
