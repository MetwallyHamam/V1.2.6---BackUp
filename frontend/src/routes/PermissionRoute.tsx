import { Navigate, Outlet, useLocation, useOutletContext } from 'react-router-dom'
import { useAuth } from '../auth/AuthContext'
import { isSupportAssistantAppPath, supportAssistantAppPath } from '../auth/supportAssistantApp'

export function PermissionRoute({ anyOf }: { anyOf: string[] }) {
  const { hasPermission } = useAuth()
  const location = useLocation()
  const context = useOutletContext()
  if (!anyOf.some(hasPermission)) {
    const path = isSupportAssistantAppPath(location.pathname) ? `${supportAssistantAppPath}/unauthorized` : '/unauthorized'
    return <Navigate to={`${path}?return=${encodeURIComponent(`${location.pathname}${location.search}`)}`} replace state={{ from: location }} />
  }
  return <Outlet context={context} />
}
