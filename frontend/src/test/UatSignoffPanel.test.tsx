import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { expect, it, vi } from 'vitest'
import { api } from '../api/client'
import { UatSignoffPanel } from '../pages/UatSignoffPanel'

vi.mock('../api/client', () => ({ api: { get: vi.fn() }, apiErrorMessage: String }))
vi.mock('../auth/AuthContext', () => ({ useAuth: () => ({ hasPermission: () => false, user: null }) }))

it('groups a long readiness list and keeps test links inside the application base path', async () => {
  vi.mocked(api.get).mockResolvedValue({
    data: {
      status: 'NOT_REQUESTED',
      history: [],
      current_summary: {
        checks: [{ code: 'mandatory', label: 'Mandatory tests passed', passed: false,
          test_ids: Array.from({ length: 73 }, (_, index) => 115 + index) }],
        configuration_warnings: [],
      },
    },
  })
  render(
    <QueryClientProvider client={new QueryClient()}>
      <MemoryRouter basename="/SupportHub" initialEntries={['/SupportHub/uat']}>
        <UatSignoffPanel cycleId={17} cycleStatus="ACTIVE" userNames={{}} />
      </MemoryRouter>
    </QueryClientProvider>,
  )
  const disclosure = (await screen.findByText('View affected tests (73)')).closest('details')
  expect(disclosure).not.toHaveAttribute('open')
  const links = disclosure?.querySelectorAll('a')
  expect(links).toHaveLength(73)
  expect(links?.[72]).toHaveAttribute('href', '/SupportHub/uat?cycle_id=17&test_id=187')
})
