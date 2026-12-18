import { useMemo, useState } from 'react'
import { useStore } from '../store'
import { Avatar } from '../components'
import { monthSummary } from '../lib/lessons'
import { formatMoney, todayISO } from '../lib/dates'

function shiftMonth(month, n) {
  const [y, m] = month.split('-').map(Number)
  const d = new Date(y, m - 1 + n, 1)
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`
}

export default function Summary({ openStudent }) {
  const { state } = useStore()
  const [month, setMonth] = useState(todayISO().slice(0, 7))
  const sum = useMemo(() => monthSummary(state, month), [state, month])
  const [y, m] = month.split('-').map(Number)
  const title = new Date(y, m - 1, 1).toLocaleDateString('tr-TR', { month: 'long', year: 'numeric' })
  const active = state.students.filter((s) => !s.archived)
  const rows = active
    .map((s) => ({ s, x: sum.perStudent.get(s.id) || { lessons: 0, expected: 0, received: 0 } }))
    .sort((a, b) => b.x.expected - a.x.expected || a.s.name.localeCompare(b.s.name, 'tr'))

  return (
    <div className="stack">
      <div className="week-nav">
        <button className="icon-btn" onClick={() => setMonth(shiftMonth(month, -1))} aria-label="Önceki ay">‹</button>
        <div className="week-title"><b>{title}</b></div>
        <button className="icon-btn" onClick={() => setMonth(shiftMonth(month, 1))} aria-label="Sonraki ay">›</button>
      </div>

      <div className="stats two">
        <div className="stat"><b>{active.length}</b><span>öğrenci</span></div>
        <div className="stat"><b>{sum.lessonCount}</b><span>ders (bu ay)</span></div>
        <div className="stat green"><b>{formatMoney(sum.expected)}</b><span>tahmini gelir</span></div>
        <div className="stat"><b>{formatMoney(sum.received)}</b><span>alınan ödeme</span></div>
      </div>
      <p className="muted small center">
        Tahmini gelir: o aydaki dersler × öğrencinin son paketindeki ders başı ücret. İptal edilen dersler sayılmaz.
      </p>
      {sum.noPrice > 0 && (
        <p className="muted small center">⚠︎ {sum.noPrice} öğrencinin henüz paketi girilmediği için tahmine katılmadı.</p>
      )}

      <section className="card flush">
        {rows.map(({ s, x }) => (
          <button key={s.id} className="student-row" onClick={() => openStudent(s.id)}>
            <Avatar student={s} />
            <div className="student-main">
              <div className="student-name">{s.name}</div>
              <div className="muted small">
                {x.lessons} ders{x.received ? ` · ${formatMoney(x.received)} ödedi` : ''}
              </div>
            </div>
            <b>{formatMoney(Math.round(x.expected))}</b>
          </button>
        ))}
        {rows.length === 0 && <p className="muted center" style={{ padding: 14 }}>Henüz öğrenci yok.</p>}
      </section>
    </div>
  )
}
