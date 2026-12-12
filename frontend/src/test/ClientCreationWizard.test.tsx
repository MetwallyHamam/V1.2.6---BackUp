import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { expect, it, vi } from 'vitest'
import '../i18n/config'
import { api } from '../api/client'
import { ClientsPage } from '../pages/ClientsPage'
import { QuickCreateClientDialog } from '../pages/QuickCreateClientDialog'

vi.mock('../auth/AuthContext', () => ({
  useAuth: () => ({ hasPermission: (permission: string) => permission === 'client.manage' || permission === 'client.view' }),
}))
vi.mock('../api/client', () => ({
  api: { get: vi.fn(), post: vi.fn() },
  apiErrorMessage: String,
}))

it.each(['register', 'delivery'] as const)('guides client creation from %s and submits only from Review', async entry => {
  vi.clearAllMocks()
  const status = { id: 1, name: 'Active client' }
  const department = { id: 7, name: 'Support' }
  const createdClient = { id: 100, code: 'CLI-100', name: 'Wizard Client' }
  const onCreated = vi.fn()
  vi.mocked(api.get).mockImplementation(async (url) => ({
    data: url === '/clients/search-page' ? { items: [], total: 0 }
      : url === '/client-statuses' ? [status]
      : url === '/departments' ? [department]
      : url === '/project-handovers/onboarding/options' ? { statuses: [status], departments: [department], templates: [] }
      : [],
  }))
  vi.mocked(api.post).mockResolvedValue({ data: { client_id: 100, client_code: 'CLI-100', contract_id: null, client: createdClient } })
  render(
    <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>
      <MemoryRouter>{entry === 'register' ? <ClientsPage /> : <QuickCreateClientDialog open onClose={vi.fn()} onCreated={onCreated} />}</MemoryRouter>
    </QueryClientProvider>,
  )
  if (entry === 'register') fireEvent.click(screen.getByRole('button', { name: 'Add client' }))
  const wizard = within(screen.getByRole('dialog'))
  const next = () => fireEvent.click(wizard.getByRole('button', { name: 'Next' }))
  const select = async (label: RegExp, option: string) => {
    fireEvent.mouseDown(await wizard.findByRole('combobox', { name: label }))
    fireEvent.click(await screen.findByRole('option', { name: option }))
  }
  await select(/^status/i, 'Active client')
  next()
  expect(wizard.getByRole('textbox', { name: /client name/i })).toBeVisible()
  fireEvent.change(wizard.getByRole('textbox', { name: /client name/i }), { target: { value: 'Wizard Client' } })
  next()
  await select(/owner department/i, 'Support')
  fireEvent.click(wizard.getByRole('button', { name: 'Back' }))
  expect(wizard.getByRole('textbox', { name: /client name/i })).toHaveValue('Wizard Client')
  next()
  next()
  next()
  fireEvent.click(wizard.getByRole('checkbox', { name: /create.*contract/i }))
  next()
  next()
  expect(wizard.getByRole('heading', { name: 'Wizard Client' })).toBeVisible()
  expect(api.post).not.toHaveBeenCalled()
  fireEvent.click(wizard.getByRole('button', { name: entry === 'register' ? 'Save client' : /create.*select/i }))
  await waitFor(() => expect(api.post).toHaveBeenCalledWith(entry === 'register' ? '/clients/onboard' : '/project-handovers/onboard-client', expect.objectContaining({
    client: expect.objectContaining({ name: 'Wizard Client', status_id: 1, owner_department_id: 7 }),
    contract: null,
  })))
  if (entry === 'delivery') await waitFor(() => expect(onCreated).toHaveBeenCalledWith(createdClient, undefined))
}, 15_000)

it('applies the inactive KPI link on the mounted page and combines contract filters', async () => {
  vi.clearAllMocks()
  vi.mocked(api.get).mockImplementation(async url => ({
    data: url === '/clients/search-page' ? { items: [], total: 0 }
      : url === '/clients/metrics/inactive' ? { inactive_clients: 3 } : [],
  }))
  render(
    <QueryClientProvider client={new QueryClient()}>
      <MemoryRouter initialEntries={['/clients?search=prior&page=2']}><ClientsPage /></MemoryRouter>
    </QueryClientProvider>,
  )
  fireEvent.click(screen.getByRole('button', { name: 'View inactive clients' }))
  await waitFor(() => expect(api.get).toHaveBeenCalledWith('/clients/search-page', {
    params: expect.objectContaining({ account_status: 'INACTIVE', search: undefined, offset: 0 }),
  }))
  fireEvent.click(screen.getByRole('button', { name: 'Filters (1)' }))
  fireEvent.mouseDown(await screen.findByRole('combobox', { name: 'Contract status' }))
  fireEvent.click(await screen.findByRole('option', { name: 'No contracts' }))
  await waitFor(() => expect(api.get).toHaveBeenCalledWith('/clients/search-page', {
    params: expect.objectContaining({ account_status: 'INACTIVE', contract_status: 'NONE', offset: 0 }),
  }))
  expect(screen.getByRole('button', { name: 'Reset filters' })).toBeVisible()
}, 15_000)
