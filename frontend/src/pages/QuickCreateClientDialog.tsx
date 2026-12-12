import { serverDateInput } from '../utils/serverTime'
import { Add, DeleteOutline } from '@mui/icons-material'
import { Alert, Box, Button, Checkbox, Dialog, DialogActions, DialogContent, DialogTitle, FormControlLabel, IconButton, MenuItem, Paper, Stack, Switch, TextField, Typography } from '@mui/material'
import { useMutation, useQuery } from '@tanstack/react-query'
import axios from 'axios'
import { FormEvent, useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { api } from '../api/client'
import { getLocalizedName } from '../i18n/localizedMasterData'
import { ClientWizardSteps, clientReviewStep, validateClientStep } from '../components/ClientWizardSteps'
import { MobileMultiAutocomplete } from '../components/MobileMultiAutocomplete'

type Status={id:number;name:string;name_ar?:string|null}
type Client={id:number;name:string;code:string}
type Department={id:number;name:string;name_ar?:string|null;is_active:boolean}
type ContractTemplate={id:number;name:string;version:number;default_duration_months:number;default_acceptance_date?:string|null;default_delivery_date?:string|null;is_default:boolean;is_active:boolean}
type OnboardingOptions={statuses:Status[];departments:Department[];templates:ContractTemplate[]}
type AccessDraft={access_type:string;label:string;server_or_address:string;username:string;password:string;notes:string}
type ContactDraft={full_name:string;email:string;phone_number:string;job_title:string;contact_role:string;is_primary:boolean;is_escalation_contact:boolean}
const blankAccess=():AccessDraft=>({access_type:'SERVER',label:'',server_or_address:'',username:'',password:'',notes:''})
const blankContact=():ContactDraft=>({full_name:'',email:'',phone_number:'',job_title:'',contact_role:'',is_primary:false,is_escalation_contact:false})
const today=()=>serverDateInput()

export function QuickCreateClientDialog({open,onClose,onCreated}:{open:boolean;onClose:()=>void;onCreated:(client:Client,relatedWarning?:string)=>void}){
  const {t,i18n}=useTranslation();const language=i18n.resolvedLanguage==='ar'?'ar':'en'
  const [accesses,setAccesses]=useState<AccessDraft[]>([]),[contacts,setContacts]=useState<ContactDraft[]>([])
  const [ownerDepartmentId,setOwnerDepartmentId]=useState(''),[sharedDepartments,setSharedDepartments]=useState<Department[]>([])
  const [createContract,setCreateContract]=useState(true),[selectedTemplateId,setSelectedTemplateId]=useState('')
  const [step, setStep] = useState(0)
  const [stepError, setStepError] = useState('')
  const [review, setReview] = useState<Record<string, FormDataEntryValue>>({})
  const options=useQuery({queryKey:['project-handover-onboarding-options'],queryFn:async()=>(await api.get<OnboardingOptions>('/project-handovers/onboarding/options')).data,enabled:open})
  const statuses={data:options.data?.statuses}; const departments={data:options.data?.departments}; const templates={data:options.data?.templates}
  useEffect(()=>{if(open&&!selectedTemplateId&&templates.data?.length)setSelectedTemplateId(String(templates.data.find(x=>x.is_default)?.id??templates.data[0].id))},[open,selectedTemplateId,templates.data])
  const create=useMutation({
    mutationFn:async(payload:{client:Record<string,unknown>;contact:ContactDraft|null;contract:Record<string,unknown>|null})=>{
      const onboarded=(await api.post<{client_id:number;client_code:string;contract_id:number|null;client:Client}>('/project-handovers/onboard-client',{...payload,source:'DELIVERY_PROJECT'})).data
      const remainingContacts=contacts.filter(x=>x.full_name.trim()).slice(payload.contact?1:0)
      const related=await Promise.allSettled([
        ...accesses.filter(x=>x.label.trim()).map(x=>api.post(`/project-handovers/clients/${onboarded.client_id}/access`,{...x,server_or_address:x.server_or_address.trim()||null,username:x.username.trim()||null,password:x.password||null,notes:x.notes.trim()||null,is_active:true})),
        ...remainingContacts.map(x=>api.post(`/project-handovers/clients/${onboarded.client_id}/contacts`,{client_id:onboarded.client_id,...x,full_name:x.full_name.trim(),email:x.email.trim()||null,phone_number:x.phone_number.trim()||null,job_title:x.job_title.trim()||null,contact_role:x.contact_role.trim()||null,is_active:true})),
      ])
      const failed=related.filter(result=>result.status==='rejected').length
      return {client:onboarded.client,relatedWarning:failed?t('quickCreateClient.relatedWarning',{count:failed}):undefined}
    },
    onSuccess:result=>{reset();onCreated(result.client,result.relatedWarning)},
  })
  function reset(){setStep(0);setStepError('');setReview({});setAccesses([]);setContacts([]);setOwnerDepartmentId('');setSharedDepartments([]);setCreateContract(true);setSelectedTemplateId('')}
  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (create.isPending) return
    const form = event.currentTarget
    const data = Object.fromEntries(new FormData(form))
    const template = templates.data?.find(item => item.id === Number(selectedTemplateId) && item.is_active)
    setStepError('')
    if (step < clientReviewStep) {
      if (!validateClientStep(form, step)) return
      const blocked =
        (step === 0 && (!String(data.name ?? '').trim() || !Number(data.status_id))) ||
        (step === 1 && !Number(ownerDepartmentId)) ||
        (step === 2 && contacts.some(contact => !contact.full_name.trim())) ||
        (step === 3 && createContract && !template) ||
        (step === 4 && accesses.some(access => !access.label.trim()))
      if (blocked) {
        setStepError(t('clients.wizard.required'))
        return
      }
      if (step === clientReviewStep - 1) setReview(data)
      setStep(step + 1)
      return
    }
    const firstContact=contacts.find(x=>x.full_name.trim());create.mutate({client:{code:null,name:String(data.name).trim(),status_id:Number(data.status_id),owner_department_id:Number(ownerDepartmentId),shared_department_ids:sharedDepartments.map(x=>x.id).filter(id=>id!==Number(ownerDepartmentId)),timezone:String(data.timezone).trim(),email:String(data.email).trim()||null,phone_number:String(data.phone_number).trim()||null,address:String(data.address).trim()||null,notes:String(data.notes).trim()||null,is_active:true},contact:firstContact?{...firstContact,full_name:firstContact.full_name.trim(),email:firstContact.email.trim(),phone_number:firstContact.phone_number.trim(),job_title:firstContact.job_title.trim(),contact_role:firstContact.contact_role.trim()}:null,contract:createContract&&template?{template_id:template.id,expected_template_version:template.version,acceptance_date:data.acceptance_date,delivery_date:data.delivery_date||null,start_date:data.acceptance_date,duration_months:Number(data.duration_months||template.default_duration_months),name:String(data.name).trim(),change_overrides:{},idempotency_key:crypto.randomUUID()}:null})}
  const error=axios.isAxiosError(create.error)?create.error.response?.data?.error?.message??t('quickCreateClient.failed'):t('quickCreateClient.failed')
  const close=()=>{if(!create.isPending){reset();onClose()}}
  const selectedTemplate=templates.data?.find(x=>x.id===Number(selectedTemplateId))
  return <Dialog open={open} onClose={close} fullWidth maxWidth="md"><Box component="form" onSubmit={submit} noValidate><DialogTitle>{t('quickCreateClient.title')}</DialogTitle><DialogContent dividers><ClientWizardSteps step={step} />{stepError && <Alert severity="error" sx={{mb:1}}>{stepError}</Alert>}{create.isError&&<Alert severity="error" sx={{mb:1}}>{error}</Alert>}<Stack spacing={1.5}>
    <Box data-client-step="0" hidden={step !== 0}><Stack spacing={1.5}><Alert severity="info">{t('quickCreateClient.automaticCodes')}</Alert>
    <TextField name="name" label={t('quickCreateClient.clientName')} required fullWidth/><TextField name="status_id" label={t('quickCreateClient.status')} select required fullWidth defaultValue="">{statuses.data?.map(x=><MenuItem key={x.id} value={x.id}>{getLocalizedName(x,language)}</MenuItem>)}</TextField></Stack></Box>
    <Box data-client-step="1" hidden={step !== 1}><Stack spacing={1.5}><TextField name="owner_department_id" label={t('quickCreateClient.ownerDepartment')} select required fullWidth value={ownerDepartmentId} onChange={event=>{setOwnerDepartmentId(event.target.value);setSharedDepartments(current=>current.filter(x=>x.id!==Number(event.target.value)))}}>{departments.data?.map(x=><MenuItem key={x.id} value={x.id}>{getLocalizedName(x,language)}</MenuItem>)}</TextField><MobileMultiAutocomplete options={(departments.data??[]).filter(x=>x.id!==Number(ownerDepartmentId))} value={sharedDepartments} onChange={(_,value)=>setSharedDepartments(value)} getOptionLabel={x=>getLocalizedName(x,language)} isOptionEqualToValue={(a,b)=>a.id===b.id} renderInput={params=><TextField {...params} label={t('quickCreateClient.sharedDepartments')} helperText={t('quickCreateClient.sharedHelp')}/>}/></Stack></Box>
    <Box data-client-step="2" hidden={step !== 2}><Stack spacing={1.5}><TextField name="timezone" label={t('quickCreateClient.timezone')} required fullWidth defaultValue="Africa/Cairo" inputProps={{dir:'ltr'}}/><Stack direction={{xs:'column',sm:'row'}} spacing={1}><TextField name="email" label={t('quickCreateClient.supportEmail')} type="email" fullWidth inputProps={{dir:'ltr'}}/><TextField name="phone_number" label={t('quickCreateClient.phone')} fullWidth inputProps={{dir:'ltr'}}/></Stack><TextField name="address" label={t('quickCreateClient.address')} multiline rows={2}/><TextField name="notes" label={t('quickCreateClient.notes')} multiline rows={2}/>
    <Stack direction="row" alignItems="center"><Typography variant="h6" flexGrow={1}>{t('quickCreateClient.optionalContacts')}</Typography><Button startIcon={<Add/>} onClick={()=>setContacts(v=>[...v,blankContact()])}>{t('quickCreateClient.addContact')}</Button></Stack>{contacts.map((x,i)=><Paper variant="outlined" sx={{p:1.5}} key={i}><Stack direction={{xs:'column',sm:'row'}} spacing={1}><TextField required label={t('quickCreateClient.fullName')} value={x.full_name} onChange={e=>setContacts(v=>v.map((a,n)=>n===i?{...a,full_name:e.target.value}:a))} fullWidth/><TextField label={t('quickCreateClient.email')} type="email" value={x.email} onChange={e=>setContacts(v=>v.map((a,n)=>n===i?{...a,email:e.target.value}:a))} fullWidth inputProps={{dir:'ltr'}}/><TextField label={t('quickCreateClient.phone')} value={x.phone_number} onChange={e=>setContacts(v=>v.map((a,n)=>n===i?{...a,phone_number:e.target.value}:a))} fullWidth inputProps={{dir:'ltr'}}/><IconButton color="error" onClick={()=>setContacts(v=>v.filter((_,n)=>n!==i))}><DeleteOutline/></IconButton></Stack><Stack direction="row" alignItems="center"><Typography>{t('quickCreateClient.primary')}</Typography><Switch checked={x.is_primary} onChange={(_,checked)=>setContacts(v=>v.map((a,n)=>n===i?{...a,is_primary:checked}:a))}/><Typography>{t('quickCreateClient.escalationContact')}</Typography><Switch checked={x.is_escalation_contact} onChange={(_,checked)=>setContacts(v=>v.map((a,n)=>n===i?{...a,is_escalation_contact:checked}:a))}/></Stack></Paper>)}</Stack></Box>
    <Box data-client-step="3" hidden={step !== 3}><Stack spacing={1.5}><Paper variant="outlined" sx={{p:2}}><FormControlLabel control={<Checkbox checked={createContract} onChange={event=>setCreateContract(event.target.checked)}/>} label={t('quickCreateClient.createContract')}/>{createContract&&<Stack spacing={1.5} mt={1}><TextField select required label={t('quickCreateClient.contractTemplate')} value={selectedTemplateId} onChange={event=>setSelectedTemplateId(event.target.value)}>{templates.data?.map(x=><MenuItem key={x.id} value={x.id}>{x.name}{x.is_default?` (${t('quickCreateClient.default')})`:''}</MenuItem>)}</TextField><Stack direction={{xs:'column',sm:'row'}} spacing={1}><TextField required key={`acceptance-${selectedTemplateId}`} name="acceptance_date" type="date" label={t('quickCreateClient.acceptanceDate')} defaultValue={templates.data?.find(item=>item.id===Number(selectedTemplateId))?.default_acceptance_date??today()} slotProps={{inputLabel:{shrink:true}}} fullWidth/><TextField key={`delivery-${selectedTemplateId}`} name="delivery_date" type="date" label={t('clients.wizard.deliveryDate')} defaultValue={templates.data?.find(item=>item.id===Number(selectedTemplateId))?.default_delivery_date??""} slotProps={{inputLabel:{shrink:true}}} fullWidth/><TextField required name="duration_months" type="number" label={t('quickCreateClient.duration')} key={selectedTemplateId} defaultValue={selectedTemplate?.default_duration_months??12} inputProps={{min:1,max:120}} fullWidth/></Stack><Typography variant="body2" color="text.secondary">{t('quickCreateClient.contractHelp')}</Typography></Stack>}</Paper></Stack></Box>
    <Box data-client-step="4" hidden={step !== 4}><Stack spacing={1.5}><Stack direction="row" alignItems="center"><Typography variant="h6" flexGrow={1}>{t('quickCreateClient.accessCredentials')}</Typography><Button startIcon={<Add/>} onClick={()=>setAccesses(v=>[...v,blankAccess()])}>{t('quickCreateClient.addAccess')}</Button></Stack>{accesses.map((x,i)=><Paper variant="outlined" sx={{p:1.5}} key={i}><Stack direction="row" spacing={1}><TextField select label={t('quickCreateClient.type')} value={x.access_type} onChange={e=>setAccesses(v=>v.map((a,n)=>n===i?{...a,access_type:e.target.value}:a))} sx={{minWidth:150}}>{['SERVER','VPN','ANYDESK','SYSTEM_ADMIN','OTHER'].map(type=><MenuItem key={type} value={type}>{t(`quickCreateClient.accessTypes.${type}`)}</MenuItem>)}</TextField><TextField required label={t('quickCreateClient.label')} value={x.label} onChange={e=>setAccesses(v=>v.map((a,n)=>n===i?{...a,label:e.target.value}:a))} fullWidth/><IconButton color="error" onClick={()=>setAccesses(v=>v.filter((_,n)=>n!==i))}><DeleteOutline/></IconButton></Stack><Stack direction={{xs:'column',sm:'row'}} spacing={1} mt={1}><TextField label={t('quickCreateClient.server')} value={x.server_or_address} onChange={e=>setAccesses(v=>v.map((a,n)=>n===i?{...a,server_or_address:e.target.value}:a))} fullWidth inputProps={{dir:'ltr'}}/><TextField label={t('quickCreateClient.username')} value={x.username} onChange={e=>setAccesses(v=>v.map((a,n)=>n===i?{...a,username:e.target.value}:a))} fullWidth inputProps={{dir:'ltr'}}/><TextField label={t('quickCreateClient.password')} type="password" value={x.password} onChange={e=>setAccesses(v=>v.map((a,n)=>n===i?{...a,password:e.target.value}:a))} fullWidth inputProps={{dir:'ltr'}}/></Stack></Paper>)}</Stack></Box>
    {step === clientReviewStep && <Stack spacing={1}>
      <Typography variant="h6">{String(review.name ?? '')}</Typography>
      <Typography>{t('quickCreateClient.status')} · {getLocalizedName(statuses.data?.find(item => item.id === Number(review.status_id)), language)}</Typography>
      <Typography>{t('quickCreateClient.ownerDepartment')} · {getLocalizedName(departments.data?.find(item => item.id === Number(ownerDepartmentId)), language)}</Typography>
      {sharedDepartments.length > 0 && <Typography>{t('quickCreateClient.sharedDepartments')} · {sharedDepartments.map(item => getLocalizedName(item, language)).join(', ')}</Typography>}
      {[review.email, review.phone_number, review.address].filter(Boolean).length > 0 &&
        <Typography>{[review.email, review.phone_number, review.address].filter(Boolean).join(' · ')}</Typography>}
      <Typography>{t('quickCreateClient.timezone')} · {String(review.timezone ?? '')}</Typography>
      <Typography>{createContract ? t('quickCreateClient.contractTemplate') + ' · ' + selectedTemplate?.name : t('clients.wizard.noContract')}</Typography>
      {createContract && <Typography>{t('quickCreateClient.acceptanceDate')} · {String(review.acceptance_date ?? '')} · {t('quickCreateClient.duration')} · {String(review.duration_months ?? '')}
        {review.delivery_date ? ' · ' + t('clients.wizard.deliveryDate') + ' · ' + review.delivery_date : ''}
      </Typography>}
      <Typography>{t('quickCreateClient.optionalContacts')} · {contacts.length}</Typography>
      <Typography>{t('quickCreateClient.accessCredentials')} · {accesses.length}</Typography>
    </Stack>}
  </Stack></DialogContent><DialogActions><Button type="button" disabled={create.isPending} onClick={close}>{t('quickCreateClient.cancel')}</Button><Box flexGrow={1} />
    {step > 0 && <Button type="button" disabled={create.isPending} onClick={() => { setStep(step - 1); setStepError('') }}>{t('clients.wizard.back')}</Button>}
    <Button type="submit" variant="contained" disabled={create.isPending}>{t(step === clientReviewStep ? (create.isPending ? 'quickCreateClient.creating' : 'quickCreateClient.createSelect') : 'clients.wizard.next')}</Button></DialogActions></Box></Dialog>
}

