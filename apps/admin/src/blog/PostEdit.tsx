import { Answered, NotAllowed, Refused } from '@charis/shared/lib/call'
import { Confirm } from '@charis/shared/components/Confirm'
import { FormRow } from '@charis/shared/components/Layout'
import { portalUrl, websiteUrl } from '@charis/shared/links'
import { useQueryClient } from '@tanstack/react-query'
import { useCallback, useEffect, useRef, useState, type ReactElement } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { useAccount } from '../auth/account'
import { SelectInput, TextInput } from '../ui/Inputs'
import { Load } from '../ui/Load'
import { useNotice } from '../ui/notice'
import { Page, Work } from '../ui/Page'
import {
  blankPost, blogActs, errorWords, fieldsOf, goneWords, invalidStatusWords, notFoundWords, notPublishedWords, notSavedWords, offlineWords, pictureUrl, postAddress, shownAddress, staleWords, topics, useChoices, useMyAuthor, usePost,
  type Author, type Choice, type Post, type PostFields, type PostStatus, type Reply,
} from './data'
import { useSaid } from './useSaid'
import { useLeave } from './leave'
import { cleanText, readMinutes, wordCount } from './marks'
import { PicturePicker, usePictureUpload } from './PicturePicker'
import { StatusBadge } from './Posts'
import { BlogCard, Marks, ShareCard } from './Preview'
import { Toolbar } from './Toolbar'
import './blog.css'

const same = (a: PostFields, b: PostFields): boolean => JSON.stringify(a) === JSON.stringify(b)
const count = (text: string, max: number): string => `${cleanText(text).length.toLocaleString('en-NG')} / ${max.toLocaleString('en-NG')}`

const missingOf = (f: PostFields): readonly string[] => [
  ...(cleanText(f.title).length < 3 ? ['Title'] : []), ...(f.cover_path === '' ? ['Cover picture'] : []), ...(cleanText(f.cover_alt).length < 3 ? ['Describe the cover picture'] : []),
  ...(cleanText(f.summary).length < 10 ? ['Short summary'] : []), ...(f.author_id === '' ? ['Author'] : []), ...(f.topic === '' ? ['Topic'] : []),
  ...(cleanText(f.body).length < 200 ? ['Post (at least 200 characters)'] : []),
]

type Problem = Readonly<{ words: string; reload: boolean }>

type EditorProps = Readonly<{ post: Post | null; mine: Author | null; choices: readonly Choice[] }>

