import { BugsOverview } from "../components/BugsOverview";
import { serverDateInput } from '../utils/serverTime'
import { Download, OpenInNew, Search } from '@mui/icons-material'
import { Alert, Button, Chip, InputAdornment, LinearProgress, Paper, Stack, Tab, Table, TableBody, TableCell, TableContainer, TableHead, TableRow, Tabs, TextField, Typography } from '@mui/material'
import { useQuery } from '@tanstack/react-query'
import { useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useNavigate } from 'react-router-dom'
import { api } from '../api/client'
import { useAuth } from '../auth/AuthContext'

type Row = Record<string, string | number>
type ReportTab = 'clients' | 'departments'
type Report = {
  formula_version: string; generated_at: string; timezone: string; warnings: string[];
  definitions: Array<{ code: string; owner: string; formula: string; freshness: string; version: string }>;
  clients: Row[]; departments: Row[]; next_client_cursor?: string | null;
}
type Achievement = { definition: string; rows: Array<{ department_id: number; department: string; tickets_worked_on: number; sample_size: number; eligible: boolean; minimum_sample: number; data_quality_warning?: string }> }
type Structure = { warnings: string[]; departments: Array<{ id: number; name: string; parent_department_id?: number; headcount: number; vacant_head: boolean }> }
const pageSize = 25

