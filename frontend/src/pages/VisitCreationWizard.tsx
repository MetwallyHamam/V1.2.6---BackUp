import {
  Autocomplete, Alert, Button, Dialog, DialogActions, DialogContent, DialogTitle, MenuItem,
  Paper, Stack, Step, StepLabel, Stepper, TextField, Typography, useMediaQuery, useTheme,
} from '@mui/material'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { api, apiErrorMessage } from '../api/client'
import { getAllOptionPages } from '../api/optionPages'
import { MobileMultiAutocomplete } from '../components/MobileMultiAutocomplete'
import { serverDateInput } from '../utils/serverTime'

type Client = { id: number; code: string; name: string }
type Engineer = { id: number; full_name: string }
type Entitlement = {
  id: number; contract_id: number; service_period_start: string; service_period_end: string
  recurrence: string; status: string; allowed_visits: number
}
type VisitKind = 'AD_HOC' | 'INTERNAL_OPERATION'

export function VisitCreationWizard({ onClose, onCreated }: {
  onClose: () => void
  onCreated: (date: string, clientId: number) => void
}) {
  const { t } = useTranslation()
  const queryClient = useQueryClient()
  const fullScreen = useMediaQuery(useTheme().breakpoints.down('sm'))
  const [step, setStep] = useState(0)
  const [client, setClient] = useState<Client | null>(null)
  const [entitlementId, setEntitlementId] = useState('')
  const [date, setDate] = useState(serverDateInput())
  const [start, setStart] = useState('09:00')
  const [end, setEnd] = useState('11:00')
  const [kind, setKind] = useState<VisitKind>('AD_HOC')
  const [engineers, setEngineers] = useState<Engineer[]>([])
  const [notes, setNotes] = useState('')
  const [overrideReason, setOverrideReason] = useState('')
  const timezone = Intl.DateTimeFormat().resolvedOptions().timeZone

  const clients = useQuery({
    queryKey: ['visit-bulk-clients'],
    queryFn: ({ signal }) => getAllOptionPages<Client>('/clients', signal, { active_only: true }),
  })
  const entitlements = useQuery({
    queryKey: ['visit-wizard-entitlements', client?.id],
    queryFn: async ({ signal }) => (await api.get<Entitlement[]>('/visits/entitlements', {
      params: { client_id: client?.id }, signal,
    })).data,
    enabled: client !== null,
  })
  const users = useQuery({
    queryKey: ['visit-planner-users'],
    queryFn: async () => (await api.get<Engineer[]>('/visits/planner/engineers')).data,
    enabled: step >= 1,
  })
  const allowances = entitlements.data?.filter(item => item.status === 'ACTIVE') ?? []
  const entitlement = allowances.find(item => String(item.id) === entitlementId)
  const inAllowance = Boolean(entitlement && date >= entitlement.service_period_start && date <= entitlement.service_period_end)
  const validHours = Boolean(start && end && start < end)
  const validSchedule = inAllowance && validHours && engineers.length > 0
  const validReason = !overrideReason.trim() || overrideReason.trim().length >= 5
  const kindLabel = t(kind === 'AD_HOC' ? 'visitBulk.fieldVisit' : 'visitBulk.internalOperationVisit')
  const allowanceLabel = (item: Entitlement) =>
    `${t(`visitBulk.recurrence.${item.recurrence}`, { defaultValue: item.recurrence })} / ${item.service_period_start} - ${item.service_period_end}`
  const create = useMutation({
    mutationFn: async ({ selectedClient, selectedAllowance }: { selectedClient: Client; selectedAllowance: Entitlement }) =>
      api.post('/visits/bulk', {
        rows: [{
          client_id: selectedClient.id, contract_id: selectedAllowance.contract_id, entitlement_id: selectedAllowance.id,
          starts_at: new Date(`${date}T${start}`).toISOString(), ends_at: new Date(`${date}T${end}`).toISOString(),
          timezone, user_ids: engineers.map(item => item.id), source_type: kind, notes: notes.trim() || null,
        }],
        override_reason: overrideReason.trim() || null,
      }),
    onSuccess: async (_, { selectedClient }) => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ['visit-planner'] }),
        queryClient.invalidateQueries({ queryKey: ['visit-summary'] }),
        queryClient.invalidateQueries({ queryKey: ['visit-workload'] }),
        queryClient.invalidateQueries({ queryKey: ['shift-calendar'] }),
        queryClient.invalidateQueries({ queryKey: ['workforce-calendar-visits'] }),
      ])
      onCreated(date, selectedClient.id)
    },
  })

  return (
    <Dialog open onClose={create.isPending ? undefined : onClose} fullScreen={fullScreen} fullWidth maxWidth="sm">
      <DialogTitle>{t('operationsWizard.createVisit')}</DialogTitle>
      <DialogContent dividers>
        <Stack spacing={2}>
          <Stepper activeStep={step} alternativeLabel>
            {['clientAllowance', 'visitSchedule', 'review'].map(key => (
              <Step key={key}><StepLabel>{t(`operationsWizard.${key}`)}</StepLabel></Step>
            ))}
          </Stepper>
          {create.isError && <Alert severity="error">{apiErrorMessage(create.error, t('visitBulk.createFailed'))}</Alert>}
          {step === 0 && <>
            <Autocomplete options={clients.data ?? []} value={client} loading={clients.isLoading}
              onChange={(_, value) => { setClient(value); setEntitlementId('') }}
              getOptionLabel={item => `${item.name} (${item.code})`} isOptionEqualToValue={(a, b) => a.id === b.id}
              renderInput={params => <TextField {...params} required label={t('visitBulk.client')} />}
            />
            <TextField select required disabled={!client || entitlements.isLoading || !allowances.length}
              label={t('visitBulk.allowance')} value={entitlementId}
              onChange={event => {
                const item = allowances.find(option => String(option.id) === event.target.value)
                setEntitlementId(event.target.value)
                if (item && (date < item.service_period_start || date > item.service_period_end)) setDate(item.service_period_start)
              }}>
              {allowances.map(item => <MenuItem key={item.id} value={String(item.id)}>{allowanceLabel(item)}</MenuItem>)}
            </TextField>
            {client && entitlements.isSuccess && !allowances.length && <Alert severity="info">{t('operationsWizard.noAllowance')}</Alert>}
            {(clients.isError || entitlements.isError) && <Alert severity="error">{t('operationsWizard.visitOptionsFailed')}</Alert>}
            <TextField select label={t('visitBulk.kind')} value={kind} onChange={event => setKind(event.target.value as VisitKind)}>
              <MenuItem value="AD_HOC">{t('visitBulk.fieldVisit')}</MenuItem>
              <MenuItem value="INTERNAL_OPERATION">{t('visitBulk.internalOperationVisit')}</MenuItem>
            </TextField>
          </>}
          {step === 1 && <>
            <TextField required type="date" label={t('visitBulk.date')} value={date}
              onChange={event => setDate(event.target.value)}
              slotProps={{ inputLabel: { shrink: true }, htmlInput: { min: entitlement?.service_period_start, max: entitlement?.service_period_end } }}
              error={Boolean(date && !inAllowance)} helperText={date && !inAllowance ? t('operationsWizard.visitDateOutsideAllowance') : undefined} />
            <Stack direction={{ xs: 'column', sm: 'row' }} gap={1}>
              <TextField required fullWidth type="time" label={t('visitBulk.from')} value={start}
                onChange={event => setStart(event.target.value)} slotProps={{ inputLabel: { shrink: true } }} />
              <TextField required fullWidth type="time" label={t('visitBulk.to')} value={end}
                onChange={event => setEnd(event.target.value)} slotProps={{ inputLabel: { shrink: true } }}
                error={Boolean(start && end && !validHours)} helperText={start && end && !validHours ? t('operationsWizard.visitEndAfterStart') : undefined} />
            </Stack>
            <Typography variant="caption" color="text.secondary">{t('operationsWizard.timezone', { timezone })}</Typography>
            <MobileMultiAutocomplete options={users.data ?? []} value={engineers} loading={users.isLoading}
              onChange={(_, value) => setEngineers(value)} getOptionLabel={item => item.full_name}
              isOptionEqualToValue={(a, b) => a.id === b.id}
              renderInput={params => <TextField {...params} label={t('visitBulk.engineers')} />}
            />
            {users.isError && <Alert severity="error">{t('operationsWizard.visitOptionsFailed')}</Alert>}
          </>}
          {step === 2 && <>
            <Paper variant="outlined" sx={{ p: 1.5 }}>
              <Typography fontWeight={800}>{client?.name} / {kindLabel}</Typography>
              {entitlement && <Typography color="text.secondary">{allowanceLabel(entitlement)}</Typography>}
              <Typography><bdi>{date} {start} &ndash; {end}</bdi> ({timezone})</Typography>
              <Typography>{engineers.map(item => item.full_name).join(', ')}</Typography>
            </Paper>
            <TextField label={t('quickShiftDialog.notes')} value={notes} multiline minRows={2}
              onChange={event => setNotes(event.target.value)} slotProps={{ htmlInput: { maxLength: 2000 } }} />
            <TextField label={t('visitBulk.overrideReason')} value={overrideReason}
              onChange={event => setOverrideReason(event.target.value)} slotProps={{ htmlInput: { maxLength: 1000 } }}
              error={!validReason} helperText={!validReason ? t('operationsWizard.overrideMin') : undefined} />
          </>}
        </Stack>
      </DialogContent>
      <DialogActions>
        <Button onClick={onClose} disabled={create.isPending}>{t('quickShiftDialog.cancel')}</Button>
        {step > 0 && <Button onClick={() => setStep(value => value - 1)} disabled={create.isPending}>{t('operationsWizard.back')}</Button>}
        {step < 2 ? (
          <Button variant="contained" disabled={step === 0 ? !client || !entitlement : !validSchedule}
            onClick={() => setStep(value => value + 1)}>{t('operationsWizard.next')}</Button>
        ) : (
          <Button variant="contained" disabled={!client || !entitlement || !validSchedule || !validReason || create.isPending}
            onClick={() => { if (client && entitlement) create.mutate({ selectedClient: client, selectedAllowance: entitlement }) }}>
            {t('operationsWizard.createVisit')}
          </Button>
        )}
      </DialogActions>
    </Dialog>
  )
}
