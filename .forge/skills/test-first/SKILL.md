---
name: test-first
description: Implement or fix observable behavior with focused regression tests.
---
Select an acceptance criterion and record expected behavior. Exercise the public boundary with a minimal failing test; confirm failure is for the intended reason. Implement the smallest correct change, rerun the focused test and relevant negative cases; refactor only after green. Run the affected suite before handoff, full integration suite at the integration gate. Record commands and results at the exact commit; mock and live are different.
