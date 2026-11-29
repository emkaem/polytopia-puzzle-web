export function hpAfterMaxChange(currentHp: number, oldMaxHp: number, newMaxHp: number): number {
  return currentHp === oldMaxHp ? newMaxHp : Math.min(currentHp, newMaxHp)
}
