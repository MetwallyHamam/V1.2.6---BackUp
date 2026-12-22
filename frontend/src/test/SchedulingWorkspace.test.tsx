import { fireEvent, render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { beforeEach, expect, test, vi } from 'vitest'
import '../i18n/config'

const auth=vi.hoisted(()=>({permissions:new Set<string>()}))
vi.mock('../auth/AuthContext',()=>({useAuth:()=>({hasPermission:(permission:string)=>auth.permissions.has(permission)})}))
vi.mock('../pages/ShiftDutyOverview',()=>({ShiftDutyOverview:()=> <div>On-duty coverage content</div>}))
vi.mock('../pages/ShiftTypesPanel',()=>({ShiftTypesPanel:()=> <div>Shift type content</div>}))
vi.mock('../pages/ShiftsPage',()=>({ShiftsPage:()=> <div>Unified calendar content</div>}))
vi.mock('../pages/InternalOperationsPage',()=>({InternalOperationsPage:()=> <div>Internal operation content</div>}))
vi.mock('../pages/VisitOperationsPage',()=>({VisitOperationsPage:()=> <div>Field visit content</div>}))

import { OperationsWorkspacePage } from '../pages/OperationsWorkspacePage'

beforeEach(()=>{auth.permissions=new Set(['shift.view','shift.manage','shift.create','internal_operation.view','internal_operation.manage','visit.entitlement.view'])})

test('organizes on-duty coverage, shift management and visit management',()=>{
  render(<MemoryRouter initialEntries={['/internal-operations']}><OperationsWorkspacePage/></MemoryRouter>)
  expect(screen.getByText('On-duty coverage content')).toBeInTheDocument()
  expect(screen.queryByRole('tab',{name:'Coverage and activity'})).not.toBeInTheDocument()
  expect(screen.queryByRole('tab',{name:/reports/i})).not.toBeInTheDocument()
  for(const label of ['Overview','Shift Management','Visits Management','Setup'])expect(screen.getByRole('tab',{name:label})).toBeInTheDocument()
  fireEvent.click(screen.getByRole('tab',{name:'Shift Management'}))
  expect(screen.getByText('Unified calendar content')).toBeInTheDocument()
  expect(screen.queryByRole('tab',{name:/shift types/i})).not.toBeInTheDocument()
  expect(screen.queryByRole('tab',{name:'Workload'})).not.toBeInTheDocument()
  fireEvent.click(screen.getByRole('tab',{name:'Setup'}))
  expect(screen.getByText('Shift type content')).toBeInTheDocument()
  expect(screen.queryByRole('tab',{name:/recipes/i})).not.toBeInTheDocument()
  fireEvent.click(screen.getByRole('tab',{name:'Visits Management'}))
  expect(screen.getByText('Field visit content')).toBeInTheDocument()
  fireEvent.click(screen.getByRole('tab',{name:'Overview'}))
  fireEvent.click(screen.getByRole('tab',{name:'Internal operations'}))
  expect(screen.getByText('Internal operation content')).toBeInTheDocument()
  expect(screen.getByLabelText('Quick scheduling actions')).toBeInTheDocument()
})

test('shows internal operations directly without management permissions',()=>{
  auth.permissions=new Set(['internal_operation.view'])
  render(<MemoryRouter initialEntries={['/internal-operations']}><OperationsWorkspacePage/></MemoryRouter>)
  expect(screen.queryByRole('tab',{name:'Workload'})).not.toBeInTheDocument()
  expect(screen.queryByRole('tab',{name:'Setup'})).not.toBeInTheDocument()
  expect(screen.queryByRole('tab',{name:'Shift Management'})).not.toBeInTheDocument()
  expect(screen.getByText('Internal operation content')).toBeInTheDocument()
})
