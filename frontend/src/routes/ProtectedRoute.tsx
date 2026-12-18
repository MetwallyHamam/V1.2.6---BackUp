import { Navigate, Outlet, useLocation } from 'react-router-dom'
import { Box, CircularProgress, Stack, Typography } from '@mui/material'
import { useAuth } from '../auth/AuthContext'
import { deliveryWorkspaceLanding, implementationEntryPath, implementationLoginPath, implementationPasswordPath, isAllowedDeliveryRoute, isImplementationEntryRoute, preferredWorkspace } from '../auth/projectWorkspaceAccess'
import { adminWorkspacePath, adminWorkspacePermission, isAdminWorkspaceRoute } from '../auth/adminWorkspaceAccess'
import { configuredCallCenterLanding, isLegacyAssistantPath, isSupportAssistantAppPath, isSupportAssistantWindow, supportAssistantAppPath } from '../auth/supportAssistantApp'

export function ProtectedRoute() {
  const { user, hasPermission, initializing, reconnecting } = useAuth()
  const location = useLocation()
  if (initializing) return <Box sx={{minHeight:'70vh',display:'grid',placeItems:'center'}}><Stack alignItems="center" gap={2}><CircularProgress aria-label="Restoring session"/><Typography>{reconnecting?'Connection interrupted. Retrying without signing you out…':'Restoring your session…'}</Typography></Stack></Box>
  if (isSupportAssistantWindow(window.name) && (["/", "/home"].includes(location.pathname) || isLegacyAssistantPath(location.pathname))) {
    return <Navigate to={`${supportAssistantAppPath}${location.search}${location.hash}`} replace />
  }
  const assistant = isSupportAssistantAppPath(location.pathname)
  const implementation = isImplementationEntryRoute(location.pathname)
  const loginPath = assistant ? `${supportAssistantAppPath}/login` : implementation ? implementationLoginPath : '/login'
  const passwordPath = assistant ? `${supportAssistantAppPath}/change-password` : implementation ? implementationPasswordPath : '/change-password'
  if (!user) return <Navigate to={loginPath} replace state={{ from: location }} />
  if (user.require_password_change) {
    if (location.pathname === passwordPath) return <Outlet />
    return <Navigate to={passwordPath} replace state={location.state} />
  }
  if (location.pathname === passwordPath) {
    const defaultDestination = assistant ? supportAssistantAppPath
      : user.user_type === 'CLIENT_PORTAL' ? '/portal'
        : implementation ? implementationEntryPath : '/'
    const configured = implementation || assistant ? null : configuredCallCenterLanding({
      ...user,
      permissions: ['support_assistant.call_center.access', 'ticket.create'].filter(hasPermission),
    }, assistant)
    return <Navigate to={configured ?? defaultDestination} replace />
  }
  const landing = deliveryWorkspaceLanding(user.user_type, hasPermission)
  if (assistant) {
    const unauthorizedPath = `${supportAssistantAppPath}/unauthorized`
    if (location.pathname === unauthorizedPath) return <Outlet />
    if (user.user_type !== 'EMPLOYEE' || hasPermission(adminWorkspacePermission) || landing) {
      return <Navigate to={unauthorizedPath} replace />
    }
  }
  if (user.user_type === 'EMPLOYEE' && hasPermission(adminWorkspacePermission)) {
    return isAdminWorkspaceRoute(location.pathname, hasPermission)
      ? <Outlet />
      : <Navigate to={adminWorkspacePath} replace />
  }
  if (location.pathname === implementationEntryPath) return <Outlet />
  if (user.user_type === 'EMPLOYEE' && ['/', '/home'].includes(location.pathname)) {
    const preferred = preferredWorkspace(user.id, hasPermission)
    if (preferred) return <Navigate to={preferred.path} replace />
  }
  if (landing && !isAllowedDeliveryRoute(location.pathname, hasPermission)) {
    return <Navigate to={landing} replace />
  }
  return <Outlet />
}
