import { getAllOptionPages } from "../api/optionPages";
import { Add, Assessment, Business, DeleteOutline, Download, Edit, FilterAlt, NoteAdd, Refresh, Search, VpnKey } from '@mui/icons-material'
import {
  Alert,
  Autocomplete,
  Box,
  Button,
  Checkbox,
  Chip,
  CircularProgress,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  Drawer,
  FormControlLabel,
  IconButton,
  Link,
  MenuItem,
  Paper,
  Stack,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableSortLabel,
  TableRow,
  TablePagination,
  Tab,
  Tabs,
  TextField,
  Typography,
} from '@mui/material'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import axios from 'axios'
import { FormEvent, useEffect, useState } from 'react'
import { Link as RouterLink, useLocation, useSearchParams } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { api, apiErrorMessage } from '../api/client'
import { ClientWizardSteps, clientReviewStep, validateClientStep } from '../components/ClientWizardSteps'
import { MobileMultiAutocomplete } from '../components/MobileMultiAutocomplete'
import { useAuth } from '../auth/AuthContext'
import { InactiveClientsKpi } from '../components/InactiveClientsKpi'
import { getLocalizedName } from '../i18n/localizedMasterData'
import { serverDateInput } from '../utils/serverTime'
import { OrganizationProfileTab } from './OrganizationProfileTab'

type Client = {
  id: number
  code: string
  name: string
  status_id: number
  parent_client_id?: number | null
  timezone: string
  country?: string
  zone?: string
  phone_number?: string
  email?: string
  is_active: boolean
  owner_department_id?: number | null
  shared_department_ids: number[]
}
type Catalog = { id: number; code: string; name: string; name_ar?: string; is_active: boolean }
type ClientPage = { items: Client[]; total: number; limit: number; offset: number }
const clientFilterKeys = [
  'search', 'account_status', 'status_id', 'country_id', 'city_id', 'cleanup',
  'contract_status', 'no_activity_from', 'no_activity_to',
] as const

type ClientSavedView = { id: number; name: string; filters: Record<string, string | number> }

type CleanupFilter = 'ALL' | 'MISSING_REGION' | 'MISSING_ACCESS' | 'MISSING_BOTH'
type Country = {id:number;code:string;name:string;name_ar?:string;default_timezone?:string;is_active:boolean}
type City = {id:number;country_id:number;code:string;name:string;name_ar?:string;is_active:boolean}
type Department = { id: number; code: string; name: string; name_ar?: string; is_active: boolean }
type ContractTemplate = { id: number; name: string; template_type: string; version: number; default_duration_months: number; default_acceptance_date?: string | null; default_delivery_date?: string | null; visit_defaults?: unknown[] | null; is_default: boolean; is_active: boolean }
type AccessDraft = { access_type: string; label: string; server_or_address: string; username: string; password: string; notes: string }
const blankAccess = (): AccessDraft => ({ access_type: 'SERVER', label: '', server_or_address: '', username: '', password: '', notes: '' })

export function clientListSearchParams(search:string,accountStatus:string,statusId:string,page:number,countryId='',cleanupFilter:CleanupFilter='ALL'):URLSearchParams {
  const params=new URLSearchParams()
  if(search)params.set('search',search)
  if(accountStatus!=='ACTIVE')params.set('account_status',accountStatus)
  if(statusId)params.set('status_id',statusId)
  if(countryId)params.set('country_id',countryId)
  if(cleanupFilter!=='ALL')params.set('cleanup',cleanupFilter)
  if(page>0)params.set('page',String(page+1))
  return params
}

export function updateClientPageSelection(current:number[],pageIds:number[],checked:boolean):number[] {
  return checked
    ? [...new Set([...current, ...pageIds])]
    : current.filter(id => !pageIds.includes(id))
}

const clientSortColumns = [
  ['code', 'clients.code'],
  ['name', 'clients.client'],
  ['status', 'clients.status'],
  ['region', 'clients.region'],
  ['timezone', 'clients.timezone'],
  ['contact', 'clients.contact'],
  ['account', 'clients.account'],
] as const

export function ClientsPage() {
  const { hasPermission } = useAuth()
  const { t } = useTranslation()
  const [activeTab, setActiveTab] = useState(0)
  if (!hasPermission('client.profile.view')) return <ClientDirectory />
  return (
    <Box>
      <Tabs value={activeTab} onChange={(_, value) => setActiveTab(value)} aria-label={t('clients.title')} sx={{ mb: 2 }}>
        <Tab label={t('clients.title')} id="client-directory-tab" aria-controls="client-directory-panel" />
        <Tab label={t('clients.organizationProfileTab', { defaultValue: 'Organization Profile' })} id="organization-profile-tab" aria-controls="organization-profile-panel" />
      </Tabs>
      <Box role="tabpanel" id={activeTab ? 'organization-profile-panel' : 'client-directory-panel'}
        aria-labelledby={activeTab ? 'organization-profile-tab' : 'client-directory-tab'}>
        {activeTab ? <OrganizationProfileTab /> : <ClientDirectory />}
      </Box>
    </Box>
  )
}

