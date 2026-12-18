// Ders hesaplamaları: haftalık programdan dersleri üretir, kalan dersleri hesaplar.
import { addDays, dayOfWeek, lessonEnd, todayISO } from './dates'

// status: 'planned' (planlandı), 'done' (yapıldı), 'absent' (gelmedi, ders düşer), 'cancelled' (iptal, ders düşmez)
export const DURUM = {
  planned: { label: 'Planlandı', color: '#6b6b6b' },
  done: { label: 'Yapıldı', color: '#1e7d4f' },
  absent: { label: 'Gelmedi', color: '#c8102e' },
  cancelled: { label: 'İptal', color: '#555555' },
}

// Ders hakkından düşen durumlar
export const DUSEN = ['done', 'absent']

export function weeklyId(studentId, date, time) {
  return `w|${studentId}|${date}|${time}`
}

// [from, to] aralığındaki (dahil) tüm dersler: haftalık programdan gelenler + kayıtlı (işaretlenmiş / ek) dersler.
export function lessonsInRange(state, from, to) {
  const map = new Map()
  // Kayıtlı (işaretlenmiş ya da başka güne taşınmış) dersler haftalık kopyasının yerine geçer
  const stored = new Set(state.lessons.map((l) => l.id))
  for (const s of state.students) {
    if (s.archived || s.flexible) continue
    for (const slot of s.weekly || []) {
      for (let d = from; d <= to; d = addDays(d, 1)) {
        if (dayOfWeek(d) !== slot.day) continue
        if (s.startDate && d < s.startDate) continue
        const id = weeklyId(s.id, d, slot.time)
        if (stored.has(id)) continue
        map.set(id, {
          id,
          studentId: s.id,
          date: d,
          time: slot.time,
          duration: slot.duration || s.duration || 40,
          status: 'planned',
          virtual: true,
        })
      }
    }
  }
  for (const l of state.lessons) {
    if (l.date < from || l.date > to) continue
    map.set(l.id, { ...l, virtual: false })
  }
  return [...map.values()].sort((a, b) => (a.date + a.time).localeCompare(b.date + b.time))
}

export function studentStats(state, studentId) {
  const payments = state.payments.filter((p) => p.studentId === studentId)
  const totalBought = payments.reduce((a, p) => a + Number(p.lessons || 0), 0)
  const totalPaid = payments.reduce((a, p) => a + Number(p.amount || 0), 0)
  const lessons = state.lessons.filter((l) => l.studentId === studentId)
  const usedBefore = payments.reduce((a, p) => a + Number(p.usedBefore || 0), 0)
  const used = lessons.filter((l) => DUSEN.includes(l.status)).length + usedBefore
  const done = lessons.filter((l) => l.status === 'done').length
  const absent = lessons.filter((l) => l.status === 'absent').length
  const lastPayment = [...payments].sort((a, b) => b.date.localeCompare(a.date))[0]
  return { totalBought, totalPaid, used, usedBefore, done, absent, remaining: totalBought - used, lastPayment }
}

// Bitmiş ama henüz işaretlenmemiş dersler (son 60 gün)
export function unmarkedLessons(state, now = new Date()) {
  const to = todayISO()
  const from = addDays(to, -60)
  return lessonsInRange(state, from, to).filter(
    (l) => l.status === 'planned' && lessonEnd(l.date, l.time, l.duration) <= now,
  )
}

// Öğrencinin ders başı ücreti: en son aldığı paketin tutarı / ders sayısı
export function pricePerLesson(state, studentId) {
  const last = state.payments
    .filter((p) => p.studentId === studentId && Number(p.lessons) > 0)
    .sort((a, b) => b.date.localeCompare(a.date))[0]
  return last ? Number(last.amount) / Number(last.lessons) : 0
}

// Ay özeti. month: "YYYY-MM"
export function monthSummary(state, month) {
  const [y, m] = month.split('-').map(Number)
  const from = `${month}-01`
  const last = new Date(y, m, 0).getDate()
  const to = `${month}-${String(last).padStart(2, '0')}`
  const lessons = lessonsInRange(state, from, to).filter((l) => l.status !== 'cancelled')
  const payments = state.payments.filter((p) => p.date >= from && p.date <= to)
  const received = payments.reduce((a, p) => a + Number(p.amount || 0), 0)
  const perStudent = new Map()
  for (const l of lessons) {
    const x = perStudent.get(l.studentId) || { lessons: 0, expected: 0, received: 0 }
    x.lessons += 1
    x.expected += pricePerLesson(state, l.studentId)
    perStudent.set(l.studentId, x)
  }
  for (const p of payments) {
    const x = perStudent.get(p.studentId) || { lessons: 0, expected: 0, received: 0 }
    x.received += Number(p.amount || 0)
    perStudent.set(p.studentId, x)
  }
  const expected = [...perStudent.values()].reduce((a, x) => a + x.expected, 0)
  const noPrice = state.students.filter((s) => !s.archived && (s.weekly || []).length && !pricePerLesson(state, s.id)).length
  return { lessonCount: lessons.length, received, expected: Math.round(expected), perStudent, noPrice }
}


// Bu hafta dersi girilmemiş, saati değişken öğrenciler
export function flexibleMissing(state, start, end) {
  return state.students.filter(
    (s) => s.flexible && !s.archived && !state.lessons.some((l) => l.studentId === s.id && l.date >= start && l.date <= end),
  )
}
