import { REAL_SONGS } from './songs-real.js'

// Песни для Songless: современный русский рэп и новая волна (9mice, Kai Angel,
// тёмный принц, GONE.Fludd, ЛСП и др.). Звучат официальные 30-секундные
// отрывки из каталога iTunes — ссылки лежат в songs-real.js.
export const SONGS = REAL_SONGS

export const SONG_BY_ID = Object.fromEntries(SONGS.map((song) => [song.id, song]))
