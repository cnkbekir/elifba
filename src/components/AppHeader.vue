<script setup lang="ts">
import { HAREKE_MARK, LETTERS, syllableRead } from '../lib/letters'
</script>

<template>
  <header class="sticky top-0 z-20 backdrop-blur-md bg-default/70 border-b border-default/60 pt-[env(safe-area-inset-top)]">
    <div class="max-w-3xl mx-auto px-4 h-14 flex items-center gap-2">
      <div class="flex items-center gap-2 font-semibold text-highlighted">
        <img src="/favicon.svg" alt="" class="size-7" />
        <span class="text-lg tracking-tight">Elifba</span>
      </div>
      <div class="ms-auto flex items-center gap-1">
        <UModal title="Harfler" :ui="{ content: 'max-w-lg' }">
          <UButton icon="i-lucide-table-2" color="neutral" variant="ghost" aria-label="Harf tablosu" />
          <template #body>
            <div dir="rtl" class="grid grid-cols-4 sm:grid-cols-7 gap-2">
              <div v-for="l in LETTERS" :key="l.ar" class="rounded-md border border-default p-2 text-center">
                <div class="quran text-3xl leading-[1.8] text-highlighted">{{ l.ar }}</div>
                <div dir="ltr" class="text-xs text-toned">{{ l.name }}</div>
                <div dir="ltr" class="text-[11px] text-dimmed">
                  {{ syllableRead({ letter: l, hareke: 'ustun' }) }} · {{ syllableRead({ letter: l, hareke: 'esre' }) }} ·
                  {{ syllableRead({ letter: l, hareke: 'otre' }) }}
                </div>
              </div>
            </div>
            <p class="mt-4 text-sm text-toned">
              Harekeler: üstün <span class="quran text-lg">ـ{{ HAREKE_MARK.ustun }}</span>, esre
              <span class="quran text-lg">ـ{{ HAREKE_MARK.esre }}</span>, ötre
              <span class="quran text-lg">ـ{{ HAREKE_MARK.otre }}</span>. Kalın harflerde (ح خ ر ص ض ط ظ ع غ ق) a·ı·u,
              diğerlerinde e·i·ü okunur.
            </p>
          </template>
        </UModal>
        <UModal title="Nasıl çalışılır?" :ui="{ body: 'space-y-4 text-sm text-toned' }">
          <UButton icon="i-lucide-circle-help" color="neutral" variant="ghost" aria-label="Nasıl çalışılır?" />
          <template #body>
            <ol class="list-decimal ps-5 space-y-2">
              <li>Üstten dersi seçin: 2 harfli, 3 harfli ya da Kur'an'dan kelimeler; sonra hareke türünü.</li>
              <li>Satırları sağdan sola, hece hece okuyun. Takıldığınız karta dokunun; okunuşu açılır.</li>
              <li>
                <b>Kendini kaydet</b> ile sayfayı baştan sona okuyun, sonra kaydı dinleyip okunuşlarla karşılaştırın. Kayıt
                cihazınızda kalır, hiçbir yere gönderilmez.
              </li>
              <li><b>Yeni sayfa</b> aynı dersten yeni bir karışım getirir.</li>
              <li>
                <b>Kelimeler</b> dersinde <b>Sesli denetim</b> (deneysel) açılırsa karttaki mikrofona dokunup kelimeyi okuyun. Ses
                modeli bir kez iner (~25 MB) ve cihazınızda çalışır; ses hiçbir yere gönderilmez. Model emin olursa "Doğru okudun"
                der. "Emin olamadım" yanlış okudunuz demek değildir: tek kelimede model sık yanılır.
              </li>
            </ol>
            <p>
              Hoparlör düğmesi cihazınızın Arapça sesini kullanır; her cihazda bulunmaz ve tek hecelerde kusursuz değildir. Doğru
              telaffuz için bir hocadan dinlemenin yerini tutmaz.
            </p>
            <p>
              Ezber çalışması için:
              <ULink to="https://ezber.bekir.dev" target="_blank" class="text-primary">ezber.bekir.dev</ULink>
            </p>
          </template>
        </UModal>
        <UColorModeButton />
      </div>
    </div>
  </header>
</template>
