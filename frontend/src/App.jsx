import { useEffect, useRef, useState } from 'react'
import { api } from './api.js'

const STATUSES = ['WISHLIST', 'APPLIED', 'TEST', 'INTERVIEW', 'OFFER', 'REJECTED', 'GHOSTED']
const BLANK = { company: '', role: '', location: '', source: '', status: 'APPLIED',
  appliedOn: '', followUpOn: '', link: '', contact: '', notes: '' }

// Conditional rendering: show Login or Dashboard depending on whether we have a token.
export default function App() {
  const [loggedIn, setLoggedIn] = useState(!!localStorage.getItem('jt_token'))
  if (!loggedIn) return <Login onDone={() => setLoggedIn(true)} />
  return <Dashboard onLogout={() => { localStorage.removeItem('jt_token'); setLoggedIn(false) }} />
}

function Login({ onDone }) {
  const [isNew, setIsNew] = useState(false)
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  async function tryDemo() {
    setBusy(true)
    try {
      const res = await api('/auth/demo', 'POST')
      localStorage.setItem('jt_token', res.token)
      onDone()
    } catch (err) { setError(err.message); setBusy(false) }
  }
  async function submit(e) {
    e.preventDefault() // no page reload
    // FormData reads every input by its "name" attribute.
    const data = Object.fromEntries(new FormData(e.target))
    try {
      const res = await api(isNew ? '/auth/register' : '/auth/login', 'POST', data)
      localStorage.setItem('jt_token', res.token)
      onDone()
    } catch (err) { setError(err.message) }
  }
  return (
    <div className="auth">
     <aside>
      <h1>Track every application. Miss no follow-up.</h1>
      <p>Your private job search dashboard, backed by a secured Spring Boot API.</p>
      <ul><li>Login protected with JWT and BCrypt</li><li>Only you can see your data</li><li>Export everything to CSV</li></ul>
     </aside>
     <main className="narrow">
      <h2>{isNew ? 'Create your account' : 'Welcome back'}</h2>
      {error && <p className="error" role="alert">{error}</p>}
      <button className="demo" disabled={busy} onClick={tryDemo}>{busy ? 'Setting up…' : '🚀 Try demo, no sign-up'}</button>
      <p className="or">or use your account</p>
      <form onSubmit={submit}>
        {isNew && <input name="name" placeholder="Name" required />}
        <input name="email" type="email" placeholder="Email" required />
        <input name="password" type="password" placeholder="Password (8+ characters)" minLength="8" required />
        <button>{isNew ? 'Create account' : 'Log in'}</button>
      </form>
      <button className="link" onClick={() => setIsNew(!isNew)}>{isNew ? 'I have an account' : 'Create an account'}</button>
     </main>
    </div>
  )
}

