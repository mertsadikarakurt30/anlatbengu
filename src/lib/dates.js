// Tarih yardımcıları. Tüm tarihler yerel saatle "YYYY-MM-DD" metni olarak tutulur.

export const GUNLER = ['Pazar', 'Pazartesi', 'Salı', 'Çarşamba', 'Perşembe', 'Cuma', 'Cumartesi']
export const GUNLER_KISA = ['Paz', 'Pzt', 'Sal', 'Çar', 'Per', 'Cum', 'Cmt']
// Haftanın Pazartesi'den başlayan sırası (getDay değerleri)
export const HAFTA_SIRASI = [1, 2, 3, 4, 5, 6, 0]

const pad = (n) => String(n).padStart(2, '0')

export function toISO(d) {
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`
}

export function fromISO(s) {
  const [y, m, d] = s.split('-').map(Number)
  return new Date(y, m - 1, d)
}

export function todayISO() {
  return toISO(new Date())
}

export function addDays(iso, n) {
  const d = fromISO(iso)
  d.setDate(d.getDate() + n)
  return toISO(d)
}

export function weekStart(iso) {
  const d = fromISO(iso)
  const diff = (d.getDay() + 6) % 7 // Pazartesi = 0
  d.setDate(d.getDate() - diff)
  return toISO(d)
}

export function dayOfWeek(iso) {
  return fromISO(iso).getDay()
}

export function lessonStart(date, time) {
  const [h, m] = time.split(':').map(Number)
  const d = fromISO(date)
  d.setHours(h, m, 0, 0)
  return d
}

export function lessonEnd(date, time, duration) {
  return new Date(lessonStart(date, time).getTime() + duration * 60000)
}

export function endTime(time, duration) {
  const [h, m] = time.split(':').map(Number)
  const total = h * 60 + m + duration
  return `${pad(Math.floor(total / 60) % 24)}:${pad(total % 60)}`
}

export function formatDate(iso, opts = { day: 'numeric', month: 'long', year: 'numeric' }) {
  return fromISO(iso).toLocaleDateString('tr-TR', opts)
}

export function formatDayTitle(iso) {
  const t = todayISO()
  if (iso === t) return 'Bugün'
  if (iso === addDays(t, 1)) return 'Yarın'
  if (iso === addDays(t, -1)) return 'Dün'
  return `${GUNLER[dayOfWeek(iso)]}, ${formatDate(iso, { day: 'numeric', month: 'long' })}`
}

export function formatMoney(n) {
  return `${Number(n || 0).toLocaleString('tr-TR')} ₺`
}
