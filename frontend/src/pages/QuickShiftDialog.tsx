import { ExpandMore } from '@mui/icons-material'
import {
  Accordion, AccordionDetails, AccordionSummary, Alert, Box, Button, Chip, Dialog,
  DialogActions, DialogContent, DialogTitle, MenuItem, Paper, Stack, Step, StepLabel,
  Stepper, TextField, Typography, useMediaQuery, useTheme,
} from '@mui/material'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import axios from 'axios'
import { type FormEvent, useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { api } from '../api/client'
import { MobileMultiAutocomplete } from '../components/MobileMultiAutocomplete'
import { TechnicalText } from '../components/TechnicalText'
import { ShiftTypeIcon } from '../components/ShiftTypeIcon'
import { getLocalizedName } from '../i18n/localizedMasterData'
import { serverDateInput } from '../utils/serverTime'

type Assignment = 'MANUAL' | 'SUGGESTED' | 'AUTO_BALANCE'
type ShiftType = {
  id: number; name: string; name_ar?: string; color: string; icon_key?: string | null; is_active?: boolean
  default_start_time: string; default_end_time: string; crosses_midnight: boolean
}
type Candidate = {
  employee_id: number; employee_name: string; available: boolean
  reason: string
}
type Context = { required_headcount: number; candidates: Candidate[] }
const timezone = 'Africa/Cairo'

export function QuickShiftDialog({ open, initialDate, initialShiftTypeId, initialTeam, onClose }: {
  open: boolean; initialDate?: string; initialShiftTypeId?: number; initialTeam?: string | null; onClose: () => void
}) {
  const { t, i18n } = useTranslation()
  const language = i18n.resolvedLanguage?.startsWith('ar') ? 'ar' : 'en'
  const locale = language === 'ar' ? 'ar-EG' : 'en-US'
  const number = (value: number, options?: Intl.NumberFormatOptions) => new Intl.NumberFormat(locale, options).format(value)
  const fullScreen = useMediaQuery(useTheme().breakpoints.down('sm'))
  const queryClient = useQueryClient()
  const [step, setStep] = useState(0)
  const [dateFrom, setDateFrom] = useState(initialDate ?? serverDateInput())
  const [dateTo, setDateTo] = useState(initialDate ?? serverDateInput())
  const [shiftTypeId, setShiftTypeId] = useState('')
  const [assignment, setAssignment] = useState<Assignment>('MANUAL')
  const [selected, setSelected] = useState<Candidate[]>([])
  const [error, setError] = useState('')
  const validRange = Boolean(dateFrom && dateTo && dateTo >= dateFrom)
  const dayCount = validRange ? Math.round((Date.parse(dateTo) - Date.parse(dateFrom)) / 86_400_000) + 1 : 0
  const canSetPeriod = Boolean(shiftTypeId) && dayCount >= 1 && dayCount <= 31

  const types = useQuery({
    queryKey: ['shift-types', language],
    queryFn: async () => (await api.get<ShiftType[]>('/shift-types')).data.map(type => ({
      ...type, name: getLocalizedName(type, language),
    })),
    enabled: open,
  })
  const context = useQuery({
    queryKey: ['quick-shift-context', dateFrom, dateTo, shiftTypeId],
    queryFn: async () => (await api.get<Context>('/shifts/quick-context', {
      params: { date: dateFrom, date_to: dateTo, shift_type_id: Number(shiftTypeId), timezone },
    })).data,
    enabled: open && step > 0 && canSetPeriod,
  })
  const save = useMutation({
    mutationFn: async (payload: Record<string, unknown>) => api.post('/shifts/quick', payload),
    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ['shift-calendar'] }),
        queryClient.invalidateQueries({ queryKey: ['shift-coverage-slots'] }),
        queryClient.invalidateQueries({ queryKey: ['shift-coverage-summary'] }),
        queryClient.invalidateQueries({ queryKey: ['scheduling-workload'] }),
      ])
      onClose()
    },
    onError: (cause) => setError(axios.isAxiosError(cause) && language === 'en'
      ? cause.response?.data?.error?.message ?? t('quickShiftDialog.createError')
      : t('quickShiftDialog.createError')),
  })

  useEffect(() => {
    if (!open) return
    const day = initialDate ?? serverDateInput()
    setStep(0)
    setDateFrom(day)
    setDateTo(day)
    setShiftTypeId(initialShiftTypeId ? String(initialShiftTypeId) : '')
    setAssignment('MANUAL')
  }, [open, initialDate, initialShiftTypeId])
  useEffect(() => {
    setSelected([])
    setError('')
  }, [dateFrom, dateTo, shiftTypeId, assignment])
  useEffect(() => {
    if (assignment === 'SUGGESTED' && context.data)
      setSelected(context.data.candidates.filter(row => row.available).slice(0, context.data.required_headcount))
  }, [assignment, context.data])

  const selectedType = types.data?.find(row => row.id === Number(shiftTypeId) && row.is_active !== false)
  const autoSelection = (context.data?.candidates ?? []).filter(row => row.available).slice(0, context.data?.required_headcount ?? 0)
  const chosen = assignment === 'AUTO_BALANCE' ? autoSelection : selected
  const required = context.data?.required_headcount ?? 0
  const canAssign = Boolean(context.data && chosen.length)
  const timeLabel = selectedType
    ? selectedType.default_start_time.slice(0, 5) + ' \u2192 ' + selectedType.default_end_time.slice(0, 5) + (selectedType.crosses_midnight ? t('quickShiftDialog.nextDay') : '')
    : t('quickShiftDialog.selectType')

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (step !== 2 || !canAssign || !canSetPeriod || save.isPending) return
    const values = Object.fromEntries(new FormData(event.currentTarget))
    setError('')
    save.mutate({
      date_from: dateFrom, date_to: dateTo, shift_type_id: Number(shiftTypeId), assignment_mode: assignment,
      user_ids: assignment === 'AUTO_BALANCE' ? [] : selected.map(row => row.employee_id), timezone,
      notes: values.notes || null, work_location: values.work_location || 'OFFICE',
      team: values.team || null, on_call_role: values.on_call_role || null,
      overlap_override_reason: values.overlap_override_reason || null,
      override_start_time: values.override_start_time || null, override_end_time: values.override_end_time || null,
    })
  }

  return (
    <Dialog open={open} onClose={save.isPending ? undefined : onClose} fullWidth maxWidth="sm" fullScreen={fullScreen}>
      <Box component="form" onSubmit={submit}>
        <DialogTitle>{t('quickShiftDialog.title')}</DialogTitle>
        <DialogContent dividers>
          <Stack spacing={2}>
            <Stepper activeStep={step} alternativeLabel>
              {['shiftPeriod', 'engineers', 'review'].map(key => (
                <Step key={key}><StepLabel>{t(`operationsWizard.${key}`)}</StepLabel></Step>
              ))}
            </Stepper>
            {error && <Alert severity="error">{error}</Alert>}
            <Box hidden={step !== 0}>
              <Stack spacing={1.5}>
                <Stack direction={{ xs: 'column', sm: 'row' }} gap={1}>
                  <TextField required fullWidth type="date" label={t('quickShiftDialog.dateFrom')} value={dateFrom}
                    onChange={event => {
                      setDateFrom(event.target.value)
                      if (dateTo < event.target.value) setDateTo(event.target.value)
                    }} slotProps={{ inputLabel: { shrink: true } }} />
                  <TextField required fullWidth type="date" label={t('quickShiftDialog.dateTo')} value={dateTo}
                    onChange={event => setDateTo(event.target.value)}
                    slotProps={{ inputLabel: { shrink: true }, htmlInput: { min: dateFrom } }} />
                </Stack>
                {dayCount > 0 && <Typography variant="body2" color="text.secondary">{t('quickShiftDialog.daysSelected', { count: dayCount })}</Typography>}
                {dayCount > 31 && <Alert severity="warning">{t('operationsWizard.shiftRangeLimit')}</Alert>}
                <TextField required select label={t('quickShiftDialog.shiftType')} value={shiftTypeId}
                  onChange={event => setShiftTypeId(event.target.value)}>
                  {(types.data ?? []).filter(row => row.is_active !== false).map(row => <MenuItem key={row.id} value={row.id}><Stack direction="row" alignItems="center" gap={1}><ShiftTypeIcon iconKey={row.icon_key} typeId={row.id} color={row.color} />{row.name}</Stack></MenuItem>)}
                </TextField>
                {types.isError && <Alert severity="error">{t('operationsWorkspace.shiftLoadFailed')}</Alert>}
                <Paper variant="outlined" sx={{ p: 1.5, borderInlineStart: '5px solid ' + (selectedType?.color ?? '#bdbdbd') }}>
                  <Typography fontWeight={800}><TechnicalText>{timeLabel}</TechnicalText></Typography>
                  <Typography variant="body2" color="text.secondary">{t('quickShiftDialog.inherited')}</Typography>
                </Paper>
                <Accordion disableGutters>
                  <AccordionSummary expandIcon={<ExpandMore />}>{t('quickShiftDialog.advanced')}</AccordionSummary>
                  <AccordionDetails>
                    <Stack spacing={1.5}>
                      <Stack direction={{ xs: 'column', sm: 'row' }} gap={1}>
                        <TextField name="override_start_time" type="time" label={t('quickShiftDialog.overrideStart')} fullWidth
                          slotProps={{ inputLabel: { shrink: true }, htmlInput: { dir: 'ltr' } }} />
                        <TextField name="override_end_time" type="time" label={t('quickShiftDialog.overrideEnd')} fullWidth
                          slotProps={{ inputLabel: { shrink: true }, htmlInput: { dir: 'ltr' } }} />
                      </Stack>
                      <TextField select name="work_location" label={t('quickShiftDialog.location')} defaultValue="OFFICE">
                        <MenuItem value="OFFICE">{t('quickShiftDialog.office')}</MenuItem>
                        <MenuItem value="WORK_FROM_HOME">{t('quickShiftDialog.workFromHome')}</MenuItem>
                        <MenuItem value="HYBRID">{t('quickShiftDialog.hybrid')}</MenuItem>
                      </TextField>
                      <TextField name="team" label={t('quickShiftDialog.team')} defaultValue={initialTeam ?? ''} />
                      <TextField select name="on_call_role" label={t('quickShiftDialog.onCallRole')} defaultValue="">
                        <MenuItem value="">{t('quickShiftDialog.none')}</MenuItem>
                        <MenuItem value="PRIMARY">{t('quickShiftDialog.primary')}</MenuItem>
                        <MenuItem value="BACKUP">{t('quickShiftDialog.backup')}</MenuItem>
                      </TextField>
                      <TextField name="overlap_override_reason" label={t('quickShiftDialog.overlapReason')} />
                    </Stack>
                  </AccordionDetails>
                </Accordion>
              </Stack>
            </Box>
            {step === 1 && <>
              <TextField select label={t('quickShiftDialog.assignment')} value={assignment}
                onChange={event => setAssignment(event.target.value as Assignment)}>
                <MenuItem value="MANUAL">{t('quickShiftDialog.manual')}</MenuItem>
                <MenuItem value="SUGGESTED">{t('quickShiftDialog.suggested')}</MenuItem>
                <MenuItem value="AUTO_BALANCE">{t('quickShiftDialog.autoBalance')}</MenuItem>
              </TextField>
              {context.isLoading && <Typography color="text.secondary">{t('quickShiftDialog.checking')}</Typography>}
              {context.isError && <Alert severity="error" action={<Button onClick={() => void context.refetch()}>{t('operationsWizard.retry')}</Button>}>{t('quickShiftDialog.availabilityError')}</Alert>}
              {context.data && assignment !== 'AUTO_BALANCE' && (
                <MobileMultiAutocomplete options={context.data.candidates} value={selected}
                  onChange={(_, value) => setSelected(value)} getOptionLabel={option => option.employee_name}
                  isOptionEqualToValue={(a, b) => a.employee_id === b.employee_id}
                  getOptionDisabled={option => !option.available}
                  renderOption={(props, option) => {
                    const { key, ...itemProps } = props
                    return <li {...itemProps} key={key}><Box><Typography fontWeight={800}>{option.employee_name}</Typography>
                      {!option.available && <Typography variant="caption" color="error">{option.reason}</Typography>}</Box></li>
                  }}
                  renderInput={params => <TextField {...params} label={t('quickShiftDialog.engineers')}
                    placeholder={t('quickShiftDialog.searchEngineer')} helperText={t('quickShiftDialog.availableHelp')} />}
                />
              )}
              {context.data && assignment === 'AUTO_BALANCE' && <Paper variant="outlined" sx={{ p: 1.5 }}>
                <Typography fontWeight={750}>{t('quickShiftDialog.autoPreview')}</Typography>
                <Typography variant="body2" color="text.secondary">{t('quickShiftDialog.autoHelp')}</Typography>
                <Stack direction="row" gap={0.5} flexWrap="wrap" mt={1}>
                  {autoSelection.map(row => <Chip key={row.employee_id} label={row.employee_name} />)}
                  {!autoSelection.length && <Chip label={t('quickShiftDialog.noneAvailable')} color="error" />}
                </Stack>
              </Paper>}
              {context.data && <Alert severity={chosen.length >= required ? 'success' : 'warning'}>
                {t('quickShiftDialog.coverage', { coverage: number(chosen.length), required: number(required), days: number(dayCount), complete: chosen.length >= required ? '\u2713' : '' })}
              </Alert>}
            </>}
            {step === 2 && <Paper variant="outlined" sx={{ p: 1.5 }}>
              <Typography fontWeight={800}>{selectedType?.name}</Typography>
              <Typography><TechnicalText>{dateFrom} &ndash; {dateTo}</TechnicalText></Typography>
              <Stack direction="row" flexWrap="wrap" gap={0.75} mt={1}>
                {chosen.map(row => <Chip key={row.employee_id} label={row.employee_name} />)}
              </Stack>
            </Paper>}
            <Box hidden={step !== 2}>
              <TextField name="notes" label={t('quickShiftDialog.notes')} fullWidth multiline rows={2} />
            </Box>
          </Stack>
        </DialogContent>
        <DialogActions>
          <Button onClick={onClose} disabled={save.isPending}>{t('quickShiftDialog.cancel')}</Button>
          {step > 0 && <Button onClick={() => { setError(''); setStep(value => value - 1) }} disabled={save.isPending}>{t('operationsWizard.back')}</Button>}
          {step < 2 ? (
            <Button variant="contained" disabled={step === 0 ? !canSetPeriod || !selectedType : !canAssign}
              onClick={() => setStep(value => value + 1)}>{t('operationsWizard.next')}</Button>
          ) : (
            <Button type="submit" variant="contained" disabled={!canAssign || save.isPending}>{t('quickShiftDialog.create', { count: dayCount })}</Button>
          )}
        </DialogActions>
      </Box>
    </Dialog>
  )
}
