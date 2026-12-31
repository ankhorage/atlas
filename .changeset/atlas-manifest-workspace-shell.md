---
'@ankhorage/atlas': patch
---

Declare the workspace shell of the Atlas application in its manifest: branding, saved-workspace management and account controls. The materialized application now restores saved workspaces, initializes repository default branches, publishes the selection and persists repository colors. A client-safe `GET /api/auth/github/session` route serves the account view.
