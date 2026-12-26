
import { useEffect, useRef, useState } from 'react'
import { api } from './api.js'
import './styles.css'

const STATUSES = [
  'WISHLIST', 'APPLIED', 'TEST', 'INTERVIEW',
  'OFFER', 'REJECTED', 'GHOSTED'
]

const BLANK = {
  company: '',
  role: '',
  location: '',
  source: '',
  status: 'APPLIED',
  appliedOn: '',
  followUpOn: '',
  link: '',
  contact: '',
  notes: ''
}

const STATUS_LABELS = {
  WISHLIST: 'Wishlist',
  APPLIED: 'Applied',
  TEST: 'Assessment',
  INTERVIEW: 'Interview',
  OFFER: 'Offer',
  REJECTED: 'Rejected',
  GHOSTED: 'No response'
}

export default function App() {
  const [loggedIn, setLoggedIn] = useState(
    !!localStorage.getItem('jt_token')
  )

  if (!loggedIn) {
    return <Login onDone={() => setLoggedIn(true)} />
  }

  return (
    <Dashboard
      onLogout={() => {
        localStorage.removeItem('jt_token')
        setLoggedIn(false)
      }}
    />
  )
}

function Login({ onDone }) {
  const [isNew, setIsNew] = useState(false)
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  async function tryDemo() {
    setBusy(true)
    setError('')

    try {
      const res = await api('/auth/demo', 'POST')
      localStorage.setItem('jt_token', res.token)
      onDone()
    } catch (err) {
      setError(err.message)
    } finally {
      setBusy(false)
    }
  }

  async function submit(e) {
    e.preventDefault()
    setBusy(true)
    setError('')

    const data = Object.fromEntries(new FormData(e.target))

    try {
      const res = await api(
        isNew ? '/auth/register' : '/auth/login',
        'POST',
        data
      )

      localStorage.setItem('jt_token', res.token)
      onDone()
    } catch (err) {
      setError(err.message)
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="auth-page">
      <aside className="auth-aside">
        <div className="brand">
          <span className="brand-icon">J</span>
          <span>JobTrack</span>
        </div>

        <div className="auth-message">
          <span className="eyebrow">YOUR CAREER, ORGANIZED</span>
          <h1>Make your next career move count.</h1>
          <p>
            Keep every application organized, track your progress
            and never miss an important follow-up.
          </p>

          <div className="auth-features">
            <div><span>✓</span> All applications in one place</div>
            <div><span>✓</span> Track interviews and offers</div>
            <div><span>✓</span> Stay ahead of follow-ups</div>
            <div><span>✓</span> Export your application data</div>
          </div>
        </div>

        <p className="auth-footer">A smarter way to manage your job search.</p>
      </aside>

      <main className="auth-main">
        <div className="login-card">
          <span className="eyebrow">
            {isNew ? 'GET STARTED' : 'WELCOME BACK'}
          </span>

          <h2>
            {isNew ? 'Create your account' : 'Sign in to JobTrack'}
          </h2>

          <p className="subtext">
            {isNew
              ? 'Start organizing your career journey today.'
              : 'Continue where you left off.'}
          </p>

          {error && <p className="error">{error}</p>}

          <button
            className="demo-button"
            disabled={busy}
            onClick={tryDemo}
          >
            {busy ? 'Please wait...' : '✦  Explore with demo account'}
          </button>

          <div className="separator"><span>or continue with email</span></div>

          <form onSubmit={submit} className="login-form">
            {isNew && (
              <label>
                Full name
                <input name="name" placeholder="Your name" required />
              </label>
            )}

            <label>
              Email address
              <input
                name="email"
                type="email"
                placeholder="you@example.com"
                required
              />
            </label>

            <label>
              Password
              <input
                name="password"
                type="password"
                placeholder="Minimum 8 characters"
                minLength="8"
                required
              />
            </label>

            <button className="primary-button" disabled={busy}>
              {busy
                ? 'Please wait...'
                : isNew ? 'Create account' : 'Sign in'}
            </button>
          </form>

          <p className="switch-auth">
            {isNew ? 'Already have an account?' : "Don't have an account?"}
            <button onClick={() => {
              setIsNew(!isNew)
              setError('')
            }}>
              {isNew ? 'Sign in' : 'Create account'}
            </button>
          </p>
        </div>
      </main>
    </div>
  )
}

function Dashboard({ onLogout }) {
  const [data, setData] = useState({ content: [], totalPages: 0 })
  const [stats, setStats] = useState({})
  const [due, setDue] = useState([])
  const [filter, setFilter] = useState({ q: '', status: '', page: 0 })
  const [editing, setEditing] = useState(null)
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(true)
  const [notice, setNotice] = useState('')

  const latest = useRef(0)

  async function load() {
    const mine = ++latest.current

    const query = new URLSearchParams({
      page: filter.page,
      ...(filter.q && { q: filter.q }),
      ...(filter.status && { status: filter.status })
    })

    try {
      const [list, s, d] = await Promise.all([
        api('/applications?' + query),
        api('/applications/stats'),
        api('/applications/due')
      ])

      if (mine !== latest.current) return

      if (
        list.content.length === 0 &&
        filter.page > 0
      ) {
        setFilter(prev => ({ ...prev, page: prev.page - 1 }))
        return
      }

      setData(list)
      setStats(s)
      setDue(d)
      setError('')
    } catch (err) {
      if (mine === latest.current) setError(err.message)
    } finally {
      if (mine === latest.current) setLoading(false)
    }
  }

  useEffect(() => {
    setLoading(true)
    const timer = setTimeout(load, 300)
    return () => clearTimeout(timer)
  }, [filter])

  async function save(job) {
    const body = {
      ...job,
      appliedOn: job.appliedOn || null,
      followUpOn: job.followUpOn || null
    }

    try {
      await api(
        job.id ? `/applications/${job.id}` : '/applications',
        job.id ? 'PUT' : 'POST',
        body
      )

      setEditing(null)
      setNotice(job.id ? 'Application updated successfully.' : 'Application added successfully.')
      setError('')
      await load()
    } catch (err) {
      setError(err.message)
      throw err
    }
  }

  async function remove(job) {
    if (!window.confirm(`Delete ${job.company}?`)) return

    try {
      await api(`/applications/${job.id}`, 'DELETE')
      setNotice('Application deleted.')
      await load()
    } catch (err) {
      setError(err.message)
    }
  }

  async function download() {
    try {
      const blob = await api('/applications/export')
      const url = URL.createObjectURL(blob)
      const a = document.createElement('a')

      a.href = url
      a.download = 'job-applications.csv'
      document.body.appendChild(a)
      a.click()
      a.remove()
      URL.revokeObjectURL(url)

      setNotice('CSV export downloaded.')
    } catch (err) {
      setError(err.message)
    }
  }

  useEffect(() => {
    if (!notice) return
    const timer = setTimeout(() => setNotice(''), 3000)
    return () => clearTimeout(timer)
  }, [notice])

  const total = STATUSES.reduce(
    (sum, s) => sum + (stats[s] || 0), 0
  )

  const sent = total - (stats.WISHLIST || 0)

  const rate = sent
    ? Math.round(
        ((stats.INTERVIEW || 0) + (stats.OFFER || 0)) * 100 / sent
      )
    : 0

  const interviews = (stats.INTERVIEW || 0) + (stats.TEST || 0)
  const offers = stats.OFFER || 0

  return (
    <div className="dashboard-page">
      <header className="topbar">
        <div className="brand">
          <span className="brand-icon">J</span>
          <span>JobTrack</span>
        </div>

        <nav className="topbar-actions">
          <a href="/swagger-ui.html" target="_blank" rel="noreferrer">
            API Docs ↗
          </a>
          <button className="logout-button" onClick={onLogout}>
            Log out
          </button>
        </nav>
      </header>

      <main className="dashboard-container">
        <section className="welcome-section">
          <div>
            <span className="eyebrow">YOUR JOB SEARCH OVERVIEW</span>
            <h1>Good things take applications.</h1>
            <p>Track your progress. Stay organized. Get hired.</p>
          </div>

          <button
            className="primary-button add-main"
            onClick={() => {
              setError('')
              setEditing(BLANK)
            }}
          >
            <span>＋</span> Add application
          </button>
        </section>

        {error && (
          <div className="alert error" role="alert">{error}</div>
        )}

        {notice && (
          <div className="alert success" role="status">{notice}</div>
        )}

        <section className="overview-grid">
          <StatCard
            label="Total applications"
            value={total}
            icon="▤"
            detail="Across all statuses"
          />
          <StatCard
            label="Interviews & tests"
            value={interviews}
            icon="◷"
            detail="Selection process"
          />
          <StatCard
            label="Offers received"
            value={offers}
            icon="✦"
            detail="Great progress!"
          />
          <StatCard
            label="Response rate"
            value={`${rate}%`}
            icon="↗"
            detail="Interview or offer"
          />
        </section>

        <section className="content-section">
          <div className="section-heading">
            <div>
              <h2>Application pipeline</h2>
              <p>See where your applications stand.</p>
            </div>
          </div>

          <div className="pipeline-card">
            <div className="pipeline-bar">
              {STATUSES.map(s => (
                <span
                  key={s}
                  className={`pipeline-segment ${s}`}
                  style={{ flex: stats[s] || 0 }}
                />
              ))}
            </div>

            <div className="status-grid">
              {STATUSES.map(s => (
                <button
                  key={s}
                  className={`status-item ${filter.status === s ? 'selected' : ''}`}
                  onClick={() => setFilter(prev => ({
                    ...prev,
                    status: prev.status === s ? '' : s,
                    page: 0
                  }))}
                >
                  <span className={`status-dot ${s}`} />
                  <span className="status-name">{STATUS_LABELS[s]}</span>
                  <strong>{stats[s] || 0}</strong>
                </button>
              ))}
            </div>
          </div>
        </section>

        {due.length > 0 && (
          <section className="followup-card">
            <div className="followup-icon">◷</div>
            <div>
              <strong>Follow-ups need your attention</strong>
              <p>
                {due.map(j => j.company).join(', ')}
              </p>
            </div>
          </section>
        )}

        <section className="content-section applications-section">
          <div className="section-heading">
            <div>
              <h2>Your applications</h2>
              <p>Manage and keep track of every opportunity.</p>
            </div>

            <button className="outline-button" onClick={download}>
              ↓ Export CSV
            </button>
          </div>

          <div className="toolbar">
            <div className="search-box">
              <span>⌕</span>
              <input
                placeholder="Search company or role..."
                value={filter.q}
                onChange={e => setFilter(prev => ({
                  ...prev,
                  q: e.target.value,
                  page: 0
                }))}
              />
            </div>

            {filter.status && (
              <button
                className="clear-filter"
                onClick={() => setFilter(prev => ({
                  ...prev,
                  status: '',
                  page: 0
                }))}
              >
                Clear filter ×
              </button>
            )}
          </div>

          {editing && (
            <JobForm
              key={editing.id || 'new'}
              job={editing}
              error={error}
              onSave={save}
              onCancel={() => {
                setEditing(null)
                setError('')
              }}
            />
          )}

          {loading ? (
            <div className="empty-state">
              <div className="loader" />
              <p>Loading your applications...</p>
            </div>
          ) : data.content.length === 0 ? (
            <div className="empty-state">
              <div className="empty-icon">▤</div>
              <h3>No applications found</h3>
              <p>
                {filter.q || filter.status
                  ? 'Try changing your search or filter.'
                  : 'Add your first job application to get started.'}
              </p>
              <button
                className="primary-button"
                onClick={() => setEditing(BLANK)}
              >
                ＋ Add application
              </button>
            </div>
          ) : (
            <div className="application-grid">
              {data.content.map(j => (
                <article
                  key={j.id}
                  className="application-card"
                >
                  <div className="application-top">
                    <div className="company-avatar">
                      {(j.company || '?').charAt(0).toUpperCase()}
                    </div>

                    <span className={`tag ${j.status}`}>
                      {STATUS_LABELS[j.status] || j.status}
                    </span>
                  </div>

                  <h3>{j.company}</h3>
                  <p className="job-role">{j.role || 'Role not specified'}</p>

                  {j.location && (
                    <p className="job-location">⌖ {j.location}</p>
                  )}

                  <div className="application-meta">
                    {j.appliedOn && (
                      <span>Applied: {j.appliedOn}</span>
                    )}
                    {j.followUpOn && (
                      <span>Follow-up: {j.followUpOn}</span>
                    )}
                  </div>

                  {j.notes && (
                    <p className="job-notes">{j.notes}</p>
                  )}

                  <footer className="application-footer">
                    {j.link && (
                      <a href={j.link} target="_blank" rel="noreferrer">
                        View job ↗
                      </a>
                    )}

                    <div>
                      <button
                        className="text-button"
                        onClick={() => {
                          setError('')
                          setEditing(j)
                        }}
                      >
                        Edit
                      </button>

                      <button
                        className="text-button delete-button"
                        onClick={() => remove(j)}
                      >
                        Delete
                      </button>
                    </div>
                  </footer>
                </article>
              ))}
            </div>
          )}

          {data.totalPages > 1 && (
            <div className="pagination">
              <span>
                Page {filter.page + 1} of {data.totalPages}
              </span>

              <div>
                <button
                  disabled={filter.page === 0}
                  onClick={() => setFilter(prev => ({
                    ...prev,
                    page: prev.page - 1
                  }))}
                >
                  ← Previous
                </button>

                <button
                  disabled={filter.page + 1 >= data.totalPages}
                  onClick={() => setFilter(prev => ({
                    ...prev,
                    page: prev.page + 1
                  }))}
                >
                  Next →
                </button>
              </div>
            </div>
          )}
        </section>

        <footer className="dashboard-footer">
          <span>JobTrack</span>
          <span>Stay focused on your next opportunity.</span>
        </footer>
      </main>
    </div>
  )
}

function StatCard({ label, value, icon, detail }) {
  return (
    <article className="stat-card">
      <div className="stat-card-top">
        <span>{label}</span>
        <span className="stat-icon">{icon}</span>
      </div>
      <strong className="stat-value">{value}</strong>
      <span className="stat-detail">{detail}</span>
    </article>
  )
}

function JobForm({ job, error, onSave, onCancel }) {
  const [form, setForm] = useState(() =>
    Object.fromEntries(
      Object.entries({ ...BLANK, ...job }).map(
        ([k, v]) => [k, v ?? '']
      )
    )
  )

  const [saving, setSaving] = useState(false)

  const set = e => {
    setForm(prev => ({
      ...prev,
      [e.target.name]: e.target.value
    }))
  }

  async function submit(e) {
    e.preventDefault()
    setSaving(true)

    try {
      await onSave(form)
    } catch {
      // The parent displays the API error.
    } finally {
      setSaving(false)
    }
  }

  const field = (name, label, type = 'text') => (
    <label className="form-field">
      {label}
      <input
        name={name}
        type={type}
        value={form[name]}
        onChange={set}
        required={name === 'company'}
      />
    </label>
  )

  return (
    <div className="modal-backdrop">
      <form className="job-form" onSubmit={submit}>
        <div className="form-heading">
          <div>
            <span className="eyebrow">APPLICATION DETAILS</span>
            <h2>{job.id ? 'Edit application' : 'Add new application'}</h2>
            <p>Keep your job search information up to date.</p>
          </div>

          <button
            type="button"
            className="close-button"
            onClick={onCancel}
          >
            ×
          </button>
        </div>

        {error && <p className="error">{error}</p>}

        <div className="form-grid">
          {field('company', 'Company name')}
          {field('role', 'Job title')}
          {field('location', 'Location')}
          {field('source', 'Where did you find this job?')}
          {field('appliedOn', 'Applied date', 'date')}
          {field('followUpOn', 'Follow-up date', 'date')}
          {field('link', 'Job posting URL', 'url')}
          {field('contact', 'Referral / Contact')}
        </div>

        <label className="form-field">
          Application status
          <select
            name="status"
            value={form.status}
            onChange={set}
          >
            {STATUSES.map(s => (
              <option key={s} value={s}>
                {STATUS_LABELS[s]}
              </option>
            ))}
          </select>
        </label>

        <label className="form-field">
          Notes
          <textarea
            name="notes"
            value={form.notes}
            onChange={set}
            rows="3"
            placeholder="Add interview details, notes or reminders..."
          />
        </label>

        <div className="form-actions">
          <button
            type="button"
            className="outline-button"
            onClick={onCancel}
          >
            Cancel
          </button>

          <button className="primary-button" disabled={saving}>
            {saving ? 'Saving...' : job.id ? 'Save changes' : 'Add application'}
          </button>
        </div>
      </form>
    </div>
  )
}
