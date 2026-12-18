import { useState } from 'react'
import { useStore, uid } from './store'
import { DURUM, weeklyId } from './lib/lessons'
import { addDays, dayOfWeek, endTime, formatDate, GUNLER, GUNLER_KISA, HAFTA_SIRASI, todayISO, formatDayTitle } from './lib/dates'

export function Modal({ title, onClose, children }) {
  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal" onClick={(e) => e.stopPropagation()} role="dialog" aria-label={title}>
        <div className="modal-head">
          <h2>{title}</h2>
          <button className="icon-btn" onClick={onClose} aria-label="Kapat">✕</button>
        </div>
        <div className="modal-body">{children}</div>
      </div>
    </div>
  )
}

export function Avatar({ student, big = false }) {
  const cls = `avatar${big ? ' big' : ''}`
  if (student?.photo) return <img className={cls} src={student.photo} alt="" />
  return <div className={cls}>{(student?.name || '?').slice(0, 1).toLocaleUpperCase('tr')}</div>
}

// Seçilen fotoğrafı küçültüp (en fazla 256 px) metin olarak saklar
function resizeImage(file, max = 256) {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file)
    const img = new Image()
    img.onload = () => {
      const side = Math.min(img.width, img.height)
      const size = Math.min(max, side)
      const c = document.createElement('canvas')
      c.width = c.height = size
      c.getContext('2d').drawImage(img, (img.width - side) / 2, (img.height - side) / 2, side, side, 0, 0, size, size)
      URL.revokeObjectURL(url)
      resolve(c.toDataURL('image/jpeg', 0.82))
    }
    img.onerror = reject
    img.src = url
  })
}

export function Field({ label, children, group = false }) {
  const Tag = group ? 'div' : 'label'
  return (
    <Tag className="field">
      <span>{label}</span>
      {children}
    </Tag>
  )
}

export function DurationPicker({ value, onChange }) {
  return (
    <div className="seg">
      {[30, 40].map((d) => (
        <button type="button" key={d} className={value === d ? 'on' : ''} onClick={() => onChange(d)}>
          {d} dk
        </button>
      ))}
    </div>
  )
}

export function StatusBadge({ status }) {
  const d = DURUM[status]
  return (
    <span className="badge" style={{ background: d.color + '22', color: d.color }}>
      {d.label}
    </span>
  )
}

// Tek bir ders satırı. Dokununca işaretleme penceresi açılır.
export function LessonRow({ lesson, showDate = false, showName = true }) {
  const { state } = useStore()
  const [open, setOpen] = useState(false)
  const student = state.students.find((s) => s.id === lesson.studentId)
  return (
    <>
      <button className={`lesson-row st-${lesson.status}`} onClick={() => setOpen(true)}>
        <div className="lesson-time">
          <b>{lesson.time}</b>
          <small>{endTime(lesson.time, lesson.duration)}</small>
        </div>
        <div className="lesson-main">
          {showName && <div className="lesson-name">{student?.name || 'Silinmiş öğrenci'}</div>}
          <div className="lesson-sub">
            {showDate && <>{formatDayTitle(lesson.date)} · </>}
            {lesson.duration} dk{lesson.extra && !lesson.weekPlan ? ' · ek ders' : ''}{lesson.moved ? ' · taşındı' : ''}
          </div>
        </div>
        <StatusBadge status={lesson.status} />
      </button>
      {open && <LessonSheet lesson={lesson} student={student} onClose={() => setOpen(false)} />}
    </>
  )
}

