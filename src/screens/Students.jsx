import { useMemo, useState } from 'react'
import { useStore } from '../store'
import { StudentForm, Avatar } from '../components'
import { studentStats } from '../lib/lessons'
import { GUNLER_KISA, HAFTA_SIRASI } from '../lib/dates'

export function weeklySummary(s) {
  if (s.flexible) return 'Saati her hafta değişiyor'
  const slots = [...(s.weekly || [])].sort(
    (a, b) => HAFTA_SIRASI.indexOf(a.day) - HAFTA_SIRASI.indexOf(b.day) || a.time.localeCompare(b.time),
  )
  return slots.map((w) => `${GUNLER_KISA[w.day]} ${w.time}`).join(', ')
}

export default function Students({ openStudent }) {
  const { state } = useStore()
  const [q, setQ] = useState('')
  const [adding, setAdding] = useState(false)
  const list = useMemo(
    () =>
      state.students
        .filter((s) => s.name.toLocaleLowerCase('tr').includes(q.toLocaleLowerCase('tr')))
        .sort((a, b) => a.name.localeCompare(b.name, 'tr'))
        .map((s) => ({ s, st: studentStats(state, s.id) })),
    [state, q],
  )
  return (
    <div className="stack">
      <div className="search-row">
        <input className="search" placeholder={`Ara (${state.students.length} öğrenci)`} value={q} onChange={(e) => setQ(e.target.value)} />
        <button className="btn primary" onClick={() => setAdding(true)}>+ Yeni</button>
      </div>
      {list.length === 0 && <p className="muted center">{q ? 'Bulunamadı.' : 'Henüz öğrenci yok.'}</p>}
      <div className="card flush">
        {list.map(({ s, st }) => (
          <button key={s.id} className="student-row" onClick={() => openStudent(s.id)}>
            <Avatar student={s} />
            <div className="student-main">
              <div className="student-name">{s.name}</div>
              <div className="muted small">{weeklySummary(s) || 'Sabit ders saati yok'}</div>
            </div>
            <div className={`pill ${st.remaining <= 0 ? 'red' : st.remaining <= 2 ? 'orange' : 'green'}`}>{st.remaining}</div>
          </button>
        ))}
      </div>
      {list.length > 0 && <p className="muted small center">Sağdaki sayı kalan ders hakkıdır.</p>}
      {adding && <StudentForm onClose={() => setAdding(false)} />}
    </div>
  )
}
