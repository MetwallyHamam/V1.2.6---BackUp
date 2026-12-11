import { Add, Flag } from '@mui/icons-material'
import { Alert, Button, Chip, Dialog, DialogActions, DialogContent, DialogTitle, FormControl, InputLabel, MenuItem, Paper, Select, Stack, TextField, Typography } from '@mui/material'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useState } from 'react'
import { api, apiErrorMessage } from '../api/client'
import { useAuth } from '../auth/AuthContext'

const inquiryCode = 'INQUIRY_SLA_EXEMPT'
const developmentCode = 'DEPARTMENT_HELP_DEVELOPMENT'

type FlagMaster = { id: number; code: string; name: string; color: string; pauses_sla: boolean }
type Assignment = FlagMaster & { flag_id: number }

export function TicketFlagsPanel({ ticketId }: { ticketId: number }) {
  const { hasPermission } = useAuth()
  const cache = useQueryClient()
  const [flagId, setFlagId] = useState('')
  const [action, setAction] = useState<{ kind: 'apply' | 'remove'; flag: FlagMaster } | null>(null)
  const [reason, setReason] = useState('')
  const canView = hasPermission('ticket.flag.view')
  const canApply = hasPermission('ticket.flag.apply')
  const canRemove = hasPermission('ticket.flag.remove')
  const canRemoveSlaFlag = hasPermission('ticket.flag.sla.remove')
  const flags = useQuery({
    queryKey: ['ticket-flag-options'],
    enabled: canApply,
    queryFn: async () => (await api.get<FlagMaster[]>('/ticket-flags')).data,
  })
  const active = useQuery({
    queryKey: ['ticket-flags', ticketId],
    enabled: canView,
    queryFn: async () => (await api.get<Assignment[]>(`/ticket-flags/ticket/${ticketId}`)).data,
  })
  const refresh = () => Promise.all([
    cache.invalidateQueries({ queryKey: ['ticket-flags', ticketId] }),
    cache.invalidateQueries({ queryKey: ['ticket', String(ticketId)] }),
    cache.invalidateQueries({ queryKey: ['ticket-sla', String(ticketId)] }),
  ])
  const apply = useMutation({
    mutationFn: async ({ id, reason }: { id: number; reason: string }) =>
      (await api.post<Assignment>(`/ticket-flags/ticket/${ticketId}`, { flag_id: id, reason })).data,
    onSuccess: async () => {
      setAction(null)
      setFlagId('')
      await refresh()
    },
  })
  const remove = useMutation({
    mutationFn: async ({ id, reason }: { id: number; reason: string }) =>
      api.post(`/ticket-flags/assignment/${id}/remove`, { reason }),
    onSuccess: async () => {
      setAction(null)
      await refresh()
    },
  })
  const pending = apply.isPending || remove.isPending
  const mutation = action?.kind === 'remove' ? remove : apply
  const openDialog = (kind: 'apply' | 'remove', flag: FlagMaster) => {
    apply.reset()
    remove.reset()
    setReason(flag.name)
    setAction({ kind, flag })
  }

  if (!canView) return null

  const assignments = active.data ?? []
  const available = (flags.data ?? []).filter(flag => !assignments.some(row => row.flag_id === flag.id))
  const selectedFlag = available.find(flag => String(flag.id) === flagId)
  const trimmedReason = reason.trim()
  const validReason = trimmedReason.length >= 3 && trimmedReason.length <= 1000
  const inquiry = assignments.some(row => row.code === inquiryCode)
  const resolutionPause = assignments.find(row => row.pauses_sla && row.code !== inquiryCode)
  const appliedFlag = apply.data
  const appliedWithoutPause = appliedFlag && !appliedFlag.pauses_sla
    && flags.data?.some(flag => flag.id === appliedFlag.flag_id && flag.pauses_sla)
    && assignments.some(row => row.id === appliedFlag.id)

  return (
    <Paper variant="outlined" sx={{ p: 1.5, mt: 1.5, width: '100%', minWidth: 0, boxSizing: 'border-box' }}>
      <Stack gap={1} minWidth={0}>
        <Stack direction="row" gap={0.75} alignItems="center">
          <Flag color="action" />
          <Typography fontWeight={850}>Ticket flags</Typography>
        </Stack>
        <Stack direction="row" gap={0.75} flexWrap="wrap">
          {assignments.map(row => {
            const canDelete = canRemove && (!row.pauses_sla || canRemoveSlaFlag)
            const suffix = row.code === inquiryCode ? ' · SLA exempt' : row.pauses_sla ? ' · SLA paused' : ''
            return (
              <Chip
                key={row.id}
                label={row.name + suffix}
                sx={{ bgcolor: row.color, color: '#fff', maxWidth: '100%' }}
                onDelete={canDelete && !pending ? () => openDialog('remove', row) : undefined}
              />
            )
          })}
        </Stack>
        {canApply && (
          <Stack direction={{ xs: 'column', md: 'row' }} gap={0.75} minWidth={0}>
            <FormControl size="small" fullWidth>
              <InputLabel>Add flag</InputLabel>
              <Select value={flagId} label="Add flag" onChange={event => setFlagId(String(event.target.value))}>
                {available.map(row => (
                  <MenuItem key={row.id} value={row.id}>
                    {row.name}{row.code === inquiryCode ? ' — suspends SLA tracking' : row.pauses_sla ? ' — pauses a running SLA' : ''}
                  </MenuItem>
                ))}
              </Select>
            </FormControl>
            <Button startIcon={<Add />} disabled={!selectedFlag || pending} onClick={() => {
              if (selectedFlag) openDialog('apply', selectedFlag)
            }}>Add</Button>
          </Stack>
        )}
        {inquiry && (
          <Alert severity="info">SLA tracking is suspended while Inquiry is active. This ticket is excluded from SLA performance reports.</Alert>
        )}
        {resolutionPause && (
          <Alert severity="warning">
            {resolutionPause.code === developmentCode
              ? 'Resolution SLA is paused for departmental help.'
              : 'Resolution SLA is paused. Remove the flag to resume tracking.'}
          </Alert>
        )}
        {appliedWithoutPause && <Alert severity="info">Flag added. There was no running resolution SLA to pause.</Alert>}
      </Stack>
      <Dialog
        open={action !== null}
        onClose={pending ? undefined : () => setAction(null)}
        fullWidth
        maxWidth="xs"
        aria-labelledby="ticket-flag-dialog-title"
      >
        <form onSubmit={event => {
          event.preventDefault()
          if (action && validReason && !pending) {
            mutation.mutate({ id: action.flag.id, reason: trimmedReason })
          }
        }}>
          <DialogTitle id="ticket-flag-dialog-title">
            {action?.kind === 'remove' ? 'Remove flag' : 'Add flag'}{action && ` · ${action.flag.name}`}
          </DialogTitle>
          <DialogContent>
            <Stack gap={2} sx={{ pt: 1 }}>
              <TextField
                autoFocus
                fullWidth
                label="Reason"
                value={reason}
                onChange={event => setReason(event.target.value)}
                error={!validReason}
                helperText={!validReason ? 'Enter a reason of 3 to 1,000 characters.' : undefined}
                slotProps={{ htmlInput: { maxLength: 1000 } }}
                disabled={pending}
              />
              {mutation.isError && <Alert severity="error">{apiErrorMessage(mutation.error)}</Alert>}
            </Stack>
          </DialogContent>
          <DialogActions>
            <Button onClick={() => setAction(null)} disabled={pending}>Cancel</Button>
            <Button type="submit" variant="contained" disabled={!validReason || pending}>
              {action?.kind === 'remove' ? 'Remove flag' : 'Add flag'}
            </Button>
          </DialogActions>
        </form>
      </Dialog>
    </Paper>
  )
}
