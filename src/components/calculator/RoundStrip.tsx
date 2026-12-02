import type { RoundResult, AttackerConfig } from '../../lib/battleCalc'

interface RoundStripProps {
  round: RoundResult
  attacker: AttackerConfig
  defenderName?: string
  defHpBefore: number
  defenderMaxHp: number
  skipped: boolean
}

export function RoundStrip({ round, attacker, defHpBefore, defenderMaxHp, skipped }: RoundStripProps) {
  if (skipped) {
    return (
      <div className="round-strip round-strip--skipped">
        <span className="round-strip__label">Defender already defeated</span>
      </div>
    )
  }

  const defDefeated = round.defenderHpAfter <= 0
  const atkDefeated = round.attackerHpAfter <= 0
  const defPct = Math.max(0, (round.defenderHpAfter / defenderMaxHp) * 100)
  const atkPct = Math.max(0, (round.attackerHpAfter / attacker.maxHp) * 100)
  const retaliationLabels: Record<NonNullable<RoundResult['retaliationReason']>, string> = {
    killed: 'defeated',
    ranged: 'ranged',
    stiff: 'stiff',
    surprise: 'surprise',
    frozen: 'frozen',
    tentacles: 'tentacles',
  }
  const noRetaliationLabel = attacker.bonuses.explode ? 'explode' : round.dmgToAttacker === 0 && round.retaliationReason
    ? retaliationLabels[round.retaliationReason]
    : null

  function barColor(pct: number) {
    return pct > 50 ? 'var(--color-accent)' : pct > 25 ? 'var(--color-accent-warm)' : '#e05555'
  }

  if (round.retaliationReason === 'killed' && round.dmgToAttacker === 0 && defDefeated && !attacker.bonuses.explode) {
    return (
      <div className="round-strip">
        <div className="round-strip__side round-strip__side--defender">
          <span className="round-strip__dmg round-strip__dmg--defeated">defender defeated</span>
          <span className="round-strip__dmg round-strip__dmg--hit">
            −{round.dmgToDefender}
            {round.poisonApplied && <span className="round-strip__poison" title="Poison applied to defender"> POIS</span>}
          </span>
          <div className="round-strip__bar-wrap">
            <div className="round-strip__bar-before" style={{ width: `${(defHpBefore / defenderMaxHp) * 100}%` }} />
            <div className="round-strip__bar-after" style={{ width: `${defPct}%`, background: barColor(defPct) }} />
          </div>
          <span className="round-strip__hp round-strip__hp--dead">✕</span>
        </div>
      </div>
    )
  }

  return (
    <div className="round-strip">
      {/* Attacker side (left) */}
      <div className="round-strip__side round-strip__side--attacker">
        <span className={`round-strip__hp${atkDefeated ? ' round-strip__hp--dead' : ''}`}>
          {atkDefeated ? '✕' : noRetaliationLabel ? '—' : `${round.attackerHpAfter}/${attacker.maxHp}`}
        </span>
        {!noRetaliationLabel && (
          <div className="round-strip__bar-wrap round-strip__bar-wrap--rtl">
            <div className="round-strip__bar-before" style={{ width: `${(attacker.currentHp / attacker.maxHp) * 100}%` }} />
            <div className="round-strip__bar-after" style={{ width: `${atkPct}%`, background: barColor(atkPct) }} />
          </div>
        )}
        <span className="round-strip__dmg round-strip__dmg--retaliation">
          {noRetaliationLabel ? noRetaliationLabel : `−${round.dmgToAttacker}`}
        </span>
      </div>

      {/* Center arrow */}
      <div className="round-strip__arrow">⇄</div>

      {/* Defender side (right) */}
      <div className="round-strip__side round-strip__side--defender">
        <span className="round-strip__dmg round-strip__dmg--hit">−{round.dmgToDefender}{round.poisonApplied && <span className="round-strip__poison" title="Poison applied to defender"> POIS</span>}{round.freezeApplied && <span className="round-strip__poison" title="Freeze applied to defender"> FROZEN</span>}</span>
        <div className="round-strip__bar-wrap">
          <div className="round-strip__bar-before" style={{ width: `${(defHpBefore / defenderMaxHp) * 100}%` }} />
          <div className="round-strip__bar-after" style={{ width: `${defPct}%`, background: barColor(defPct) }} />
        </div>
        {round.defenderPoisonedBefore && !round.poisonApplied && <span className="round-strip__poison" title="Defender is poisoned">POIS</span>}
        {round.defenderFrozenBefore && !round.freezeApplied && <span className="round-strip__poison" title="Defender is frozen">FROZEN</span>}
        <span className={`round-strip__hp${defDefeated ? ' round-strip__hp--dead' : ''}`}>
          {defDefeated ? '✕' : `${round.defenderHpAfter}/${defenderMaxHp}`}
        </span>
      </div>
    </div>
  )
}
