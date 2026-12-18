import { useMemo, useState } from 'react'
import { useStore } from '../store'
import { StudentForm, PaymentForm, ExtraLessonForm, LessonRow, Avatar, PastLessonsForm } from '../components'
import { uid } from '../store'
import { lessonsInRange, studentStats } from '../lib/lessons'
import { addDays, formatDate, formatMoney, GUNLER, HAFTA_SIRASI, endTime, todayISO } from '../lib/dates'

function waLink(phone) {
  let d = (phone || '').replace(/\D/g, '')
  if (d.startsWith('0')) d = '90' + d.slice(1)
  else if (d.length === 10) d = '90' + d
  return `https://wa.me/${d}`
}

function Contact({ label, phone, email }) {
  if (!phone && !email) return null
  return (
    <div className="contact">
      <div>
        <div className="muted small">{label}</div>
        <div>{phone || email}</div>
      </div>
      <div className="contact-actions">
        {phone && <a className="chip" href={`tel:${phone.replace(/\s/g, '')}`}>Ara</a>}
        {phone && <a className="chip" href={waLink(phone)} target="_blank" rel="noreferrer">WhatsApp</a>}
        {email && <a className="chip" href={`mailto:${email}`}>E-posta</a>}
      </div>
    </div>
  )
}

export default function StudentDetail({ id, back }) {
  const { state, dispatch } = useStore()
  const s = state.students.find((x) => x.id === id)
  const [edit, setEdit] = useState(false)
  const [pay, setPay] = useState(null) // null | 'new' | payment
  const [extra, setExtra] = useState(false)
  const [showAll, setShowAll] = useState(false)
  const [noteText, setNoteText] = useState('')
  const [past, setPast] = useState(false)

  const st = useMemo(() => studentStats(state, id), [state, id])
  const payments = useMemo(
    () => state.payments.filter((p) => p.studentId === id).sort((a, b) => b.date.localeCompare(a.date)),
    [state, id],
  )
  const history = useMemo(
    () =>
      state.lessons
        .filter((l) => l.studentId === id && l.status !== 'planned')
        .sort((a, b) => (b.date + b.time).localeCompare(a.date + a.time)),
    [state, id],
  )
  const upcoming = useMemo(() => {
    const t = todayISO()
    return lessonsInRange(state, t, addDays(t, 13)).filter((l) => l.studentId === id && l.status === 'planned')
  }, [state, id])

  if (!s) return <p className="muted">Öğrenci bulunamadı.</p>

  const remove = () => {
    if (!confirm(`${s.name} ve tüm ders/ödeme kayıtları silinsin mi? Bu geri alınamaz.`)) return
    dispatch({ type: 'deleteStudent', id })
    back()
  }
  const notesList = [...(s.notesList || [])].sort((a, b) => b.createdAt.localeCompare(a.createdAt))
  const addNote = (e) => {
    e.preventDefault()
    const text = noteText.trim()
    if (!text) return
    const note = { id: uid(), date: todayISO(), createdAt: new Date().toISOString(), text }
    dispatch({ type: 'saveStudent', student: { ...s, notesList: [...(s.notesList || []), note] } })
    setNoteText('')
  }
  const deleteNote = (nid) => {
    if (!confirm('Bu not silinsin mi?')) return
    dispatch({ type: 'saveStudent', student: { ...s, notesList: (s.notesList || []).filter((n) => n.id !== nid) } })
  }
  const slots = [...(s.weekly || [])].sort((a, b) => HAFTA_SIRASI.indexOf(a.day) - HAFTA_SIRASI.indexOf(b.day) || a.time.localeCompare(b.time))
  const shownHistory = showAll ? history : history.slice(0, 8)

  return (
    <div className="stack">
      <div className="detail-head">
        <Avatar student={s} big />
        <div>
          <h2>{s.name}</h2>
          <button className="link" onClick={() => setEdit(true)}>Düzenle</button>
        </div>
      </div>

      <div className="stats">
        <div className={`stat ${st.remaining <= 0 ? 'red' : st.remaining <= 2 ? 'orange' : 'green'}`}>
          <b>{st.remaining}</b>
          <span>kalan ders</span>
        </div>
        <div className="stat">
          <b>{formatMoney(st.totalPaid)}</b>
          <span>toplam ödeme</span>
        </div>
        <div className="stat">
          <b>{st.done}</b>
          <span>yapılan{st.absent ? ` · ${st.absent} gelmedi` : ''}</span>
        </div>
      </div>
      {st.lastPayment && (
        <p className="muted small center">
          Son ödeme: {formatDate(st.lastPayment.date)} · {formatMoney(st.lastPayment.amount)} ({st.lastPayment.lessons} ders)
        </p>
      )}

      <section className="card">
        <h3>İletişim</h3>
        <Contact label="Öğrenci" phone={s.phone} />
        <Contact label="E-posta" email={s.email} />
        <Contact label={`Veli${s.parent ? ': ' + s.parent : ''}`} phone={s.parentPhone} />
        {!s.phone && !s.email && !s.parentPhone && <p className="muted small">İletişim bilgisi yok. Düzenle'den ekleyebilirsin.</p>}
      </section>

      <section className="card">
        <h3>Notlar</h3>
        {s.notes && <p className="notes">{s.notes}</p>}
        <form className="note-form" onSubmit={addNote}>
          <textarea rows={2} value={noteText} onChange={(e) => setNoteText(e.target.value)} placeholder="Yeni not yaz… (ör. konu, ödev, gelişme)" />
          <button className="btn primary small" type="submit" disabled={!noteText.trim()}>Ekle</button>
        </form>
        {notesList.map((n) => (
          <div key={n.id} className="note">
            <div className="note-head">
              <small className="muted">{formatDate(n.date)}</small>
              <button className="link small" onClick={() => deleteNote(n.id)}>Sil</button>
            </div>
            <p>{n.text}</p>
          </div>
        ))}
      </section>

      <section className="card">
        <div className="card-head">
          <h3>Haftalık program</h3>
          <button className="link" onClick={() => setEdit(true)}>Gün / saatleri düzenle</button>
        </div>
        {s.flexible ? (
          <p className="muted small">Ders saati her hafta değişiyor. Takvim sekmesindeki “Bu haftanın ders saatlerini gir” düğmesinden girilir.</p>
        ) : slots.length === 0 ? (
          <p className="muted small">Sabit ders saati yok. “Gün / saatleri düzenle”den ekleyebilirsin.</p>
        ) : (
          slots.map((w, i) => (
            <div key={i} className="list-row static">
              <span>{GUNLER[w.day]}</span>
              <span>{w.time}–{endTime(w.time, w.duration || s.duration)} · {w.duration || s.duration} dk</span>
            </div>
          ))
        )}
        <button className="btn ghost" onClick={() => setExtra(true)}>+ Tek seferlik ek ders</button>
        {upcoming.length > 0 && (
          <>
            <h4>Yaklaşan dersler (dokunup taşıyabilirsin)</h4>
            {upcoming.slice(0, 4).map((l) => <LessonRow key={l.id} lesson={l} showDate showName={false} />)}
          </>
        )}
      </section>

      <section className="card">
        <div className="card-head">
          <h3>Ödemeler</h3>
          <button className="btn primary small" onClick={() => setPay('new')}>+ Paket ekle</button>
        </div>
        {payments.length === 0 ? (
          <p className="muted small">Henüz ödeme yok.</p>
        ) : (
          payments.map((p) => (
            <button key={p.id} className="list-row" onClick={() => setPay(p)}>
              <span>
                {formatDate(p.date)}
                {p.note && <small className="muted"> · {p.note}</small>}
              </span>
              <span>
                <b>{formatMoney(p.amount)}</b> <small className="muted">{p.lessons} ders{p.usedBefore ? ` · önceden yapılan: ${p.usedBefore}` : ''}</small>
              </span>
            </button>
          ))
        )}
        <p className="muted small">Toplam {st.totalBought} ders alındı, {st.used} ders kullanıldı.</p>
      </section>

      <section className="card">
        <div className="card-head">
          <h3>Ders geçmişi</h3>
          <button className="link" onClick={() => setPast(true)}>+ Geçmiş dersleri ekle</button>
        </div>
        {history.length === 0 ? (
          <p className="muted small">Henüz işaretlenmiş ders yok.</p>
        ) : (
          shownHistory.map((l) => <LessonRow key={l.id} lesson={l} showDate showName={false} />)
        )}
        {history.length > 8 && (
          <button className="btn ghost" onClick={() => setShowAll(!showAll)}>
            {showAll ? 'Daha az göster' : `Tümünü göster (${history.length})`}
          </button>
        )}
      </section>

      <button className="btn danger-ghost" onClick={remove}>Öğrenciyi sil</button>

      {edit && <StudentForm student={s} onClose={() => setEdit(false)} />}
      {pay && <PaymentForm studentId={id} payment={pay === 'new' ? null : pay} onClose={() => setPay(null)} />}
      {past && <PastLessonsForm student={s} onClose={() => setPast(false)} />}
      {extra && <ExtraLessonForm studentId={id} onClose={() => setExtra(false)} />}
    </div>
  )
}