export function LessonSheet({ lesson, student, onClose }) {
  const { dispatch } = useStore()
  const [note, setNote] = useState(lesson.note || '')
  const mark = (status) => {
    dispatch({ type: 'saveLesson', lesson: { ...lesson, status, note } })
    onClose()
  }
  const [moving, setMoving] = useState(false)
  const [mv, setMv] = useState({ date: lesson.date, time: lesson.time, duration: lesson.duration })
  const move = () => {
    dispatch({ type: 'saveLesson', lesson: { ...lesson, ...mv, note, moved: true } })
    onClose()
  }
  const reset = () => {
    // Haftalık dersi işaretsiz hale döndür; ek dersi tamamen sil
    if (lesson.extra) {
      if (!confirm('Bu ek ders silinsin mi?')) return
    }
    dispatch({ type: 'deleteLesson', id: lesson.id })
    onClose()
  }
  return (
    <Modal title={student?.name || 'Ders'} onClose={onClose}>
      <p className="muted">
        {formatDayTitle(lesson.date)} · {lesson.time}–{endTime(lesson.time, lesson.duration)} · {lesson.duration} dk
      </p>
      <div className="mark-grid">
        <button className="mark done" onClick={() => mark('done')}>✓ Yapıldı</button>
        <button className="mark absent" onClick={() => mark('absent')}>✗ Gelmedi<small>ders düşer</small></button>
        <button className="mark cancelled" onClick={() => mark('cancelled')}>İptal<small>ders düşmez</small></button>
      </div>
      <Field label="Not (isteğe bağlı)">
        <textarea rows={2} value={note} onChange={(e) => setNote(e.target.value)} placeholder="Ör. konu, ödev…" />
      </Field>
      {!moving ? (
        <button className="btn ghost" onClick={() => setMoving(true)}>Bu dersi başka gün / saate taşı</button>
      ) : (
        <div className="move-box">
          <div className="row2">
            <Field label="Yeni tarih">
              <input type="date" value={mv.date} onChange={(e) => setMv({ ...mv, date: e.target.value })} />
            </Field>
            <Field label="Yeni saat">
              <input type="time" value={mv.time} onChange={(e) => setMv({ ...mv, time: e.target.value })} />
            </Field>
          </div>
          <DurationPicker value={mv.duration} onChange={(v) => setMv({ ...mv, duration: v })} />
          <p className="muted small">Sadece bu ders taşınır. Her haftaki sabit saati değiştirmek için öğrencinin haftalık programını düzenle.</p>
          <button className="btn primary" onClick={move} disabled={!mv.date || !mv.time}>Taşı</button>
        </div>
      )}
      {!lesson.virtual && (
        <button className="btn ghost" onClick={reset}>
          {lesson.extra ? 'Ek dersi sil' : lesson.moved ? 'Taşımayı ve işareti geri al' : 'İşareti kaldır'}
        </button>
      )}
    </Modal>
  )
}

