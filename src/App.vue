<script setup lang="ts">
import { useLocalStorage } from '@vueuse/core'
import { computed, ref, watch } from 'vue'
import AppHeader from './components/AppHeader.vue'
import { useSpeech } from './composables/useSpeech'
import { useWordCheck, type CheckResult } from './composables/useWordCheck'
import { HAREKE_NAME, makePage, type Item, type Lesson, type Mode } from './lib/letters'

type Kind = '2' | '3' | 'kelime'
const kind = useLocalStorage<Kind>('elifba:kind', '2')
const mode = useLocalStorage<Mode>('elifba:mode', 'ustun')

const kindItems = [
  { label: '2 harf', value: '2' },
  { label: '3 harf', value: '3' },
  { label: 'Kelimeler', value: 'kelime' },
]
const modeItems = [
  { label: HAREKE_NAME.ustun, value: 'ustun' },
  { label: HAREKE_NAME.esre, value: 'esre' },
  { label: HAREKE_NAME.otre, value: 'otre' },
  { label: 'Karışık', value: 'karisik' },
]

const lesson = computed<Lesson>(() =>
  kind.value === 'kelime'
    ? { id: 'kelime', kind: 'kelime' }
    : { id: `${kind.value}-${mode.value}`, kind: 'harf', length: kind.value === '3' ? 3 : 2, mode: mode.value },
)

const page = ref<Item[]>([])
const revealed = ref(new Set<number>())
const showAll = useLocalStorage('elifba:showAll', false)

const speech = useSpeech()
const wc = useWordCheck()
// Deneysel sesli denetim yalnız Kur'an kelimelerinde (heceler için motor ölçümde tutmadı: README). Model ilk mikrofona
// dokunuşta iner; burada yalnız JS modülü önceden yüklenir (iOS'ta mikrofon dokunmayla eşzamanlı açılmalı).
const checking = computed(() => kind.value === 'kelime' && wc.status.value !== 'unsupported')
watch(checking, (on) => (on ? wc.preload() : wc.reset()), { immediate: true })

function newPage() {
  page.value = makePage(lesson.value, 12)
  revealed.value = new Set()
  wc.reset()
}

function resultText(r: CheckResult): string {
  if (!r.heard) return 'Ses duyulmadı, bir daha dene'
  return r.ok ? 'Doğru okudun' : 'Okunuşu dinle, bir daha dene'
}

/** Okunuş açık mı: hepsi, dokunulan kart ya da model emin olamadıysa (öğrenci neye bakacağını görsün). */
function isOpen(i: number): boolean {
  const r = wc.results.value.get(i)
  return showAll.value || revealed.value.has(i) || (!!r && r.heard && !r.ok)
}
watch(() => lesson.value.id, newPage, { immediate: true })

function toggle(i: number) {
  const s = new Set(revealed.value)
  if (s.has(i)) s.delete(i)
  else s.add(i)
  revealed.value = s
}

const checkHint = computed(() => {
  switch (wc.status.value) {
    case 'loading':
      return `Ses modeli hazırlanıyor… %${wc.loadPercent.value} (bir kez iner, ~25 MB)`
    case 'listening':
      return 'Dinliyorum: kelimeyi bir kez okuyun, susunca biter.'
    case 'checking':
      return 'Kontrol ediliyor…'
    case 'mic-denied':
      return 'Mikrofon izni verilmedi. Tarayıcı ayarlarından bu siteye izin verin.'
    case 'error':
      return `Ses modeli çalışmadı: ${wc.errorDetail.value ?? 'bilinmeyen hata'}`
    default:
      return 'Mikrofona dokunup kelimeyi okuyun (deneysel; ses cihazdan çıkmaz).'
  }
})
const hintError = computed(() => wc.status.value === 'mic-denied' || wc.status.value === 'error')

const lessonTitle = computed(() =>
  kind.value === 'kelime'
    ? "Kur'an'dan 3 harfli kelimeler"
    : `${kind.value} harfli · ${modeItems.find((m) => m.value === mode.value)?.label}`,
)
</script>

