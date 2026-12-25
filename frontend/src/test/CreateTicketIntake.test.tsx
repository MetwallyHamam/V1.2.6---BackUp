import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { afterEach, expect, it, vi } from 'vitest'
import { CreateTicketPage } from '../pages/CreateTicketPage'
import { filterCallerOptions } from '../utils/callerSearch'
import { cleanPastedDescription, parsePastedTicket, nearestPastedMatch, matchPastedClient } from '../utils/ticketPaste'
import { api } from '../api/client'

vi.mock('../auth/AuthContext', () => ({
  useAuth: () => ({ user: { id: 1 }, hasPermission: (permission: string) => permission === "client.branch.create" }),
}))

vi.mock('../api/client', () => ({
  api: { get: vi.fn(), post: vi.fn() },
  apiErrorMessage: vi.fn(),
}))

vi.mock('react-i18next', () => ({
  useTranslation: () => ({ t: (key: string) => key, i18n: { resolvedLanguage: 'en' } }),
}))

afterEach(() => sessionStorage.clear())

it('ranks caller name prefixes first and retains other matching fields', () => {
  const callers = [
    { full_name: 'Hassan Ahmed' },
    { full_name: 'Ahmed Ali' },
    { full_name: 'Sara', email: 'ahm@example.test' },
    { full_name: 'Ahmad Hassan' },
  ]

  expect(filterCallerOptions(callers, { inputValue: ' AhM ' })).toEqual([
    callers[1], callers[3], callers[0], callers[2],
  ])
})

it('does not reinterpret plain notes or pick a duplicate caller', () => {
  expect(parsePastedTicket('Notes: caller reports missing studies')).toBeNull()
  expect(parsePastedTicket('Subject: first\nSubject: second\nDescription: missing studies')).toBeNull()
  expect(nearestPastedMatch(
    [{ id: 1, name: 'Nadia Ramadan' }, { id: 2, name: 'Nadia Ramadan' }],
    'nadia ramadan',
    caller => [caller.name],
  )).toBeUndefined()
})

it('keeps unmatched fields and extra notes when cleaning up a labeled description', () => {
  const text = [
    'Kindly Add new ticket',
    'Client: YellowMed',
    'Subject: Study issue',
    'Description: Study cannot open in the viewer.',
    'Follow up with Radiology tomorrow.',
    'Product: VNA',
    'Caller: Nour',
    'Check with the supervisor before closing.',
  ].join('\n')

  expect(cleanPastedDescription(text, field => field === 'client' || field === 'product')).toBe([
    'Subject: Study issue',
    'Study cannot open in the viewer.',
    'Follow up with Radiology tomorrow.',
    'Caller: Nour',
    'Check with the supervisor before closing.',
  ].join('\n'))
  expect(cleanPastedDescription('Product: VNA\nPlain notes', () => true)).toBe('Product: VNA\nPlain notes')
})

it('prefers exact values and leaves near-tied names for review', () => {
  const readers = [{ name: 'Youssef Amer' }, { name: 'Yossef Amir' }]
  expect(nearestPastedMatch(readers, 'Yossef Amer', item => [item.name])).toBeUndefined()
  expect(nearestPastedMatch(readers, 'Youssef Amer', item => [item.name])).toBe(readers[0])
  expect(nearestPastedMatch(readers, 'Unrelated Caller', item => [item.name])).toBeUndefined()
})

it('prioritizes exact names and rejects ambiguous partial field matches', () => {
  const first = { name: 'Nadia Ramadan' }
  const second = { name: 'Nadia Amin' }
  const exact = { name: 'Nadia' }
  const names = (item: { name: string }) => [item.name]
  expect(nearestPastedMatch([first], 'Nadia', names, names, { partial: true })).toBe(first)
  expect(nearestPastedMatch([first, second], 'Nadia', names, names, { partial: true })).toBeUndefined()
  expect(nearestPastedMatch([first, second, exact], 'Nadia', names, names, { partial: true })).toBe(exact)
})