const Editor = ({ post, mine, choices }: EditorProps): ReactElement => {
  const navigate = useNavigate()
  const client = useQueryClient()
  const account = useAccount()
  const { show } = useNotice()
  const [id] = useState(() => post?.id ?? crypto.randomUUID())
  const [fields, setFields] = useState<PostFields>(() => (post === null ? { ...blankPost, author_id: mine?.user_id ?? '' } : fieldsOf(post)))
  const [saved, setSaved] = useState<PostFields>(fields)
  const [version, setVersion] = useState<number | null>(post?.version ?? null)
  const [status, setStatus] = useState<PostStatus>(post?.status ?? 'draft')
  const [slug, setSlug] = useState<string | null>(post?.slug ?? null)
  const [tab, setTab] = useState<'write' | 'preview'>('write')
  const [busy, setBusy] = useState(false)
  const [errors, setErrors] = useState<Readonly<Record<string, string>>>({})
  const [problem, setProblem] = useState<Problem | null>(null)
  const [asking, setAsking] = useState(false)
  const cover = usePictureUpload({ cover: true })
  const [copied, setCopied] = useState<string | null>(null)
  const area = useRef<HTMLTextAreaElement>(null)
  const postField = useRef<HTMLDivElement>(null)
  const editor = useRef<HTMLDivElement>(null)
  const top = useRef<HTMLDivElement>(null)
  const copyBox = useRef<HTMLInputElement>(null)
  const returnPublishFocus = useRef(false)
  const focusAsk = useCallback((box: HTMLDivElement | null) => { if (box?.getClientRects().length) box.focus() }, [])
  const focusPublish = useCallback((button: HTMLButtonElement | null) => {
    if (returnPublishFocus.current && button?.getClientRects().length) {
      returnPublishFocus.current = false
      button.focus()
    }
  }, [])
  const closePublish = (): void => { returnPublishFocus.current = true; setAsking(false) }
  const dirty = !same(fields, saved)
  const current = useRef(fields)
  current.current = fields
  const leave = useLeave(dirty)
  const locked = busy || asking
  const set = (key: keyof PostFields) => (value: string): void => { setAsking(false); setFields((was) => ({ ...was, [key]: value })) }
  const err = (key: string): string | undefined => (errors[key] === undefined ? undefined : errorWords(key, errors[key]))
  useEffect(() => {
    if (problem === null || busy) return
    const field = editor.current?.querySelector<HTMLElement>('[aria-invalid="true"]:not(:disabled)')
    if (field === undefined || field === null) top.current?.focus()
    else field.focus()
  }, [busy, problem])
  useEffect(() => { if (copied !== null && copied !== 'Address copied.') copyBox.current?.select() }, [copied])

  const fail = (error: unknown, refused: string): void => {
    if (error instanceof Refused) {
      setErrors(error.fields)
      if (error.fields['body'] !== undefined) setTab('write')
      setProblem({ words: refused, reload: false })
      return
    }
    if (error instanceof Answered && error.code === 'not_found') { setProblem({ words: notFoundWords, reload: false }); return }
    setProblem({ words: error instanceof NotAllowed ? 'You are not signed in as staff any more. Nothing was saved.' : offlineWords, reload: false })
  }
  const answered = (reply: Reply): reply is Extract<Reply, { result: 'done' }> => {
    if (reply.result === 'done') return true
    if (reply.result === 'gone') { leave.allow(); void navigate('/blog', { state: { said: goneWords } }); return false }
    setProblem(reply.result === 'stale' ? { words: staleWords(reply, 'post'), reload: true } : { words: invalidStatusWords, reload: true })
    return false
  }
  const run = async (work: () => Promise<void>, refused = notSavedWords): Promise<void> => {
    if (busy) return
    setBusy(true)
    setErrors({})
    setProblem(null)
    show(null)
    try {
      await work()
    } catch (error) {
      fail(error, refused)
    } finally {
      setBusy(false)
      await client.invalidateQueries({ queryKey: ['admin'] })
    }
  }
  const finish = (words: string, sent: PostFields): void => {
    if (post === null && same(current.current, sent)) { leave.allow(); void navigate(`/blog/${id}`, { replace: true, state: { said: words } }); return }
    show({ look: 'success', words })
  }
  const saveNow = async (sent: PostFields): Promise<number | null> => {
    const reply = await blogActs.save(id, sent, version)
    if (!answered(reply)) return null
    setSaved(sent)
    if (reply.version !== undefined) setVersion(reply.version)
    if (reply.slug !== undefined) setSlug(reply.slug)
    return reply.version ?? version
  }
  const unchanged = (): boolean => {
    if (dirty || version === null) return false
    show({ look: 'neutral', words: 'No changes to save.' })
    return true
  }
  const save = (): void => {
    if (unchanged()) return
    const sent = fields
    void run(async () => { if (await saveNow(sent) !== null) finish(status === 'published' ? 'Saved. Readers will see it within about 10 minutes.' : 'Saved.', sent) })
  }
  const startPublish = (): void => {
    if (!dirty && version !== null) { setAsking(true); return }
    const sent = fields
    void run(async () => { if (await saveNow(sent) !== null) setAsking(true) })
  }
  const publish = (): void => {
    setAsking(false)
    if (dirty || version === null) { startPublish(); return }
    const sent = fields
    void run(async () => {
      const reply = await blogActs.publish(id, version)
      if (!answered(reply)) return
      if (reply.version !== undefined) setVersion(reply.version)
      if (reply.slug !== undefined) setSlug(reply.slug)
      setStatus('published')
      finish('Published. It will be on the blog within about 10 minutes.', sent)
    }, notPublishedWords)
  }
  const takeDown = (): void => {
    void run(async () => {
      if (version === null) return
      const reply = await blogActs.takeDown(id, version)
      if (!answered(reply)) return
      if (reply.version !== undefined) setVersion(reply.version)
      setStatus('unpublished')
      show({ look: 'success', words: 'Taken down. It will be gone from the blog within about 10 minutes.' })
    })
  }
  const remove = (): void => {
    void run(async () => {
      if (version === null) return
      const reply = await blogActs.deleteDraft(id, version)
      if (!answered(reply)) return
      leave.allow()
      void navigate('/blog', { state: { said: 'Draft deleted.' } })
    })
  }
  const copy = (): void => {
    if (slug === null) return
    const address = postAddress(slug)
    const refused = (): void => { setCopied(address) }
    try {
      navigator.clipboard.writeText(address).then(() => { setCopied('Address copied.') }, refused)
    } catch {
      refused()
    }
  }

  const myId = account.state === 'staff' ? account.userId : ''
  const authorGone = fields.author_id !== '' && !choices.some((c) => c.user_id === fields.author_id)
  const authorOptions: readonly (readonly [string, string])[] = [
    ['', 'Choose an author'],
    ...(authorGone ? [[fields.author_id, `${post?.author_id === fields.author_id ? post.author_name ?? 'Former staff' : 'Former staff'} (no longer on staff)`] as const] : []),
    ...choices.map((c) => [c.user_id, c.user_id === myId ? `${c.name} (you)` : c.name] as const),
  ]
  const author = choices.find((c) => c.user_id === fields.author_id) ?? (fields.author_id === '' ? null : { name: post?.author_name ?? 'Former staff', photo_path: null })
  const missing = missingOf(fields)
  const title = cleanText(fields.title)
  const authorName = author?.name ?? 'No author yet'
  const live = status === 'published'

  const publishLabel = status === 'unpublished' ? 'Publish again' : 'Publish'
  const main = (
    <>
      {status === 'draft' && <button type="button" className="button button-secondary" data-bottom-cta disabled={busy} onClick={save}>Save draft</button>}
      {live && (
        <Confirm action="Save changes" confirm="Update" cancel="Not yet" bottomCta busy={busy} check={() => !unchanged()} run={save}>
          <p>Update the live post? Readers will see your changes within about 10 minutes.</p>
        </Confirm>
      )}
      {status === 'unpublished' && <button type="button" className="button" data-bottom-cta disabled={busy} onClick={save}>Save changes</button>}
      {status !== 'published' && !asking && <button ref={focusPublish} type="button" className={status === 'draft' ? 'button' : 'button button-secondary'} data-bottom-cta disabled={busy} onClick={startPublish}>{publishLabel}</button>}
      {asking && (
        <div className="confirm" role="group" aria-label={`Confirm: ${publishLabel}`} tabIndex={-1} ref={focusAsk} onKeyDown={(event) => { if (event.key === 'Escape' && !busy) closePublish() }}>
          <p>Publish this post? "{title}" by {authorName} will be on foodsfromcharis.com/blog for everyone within about 10 minutes. Its address, {shownAddress(slug ?? '')}, can't be changed after this.</p>
          <div className="actions">
            <button type="button" className="button" disabled={busy} onClick={publish}>Publish</button>
            <button type="button" className="button button-secondary" disabled={busy} onClick={closePublish}>Not yet</button>
          </div>
        </div>
      )}
    </>
  )
  const more = (
    <>
      {status !== 'published' && missing.length > 0 && <p className="blog-meta">To publish, add: {missing.join(', ')}.</p>}
      {status === 'draft' && <button type="button" className="button-link" onClick={() => { setTab('preview'); postField.current?.scrollIntoView({ block: 'start' }) }}>Preview</button>}
      {status === 'draft' && version !== null && (
        <Confirm action="Delete draft" confirm="Delete" cancel="Keep it" destructive busy={busy} check={() => true} run={remove}>
          <p>Delete this draft? It has never been published. This can't be undone.</p>
        </Confirm>
      )}
      {live && slug !== null && (
        <>
          <a className="button button-secondary" href={postAddress(slug)} target="_blank" rel="noopener noreferrer">Open the post<span className="visually-hidden"> (opens in new tab)</span></a>
          <button type="button" className="button button-secondary" onClick={copy}>Copy the address</button>
          {copied === 'Address copied.' && <p role="status" className="blog-copied">Address copied.</p>}
          {copied !== null && copied !== 'Address copied.' && (
            <div className="field" role="status">
              <label htmlFor={`copy-${id}`}>Copy this address: {copied}</label>
              <input id={`copy-${id}`} ref={copyBox} readOnly value={copied} />
            </div>
          )}
          <p className="blog-meta">Once the post shows on the blog (up to about 10 minutes), paste the address into WhatsApp to yourself. The card should show the title and picture.</p>
          <Confirm action="Take down" confirm="Take down" cancel="Keep it live" destructive busy={busy} check={() => true} run={takeDown}>
            <p>Take down this post? It will be gone from the blog within about 10 minutes, and its address will show Page not found. It stays here as Taken down, and you can edit it and publish it again.</p>
          </Confirm>
        </>
      )}
      {post !== null && status === 'unpublished' && <Link className="button-link" to={`/blog/${id}/history`}>View history</Link>}
    </>
  )

  return (
    <div className="blog-edit" ref={editor}>
      {leave.prompt}
      <div ref={top} tabIndex={-1}>
        {problem !== null && (
          <div className="panel panel-error" role="alert">
            <p>{problem.words}</p>
            {problem.reload && <button type="button" className="button button-secondary" onClick={() => { leave.ask(() => { window.location.reload() }) }}>Reload</button>}
          </div>
        )}
      </div>
      <div className="layout-form-side blog-columns">
        <div className="stack">
          <Work>
            <div className="blog-title-field"><TextInput label="Title" help={`3 to 90 characters. Shown on the blog and when the post is shared. ${count(fields.title, 90)}`} value={fields.title} change={set('title')} error={err('title')} disabled={locked} /></div>
            <div className="field">
              <span className="blog-label" id={`cover-${id}`}>Cover picture</span>
              {fields.cover_path !== '' && <img className="blog-cover-preview" src={pictureUrl(fields.cover_path)} alt={fields.cover_alt} />}
              <PicturePicker label={fields.cover_path === '' ? 'Choose picture' : 'Change picture'} disabled={cover.busy || locked} help={`cover-${id}-help${err('cover_path') === undefined ? '' : ` cover-${id}-error`}`} invalid={err('cover_path') !== undefined} pick={(file) => cover.pick(file, (added) => { set('cover_path')(added.path) })} />
              <span id={`cover-${id}-help`} className="field-help">JPG, PNG or WebP. We shrink it before it uploads. Wide pictures work best.</span>
              {cover.busy && <span role="status" className="muted">Shrinking and uploading the picture…</span>}
              {cover.note !== null && <span role="status" className="muted">{cover.note}</span>}
              {cover.words !== null && <span className="field-error" role="alert">{cover.words}</span>}
              {err('cover_path') !== undefined && <span id={`cover-${id}-error`} className="field-error">{err('cover_path')}</span>}
            </div>
            <TextInput label="Describe the cover picture" size="full" help={'For people who can\'t see it. For example, "Cartons of Charis foods on shelves in our store room."'} value={fields.cover_alt} change={set('cover_alt')} error={err('cover_alt')} disabled={locked} />
            <TextInput label="Short summary" size="full" help={`10 to 200 characters. Shown under the title on the blog and in shared links. ${count(fields.summary, 200)}`} value={fields.summary} change={set('summary')} error={err('summary')} disabled={locked} />
            <FormRow>
              <SelectInput label="Author" help="Staff with a blog profile." value={fields.author_id} change={set('author_id')} options={authorOptions} error={err('author_id')} disabled={locked} />
              <SelectInput label="Topic" value={fields.topic} change={set('topic')} options={[['', 'Choose a topic'], ...topics]} error={err('topic')} disabled={locked} />
            </FormRow>
            {mine === null && <p className="blog-meta"><Link to="/blog/profile">Save your blog profile first.</Link></p>}
            {fields.topic === 'distributors-and-supermarkets' && (
              <div className="panel panel-neutral blog-reminder">
                <p>Link to the For distributors page, For supermarkets page or the terms rather than writing earnings, delivery or terms here. Those pages are kept up to date.</p>
                <p><a href={`${websiteUrl}/distributors`} target="_blank" rel="noopener noreferrer">For distributors</a> · <a href={`${websiteUrl}/supermarkets`} target="_blank" rel="noopener noreferrer">For supermarkets</a> · <a href={`${portalUrl}/terms`} target="_blank" rel="noopener noreferrer">Terms</a></p>
              </div>
            )}
            <div ref={postField} className="field blog-post-field">
              <span className="blog-label" id={`post-${id}`}>Post</span>
              <div className="tabs" role="tablist" aria-label="Write or preview">
                <button type="button" role="tab" className="chip" aria-selected={tab === 'write'} onClick={() => { setTab('write') }}>Write</button>
                <button type="button" role="tab" className="chip" aria-selected={tab === 'preview'} onClick={() => { setTab('preview') }}>Preview</button>
              </div>
              {tab === 'write' ? (
                <>
                  {fields.body === '' && <button type="button" className="button button-secondary button-start" disabled={locked} onClick={() => { set('body')('## About this recipe\n\nDescribe the dish.\n\n## Ingredients\n\n- List ingredients and amounts.\n\n## Method\n\n1. Write the steps.\n\n## Serving\n\nExplain how to serve it.'); area.current?.focus() }}>Start a recipe</button>}
                  <Toolbar area={area} body={fields.body} change={set('body')} disabled={locked} />
                  <textarea ref={area} className="blog-body" aria-labelledby={`post-${id}`} aria-describedby={`post-${id}-help${err('body') === undefined ? '' : ` post-${id}-error`}`} aria-invalid={err('body') === undefined ? undefined : true} value={fields.body} readOnly={locked} onChange={(event) => { set('body')(event.target.value) }} />
                </>
              ) : <div className="blog-preview" role="tabpanel" aria-label="Preview"><Marks body={fields.body} /></div>}
              {err('body') !== undefined && <span id={`post-${id}-error`} className="field-error">{err('body')}</span>}
              <span id={`post-${id}-help`} className="field-help">{count(fields.body, 20_000)}. Use the buttons, or type the marks yourself. Preview shows the post as readers will see it. Links start with https:// or are a page on our website, such as /where. Up to 10 pictures. Prices, phone numbers, emails and @handles can't be saved. Amounts of 100 or more next to price or earnings words are refused. Numbers of 100 or more before words such as for or per can look like prices. Cooking temperatures such as 180 degrees are allowed. Write “Bake at 180 degrees for 25 minutes” or “Serves 100 people on a tray”. Eight or more digits joined by spaces or punctuation are refused, including dates such as 2026-12-09. Write 9 December 2026 instead.</span>
            </div>
          </Work>
        </div>
        <div className="stack blog-side">
          <Work title="Status">
            <div className="blog-status"><StatusBadge status={status} />{post !== null && status === post.status && <span className="blog-meta">{post.status_line}</span>}</div>
            <dl className="facts">
              <dt>Characters</dt><dd>{cleanText(fields.body).length.toLocaleString('en-NG')}</dd>
              <dt>Words</dt><dd>{wordCount(fields.body).toLocaleString('en-NG')}</dd>
              <dt>Read time</dt><dd>{readMinutes(fields.body)} min read</dd>
              <dt>Address</dt><dd>{slug === null ? 'Made from the title when you save.' : shownAddress(slug)}<br /><span className="blog-meta">{status === 'draft' ? 'Follows the title until you publish.' : 'Fixed now it has been published.'}</span></dd>
            </dl>
            <div className="blog-buttons"><div className="blog-main-wide actions">{main}</div>{more}</div>
          </Work>
          <Work title="What readers will see">
            <p className="blog-meta">When the link is shared on WhatsApp or Facebook:</p>
            <ShareCard title={fields.title} summary={fields.summary} cover={fields.cover_path} />
            <p className="blog-meta">On the blog:</p>
            <BlogCard title={fields.title} summary={fields.summary} cover={fields.cover_path} coverAlt={fields.cover_alt} topic={fields.topic} author={author === null ? null : { name: author.name, photo: author.photo_path }} minutes={readMinutes(fields.body)} />
          </Work>
          {post !== null && <Link className="button-link blog-history-link" to={`/blog/${id}/history`}>History</Link>}
        </div>
      </div>
      <div className="blog-bar">{main}</div>
    </div>
  )
}

