import { Button, Paper, Stack, Typography } from "@mui/material";
import { Link } from "react-router-dom";
import { useAuth } from "../auth/AuthContext";
import { adminWorkspaceSections } from "../auth/adminWorkspaceAccess";

export function AdminWorkspacePage() {
  const { hasPermission } = useAuth();
  return (
    <Paper variant="outlined" sx={{ p: { xs: 2, md: 3 } }}>
      <Typography variant="h4" component="h1" fontWeight={800}>Administration</Typography>
      <Stack direction="row" flexWrap="wrap" gap={1.5} sx={{ mt: 2 }}>
        {adminWorkspaceSections.filter(({ permission }) => hasPermission(permission)).map(({ path, label }) => (
          <Button key={path} component={Link} to={path} variant="outlined">{label}</Button>
        ))}
      </Stack>
    </Paper>
  );
}
