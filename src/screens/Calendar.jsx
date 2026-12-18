import { useMemo, useState } from 'react'
import { useStore } from '../store'
import { LessonRow, LessonSheet, ExtraLessonForm, WeekPlanForm } from '../components'
import { lessonsInRange, flexibleMissing } from '../lib/lessons'
import { addDays, formatDate, GUNLER, GUNLER_KISA, dayOfWeek, fromISO, todayISO, weekStart } from '../lib/dates'

const toMin = (t) => {
  const [h, m] = t.split(':').map(Number)
  return h * 60 + m
}

// Excel tablosu gibi haftalık görünüm: satırlar saat, sütunlar gün
function WeekTable({ days, lessons, students }) {
  const [open, setOpen] = useState(null)
  const today = todayISO()
  let minH = 9
  let maxH = 20
  for (const l of lessons) {
    minH = Math.min(minH, Math.floor(toMin(l.time) / 60))
    maxH = Math.max(maxH, Math.floor(toMin(l.time) / 60))
  }
  const hours = Array.from({ length: maxH - minH + 1 }, (_, i) => minH + i)
  const cell = (d, h) => lessons.filter((l) => l.date === d && Math.floor(toMin(l.time) / 60) === h)
  const name = (id) => students.find((x) => x.id === id)?.name || '?'

  return (
    <>
      <div className="xl-wrap">
        <table className="xl">
          <thead>
            <tr>
              <th className="corner">Saat</th>
              {days.map((d) => (
                <th key={d} className={d === today ? 'today' : ''}>
                  {GUNLER_KISA[dayOfWeek(d)]}
                  <small>{fromISO(d).getDate()}.{fromISO(d).getMonth() + 1}</small>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {hours.map((h) => (
              <tr key={h}>
                <th>{String(h).padStart(2, '0')}:00</th>
                {days.map((d) => {
                  const dow = dayOfWeek(d)
                  return (
                    <td key={d} className={d === today ? 'today' : dow === 0 || dow === 6 ? 'weekend' : ''}>
                      {cell(d, h).map((l) => (
                        <button key={l.id} className={`xl-cell st-${l.status}`} onClick={() => setOpen(l)}>
                          <b>{name(l.studentId).split(' ')[0]}</b>
                          <span>{l.time}</span>
                        </button>
                      ))}
                    </td>
                  )
                })}
              </tr>
            ))}
          </tbody>
          <tfoot className="xl-foot">
            <tr>
              <th>Top.</th>
              {days.map((d) => (
                <td key={d}>{lessons.filter((l) => l.date === d && l.status !== 'cancelled').length}</td>
              ))}
            </tr>
          </tfoot>
        </table>
      </div>
      <div className="xl-legend">
        <span><i style={{ background: '#111' }} />Planlandı</span>
        <span><i style={{ background: '#1e7d4f' }} />Yapıldı</span>
        <span><i style={{ background: '#c8102e' }} />Gelmedi</span>
        <span><i style={{ background: '#aaa' }} />İptal</span>
      </div>
      {open && <LessonSheet lesson={open} student={students.find((x) => x.id === open.studentId)} onClose={() => setOpen(null)} />}
    </>
  )
}

export default function Calendar() {
  const { state } = useStore()
  const [start, setStart] = useState(weekStart(todayISO()))
  const [view, setView] = useState('grid')
  const [extraFor, setExtraFor] = useState(null)
  const [planning, setPlanning] = useState(false)
  const end = addDays(start, 6)
  const lessons = useMemo(() => lessonsInRange(state, start, end), [state, start, end])
  const days = Array.from({ length: 7 }, (_, i) => addDays(start, i))
  const today = todayISO()
  const total = lessons.filter((l) => l.status !== 'cancelled').length

  return (
    <div className="stack">
      <div className="week-nav">
        <button className="icon-btn" onClick={() => setStart(addDays(start, -7))} aria-label="Önceki hafta">‹</button>
        <div className="week-title">
          <b>{formatDate(start, { day: 'numeric', month: 'short' })} – {formatDate(end, { day: 'numeric', month: 'short' })}</b>
          <small>{total} ders</small>
        </div>
        <button className="icon-btn" onClick={() => setStart(addDays(start, 7))} aria-label="Sonraki hafta">›</button>
      </div>
      <div className="seg view-toggle">
        <button className={view === 'grid' ? 'on' : ''} onClick={() => setView('grid')}>Tablo</button>
        <button className={view === 'list' ? 'on' : ''} onClick={() => setView('list')}>Liste</button>
      </div>
      {state.students.some((s) => s.flexible) && (() => {
        const missing = flexibleMissing(state, start, end).length
        return (
          <button className="btn primary" onClick={() => setPlanning(true)}>
            Bu haftanın ders saatlerini gir{missing ? ` (${missing} öğrenci bekliyor)` : ''}
          </button>
        )
      })()}
      {start !== weekStart(today) && (
        <button className="btn ghost" onClick={() => setStart(weekStart(today))}>Bu haftaya dön</button>
      )}
      {view === 'grid' ? (
        <>
          <WeekTable days={days} lessons={lessons} students={state.students} />
          <p className="muted small center">Derse dokunarak işaretleyebilir ya da başka gün/saate taşıyabilirsin.</p>
          <button className="btn ghost" onClick={() => setExtraFor(today >= start && today <= end ? today : start)}>+ Ek ders ekle</button>
        </>
      ) : (
        days.map((d) => {
          const dl = lessons.filter((l) => l.date === d)
          return (
            <section key={d} className={`card day ${d === today ? 'is-today' : ''}`}>
              <div className="day-head">
                <h3>
                  {GUNLER[dayOfWeek(d)]} <small>{formatDate(d, { day: 'numeric', month: 'long' })}</small>
                </h3>
                <button className="icon-btn small" onClick={() => setExtraFor(d)} aria-label="Ek ders ekle">＋</button>
              </div>
              {dl.length === 0 ? <p className="muted small">Ders yok</p> : dl.map((l) => <LessonRow key={l.id} lesson={l} />)}
            </section>
          )
        })
      )}
      {planning && <WeekPlanForm start={start} onClose={() => setPlanning(false)} />}
      {extraFor && <ExtraLessonForm date={extraFor} onClose={() => setExtraFor(null)} />}
    </div>
  )
}
