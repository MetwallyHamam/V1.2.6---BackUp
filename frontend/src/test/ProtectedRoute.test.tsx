import { render, screen } from '@testing-library/react'
import { MemoryRouter, Route, Routes, useLocation } from 'react-router-dom'
import { beforeEach, vi } from 'vitest'
import { ProtectedRoute } from '../routes/ProtectedRoute'

const auth = vi.hoisted(() => ({
  user: null as { id: number; user_type: 'EMPLOYEE'; require_password_change: boolean; default_page?: string } | null,
  permissions: new Set<string>(),
}))
vi.mock('../auth/AuthContext', () => ({
  useAuth: () => ({ user: auth.user, hasPermission: (permission: string) => auth.permissions.has(permission) }),
}))
beforeEach(() => {
  auth.user = null
  auth.permissions.clear()
})

function LoginDestination(){const location=useLocation();const from=(location.state as {from?:{pathname?:string;search?:string}}|null)?.from;return <div>Login destination {from?.pathname}{from?.search}</div>}

test.each([
  ['/private', '/login'],
  ['/support-assistant-app/tickets/42', '/support-assistant-app/login'],
])('redirects an anonymous request for %s to %s and preserves the destination', (path, login) => {
  render(<MemoryRouter initialEntries={[`${path}?ticket=42`]}><Routes>
    <Route path={login} element={<LoginDestination/>} />
    <Route element={<ProtectedRoute />}><Route path={path} element={<div>Private</div>} /></Route>
  </Routes></MemoryRouter>)
  expect(screen.getByText(`Login destination ${path}?ticket=42`)).toBeInTheDocument()
})

test.each([
  ['workspace.admin.access', '/admin', '/change-password'],
  ['workspace.project_management.access', '/projects', '/change-password'],
  ['workspace.admin.access', '/support-assistant-app', '/support-assistant-app/change-password'],
])('lets a reset user with %s reach the password form from %s', (permission, start, passwordPath) => {
  auth.user = { id: 1, user_type: 'EMPLOYEE', require_password_change: true }
  auth.permissions.add(permission)
  render(<MemoryRouter initialEntries={[start]}><Routes>
    <Route element={<ProtectedRoute />}>
      <Route path={start} element={<div>Workspace</div>} />
      <Route path={passwordPath} element={<h1>Change password</h1>} />
    </Route>
  </Routes></MemoryRouter>)
  expect(screen.getByRole('heading', { name: 'Change password' })).toBeInTheDocument()
  expect(screen.queryByText('Workspace')).not.toBeInTheDocument()
})

test.each([
  ['/change-password', '/tickets/create'],
  ['/support-assistant-app/change-password', '/support-assistant-app'],
])('sends a Call Center agent from %s to the correct app landing after a password change', (passwordPath, intakePath) => {
  auth.user = { id: 1, user_type: 'EMPLOYEE', require_password_change: false, default_page: 'ticket-create' }
  auth.permissions.add('support_assistant.call_center.access')
  auth.permissions.add('ticket.create')
  render(<MemoryRouter initialEntries={[passwordPath]}><Routes>
    <Route element={<ProtectedRoute />}>
      <Route path={passwordPath} element={<h1>Change password</h1>} />
      <Route path={intakePath} element={<h1>Create ticket</h1>} />
    </Route>
  </Routes></MemoryRouter>)
  expect(screen.getByRole('heading', { name: 'Create ticket' })).toBeInTheDocument()
})


test.each(['/', '/home', '/support-workspace'])('recovers an older Assistant shortcut opening %s', (path) => {
  const previousName = window.name
  window.name = 'support-assistant'
  try {
    render(<MemoryRouter initialEntries={[`${path}?tab=mine`]}><Routes>
      <Route path="/support-assistant-app/login" element={<LoginDestination />} />
      <Route element={<ProtectedRoute />}>
        <Route path={path} element={<div>Global workspace</div>} />
        <Route path="/support-assistant-app" element={<div>Assistant</div>} />
      </Route>
    </Routes></MemoryRouter>)
    expect(screen.getByText('Login destination /support-assistant-app?tab=mine')).toBeInTheDocument()
    expect(screen.queryByText('Global workspace')).not.toBeInTheDocument()
  } finally { window.name = previousName }
})
