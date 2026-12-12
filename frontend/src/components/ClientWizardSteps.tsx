import { Step, StepLabel, Stepper, Typography } from '@mui/material'
import { useTranslation } from 'react-i18next'

const steps = ['profile', 'ownership', 'contact', 'contract', 'access', 'review'] as const
export const clientReviewStep = steps.length - 1

export function validateClientStep(form: HTMLFormElement, step: number) {
  const fields = form.querySelectorAll<HTMLInputElement | HTMLTextAreaElement>(
    `[data-client-step="${step}"] input:not([type="hidden"]), [data-client-step="${step}"] textarea`,
  )
  return Array.from(fields).every(field => !field.getClientRects().length || field.reportValidity())
}

export function ClientWizardSteps({ step }: { step: number }) {
  const { t } = useTranslation()
  return <>
    <Stepper activeStep={step} alternativeLabel sx={{ mb: 2, display: { xs: 'none', md: 'flex' } }}>
      {steps.map(label => <Step key={label}><StepLabel>{t(`clients.wizard.${label}`)}</StepLabel></Step>)}
    </Stepper>
    <Typography variant="h6" sx={{ display: { md: 'none' }, mb: 1 }}>
      {step + 1} / {steps.length} · {t(`clients.wizard.${steps[step]}`)}
    </Typography>
  </>
}