export function OperationalReportsPage() {
  const { t, i18n } = useTranslation()
  const locale = i18n.resolvedLanguage === 'ar' ? 'ar-EG' : 'en-US'
  const today = serverDateInput()
  const [from, setFrom] = useState(`${today.slice(0, 8)}01`)
  const [to, setTo] = useState(today)
  const [tab, setTab] = useState<ReportTab>('clients')
  const [searchInput, setSearchInput] = useState('')
  const [clientSearch, setClientSearch] = useState('')
  const [cursors, setCursors] = useState<Array<string | null>>([null])
  const cursor = cursors[cursors.length - 1]
  const navigate = useNavigate()
  const { hasPermission } = useAuth()
  const validPeriod = Boolean(from && to && from <= to)

  useEffect(() => {
    if (searchInput.trim() === clientSearch) return
    const timeout = window.setTimeout(() => {
      setClientSearch(searchInput.trim())
      setCursors([null])
    }, 300)
    return () => window.clearTimeout(timeout)
  }, [searchInput, clientSearch])

  const query = useQuery({
    queryKey: ['operational-reports', from, to, tab, tab === 'clients' ? clientSearch : '', tab === 'clients' ? cursor : null],
    enabled: validPeriod,
    queryFn: async ({ signal }) => (await api.get<Report>('/reports/operations', {
      signal,
      params: {
        date_from: from, date_to: to, report: tab,
        ...(tab === 'clients' ? { client_limit: pageSize, client_cursor: cursor ?? undefined, client_search: clientSearch || undefined } : {}),
      },
    })).data,
  })
  const achievements = useQuery({
    queryKey: ['department-achievements', from, to], enabled: validPeriod,
    queryFn: async ({ signal }) => (await api.get<Achievement>('/reports/operations/achievements', { signal, params: { date_from: from, date_to: to } })).data,
  })
  const structure = useQuery({
    queryKey: ['department-structure', to], enabled: validPeriod,
    queryFn: async ({ signal }) => (await api.get<Structure>('/reports/operations/department-structure', { signal, params: { as_of: to } })).data,
  })

  async function download() {
    const response = await api.get('/reports/operations/export.csv', {
      params: { date_from: from, date_to: to, report: tab, client_search: tab === 'clients' ? clientSearch || undefined : undefined }, responseType: 'blob',
    })
    const url = URL.createObjectURL(response.data)
    const link = document.createElement('a')
    link.href = url
    link.download = `operational-${tab}-${from}-${to}.csv`
    link.click()
    setTimeout(() => URL.revokeObjectURL(url), 1000)
  }

  const rows = query.data?.[tab] ?? []
  const keys = rows.length ? Object.keys(rows[0]).filter(key => key !== 'evidence_url') : []
  const number = (value: number) => value.toLocaleString(locale)
  const date = (value: string) => new Date(value).toLocaleString(locale)
  const nextCursor = query.data?.next_client_cursor

  return <Stack spacing={2}>
    <BugsOverview report />
    <Paper sx={{ p: 2 }}>
      <Stack direction={{ xs: 'column', md: 'row' }} gap={1} alignItems={{ md: 'center' }}>
        <Typography variant="h4" fontWeight={900} flex={1}>{t('operationalReports.title')}</Typography>
        <TextField size="small" type="date" label={t('common.from')} value={from} onChange={e => { setFrom(e.target.value); setCursors([null]) }} slotProps={{ inputLabel: { shrink: true } }} />
        <TextField size="small" type="date" label={t('common.to')} value={to} onChange={e => { setTo(e.target.value); setCursors([null]) }} slotProps={{ inputLabel: { shrink: true } }} />
        {hasPermission('report.export') && <Button startIcon={<Download />} disabled={!validPeriod || (tab === 'clients' && searchInput.trim() !== clientSearch)} onClick={() => void download()}>{t('operationalReports.export')}</Button>}
      </Stack>
      {query.data && <Typography variant="caption">{t('operationalReports.generated', { version: query.data.formula_version, timezone: query.data.timezone, date: date(query.data.generated_at) })}</Typography>}
    </Paper>
    {!validPeriod && <Alert severity="warning">{t('operationalReports.invalidPeriod', { defaultValue: 'Select a valid report date range.' })}</Alert>}
    {query.data?.warnings.map(warning => <Alert key={warning} severity="warning">{warning}</Alert>)}
    <Paper>
      <Tabs value={tab} onChange={(_, value: ReportTab) => { setTab(value); setCursors([null]) }}>
        <Tab value="clients" label={t('operationalReports.clients')} /><Tab value="departments" label={t('operationalReports.departments')} />
      </Tabs>
      {tab === 'clients' && <Stack direction="row" alignItems="center" gap={1} sx={{ p: 1.5 }}>
        <TextField size="small" fullWidth label={t('operationalReports.searchClients', { defaultValue: 'Search clients by name or code' })} value={searchInput} onChange={event => setSearchInput(event.target.value)} slotProps={{ input: { startAdornment: <InputAdornment position="start"><Search fontSize="small" /></InputAdornment> } }} sx={{ maxWidth: 380 }} />
      </Stack>}
      {query.isFetching && <LinearProgress aria-label={t('operationalReports.loading')} />}
      {query.isError && <Alert severity="error">{t('operationalReports.loadFailed')}</Alert>}
      <TableContainer>
        <Table size="small">
          <TableHead><TableRow>{keys.map(key => <TableCell key={key}>{t(`operationalReports.columns.${key}`, { defaultValue: key.replaceAll('_', ' ') })}</TableCell>)}<TableCell>{t('operationalReports.evidence')}</TableCell></TableRow></TableHead>
          <TableBody>{rows.map((row, index) => <TableRow hover key={String(row.client_id ?? row.department_id ?? index)}>{keys.map(key => <TableCell key={key}>{typeof row[key] === 'number' ? number(row[key]) : row[key]}</TableCell>)}<TableCell><Button size="small" endIcon={<OpenInNew />} onClick={() => navigate(String(row.evidence_url))}>{t('operationalReports.open')}</Button></TableCell></TableRow>)}</TableBody>
        </Table>
      </TableContainer>
      {query.data && !rows.length && <Typography color="text.secondary" p={2}>{t('operationalReports.empty')}</Typography>}
      {tab === 'clients' && (query.data || cursors.length > 1) && <Stack direction="row" gap={1} justifyContent="space-between" alignItems="center" flexWrap="wrap" sx={{ p: 1.5 }}>
        <Typography variant="body2" color="text.secondary">{t('operationalReports.clientPage', { defaultValue: 'Page {{page}} · {{count}} clients', page: cursors.length, count: rows.length })}</Typography>
        <Stack direction="row" gap={1}>
          <Button disabled={cursors.length === 1 || query.isFetching || searchInput.trim() !== clientSearch} onClick={() => setCursors(current => current.slice(0, -1))}>{t('operationalReports.previous', { defaultValue: 'Previous' })}</Button>
          <Button disabled={!nextCursor || query.isFetching || searchInput.trim() !== clientSearch} onClick={() => { if (nextCursor) setCursors(current => [...current, nextCursor]) }}>{t('operationalReports.next', { defaultValue: 'Next' })}</Button>
        </Stack>
      </Stack>}
    </Paper>
    <Paper sx={{ p: 2 }}><Typography variant="h6">{t('operationalReports.achievementTitle')}</Typography><Typography variant="body2" color="text.secondary">{achievements.data?.definition} {t('operationalReports.noRanking')}</Typography>{achievements.isError && <Alert severity="error" sx={{ mt: 1 }}>{t('operationalReports.achievementFailed')}</Alert>}<Stack direction={{ xs: 'column', md: 'row' }} gap={2} mt={2} flexWrap="wrap">{achievements.data?.rows.map(item => <Paper key={item.department_id} variant="outlined" sx={{ p: 2, minWidth: 240, flex: '1 1 240px' }}><Stack direction="row" justifyContent="space-between" gap={1}><Typography fontWeight={900}>{item.department}</Typography><Chip size="small" color={item.eligible ? 'success' : 'default'} label={t(item.eligible ? 'operationalReports.eligible' : 'operationalReports.smallSample')} /></Stack><Typography variant="h4" mt={1}>{number(item.tickets_worked_on)}</Typography><Typography color="text.secondary">{t('operationalReports.sample', { count: item.sample_size })}</Typography>{item.data_quality_warning && <Alert severity="warning" sx={{ mt: 1 }}>{item.data_quality_warning}</Alert>}</Paper>)}</Stack></Paper>
    <Paper sx={{ p: 2 }}><Typography variant="h6">{t('operationalReports.structure', { date: new Date(`${to}T00:00:00`).toLocaleDateString(locale) })}</Typography>{structure.data?.warnings.map(item => <Alert severity="info" key={item}>{item}</Alert>)}{structure.data?.departments.map(item => <Typography key={item.id} sx={{ marginInlineStart: item.parent_department_id ? 3 : 0 }}>{t('operationalReports.people', { name: item.name, count: item.headcount })}{item.vacant_head ? t('operationalReports.vacant') : ''}</Typography>)}</Paper>
    <Paper sx={{ p: 2 }}><Typography variant="h6">{t('operationalReports.dictionary')}</Typography>{query.data?.definitions.map(item => <Stack key={item.code} my={1}><Typography fontWeight={800}><span dir="ltr">{item.code}</span> · {item.owner}</Typography><Typography variant="body2">{item.formula}</Typography><Typography variant="caption">{item.freshness} · <span dir="ltr">{item.version}</span></Typography></Stack>)}</Paper>
  </Stack>
}
