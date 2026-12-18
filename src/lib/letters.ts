// Elifba harfleri, harekeler ve Türkçe okunuşlar; 2-3 harfli alıştırma üreteci. Saf modül (DOM yok), letters.test.ts.
//
// Okunuş kuralları (Türkiye'deki elifba geleneği):
// - İnce harflerde üstün "e", esre "i", ötre "ü": بَ be, بِ bi, بُ bü.
// - Kalın harflerde (ح خ ر ص ض ط ظ ع غ ق) üstün "a", esre "ı", ötre "u": صَ sa, صِ sı, صُ su.
//   Ra'nın esresi ince okunur: رِ ri.
// - Elif harekeyi hemzeyle taşır: أَ e, إِ i, أُ ü. Ayn'ın Türkçede ünsüzü yazılmaz: عَ a.

export type Hareke = 'ustun' | 'esre' | 'otre'

export interface Letter {
  /** Elifba sırasındaki yalın biçim (elif için ا). */
  ar: string
  name: string
  /** Türkçe okunuştaki ünsüz; elif ve ayn için boş. */
  cons: string
  kalin: boolean
}

export const HAREKE_MARK: Record<Hareke, string> = { ustun: 'َ', esre: 'ِ', otre: 'ُ' }
export const HAREKE_NAME: Record<Hareke, string> = { ustun: 'Üstün', esre: 'Esre', otre: 'Ötre' }
const VOWEL: Record<Hareke, [ince: string, kalin: string]> = { ustun: ['e', 'a'], esre: ['i', 'ı'], otre: ['ü', 'u'] }

const L = (ar: string, name: string, cons: string, kalin = false): Letter => ({ ar, name, cons, kalin })

export const LETTERS: readonly Letter[] = [
  L('ا', 'Elif', ''),
  L('ب', 'Be', 'b'),
  L('ت', 'Te', 't'),
  L('ث', 'Se', 's'),
  L('ج', 'Cim', 'c'),
  L('ح', 'Ha', 'h', true),
  L('خ', 'Hı', 'h', true),
  L('د', 'Dal', 'd'),
  L('ذ', 'Zel', 'z'),
  L('ر', 'Ra', 'r', true),
  L('ز', 'Ze', 'z'),
  L('س', 'Sin', 's'),
  L('ش', 'Şın', 'ş'),
  L('ص', 'Sad', 's', true),
  L('ض', 'Dad', 'd', true),
  L('ط', 'Tı', 't', true),
  L('ظ', 'Zı', 'z', true),
  L('ع', 'Ayn', '', true),
  L('غ', 'Ğayn', 'ğ', true),
  L('ف', 'Fe', 'f'),
  L('ق', 'Kaf', 'k', true),
  L('ك', 'Kef', 'k'),
  L('ل', 'Lam', 'l'),
  L('م', 'Mim', 'm'),
  L('ن', 'Nun', 'n'),
  L('و', 'Vav', 'v'),
  L('ه', 'He', 'h'),
  L('ي', 'Ye', 'y'),
]

const byAr = new Map(LETTERS.map((l) => [l.ar, l]))
const ELIF_CARRIER: Record<Hareke, string> = { ustun: 'أ', esre: 'إ', otre: 'أ' }

export interface Syllable {
  letter: Letter
  hareke: Hareke
}

export interface Item {
  syllables: Syllable[]
  /** Harekeli Arapça yazım. */
  ar: string
  /** Türkçe okunuş, heceler tireyle: "ke-te-be". */
  read: string
}

export function syllableAr({ letter, hareke }: Syllable): string {
  return (letter.ar === 'ا' ? ELIF_CARRIER[hareke] : letter.ar) + HAREKE_MARK[hareke]
}

export function syllableRead({ letter, hareke }: Syllable): string {
  const kalin = letter.kalin && !(letter.ar === 'ر' && hareke === 'esre')
  return letter.cons + VOWEL[hareke][kalin ? 1 : 0]
}

export function makeItem(syllables: Syllable[]): Item {
  return {
    syllables,
    ar: syllables.map(syllableAr).join(''),
    read: syllables.map(syllableRead).join('-'),
  }
}

