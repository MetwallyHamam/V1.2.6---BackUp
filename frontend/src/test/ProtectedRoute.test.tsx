import { render, screen } from '@testing-library/react'
import { MemoryRouter, Route, Routes, useLocation } from 'react-router-dom'
import { AuthProvider } from '../auth/AuthContext'
import { ProtectedRoute } from '../routes/ProtectedRoute'

function LoginDestination(){const location=useLocation();const from=(location.state as {from?:{pathname?:string;search?:string}}|null)?.from;return <div>Login destination {from?.pathname}{from?.search}</div>}

test.each([
  ['/private', '/login'],
  ['/support-assistant-app/tickets/42', '/support-assistant-app/login'],
])('redirects an anonymous request for %s to %s and preserves the destination', (path, login) => {
  render(<MemoryRouter initialEntries={[`${path}?ticket=42`]}><AuthProvider><Routes>
    <Route path={login} element={<LoginDestination/>} />
    <Route element={<ProtectedRoute />}><Route path={path} element={<div>Private</div>} /></Route>
  </Routes></AuthProvider></MemoryRouter>)
  expect(screen.getByText(`Login destination ${path}?ticket=42`)).toBeInTheDocument()
})
