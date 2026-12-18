import { describe, expect, test } from 'vite-plus/test'
import { LETTERS, WORDS, makePage, parse } from './letters'

// Tekrarlanabilir rastgelelik (mulberry32).
function seeded(seed: number) {
  return () => {
    seed = (seed + 0x6d2b79f5) | 0
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

describe('okunuş', () => {
  test('ince ve kalın harfler', () => {
    expect(parse('كَتَبَ').read).toBe('ke-te-be')
    expect(parse('خَلَقَ').read).toBe('ha-le-ka')
    expect(parse('صَبَرَ').read).toBe('sa-be-ra')
    expect(parse('عَلِمَ').read).toBe('a-li-me')
    expect(parse('قُتِلَ').read).toBe('ku-ti-le')
  })
  test('elif hemzeyle taşınır, ra esresi ince', () => {
    expect(parse('سَأَلَ').read).toBe('se-e-le')
    expect(parse('ذُكِرَ').read).toBe('zü-ki-ra')
    expect(parse('رِبُ').read).toBe('ri-bü')
  })
})

describe('kelimeler', () => {
  test('hepsi 3 heceli ve çözülebilir', () => {
    for (const w of WORDS) expect(parse(w).syllables).toHaveLength(3)
  })
  test('yazım geri üretilebilir', () => {
    for (const w of WORDS) expect(parse(w).ar).toBe(w.normalize('NFC'))
  })
})

describe('sayfa üreteci', () => {
  test('28 harf', () => expect(LETTERS).toHaveLength(28))

  test.each([
    [2, 'ustun'],
    [2, 'esre'],
    [2, 'otre'],
    [2, 'karisik'],
    [3, 'ustun'],
    [3, 'karisik'],
  ] as const)('%i harf %s', (length, mode) => {
    const page = makePage({ id: 'x', kind: 'harf', length, mode }, 12, seeded(length * 7 + mode.length))
    expect(page).toHaveLength(12)
    expect(new Set(page.map((i) => i.ar)).size).toBe(12)
    for (const item of page) {
      expect(item.syllables).toHaveLength(length)
      for (let k = 1; k < length; k++) expect(item.syllables[k]!.letter).not.toBe(item.syllables[k - 1]!.letter)
      const harekes = new Set(item.syllables.map((s) => s.hareke))
      if (mode === 'karisik') expect(harekes.size).toBeGreaterThan(1)
      else expect([...harekes]).toEqual([mode])
      expect(parse(item.ar).read).toBe(item.read)
    }
  })

  test('kelime dersi listeden seçer', () => {
    const page = makePage({ id: 'k', kind: 'kelime' }, 12, seeded(1))
    expect(page).toHaveLength(12)
    for (const item of page) expect(WORDS).toContain(item.ar)
  })
})
