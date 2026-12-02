import test from 'node:test'
import assert from 'node:assert/strict'
import { parseAmount, changeMonth, lastDateOfMonth } from './src/utils.ts'

test('Gli importi in euro diventano centesimi interi', () => {
  assert.equal(parseAmount('12,50'), 1250)
  assert.equal(parseAmount('12.50'), 1250)
  assert.equal(parseAmount('0,01'), 1)
  assert.equal(parseAmount('2200'), 220000)
  assert.equal(parseAmount('1000000000,00'), 100000000000)
})

test('Gli importi ambigui o non validi vengono rifiutati', () => {
  for (const value of ['', '-1', '12,500', '1.234,56', 'NaN', 'Infinity', '1000000000,01']) {
    assert.throws(() => parseAmount(value), value)
  }
})

test('La navigazione mensile gestisce gli anni e febbraio bisestile', () => {
  assert.equal(changeMonth('2026-01', -1), '2025-12')
  assert.equal(changeMonth('2026-12', 1), '2027-01')
  assert.equal(lastDateOfMonth('2024-02'), '2024-02-29')
  assert.equal(lastDateOfMonth('2026-02'), '2026-02-28')
})
