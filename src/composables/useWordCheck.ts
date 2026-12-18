// Deneysel kelime denetimi (Tilawa 2.5.1). Tilawa ve onnxruntime-web dinamik import ile yalnız denetim açılınca yüklenir;
// lite model (~25 MB), referans ve ORT WASM https://tilawa.dev/v3/'ten iner, Cache API'de kalır. Ses cihazdan çıkmaz:
// model tarayıcıda çalışır, telemetri kapalı. Motorun Kur'an takibi kullanılmaz; yalnız ham kanıt (recordEvidence)
// alınıp src/lib/wordcheck.ts ile hedef kelimeye göre puanlanır.
import { onScopeDispose, ref, shallowRef } from 'vue'
import type { Microphone, PreparedMicrophone, Tilawa } from '@tilawa/core/web'
import type { TilawaSession } from '@tilawa/core'
import type { Item } from '../lib/letters'
import { checkWord, type WordScore } from '../lib/wordcheck'

export type CheckStatus = 'idle' | 'loading' | 'listening' | 'checking' | 'unsupported' | 'mic-denied' | 'error'
export type CheckResult = WordScore & { heard: boolean }

/** Konuşma eşiği (dBFS), konuşmadan sonra bu kadar sessizlik olunca kayıt biter; en uzun kayıt. */
const SPEECH_DB = -42
const TAIL_MS = 900
const NO_SPEECH_MS = 4000
const MAX_MS = 6000

let tilawaPromise: Promise<Tilawa> | null = null
let webModule: typeof import('@tilawa/core/web') | null = null
const webModulePromise = () =>
  import('@tilawa/core/web').then((m) => {
    webModule = m
    return m
  })

function supported(g: typeof globalThis = globalThis): boolean {
  return (
    !!g.isSecureContext &&
    typeof g.navigator?.mediaDevices?.getUserMedia === 'function' &&
    typeof g.AudioWorkletNode === 'function' &&
    !!g.WebAssembly &&
    !!g.caches
  )
}

export function useWordCheck() {
  const status = ref<CheckStatus>(supported() ? 'idle' : 'unsupported')
  const active = ref<number | null>(null)
  const loadPercent = ref(0)
  const results = shallowRef(new Map<number, CheckResult>())
  const errorDetail = ref<string | null>(null)

  let generation = 0
  let mic: Microphone | null = null
  let session: TilawaSession | null = null
  let timer: ReturnType<typeof setInterval> | undefined
  let pending: { i: number; item: Item; heard: () => boolean } | null = null

  function loadTilawa(): Promise<Tilawa> {
    tilawaPromise ??= webModulePromise()
      .then(({ createTilawa }) =>
        createTilawa({
          tier: 'lite', // eşik (MARGIN_OK) lite modelle ölçüldü
          threads: 1,
          providers: ['wasm'],
          telemetry: false,
          recordEvidence: true,
          onProgress: (p) => {
            const [base, w] = p.stage === 'model' ? [0, 0.7] : p.stage === 'reference' ? [0.7, 0.15] : [0.85, 0.15]
            loadPercent.value = Math.min(100, Math.round((base + w * p.fraction) * 100))
          },
        }),
      )
      .catch((e) => {
        tilawaPromise = null
        throw e
      })
    return tilawaPromise
  }

  /** Açılışta yalnız JS modülü: check() içinde prepareMicrophone() dokunmayla eşzamanlı çağrılabilsin (iOS). */
  function preload() {
    if (!webModule && supported()) void webModulePromise().catch(() => {})
  }

  function setResult(i: number, r: CheckResult | null) {
    const m = new Map(results.value)
    if (r) m.set(i, r)
    else m.delete(i)
    results.value = m
  }

  function teardown() {
    clearInterval(timer)
    const m = mic
    const s = session
    mic = null
    session = null
    if (m) void m.stop().catch(() => {})
    else if (s) void s.end().catch(() => {})
  }

  const busy = () => ['loading', 'listening', 'checking'].includes(status.value)

  /** Kartın "oku" düğmesi. Dinlerken aynı karta dokunmak kaydı bitirir. */
  async function check(i: number, item: Item) {
    if (status.value === 'listening' && active.value === i) return void finish()
    if (busy() || status.value === 'unsupported') return
    const gen = ++generation
    const stale = () => gen !== generation
    active.value = i
    errorDetail.value = null
    setResult(i, null)
    status.value = 'loading'
    let prepared: PreparedMicrophone | null = null
    try {
      prepared = (webModule ?? (await webModulePromise())).prepareMicrophone()
      const tilawa = await loadTilawa()
      if (stale()) return
      const s = tilawa.startFreeRecitation()
      session = s
      let heard = false
      let lastLoud = 0
      const t0 = Date.now()
      const p = prepared
      prepared = null // listen() sahiplenir
      const m = await tilawa.listen(s, {
        prepared: p,
        onLevel: (db) => {
          if (db > SPEECH_DB) {
            heard = true
            lastLoud = Date.now()
          }
        },
      })
      if (stale()) {
        void m.stop().catch(() => {})
        return
      }
      mic = m
      status.value = 'listening'
      timer = setInterval(() => {
        const now = Date.now()
        if ((heard && now - lastLoud > TAIL_MS) || (!heard && now - t0 > NO_SPEECH_MS) || now - t0 > MAX_MS) void finish()
      }, 100)
      pending = { i, item, heard: () => heard }
    } catch (e) {
      if (stale()) return
      teardown()
      active.value = null
      if ((e as { reason?: string }).reason === 'denied' || (e as Error).name === 'NotAllowedError') status.value = 'mic-denied'
      else {
        status.value = 'error'
        errorDetail.value = e instanceof Error ? e.message : String(e)
        console.error('[elifba]', e)
      }
    } finally {
      prepared?.release()
    }
  }

  async function finish() {
    if (status.value !== 'listening' || !pending) return
    clearInterval(timer)
    const gen = generation
    const { i, item, heard } = pending
    pending = null
    const m = mic
    const s = session
    mic = null
    session = null
    status.value = 'checking'
    try {
      await m?.stop()
      if (gen !== generation || !s) return
      const h = heard()
      setResult(i, { ...(h ? checkWord(s.evidence(), item) : { margin: -Infinity, weakest: null, ok: false }), heard: h })
      status.value = 'idle'
    } catch (e) {
      if (gen !== generation) return
      status.value = 'error'
      errorDetail.value = e instanceof Error ? e.message : String(e)
      console.error('[elifba]', e)
    } finally {
      if (gen === generation) active.value = null
    }
  }

  /** Yeni sayfa ya da ders: süren kaydı bırak, sonuçları sil. */
  function reset() {
    generation++
    pending = null
    teardown()
    active.value = null
    results.value = new Map()
    if (status.value !== 'unsupported') status.value = 'idle'
  }

  onScopeDispose(reset)

  return { status, active, loadPercent, results, errorDetail, preload, check, reset }
}
