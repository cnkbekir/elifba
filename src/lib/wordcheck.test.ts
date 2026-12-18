import { describe, expect, test } from 'vite-plus/test'
import { parse } from './letters'
import { MARGIN_OK, SYMBOLS, checkWord, encodeItem, type EvidenceLike } from './wordcheck'

const sym = (ids: number[]) => ids.map((i) => SYMBOLS[i]).join(' ')

/**
 * Yapay kanıt: her etiket `hold` kare, araya boşluk; `p` hedefin olasılığı, kalanı `rival`e (varsa) ve boşluğa.
 * Satırlar Tilawa gibi ilk 5, azalan olasılık.
 */
function evidence(labels: number[], opts: { p?: number; rivals?: Map<number, number> } = {}): EvidenceLike[] {
  const p = opts.p ?? 0.9
  const frames: [number, number][][] = [[[0, 0.99]], [[0, 0.99]]]
  labels.forEach((l, i) => {
    const rival = opts.rivals?.get(i)
    for (let h = 0; h < 3; h++)
      frames.push(
        rival === undefined
          ? [
              [l, p],
              [0, 1 - p],
            ]
          : [
              [l, 0.48],
              [rival, 0.48],
              [0, 0.04],
            ],
      )
    frames.push([[0, 0.99]])
  })
  frames.push([[0, 0.99]], [[0, 0.99]])
  const k = 5
  const ids: number[] = []
  const probs: number[] = []
  for (const f of frames) {
    const row = [...f].sort((a, b) => b[1] - a[1])
    for (let j = 0; j < k; j++) {
      ids.push(row[j]?.[0] ?? 37 - j)
      probs.push(row[j]?.[1] ?? 1e-5)
    }
  }
  return [{ inventory: 'tilawa-atomic-v3', posteriors: { k, startFrame: 0, nFrames: frames.length, ids, probs } }]
}

describe('kelime denetimi', () => {
  test('harekeli kelime model sembollerine çevrilir; elif hemzedir', () => {
    expect(sym(encodeItem(parse('كَتَبَ')))).toBe('ك a ت a ب a')
    expect(sym(encodeItem(parse('أَمَرَ')))).toBe('ء a م a ر a')
    expect(sym(encodeItem(parse('قُتِلَ')))).toBe('ق u ت i ل a')
  })

  test('net okunan hedef kabul edilir', () => {
    const item = parse('كَتَبَ')
    const r = checkWord(evidence(encodeItem(item)), item)
    expect(r.ok).toBe(true)
    expect(r.margin).toBeGreaterThan(MARGIN_OK)
  })

  test('başka kelime okunduysa kabul edilmez', () => {
    const r = checkWord(evidence(encodeItem(parse('نَصَرَ'))), parse('كَتَبَ'))
    expect(r.ok).toBe(false)
    expect(r.margin).toBeLessThan(0)
  })

  test('tek harf ya da hareke farkı kabul edilmez', () => {
    const heard = encodeItem(parse('كَتَبَ'))
    heard[2] = SYMBOLS.indexOf('ط') // ت yerine ط
    const r = checkWord(evidence(heard), parse('كَتَبَ'))
    expect(r.ok).toBe(false)
    expect(r.weakest).toEqual({ pos: 2, rival: 'ط' })

    const vowel = encodeItem(parse('كَتَبَ'))
    vowel[5] = SYMBOLS.indexOf('u') // son üstün yerine ötre
    expect(checkWord(evidence(vowel), parse('كَتَبَ')).ok).toBe(false)
  })

  test('model iki harf arasında kararsızsa emin değil', () => {
    const item = parse('كَتَبَ')
    const r = checkWord(evidence(encodeItem(item), { rivals: new Map([[0, SYMBOLS.indexOf('ق')]]) }), item)
    expect(r.ok).toBe(false)
    expect(r.weakest?.pos).toBe(0)
  })

  test('kanıt yoksa ya da başka envanterse karar verilmez', () => {
    const item = parse('كَتَبَ')
    expect(checkWord([], item).ok).toBe(false)
    const other = evidence(encodeItem(item)).map((e) => ({ ...e, inventory: 'tilawa-atomic-v2' }))
    expect(checkWord(other, item).ok).toBe(false)
  })
})