export function StudentForm({ student, onClose }) {
  const { dispatch } = useStore()
  const [f, setF] = useState(
    student || { id: uid(), name: '', phone: '', email: '', parent: '', parentPhone: '', notes: '', duration: 40, weekly: [], startDate: todayISO() },
  )
  const up = (k, v) => setF((x) => ({ ...x, [k]: v }))
  const setSlot = (i, k, v) => up('weekly', f.weekly.map((s, j) => (j === i ? { ...s, [k]: v } : s)))
  const save = (e) => {
    e.preventDefault()
    if (!f.name.trim()) return
    dispatch({ type: 'saveStudent', student: { ...f, name: f.name.trim() } })
    onClose()
  }
  return (
    <Modal title={student ? 'Öğrenciyi düzenle' : 'Yeni öğrenci'} onClose={onClose}>
      <form onSubmit={save} className="form">
        <div className="photo-pick">
          <Avatar student={f} big />
          <label className="btn ghost small">
            {f.photo ? 'Fotoğrafı değiştir' : 'Fotoğraf ekle'}
            <input
              type="file"
              accept="image/*"
              hidden
              onChange={async (e) => {
                const file = e.target.files?.[0]
                e.target.value = ''
                if (file) up('photo', await resizeImage(file))
              }}
            />
          </label>
          {f.photo && <button type="button" className="link" onClick={() => up('photo', '')}>Kaldır</button>}
        </div>
        <Field label="Ad soyad *">
          <input value={f.name} onChange={(e) => up('name', e.target.value)} autoFocus={!student} required />
        </Field>
        <Field label="Telefon">
          <input type="tel" value={f.phone} onChange={(e) => up('phone', e.target.value)} placeholder="05xx xxx xx xx" />
        </Field>
        <Field label="E-posta">
          <input type="email" value={f.email} onChange={(e) => up('email', e.target.value)} />
        </Field>
        <div className="row2">
          <Field label="Veli adı">
            <input value={f.parent} onChange={(e) => up('parent', e.target.value)} />
          </Field>
          <Field label="Veli telefonu">
            <input type="tel" value={f.parentPhone} onChange={(e) => up('parentPhone', e.target.value)} />
          </Field>
        </div>
        <Field label="Varsayılan ders süresi" group>
          <DurationPicker value={f.duration} onChange={(v) => up('duration', v)} />
        </Field>

        <label className="check">
          <input type="checkbox" checked={!!f.flexible} onChange={(e) => up('flexible', e.target.checked)} />
          <span>Ders saati her hafta değişiyor (her hafta başında elle gireceğim)</span>
        </label>
        {!f.flexible && (
        <>
        <div className="field">
          <span>Haftalık ders saatleri</span>
          {f.weekly.length === 0 && <p className="muted small">Henüz sabit ders saati yok.</p>}
          {f.weekly.map((s, i) => (
            <div className="slot" key={i}>
              <select value={s.day} onChange={(e) => setSlot(i, 'day', Number(e.target.value))}>
                {HAFTA_SIRASI.map((d) => (
                  <option key={d} value={d}>{GUNLER[d]}</option>
                ))}
              </select>
              <input type="time" value={s.time} onChange={(e) => setSlot(i, 'time', e.target.value)} required />
              <select value={s.duration || f.duration} onChange={(e) => setSlot(i, 'duration', Number(e.target.value))}>
                <option value={30}>30 dk</option>
                <option value={40}>40 dk</option>
              </select>
              <button type="button" className="icon-btn" onClick={() => up('weekly', f.weekly.filter((_, j) => j !== i))} aria-label="Saati sil">✕</button>
            </div>
          ))}
          <button type="button" className="btn ghost" onClick={() => up('weekly', [...f.weekly, { day: 1, time: '17:00', duration: f.duration }])}>
            + Ders saati ekle
          </button>
        </div>
        <Field label="Haftalık dersler şu tarihten itibaren takvime gelsin">
          <input type="date" value={f.startDate || ''} onChange={(e) => up('startDate', e.target.value)} />
        </Field>
        </>
        )}
        <Field label="Genel not">
          <textarea rows={2} value={f.notes} onChange={(e) => up('notes', e.target.value)} />
        </Field>
        <button className="btn primary" type="submit">Kaydet</button>
      </form>
    </Modal>
  )
}

