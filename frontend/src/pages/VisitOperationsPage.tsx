import { Alert, Button, MenuItem, Paper, Stack, TextField, Typography } from '@mui/material'
import { useInfiniteQuery, useQuery } from '@tanstack/react-query'
import { useDeferredValue, useMemo, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useSearchParams } from 'react-router-dom'
import { api } from '../api/client'
import { MobileMultiAutocomplete } from '../components/MobileMultiAutocomplete'
import { useAuth } from '../auth/AuthContext'
import { VisitBulkPanel } from './VisitBulkPanel'
import { VisitPlannerPanel } from './VisitPlannerPanel'
import { VisitCreationWizard } from './VisitCreationWizard'
import { serverDateInput } from '../utils/serverTime'

type Client = { id: number; code: string; name: string; ticket_count: number }
type Summary = { visits: number; scheduled: number; completed: number; pending: number; entitled: number; remaining: number }

export function VisitOperationsPage({ mode = 'QUARTER' }: { mode?: 'QUARTER' | 'NORMAL' | 'BULK' }) {
  return mode === 'BULK' ? <Paper sx={{ p: 2 }}><VisitBulkPanel /></Paper> : <VisitList mode={mode} />
}

function VisitList({ mode }: { mode: 'QUARTER' | 'NORMAL' }) {
  const { hasPermission } = useAuth()
  const { t, i18n } = useTranslation()
  const [params, setParams] = useSearchParams()
  const canCreate = hasPermission('visit.schedule') && hasPermission('visit.assign')
  const wizardOpen = canCreate && mode === 'NORMAL' && params.get('create') === 'visit'
  const [created, setCreated] = useState(false)
  const today = new Date()
  const [year, setYear] = useState(today.getFullYear())
  const [quarter, setQuarter] = useState(Math.floor(today.getMonth() / 3) + 1)
  const [month, setMonth] = useState(0)
  const [selectedClients, setSelectedClients] = useState<Client[]>([])
  const [clientSearch, setClientSearch] = useState('')
  const deferredSearch = useDeferredValue(clientSearch.trim())
  const range = useMemo(() => {
    const startMonth = month ? month - 1 : (quarter - 1) * 3
    return { start: new Date(year, startMonth, 1), end: new Date(year, month ? month : startMonth + 3, 0, 23, 59, 59) }
  }, [year, quarter, month])
  const sourceType = mode === 'QUARTER' ? 'CONTRACT_RECURRING' : 'AD_HOC,INTERNAL_OPERATION'
  const clientIds = selectedClients.map(client => client.id)
  const clientIdsParam = clientIds.join(',') || undefined
  const clients = useInfiniteQuery({
    queryKey: ['visit-operation-clients', deferredSearch],
    initialPageParam: 0,
    queryFn: async ({ pageParam, signal }) => (await api.get<Client[]>('/clients/ticket-options', {
      params: { search: deferredSearch || undefined, limit: 20, offset: pageParam }, signal,
    })).data,
    getNextPageParam: (page, _, offset) => page.length === 20 ? offset + page.length : undefined,
  })
  const summary = useQuery({
    queryKey: ['visit-summary', mode, year, quarter, month, clientIdsParam],
    queryFn: async () => (await api.get<Summary>('/visits/summary-cards', { params: { date_from: serverDateInput(range.start), date_to: serverDateInput(range.end), client_ids: clientIdsParam, include_subclients: false, source_type: sourceType } })).data,
  })
  const options = [...selectedClients, ...(clients.data?.pages.flat() ?? [])].filter((client, index, rows) => rows.findIndex(row => row.id === client.id) === index)

  function closeWizard() {
    const next = new URLSearchParams(params)
    next.delete('create')
    setParams(next, { replace: true })
  }
  function showCreated(date: string, clientId: number) {
    const [visitYear, visitMonth] = date.split('-').map(Number)
    setYear(visitYear)
    setQuarter(Math.ceil(visitMonth / 3))
    setMonth(visitMonth)
    setSelectedClients(current => current.some(item => item.id === clientId) ? current : [])
    setCreated(true)
    closeWizard()
  }
  return <Stack spacing={2}>
    {created && <Alert severity="success" onClose={() => setCreated(false)}>{t('operationsWizard.visitCreated')}</Alert>}
    <Paper sx={{ p: 2 }}>
      <Stack direction={{ xs: 'column', sm: 'row' }} gap={1} justifyContent="space-between" alignItems={{ sm: 'center' }}>
        <Typography component="h2" variant="h6" fontWeight={800}>
          {t(mode === 'QUARTER' ? 'visitOperations.quarterVisits' : 'visitOperations.normalVisits')}
        </Typography>
        {canCreate && <Button variant="contained" onClick={() => {
          const next = new URLSearchParams(params)
          next.set('section', 'visits')
          next.set('view', 'normal')
          next.set('create', 'visit')
          next.delete('job')
          setParams(next)
        }}>{t('operationsWizard.createVisit')}</Button>}
      </Stack>
      <Stack direction={{ xs: 'column', md: 'row' }} gap={1} mt={2} alignItems={{ md: 'center' }}>
        <MobileMultiAutocomplete
          filterOptions={values => values} options={options} value={selectedClients} inputValue={clientSearch}
          onInputChange={(_, value, reason) => { if (reason !== 'reset') setClientSearch(value) }}
          onChange={(_, value) => setSelectedClients(value)} getOptionLabel={client => `${client.code} — ${client.name}`}
          isOptionEqualToValue={(left, right) => left.id === right.id} loading={clients.isFetching} noOptionsText={t('visitOperations.noMatchingClients')}
          sx={{ minWidth: { md: 380 }, flex: 1 }}
          renderOption={(props, client) => <li {...props} key={client.id}><span dir="ltr" style={{ unicodeBidi: 'isolate' }}>{client.code}</span>&nbsp;— {client.name} · {t('visitOperations.ticketCount', { count: client.ticket_count })}</li>}
          renderInput={params => <TextField {...params} label={t('visitOperations.clients')} placeholder={t('visitOperations.clientPlaceholder')} helperText={t('visitOperations.clientHint')} />}
        />
        {clients.hasNextPage && <Button variant="outlined" disabled={clients.isFetchingNextPage} onClick={() => void clients.fetchNextPage()}>{t('visitOperations.viewMore')}</Button>}
        <TextField type="number" label={t('visitOperations.year')} value={year} onChange={event => setYear(Number(event.target.value))} />
        <TextField select label={t('visitOperations.quarter')} value={quarter} onChange={event => { setQuarter(Number(event.target.value)); setMonth(0) }} disabled={Boolean(month)}>{[1, 2, 3, 4].map(value => <MenuItem key={value} value={value}>{t('visitOperations.quarterValue', { value })}</MenuItem>)}</TextField>
        <TextField select label={t('visitOperations.monthOptional')} value={month} onChange={event => setMonth(Number(event.target.value))}><MenuItem value={0}>{t('visitOperations.wholeQuarter')}</MenuItem>{Array.from({ length: 12 }, (_, index) => <MenuItem key={index + 1} value={index + 1}>{new Date(2000, index).toLocaleString(i18n.resolvedLanguage === 'ar' ? 'ar-EG' : 'en-US', { month: 'long' })}</MenuItem>)}</TextField>
      </Stack>
    </Paper>
    <Stack direction={{ xs: 'column', md: 'row' }} gap={1}>{Object.entries(summary.data ?? {}).map(([key, value]) => <Paper key={key} variant="outlined" sx={{ p: 2, flex: 1 }}><Typography variant="overline">{t(`visitOperations.summary.${key}`)}</Typography><Typography variant="h4">{value.toLocaleString(i18n.resolvedLanguage === 'ar' ? 'ar-EG' : 'en-US')}</Typography></Paper>)}</Stack>
    {wizardOpen && <VisitCreationWizard onClose={closeWizard} onCreated={showCreated} />}
    <VisitPlannerPanel rangeStart={range.start} rangeEnd={range.end} sourceType={sourceType} clientIds={clientIds.length ? clientIds : undefined}
      canSchedule={hasPermission('visit.schedule')} canAssign={hasPermission('visit.assign')}
      canTransferShift={hasPermission('shift.assign_employee') || hasPermission('shift.manage')}
      canComplete={hasPermission('visit.occurrence.complete')} />
  </Stack>
}
