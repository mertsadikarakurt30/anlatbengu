import { useRef, useState } from 'react'
import { useStore, validateBackup } from '../store'
import { buildICS, shareOrDownload } from '../lib/ics'
import { todayISO } from '../lib/dates'

export default function Settings() {
  const { state, dispatch } = useStore()
  const fileRef = useRef(null)
  const [msg, setMsg] = useState('')
  const mins = state.settings.reminderMinutes

  const exportICS = async () => {
    const slots = state.students.reduce((a, s) => a + (s.weekly?.length || 0), 0)
    if (!slots) return setMsg('Önce öğrencilere haftalık ders saati ekle.')
    await shareOrDownload(buildICS(state.students, mins), 'ders-programi.ics', 'text/calendar')
  }
  const backup = async () => {
    await shareOrDownload(JSON.stringify(state, null, 2), `ders-takip-yedek-${todayISO()}.json`, 'application/json')
  }
  const restore = async (e) => {
    const file = e.target.files?.[0]
    e.target.value = ''
    if (!file) return
    try {
      const data = JSON.parse(await file.text())
      if (!validateBackup(data)) throw new Error('format')
      if (!confirm(`Yedekte ${data.students.length} öğrenci var. Şu anki tüm veriler bu yedekle değiştirilsin mi?`)) return
      dispatch({ type: 'load', data })
      setMsg('Yedek geri yüklendi.')
    } catch {
      setMsg('Bu dosya geçerli bir yedek değil.')
    }
  }

  return (
    <div className="stack">
      <section className="card">
        <h3>Hatırlatmalar (iPhone Takvimi)</h3>
        <p className="muted small">
          Haftalık dersleri iPhone Takvimi'ne alarmlı olarak ekler. Hatırlatmaları iPhone'un kendisi verir. Açılan menüde
          “Takvim”i seçip “Tümünü ekle”ye dokun. Ders saatleri değişirse eski etkinlikleri Takvim'den silip yeniden aktar.
        </p>
        <label className="field">
          <span>Dersten kaç dakika önce hatırlatılsın?</span>
          <select value={mins} onChange={(e) => dispatch({ type: 'settings', settings: { reminderMinutes: Number(e.target.value) } })}>
            {[5, 10, 15, 30, 60].map((m) => (
              <option key={m} value={m}>{m} dakika</option>
            ))}
          </select>
        </label>
        <button className="btn primary" onClick={exportICS}>Ders programını Takvim'e aktar</button>
      </section>

      <section className="card">
        <h3>Yedekleme</h3>
        <p className="muted small">
          Veriler yalnızca bu telefonda durur. Ana ekrandaki simge silinirse veriler de silinir. Ayda bir yedek alıp Dosyalar'a,
          iCloud'a veya WhatsApp'ta kendine kaydetmen önerilir.
        </p>
        <button className="btn primary" onClick={backup}>Yedek al</button>
        <button className="btn ghost" onClick={() => fileRef.current?.click()}>Yedekten geri yükle</button>
        <input ref={fileRef} type="file" accept="application/json,.json" hidden onChange={restore} />
      </section>

      {msg && <p className="toast" onClick={() => setMsg('')}>{msg}</p>}

      <section className="card">
        <h3>Ana ekrana ekleme</h3>
        <p className="muted small">
          Safari'de bu sayfayı açıp alttaki Paylaş düğmesine, sonra “Ana Ekrana Ekle”ye dokun. Uygulamayı hep ana ekrandaki
          simgeden aç, çünkü veriler orada saklanır.
        </p>
      </section>
      <p className="muted small center">AnlatBengü Ders Takip · {state.students.length} öğrenci</p>
    </div>
  )
}
