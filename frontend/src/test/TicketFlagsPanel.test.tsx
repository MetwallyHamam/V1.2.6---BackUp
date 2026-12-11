import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { expect, it, vi } from 'vitest'
import { api } from '../api/client'
import { TicketFlagsPanel } from '../components/TicketFlagsPanel'

vi.mock('../auth/AuthContext', () => ({ useAuth: () => ({ hasPermission: () => true }) }))
vi.mock('../api/client', () => ({
  api: { get: vi.fn(), post: vi.fn() },
  apiErrorMessage: () => 'Unable to update flag',
}))

it('prefills the in-app reason dialog and submits the edited reason', async () => {
  const flag = { id: 7, code: 'INQUIRY_SLA_EXEMPT', name: 'Inquiry', color: '#1565C0', pauses_sla: true }
  vi.mocked(api.get).mockImplementation(async path => ({
    data: path === '/ticket-flags' ? [flag] : [],
  }))
  vi.mocked(api.post).mockResolvedValue({ data: { ...flag, id: 12, flag_id: flag.id } })
  render(
    <QueryClientProvider client={new QueryClient()}>
      <TicketFlagsPanel ticketId={42} />
    </QueryClientProvider>,
  )

  fireEvent.mouseDown(screen.getByRole('combobox'))
  fireEvent.click(await screen.findByRole('option', { name: /Inquiry/ }))
  fireEvent.click(screen.getByRole('button', { name: 'Add' }))
  const dialog = await screen.findByRole('dialog')
  const reason = within(dialog).getByRole('textbox', { name: 'Reason' })
  expect(reason).toHaveValue('Inquiry')
  fireEvent.click(within(dialog).getByRole('button', { name: 'Cancel' }))
  await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument())
  expect(api.post).not.toHaveBeenCalled()

  fireEvent.click(screen.getByRole('button', { name: 'Add' }))
  const reopened = await screen.findByRole('dialog')
  fireEvent.change(within(reopened).getByRole('textbox', { name: 'Reason' }), {
    target: { value: '  Customer requested information  ' },
  })
  fireEvent.click(within(reopened).getByRole('button', { name: 'Add flag' }))
  await waitFor(() => expect(api.post).toHaveBeenCalledWith('/ticket-flags/ticket/42', {
    flag_id: 7,
    reason: 'Customer requested information',
  }))
})
