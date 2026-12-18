import { onBeforeUnmount, ref } from 'vue'

const MAX_MS = 60_000

/** Kendini kaydet ve dinle: MediaRecorder ile cihazda kayıt; ses hiçbir yere gönderilmez. */
export function useRecorder() {
  const supported = typeof window !== 'undefined' && 'MediaRecorder' in window && !!navigator.mediaDevices?.getUserMedia
  const recording = ref(false)
  const url = ref<string | null>(null)
  const error = ref<string | null>(null)
  let recorder: MediaRecorder | null = null
  let stream: MediaStream | null = null
  let timer: ReturnType<typeof setTimeout> | undefined

  function clear() {
    if (url.value) URL.revokeObjectURL(url.value)
    url.value = null
  }

  function release() {
    clearTimeout(timer)
    stream?.getTracks().forEach((t) => t.stop())
    stream = null
  }

  async function start() {
    error.value = null
    clear()
    try {
      stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true } })
    } catch (e) {
      error.value =
        e instanceof DOMException && e.name === 'NotAllowedError'
          ? 'Mikrofon izni verilmedi. Tarayıcı ayarlarından bu siteye izin verin.'
          : 'Mikrofon açılamadı.'
      return
    }
    const chunks: Blob[] = []
    recorder = new MediaRecorder(stream)
    recorder.ondataavailable = (e) => e.data.size && chunks.push(e.data)
    recorder.onstop = () => {
      release()
      recording.value = false
      if (chunks.length) url.value = URL.createObjectURL(new Blob(chunks, { type: recorder?.mimeType || 'audio/webm' }))
    }
    recorder.start()
    recording.value = true
    timer = setTimeout(stop, MAX_MS)
  }

  function stop() {
    if (recorder?.state === 'recording') recorder.stop()
  }

  onBeforeUnmount(() => {
    stop()
    release()
    clear()
  })

  return { supported, recording, url, error, start, stop, clear }
}
