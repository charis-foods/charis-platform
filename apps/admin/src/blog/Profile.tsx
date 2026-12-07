import { NotAllowed, Refused } from '@charis/shared/lib/call'
import { useQueryClient } from '@tanstack/react-query'
import { useState, type ReactElement } from 'react'
import { Link } from 'react-router-dom'
import { useAccount } from '../auth/account'
import { AreaInput, TextInput } from '../ui/Inputs'
import { Load } from '../ui/Load'
import { useNotice } from '../ui/notice'
import { Page, Work } from '../ui/Page'
import { authorAddress, blogActs, errorWords, notSavedWords, offlineWords, staleWords, useMyAuthor, type Author } from './data'
import { useLeave } from './leave'
import { cleanText } from './marks'
import { addPicture, pictureTypes } from './pictures'
import { AuthorBox, Face } from './Preview'
import './blog.css'

type Fields = Readonly<{ name: string; role_title: string; bio: string; photo_path: string }>
const fieldsOf = (a: Author | null): Fields => ({ name: a?.name ?? '', role_title: a?.role_title ?? '', bio: a?.bio ?? '', photo_path: a?.photo_path ?? '' })
const same = (a: Fields, b: Fields): boolean => JSON.stringify(a) === JSON.stringify(b)

const Form = ({ author, slug }: Readonly<{ author: Author | null; slug: string | null }>): ReactElement => {
  const client = useQueryClient()
  const account = useAccount()
  const { show } = useNotice()
  const [fields, setFields] = useState<Fields>(() => fieldsOf(author))
  const [saved, setSaved] = useState<Fields>(fields)
  const [version, setVersion] = useState<number | null>(author?.version ?? null)
  const [busy, setBusy] = useState(false)
  const [errors, setErrors] = useState<Readonly<Record<string, string>>>({})
  const [problem, setProblem] = useState<Readonly<{ words: string; reload: boolean }> | null>(null)
  const [photo, setPhoto] = useState<Readonly<{ busy: boolean; words: string | null }>>({ busy: false, words: null })
  const leave = useLeave(!same(fields, saved))
  const set = (key: keyof Fields) => (value: string): void => { setFields((was) => ({ ...was, [key]: value })) }
  const err = (key: string): string | undefined => (errors[key] === undefined ? undefined : errorWords(key, errors[key]))
  const userId = account.state === 'staff' ? account.userId : ''
  const save = async (): Promise<void> => {
    if (busy) return
    setBusy(true)
    setErrors({})
    setProblem(null)
    show(null)
    try {
      const reply = await blogActs.saveAuthor(fields, version)
      if (reply.result === 'done') {
        setSaved(fields)
        if (reply.version !== undefined) setVersion(reply.version)
        show({ look: 'success', words: 'Saved.' })
      } else if (reply.result === 'stale') setProblem({ words: staleWords(reply, 'profile'), reload: true })
      else setProblem({ words: offlineWords, reload: false })
    } catch (error) {
      if (error instanceof Refused) { setErrors(error.fields); setProblem({ words: notSavedWords, reload: false }) }
      else setProblem({ words: error instanceof NotAllowed ? 'You are not signed in as staff any more. Nothing was saved.' : offlineWords, reload: false })
    } finally {
      setBusy(false)
      await client.invalidateQueries({ queryKey: ['admin'] })
    }
  }
  const pick = async (file: File | undefined): Promise<void> => {
    if (file === undefined) return
    setPhoto({ busy: true, words: null })
    const added = await addPicture(file, { author: userId })
    if (added.ok) { set('photo_path')(added.path); setPhoto({ busy: false, words: null }) } else setPhoto({ busy: false, words: added.words })
  }
  return (
    <div className="stack">
      {leave.prompt}
      {problem !== null && (
        <div className="panel panel-error" role="alert">
          <p>{problem.words}</p>
          {problem.reload && <button type="button" className="button button-secondary" onClick={() => { leave.ask(() => { window.location.reload() }) }}>Reload</button>}
        </div>
      )}
      <div className="columns">
        <Work>
          <TextInput label="Name readers see" help={`2 to 60 characters. Your name, role, photo and bio show on your posts and your author page, and stay on your posts if you leave Charis. ${String(cleanText(fields.name).length)} / 60`} value={fields.name} change={set('name')} error={err('name')} disabled={busy} />
          <TextInput label="Role" help={'Up to 60 characters. For example, "Kitchen and products".'} value={fields.role_title} change={set('role_title')} error={err('role_title')} disabled={busy} />
          <div className="field">
            <span className="blog-label">Photo</span>
            <Face name={fields.name} photo={fields.photo_path === '' ? null : fields.photo_path} size="large" />
            <div className="actions">
              <label className="button button-secondary blog-pick">
                {fields.photo_path === '' ? 'Add photo' : 'Change photo'}
                <input className="visually-hidden" type="file" accept={pictureTypes} disabled={photo.busy || busy} onChange={(event) => { const chosen = event.target.files?.[0]; event.target.value = ''; void pick(chosen) }} />
              </label>
              {fields.photo_path !== '' && <button type="button" className="button button-secondary" disabled={busy} onClick={() => { set('photo_path')('') }}>Remove photo</button>}
            </div>
            <span className="field-help">A clear photo of your face. JPG, PNG or WebP. Shown in a circle.</span>
            {photo.busy && <span role="status" className="muted">Shrinking and uploading the photo…</span>}
            {photo.words !== null && <span className="field-error" role="alert">{photo.words}</span>}
            {err('photo_path') !== undefined && <span className="field-error">{err('photo_path')}</span>}
          </div>
          <AreaInput label="Short bio" help={`Up to 300 characters. No prices, phone numbers, emails or @handles. ${String(cleanText(fields.bio).length)} / 300`} value={fields.bio} change={set('bio')} error={err('bio')} disabled={busy} />
          <div className="actions"><button type="button" className="button button-start" disabled={busy || photo.busy} onClick={() => { void save() }}>Save profile</button></div>
        </Work>
        <Work title="What readers will see">
          <AuthorBox name={fields.name} role={fields.role_title} bio={fields.bio} photo={fields.photo_path === '' ? null : fields.photo_path} />
          {slug !== null && <p className="blog-meta">Your author page: {authorAddress(slug)}.</p>}
          <p className="blog-meta">Staff can choose you as an author once your name is saved.</p>
        </Work>
      </div>
    </div>
  )
}

export const Profile = (): ReactElement => {
  const mine = useMyAuthor()
  return (
    <Page title="My blog profile">
      <Link to="/blog">← Blog posts</Link>
      <p className="muted">How readers see you on your posts and your author page.</p>
      <Load query={mine}>{(author) => <Form author={author} slug={mine.data?.slug ?? null} />}</Load>
    </Page>
  )
}
