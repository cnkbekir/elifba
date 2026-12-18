import { onBeforeUnmount, ref } from 'vue'

/**
 * Cihazın Arapça sesiyle (Web Speech API) okutma. Ses listesi bazı tarayıcılarda geç gelir (`voiceschanged`).
 * Arapça ses yoksa `available` false kalır ve düğme gizlenir.
 */
export function useSpeech() {
  const synth = typeof window !== 'undefined' ? window.speechSynthesis : undefined
  const voice = ref<SpeechSynthesisVoice | null>(null)
  const available = ref(false)
  const speaking = ref<string | null>(null)

  const pickVoice = () => {
    const voices = synth?.getVoices() ?? []
    voice.value =
      voices.find((v) => v.lang.toLowerCase().startsWith('ar') && v.localService) ??
      voices.find((v) => v.lang.toLowerCase().startsWith('ar')) ??
      null
    available.value = !!voice.value
  }
  pickVoice()
  synth?.addEventListener('voiceschanged', pickVoice)
  onBeforeUnmount(() => {
    synth?.removeEventListener('voiceschanged', pickVoice)
    synth?.cancel()
  })

  function speak(text: string) {
    if (!synth || !voice.value) return
    synth.cancel()
    const u = new SpeechSynthesisUtterance(text)
    u.voice = voice.value
    u.lang = voice.value.lang
    u.rate = 0.6
    u.onend = u.onerror = () => {
      if (speaking.value === text) speaking.value = null
    }
    speaking.value = text
    synth.speak(u)
  }

  return { available, speaking, speak }
}
