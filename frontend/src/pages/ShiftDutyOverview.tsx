import { Alert, Button, Chip, CircularProgress, Paper, Stack, Typography } from '@mui/material'
import { useQuery } from '@tanstack/react-query'
import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { api, apiErrorMessage } from '../api/client'
import { ShiftTypeIcon } from '../components/ShiftTypeIcon'

type DutyShift = {
  id: number
  shift_type_id: number
  shift_name: string
  shift_type_code: string
  shift_color: string
  shift_icon?: string | null
  employee_name: string
  starts_at: string
  ends_at: string
  status: string
  team: string | null
}

type ShiftGroup = { shift: DutyShift; employees: DutyShift[] }

function groupShifts(shifts: DutyShift[]): ShiftGroup[] {
  const groups = new Map<string, ShiftGroup>()
  for (const shift of shifts) {
    const key = JSON.stringify([shift.shift_type_id, shift.starts_at, shift.ends_at, shift.status, shift.team])
    const group = groups.get(key)
    if (group) group.employees.push(shift)
    else groups.set(key, { shift, employees: [shift] })
  }
  return [...groups.values()].sort((a, b) => Date.parse(a.shift.starts_at) - Date.parse(b.shift.starts_at))
}

export function ShiftDutyOverview() {
  const { t, i18n } = useTranslation()
  const [now, setNow] = useState(Date.now)
  useEffect(() => {
    const timer = window.setInterval(() => setNow(Date.now()), 30_000)
    return () => window.clearInterval(timer)
  }, [])
  const shifts = useQuery({
    queryKey: ['shift-calendar', 'duty-overview'],
    queryFn: async ({ signal }) => {
      const start = new Date()
      const end = new Date(start.getTime() + 7 * 86_400_000)
      return (await api.get<DutyShift[]>('/shift-calendar', {
        params: { ends_after: start.toISOString(), starts_before: end.toISOString() }, signal,
      })).data
    },
    refetchInterval: 60_000,
  })
  const rows = shifts.data ?? []
  const onDuty = rows.filter((shift) =>
    shift.shift_type_code !== 'LEAVE' && ['PUBLISHED', 'APPROVED'].includes(shift.status) && Date.parse(shift.starts_at) <= now && Date.parse(shift.ends_at) > now,
  )
  const upcoming = rows.filter((shift) =>
    shift.shift_type_code !== 'LEAVE' && !['CANCELLED', 'COMPLETED'].includes(shift.status) && Date.parse(shift.starts_at) > now,
  )
  const dateTime = (value: string) => new Date(value).toLocaleString(i18n.resolvedLanguage, {
    weekday: 'short', month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit',
  })
  return (
    <Stack spacing={2}>
      {shifts.isLoading && <CircularProgress size={24} />}
      {shifts.isError && <Alert severity="error">{apiErrorMessage(shifts.error, t('operationsWorkspace.shiftLoadFailed'))}</Alert>}
      {shifts.isSuccess && ([
        { label: t('operationsWorkspace.onDuty'), groups: groupShifts(onDuty), empty: t('operationsWorkspace.noneOnDuty') },
        { label: t('operationsWorkspace.upcomingShifts'), groups: groupShifts(upcoming), empty: t('operationsWorkspace.noUpcomingShifts') },
      ]).map(({ label, groups, empty }) => (
        <Paper key={label} variant="outlined" sx={{ p: { xs: 2, md: 2.5 } }}>
          <Stack direction="row" justifyContent="space-between" alignItems="center" gap={1} mb={1.5}>
            <Typography component="h2" variant="h6" fontWeight={800}>{label}</Typography>
            <Button size="small" component={Link} to="/internal-operations?section=shifts&view=calendar">
              {t('operationsWorkspace.calendar')}
            </Button>
          </Stack>
          {!groups.length && <Typography color="text.secondary">{empty}</Typography>}
          <Stack spacing={1}>
            {groups.map(({ shift, employees }) => (
              <Paper key={shift.id} variant="outlined" sx={{ p: 1.5, borderInlineStart: 4, borderColor: shift.shift_color }}>
                <Stack direction={{ xs: 'column', sm: 'row' }} justifyContent="space-between" gap={1}>
                  <Typography fontWeight={750}><ShiftTypeIcon iconKey={shift.shift_icon} typeId={shift.shift_type_id} color={shift.shift_color} />{' '}{shift.shift_name}{shift.team ? ` / ${shift.team}` : ''}</Typography>
                  <Chip size="small" label={t(`shiftsPage.statuses.${shift.status}`, { defaultValue: shift.status })} />
                </Stack>
                <Typography variant="body2" color="text.secondary" sx={{ my: 0.5 }}>
                  {dateTime(shift.starts_at)} &ndash; {dateTime(shift.ends_at)}
                </Typography>
                <Stack direction="row" gap={0.75} flexWrap="wrap">
                  {employees.map((employee) => <Chip key={employee.id} size="small" label={employee.employee_name} />)}
                </Stack>
              </Paper>
            ))}
          </Stack>
        </Paper>
      ))}
    </Stack>
  )
}
