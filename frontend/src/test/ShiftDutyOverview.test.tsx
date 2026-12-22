import { render, screen, within } from '@testing-library/react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { MemoryRouter } from 'react-router-dom'
import { expect, test, vi } from 'vitest'
import '../i18n/config'

const api = vi.hoisted(() => ({ get: vi.fn() }))
vi.mock('../api/client', () => ({ api, apiErrorMessage: (_cause: unknown, fallback: string) => fallback }))
import { ShiftDutyOverview } from '../pages/ShiftDutyOverview'

test('shows published engineers on duty and keeps upcoming drafts separate', async () => {
  const now = Date.now()
  const hoursFromNow = (hours: number) => new Date(now + hours * 3_600_000).toISOString()
  const shift = (id: number, employee_name: string, status: string, from: number, to: number) => ({
    id, employee_name, status, shift_type_id: 1, shift_name: 'Support coverage', shift_color: '#123456',
    team: 'Support', shift_icon: id === 1 ? 'moon' : null, starts_at: hoursFromNow(from), ends_at: hoursFromNow(to),
  })
  api.get.mockResolvedValue({
    data: [
        shift(1, 'On duty engineer', 'PUBLISHED', -1, 2),
        shift(2, 'Draft engineer', 'DRAFT', -1, 2),
        shift(3, 'Upcoming engineer', 'DRAFT', 3, 5),
        shift(4, 'Completed engineer', 'COMPLETED', -5, -1),
    ],
  })
  render(<MemoryRouter><QueryClientProvider client={new QueryClient()}>
    <ShiftDutyOverview />
  </QueryClientProvider></MemoryRouter>)

  const duty = (await screen.findByRole('heading', { name: 'On duty now' })).closest('.MuiPaper-root') as HTMLElement
  const upcoming = screen.getByRole('heading', { name: 'Upcoming shifts' }).closest('.MuiPaper-root') as HTMLElement
  expect(within(duty).getByText('On duty engineer')).toBeInTheDocument()
  expect(within(upcoming).getByText('Upcoming engineer')).toBeInTheDocument()
  expect(screen.queryByText('Draft engineer')).not.toBeInTheDocument()
  expect(screen.queryByText('Completed engineer')).not.toBeInTheDocument()
  expect(api.get).toHaveBeenCalledTimes(1)
  expect(within(duty).getByTestId('DarkModeIcon')).toHaveAttribute('data-shift-icon', 'moon')
  expect(within(upcoming).getByTestId('EventIcon')).toHaveAttribute('data-shift-icon', 'event')
})
