// JWT: after login the server gives a signed token. We send it with every request
// so the server knows who we are without keeping a session.
export async function api(path, method = 'GET', body) {
  const token = localStorage.getItem('jt_token') // survives a page refresh
  const res = await fetch('/api' + path, {
    method,
    headers: { 'Content-Type': 'application/json', ...(token && { Authorization: `Bearer ${token}` }) },
    body: body && JSON.stringify(body),
  })
  if (res.status === 401 && token) { // token expired: go back to login
    localStorage.removeItem('jt_token')
    location.reload()
  }
  if (path.endsWith('/export') && res.ok) return res.blob() // a file, not JSON
  const data = res.status === 204 ? null : await res.json()
  if (!res.ok) throw new Error(Object.entries(data.errors || {}).map(e => e.join(' ')).join(', ') || data.message)
  return data
}