const New = (): ReactElement => {
  const mine = useMyAuthor()
  const choices = useChoices()
  return (
    <Page title="New post" back={{ to: '/blog', words: 'Blog posts' }}>
      <Load query={mine}>{(me) => <Load query={choices}>{(list) => <Editor post={null} mine={me} choices={list} />}</Load>}</Load>
    </Page>
  )
}

const Existing = ({ id }: Readonly<{ id: string }>): ReactElement => {
  useSaid()
  const post = usePost(id)
  const mine = useMyAuthor()
  const choices = useChoices()
  const held = useRef<Post | null>(null)
  if (post.data !== undefined && post.data !== null) held.current = post.data
  const shown = held.current
  return (
    <Page title="Blog post" heading={shown?.title ?? 'Blog post'} back={{ to: '/blog', words: 'Blog posts' }}>
      {shown === null
        ? <Load query={post}>{() => <Work><p>There is no such post. <Link to="/blog">Back to all blog posts</Link></p></Work>}</Load>
        : <Load query={mine}>{(me) => <Load query={choices}>{(list) => <Editor key={shown.id} post={shown} mine={me} choices={list} />}</Load>}</Load>}
    </Page>
  )
}

export const PostEdit = (): ReactElement => {
  const id = useParams()['id']
  if (id === undefined) return <New />
  return <Existing key={id} id={id} />
}