<template>
  <UApp>
    <AppHeader />
    <main class="max-w-3xl mx-auto px-4 pt-5 pb-[calc(env(safe-area-inset-bottom)+7rem)] space-y-5">
      <section class="space-y-3">
        <UTabs v-model="kind" :items="kindItems" :content="false" color="primary" class="w-full" />
        <UTabs
          v-if="kind !== 'kelime'"
          v-model="mode"
          :items="modeItems"
          :content="false"
          variant="link"
          color="neutral"
          size="sm"
          class="w-full"
        />
      </section>

      <section class="space-y-1">
        <div class="flex items-center gap-2">
          <h1 class="text-sm font-medium text-toned">{{ lessonTitle }}</h1>
          <USwitch v-model="showAll" label="Okunuşlar" size="sm" class="ms-auto" />
        </div>
        <p v-if="checking" class="text-xs" :class="hintError ? 'text-error' : 'text-dimmed'" role="status">
          {{ checkHint }}
        </p>
      </section>

      <section dir="rtl" class="grid grid-cols-2 sm:grid-cols-3 gap-3">
        <div
          v-for="(item, i) in page"
          :key="item.ar + i"
          class="relative rounded-lg border bg-default/60 hover:border-primary/60 transition-colors"
          :class="[
            wc.results.value.get(i)?.ok ? 'border-success/70' : 'border-default',
            checking && wc.active.value === i && wc.status.value === 'listening' && 'ring-2 ring-primary animate-pulse',
          ]"
        >
          <button
            type="button"
            class="w-full pt-3 pb-2 px-2 flex flex-col items-center gap-1 cursor-pointer"
            :aria-label="`${item.ar}: okunuşu ${isOpen(i) ? 'gizle' : 'göster'}`"
            @click="toggle(i)"
          >
            <span class="quran text-5xl sm:text-6xl leading-[2.2] pb-2 text-highlighted">{{ item.ar }}</span>
            <span
              dir="ltr"
              class="h-6 mt-1 text-base font-medium tracking-wide"
              :class="isOpen(i) ? 'text-primary' : 'text-dimmed/40'"
            >
              {{ isOpen(i) ? item.read : '· · ·' }}
            </span>
          </button>
          <UButton
            v-if="speech.available.value"
            icon="i-lucide-volume-2"
            :color="speech.speaking.value === item.ar ? 'primary' : 'neutral'"
            variant="ghost"
            size="xs"
            class="absolute top-1 left-1"
            :aria-label="`${item.read} dinle`"
            @click="speech.speak(item.ar)"
          />
          <template v-if="checking">
            <UButton
              :icon="wc.active.value === i && wc.status.value === 'listening' ? 'i-lucide-square' : 'i-lucide-mic'"
              :color="wc.active.value === i ? 'primary' : 'neutral'"
              :loading="wc.active.value === i && (wc.status.value === 'loading' || wc.status.value === 'checking')"
              :disabled="wc.active.value !== null && wc.active.value !== i"
              variant="ghost"
              size="xs"
              class="absolute top-1 right-1"
              :aria-label="
                wc.active.value === i && wc.status.value === 'listening' ? 'Dinlemeyi bitir' : `${item.read} oku, dinlesin`
              "
              @click="wc.check(i, item)"
            />
            <p
              v-if="wc.active.value === i && wc.status.value === 'loading'"
              dir="ltr"
              class="pb-2 -mt-1 text-xs text-center text-dimmed"
            >
              Hazırlanıyor %{{ wc.loadPercent.value }}
            </p>
            <p
              v-else-if="wc.results.value.get(i)"
              dir="ltr"
              class="pb-2 -mt-1 flex items-center justify-center gap-1 text-xs font-medium"
              :class="wc.results.value.get(i)!.ok ? 'text-success' : 'text-dimmed'"
              role="status"
            >
              <UIcon v-if="wc.results.value.get(i)!.ok" name="i-lucide-check" class="size-3.5" />
              {{ resultText(wc.results.value.get(i)!) }}
            </p>
          </template>
        </div>
      </section>

      <p class="text-xs text-dimmed text-center">Sağdan sola okuyun · takıldığınız karta dokunun</p>
    </main>

    <footer
      class="fixed bottom-0 inset-x-0 z-20 backdrop-blur-md bg-default/80 border-t border-default/60 pb-[env(safe-area-inset-bottom)]"
    >
      <div class="max-w-3xl mx-auto px-4 py-3 flex items-center">
        <UButton icon="i-lucide-refresh-cw" label="Yeni sayfa" class="ms-auto" @click="newPage" />
      </div>
    </footer>
  </UApp>
</template>
