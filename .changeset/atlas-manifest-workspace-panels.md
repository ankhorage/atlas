---
'@ankhorage/atlas': patch
---

Show the analyzed workspace in the materialized Atlas application: direct repository URL and multi-source restoration, manifest breadcrumbs, a copy-repository-links header action, and the existing graph, tree, rules, audit export, filter and settings panels. Same-origin `GET /api/workspace/load` and `GET /api/audit` routes serve the workspace and its audit exports.

Repository and workspace popovers open as bottom sheets on compact widths, the manifest header uses the inverted surface, and the header wraps within the 180px limit with 48px touch targets.

On compact widths the source controls, copy-links and saved-workspace menu move behind one "Open repository source and workspace" button, using the ZORA inline Popover.

The materialized application now bundles its application-owned modules in one build, so the panels and capabilities share one session per StateAdapter, and no longer runs the screen data loader that posted to the dependency-graph action without input.

The materialized application now centers its loading indicator, applies the page stylesheet, pads the
manifest header like the served header, and keeps the compact ZORA web TreeView with its node icons.

The header groups its source controls and theme toggle like the served header, with the account menu
inside the source controls behind a single icon trigger.
