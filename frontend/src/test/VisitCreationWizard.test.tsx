import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { expect, test, vi } from 'vitest'
import '../i18n/config'

const api = vi.hoisted(() => ({ get: vi.fn(), post: vi.fn() }))
vi.mock('../api/client', () => ({ api, apiErrorMessage: (_cause: unknown, fallback: string) => fallback }))
import { VisitCreationWizard } from '../pages/VisitCreationWizard'

test('reviews a dated visit and creates it for the selected contract and engineers', async () => {
  api.get.mockImplementation(async (url: string) => {
    switch (url) {
      case '/clients': return { data: [{ id: 12, code: 'CLIENT', name: 'Test Client' }] }
      case '/visits/entitlements': return { data: [{
        id: 22, contract_id: 54, service_period_start: '2026-07-01', service_period_end: '2026-07-31',
        status: 'ACTIVE', recurrence: 'MONTHLY',
      }] }
      case '/visits/planner/engineers': return { data: [{ id: 35, full_name: 'Engineer One' }] }
      default: throw new Error(url)
    }
  })
  api.post.mockResolvedValue({ data: { created: 1, occurrence_ids: [91] } })
  const onCreated = vi.fn()
  const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  render(<QueryClientProvider client={queryClient}><VisitCreationWizard onClose={vi.fn()} onCreated={onCreated} /></QueryClientProvider>)

  fireEvent.mouseDown(screen.getByRole('combobox', { name: /client/i }))
  fireEvent.click(await screen.findByRole('option', { name: 'Test Client (CLIENT)' }))
  const allowance = screen.getByRole('combobox', { name: /contract visit allowance/i })
  await waitFor(() => expect(allowance).not.toHaveAttribute('aria-disabled', 'true'))
  fireEvent.mouseDown(allowance)
  fireEvent.click(await screen.findByRole('option', { name: /Monthly/ }))
  fireEvent.click(screen.getByRole('button', { name: 'Next' }))

  fireEvent.change(screen.getByLabelText(/^Date/), { target: { value: '2026-07-20' } })
  fireEvent.change(screen.getByLabelText(/^To/), { target: { value: '08:00' } })
  expect(screen.getByRole('button', { name: 'Next' })).toBeDisabled()
  fireEvent.change(screen.getByLabelText(/^To/), { target: { value: '11:00' } })
  const engineers = screen.getByRole('combobox', { name: 'Dedicated engineers' })
  fireEvent.change(engineers, { target: { value: 'Engineer' } })
  fireEvent.click(await screen.findByRole('option', { name: 'Engineer One' }))
  fireEvent.click(screen.getByRole('button', { name: 'Next' }))

  expect(screen.getByText('Test Client / Field visit')).toBeInTheDocument()
  expect(api.post).not.toHaveBeenCalled()
  fireEvent.click(screen.getByRole('button', { name: 'Create visit' }))
  await waitFor(() => expect(api.post).toHaveBeenCalledWith('/visits/bulk', {
    rows: [expect.objectContaining({ client_id: 12, contract_id: 54, entitlement_id: 22, user_ids: [35], source_type: 'AD_HOC' })],
    override_reason: null,
  }))
  await waitFor(() => expect(onCreated).toHaveBeenCalledWith('2026-07-20', 12))
})