/** Harekeli metni hecelere ayırır (her harfin ardından tek hareke). Hemzeli elifler (أ إ) elif sayılır. */
export function parse(text: string): Item {
  const marks = new Map(Object.entries(HAREKE_MARK).map(([h, m]) => [m, h as Hareke]))
  // Kod noktası bazında bölmek istenen şey: harf ve hareke ayrı kod noktaları (grafem birleştirmesi yanlış olur).
  // oxlint-disable-next-line typescript/no-misused-spread
  const chars = [...text.normalize('NFC')]
  const syllables: Syllable[] = []
  for (let i = 0; i < chars.length; i += 2) {
    const base = chars[i] === 'أ' || chars[i] === 'إ' ? 'ا' : chars[i]
    const letter = byAr.get(base)
    const hareke = marks.get(chars[i + 1])
    if (!letter || !hareke) throw new Error(`çözülemedi: ${text} (${i}. karakter)`)
    syllables.push({ letter, hareke })
  }
  return makeItem(syllables)
}

/** Kur'an'da geçen, harekesi yalnız üstün/esre/ötre olan 3 harfli fiiller (sükûn, şedde, med yok). */
export const WORDS: readonly string[] = [
  'خَلَقَ',
  'كَتَبَ',
  'نَصَرَ',
  'فَتَحَ',
  'جَعَلَ',
  'ذَهَبَ',
  'سَأَلَ',
  'أَمَرَ',
  'رَزَقَ',
  'وَعَدَ',
  'نَظَرَ',
  'صَبَرَ',
  'شَكَرَ',
  'حَكَمَ',
  'كَفَرَ',
  'ظَلَمَ',
  'غَفَرَ',
  'دَخَلَ',
  'خَرَجَ',
  'ضَرَبَ',
  'طَلَبَ',
  'عَمِلَ',
  'عَلِمَ',
  'سَمِعَ',
  'حَسِبَ',
  'قُتِلَ',
  'خُلِقَ',
  'ذُكِرَ',
  'جُمِعَ',
  'قَتَلَ',
]

export type Length = 2 | 3
export type Mode = Hareke | 'karisik'

export interface Lesson {
  id: string
  kind: 'harf' | 'kelime'
  length?: Length
  mode?: Mode
}

/**
 * Bir sayfa alıştırma: `count` adet, sayfada tekrar etmeyen öğe. Ardışık aynı harf yok (بَبَ gibi), çünkü yazıda
 * şeddeyle karışır ve elifbanın bu basamağında öğretilmez.
 */
export function makePage(lesson: Lesson, count = 12, rng: () => number = Math.random): Item[] {
  const pick = <T>(xs: readonly T[]) => xs[Math.floor(rng() * xs.length)]!
  if (lesson.kind === 'kelime') {
    const pool = [...WORDS]
    for (let i = pool.length - 1; i > 0; i--) {
      const j = Math.floor(rng() * (i + 1))
      ;[pool[i], pool[j]] = [pool[j]!, pool[i]!]
    }
    return pool.slice(0, count).map(parse)
  }
  const length = lesson.length ?? 2
  const mode = lesson.mode ?? 'ustun'
  const harekes: Hareke[] = mode === 'karisik' ? ['ustun', 'esre', 'otre'] : [mode]
  const seen = new Set<string>()
  const out: Item[] = []
  for (let guard = 0; out.length < count && guard < count * 50; guard++) {
    const syllables: Syllable[] = []
    for (let k = 0; k < length; k++) {
      let letter: Letter
      do letter = pick(LETTERS)
      while (k > 0 && letter === syllables[k - 1]!.letter)
      syllables.push({ letter, hareke: pick(harekes) })
    }
    // Karışık modda en az iki farklı hareke olsun; yoksa tek harekeli derslerle aynı kalır.
    if (mode === 'karisik' && new Set(syllables.map((s) => s.hareke)).size < 2) continue
    const item = makeItem(syllables)
    if (seen.has(item.ar)) continue
    seen.add(item.ar)
    out.push(item)
  }
  return out
}
