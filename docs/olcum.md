# Tilawa'nın elifba düzeyindeki ölçümü

Sesli denetimin neden yalnız kelimelerde, neden deneysel olduğu ve eşiğin (`src/lib/wordcheck.ts`, `MARGIN_OK = 1.5`)
nereden geldiği. Kayıtlar tek yetişkin ses (insan) ve cihaz TTS'i; ses dosyaları depoda değil.

Yöntem: kaydın Tilawa kanıtı üzerinde hedefe göre CTC puanlaması. Her konumda hedef harf/hareke bütün rakipleriyle
(28 harf ya da 6 ünlü) değiştirilip olasılıkları karşılaştırılır; tablodaki sayı, hedefin 1. sırada olduğu konum sayısı.

## 2026-12-08, Tilawa 2.1.0 (v2 modelleri)

| kayıt   | full  | lite  | full, inter1 |
| ------- | ----- | ----- | ------------ |
| İhlas 1 | 16/16 | 16/16 | 16/16        |
| كَتَبَ     | 3/6   | 3/6   | 3/6          |
| بَ بِ بُ   | 2/6   | 2/6   | 3/6          |
| بَبِبُ     | 1/6   | 1/6   | 1/6          |

Ayet düzeyinde kesin; hecede hedef harf çoğu zaman 3.–16. sırada (ب→ف/م/ط, ك→ف/ء, ت→ط), kısa/uzun ünlü ayrımı da
tutmuyor.

## 2026-12-18, Tilawa 2.5.1 (v3 modelleri, V5 kelime doğrulayıcı)

| kayıt              | v2    | v3    | v3 inter1 | V5 doğrulayıcı (bağlamsız) |
| ------------------ | ----- | ----- | --------- | -------------------------- |
| insan İhlas 1      | 16/16 | 16/16 | 16/16     | 13/16                      |
| insan كَتَبَ          | 3/6   | 3/6   | 3/6       | 4/6                        |
| insan بَ بِ بُ        | 2/6   | 4/6   | 4/6       | 1/6                        |
| insan بَبِبُ          | 1/6   | 1/6   | 2/6       | 1/6                        |
| TTS بَا بِي بُو (med) | 2/6   | 3/6   | 3/6       | 3/6                        |

v3 hecede biraz daha iyi, ama insan sesinde hedef çoğu konumda hâlâ 1. değil. V5 doğrulayıcı önceki/sonraki kelimeyle
birlikte çalışmak üzere eğitildiği için tek başına okunan kelimede daha kötü.

## Kelime denetimi eşiği (v3 lite, ana çıktı)

Karar ölçütü: en zayıf konumdaki marj (nat). 12 kayıtta her kayıt kendi hedefine ve okunmayan hedeflere (listedeki diğer
kelimeler, tek harf/hareke değişikli bütün varyantlar) karşı puanlandı:

- Okunmayan hedeflere verilen en yüksek marj **0,33** (full modelde 1,0: eşik bu yüzden lite içindir).
- Doğru TTS كَتَبَ **3,27**, رَبِّ 3,28; ayetler 5+.
- İnsan sesinin kısa kayıtları negatif kaldı (كَتَبَ −4,0, بَ بِ بُ −2,4).

Eşik 1,5: ölçülen hiçbir yanlış hedef kabul edilmiyor, ama tek konuşmacının kısa okumaları da geçmiyor. Bu yüzden
uygulama yalnız emin olunca "Doğru okudun" der, yoksa okunuşu açıp tekrar denetir; hiçbir zaman "yanlış" demez.
Farklı seslerden kayıtlarla yeniden ölçülmeli.
