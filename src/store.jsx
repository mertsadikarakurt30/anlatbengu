// Uygulama verisi: tarayıcının IndexedDB deposunda, yalnızca bu cihazda tutulur.
import { createContext, useContext, useEffect, useReducer, useRef, useState } from 'react'
import { get, set } from 'idb-keyval'

const KEY = 'anlatbengu-data-v1'
const EMPTY = { version: 1, students: [], payments: [], lessons: [], settings: { reminderMinutes: 15 } }

export const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8)

function reducer(state, action) {
  switch (action.type) {
    case 'load':
      return { ...EMPTY, ...action.data, settings: { ...EMPTY.settings, ...(action.data?.settings || {}) } }
    case 'saveStudent': {
      const exists = state.students.some((s) => s.id === action.student.id)
      return {
        ...state,
        students: exists
          ? state.students.map((s) => (s.id === action.student.id ? action.student : s))
          : [...state.students, action.student],
      }
    }
    case 'deleteStudent':
      return {
        ...state,
        students: state.students.filter((s) => s.id !== action.id),
        payments: state.payments.filter((p) => p.studentId !== action.id),
        lessons: state.lessons.filter((l) => l.studentId !== action.id),
      }
    case 'savePayment': {
      const exists = state.payments.some((p) => p.id === action.payment.id)
      return {
        ...state,
        payments: exists
          ? state.payments.map((p) => (p.id === action.payment.id ? action.payment : p))
          : [...state.payments, action.payment],
      }
    }
    case 'deletePayment':
      return { ...state, payments: state.payments.filter((p) => p.id !== action.id) }
    case 'saveLesson': {
      // Haftalık programdan gelen bir ders işaretlenince kalıcı kayda dönüşür.
      const { virtual: _virtual, ...lesson } = action.lesson
      const exists = state.lessons.some((l) => l.id === lesson.id)
      return {
        ...state,
        lessons: exists ? state.lessons.map((l) => (l.id === lesson.id ? { ...l, ...lesson } : l)) : [...state.lessons, lesson],
      }
    }
    case 'addLessons': {
      // Geçmiş dersleri toplu ekleme; aynı kimlikli kayıt varsa üzerine yazılmaz
      const ids = new Set(state.lessons.map((l) => l.id))
      return { ...state, lessons: [...state.lessons, ...action.lessons.filter((l) => !ids.has(l.id))] }
    }
    case 'deleteLesson':
      return { ...state, lessons: state.lessons.filter((l) => l.id !== action.id) }
    case 'settings':
      return { ...state, settings: { ...state.settings, ...action.settings } }
    default:
      return state
  }
}

const Ctx = createContext(null)

export function StoreProvider({ children }) {
  const [state, dispatch] = useReducer(reducer, EMPTY)
  const [ready, setReady] = useState(false)
  const loaded = useRef(false)

  useEffect(() => {
    get(KEY)
      .then((data) => {
        if (data) dispatch({ type: 'load', data })
      })
      .finally(() => {
        loaded.current = true
        setReady(true)
      })
    // Tarayıcıdan verileri kalıcı saklamasını iste
    navigator.storage?.persist?.().catch(() => {})
  }, [])

  useEffect(() => {
    if (loaded.current) set(KEY, state).catch((e) => console.error('Kaydedilemedi', e))
  }, [state])

  if (!ready) return <div className="loading">Yükleniyor…</div>
  return <Ctx.Provider value={{ state, dispatch }}>{children}</Ctx.Provider>
}

export function useStore() {
  return useContext(Ctx)
}

export function validateBackup(data) {
  return data && Array.isArray(data.students) && Array.isArray(data.payments) && Array.isArray(data.lessons)
}
