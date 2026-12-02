import { useState, useRef, useEffect } from 'react'
import { UNITS, UNIT_MAP } from '../../data/units'
import { hpAfterMaxChange } from '../../lib/calculatorHp'
import type { AttackerConfig, DefenderConfig, AttackerBonuses, DefenderBonuses } from '../../lib/battleCalc'

// ── Types ──────────────────────────────────────────────────────────────────

interface DefenderCardProps {
  role: 'defender'
  config: DefenderConfig
  onChange: (config: DefenderConfig) => void
  onDragStart?: never
  onRemove?: never
}

interface AttackerCardProps {
  role: 'attacker'
  config: AttackerConfig
  onChange: (config: AttackerConfig) => void
  onDragStart?: (e: React.DragEvent) => void
  onRemove?: () => void
}

type UnitCardProps = DefenderCardProps | AttackerCardProps

const WATER_UNIT_HP_OPTIONS = [10, 15, 20] as const

function isWaterUnit(unitId: string) {
  return ['raft', 'rammer', 'scout', 'bomber'].includes(unitId)
}

// ── Component ──────────────────────────────────────────────────────────────

export function UnitCard(props: UnitCardProps) {
  const { role, config, onChange } = props
  const onRemove = props.onRemove
  const onDragStart = role === 'attacker' ? props.onDragStart : undefined

  const isDefender = role === 'defender'
  const defenderConfig = isDefender ? (config as DefenderConfig) : null
  const attackerConfig = !isDefender ? (config as AttackerConfig) : null

  // ── Handlers ────────────────────────────────────────────────────────────

  function handleUnitChange(unitId: string) {
    const unit = UNIT_MAP[unitId]
    if (!unit) return
    const hasRanged = unit.skills.includes('ranged')
    const hasSplash = unit.skills.includes('splash')
    const hasStomp = unit.skills.includes('stomp')
    const hasTentacles = unit.skills.includes('tentacles')
    const hasExplode = unit.skills.includes('explode')
    const waterUnit = isWaterUnit(unit.id)
    const waterUnitHp = waterUnit ? (attackerConfig?.bonuses.waterUnitHp ?? 10) : 10
    const newMaxHp = isDefender
      ? waterUnit && isWaterUnit(config.unitId) ? config.maxHp : unit.maxHealth
      : waterUnit
        ? waterUnitHp
        : unit.maxHealth + ((attackerConfig!.bonuses.veteran) ? 5 : 0)
    const newHp = Math.min(config.currentHp, newMaxHp)

    if (isDefender) {
      onChange({
        ...(config as DefenderConfig),
        unitId: unit.id,
        name: unit.name,
        maxHp: newMaxHp,
        currentHp: newHp,
        attack: unit.attack,
        defence: unit.defence,
        bonuses: {
          ...(config as DefenderConfig).bonuses,
          wall: unit.skills.includes('fortify') && (config as DefenderConfig).bonuses.wall,
        },
      } as DefenderConfig)
    } else {
      onChange({
        ...(config as AttackerConfig),
        unitId: unit.id,
        name: unit.name,
        maxHp: newMaxHp,
        currentHp: newHp,
        attack: unit.attack,
        defence: unit.defence,
        bonuses: {
          ...(config as AttackerConfig).bonuses,
          ranged: hasRanged
            ? UNIT_MAP[config.unitId]?.skills.includes('ranged')
              ? (config as AttackerConfig).bonuses.ranged
              : true
            : false,
          splash: hasSplash ? (config as AttackerConfig).bonuses.splash : false,
          stomp: hasStomp ? (config as AttackerConfig).bonuses.stomp : false,
          tentacles: hasTentacles ? (config as AttackerConfig).bonuses.tentacles : false,
          explode: hasExplode ? (config as AttackerConfig).bonuses.explode : false,
          veteran: waterUnit ? false : (config as AttackerConfig).bonuses.veteran,
          waterUnitHp,
        },
      } as AttackerConfig)
    }
  }

  function handleHpChange(raw: number) {
    const hp = Math.max(1, Math.min(config.maxHp, raw))
    if (isDefender) {
      onChange({ ...(config as DefenderConfig), currentHp: hp })
    } else {
      onChange({ ...(config as AttackerConfig), currentHp: hp })
    }
  }

  function handleDefenderBonusChange(key: keyof DefenderBonuses, value: boolean) {
    if (props.role !== 'defender') return
    const bonuses = { ...props.config.bonuses, [key]: value }
    if (value && key === 'wall') bonuses.def = false
    if (value && key === 'def') bonuses.wall = false
    props.onChange({ ...props.config, bonuses })
  }

  function handleAttackerBonusChange(key: Exclude<keyof AttackerBonuses, 'waterUnitHp'>, value: boolean) {
    if (!attackerConfig) return
    const ac = attackerConfig
    const newBonuses: AttackerBonuses = { ...ac.bonuses, [key]: value }
    const newMaxHp = key === 'veteran'
      ? (UNIT_MAP[config.unitId]?.maxHealth ?? config.maxHp) + (value ? 5 : 0)
      : config.maxHp
    const newHp = key === 'veteran'
      ? hpAfterMaxChange(config.currentHp, config.maxHp, newMaxHp)
      : config.currentHp
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    ;(onChange as any)({ ...ac, bonuses: newBonuses, maxHp: newMaxHp, currentHp: newHp })
  }

  function handleWaterUnitHpChange(waterUnitHp: 10 | 15 | 20) {
    const currentHp = hpAfterMaxChange(config.currentHp, config.maxHp, waterUnitHp)
    if (props.role === 'defender') {
      props.onChange({
        ...props.config,
        maxHp: waterUnitHp,
        currentHp,
      })
    } else {
      props.onChange({
        ...props.config,
        bonuses: { ...props.config.bonuses, waterUnitHp },
        maxHp: waterUnitHp,
        currentHp,
      })
    }
  }

  // ── Render ───────────────────────────────────────────────────────────────

  const unitDef = UNIT_MAP[config.unitId]
  const hasRanged = !!unitDef?.skills.includes('ranged')
  const hasSplash = !!unitDef?.skills.includes('splash')
  const hasStomp = !!unitDef?.skills.includes('stomp')
  const hasTentacles = !!unitDef?.skills.includes('tentacles')
  const hasExplode = !!unitDef?.skills.includes('explode')
  const hasStiff = !!unitDef?.skills.includes('stiff')
  const hasSurprise = !!unitDef?.skills.includes('surprise')
  const hasPoison = !!unitDef?.skills.includes('poison')
  const hasFortify = !!unitDef?.skills.includes('fortify')
  const isStatic = !!unitDef?.skills.includes('static')
  const waterUnit = isWaterUnit(config.unitId)

  return (
    <div className={`unit-card unit-card--${role}`}>
      {/* Sprite column — left, stretches to full card height */}
      <div
        className="unit-card__sprite-area"
        draggable={!!onDragStart}
        onDragStart={onDragStart}
        style={onDragStart ? { cursor: 'grab' } : undefined}
      >
        {onDragStart && (
          <span className="unit-card__drag-handle" title="Drag to reorder">⠿</span>
        )}
        {unitDef && (
          <img
            src={isDefender ? unitDef.defenderImage : unitDef.image}
            alt={unitDef.name}
            className={`unit-card__unit-img${isDefender ? ' unit-card__unit-img--flipped' : ''}`}
            draggable={false}
          />
        )}
        {onRemove && (
          <button
            type="button"
            className="unit-card__remove"
            onClick={onRemove}
            onMouseDown={(e) => e.stopPropagation()}
            title="Remove attacker"
          >
            ✕
          </button>
        )}
      </div>

      {/* Controls column — right, stacked vertically */}
      <div className="unit-card__controls">
        {/* Select + stats */}
        <div
          className="unit-card__header"
          draggable={!!onDragStart}
          onDragStart={onDragStart}
          style={onDragStart ? { cursor: 'grab' } : undefined}
        >
          <UnitSelect
            value={config.unitId}
            onChange={handleUnitChange}
            onMouseDown={(e) => e.stopPropagation()}
            useDefenderImages={isDefender}
            excludeZeroAttack={!isDefender}
          />
          <div className="unit-card__stats">
            <span className="unit-card__stat" title="Attack">⚔ {unitDef?.attack ?? config.attack}</span>
            <span className="unit-card__stat" title="Defence">🛡 {unitDef?.defence ?? config.defence}</span>
            <span className="unit-card__stat" title={`Max HP: ${config.maxHp}`}>❤ {config.maxHp}</span>
          </div>
        </div>

        {/* HP row */}
        <div className="unit-card__hp-row">
          <span className="unit-card__hp-label">HP</span>
          <input
            type="range"
            className="unit-card__slider"
            min={1}
            max={config.maxHp}
            value={config.currentHp}
            onChange={(e) => handleHpChange(Number(e.target.value))}
          />
          <input
            type="number"
            className="unit-card__number"
            min={1}
            max={config.maxHp}
            value={config.currentHp}
            onChange={(e) => handleHpChange(Number(e.target.value))}
          />
          <span className="unit-card__hp-max">/ {config.maxHp}</span>
        </div>

        {/* Bonuses */}
        <div className="unit-card__bonuses">
          {waterUnit && (
            <div className="unit-card__water-hp" role="group" aria-label="Water unit maximum HP">
              <span className="unit-card__water-hp-label">MAX HP</span>
              {WATER_UNIT_HP_OPTIONS.map((hp) => (
                <button
                  key={hp}
                  type="button"
                  className={`unit-card__water-hp-option${config.maxHp === hp ? ' unit-card__water-hp-option--active' : ''}`}
                  title={`Raft inherited maximum HP: ${hp}; full-health units stay full`}
                  aria-pressed={config.maxHp === hp}
                  onClick={() => handleWaterUnitHpChange(hp)}
                >
                  {hp}
                </button>
              ))}
            </div>
          )}
          {isDefender ? (
            <>
              {hasFortify && <Toggle label="WALL" title="Behind city wall (×4 defence); replaces the standard defence bonus" checked={defenderConfig!.bonuses.wall} onChange={(v) => handleDefenderBonusChange('wall', v)} />}
              <Toggle label="defence bonus" title="Fortified or standard defence bonus: forest, mountain, ocean, or city (×1.5 defence); replaces WALL" checked={defenderConfig!.bonuses.def} onChange={(v) => handleDefenderBonusChange('def', v)} />
              <Toggle label="POIS" title="Poisoned (×0.5 defence, including any WALL or defence bonus)" checked={defenderConfig!.bonuses.poisoned} onChange={(v) => handleDefenderBonusChange('poisoned', v)} />
              <Toggle label="FROZEN" title="Frozen defenders cannot retaliate; defence is unchanged" checked={defenderConfig!.bonuses.frozen} onChange={(v) => handleDefenderBonusChange('frozen', v)} />
            </>
          ) : (
            <>
              {!isStatic && (
                <Toggle label="VETERAN" title="Veteran (+5 max HP); full-health units stay full" checked={attackerConfig!.bonuses.veteran} onChange={(v) => handleAttackerBonusChange('veteran', v)} />
              )}
              {hasRanged && (
                <Toggle
                  label={attackerConfig!.bonuses.ranged ? 'RANGE' : 'MELEE'}
                  title={attackerConfig!.bonuses.ranged ? 'Ranged attack — defender deals no retaliation' : config.unitId === 'iceArcher' ? 'Melee attack — freeze prevents retaliation' : 'Melee attack — defender deals retaliation'}
                  checked={attackerConfig!.bonuses.ranged}
                  onChange={(v) => handleAttackerBonusChange('ranged', v)}
                  activeClass="unit-card__toggle--range"
                />
              )}
              {hasSplash && (
                <Toggle
                  label="SPLASH"
                  title={config.unitId === 'exida' ? 'Splash applies poison without dealing damage' : 'Splash damage — half the attack result, rounded down'}
                  checked={attackerConfig!.bonuses.splash}
                  onChange={(v) => handleAttackerBonusChange('splash', v)}
                />
              )}
              {hasStomp && (
                <Toggle
                  label="STOMP"
                  title="Movement stomp damage — half the attack result, rounded down"
                  checked={attackerConfig!.bonuses.stomp}
                  onChange={(v) => handleAttackerBonusChange('stomp', v)}
                />
              )}
              {hasTentacles && (
                <Toggle
                  label="TENTACLES"
                  title="Movement tentacle damage — full attack damage to each adjacent enemy; no retaliation. Tentacles do not stack when multiple Jellies cover the same tile."
                  checked={attackerConfig!.bonuses.tentacles}
                  onChange={(v) => handleAttackerBonusChange('tentacles', v)}
                />
              )}
              {hasExplode && (
                <Toggle
                  label="EXPLODE"
                  title={config.unitId === 'doomux' ? 'Explosion damage — half the attack result, rounded down; poisons the defender and destroys the attacker' : 'Explosion damage — half the attack result, rounded down; the attacker is destroyed'}
                  checked={attackerConfig!.bonuses.explode}
                  onChange={(v) => handleAttackerBonusChange('explode', v)}
                />
              )}
            </>
          )}
          {isDefender && hasStiff && <span className="unit-card__skill" title="Stiff — this defending unit deals no retaliation">STIFF</span>}
          {isDefender && hasTentacles && <span className="unit-card__skill" title="Tentacles — damages an adjacent melee attacker before combat. Multiple Jellies' Tentacles do not stack on the same tile.">TENTACLES</span>}
          {!isDefender && hasSurprise && <span className="unit-card__skill" title="Surprise — defending units deal no retaliation">SURPRISE</span>}
          {!isDefender && hasPoison && <span className="unit-card__skill unit-card__skill--active" tabIndex={0} title="Poison — attacks poison the defender, reducing defence by 50% for subsequent attacks, including any WALL or defence bonus. Movement is reduced by 1 (minimum 1). The first heal only removes poison; it restores no HP.">POISON</span>}
          {!isDefender && config.unitId === 'iceArcher' && <span className="unit-card__skill unit-card__skill--active" tabIndex={0} title="Freeze — the defender cannot retaliate against this attack or subsequent attacks. Defence is unchanged.">FREEZE</span>}
        </div>
      </div>
    </div>
  )
}

