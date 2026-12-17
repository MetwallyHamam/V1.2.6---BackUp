# Technology stack

React renders the interface, MUI provides UI components, Axios handles HTTP and TanStack Query provides browser query state. Vite builds the static SPA. FastAPI and Uvicorn host the API, SQLAlchemy maps persistence and Alembic manages schema evolution. SQL Server adapters are declared in the backend package. Python compatibility is declared as >=3.12. [frontend/src/App.tsx:1](../../../frontend/src/App.tsx#L1) [frontend/src/api/client.ts:38](../../../frontend/src/api/client.ts#L38) [frontend/vite.config.ts:1](../../../frontend/vite.config.ts#L1) [frontend/package-lock.json:1](../../../frontend/package-lock.json#L1) [backend/pyproject.toml:1](../../../backend/pyproject.toml#L1) [backend/supporthub_runtime.py:36](../../../backend/supporthub_runtime.py#L36)

Front-end versions come from the npm lockfile. Backend resolved versions are from the available local interpreter. Deployed versions require a runtime package inventory.

| Technology | Declared | Resolved or installed | Scope |
| --- | --- | --- | --- |
| @emotion/cache | ^11.14.0 | 11.14.0 | Frontend dependencies |
| @emotion/react | ^11.14.0 | 11.14.0 | Frontend dependencies |
| @emotion/styled | ^11.14.0 | 11.14.1 | Frontend dependencies |
| @hookform/resolvers | ^5.0.0 | 5.5.7 | Frontend dependencies |
| @mui/icons-material | ^7.0.0 | 7.3.11 | Frontend dependencies |
| @mui/material | ^7.0.0 | 7.3.11 | Frontend dependencies |
| @svg-maps/world | ^2.0.0 | 2.0.0 | Frontend dependencies |
| @tanstack/react-query | ^5.66.0 | 5.101.4 | Frontend dependencies |
| axios | ^1.7.9 | 1.19.0 | Frontend dependencies |
| geojson-world-map | ^0.0.2 | 0.0.2 | Frontend dependencies |
| i18n-iso-countries | ^7.14.0 | 7.14.0 | Frontend dependencies |
| i18next | ^26.4.0 | 26.4.0 | Frontend dependencies |
| maplibre-gl | ^6.13.0 | 6.13.0 | Frontend dependencies |
| react | ^19.0.0 | 19.2.8 | Frontend dependencies |
| react-dom | ^19.0.0 | 19.2.8 | Frontend dependencies |
| react-hook-form | ^7.54.2 | 7.83.0 | Frontend dependencies |
| react-i18next | ^17.0.12 | 17.0.12 | Frontend dependencies |
| react-router-dom | ^7.1.5 | 7.18.2 | Frontend dependencies |
| stylis | ^4.4.0 | 4.4.0 | Frontend dependencies |
| stylis-plugin-rtl | ^2.1.1 | 2.1.1 | Frontend dependencies |
| zod | ^3.24.2 | 3.25.76 | Frontend dependencies |
| @eslint/js | ^9.19.0 | 9.39.5 | Frontend devDependencies |
| @testing-library/jest-dom | ^6.6.3 | 6.9.1 | Frontend devDependencies |
| @testing-library/react | ^16.2.0 | 16.3.2 | Frontend devDependencies |
| @types/react | ^19.0.8 | 19.2.17 | Frontend devDependencies |
| @types/react-dom | ^19.0.3 | 19.2.3 | Frontend devDependencies |
| @vitejs/plugin-react | ^4.4.1 | 4.7.0 | Frontend devDependencies |
| eslint | ^9.19.0 | 9.39.5 | Frontend devDependencies |
| eslint-plugin-react-hooks | ^5.0.0 | 5.2.0 | Frontend devDependencies |
| eslint-plugin-react-refresh | ^0.4.18 | 0.4.26 | Frontend devDependencies |
| globals | ^15.14.0 | 15.15.0 | Frontend devDependencies |
| jsdom | ^26.0.0 | 26.1.0 | Frontend devDependencies |
| typescript | ~5.7.2 | 5.7.3 | Frontend devDependencies |
| typescript-eslint | ^8.22.0 | 8.65.0 | Frontend devDependencies |
| vite | ^6.1.0 | 6.4.3 | Frontend devDependencies |
| vitest | ^3.0.5 | 3.2.7 | Frontend devDependencies |
| fastapi | fastapi>=0.115,<1 | 0.168.0 | Local backend interpreter |
| uvicorn | uvicorn[standard]>=0.34,<1 | 0.57.0 | Local backend interpreter |
| sqlalchemy | sqlalchemy>=2.0,<3 | 2.1.10 | Local backend interpreter |
| alembic | alembic>=1.14,<2 | 1.20.1 | Local backend interpreter |
| pyodbc | pyodbc>=5.2,<6 | 5.5.0 | Local backend interpreter |
| pymssql | pymssql>=2.3,<3 | 2.4.8 | Local backend interpreter |
| tzdata | tzdata>=2026.1 | 2026.6 | Local backend interpreter |
| pydantic-settings | pydantic-settings>=2.7,<3 | 2.16.4 | Local backend interpreter |
| pyjwt | pyjwt>=2.10,<3 | 2.15.1 | Local backend interpreter |
| pwdlib | pwdlib[argon2]>=0.2,<1 | 0.4.2 | Local backend interpreter |
| email-validator | email-validator>=2.2,<3 | 2.4.0 | Local backend interpreter |
| httpx | httpx>=0.28,<1 | 0.29.0 | Local backend interpreter |
| pywebpush | pywebpush>=2.5,<3 | 2.5.0 | Local backend interpreter |
| requests | requests>=2.32,<3 | 2.34.2 | Local backend interpreter |
| python-multipart | python-multipart>=0.0.20,<1 | 0.0.34 | Local backend interpreter |
| openpyxl | openpyxl>=3.1,<4 | 3.1.5 | Local backend interpreter |
| python-docx | python-docx>=1.1,<2 | 1.2.0 | Local backend interpreter |
| reportlab | reportlab>=4.2,<5 | 4.5.1 | Local backend interpreter |
| cryptography | cryptography>=47,<51 | 50.0.2 | Local backend interpreter |
| pytest | pytest>=8.3,<9 | 8.4.2 | Local backend interpreter |
| pytest-cov | pytest-cov>=6,<7 | 6.3.0 | Local backend interpreter |
| ruff | ruff>=0.9,<1 | 0.17.7 | Local backend interpreter |
| mypy | mypy>=1.14,<2 | 1.20.2 | Local backend interpreter |
| aiosqlite | aiosqlite>=0.20,<1 | 0.22.1 | Local backend interpreter |