export function PaymentForm({ studentId, payment, onClose }) {
  const { dispatch } = useStore()
  const [f, setF] = useState(payment || { id: uid(), studentId, date: todayISO(), amount: '', lessons: 10, note: '' })
  const [old, setOld] = useState(Number(payment?.usedBefore) > 0)
  const [left, setLeft] = useState(payment?.usedBefore ? Number(payment.lessons) - Number(payment.usedBefore) : '')
  const up = (k, v) => setF((x) => ({ ...x, [k]: v }))
  const custom = ![10, 20].includes(f.lessons)
  const save = (e) => {
    e.preventDefault()
    const lessons = Number(f.lessons) || 0
    const usedBefore = old && left !== '' ? Math.min(lessons, Math.max(0, lessons - Number(left))) : 0
    dispatch({ type: 'savePayment', payment: { ...f, amount: Number(f.amount) || 0, lessons, usedBefore } })
    onClose()
  }
  const remove = () => {
    if (!confirm('Bu ödeme silinsin mi?')) return
    dispatch({ type: 'deletePayment', id: f.id })
    onClose()
  }
  return (
    <Modal title={payment ? 'Ödemeyi düzenle' : 'Paket / ödeme ekle'} onClose={onClose}>
      <form onSubmit={save} className="form">
        <Field label="Paket" group>
          <div className="seg">
            {[10, 20].map((n) => (
              <button type="button" key={n} className={f.lessons === n ? 'on' : ''} onClick={() => up('lessons', n)}>
                {n} ders
              </button>
            ))}
            <button type="button" className={custom ? 'on' : ''} onClick={() => up('lessons', custom ? f.lessons : '')}>
              Diğer
            </button>
          </div>
        </Field>
        {custom && (
          <Field label="Ders sayısı">
            <input type="number" inputMode="numeric" min="0" value={f.lessons} onChange={(e) => up('lessons', e.target.value === '' ? '' : Number(e.target.value))} required />
          </Field>
        )}
        <label className="check">
          <input type="checkbox" checked={old} onChange={(e) => setOld(e.target.checked)} />
          <span>Bu paketi uygulamadan önce aldı, bazı dersleri yapıldı</span>
        </label>
        {old && (
          <Field label="Bu paketten bugün kaç ders kaldı?">
            <input type="number" inputMode="numeric" min="0" max={f.lessons || undefined} value={left} onChange={(e) => setLeft(e.target.value)} placeholder="Ör. 3" required />
          </Field>
        )}
        <Field label="Ödenen tutar (₺)">
          <input type="number" inputMode="decimal" min="0" value={f.amount} onChange={(e) => up('amount', e.target.value)} required autoFocus={!payment} />
        </Field>
        <Field label="Ödeme tarihi">
          <input type="date" value={f.date} onChange={(e) => up('date', e.target.value)} required />
        </Field>
        <Field label="Not">
          <input value={f.note} onChange={(e) => up('note', e.target.value)} placeholder="Ör. nakit, havale" />
        </Field>
        <button className="btn primary" type="submit">Kaydet</button>
        {payment && <button type="button" className="btn danger-ghost" onClick={remove}>Ödemeyi sil</button>}
      </form>
    </Modal>
  )
}

export function ExtraLessonForm({ studentId, date, onClose }) {
  const { state, dispatch } = useStore()
  const first = state.students.find((s) => !s.archived)
  const [f, setF] = useState({ studentId: studentId || first?.id || '', date: date || todayISO(), time: '17:00', duration: 0 })
  const up = (k, v) => setF((x) => ({ ...x, [k]: v }))
  const student = state.students.find((s) => s.id === f.studentId)
  const duration = f.duration || student?.duration || 40
  const save = (e) => {
    e.preventDefault()
    if (!f.studentId) return
    dispatch({ type: 'saveLesson', lesson: { id: uid(), studentId: f.studentId, date: f.date, time: f.time, duration, status: 'planned', extra: true } })
    onClose()
  }
  if (!first) {
    return (
      <Modal title="Ek ders" onClose={onClose}>
        <p className="muted">Önce bir öğrenci ekleyin.</p>
      </Modal>
    )
  }
  return (
    <Modal title="Ek ders ekle" onClose={onClose}>
      <form onSubmit={save} className="form">
        <Field label="Öğrenci">
          <select value={f.studentId} onChange={(e) => up('studentId', e.target.value)}>
            {state.students.filter((s) => !s.archived).sort((a, b) => a.name.localeCompare(b.name, 'tr')).map((s) => (
              <option key={s.id} value={s.id}>{s.name}</option>
            ))}
          </select>
        </Field>
        <div className="row2">
          <Field label="Tarih">
            <input type="date" value={f.date} onChange={(e) => up('date', e.target.value)} required />
          </Field>
          <Field label="Saat">
            <input type="time" value={f.time} onChange={(e) => up('time', e.target.value)} required />
          </Field>
        </div>
        <Field label="Süre" group>
          <DurationPicker value={duration} onChange={(v) => up('duration', v)} />
        </Field>
        <p className="muted small">Haftalık sabit dersler takvime kendiliğinden gelir. Burası telafi veya tek seferlik dersler için.</p>
        <button className="btn primary" type="submit">Ekle</button>
      </form>
    </Modal>
  )
}

const GECMIS_DURUM = ['done', 'absent', 'cancelled', 'skip']
const GECMIS_ETIKET = { done: 'Yapıldı', absent: 'Gelmedi', cancelled: 'İptal', skip: 'Ekleme' }

