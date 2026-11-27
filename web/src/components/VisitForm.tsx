import { useState, type FormEvent } from 'react'
import { useTranslation } from 'react-i18next'
import { errorMessage } from '../lib/errors'
import { compressPhoto } from '../lib/photo'
import type { Project } from '../lib/types'

interface Props {
  mode: 'in' | 'out'
  project: Project
  initialTask?: string
  switchingFrom?: Project
  onSubmit(task: string, workDone?: string, photo?: Blob): Promise<void>
}

export function VisitForm({ mode, project, initialTask = '', switchingFrom, onSubmit }: Props) {
  const { t } = useTranslation()
  const [task, setTask] = useState(initialTask)
  const [workDone, setWorkDone] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [photo, setPhoto] = useState<Blob | null>(null)
  const [preview, setPreview] = useState('')

  async function pickPhoto(file: File | undefined) {
    if (!file) return
    try {
      const small = await compressPhoto(file)
      setPhoto(small)
      setPreview(URL.createObjectURL(small))
    } catch {
      setPhoto(file)
      setPreview(URL.createObjectURL(file))
    }
  }

  async function submit(e: FormEvent) {
    e.preventDefault()
    setBusy(true)
    setError('')
    try {
      const done = mode === 'out' ? workDone.trim() : undefined
      if (photo) await onSubmit(task.trim(), done, photo)
      else await onSubmit(task.trim(), done)
    } catch (err) {
      setError(errorMessage(t, err))
    } finally {
      setBusy(false)
    }
  }

  return (
    <form onSubmit={submit} className="stack card">
      <h2 style={{ margin: 0 }}>
        <span className="dot" style={{ background: project.color }} />
        {t(mode === 'in' ? 'scan.checkInTitle' : 'scan.checkOutTitle', { project: project.name })}
      </h2>
      {switchingFrom && <p className="warning">{t('scan.switchWarning', { project: switchingFrom.name })}</p>}
      <label>
        {t('scan.task')}
        <textarea value={task} onChange={(e) => setTask(e.target.value)} required autoFocus={mode === 'in'} />
      </label>
      {mode === 'out' && (
        <label>
          {t('scan.workDone')}
          <textarea value={workDone} onChange={(e) => setWorkDone(e.target.value)} autoFocus />
        </label>
      )}
      <label className="selfie">
        <input type="file" accept="image/*" capture="user" onChange={(e) => void pickPhoto(e.target.files?.[0])} />
        {preview ? <img src={preview} alt="" /> : <span aria-hidden="true">📷</span>}
        <span>{preview ? t('scan.selfieRetake') : t('scan.selfie')}</span>
      </label>
      {error && <p className="error" role="alert">{error}</p>}
      <button className="primary big" disabled={busy || task.trim() === ''}>
        {busy ? t('scan.gettingLocation') : t(mode === 'in' ? 'scan.checkIn' : 'scan.checkOut')}
      </button>
    </form>
  )
}
