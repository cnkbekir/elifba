// Uçtan uca deneme (sesli denetim): mikrofon yerine bir WAV çalınır (getUserMedia değiştirilir), gerisi gerçek Tilawa.
// Kullanım: npm run build && npx wrangler dev --port 8798 --local
//           node scripts/e2e-word.mjs <wav> <kelime> [çıktı.png] [adres]
//   ör.     node scripts/e2e-word.mjs ../ezber-elifba-deneme/wav/tts-kataba.wav كَتَبَ
import { readFileSync } from 'node:fs'
import { chromium } from 'playwright'

const [wav, word, png, base = 'http://localhost:8798'] = process.argv.slice(2)
if (!wav || !word) {
  console.error('kullanım: node scripts/e2e-word.mjs <wav> <kelime> [png] [adres]')
  process.exit(2)
}

const browser = await chromium.launch({ args: ['--autoplay-policy=no-user-gesture-required'] })
const ctx = await browser.newContext({ viewport: { width: 430, height: 932 }, deviceScaleFactor: 2, permissions: ['microphone'] })
const page = await ctx.newPage()
await page.route('**/__test-audio.wav', (r) => r.fulfill({ body: readFileSync(wav), contentType: 'audio/wav' }))
await page.addInitScript(() => {
  localStorage.setItem('elifba:kind', 'kelime')
  localStorage.setItem('elifba:check', 'true')
  navigator.mediaDevices.getUserMedia = async () => {
    const ac = new AudioContext()
    const buf = await ac.decodeAudioData(await (await fetch('/__test-audio.wav')).arrayBuffer())
    const src = ac.createBufferSource()
    src.buffer = buf
    const dest = ac.createMediaStreamDestination()
    src.connect(dest)
    // Ses, dinleme başlayınca çalınır (betik __startAudio'yu çağırır).
    window.__startAudio = () => src.start(ac.currentTime + 0.3)
    return dest.stream
  }
})
const logs = []
page.on('console', (m) => ['error', 'warning'].includes(m.type()) && logs.push(`${m.type()}: ${m.text().slice(0, 300)}`))
page.on('pageerror', (e) => logs.push(`pageerror: ${e.message}`))

await page.goto(base, { waitUntil: 'networkidle' })
// Sayfa rastgele: kelime görünene kadar yeni sayfa.
const card = page.locator('section[dir=rtl] > div').filter({ hasText: word })
for (let i = 0; i < 40 && !(await card.count()); i++) await page.getByRole('button', { name: 'Yeni sayfa' }).click()
if (!(await card.count())) throw new Error(`${word} sayfada çıkmadı`)
const t0 = Date.now()
await card.getByRole('button', { name: /oku, dinlesin/ }).click()
await card.getByRole('button', { name: 'Dinlemeyi bitir' }).waitFor({ timeout: 180000 })
console.log('dinlemeye geçiş', ((Date.now() - t0) / 1000).toFixed(1), 'sn')
await page.evaluate(() => window.__startAudio())
const status = card.getByRole('status')
await status.waitFor({ timeout: 20000 })
console.log('sonuç:', (await status.innerText()).trim(), '|', ((Date.now() - t0) / 1000).toFixed(1), 'sn')
if (png) {
  await card.screenshot({ path: png.replace(/\.png$/, '-kart.png') })
  await page.evaluate(() => window.scrollTo(0, 0))
  await page.screenshot({ path: png })
}
if (logs.length) console.log(logs.join('\n'))
await browser.close()
