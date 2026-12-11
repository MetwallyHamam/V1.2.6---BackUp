# New-ticket device alerts

Serve SupportHub over HTTPS for staff devices. Localhost can be used for browser testing. Install the backend dependencies from `backend/pyproject.toml` and deploy both the backend and the frontend, including the updated `sw.js`.

Set these environment variables on the IIS backend process:

- `WEB_PUSH_PUBLIC_KEY` is the base64url-encoded, uncompressed P-256 VAPID public key.
- `WEB_PUSH_PRIVATE_KEY` is the matching private key or the path to a protected PEM file readable by the backend identity.
- `WEB_PUSH_CONTACT` is a contact URI such as `mailto:helpdesk@example.com`.

Keep the key pair stable across restarts and deployments. Keep the private key out of source control and client-facing configuration. Enable the existing escalation scheduler and allow outbound HTTPS to the browser push providers. Alerts are delivered during scheduler cycles.

Staff can opt in from **Notifications → Enable ticket alerts**. On iPhone and iPad, first add SupportHub to the Home Screen and launch it from there. On a shared browser profile, use **Turn off ticket alerts** before handing the device to another user.

To verify delivery, enable alerts on a staff device, close the SupportHub tab, then create a test ticket for that employee from another session. If the ticket is unassigned, test with a member of its routed team or, when there is no team, its routed department. The notification opens the ticket and contains only its number.