function ClientDirectory() {
  const { i18n, t } = useTranslation()
  const language = i18n.resolvedLanguage === 'ar' ? 'ar' : 'en'
  const queryClient = useQueryClient()
  const { hasPermission, user } = useAuth()
  const canManageClients = hasPermission('client.manage')
  const canCreateProjectClient = hasPermission('project.portfolio.view')
    && hasPermission('project.manage.assigned') && hasPermission('project.create')
  const location = useLocation()
  const [searchParams, setSearchParams] = useSearchParams()
  const search = searchParams.get('search') ?? ''
  const accountParam = searchParams.get('account_status')
  const accountStatus = accountParam === 'INACTIVE' || accountParam === 'ALL' ? accountParam : 'ACTIVE'
  const clientStatusId = searchParams.get('status_id') ?? ''
  const countryId = searchParams.get('country_id') ?? ''
  const cityId = searchParams.get('city_id') ?? ''
  const cleanup = searchParams.get('cleanup')
  const cleanupFilter = cleanup === 'MISSING_REGION' || cleanup === 'MISSING_ACCESS' || cleanup === 'MISSING_BOTH' ? cleanup : 'ALL'
  const contract = searchParams.get('contract_status')
  const contractStatus = contract === 'ACTIVE' || contract === 'EXPIRED' || contract === 'NONE' || contract === 'EXPIRING_SOON' ? contract : ''
  const activityFrom = searchParams.get('no_activity_from')
  const activityTo = searchParams.get('no_activity_to')
  const noActivity = activityFrom !== null || activityTo !== null
  const today = serverDateInput()
  const validActivityPeriod = !noActivity || Boolean(
    activityFrom && activityTo && /^\d{4}-\d{2}-\d{2}$/.test(activityFrom)
    && /^\d{4}-\d{2}-\d{2}$/.test(activityTo) && activityFrom >= '1900-01-01'
    && activityFrom <= activityTo && activityTo <= today,
  )
  const requestedSort = searchParams.get('sort_by')
  const sortBy = clientSortColumns.find(([key]) => key === requestedSort)?.[0] ?? 'name'
  const sortDirection = searchParams.get('sort_direction') === 'desc' ? 'desc' : 'asc'
  const requestedPage = Number(searchParams.get('page'))
  const page = Number.isSafeInteger(requestedPage) ? Math.max(0, requestedPage - 1) : 0
  function updateClientFilters(fields: Record<string, string>, keepEmpty = false) {
    const next = new URLSearchParams(searchParams)
    if (!('page' in fields)) next.delete('page')
    for (const [key, value] of Object.entries(fields)) {
      if (value || keepEmpty) next.set(key, value)
      else next.delete(key)
    }
    setSearchParams(next, { replace: true })
  }
  const [filtersOpen, setFiltersOpen] = useState(false)
  const [viewEditor, setViewEditor] = useState<{ view?: ClientSavedView; name: string; useCurrent: boolean } | null>(null)
  const [viewToDelete, setViewToDelete] = useState<ClientSavedView | null>(null)
  const currentFilters = Object.fromEntries(clientFilterKeys.flatMap(key => {
    const value = searchParams.get(key)
    return value ? [[key, value]] : []
  }))
  const filterCount = clientFilterKeys.filter(key => key !== 'no_activity_to' && key !== 'no_activity_from' && currentFilters[key]).length + Number(noActivity)
  const savedViews = useQuery({
    queryKey: ['client-saved-views', user?.id],
    queryFn: async () => (await api.get<ClientSavedView[]>('/clients/saved-views')).data,
    enabled: filtersOpen,
  })
  const saveView = useMutation({
    mutationFn: async (editor: NonNullable<typeof viewEditor>) => {
      const payload = { name: editor.name.trim(), filters: editor.view && !editor.useCurrent ? editor.view.filters : currentFilters }
      if (editor.view) await api.put(`/clients/saved-views/${editor.view.id}`, payload)
      else await api.post('/clients/saved-views', payload)
    },
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ['client-saved-views'] })
      setViewEditor(null)
    },
  })
  const deleteView = useMutation({
    mutationFn: (id: number) => api.delete(`/clients/saved-views/${id}`),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ['client-saved-views'] })
      setViewToDelete(null)
    },
  })
  function applySavedView(view?: ClientSavedView) {
    updateClientFilters(Object.fromEntries(clientFilterKeys.map(key => [key, String(view?.filters[key] ?? '')])))
    if (view) setFiltersOpen(false)
  }
  const [selectedClientIds, setSelectedClientIds] = useState<number[]>([])
  const [bulkCountry, setBulkCountry] = useState<Country | null>(null)
  const [dialogOpen, setDialogOpen] = useState(false)
  const [clientStep, setClientStep] = useState(0)
  const [clientStepError, setClientStepError] = useState('')
  const [clientReview, setClientReview] = useState<Record<string, FormDataEntryValue>>({})
  const [organizationAccountId, setOrganizationAccountId] = useState('')
  const [organizationId, setOrganizationId] = useState('')
  const [organizationDraft, setOrganizationDraft] = useState({ code: '', name: '' })
  const [showOrganizationForm, setShowOrganizationForm] = useState(false)
  const organizations = useQuery({
    queryKey: ['organizations', 'client-create', organizationAccountId],
    enabled: dialogOpen && Boolean(organizationAccountId),
    queryFn: async () => (await api.get<Catalog[]>('/organizations', {
      params: { account_id: Number(organizationAccountId) },
    })).data,
  })
  const organizationAccounts = useQuery({
    queryKey: ['accounts', 'client-create'],
    enabled: dialogOpen,
    queryFn: async () => (await api.get<Catalog[]>('/accounts')).data,
  })
  const createOrganization = useMutation({
    mutationFn: async () => (await api.post<Catalog>('/organizations', {
      account_id: Number(organizationAccountId),
      code: organizationDraft.code.trim(),
      name: organizationDraft.name.trim(),
    })).data,
    onSuccess: (organization) => {
      queryClient.setQueryData<Catalog[]>(['organizations', 'client-create', organizationAccountId], (items) =>
        [...(items ?? []).filter((item) => item.id !== organization.id), organization])
      setOrganizationId(String(organization.id))
      setShowOrganizationForm(false)
      setOrganizationDraft({ code: '', name: '' })
      void queryClient.invalidateQueries({ queryKey: ['organizations'] })
      void queryClient.invalidateQueries({ queryKey: ['project-options'] })
    },
  })
  const [projectClientOpen, setProjectClientOpen] = useState(false)
  const projectClientOptions = useQuery({
    queryKey: ['project-client-organizations'],
    queryFn: async () => (await api.get<{ organizations: { id: number; name: string }[] }>('/projects/options')).data.organizations,
    enabled: projectClientOpen,
  })
  const createProjectClient = useMutation({
    mutationFn: (form: FormData) => api.post('/clients', {
      name: String(form.get('name') ?? '').trim(),
      organization_id: Number(form.get('organization_id')),
      status_id: Number(form.get('status_id')),
    }),
    onSuccess: async () => {
      setProjectClientOpen(false)
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ['clients'] }),
        queryClient.invalidateQueries({ queryKey: ['clients-page'] }),
        queryClient.invalidateQueries({ queryKey: ['project-options'] }),
      ])
    },
  })
  const [countryOpen, setCountryOpen] = useState(false)
  const [cityOpen,setCityOpen]=useState(false)
  const [deleteError, setDeleteError] = useState('')
  const [accesses, setAccesses] = useState<AccessDraft[]>([])
  const [selectedCountry, setSelectedCountry] = useState<Country | null>(null)
  const [selectedCity,setSelectedCity]=useState<City|null>(null)
  const [createContract, setCreateContract] = useState(true)
  const [selectedTemplateId, setSelectedTemplateId] = useState('')
  const [contractClient, setContractClient] = useState<Client | null>(null)
  const [ownerDepartmentId, setOwnerDepartmentId] = useState('')
  const [checklistEngineerId, setChecklistEngineerId] = useState('')
  const canAssignChecklist = hasPermission('service_checklist.schedule.manage') || hasPermission('service_checklist.reassign')
  const checklistEngineers = useQuery({ queryKey: ['service-checklist-assignees'], queryFn: async () => (await api.get<Array<{id:number;full_name:string}>>('/service-checklists/assignees')).data, enabled: dialogOpen && canAssignChecklist })
  const [sharedDepartments, setSharedDepartments] = useState<Department[]>([])
  const [parentClient, setParentClient] = useState<Client | null>(null)
  const [parentClientSearch, setParentClientSearch] = useState('')
  const clientQueryParams = {
    search: search || undefined, account_status: accountStatus, active_only: false,
    status_id: clientStatusId || undefined, country_id: countryId || undefined, city_id: cityId || undefined,
    contract_status: contractStatus || undefined, no_activity_from: activityFrom || undefined, no_activity_to: activityTo || undefined,
    missing_region: cleanupFilter === 'MISSING_REGION' || cleanupFilter === 'MISSING_BOTH' || undefined,
    missing_access: cleanupFilter === 'MISSING_ACCESS' || cleanupFilter === 'MISSING_BOTH' || undefined,
  }
  const clients = useQuery({
    enabled: validActivityPeriod,
    queryKey: ['clients-page', clientQueryParams, sortBy, sortDirection, language, page],
    queryFn: async () =>
      (await api.get<ClientPage>('/clients/search-page', { params: { ...clientQueryParams, sort_by: sortBy, sort_direction: sortDirection, sort_language: language, limit: 20, offset: page * 20 } })).data,
  })
  const parentClients = useQuery({
    queryKey: ['clients', 'parent-options', parentClientSearch.trim()],
    queryFn: ({ signal }) => getAllOptionPages<Client>('/clients', signal, { search: parentClientSearch.trim() || undefined, active_only: false }),
    enabled: dialogOpen,
  })
  const statuses = useQuery({
    queryKey: ['client-statuses'],
    queryFn: async () => (await api.get<Catalog[]>('/client-statuses')).data,
  })
  const countries = useQuery({
    queryKey: ['countries'],
    queryFn: async () => (await api.get<Country[]>('/countries')).data,
  })
  const cities=useQuery({queryKey:['cities'],queryFn:async()=>(await api.get<City[]>('/cities')).data})
  const departments = useQuery({ queryKey: ['departments'], queryFn: async () => (await api.get<Department[]>('/departments', { params: { active_only: true } })).data })
  const canExportClients = hasPermission('report.export')
  const exportClients = useMutation({
    mutationFn: async (selectedOnly: boolean) => {
      const { data } = await api.post('/clients/export.xlsx', {
        filters: { ...currentFilters, account_status: accountStatus },
        client_ids: selectedOnly ? selectedClientIds : null,
      }, { responseType: 'blob' })
      const url = URL.createObjectURL(data)
      const link = document.createElement('a')
      link.href = url
      link.download = `Clients-${selectedOnly ? 'selected-' : ''}${serverDateInput()}.xlsx`
      link.click()
      window.setTimeout(() => URL.revokeObjectURL(url), 1_000)
    },
  })
  const contractTemplates = useQuery({ queryKey: ['contract-templates'], queryFn: async () => (await api.get<ContractTemplate[]>('/contract-templates', { params: { active_only: true } })).data, enabled: dialogOpen || Boolean(contractClient) })
  useEffect(() => { setSelectedClientIds([]) }, [accountStatus, cleanupFilter, clientStatusId, countryId, cityId, contractStatus, activityFrom, activityTo, search])
  useEffect(() => {
    if (!selectedTemplateId && contractTemplates.data?.length) {
      setSelectedTemplateId(String(contractTemplates.data.find(item => item.is_default)?.id ?? contractTemplates.data[0].id))
    }
  }, [contractTemplates.data, selectedTemplateId])
  const create = useMutation({
    mutationFn: async ({ onboarding, access, location }: { onboarding: Record<string, unknown>; access: AccessDraft[]; location: Record<string, unknown> | null }) => {
      const created = (await api.post<{ client_id: number; client_code: string; contract_id: number | null }>('/clients/onboard', onboarding)).data
      if (location) await api.post(`/clients/${created.client_id}/locations`, { ...location, code: `${created.client_code}-${String(location.city_code)}`.slice(0, 50), city_code: undefined })
      await Promise.all(access.map(item => api.post(`/clients/${created.client_id}/access`, {
        ...item,
        server_or_address: item.server_or_address.trim() || null,
        username: item.username.trim() || null,
        password: item.password || null,
        notes: item.notes.trim() || null,
        is_active: true,
      })))
      return created
    },
    onSuccess: async () => {
      setDialogOpen(false)
      setAccesses([])
      setOwnerDepartmentId('')
      setChecklistEngineerId('')
      setSharedDepartments([])
      setParentClient(null)
      setParentClientSearch('')
      await queryClient.invalidateQueries({ queryKey: ['clients'] })
      await queryClient.invalidateQueries({ queryKey: ['clients-page'] })
    },
  })
  const createCountry = useMutation({ mutationFn: async (payload: Record<string, unknown>) => (await api.post<Country>('/countries', payload)).data, onSuccess: async (country) => { const cityRows=(await api.get<City[]>('/cities',{params:{country_id:country.id}})).data;setCountryOpen(false);setSelectedCountry(country);setSelectedCity(cityRows[0]??null);await queryClient.invalidateQueries({ queryKey: ['countries'] });await queryClient.invalidateQueries({queryKey:['cities']});await queryClient.invalidateQueries({ queryKey: ['management-metadata'] }) } })
  const createCity=useMutation({mutationFn:async(payload:{name:string;name_ar:string})=>(await api.post<City>('/cities',{country_id:selectedCountry?.id,...payload,is_active:true})).data,onSuccess:async city=>{setCityOpen(false);setSelectedCity(city);await queryClient.invalidateQueries({queryKey:['cities']})}})
  const remove = useMutation({
    mutationFn: async (client: Client) => api.delete(`/clients/${client.id}`),
    onSuccess: async () => { setDeleteError(''); await queryClient.invalidateQueries({ queryKey: ['clients'] }); await queryClient.invalidateQueries({ queryKey: ['clients-page'] }) },
    onError: () => setDeleteError(t('clients.deleteFailed')),
  })
  const createExistingContract = useMutation({
    mutationFn: async (payload: { clientId: number; body: Record<string, unknown> }) => (await api.post(`/clients/${payload.clientId}/contracts/from-template`, payload.body)).data,
    onSuccess: async () => { setContractClient(null); await queryClient.invalidateQueries({ queryKey: ['contracts'] }) },
  })
  const assignCountry = useMutation({
    mutationFn: async () => (await api.post<{ updated_count: number }>('/clients/bulk-assign-country', { client_ids: selectedClientIds, country_id: bulkCountry?.id })).data,
    onSuccess: async () => { setSelectedClientIds([]); setBulkCountry(null); await queryClient.invalidateQueries({ queryKey: ['clients-page'] }) },
  })

  function confirmDelete(client: Client) {
    const warning = t('clients.deleteConfirm', { code: client.code, name: client.name })
    if (window.confirm(warning)) remove.mutate(client)
  }

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (create.isPending || createOrganization.isPending) return
    const form = event.currentTarget
    const data = Object.fromEntries(new FormData(form))
    setClientStepError('')
    if (clientStep < clientReviewStep) {
      if (!validateClientStep(form, clientStep)) return
      const blocked =
        (clientStep === 0 && (!String(data.name ?? '').trim() || !Number(data.status_id))) ||
        (clientStep === 1 && (!Number(data.owner_department_id) || (organizationAccountId && !organizationId))) ||
        (clientStep === 3 && createContract && !contractTemplates.data?.some(item => item.id === Number(selectedTemplateId) && item.is_active)) ||
        (clientStep === 4 && accesses.some(item => !item.label.trim()))
      if (blocked) {
        setClientStepError(t('clients.wizard.required'))
        return
      }
      if (clientStep === clientReviewStep - 1) setClientReview(data)
      setClientStep(clientStep + 1)
      return
    }
    const client = {
      code: null,
      name: String(data.name).trim(),
      timezone: String(data.timezone).trim(),
      country_id: selectedCountry?.id ?? null,
      city_id:selectedCity?.id ?? null,
      country: selectedCountry?.name ?? null,
      zone: selectedCity?.name ?? null,
      email: String(data.email).trim() || null,
      phone_number: String(data.phone_number).trim() || null,
      address: String(data.address).trim() || null,
      status_id: Number(data.status_id),
      owner_department_id: Number(data.owner_department_id),
      ...(checklistEngineerId ? { checklist_engineer_user_id: Number(checklistEngineerId) } : {}),
      organization_id: organizationId ? Number(organizationId) : null,
      shared_department_ids: sharedDepartments.map(department => department.id).filter(id => id !== Number(data.owner_department_id)),
      parent_client_id: parentClient?.id ?? null,
      is_active: true,
    }
    const template = contractTemplates.data?.find(item => item.id === Number(selectedTemplateId))
    create.mutate({ onboarding: {
      client,
      contact: null,
      contract: createContract && template ? {
        template_id: template.id,
        expected_template_version: template.version,
        acceptance_date: String(data.acceptance_date),
        delivery_date: data.delivery_date || null,
        start_date: String(data.acceptance_date),
        duration_months: Number(data.duration_months || template.default_duration_months),
        name: String(data.name).trim(),
        idempotency_key: crypto.randomUUID(),
        change_overrides: {},
      } : null,
      source: new URLSearchParams(window.location.search).get('source') === 'DELIVERY_PROJECT' ? 'DELIVERY_PROJECT' : 'CLIENT_SETUP',
    }, location: selectedCountry && selectedCity ? {
      country_id: selectedCountry.id,
      city_code: selectedCity.code,
      name: selectedCity.name,
      zone: selectedCity.name,
      address: String(data.address).trim() || null,
      timezone: String(data.timezone).trim() || null,
      is_active: true,
    } : null, access: accesses.filter(item => item.label.trim()) })
  }
  function submitCountry(event: FormEvent<HTMLFormElement>) { event.preventDefault(); const data=Object.fromEntries(new FormData(event.currentTarget)); createCountry.mutate({name:String(data.name).trim(),name_ar:String(data.name_ar).trim(),city_name:String(data.city_name).trim(),city_name_ar:String(data.city_name_ar).trim(),default_timezone:String(data.default_timezone).trim()||null,is_active:true}) }
  function submitCity(event:FormEvent<HTMLFormElement>){event.preventDefault();const data=Object.fromEntries(new FormData(event.currentTarget));createCity.mutate({name:String(data.name).trim(),name_ar:String(data.name_ar).trim()})}

  const createError = (() => {
    if (!create.error || !axios.isAxiosError(create.error)) return null
    const body = create.error.response?.data as {
      error?: { message?: string; details?: { fields?: Array<{ msg?: string }> } }
    } | undefined
    return body?.error?.details?.fields?.[0]?.msg ?? body?.error?.message ?? t('clients.saveFailed')
  })()
  const currentPageIds = clients.data?.items.map(item => item.id) ?? []
  const selectedOnPage = currentPageIds.filter(id => selectedClientIds.includes(id)).length
  const allCurrentPageSelected = currentPageIds.length > 0 && selectedOnPage === currentPageIds.length
  const selectionSpansPages = selectedClientIds.length > selectedOnPage

  return (
    <Box sx={{ maxWidth: '100%', minWidth: 0 }}>
      <Paper sx={{ p: { xs: 2, md: 3 }, mb: 2, overflow: 'hidden', border: 1, borderColor: 'divider', background: 'linear-gradient(135deg, rgba(25,118,210,.10), rgba(0,150,136,.06) 55%, background.paper 100%)' }}>
      <Stack direction={{ xs: 'column', md: 'row' }} spacing={2} alignItems={{ xs: 'stretch', md: 'center' }}>
        <Box sx={{ flexGrow: 1 }}>
          <Stack direction="row" alignItems="center" gap={1} flexWrap="wrap">
            <Business color="primary" />
            <Typography variant="h4" fontWeight={900}>{t('clients.title')}</Typography>
            <Chip size="small" color="primary" variant="outlined" label={t('clients.resultCount', { count: clients.data?.total ?? 0 })} />
          </Stack>
          <Typography color="text.secondary">{t('clients.subtitle')}</Typography>
        </Box>
        {(canManageClients || canCreateProjectClient || canExportClients) && (
          <Stack direction={{ xs: 'column', sm: 'row' }} gap={1}>
            {canExportClients && <Button variant="outlined" startIcon={<Download />}
              disabled={!validActivityPeriod || !clients.data?.total || exportClients.isPending}
              onClick={() => exportClients.mutate(false)}>{t('clients.exportClients')}</Button>}
            {canManageClients && <Button variant="outlined" onClick={() => setCountryOpen(true)}>{t('clients.countryMaster')}</Button>}
            {(canManageClients || canCreateProjectClient) && <Button variant="contained" startIcon={<Add />} onClick={() => {
              if (canManageClients) {
                setOrganizationAccountId('')
                setOrganizationId('')
                setShowOrganizationForm(false)
                setOrganizationDraft({ code: '', name: '' })
                createOrganization.reset()
                setParentClient(null)
                setParentClientSearch('')
                setClientStep(0)
                setClientStepError('')
                setClientReview({})
                setSelectedCountry(null)
                setSelectedCity(null)
                setAccesses([])
                setCreateContract(true)
                create.reset()
                setDialogOpen(true)
              }
              else { createProjectClient.reset(); setProjectClientOpen(true) }
            }}>{t('clients.addClient')}</Button>}
          </Stack>
        )}
      </Stack>
      </Paper>

      <InactiveClientsKpi />
      <Paper variant="outlined" sx={{ p: 1.5, mb: 2, borderRadius: 3 }}>
        <Stack direction="row" spacing={1} alignItems="center">
          <TextField
            size="small"
            label={t('clients.search')}
            value={search}
            onChange={(event) => updateClientFilters({ search: event.target.value })}
            slotProps={{ input: { startAdornment: <Search sx={{ mr: 1 }} /> }, htmlInput: { maxLength: 100 } }}
            fullWidth
          />
          <Button variant="outlined" startIcon={<FilterAlt />} onClick={() => setFiltersOpen(true)} sx={{ flexShrink: 0 }}>
            {t('clients.filters')}{filterCount > 0 && ` (${filterCount})`}
          </Button>
          <IconButton disabled={!validActivityPeriod} onClick={() => clients.refetch()} aria-label={t('clients.refresh')}>
            <Refresh />
          </IconButton>
        </Stack>
        {!validActivityPeriod && <Alert severity="warning" sx={{ mt: 1 }}>{t('clients.noActivity.invalid')}</Alert>}
      </Paper>

      <Drawer anchor="right" open={filtersOpen} onClose={() => setFiltersOpen(false)}
        slotProps={{ paper: { role: 'dialog', 'aria-labelledby': 'client-filters-heading', sx: { width: 'min(420px, 100vw)', p: 2.5 } } }}>
        <Stack spacing={2}>
          <Stack direction="row" alignItems="center" justifyContent="space-between" gap={1}>
            <Typography id="client-filters-heading" variant="h6" sx={{ mr: 'auto' }}>{t('clients.filters')}</Typography>
            <Button size="small" onClick={() => applySavedView()}>{t('clients.resetFilters')}</Button>
            <Button size="small" onClick={() => setFiltersOpen(false)}>{t('clients.viewDone')}</Button>
          </Stack>
          <TextField select size="small" label={t('clients.country')} value={countryId}
            onChange={event => updateClientFilters({ country_id: event.target.value, city_id: '' })}>
            <MenuItem value="">{t('clients.allCountries')}</MenuItem>
            {countries.data?.map(item => <MenuItem key={item.id} value={item.id}>{getLocalizedName(item, language)}</MenuItem>)}
          </TextField>
          <TextField select size="small" label={t('clients.filterCity')} value={cityId}
            onChange={event => updateClientFilters({ city_id: event.target.value })}>
            <MenuItem value="">{t('clients.allCities')}</MenuItem>
            {cities.data?.filter(city => !countryId || String(city.country_id) === countryId)
              .map(city => <MenuItem key={city.id} value={city.id}>{getLocalizedName(city, language)}</MenuItem>)}
          </TextField>
          <TextField select size="small" label={t('clients.accountStatus')} value={accountStatus} onChange={(event) => updateClientFilters({ account_status: event.target.value === 'ACTIVE' ? '' : event.target.value })} fullWidth>
            <MenuItem value="ACTIVE">{t('clients.active')}</MenuItem>
            <MenuItem value="INACTIVE">{t('clients.inactive')}</MenuItem>
            <MenuItem value="ALL">{t('clients.allAccounts')}</MenuItem>
          </TextField>
          <TextField select size="small" label={t('clients.clientStatus')} value={clientStatusId} onChange={(event) => updateClientFilters({ status_id: event.target.value })} fullWidth>
            <MenuItem value="">{t('clients.allStatuses')}</MenuItem>
            {statuses.data?.map((status) => <MenuItem key={status.id} value={status.id}>{getLocalizedName(status, language)}</MenuItem>)}
          </TextField>
          <TextField select size="small" label={t('clients.contractStatus')} value={contractStatus} onChange={(event) => updateClientFilters({ contract_status: event.target.value })} fullWidth>
            <MenuItem value="">{t('clients.allContractStatuses')}</MenuItem>
            <MenuItem value="ACTIVE">{t('clients.activeContracts')}</MenuItem>
            <MenuItem value="EXPIRING_SOON">{t('clients.expiringContracts')}</MenuItem>
            <MenuItem value="EXPIRED">{t('clients.expiredContracts')}</MenuItem>
            <MenuItem value="NONE">{t('clients.noContracts')}</MenuItem>
          </TextField>
          <TextField select size="small" label={t('clients.profileCleanup')} value={cleanupFilter} onChange={(event) => updateClientFilters({ cleanup: event.target.value === 'ALL' ? '' : event.target.value })} fullWidth>
            <MenuItem value="ALL">{t('clients.allProfiles')}</MenuItem>
            <MenuItem value="MISSING_BOTH">{t('clients.missingBoth')}</MenuItem>
            <MenuItem value="MISSING_REGION">{t('clients.missingRegion')}</MenuItem>
            <MenuItem value="MISSING_ACCESS">{t('clients.missingAccess')}</MenuItem>
          </TextField>
          <Stack spacing={1.5}>
            <FormControlLabel label={t('clients.noActivity.label')} control={<Checkbox checked={noActivity}
              onChange={(_, checked) => {
                const firstDay = new Date(`${today}T00:00:00Z`);
                firstDay.setUTCDate(firstDay.getUTCDate() - 29);
                updateClientFilters({ no_activity_from: checked ? firstDay.toISOString().slice(0, 10) : '', no_activity_to: checked ? today : '' });
              }} />} />
            {noActivity && <>
              <TextField size="small" type="date" label={t('clients.noActivity.from')} value={activityFrom ?? ''}
                onChange={event => updateClientFilters({ no_activity_from: event.target.value }, true)}
                slotProps={{ inputLabel: { shrink: true }, htmlInput: { min: '1900-01-01', max: activityTo || today } }} />
              <TextField size="small" type="date" label={t('clients.noActivity.to')} value={activityTo ?? ''}
                onChange={event => updateClientFilters({ no_activity_to: event.target.value }, true)}
                slotProps={{ inputLabel: { shrink: true }, htmlInput: { min: activityFrom || '1900-01-01', max: today } }} />
            </>}
          </Stack>
          {noActivity && <Typography variant="caption" color="text.secondary">{t('clients.noActivity.help')}</Typography>}
          {!validActivityPeriod && <Alert severity="warning" sx={{ mt: 1 }}>{t('clients.noActivity.invalid')}</Alert>}

          <Stack direction="row" alignItems="center" justifyContent="space-between" gap={1}>
            <Typography variant="subtitle1" fontWeight={800}>{t('clients.savedViews')}</Typography>
            <Button size="small" startIcon={<Add />} disabled={!validActivityPeriod}
              onClick={() => { saveView.reset(); setViewEditor({ name: '', useCurrent: true }) }}>
              {t('clients.saveView')}
            </Button>
          </Stack>
          {savedViews.isPending && <CircularProgress size={22} />}
          {savedViews.isError && <Alert severity="error">{t('clients.viewLoadError')}</Alert>}
          {savedViews.data?.length === 0 && <Typography color="text.secondary">{t('clients.noSavedViews')}</Typography>}
          {savedViews.data?.map(view => <Stack key={view.id} direction="row" alignItems="center" gap={1}>
            <Button onClick={() => applySavedView(view)} sx={{ justifyContent: 'flex-start', overflowWrap: 'anywhere', flexGrow: 1, minWidth: 0 }}>{view.name}</Button>
            <IconButton size="small" aria-label={t('clients.editSavedView', { name: view.name })}
              onClick={() => { saveView.reset(); setViewEditor({ view, name: view.name, useCurrent: false }) }}><Edit fontSize="small" /></IconButton>
            <IconButton size="small" aria-label={t('clients.deleteSavedView', { name: view.name })}
              onClick={() => { deleteView.reset(); setViewToDelete(view) }}><DeleteOutline fontSize="small" /></IconButton>
          </Stack>)}
        </Stack>
      </Drawer>

      <Dialog open={Boolean(viewEditor)} onClose={() => !saveView.isPending && setViewEditor(null)} fullWidth maxWidth="xs">
        {viewEditor && <Box component="form" onSubmit={event => { event.preventDefault(); saveView.mutate(viewEditor) }}>
          <DialogTitle>{t(viewEditor.view ? 'clients.editView' : 'clients.saveView')}</DialogTitle>
          <DialogContent>
            <TextField autoFocus required fullWidth margin="dense" label={t('clients.viewName')} value={viewEditor.name}
              slotProps={{ htmlInput: { maxLength: 100 } }}
              onChange={event => setViewEditor({ ...viewEditor, name: event.target.value })} />
            {viewEditor.view && <FormControlLabel label={t('clients.useCurrentFilters')} control={
              <Checkbox checked={viewEditor.useCurrent} disabled={!validActivityPeriod}
                onChange={(_, checked) => setViewEditor({ ...viewEditor, useCurrent: checked })} />
            } />}
            {saveView.isError && <Alert severity="error">{t('clients.viewSaveError')}</Alert>}
          </DialogContent>
          <DialogActions>
            <Button disabled={saveView.isPending} onClick={() => setViewEditor(null)}>{t('clients.viewCancel')}</Button>
            <Button type="submit" variant="contained" disabled={saveView.isPending || !viewEditor.name.trim() || (viewEditor.useCurrent && !validActivityPeriod)}>{t('clients.saveView')}</Button>
          </DialogActions>
        </Box>}
      </Dialog>

      <Dialog open={Boolean(viewToDelete)} onClose={() => !deleteView.isPending && setViewToDelete(null)} fullWidth maxWidth="xs">
        <DialogTitle>{t('clients.deleteSavedView', { name: viewToDelete?.name })}</DialogTitle>
        <DialogContent>
          <Typography>{t('clients.confirmDeleteView')}</Typography>
          {deleteView.isError && <Alert severity="error">{t('clients.viewDeleteError')}</Alert>}
        </DialogContent>
        <DialogActions>
          <Button disabled={deleteView.isPending} onClick={() => setViewToDelete(null)}>{t('clients.viewCancel')}</Button>
          <Button color="error" variant="contained" disabled={deleteView.isPending || !viewToDelete}
            onClick={() => viewToDelete && deleteView.mutate(viewToDelete.id)}>{t('clients.deleteView')}</Button>
        </DialogActions>
      </Dialog>

      {hasPermission('client.manage') && selectedClientIds.length > 0 && <Paper variant="outlined" sx={{ p: 1.5, mb: 2, position: 'sticky', top: 72, zIndex: 5, borderColor: 'primary.main', boxShadow: 3, bgcolor: 'background.paper' }}><Stack direction={{ xs: 'column', sm: 'row' }} spacing={1} alignItems={{ sm: 'center' }}>
        <Box sx={{ flexGrow: 1 }}><Typography fontWeight={900}>{t('clients.selectedCount', { count: selectedClientIds.length })}</Typography><Typography variant="caption" color="text.secondary">{selectionSpansPages ? t('clients.selectionAcrossPages', { pageCount: selectedOnPage }) : t('clients.selectionCurrentPage', { count: selectedOnPage })}</Typography></Box>
        <Autocomplete size="small" options={(countries.data ?? []).filter(item => item.is_active)} value={bulkCountry} onChange={(_, value) => setBulkCountry(value)} getOptionLabel={option => getLocalizedName(option, language)} renderInput={params => <TextField {...params} label={t('clients.assignCountry')} />} sx={{ minWidth: 240 }} />
        <Button variant="contained" disabled={!bulkCountry || assignCountry.isPending} onClick={() => assignCountry.mutate()}>{t('clients.applyCountry')}</Button>
        {canExportClients && <Button variant="outlined" startIcon={<Download />} disabled={exportClients.isPending}
          onClick={() => exportClients.mutate(true)}>{t('clients.exportSelected')}</Button>}
        <Button onClick={() => setSelectedClientIds([])}>{t('clients.clearSelection')}</Button>
      </Stack>{assignCountry.isError && <Alert severity="error" sx={{ mt: 1 }}>{t('clients.bulkCountryFailed')}</Alert>}</Paper>}

      {clients.isLoading && <CircularProgress aria-label={t('clients.loading')} />}
      {exportClients.isError && <Alert severity="error" sx={{ mb: 2 }}>{apiErrorMessage(exportClients.error, t('clients.exportFailed'))}</Alert>}
      {deleteError && <Alert severity="error" sx={{ mb: 2 }}>{deleteError}</Alert>}
      {clients.isError && <Alert severity="error">{t('clients.loadFailed')}</Alert>}
      {clients.data?.items.length === 0 && (
        <Box sx={{ textAlign: 'center', py: 8 }}>
          <Business sx={{ fontSize: 56, color: 'text.disabled' }} />
          <Typography variant="h6">{t('clients.noClients')}</Typography>
          <Typography color="text.secondary">{t('clients.emptyHint')}</Typography>
        </Box>
      )}
      {!!clients.data?.items.length && (
        <Paper variant="outlined" sx={{ overflow: 'hidden', borderRadius: 3 }}><TableContainer sx={{ width: '100%', overflowX: 'auto' }}><Table sx={{ minWidth: 900 }}>
          <TableHead>
            <TableRow>
              {hasPermission('client.manage') && <TableCell padding="checkbox"><Checkbox aria-label={t('clients.selectPage')} checked={allCurrentPageSelected} indeterminate={selectedOnPage > 0 && !allCurrentPageSelected} onChange={event => setSelectedClientIds(current => updateClientPageSelection(current, currentPageIds, event.target.checked))} /></TableCell>}
              {clientSortColumns.map(([key, label]) => (
                <TableCell key={key} sortDirection={sortBy === key ? sortDirection : false}>
                  <TableSortLabel
                    active={sortBy === key}
                    direction={sortBy === key ? sortDirection : 'asc'}
                    onClick={() => updateClientFilters({
                      sort_by: key,
                      sort_direction: sortBy === key && sortDirection === 'asc' ? 'desc' : 'asc',
                    })}
                  >
                    {t(label)}
                  </TableSortLabel>
                </TableCell>
              ))}
              <TableCell>{t('clients.actions')}</TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {clients.data.items.map((client) => (
              <TableRow hover key={client.id} selected={selectedClientIds.includes(client.id)} sx={{ '&:nth-of-type(even)': { bgcolor: 'action.hover' } }}>
                {hasPermission('client.manage') && <TableCell padding="checkbox"><Checkbox aria-label={t('clients.selectClient', { name: client.name })} checked={selectedClientIds.includes(client.id)} onChange={event => setSelectedClientIds(current => event.target.checked ? [...current, client.id] : current.filter(id => id !== client.id))} /></TableCell>}
                <TableCell><Chip size="small" variant="outlined" label={client.code} sx={{ fontFamily: 'monospace', fontWeight: 800 }} /></TableCell>
                <TableCell><Link component={RouterLink} to={`/clients/${client.id}/edit`} state={{clientsList:`${location.pathname}${location.search}`}} underline="hover" fontWeight={700}>{client.name}</Link></TableCell>
                <TableCell sx={{ whiteSpace: 'nowrap' }}>
                  {getLocalizedName(statuses.data?.find((status) => status.id === client.status_id), language) || '—'}
                </TableCell>
                <TableCell>{client.country || client.zone || <Chip size="small" color="warning" label={t('clients.missingRegion')} />}</TableCell>
                <TableCell><span dir="ltr" style={{unicodeBidi:'isolate'}}>{client.timezone}</span></TableCell>
                <TableCell><span dir="ltr" style={{unicodeBidi:'isolate'}}>{client.email ?? client.phone_number ?? '—'}</span></TableCell>
                <TableCell>
                  <Chip size="small" color={client.is_active ? 'success' : 'default'} label={client.is_active ? t('clients.active') : t('clients.inactive')} />
                </TableCell>
                <TableCell><Stack direction="row" flexWrap="wrap" gap={.25}>
                  {hasPermission('client.profile.view') && <IconButton component={RouterLink} to={`/clients/${client.id}/profile`} state={{clientsList:`${location.pathname}${location.search}`}} aria-label={t('clients.profileFor', { name: client.name })} title={t('clients.openProfile')} color="primary"><Assessment /></IconButton>}
                  {hasPermission('client_access.view') && <IconButton component={RouterLink} to={`/clients/${client.id}/edit`} state={{clientsList:`${location.pathname}${location.search}`}} aria-label={t('clients.accessFor', { name: client.name })} title={t('clients.clientAccess')} color="primary"><VpnKey /></IconButton>}
                  {hasPermission('contract.template.apply') && <IconButton onClick={() => setContractClient(client)} aria-label={t('clients.contractFor', { name: client.name })} title={t('clients.contractFromTemplate')}><NoteAdd /></IconButton>}
                  {hasPermission('client.manage') && <IconButton component={RouterLink} to={`/clients/${client.id}/edit`} state={{clientsList:`${location.pathname}${location.search}`}} aria-label={t('clients.editName', { name: client.name })} title={t('clients.editClient')}><Edit /></IconButton>}
                  {hasPermission('client.delete') && <IconButton color="error" disabled={remove.isPending} aria-label={t('clients.deleteName', { name: client.name })} title={t('clients.deleteClient')} onClick={() => confirmDelete(client)}><DeleteOutline /></IconButton>}
                </Stack></TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table></TableContainer>
        {clients.data && <TablePagination component="div" count={clients.data.total} page={page} onPageChange={(_, nextPage) => updateClientFilters({ page: nextPage ? String(nextPage + 1) : '' })} rowsPerPage={20} rowsPerPageOptions={[20]} labelRowsPerPage={t('clients.perPage')} sx={{ borderTop: 1, borderColor: 'divider', overflowX: 'auto', '.MuiTablePagination-toolbar': { px: { xs: 1, sm: 2 } } }} />}
        </Paper>
      )}

      <Dialog open={projectClientOpen} onClose={() => setProjectClientOpen(false)} fullWidth maxWidth="xs">
        <Box component="form" onSubmit={(event) => {
          event.preventDefault()
          createProjectClient.mutate(new FormData(event.currentTarget))
        }}>
          <DialogTitle>{t('clients.addClient')}</DialogTitle>
          <DialogContent>
            {(projectClientOptions.isError || createProjectClient.isError) && (
              <Alert severity="error">{apiErrorMessage(projectClientOptions.error ?? createProjectClient.error)}</Alert>
            )}
            <TextField name="name" label={t('clients.clientName')} required fullWidth margin="normal" />
            <TextField name="organization_id" label={t('clients.organization', { defaultValue: 'Organization' })} select required fullWidth margin="normal" defaultValue="">
              {projectClientOptions.data?.map((item) => <MenuItem key={item.id} value={item.id}>{item.name}</MenuItem>)}
            </TextField>
            <TextField name="status_id" label={t('clients.status')} select required fullWidth margin="normal" defaultValue="">
              {statuses.data?.map((item) => <MenuItem key={item.id} value={item.id}>{getLocalizedName(item, language)}</MenuItem>)}
            </TextField>
          </DialogContent>
          <DialogActions>
            <Button onClick={() => setProjectClientOpen(false)}>{t('clients.cancel')}</Button>
            <Button type="submit" variant="contained" disabled={createProjectClient.isPending || !projectClientOptions.data?.length}>{t('clients.addClient')}</Button>
          </DialogActions>
        </Box>
      </Dialog>
      <Dialog open={dialogOpen} onClose={create.isPending ? undefined : () => setDialogOpen(false)} fullWidth maxWidth="md">
        <Box component="form" onSubmit={submit} noValidate>
          <DialogTitle>{t('clients.addClient')}</DialogTitle>
          <DialogContent>
            <ClientWizardSteps step={clientStep} />
            {clientStepError && <Alert severity="error" sx={{ mb: 2 }}>{clientStepError}</Alert>}
            {create.isError && <Alert severity="error" sx={{ mb: 2 }}>{createError}</Alert>}
            <Box data-client-step="0" hidden={clientStep !== 0}>
            <Alert severity="info" sx={{ mt: 1 }}>{t('clients.codeAutomatic')}</Alert>
            <TextField name="name" label={t('clients.clientName')} required fullWidth margin="normal" />
            <TextField name="status_id" label={t('clients.status')} select required fullWidth margin="normal" defaultValue="">
              {statuses.data?.map((status) => <MenuItem key={status.id} value={status.id}>{getLocalizedName(status, language)}</MenuItem>)}
            </TextField>
            </Box>
            <Box data-client-step="1" hidden={clientStep !== 1}>
            <TextField select fullWidth margin="normal" label={t('clients.organizationAccount', { defaultValue: 'Account' })}
              disabled={createOrganization.isPending} value={organizationAccountId} onChange={(event) => {
                setOrganizationAccountId(event.target.value)
                setOrganizationId('')
                setOrganizationDraft({ code: '', name: '' })
                setShowOrganizationForm(false)
                createOrganization.reset()
              }}>
              <MenuItem value="">{t('clients.noAccount', { defaultValue: 'No account' })}</MenuItem>
              {organizationAccounts.data?.map((item) => <MenuItem key={item.id} value={String(item.id)}>{item.name} ({item.code})</MenuItem>)}
            </TextField>
            {organizationAccounts.isError && <Alert severity="error">{apiErrorMessage(organizationAccounts.error)}</Alert>}
            <TextField label={t('clients.organization', { defaultValue: 'Organization' })} select fullWidth margin="normal"
              disabled={!organizationAccountId || organizations.isLoading || createOrganization.isPending}
              required={Boolean(organizationAccountId)} value={organizationId} onChange={(event) => setOrganizationId(event.target.value)}>
              <MenuItem value="" disabled>{t('clients.selectOrganization', { defaultValue: 'Select an organization' })}</MenuItem>
              {organizations.data?.map((item) => <MenuItem key={item.id} value={String(item.id)}>{item.name} ({item.code})</MenuItem>)}
            </TextField>
            {organizations.isError && <Alert severity="error">{apiErrorMessage(organizations.error)}</Alert>}
            <Button type="button" disabled={!organizationAccountId || createOrganization.isPending}
              onClick={() => setShowOrganizationForm(!showOrganizationForm)}>
              {showOrganizationForm ? t('clients.cancel') : t('clients.createOrganization', { defaultValue: 'Create organization' })}
            </Button>
            {showOrganizationForm && <Stack spacing={1.5} sx={{ my: 1 }}>
              {createOrganization.isError && <Alert severity="error">{apiErrorMessage(createOrganization.error)}</Alert>}
              <TextField label={t('clients.organizationCode', { defaultValue: 'Organization code' })} value={organizationDraft.code}
                onChange={(event) => setOrganizationDraft({ ...organizationDraft, code: event.target.value })} />
              <TextField label={t('clients.organizationName', { defaultValue: 'Organization name' })} value={organizationDraft.name}
                onChange={(event) => setOrganizationDraft({ ...organizationDraft, name: event.target.value })} />
              <Button type="button" variant="outlined" disabled={createOrganization.isPending || !organizationAccountId ||
                !/^[A-Za-z0-9_-]{2,50}$/.test(organizationDraft.code.trim()) || organizationDraft.name.trim().length < 2 ||
                organizationDraft.name.trim().length > 200} onClick={() => createOrganization.mutate()}>
                {t('clients.saveOrganization', { defaultValue: 'Save and select organization' })}
              </Button>
            </Stack>}
            <TextField name="owner_department_id" label={t('clients.ownerDepartment')} select required fullWidth margin="normal" value={ownerDepartmentId} onChange={event => { setOwnerDepartmentId(event.target.value); setSharedDepartments(current => current.filter(department => department.id !== Number(event.target.value))) }}>
              {departments.data?.map(department => <MenuItem key={department.id} value={department.id}>{getLocalizedName(department, language)}</MenuItem>)}
            </TextField>
            {canAssignChecklist && <TextField select fullWidth margin="normal" label="Dedicated checklist engineer" value={checklistEngineerId} onChange={event => setChecklistEngineerId(event.target.value)} helperText="The maintenance checklist is created when a delivered active contract is linked.">
              <MenuItem value="">Unassigned</MenuItem>{checklistEngineers.data?.map(engineer => <MenuItem key={engineer.id} value={String(engineer.id)}>{engineer.full_name}</MenuItem>)}
            </TextField>}
            <MobileMultiAutocomplete options={(departments.data ?? []).filter(department => department.id !== Number(ownerDepartmentId))} value={sharedDepartments} onChange={(_, value) => setSharedDepartments(value)} getOptionLabel={department => getLocalizedName(department, language)} isOptionEqualToValue={(option, value) => option.id === value.id} renderInput={params => <TextField {...params} label={t('clients.sharedDepartments')} margin="normal" helperText={t('clients.sharedHint')} />} />
            <Autocomplete
              fullWidth
              options={parentClients.data ?? []}
              value={parentClient}
              onChange={(_, value) => setParentClient(value)}
              onInputChange={(_, value, reason) => {
                setParentClientSearch(reason === 'input' ? value : '')
              }}
              getOptionLabel={item => `${item.name} (${item.code})`}
              isOptionEqualToValue={(option, value) => option.id === value.id}
              filterOptions={options => options}
              loading={parentClients.isLoading}
              renderInput={params => <TextField {...params} label={t('clients.parentOptional')} margin="normal" helperText={t('clients.rootClient')} />}
            />
            </Box>
            <Box data-client-step="2" hidden={clientStep !== 2}>
            <TextField name="timezone" label={t('clients.timezone')} required fullWidth margin="normal" defaultValue="Africa/Cairo" inputProps={{dir:'ltr'}} />
            <Stack direction={{xs:'column',sm:'row'}} spacing={1}>
              <Autocomplete
                fullWidth
                options={countries.data ?? []}
                value={selectedCountry}
                onChange={(_, value) => {setSelectedCountry(value);setSelectedCity(null)}}
                getOptionLabel={(option) => `${getLocalizedName(option, language)} (${option.code})`}
                renderInput={(params) => <TextField {...params} label={t('clients.countryOptional')} margin="normal" />}
              />
              <Autocomplete fullWidth disabled={!selectedCountry} options={(cities.data??[]).filter(city=>city.country_id===selectedCountry?.id)} value={selectedCity} onChange={(_,value)=>setSelectedCity(value)} getOptionLabel={option=>getLocalizedName(option, language)} renderInput={params=><TextField {...params} label={t('clients.cityOptional')} margin="normal"/>}/>
            </Stack>
            <Button size="small" onClick={()=>setCountryOpen(true)}>{t('clients.missingLocation')}</Button>
            {selectedCountry&&<Button size="small" onClick={()=>setCityOpen(true)}>{t('clients.addCityTo', { country: getLocalizedName(selectedCountry, language) })}</Button>}
            <TextField name="email" label={t('clients.supportEmail')} type="email" fullWidth margin="normal" inputProps={{dir:'ltr'}} />
            <TextField name="phone_number" label={t('clients.phone')} fullWidth margin="normal" inputProps={{dir:'ltr'}} />
            <TextField name="address" label={t('clients.address')} fullWidth multiline rows={2} margin="normal" />
            </Box>
            <Box data-client-step="3" hidden={clientStep !== 3}>
            <Paper variant="outlined" sx={{ p: 2, mt: 2 }}>
              <FormControlLabel control={<Checkbox checked={createContract} onChange={event => setCreateContract(event.target.checked)} />} label={t('clients.createContract')} />
              {createContract && <>
                <TextField select required fullWidth margin="normal" label={t('clients.contractTemplate')} value={selectedTemplateId} onChange={event => setSelectedTemplateId(event.target.value)}>
                  {contractTemplates.data?.map(template => <MenuItem key={template.id} value={template.id}>{template.name}{template.is_default ? ` (${t('clients.default')})` : ''}</MenuItem>)}
                </TextField>
                <Stack direction={{ xs: 'column', sm: 'row' }} spacing={1}>
                  <TextField key={`acceptance-${selectedTemplateId}`} name="acceptance_date" type="date" required label={t('clients.acceptanceDate')} defaultValue={contractTemplates.data?.find(item => item.id === Number(selectedTemplateId))?.default_acceptance_date ?? serverDateInput()} slotProps={{ inputLabel: { shrink: true } }} fullWidth />
                  <TextField key={`delivery-${selectedTemplateId}`} name="delivery_date" type="date" label={t('clients.wizard.deliveryDate')} defaultValue={contractTemplates.data?.find(item => item.id === Number(selectedTemplateId))?.default_delivery_date ?? ''} slotProps={{ inputLabel: { shrink: true } }} fullWidth />
                  <TextField key={`duration-${selectedTemplateId}`} name="duration_months" type="number" required label={t('clients.durationMonths')} defaultValue={contractTemplates.data?.find(item => item.id === Number(selectedTemplateId))?.default_duration_months ?? 12} inputProps={{ min: 1, max: 120 }} fullWidth />
                </Stack>
                <Typography variant="body2" color="text.secondary" sx={{ mt: 1 }}>{t('clients.contractNameHint')}</Typography>
              </>}
            </Paper>
            </Box>
            <Box data-client-step="4" hidden={clientStep !== 4}>
            <Stack direction="row" alignItems="center" sx={{ mt: 2 }}>
              <Typography variant="h6" sx={{ flexGrow: 1 }}>{t('clients.accessCredentials')}</Typography>
              <Button startIcon={<Add />} onClick={() => setAccesses(current => [...current, blankAccess()])}>{t('clients.addAccess')}</Button>
            </Stack>
            <Typography variant="body2" color="text.secondary">{t('clients.accessHint')}</Typography>
            {accesses.map((access, index) => <Paper variant="outlined" sx={{ p: 2, mt: 2 }} key={index}>
              <Stack direction={{ xs: 'column', sm: 'row' }} spacing={1} alignItems={{ xs: 'stretch', sm: 'center' }}>
                <TextField select label={t('clients.accessType')} value={access.access_type} onChange={event => setAccesses(current => current.map((item, itemIndex) => itemIndex === index ? { ...item, access_type: event.target.value } : item))} sx={{ minWidth: 160 }}><MenuItem value="SERVER">{t('clients.server')}</MenuItem><MenuItem value="VPN">VPN</MenuItem><MenuItem value="ANYDESK">AnyDesk</MenuItem><MenuItem value="SYSTEM_ADMIN">{t('clients.systemAdmin')}</MenuItem><MenuItem value="OTHER">{t('clients.other')}</MenuItem></TextField>
                <TextField required label={t('clients.label')} value={access.label} onChange={event => setAccesses(current => current.map((item, itemIndex) => itemIndex === index ? { ...item, label: event.target.value } : item))} fullWidth />
                <IconButton aria-label={t('clients.removeAccess')} color="error" onClick={() => setAccesses(current => current.filter((_, itemIndex) => itemIndex !== index))}><DeleteOutline /></IconButton>
              </Stack>
              <Stack direction={{ xs: 'column', md: 'row' }} spacing={1} sx={{ mt: 1 }}><TextField label={t('clients.serverAddress')} value={access.server_or_address} onChange={event => setAccesses(current => current.map((item, itemIndex) => itemIndex === index ? { ...item, server_or_address: event.target.value } : item))} fullWidth /><TextField label={t('clients.username')} value={access.username} autoComplete="off" onChange={event => setAccesses(current => current.map((item, itemIndex) => itemIndex === index ? { ...item, username: event.target.value } : item))} fullWidth /></Stack>
              <TextField label={t('clients.password')} type="password" value={access.password} autoComplete="new-password" onChange={event => setAccesses(current => current.map((item, itemIndex) => itemIndex === index ? { ...item, password: event.target.value } : item))} fullWidth margin="normal" />
              <TextField label={t('clients.internalNotes')} value={access.notes} onChange={event => setAccesses(current => current.map((item, itemIndex) => itemIndex === index ? { ...item, notes: event.target.value } : item))} fullWidth multiline rows={2} />
            </Paper>)}
            </Box>
            {clientStep === clientReviewStep && <Stack spacing={1}>
              <Typography variant="h6">{String(clientReview.name ?? '')}</Typography>
              <Typography>{t('clients.status')} · {getLocalizedName(statuses.data?.find(item => item.id === Number(clientReview.status_id)), language)}</Typography>
              <Typography>{t('clients.ownerDepartment')} · {getLocalizedName(departments.data?.find(item => item.id === Number(ownerDepartmentId)), language)}</Typography>
              {canAssignChecklist && <Typography>Dedicated checklist engineer ? {checklistEngineers.data?.find(item => String(item.id) === checklistEngineerId)?.full_name ?? 'Unassigned'}</Typography>}
              {organizationId && <Typography>{t('clients.organization')} · {organizations.data?.find(item => item.id === Number(organizationId))?.name}</Typography>}
              {sharedDepartments.length > 0 && <Typography>{t('clients.sharedDepartments')} · {sharedDepartments.map(item => getLocalizedName(item, language)).join(', ')}</Typography>}
              {parentClient && <Typography>{t('clients.parentOptional')} · {parentClient.name}</Typography>}
              {[selectedCountry?.name, selectedCity?.name, clientReview.address].filter(Boolean).length > 0 &&
                <Typography>{[selectedCountry?.name, selectedCity?.name, clientReview.address].filter(Boolean).join(' · ')}</Typography>}
              {clientReview.email && <Typography>{t('clients.supportEmail')} · {String(clientReview.email)}</Typography>}
              {clientReview.phone_number && <Typography>{t('clients.phone')} · {String(clientReview.phone_number)}</Typography>}
              <Typography>{t('clients.timezone')} · {String(clientReview.timezone ?? '')}</Typography>
              <Typography>{createContract
                ? `${t('clients.contractTemplate')} · ${contractTemplates.data?.find(item => item.id === Number(selectedTemplateId))?.name ?? ''}`
                : t('clients.wizard.noContract')}</Typography>
              {createContract && <Typography>
                {t('clients.acceptanceDate')} · {String(clientReview.acceptance_date ?? '')} · {t('clients.durationMonths')} · {String(clientReview.duration_months ?? '')}
                {clientReview.delivery_date ? ` · ${t('clients.wizard.deliveryDate')} · ${clientReview.delivery_date}` : ''}
              </Typography>}
              <Typography>{t('clients.accessCredentials')} · {accesses.length}</Typography>
            </Stack>}
          </DialogContent>
          <DialogActions>
            <Button type="button" disabled={create.isPending} onClick={() => { setDialogOpen(false); setAccesses([]); setSelectedCountry(null); setOwnerDepartmentId(''); setChecklistEngineerId(''); setSharedDepartments([]); setParentClient(null); setParentClientSearch('') }}>{t('clients.cancel')}</Button>
            <Box flexGrow={1} />
            {clientStep > 0 && <Button type="button" disabled={create.isPending || createOrganization.isPending} onClick={() => { setClientStep(clientStep - 1); setClientStepError('') }}>{t('clients.wizard.back')}</Button>}
            <Button type="submit" variant="contained" disabled={create.isPending || createOrganization.isPending}>{t(clientStep === clientReviewStep ? 'clients.saveClient' : 'clients.wizard.next')}</Button>
          </DialogActions>
        </Box>
      </Dialog>
      <Dialog open={Boolean(contractClient)} onClose={() => setContractClient(null)} fullWidth maxWidth="sm">
        <Box component="form" onSubmit={event => {
          event.preventDefault()
          const data = Object.fromEntries(new FormData(event.currentTarget))
          const template = contractTemplates.data?.find(item => item.id === Number(data.template_id))
          if (!contractClient || !template) return
          createExistingContract.mutate({ clientId: contractClient.id, body: { template_id: template.id, expected_template_version: template.version, acceptance_date: data.acceptance_date, delivery_date: data.delivery_date || null, start_date: data.acceptance_date, duration_months: Number(data.duration_months), name: String(data.name).trim() || contractClient.name, change_overrides: {}, idempotency_key: crypto.randomUUID() } })
        }}>
          <DialogTitle>{t('clients.anotherContract', { name: contractClient?.name })}</DialogTitle>
          <DialogContent>
            {createExistingContract.isError && <Alert severity="error" sx={{ mb: 2 }}>{apiErrorMessage(createExistingContract.error, t('clients.contractFailed'))}</Alert>}
            <TextField name="template_id" select required fullWidth margin="normal" label={t('clients.contractTemplate')} value={selectedTemplateId} onChange={event => setSelectedTemplateId(event.target.value)}>
              {contractTemplates.data?.map(template => <MenuItem key={template.id} value={template.id}>{template.name}{template.is_default ? ` (${t('clients.default')})` : ''}</MenuItem>)}
            </TextField>
            <TextField name="name" label={t('clients.contractName')} fullWidth margin="normal" defaultValue={contractClient?.name ?? ''} />
            <Stack direction={{ xs: 'column', sm: 'row' }} spacing={1} sx={{ mt: 1 }}>
              <TextField key={`acceptance-${selectedTemplateId}`} name="acceptance_date" type="date" required label={t('clients.acceptanceDate')} defaultValue={contractTemplates.data?.find(item => item.id === Number(selectedTemplateId))?.default_acceptance_date ?? serverDateInput()} slotProps={{ inputLabel: { shrink: true } }} fullWidth />
              <TextField key={`delivery-${selectedTemplateId}`} name="delivery_date" type="date" label="Delivery date" defaultValue={contractTemplates.data?.find(item => item.id === Number(selectedTemplateId))?.default_delivery_date ?? ''} slotProps={{ inputLabel: { shrink: true } }} fullWidth />
                  <TextField key={`duration-${selectedTemplateId}`} name="duration_months" type="number" required label={t('clients.durationMonths')} defaultValue={contractTemplates.data?.find(item => item.id === Number(selectedTemplateId))?.default_duration_months ?? 12} inputProps={{ min: 1, max: 120 }} fullWidth />
            </Stack>
            <Alert severity="info" sx={{ mt: 2 }}>{t('clients.separateContract')}</Alert>
          </DialogContent>
          <DialogActions><Button onClick={() => setContractClient(null)}>{t('clients.cancel')}</Button><Button type="submit" variant="contained" disabled={createExistingContract.isPending}>{t('clients.createContractAction')}</Button></DialogActions>
        </Box>
      </Dialog>
      <Dialog open={countryOpen} onClose={()=>setCountryOpen(false)} fullWidth maxWidth="xs"><Box component="form" onSubmit={submitCountry}><DialogTitle>{t('clients.addCountryCity')}</DialogTitle><DialogContent>{createCountry.isError&&<Alert severity="error">{t('clients.locationExists')}</Alert>}<TextField required name="name" label={t('clients.countryNameEn')} fullWidth margin="normal" helperText={t('clients.countryCodeAutomatic')} inputProps={{dir:'ltr'}}/><TextField required name="name_ar" label={t('clients.countryNameAr')} fullWidth margin="normal" inputProps={{dir:'rtl'}}/><TextField required name="city_name" label={t('clients.cityNameEn')} fullWidth margin="normal" helperText={t('clients.cityExample')} inputProps={{dir:'ltr'}}/><TextField required name="city_name_ar" label={t('clients.cityNameAr')} fullWidth margin="normal" inputProps={{dir:'rtl'}}/><TextField name="default_timezone" label={t('clients.defaultTimezone')} fullWidth margin="normal" inputProps={{dir:'ltr'}}/></DialogContent><DialogActions><Button onClick={()=>setCountryOpen(false)}>{t('clients.cancel')}</Button><Button type="submit" variant="contained" disabled={createCountry.isPending}>{t('clients.saveSelect')}</Button></DialogActions></Box></Dialog>
      <Dialog open={cityOpen} onClose={()=>setCityOpen(false)} fullWidth maxWidth="xs"><Box component="form" onSubmit={submitCity}><DialogTitle>{t('clients.addCityTitle', { country: getLocalizedName(selectedCountry, language) })}</DialogTitle><DialogContent>{createCity.isError&&<Alert severity="error">{t('clients.cityExists')}</Alert>}<TextField required name="name" label={t('clients.cityNameEn')} fullWidth margin="normal" helperText={t('clients.cityCodeAutomatic')} inputProps={{dir:'ltr'}}/><TextField required name="name_ar" label={t('clients.cityNameAr')} fullWidth margin="normal" inputProps={{dir:'rtl'}}/></DialogContent><DialogActions><Button onClick={()=>setCityOpen(false)}>{t('clients.cancel')}</Button><Button type="submit" variant="contained" disabled={createCity.isPending||!selectedCountry}>{t('clients.saveSelect')}</Button></DialogActions></Box></Dialog>
    </Box>
  )
}
