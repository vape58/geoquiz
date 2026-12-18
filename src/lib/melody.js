// Реальные записи: официальные 30-секундные отрывки iTunes (m4a) играются
// обычным HTMLAudioElement. Отрывок можно оборвать на любой секунде — так
// работает механика «с каждой ошибкой фрагмент длиннее».

let audioEl = null
let audioTimer = null
let audioHandler = null
let audioStartHandler = null

export function stopAudio() {
  if (audioTimer) {
    clearTimeout(audioTimer)
    audioTimer = null
  }
  if (!audioEl) return
  const element = audioEl
  audioEl = null
  if (audioHandler) {
    element.removeEventListener('ended', audioHandler)
    element.removeEventListener('error', audioHandler)
    audioHandler = null
  }
  if (audioStartHandler) {
    element.removeEventListener('playing', audioStartHandler)
    audioStartHandler = null
  }
  try {
    element.pause()
    element.removeAttribute('src')
    element.load()
  } catch {
    /* элемент уже выгружен */
  }
}

// seconds — сколько секунд играть (undefined — весь отрывок).
export function playAudio(
  song,
  { seconds, volume = 0.9, onEnd, onError, onBlocked } = {},
) {
  stopAudio()

  if (typeof Audio === 'undefined' || !song?.audio) {
    onError?.()
    return { duration: 0, stop: stopAudio }
  }

  const element = new Audio()
  element.preload = 'auto'
  element.volume = volume
  element.src = song.audio
  audioEl = element

  let settled = false
  const limit = Number.isFinite(seconds) && seconds > 0 ? seconds : null

  const finish = () => {
    if (settled) return
    settled = true
    if (audioTimer) {
      clearTimeout(audioTimer)
      audioTimer = null
    }
    stopAudio()
    onEnd?.()
  }

  const fail = () => {
    if (settled) return
    settled = true
    if (audioTimer) {
      clearTimeout(audioTimer)
      audioTimer = null
    }
    stopAudio()
    onError?.()
  }

  audioHandler = (event) => {
    if (event.type === 'ended') finish()
    else fail()
  }
  element.addEventListener('ended', audioHandler)
  element.addEventListener('error', audioHandler)

  // Отсчёт секунд начинаем с реального старта звука, иначе медленная
  // загрузка «съест» весь короткий фрагмент.
  const onPlaying = () => {
    if (!limit || audioTimer || settled) return
    audioTimer = setTimeout(finish, limit * 1000)
  }
  audioStartHandler = onPlaying
  element.addEventListener('playing', onPlaying)

  const played = element.play()
  if (played && typeof played.catch === 'function') {
    played.catch((error) => {
      if (error?.name === 'NotAllowedError' || error?.name === 'AbortError') {
        settled = true
        stopAudio()
        onBlocked?.()
        return
      }
      fail()
    })
  }

  return { duration: limit || 30, stop: stopAudio }
}
