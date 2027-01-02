---
'@ankhorage/atlas': patch
---

Stop a repository analysis batch as soon as GitHub reports a shared rate limit. Completed results
are kept, the affected repositories are reported in one summary with one retry, and no further
requests are dispatched.