it('accepts a unique partial client name and leaves multiple partial matches for review', () => {
  const gdr = { id: 12, name: 'GDR Imaging Center', code: 'CLIENT-12' }
  const other = { id: 13, name: 'GDR Diagnostics', code: 'CLIENT-13' }
  const exact = { id: 14, name: 'GDR', code: 'CLIENT-14' }

  expect(matchPastedClient([gdr], 'GDR')).toEqual({ client: gdr })
  expect(matchPastedClient([gdr], 'GDR-Dicom Click, bolaq')).toEqual({ client: gdr, branch: 'bolaq' })
  expect(matchPastedClient([gdr], 'GDR | October, Giza')).toEqual({ client: gdr, branch: 'October, Giza' })
  expect(matchPastedClient([gdr, other], 'GDR')).toBeUndefined()
  expect(matchPastedClient([gdr, other, exact], 'GDR')?.client).toBe(exact)
})

it.each([false, true])('keeps failed intake attachments recoverable (dialog: %s)', async (dialog) => {
  vi.mocked(api.get).mockImplementation(async (url) => ({
    data: url === '/system/ticket-draft-settings' ? { enabled: false }
      : url === '/clients/ticket-options' ? [{
        id: 12, name: 'Example client', is_active: true, ticket_creation_allowed: true, ticket_count: 0,
      }] : [],
  }))
  vi.mocked(api.post).mockReset()
  vi.mocked(api.post)
    .mockResolvedValueOnce({ data: { id: 51, ticket_number: 'INC-51' } })
    .mockResolvedValueOnce({ data: {} })
    .mockRejectedValueOnce(new Error('Upload interrupted'))
    .mockResolvedValueOnce({ data: {} })
  const onCreated = vi.fn()
  render(
    <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>
      <MemoryRouter initialEntries={['/support-assistant-app/tickets/create']}>
        <CreateTicketPage onCreated={dialog ? onCreated : undefined} />
      </MemoryRouter>
    </QueryClientProvider>,
  )
  const subject = await screen.findByRole('textbox', { name: /createTicket.subject/ })
  const client = screen.getByRole('combobox', { name: /^createTicket.client$/ })
  fireEvent.keyDown(client, { key: 'ArrowDown' })
  fireEvent.click(await screen.findByRole('option', { name: /Example client/ }))
  const form = subject.closest('form')!
  const firstFile = new File(['first'], 'first.txt', { type: 'text/plain' })
  const failedFile = new File(['second'], 'second.txt', { type: 'text/plain' })
  fireEvent.change(form.querySelector('input[type=file]')!, { target: { files: [firstFile, failedFile] } })
  fireEvent.submit(form)
  expect(await screen.findByText('createTicket.attachmentsNeedRetry')).toBeVisible()
  expect(screen.getByText('second.txt')).toBeVisible()
  expect(screen.queryByText('first.txt')).not.toBeInTheDocument()
  expect(onCreated).not.toHaveBeenCalled()
  fireEvent.click(screen.getByRole('button', { name: 'createTicket.retryFailedAttachments' }))
  await waitFor(() => expect(screen.getByText('createTicket.attachmentsRecovered')).toBeVisible())
  const calls = vi.mocked(api.post).mock.calls
  expect(calls.map(([path]) => path)).toEqual(['/tickets', ...Array(3).fill('/tickets/51/attachments')])
  expect((calls[2][1] as FormData).get('operation_key')).toBe((calls[3][1] as FormData).get('operation_key'))
})

