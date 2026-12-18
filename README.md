# Elifba

Kur'an elifbası alıştırmaları: 2 ve 3 harfli harekeli heceler (üstün, esre, ötre, karışık) ve Kur'an'dan 3 harfli
kelimeler. Kartlara dokununca Türkçe okunuş açılır; cihazın Arapça sesiyle dinlenir. Kelimelerde
deneysel sesli denetim var (aşağıda). "Kendini kaydet" kaldırıldı: karşılaştıracak güvenilir bir doğru ses olmadan işe
yaramıyordu.

Canlı: https://elifba.bekir.dev · Ezber çalışması: https://ezber.bekir.dev

## Geliştirme

[Vite+](https://viteplus.dev) (`vp`) + Vue 3 + TypeScript + Nuxt UI v4.

```bash
npm i
npm run dev
npm test           # okunuş kuralları, sayfa üreteci, kelime puanlama (src/lib/*.test.ts)
npx vp check       # biçim + lint + tip denetimi
npm run build
npm run deploy     # build + wrangler deploy (elifba.bekir.dev custom domain)
```

## Sesli denetim (deneysel, yalnız kelimeler)

"Kelimeler" dersinde her kartta mikrofon düğmesi var (model ilk dokunuşta iner): kelime okunur, susunca kayıt biter,
[Tilawa](https://tilawa.dev) 2.5.1 (v3 lite modeli, ~25 MB, tarayıcıda çalışır; ses cihazdan çıkmaz, telemetri kapalı)
ham kanıtı verir ve `src/lib/wordcheck.ts` kelimeyi hedefe göre puanlar: her konumda hedef harf/hareke bütün rakipleriyle
CTC olasılığında yarışır, en zayıf konumun marjı 1,5 nat'ı geçerse **Doğru okudun**, geçmezse
kartın okunuşu açılır ve **Okunuşu dinle, bir daha dene** yazar. Motor hece/kelime düzeyinde güvenilir olmadığı için
uygulama hiçbir zaman "yanlış" demez.

Ölçüm ([docs/olcum.md](docs/olcum.md), 2026-12-18): 12 kayıtta okunmayan hiçbir hedef kelime ya da tek harf/hareke
değişikli varyant kabul edilmedi (en yüksek marj 0,33); doğru TTS كَتَبَ 3,27. Ama tek yetişkin sesin kısa kayıtları
eşiği geçmedi, yani gerçek kullanımda çoğu zaman "emin olamadım" çıkması beklenir. v3 ve 2.5'in V5 kelime doğrulayıcısı
2-3 harfli hecelerde 2.1.0'a göre belirgin bir iyileşme getirmedi; heceler için denetim bu yüzden yok.

```bash
npm run build && npx wrangler dev --port 8798 --local
node scripts/e2e-word.mjs kayit.wav كَتَبَ   # WAV (16 kHz mono) sahte mikrofon olarak çalınır
```

## Okunuş kuralları

`src/lib/letters.ts` başındaki açıklama: ince harflerde e·i·ü, kalın harflerde (ح خ ر ص ض ط ظ ع غ ق) a·ı·u, ra'nın esresi
ince; heceleme harf harf yapılır (خَلَقَ → ha-le-ka).

## Lisanslar

Kod MIT (`LICENSE`). [Tilawa](https://tilawa.dev) (MIT, `node_modules/@tilawa/core/NOTICE.md`; model ve Kur'an
referansı tilawa.dev'den iner), Amiri Quran ve Inter yazı tipleri (OFL).
