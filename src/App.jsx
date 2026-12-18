import { useEffect, useState } from 'react'
import Today from './screens/Today'
import Calendar from './screens/Calendar'
import Students from './screens/Students'
import StudentDetail from './screens/StudentDetail'
import Settings from './screens/Settings'
import Summary from './screens/Summary'
import { useStore } from './store'
import { unmarkedLessons } from './lib/lessons'

const TABS = [
  { id: 'today', label: 'Bugün', icon: '☀︎' },
  { id: 'calendar', label: 'Takvim', icon: '▦' },
  { id: 'students', label: 'Öğrenciler', icon: '☺︎' },
  { id: 'summary', label: 'Özet', icon: '₺' },
  { id: 'settings', label: 'Ayarlar', icon: '⚙︎' },
]

export default function App() {
  const { state } = useStore()
  const [tab, setTab] = useState('today')
  const [studentId, setStudentId] = useState(null)
  const [, tick] = useState(0)

  // Dakikada bir yenile: biten dersler "işaretlenmemiş" listesine düşsün
  useEffect(() => {
    const t = setInterval(() => tick((x) => x + 1), 60000)
    const onVis = () => document.visibilityState === 'visible' && tick((x) => x + 1)
    document.addEventListener('visibilitychange', onVis)
    return () => {
      clearInterval(t)
      document.removeEventListener('visibilitychange', onVis)
    }
  }, [])

  useEffect(() => {
    window.scrollTo(0, 0)
  }, [tab, studentId])

  const unmarked = unmarkedLessons(state).length
  const openStudent = (id) => setStudentId(id)
  const title = studentId ? 'Öğrenci' : TABS.find((t) => t.id === tab).label

  return (
    <div className="app">
      <header className="topbar">
        {studentId ? (
          <button className="back" onClick={() => setStudentId(null)}>‹ Geri</button>
        ) : (
          <span className="brand">
            <img className="brand-logo" src={`${import.meta.env.BASE_URL}logo.jpg`} alt="" />
            AnlatBengü
          </span>
        )}
        <h1>{title}</h1>
        <span className="spacer" />
      </header>
      <main className="content">
        {studentId ? (
          <StudentDetail id={studentId} back={() => setStudentId(null)} />
        ) : tab === 'today' ? (
          <Today openStudent={openStudent} />
        ) : tab === 'calendar' ? (
          <Calendar />
        ) : tab === 'students' ? (
          <Students openStudent={openStudent} />
        ) : tab === 'summary' ? (
          <Summary openStudent={openStudent} />
        ) : (
          <Settings />
        )}
      </main>
      <nav className="tabbar">
        {TABS.map((t) => (
          <button
            key={t.id}
            className={!studentId && tab === t.id ? 'on' : ''}
            onClick={() => {
              setStudentId(null)
              setTab(t.id)
            }}
          >
            <span className="tab-icon">
              {t.icon}
              {t.id === 'today' && unmarked > 0 && <i className="dot">{unmarked}</i>}
            </span>
            {t.label}
          </button>
        ))}
      </nav>
    </div>
  )
}