function Dashboard({ onLogout }) {
  // STATE: whenever one of these changes, React redraws the screen.
  const [data, setData] = useState({ content: [], totalPages: 0 })
  const [stats, setStats] = useState({})
  const [due, setDue] = useState([])
  const [filter, setFilter] = useState({ q: '', status: '', page: 0 })
  const [editing, setEditing] = useState(null) // the job shown in the form
  const [error, setError] = useState('')

  const latest = useRef(0) // number of the newest request

  async function load() {
    const mine = ++latest.current
    const query = new URLSearchParams({ page: filter.page, ...(filter.q && { q: filter.q }),
      ...(filter.status && { status: filter.status }) })
    // Promise.all runs the three requests in parallel.
    const [list, s, d] = await Promise.all([
      api('/applications?' + query), api('/applications/stats'), api('/applications/due')])
    if (mine !== latest.current) return // an older reply arrived late, so ignore it
    // The last item on this page was deleted: go back one page.
    if (list.content.length === 0 && filter.page > 0) return setFilter({ ...filter, page: filter.page - 1 })
    setData(list); setStats(s); setDue(d)
  }
  const run = action => action().then(() => setError('')).catch(e => setError(e.message))
  // useEffect runs again every time "filter" changes.
  // Waits 300 ms after the last keystroke before searching (debounce).
  useEffect(() => {
    const timer = setTimeout(() => run(load), 300)
    return () => clearTimeout(timer)
  }, [filter])

  const save = job => run(async () => {
    const body = { ...job, appliedOn: job.appliedOn || null, followUpOn: job.followUpOn || null }
    await api(job.id ? `/applications/${job.id}` : '/applications', job.id ? 'PUT' : 'POST', body)
    setEditing(null)
    await load()
  })
  const remove = job => window.confirm(`Delete ${job.company}?`) &&
    run(async () => { await api(`/applications/${job.id}`, 'DELETE'); await load() })
  const download = () => run(async () => {
    const a = document.createElement('a')
    a.href = URL.createObjectURL(await api('/applications/export'))
    a.download = 'job-applications.csv'
    a.click()
  })

  const total = STATUSES.reduce((sum, s) => sum + (stats[s] || 0), 0)
  const sent = total - (stats.WISHLIST || 0) // wishlist jobs are not applied yet
  const rate = sent ? Math.round(((stats.INTERVIEW || 0) + (stats.OFFER || 0)) * 100 / sent) : 0

  return (
    <main>
      <header>
        <h1>Job Tracker</h1>
        <nav>
          <a href="/swagger-ui.html" target="_blank" rel="noreferrer">API docs</a>
          <button className="link" onClick={onLogout}>Log out</button>
        </nav>
      </header>
      {/* DERIVED DATA: calculated from state on each render, not stored */}
      <section className="hero">
        <div><strong>{total}</strong>tracked</div>
        <div><strong>{rate}%</strong>at interview or offer</div>
        <div><strong>{due.length}</strong>follow-ups due</div>
      </section>
      {error && <p className="error" role="alert">{error}</p>}
      {total > 0 && <div className="pipeline" aria-hidden="true">
        {STATUSES.map(s => <span key={s} className={s} style={{ flex: stats[s] || 0 }} />)}
      </div>}
      <div className="stats">
        {STATUSES.map(s => (
          <button key={s} className={`${s} ${filter.status === s ? 'on' : ''}`}
            onClick={() => setFilter({ ...filter, status: filter.status === s ? '' : s, page: 0 })}>
            <strong>{stats[s] || 0}</strong>{s.toLowerCase()}
          </button>
        ))}
      </div>
      {due.length > 0 && <p className="due">Follow up today: {due.map(j => j.company).join(', ')}</p>}
      <div className="bar">
        <input placeholder="Search" value={filter.q} onChange={e => setFilter({ ...filter, q: e.target.value, page: 0 })} />
        <button onClick={() => setEditing(BLANK)}>Add application</button>
        <button onClick={download}>Export CSV</button>
      </div>
      {/* key resets the form when a different job is chosen */}
      {editing && <JobForm key={editing.id || 'new'} job={editing} error={error} onSave={save} onCancel={() => setEditing(null)} />}
      {data.content.length === 0 && <p className="empty">Nothing here yet. Add your first application.</p>}
      <div className="cards">
        {data.content.map(j => (
          <article key={j.id} className={j.status}>
            <span className="tag">{j.status.toLowerCase()}</span>
            <h3>{j.company}</h3>
            <p>{[j.role, j.location].filter(Boolean).join(', ')}</p>
            {j.followUpOn && <small>Follow up: {j.followUpOn}</small>}
            <footer>
              {j.link && <a href={j.link} target="_blank" rel="noreferrer">Job post</a>}
              <button className="link" onClick={() => setEditing(j)}>Edit</button>
              <button className="link" onClick={() => remove(j)}>Delete</button>
            </footer>
          </article>
        ))}
      </div>
      {data.totalPages > 1 && (
        <div className="bar">
          <button disabled={filter.page === 0} onClick={() => setFilter({ ...filter, page: filter.page - 1 })}>Previous</button>
          <button disabled={filter.page + 1 >= data.totalPages} onClick={() => setFilter({ ...filter, page: filter.page + 1 })}>Next</button>
        </div>
      )}
    </main>
  )
}

function JobForm({ job, error, onSave, onCancel }) {
  // The server may send null; inputs need an empty string instead.
  const [form, setForm] = useState(() => Object.fromEntries(
    Object.entries({ ...BLANK, ...job }).map(([k, v]) => [k, v ?? ''])))
  // One handler for every field, chosen by the input's name.
  const set = e => setForm({ ...form, [e.target.name]: e.target.value })
  const [saving, setSaving] = useState(false) // stops double clicks creating duplicates
  async function submit(e) {
    e.preventDefault()
    setSaving(true)
    await onSave(form)
    setSaving(false)
  }
  const field = (name, label, type = 'text') => (
    <label>{label}<input name={name} type={type} value={form[name]} onChange={set} required={name === 'company'} /></label>
  )
  return (
    <div className="overlay">
    <form className="panel" onSubmit={submit}>
      <h2>{job.id ? 'Edit application' : 'New application'}</h2>
      {error && <p className="error" role="alert">{error}</p>}
      {field('company', 'Company')}{field('role', 'Role')}{field('location', 'Location')}
      {field('source', 'Found on')}{field('appliedOn', 'Applied on', 'date')}{field('followUpOn', 'Follow up on', 'date')}
      {field('link', 'Job link', 'url')}{field('contact', 'Referral or contact')}
      <label>Status
        <select name="status" value={form.status} onChange={set}>
          {STATUSES.map(s => <option key={s}>{s}</option>)}
        </select>
      </label>
      <label>Notes<textarea name="notes" value={form.notes} onChange={set} /></label>
      <button disabled={saving}>{saving ? 'Saving…' : 'Save'}</button>
      <button type="button" onClick={onCancel}>Cancel</button>
    </form>
    </div>
  )
}
