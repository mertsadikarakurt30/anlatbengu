// iPhone Takvimi'ne aktarılacak .ics dosyası: her öğrencinin haftalık dersleri alarmlı tekrarlayan etkinlik olur.
import { fromISO, todayISO, weekStart, addDays, dayOfWeek } from './dates'

const BYDAY = ['SU', 'MO', 'TU', 'WE', 'TH', 'FR', 'SA']

function esc(s) {
  return String(s || '').replace(/\\/g, '\\\\').replace(/;/g, '\\;').replace(/,/g, '\\,').replace(/\n/g, '\\n')
}

function stamp(date, time) {
  return date.replace(/-/g, '') + 'T' + time.replace(':', '') + '00'
}

function firstOccurrence(startISO, day) {
  let d = startISO
  for (let i = 0; i < 7; i++) {
    if (dayOfWeek(d) === day) return d
    d = addDays(d, 1)
  }
  return startISO
}

export function buildICS(students, reminderMinutes = 15) {
  const now = new Date()
  const dtstamp = now.toISOString().replace(/[-:]/g, '').replace(/\.\d+/, '')
  const lines = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//AnlatBengu//Ders Takip//TR', 'CALSCALE:GREGORIAN', 'METHOD:PUBLISH']
  const base = weekStart(todayISO())
  for (const s of students) {
    if (s.archived || s.flexible) continue
    for (const slot of s.weekly || []) {
      const start = s.startDate && s.startDate > base ? s.startDate : base
      const first = firstOccurrence(start, slot.day)
      const dur = slot.duration || s.duration || 40
      const [h, m] = slot.time.split(':').map(Number)
      const end = fromISO(first)
      end.setHours(h, m + dur, 0, 0)
      const endTime = `${String(end.getHours()).padStart(2, '0')}:${String(end.getMinutes()).padStart(2, '0')}`
      lines.push(
        'BEGIN:VEVENT',
        `UID:anlatbengu-${s.id}-${slot.day}-${slot.time.replace(':', '')}@anlatbengu`,
        `DTSTAMP:${dtstamp}`,
        `DTSTART:${stamp(first, slot.time)}`,
        `DTEND:${stamp(first, endTime)}`,
        `RRULE:FREQ=WEEKLY;BYDAY=${BYDAY[slot.day]}`,
        `SUMMARY:${esc('Ders: ' + s.name)}`,
        `DESCRIPTION:${esc(`${dur} dakika. Ders bitince uygulamadan işaretlemeyi unutma.`)}`,
        'BEGIN:VALARM',
        'ACTION:DISPLAY',
        `DESCRIPTION:${esc(s.name + ' dersi yaklaşıyor')}`,
        `TRIGGER:-PT${reminderMinutes}M`,
        'END:VALARM',
        'END:VEVENT',
      )
    }
  }
  lines.push('END:VCALENDAR')
  return lines.join('\r\n')
}

// Dosyayı paylaşım menüsüyle (iPhone) ya da indirme olarak verir.
export async function shareOrDownload(content, filename, type) {
  const file = new File([content], filename, { type })
  if (navigator.canShare && navigator.canShare({ files: [file] })) {
    try {
      await navigator.share({ files: [file], title: filename })
      return
    } catch (e) {
      if (e && e.name === 'AbortError') return
    }
  }
  const url = URL.createObjectURL(file)
  const a = document.createElement('a')
  a.href = url
  a.download = filename
  document.body.appendChild(a)
  a.click()
  a.remove()
  setTimeout(() => URL.revokeObjectURL(url), 5000)
}