it('restores an automatically saved ticket draft on the PWA route', async () => {
  let aiEnabled = false
  vi.mocked(api.get).mockImplementation(async (url) => ({
    data: url === '/system/ticket-draft-settings' ? { enabled: true }
      : url === '/tickets/ai/status' ? { enabled: aiEnabled }
      : url === '/clients/ticket-options' ? [{
          id: 12,
          name: 'Example client',
          is_active: true,
          ticket_creation_allowed: true,
          ticket_count: 0,
        }]
      : url === '/clients/12/branches' ? [{ id: 3, name: 'North Branch', is_active: true }]
      : [],
  }))
  const openForm = () => render(
    <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>
      <MemoryRouter initialEntries={['/support-assistant-app/tickets/create']}>
        <CreateTicketPage />
      </MemoryRouter>
    </QueryClientProvider>,
  )

  const first = openForm()
  const subject = await screen.findByRole('textbox', { name: /createTicket.subject/ })
  fireEvent.change(subject, { target: { value: 'Draft subject' } })
  fireEvent.change(screen.getByRole('textbox', { name: /createTicket.description/ }), {
    target: { value: 'Saved ticket description' },
  })
  const additionalInformation = screen.getByText('createTicket.additionalInformation')
  expect(additionalInformation).toBeVisible()
  expect(screen.queryByRole('button', { name: 'Improve and classify with local AI' })).not.toBeInTheDocument()
  const form = subject.closest('form')!
  const order = [
    form.querySelector('[name="service_id"]'),
    additionalInformation,
    form.querySelector('[name="category_id"]'),
    form.querySelector('[name="subcategory_id"]'),
    form.querySelector('[name="impact"]'),
    form.querySelector('[name="urgency"]'),
    form.querySelector('[name="priority"]'),
  ]
  for (let index = 1; index < order.length; index++) {
    expect(order[index - 1]!.compareDocumentPosition(order[index]!) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy()
  }
  const client = screen.getByRole('combobox', { name: /^createTicket.client$/ })
  fireEvent.keyDown(client, { key: 'ArrowDown' })
  fireEvent.click(await screen.findByRole('option', { name: /Example client/ }))
  const branch = screen.getByRole('combobox', { name: /createTicket.branchSite/ })
  fireEvent.change(branch, { target: { value: 'North' } })
  fireEvent.click(await screen.findByRole('option', { name: 'North Branch' }))
  fireEvent.click(screen.getByRole('button', { name: 'createTicket.createBranchForClient' }))
  expect(await screen.findByRole('dialog')).toBeVisible()
  fireEvent.click(screen.getByRole('button', { name: 'createTicket.cancel' }))
  expect(screen.getByDisplayValue('North Branch')).toBeInTheDocument()
  first.unmount()

  aiEnabled = true
  openForm()
  expect(await screen.findByRole('button', { name: 'Improve and classify with local AI' })).toBeVisible()
  expect(await screen.findByDisplayValue('Draft subject')).toBeInTheDocument()
  expect(screen.getByDisplayValue('Saved ticket description')).toBeInTheDocument()
})

it.each([
  {
    clientCode: 'GDR',
    clientName: 'Dicom Click',
    clientText: 'GDR | Dicom Click | Boulaq',
    productText: 'WorkspaceVNA',
    callerText: 'Yossef Amer',
    callerName: 'Youssef Amer',
    moduleText: 'Autoroute',
    moduleName: 'Auto Route',
  },
  {
    clientCode: 'CLIENT-12',
    clientName: 'GDR',
    clientText: 'GDR-Dicom Click ,  bolaq',
    productText: 'WorkspaceVNA',
    callerText: 'Nadia Ramadan',
    callerName: 'Nadia Ramadan',
    moduleText: 'WORKSPACEVNA',
    moduleName: 'Workspace VNA',
  },
  {
    clientCode: 'CLIENT-12',
    clientName: 'GDR',
    clientText: 'GDR-Dicom Click, bolaq',
    productText: 'Workspace',
    callerText: 'Nadia',
    callerName: 'Nadia Ramadan',
    moduleText: 'Route',
    moduleName: 'Auto Route',
  },
  {
    clientCode: 'SHOROUK',
    clientName: 'Shorouk Scan',
    clientText: 'shorouk scan | October',
    branchName: '6th of October Branch',
    productText: 'VNA',
    callerText: 'Mohammed zaki',
    callerName: 'Mohammed Zaki',
    moduleText: 'miclinic',
    moduleName: 'MiClinic',
  },
  {
    clientCode: 'SHOROUK',
    clientName: 'Shorouk Scan',
    clientText: 'shorouk scan',
    branchLine: 'Branch : october',
    branchName: '6th of October Branch',
    productText: 'VNA',
    callerText: 'Mohammed zaki',
    callerName: 'Mohammed Zaki',
    moduleText: 'miclinic',
    moduleName: 'MiClinic',
  },
])('fills labeled intake for $clientText with product $productText and caller $callerText', async ({
  clientCode, clientName, clientText, branchLine, branchName = "Bolaq", productText, callerText, callerName, moduleText, moduleName,
}) => {
  vi.mocked(api.get).mockImplementation(async (url) => ({
    data: url === '/system/ticket-draft-settings' || url === '/tickets/ai/status' ? { enabled: false }
      : url === '/clients/ticket-options' ? [{
          id: 12, code: clientCode, name: clientName, is_active: true, ticket_creation_allowed: true, ticket_count: 0,
        }]
      : url === '/clients/12/branches' ? [{ id: 3, name: branchName, is_active: true }, { id: 9, name: 'Main Branch', is_active: true }]
      : url === '/contacts' ? [{ id: 4, client_id: 12, full_name: callerName, is_active: true }]
      : url === '/ticket-contract-catalog' ? {
          products: [{ id: 5, name: 'Workspace VNA', covered: true }],
          modules: [
            { id: 6, product_id: 5, name: moduleName, covered: true },
            { id: 7, product_id: 99, name: moduleText, covered: true },
          ],
          services: [],
        }
      : [],
  }))
  render(
    <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>
      <MemoryRouter initialEntries={['/support-assistant-app/tickets/create']}>
        <CreateTicketPage />
      </MemoryRouter>
    </QueryClientProvider>,
  )
  const description = await screen.findByRole('textbox', { name: /createTicket.description/ })
  const pasted = [
    'Kindly Add new ticket',
    'Client: ' + clientText,
    ...(branchLine ? [branchLine] : []),
    'Subject : Resend studies',
    'Description : resend hl7 and images from local',
    'Product : ' + productText,
    'Module : ' + moduleText,
    'Caller : ' + callerText,
  ].join(String.fromCharCode(92) + '\n')
  const existing = 'Existing notes:\n'
  fireEvent.change(description, { target: { value: existing } })
  expect(fireEvent.paste(description, { clipboardData: { getData: () => pasted } })).toBe(true)
  // jsdom dispatches paste events without performing the browser's text insertion.
  fireEvent.change(description, { target: { value: existing + pasted } })

  expect(await screen.findByText('createTicket.pastedDetailsFilled')).toBeVisible()
  expect(description).toHaveValue(existing + pasted)
  expect(screen.getByDisplayValue('Resend studies')).toBeInTheDocument()
  const form = description.closest('form')!
  for (const [name, value] of Object.entries({ client_id: '12', branch_id: '3', product_id: '5', product_module_id: '6' })) {
    expect(form.querySelector('[name="' + name + '"]')).toHaveValue(value)
  }
  expect(screen.getByRole('combobox', { name: /createTicket.caller/ })).toHaveValue(callerName)

  const cleanup = screen.getByRole('button', { name: 'createTicket.cleanDescription' })
  fireEvent.click(cleanup)
  expect(description).toHaveValue(existing + 'resend hl7 and images from local')
  fireEvent.click(screen.getByRole('button', { name: 'createTicket.undoDescriptionCleanup' }))
  expect(description).toHaveValue(existing + pasted)

  fireEvent.change(screen.getByDisplayValue('Resend studies'), { target: { value: 'Updated subject' } })
  fireEvent.change(description, { target: { value: existing + pasted + '\nFollow up with the caller.' } })
  fireEvent.click(screen.getByRole('button', { name: 'createTicket.cleanDescription' }))
  expect(description).toHaveValue(
    existing + 'Subject : Resend studies\nresend hl7 and images from local\nFollow up with the caller.',
  )
  expect(screen.queryByRole('button', { name: 'Improve and classify with local AI' })).not.toBeInTheDocument()
})
