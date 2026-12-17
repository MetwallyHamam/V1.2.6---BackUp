# Permission matrix

[Permission rows](permissions.json) map **328** observed codes to literal role entries, handler permission references and browser checks. The initial profile map is amended by executable seed logic. Dynamic grants and object predicates require separate inspection. [backend/app/modules/iam/seed.py:372](../../../backend/app/modules/iam/seed.py#L372) [backend/app/modules/iam/service.py:43](../../../backend/app/modules/iam/service.py#L43) [backend/app/api/dependencies.py:47](../../../backend/app/api/dependencies.py#L47) [frontend/src/layouts/AppLayout.tsx:1](../../../frontend/src/layouts/AppLayout.tsx#L1)

[Endpoint rows](endpoints.json) link those permissions to business handlers. The frontend visibility check does not enforce access to underlying data.