// Uygulamadan önce yapılmış dersleri toplu ekleme
export function PastLessonsForm({ student, onClose }) {
  const { state, dispatch } = useStore()
  const today = todayISO()
  const [from, setFrom] = useState(addDays(today, -28))
  const [to, setTo] = useState(addDays(today, -1))
  const [overrides, setOverrides] = useState({}) // id -> durum
  const [manual, setManual] = useState([]) // elle eklenen tarihler
  const [md, setMd] = useState({ date: addDays(today, -7), time: '17:00' })

  const existing = new Set(state.lessons.map((l) => l.id))
  const generated = []
  if (from && to && from <= to) {
    for (let d = from; d <= to && generated.length < 400; d = addDays(d, 1)) {
      for (const slot of student.flexible ? [] : student.weekly || []) {
        if (dayOfWeek(d) !== slot.day) continue
        const id = weeklyId(student.id, d, slot.time)
        if (existing.has(id)) continue
        generated.push({ id, studentId: student.id, date: d, time: slot.time, duration: slot.duration || student.duration || 40 })
      }
    }
  }
  const rows = [...generated, ...manual].sort((a, b) => (a.date + a.time).localeCompare(b.date + b.time))
  const statusOf = (r) => overrides[r.id] || 'done'
  const cycle = (r) => {
    const next = GECMIS_DURUM[(GECMIS_DURUM.indexOf(statusOf(r)) + 1) % GECMIS_DURUM.length]
    setOverrides({ ...overrides, [r.id]: next })
  }
  const toAdd = rows.filter((r) => statusOf(r) !== 'skip')
  const used = toAdd.filter((r) => ['done', 'absent'].includes(statusOf(r))).length

  const addManual = () => {
    if (!md.date || !md.time) return
    setManual([...manual, { id: uid(), studentId: student.id, date: md.date, time: md.time, duration: student.duration || 40, extra: true }])
  }
  const save = () => {
    dispatch({ type: 'addLessons', lessons: toAdd.map((r) => ({ ...r, status: statusOf(r), past: true })) })
    onClose()
  }

  return (
    <Modal title="Geçmiş dersleri ekle" onClose={onClose}>
      <p className="muted small">
        Uygulamayı kullanmaya başlamadan önce yapılan dersleri buradan ekle. Haftalık programa göre seçtiğin tarihler arasındaki dersler
        listelenir. Hepsi “Yapıldı” olarak gelir; değiştirmek için durumuna dokun.
      </p>
      <div className="row2">
        <Field label="Başlangıç">
          <input type="date" value={from} max={today} onChange={(e) => setFrom(e.target.value)} />
        </Field>
        <Field label="Bitiş">
          <input type="date" value={to} max={today} onChange={(e) => setTo(e.target.value)} />
        </Field>
      </div>
      {(student.flexible || (student.weekly || []).length === 0) && (
        <p className="muted small">Bu öğrencinin haftalık programı yok. Dersleri aşağıdan tek tek tarih girerek ekleyebilirsin.</p>
      )}

      <div className="past-list">
        {rows.length === 0 && <p className="muted small center">Bu aralıkta eklenecek ders yok.</p>}
        {rows.map((r) => {
          const st = statusOf(r)
          return (
            <div key={r.id} className={`past-row ${st === 'skip' ? 'skip' : ''}`}>
              <span>
                {GUNLER_KISA[dayOfWeek(r.date)]} {formatDate(r.date, { day: 'numeric', month: 'short', year: 'numeric' })} · {r.time}
              </span>
              <button type="button" className={`past-st st-${st}`} onClick={() => cycle(r)}>
                {GECMIS_ETIKET[st]}
              </button>
            </div>
          )
        })}
      </div>

      <div className="move-box">
        <span className="muted small">Programda olmayan bir tarih ekle</span>
        <div className="slot past-add">
          <input type="date" value={md.date} max={today} onChange={(e) => setMd({ ...md, date: e.target.value })} />
          <input type="time" value={md.time} onChange={(e) => setMd({ ...md, time: e.target.value })} />
          <button type="button" className="btn ghost small" onClick={addManual}>Ekle</button>
        </div>
      </div>

      <p className="muted small center">
        {toAdd.length} ders eklenecek, bunlardan {used} tanesi ders hakkından düşecek.
      </p>
      <button className="btn primary" onClick={save} disabled={toAdd.length === 0}>
        {toAdd.length} dersi kaydet
      </button>
    </Modal>
  )
}

