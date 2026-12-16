// Проверка ответа в режиме «Языки».
// Прощаем регистр, «ё», слово «язык», форму «по-японски» и мелкие опечатки.

function normalize(value) {
  return String(value)
    .toLowerCase()
    .replace(/ё/g, 'е')
    .replace(/язык\w*/g, '')
    .replace(/[^a-zа-я]/g, '')
}

function distance(a, b) {
  if (a === b) return 0
  if (!a.length) return b.length
  if (!b.length) return a.length

  let prev = Array.from({ length: b.length + 1 }, (_, i) => i)
  for (let i = 1; i <= a.length; i += 1) {
    const row = [i]
    for (let j = 1; j <= b.length; j += 1) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1
      row[j] = Math.min(prev[j] + 1, row[j - 1] + 1, prev[j - 1] + cost)
    }
    prev = row
  }
  return prev[b.length]
}

export function isLanguageMatch(input, answer) {
  const guess = normalize(input)
  const right = normalize(answer)
  if (!guess) return false
  if (guess === right) return true

  // «японск», «японски», «пояпонски» — тоже считаем верным ответом.
  const stem = right.replace(/(ий|ый|ой)$/, '')
  if (guess === stem || guess === `по${stem}и` || guess === `${stem}и`) return true

  // Небольшие опечатки: одна лишняя/неверная буква.
  if (right.length >= 5 && distance(guess, right) <= 1) return true

  // Начало слова без окончания: «япон», «китайск».
  if (guess.length >= 4 && right.startsWith(guess)) return true

  return false
}
