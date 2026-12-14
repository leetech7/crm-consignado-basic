/** Canal % is a percentage of the gross amount, independent of client RPS. */
export function calculateChannelRps(valorBruto: number, canalPct: number): number {
  if (!Number.isFinite(valorBruto) || !Number.isFinite(canalPct)) return 0;
  return Math.round((valorBruto * canalPct / 100 + Number.EPSILON) * 100) / 100;
}