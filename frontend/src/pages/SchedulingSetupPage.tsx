import { Alert, Paper, Stack, Tab, Tabs } from '@mui/material'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useAuth } from '../auth/AuthContext'
import { AssignmentRotationsPanel } from './AssignmentRotationsPanel'
import { EmployeeShiftEligibilityPanel } from './EmployeeShiftEligibilityPanel'
import { OperationTypesPanel } from './OperationTypesPanel'
import { OperationTemplatesPanel } from './OperationTemplatesPanel'
import { ShiftMastersPanel } from './ShiftMastersPanel'
import { ShiftTypesPanel } from './ShiftTypesPanel'
import { VisitTypesPanel } from './VisitTypesPanel'

type SetupSection = 'SHIFT_TYPES' | 'SHIFT_TEMPLATES' | 'OPERATION_TYPES' | 'OPERATION_TEMPLATES' | 'ELIGIBILITY' | 'ROTATIONS' | 'VISIT_TYPES'

export function SchedulingSetupPage({ initialSection }: { initialSection?: SetupSection }) {
  const { t } = useTranslation()
  const { hasPermission } = useAuth()
  const canManageShifts = hasPermission('shift.manage')
  const canManageOperations = hasPermission('internal_operation.manage')
  const canManageVisits = hasPermission('visit.entitlement.manage')
  const tabs = ([
    { key: 'SHIFT_TYPES', label: t('schedulingSetup.shiftTypes'), visible: canManageShifts, content: <ShiftTypesPanel /> },
    { key: 'SHIFT_TEMPLATES', label: t('schedulingSetup.shiftTemplates'), visible: canManageShifts, content: <ShiftMastersPanel section="TEMPLATES" showSmart={false} /> },
    { key: 'ELIGIBILITY', label: t('schedulingSetup.eligibility'), visible: canManageShifts, content: <EmployeeShiftEligibilityPanel /> },
    { key: 'ROTATIONS', label: t('schedulingSetup.rotations'), visible: canManageShifts, content: <AssignmentRotationsPanel /> },
    { key: 'OPERATION_TYPES', label: t('schedulingSetup.operationTypes'), visible: canManageOperations || hasPermission('internal_operation.type.manage'), content: <OperationTypesPanel /> },
    { key: 'OPERATION_TEMPLATES', label: t('schedulingSetup.operationTemplates'), visible: canManageOperations || hasPermission('internal_operation.template.manage'), content: <OperationTemplatesPanel /> },
    { key: 'VISIT_TYPES', label: t('schedulingSetup.visitTypes'), visible: canManageVisits, content: <VisitTypesPanel canManage /> },
  ] as const).filter((item) => item.visible)
  const [section, setSection] = useState<SetupSection | undefined>(initialSection)
  const current = tabs.find((item) => item.key === section) ?? tabs[0]
  if (!current) return <Alert severity="warning">{t('schedulingSetup.noPermission')}</Alert>
  return <Stack spacing={2}>
    <Paper variant="outlined">
      <Tabs value={current.key} onChange={(_, value: SetupSection) => setSection(value)}
        variant="scrollable" scrollButtons="auto" aria-label={t('schedulingSetup.sections')}>
        {tabs.map((item) => <Tab key={item.key} value={item.key} label={item.label} />)}
      </Tabs>
    </Paper>
    {current.content}
  </Stack>
}
