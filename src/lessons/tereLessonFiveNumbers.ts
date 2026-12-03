export const units = ['null', 'üks', 'kaks', 'kolm', 'neli', 'viis', 'kuus', 'seitse', 'kaheksa', 'üheksa'] as const

export function estonianNumber(value: number): string {
  if (!Number.isInteger(value) || value < 0 || value > 2000) throw new RangeError('Expected an integer between 0 and 2000')
  if (value < 10) return units[value]
  if (value === 10) return 'kümme'
  if (value < 20) return `${units[value - 10]}teist`
  if (value < 100) {
    const tens = `${units[Math.floor(value / 10)]}kümmend`
    return value % 10 ? `${tens} ${units[value % 10]}` : tens
  }
  if (value < 1000) {
    const hundreds = value < 200 ? 'sada' : `${units[Math.floor(value / 100)]}sada`
    return value % 100 ? `${hundreds} ${estonianNumber(value % 100)}` : hundreds
  }
  if (value === 1000) return 'tuhat'
  return value === 2000 ? 'kaks tuhat' : `tuhat ${estonianNumber(value - 1000)}`
}
