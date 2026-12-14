/** Canal % is a percentage of the gross amount, independent of client RPS. */
export function calculateChannelRps(valorBruto: number, canalPct: number): number {
  if (!Number.isFinite(valorBruto) || !Number.isFinite(canalPct)) return 0;
  return Math.round((valorBruto * canalPct / 100 + Number.EPSILON) * 100) / 100;
}

/** Store RPS is based on Saldo A, not on the gross amount. */
export function calculateStoreValue(saldoA: number, lojaRpsPct: number): number {
  if (!Number.isFinite(saldoA) || !Number.isFinite(lojaRpsPct)) return 0;
  return Math.round((saldoA * lojaRpsPct / 100 + Number.EPSILON) * 100) / 100;
}

export function calculateTotalRps(rpsCanal: number, valorLoja: number): number {
  return Math.round((rpsCanal + valorLoja + Number.EPSILON) * 100) / 100;
}