// ── Custom unit selector with images ──────────────────────────────────────

interface UnitSelectProps {
  value: string
  onChange: (id: string) => void
  onMouseDown?: (e: React.MouseEvent) => void
  useDefenderImages?: boolean
  excludeZeroAttack?: boolean
}

function UnitSelect({ value, onChange, onMouseDown, useDefenderImages, excludeZeroAttack }: UnitSelectProps) {
  const [open, setOpen] = useState(false)
  const ref = useRef<HTMLDivElement>(null)

  // Close on outside click
  useEffect(() => {
    if (!open) return
    function handler(e: MouseEvent) {
      if (ref.current && !ref.current.contains(e.target as Node)) {
        setOpen(false)
      }
    }
    document.addEventListener('mousedown', handler)
    return () => document.removeEventListener('mousedown', handler)
  }, [open])

  const selected = UNIT_MAP[value]

  return (
    <div
      ref={ref}
      className="unit-select"
      onMouseDown={(e) => { onMouseDown?.(e) }}
    >
      <button
        type="button"
        className="unit-select__trigger"
        aria-label={`Select unit: ${selected?.name ?? '—'}`}
        aria-expanded={open}
        onClick={() => setOpen((o) => !o)}
      >
        {selected && (
          <img src={useDefenderImages ? selected.defenderImage : selected.image} alt={selected.name} className={`unit-select__img${useDefenderImages ? ' unit-select__img--flipped' : ''}`} />
        )}
        <span className="unit-select__name">{selected?.name ?? '—'}</span>
        <span className="unit-select__chevron">{open ? '▲' : '▼'}</span>
      </button>

      {open && (
        <div className="unit-select__dropdown">
          {UNITS.filter((u) => !excludeZeroAttack || u.attack > 0).map((u) => (
            <button
              key={u.id}
              type="button"
              className={`unit-select__option${u.id === value ? ' unit-select__option--active' : ''}`}
              onClick={() => {
                onChange(u.id)
                setOpen(false)
              }}
            >
              <img src={useDefenderImages ? u.defenderImage : u.image} alt={u.name} className={`unit-select__img${useDefenderImages ? ' unit-select__img--flipped' : ''}`} />
              <span>{u.name}</span>
            </button>
          ))}
        </div>
      )}
    </div>
  )
}

// ── Toggle sub-component ───────────────────────────────────────────────────

interface ToggleProps {
  label: string
  title: string
  checked: boolean
  onChange: (value: boolean) => void
  activeClass?: string
}

function Toggle({ label, title, checked, onChange, activeClass }: ToggleProps) {
  return (
    <button
      type="button"
      className={`unit-card__toggle${checked ? ` unit-card__toggle--active${activeClass ? ' ' + activeClass : ''}` : ''}`}
      title={title}
      onClick={() => onChange(!checked)}
    >
      {label}
    </button>
  )
}
