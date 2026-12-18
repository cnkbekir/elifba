// Deneysel kelime denetimi: Tilawa'nın ham kanıtı (v3 ana çıktısı, kare başına ilk 5 olasılık) ile okunan kelimeyi
// hedefe göre puanlar. Saf modül (DOM yok), wordcheck.test.ts.
//
// Yöntem: hedef dizinin CTC olasılığı, her konumda o harfin/harekenin bütün rakipleriyle değiştirildiği dizilerle
// yarışır. En kötü konumdaki üstünlük (nat) MARGIN_OK'u geçerse "doğru okundu" denir; geçmezse yalnız "emin değilim".
// Motor hece/kelime düzeyinde güvenilir değil (../ezber-elifba-deneme/OKU.md): bu yüzden asla "yanlış" denmez.
//
// Kalibrasyon (2026-12-18, Tilawa 2.5.1 lite, 12 kayıt): okunmayan hedeflere (listedeki diğer kelimeler ve tek
// harf/hareke değişikli varyantlar) verilen en yüksek marj 0,33; doğru TTS كَتَبَ 3,27, رَبِّ 3,28. Eşik 1,5. Tek
// yetişkin sesin kısa kayıtları bu eşiği geçmedi: özellik çoğu zaman "emin değilim" der. Eşik `lite` içindir
// (full modelde yanlış hedefe 1,0 marj görüldü).
import type { Hareke, Item } from './letters'

/** `tilawa-atomic-v3` envanteri; 0 CTC boşluğu. */
// 28 harf tek kod noktası; harf harf bölmek istenen.
// oxlint-disable-next-line typescript/no-misused-spread
export const SYMBOLS = ['blank', '|', ...'ءبتثجحخدذرزسشصضطظعغفقكلمنهوي', 'ں', 'a', 'i', 'u', 'aa', 'ii', 'uu', 'foreign'] as const
export const INVENTORY = 'tilawa-atomic-v3'
const VOCAB = SYMBOLS.length
const idOf = (s: string) => SYMBOLS.indexOf(s as (typeof SYMBOLS)[number])
const CONS = Array.from({ length: 28 }, (_, i) => i + 2)
const VOWELS = ['a', 'i', 'u', 'aa', 'ii', 'uu'].map(idOf)
const HAREKE_SYM: Record<Hareke, string> = { ustun: 'a', esre: 'i', otre: 'u' }

export const MARGIN_OK = 1.5
const FLOOR = Math.log(1e-4)

/** Harekeli öğeyi model sembollerine çevirir: elif hemze (ء) olarak okunur. */
export function encodeItem(item: Item): number[] {
  return item.syllables.flatMap(({ letter, hareke }) => [idOf(letter.ar === 'ا' ? 'ء' : letter.ar), idOf(HAREKE_SYM[hareke])])
}

/** `PhonemeEvidence` biçiminin kullanılan kısmı. */
export interface EvidenceLike {
  inventory?: string
  posteriors?: { k: number; startFrame: number; nFrames: number; ids: ArrayLike<number>; probs: ArrayLike<number> }
}

/** Kanıt parçalarından kare sırasıyla log-olasılık satırları; ilk K dışındaki semboller FLOOR alır. */
export function logProbRows(evidence: readonly EvidenceLike[]): Float64Array[] {
  const rows = new Map<number, Float64Array>()
  for (const e of evidence) {
    const P = e.posteriors
    if (!P) continue
    for (let f = 0; f < P.nFrames; f++) {
      const row = new Float64Array(VOCAB).fill(FLOOR)
      for (let k = 0; k < P.k; k++) row[P.ids[f * P.k + k]!] = Math.log(Math.max(P.probs[f * P.k + k]!, 1e-4))
      rows.set(P.startFrame + f, row)
    }
  }
  return [...rows.keys()].sort((a, b) => a - b).map((k) => rows.get(k)!)
}

const logAdd = (x: number, y: number) =>
  x === -Infinity ? y : y === -Infinity ? x : Math.max(x, y) + Math.log1p(Math.exp(-Math.abs(x - y)))

/** CTC ileri algoritması: log P(etiketler | ses). Ardışık aynı etiketler araya boşluk ister. */
export function ctcLogProb(rows: readonly Float64Array[], labels: readonly number[]): number {
  if (!rows.length || !labels.length) return -Infinity
  const ext = [0]
  for (const l of labels) ext.push(l, 0)
  const S = ext.length
  let a = new Float64Array(S).fill(-Infinity)
  a[0] = rows[0]![0]!
  a[1] = rows[0]![ext[1]!]!
  for (let t = 1; t < rows.length; t++) {
    const row = rows[t]!
    const b = new Float64Array(S).fill(-Infinity)
    for (let s = 0; s < S; s++) {
      let v = a[s]!
      if (s > 0) v = logAdd(v, a[s - 1]!)
      if (s > 1 && ext[s] !== 0 && ext[s] !== ext[s - 2]) v = logAdd(v, a[s - 2]!)
      b[s] = v + row[ext[s]!]!
    }
    a = b
  }
  return logAdd(a[S - 1]!, a[S - 2]!)
}

export interface WordScore {
  /** En kötü konumdaki marj (nat); > 0 ise her konumda hedef 1. */
  margin: number
  /** En zayıf konum (encodeItem dizisinde) ve onu geçen/ona en yakın rakip sembol. */
  weakest: { pos: number; rival: string } | null
  ok: boolean
}

export function scoreWord(rows: readonly Float64Array[], target: readonly number[]): WordScore {
  const base = ctcLogProb(rows, target)
  if (base === -Infinity || rows.length < target.length) return { margin: -Infinity, weakest: null, ok: false }
  let margin = Infinity
  let weakest: WordScore['weakest'] = null
  for (let pos = 0; pos < target.length; pos++) {
    for (const c of VOWELS.includes(target[pos]!) ? VOWELS : CONS) {
      if (c === target[pos]) continue
      const seq = target.slice()
      seq[pos] = c
      const m = base - ctcLogProb(rows, seq)
      if (m < margin) {
        margin = m
        weakest = { pos, rival: SYMBOLS[c]! }
      }
    }
  }
  return { margin, weakest, ok: margin >= MARGIN_OK }
}

/** Kanıt + hedef → karar. Envanter uyuşmazsa (başka model) karar verilmez. */
export function checkWord(evidence: readonly EvidenceLike[], item: Item): WordScore {
  if (evidence.some((e) => e.inventory && e.inventory !== INVENTORY)) return { margin: -Infinity, weakest: null, ok: false }
  return scoreWord(logProbRows(evidence), encodeItem(item))
}