// Saati her hafta değişen öğrenciler için o haftanın derslerini girme
export function WeekPlanForm({ start, onClose }) {
  const { state, dispatch } = useStore()
  const days = Array.from({ length: 7 }, (_, i) => addDays(start, i))
  const end = days[6]
  const flex = state.students.filter((s) => s.flexible && !s.archived).sort((a, b) => a.name.localeCompare(b.name, 'tr'))
  const [drafts, setDrafts] = useState({}) // studentId -> {date, time, duration}
  const t = todayISO()
  const defDate = t >= start && t <= end ? t : start
  const draftOf = (s) => drafts[s.id] || { date: defDate, time: '17:00', duration: s.duration || 40 }
  const setDraft = (s, k, v) => setDrafts({ ...drafts, [s.id]: { ...draftOf(s), [k]: v } })
  const lessonsOf = (sid) =>
    state.lessons
      .filter((l) => l.studentId === sid && l.date >= start && l.date <= end)
      .sort((a, b) => (a.date + a.time).localeCompare(b.date + b.time))
  const add = (s) => {
    const d = draftOf(s)
    if (!d.date || !d.time) return
    dispatch({ type: 'saveLesson', lesson: { id: uid(), studentId: s.id, date: d.date, time: d.time, duration: d.duration, status: 'planned', extra: true, weekPlan: true } })
  }
  const remove = (l) => {
    if (l.status !== 'planned' && !confirm('Bu ders işaretlenmiş. Yine de silinsin mi?')) return
    dispatch({ type: 'deleteLesson', id: l.id })
  }
  const title = `${formatDate(start, { day: 'numeric', month: 'short' })} – ${formatDate(end, { day: 'numeric', month: 'short' })}`

  return (
    <Modal title={`Bu haftanın dersleri (${title})`} onClose={onClose}>
      {flex.length === 0 ? (
        <p className="muted">
          Saati her hafta değişen öğrenci yok. Öğrencinin “Düzenle” ekranında “Ders saati her hafta değişiyor” kutusunu işaretleyince burada görünür.
        </p>
      ) : (
        <p className="muted small">Her öğrenci için bu haftaki ders gününü ve saatini seçip Ekle'ye bas. Haftada birden fazla ders varsa tekrar ekle.</p>
      )}
      {flex.map((s) => {
        const d = draftOf(s)
        const ls = lessonsOf(s.id)
        return (
          <div key={s.id} className="plan-card">
            <div className="plan-head">
              <Avatar student={s} />
              <b>{s.name}</b>
              {ls.length === 0 ? <span className="pill orange">girilmedi</span> : <span className="pill green">{ls.length} ders</span>}
            </div>
            {ls.map((l) => (
              <div key={l.id} className="plan-lesson">
                <span>
                  {GUNLER[dayOfWeek(l.date)]} {l.time} · {l.duration} dk
                </span>
                <button type="button" className="link small" onClick={() => remove(l)}>Sil</button>
              </div>
            ))}
            <div className="plan-add">
              <select value={d.date} onChange={(e) => setDraft(s, 'date', e.target.value)}>
                {days.map((x) => (
                  <option key={x} value={x}>
                    {GUNLER[dayOfWeek(x)]}, {formatDate(x, { day: 'numeric', month: 'long' })}
                  </option>
                ))}
              </select>
              <input type="time" value={d.time} onChange={(e) => setDraft(s, 'time', e.target.value)} />
              <select value={d.duration} onChange={(e) => setDraft(s, 'duration', Number(e.target.value))}>
                <option value={30}>30 dk</option>
                <option value={40}>40 dk</option>
              </select>
              <button type="button" className="btn primary small" onClick={() => add(s)}>Ekle</button>
            </div>
          </div>
        )
      })}
      <button className="btn ghost" onClick={onClose}>Bitti</button>
    </Modal>
  )
}
