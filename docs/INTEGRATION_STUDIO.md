# MIHUB Integration Studio

Open **Management > System Operations > Third-party integrations > Integration Studio** using an account with configuration management access.

## Connect an external system

Create a separate connector for each external application. Select the service account, optional client restriction and allowed operations. Copy the generated API key once and store it securely in the external application. Rotate or revoke keys from the Studio. The service account must remain active and retain the corresponding MIHUB permissions. A client-restricted connector cannot create clients.

## API reference

Production base after deployment: `https://millensysonline.com/MILLENSYS/MIHUB/backend/api/v1/integrations/sync`.

Interactive Swagger UI is available at `/docs` relative to this base. The downloadable OpenAPI specification is at `/openapi.json`. Use **Authorize** in Swagger and provide the connector key. The Studio also generates copyable cURL examples.

| Method | Path | Purpose |
|---|---|---|
| POST | `/clients` | Create a client |
| PATCH | `/clients` | Update a linked client |
| POST | `/tickets` | Create a ticket |
| PATCH | `/tickets` | Update a linked ticket |
| GET | `/clients/{external_id}` | Read client information and status |
| GET | `/tickets/{external_id}` | Read ticket information and current version |
| POST | `/mapped/{operation}` | Receive JSON using a configured field mapping |

All data endpoints require `X-API-Key`. Send JSON with `Content-Type: application/json`. Each write carries a unique `event_id`, a stable external record ID and a `data` object. Replaying the same event and payload returns the original result with `duplicate: true`. Reusing an event ID with changed data returns HTTP 409. A connector's record links are isolated from other connectors. Link existing MIHUB records in the Studio before updating them.

### Create a client

```json
{"event_id":"crm-event-101","external_id":"CRM-001","data":{"name":"Example Clinic","status_code":"ACTIVE","email":"support@example.com"}}
```

### Update a client

```json
{"event_id":"crm-event-102","external_id":"CRM-001","data":{"name":"Example Medical Center","phone_number":"01234567890","is_active":true}}
```

Use valid MIHUB client status codes. Supported fields include name, status_code, is_active, phone_number, email, address, country, zone, timezone and notes. Creation also supports code. Omit fields you do not intend to change.

### Create a ticket

```json
{"event_id":"desk-event-201","external_id":"DESK-050","data":{"client_external_id":"CRM-001","subject":"Application performance issue","description":"The application takes too long to load records.","impact":"MEDIUM","urgency":"MEDIUM"}}
```

Provide either client_external_id or client_id. Optional fields include ticket_type_code, product_id, service_id, requester_contact_id, priority and entitlement approval information. Standard MIHUB ticket workflow, entitlement and SLA rules apply.

### Update a ticket

```json
{"event_id":"desk-event-202","external_id":"DESK-050","data":{"version":1,"reason":"External service desk update","subject":"Application performance investigation"}}
```

Read the current version using GET before updating. Supported changes include subject, description, priority, impact, urgency and status_code. Transitions may require resolution evidence, root cause or SLA reevaluation justification. Workflow checks and optimistic concurrency still apply.

## Custom inbound payloads

Configure mappings per operation in the Studio. For an external payload such as `{"event":"123","customer":{"id":"C-21","fullName":"Example Clinic"}}`, map `event_id` to `event`, `external_id` to `customer.id`, and `data.name` to `customer.fullName`. Preview the normalized JSON, save the mapping and send the external payload to `/mapped/client.create`. Use the corresponding operation for each update or ticket event. Mapped push requests require stable event IDs from the source.

## Outbound requests and pull synchronization

A server administrator registers approved HTTPS targets with the `INTEGRATION_PULL_TARGETS_JSON` environment setting. Example value:

```json
{"crm-clients":{"url":"https://crm.example.com/api/customers","method":"GET","headers":{"Authorization":"Bearer REPLACE_WITH_EXTERNAL_SECRET"}},"crm-update":{"url":"https://crm.example.com/api/customers","method":"PATCH","headers":{"Authorization":"Bearer REPLACE_WITH_EXTERNAL_SECRET"}}}
```

Keep actual credentials in protected server configuration. Target headers are not exposed to the browser. Targets support GET, POST, PATCH and PUT. The server validates and pins the destination address, verifies TLS and rejects redirects. Private network destinations require explicitly configured `allow_private: true`; loopback and link-local addresses are denied.

In **Requests**, choose the approved endpoint, enter query parameters and a JSON body where applicable, and send the request manually. For a GET response, choose a connector and operation, specify the nested response items path (for example `data.items`) or leave it empty for a root object or array. Preview and then run synchronization. Each request accepts up to 100 records; use the external API's pagination parameters for further batches. Automatic client upsert requires enabled client.create and client.update operations and both field mappings. Repeated snapshots are deduplicated. Pulls are initiated manually in this release; external systems can push events automatically when changes occur.

## Troubleshooting and deployment

- HTTP 401 means the key is missing, invalid or revoked.
- HTTP 403 means the operation or service account lacks access.
- HTTP 404 means the external record has not been linked or is inaccessible.
- HTTP 409 indicates an event, record or version conflict.
- HTTP 422 indicates invalid fields, mappings or request configuration.
- Review accepted events in the Studio history and use the per-record results to diagnose a pull batch.

Deploy the backend and frontend and apply Alembic revision `0321_integration_sync` before using this feature. Register real external endpoints separately. Swagger UI assets are self-hosted, using Swagger UI dist 5.31.0 with its bundled license and notice.
