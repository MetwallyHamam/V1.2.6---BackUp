import { Add, AutoAwesome, Event, Work } from '@mui/icons-material'
import { Alert, Paper, SpeedDial, SpeedDialAction, Stack, Tab, Tabs, Typography } from '@mui/material'
import { useLocation, useNavigate, useSearchParams } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { useAuth } from '../auth/AuthContext'
import { InternalOperationsPage } from './InternalOperationsPage'
import { SchedulingSetupPage } from './SchedulingSetupPage'
import { ShiftsPage } from './ShiftsPage'
import { ShiftDutyOverview } from './ShiftDutyOverview'
import { VisitOperationsPage } from './VisitOperationsPage'

export function OperationsWorkspacePage() {
  const { t } = useTranslation()
  const { hasPermission } = useAuth()
  const { pathname } = useLocation()
  const navigate = useNavigate()
  const [params] = useSearchParams()
  const canShift = hasPermission('shift.view')
  const canManageShifts = hasPermission('shift.manage')
  const canCreateShift = hasPermission('shift.create') || canManageShifts
  const canInternal = hasPermission('internal_operation.view')
  const canManageOperations = hasPermission('internal_operation.manage') || hasPermission('internal_operation.type.manage') || hasPermission('internal_operation.template.manage')
  const canVisits = hasPermission('visit.entitlement.view')
  const canCreateVisit = canVisits && hasPermission('visit.schedule') && hasPermission('visit.assign')
  const canSetup = canManageShifts || canManageOperations || hasPermission('visit.entitlement.manage')

  const section = params.get('section')
  const legacyJob = params.get('job')
  const requestedView = params.get('view')
  const internalLink = legacyJob === 'internal' || section === 'operations' ||
    (!section && (params.has('operation_id') || params.has('client_id')))
  const setupLink = section === 'setup' || legacyJob === 'templates' ||
    ['types', 'templates', 'setup', 'operation-setup'].includes(requestedView ?? '')
  const requestedTab = setupLink ? 'setup'
    : pathname === '/visit-operations' || legacyJob === 'visits' || section === 'visits' ? 'visits'
      : !internalLink && ['calendar', 'planner', 'workload', 'shifts'].includes(section ?? '') ? 'shifts' : 'overview'
  const requestedSubtab = internalLink ? 'internal' : requestedView

  const sections = [
    {
      key: 'overview', label: t('operationsWorkspace.overview'), panels: [
        { key: 'duty', label: t('operationsWorkspace.onDuty'), visible: canShift, content: <ShiftDutyOverview /> },
        { key: 'internal', label: t('operationsWorkspace.internalOperations'), visible: canInternal, content: <InternalOperationsPage /> },
      ],
    },
    {
      key: 'shifts', label: t('operationsWorkspace.shiftManagement'), panels: [
        { key: 'calendar', label: t('operationsWorkspace.shiftCalendar'), visible: canShift || canCreateShift, content: <ShiftsPage shiftsOnly /> },
      ],
    },
    {
      key: 'visits', label: t('operationsWorkspace.visitManagement'), panels: [
        { key: 'quarter', label: t('visitOperations.quarterVisits'), visible: canVisits, content: <VisitOperationsPage mode="QUARTER" /> },
        { key: 'normal', label: t('visitOperations.normalVisits'), visible: canVisits, content: <VisitOperationsPage mode="NORMAL" /> },
        { key: 'bulk', label: t('visitBulk.title'), visible: canCreateVisit, content: <VisitOperationsPage mode="BULK" /> },
      ],
    },
    {
      key: 'setup', label: t('operationsWorkspace.setup'), panels: [
        { key: 'settings', label: t('operationsWorkspace.setup'), visible: canSetup, content: <SchedulingSetupPage initialSection={legacyJob === 'templates' || requestedView === 'templates' ? 'SHIFT_TEMPLATES' : requestedView === 'operation-setup' ? 'OPERATION_TYPES' : undefined} /> },
      ],
    },
  ].map((item) => ({ ...item, panels: item.panels.filter((panel) => panel.visible) }))
    .filter((item) => item.panels.length)

  const active = sections.find((item) => item.key === requestedTab) ?? sections[0]
  const panel = active?.panels.find((item) => item.key === requestedSubtab) ?? active?.panels[0]
  const quickActions = [
    { name: t('operationsWorkspace.quickShift'), icon: <Event />, visible: canCreateShift, url: '/internal-operations?section=shifts&view=calendar&create=shift' },
    { name: t('operationsWorkspace.generateShifts'), icon: <AutoAwesome />, visible: canManageShifts, url: '/internal-operations?section=shifts&view=calendar&create=generate' },
    { name: t('operationsWorkspace.quickOperation'), icon: <Work />, visible: canInternal && (hasPermission('internal_operation.create') || hasPermission('internal_operation.manage')), url: '/internal-operations?section=overview&view=internal&create=operation' },
    { name: t('operationsWorkspace.generateOperations'), icon: <AutoAwesome />, visible: canInternal && hasPermission('internal_operation.manage'), url: '/internal-operations?section=overview&view=internal&create=generate' },
    { name: t('operationsWorkspace.scheduleVisit'), icon: <Event />, visible: canCreateVisit, url: '/internal-operations?section=visits&view=normal&create=visit' },
  ].filter((item) => item.visible)
  if (!active || !panel) return <Alert severity="warning">{t('schedulingSetup.noPermission')}</Alert>

  return (
    <Stack spacing={2}>
      <Typography component="h1" variant="h4" fontWeight={850}>{t('operationsWorkspace.title')}</Typography>
      <Paper variant="outlined">
        <Tabs value={active.key} variant="scrollable" allowScrollButtonsMobile scrollButtons="auto"
          aria-label={t('operationsWorkspace.sections')}
          onChange={(_, value: string) => navigate(`/internal-operations?section=${value}`)}>
          {sections.map((item) => <Tab key={item.key} value={item.key} label={item.label} />)}
        </Tabs>
        {active.panels.length > 1 && <Tabs value={panel.key} variant="scrollable" allowScrollButtonsMobile scrollButtons="auto"
          aria-label={t('operationsWorkspace.sources')}
          onChange={(_, value: string) => navigate(`/internal-operations?section=${active.key}&view=${value}`)}
          sx={{ borderTop: 1, borderColor: 'divider' }}>
          {active.panels.map((item) => <Tab key={item.key} value={item.key} label={item.label} />)}
        </Tabs>}
      </Paper>
      {panel.content}
      {quickActions.length > 0 && (
        <SpeedDial ariaLabel={t('operationsWorkspace.quickActions')} icon={<Add />}
          sx={{ display: { xs: 'flex', md: 'none' }, position: 'fixed', insetInlineEnd: 20, bottom: 20 }}>
          {quickActions.map((item) => (
            <SpeedDialAction key={item.name} icon={item.icon} slotProps={{ tooltip: { title: item.name, open: true } }}
              onClick={() => navigate(item.url)} />
          ))}
        </SpeedDial>
      )}
    </Stack>
  )
}
