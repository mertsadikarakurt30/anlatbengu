import { useMemo, useState } from 'react'
import { useStore } from '../store'
import { LessonRow, WeekPlanForm } from '../components'
import { flexibleMissing, lessonsInRange, studentStats, unmarkedLessons } from '../lib/lessons'
import { addDays, formatDate, todayISO, weekStart } from '../lib/dates'

export default function Today({ openStudent }) {
  const { state } = useStore()
  const today = todayISO()
  const unmarked = useMemo(() => unmarkedLessons(state), [state])
  const todays = useMemo(() => lessonsInRange(state, today, today), [state, today])
  const tomorrow = useMemo(() => lessonsInRange(state, addDays(today, 1), addDays(today, 1)), [state, today])
  const [planning, setPlanning] = useState(false)
  const ws = weekStart(today)
  const missing = useMemo(() => flexibleMissing(state, ws, addDays(ws, 6)), [state, ws])
  const low = useMemo(
    () =>
      state.students
        .filter((s) => !s.archived)
        .map((s) => ({ s, st: studentStats(state, s.id) }))
        .filter((x) => x.st.remaining <= 2)
        .sort((a, b) => a.st.remaining - b.st.remaining),
    [state],
  )

  if (state.students.length === 0) {
    return (
      <div className="empty">
        <h2>Hoş geldin Bengü 👋</h2>
        <p>Başlamak için <b>Öğrenciler</b> sekmesinden ilk öğrenciyi ekle. Haftalık ders saatlerini girince takvim kendiliğinden dolacak.</p>
      </div>
    )
  }

  return (
    <div className="stack">
      <p className="muted">{formatDate(today, { weekday: 'long', day: 'numeric', month: 'long' })}</p>

      {missing.length > 0 && (
        <section className="card warn">
          <h3>Bu haftanın ders saatleri girilmedi</h3>
          <p className="muted small">{missing.map((s) => s.name).join(', ')}</p>
          <button className="btn primary" onClick={() => setPlanning(true)}>Ders saatlerini gir</button>
        </section>
      )}
      {planning && <WeekPlanForm start={ws} onClose={() => setPlanning(false)} />}

      {unmarked.length > 0 && (
        <section className="card warn">
          <h3>İşaretlenmemiş dersler ({unmarked.length})</h3>
          <p className="muted small">Biten derslere dokunup yapıldı / gelmedi olarak işaretle.</p>
          {unmarked.map((l) => <LessonRow key={l.id} lesson={l} showDate />)}
        </section>
      )}

      <section className="card">
        <h3>Bugünkü dersler</h3>
        {todays.length === 0 ? <p className="muted">Bugün ders yok.</p> : todays.map((l) => <LessonRow key={l.id} lesson={l} />)}
      </section>

      <section className="card">
        <h3>Yarın</h3>
        {tomorrow.length === 0 ? <p className="muted">Yarın ders yok.</p> : tomorrow.map((l) => <LessonRow key={l.id} lesson={l} />)}
      </section>

      {low.length > 0 && (
        <section className="card">
          <h3>Paketi bitmek üzere</h3>
          {low.map(({ s, st }) => (
            <button key={s.id} className="list-row" onClick={() => openStudent(s.id)}>
              <span>{s.name}</span>
              <span className={`pill ${st.remaining <= 0 ? 'red' : 'orange'}`}>{st.remaining} ders kaldı</span>
            </button>
          ))}
        </section>
      )}
    </div>
  )
}
