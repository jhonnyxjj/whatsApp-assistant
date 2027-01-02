---
name: review-diff
description: Review a proposed commit against its contract before an independent gate.
---
Compare approved base and candidate SHA; confirm scope and ownership. Trace changed behavior to consumers. Inspect correctness, failure recovery, authorization, concurrency and tests in order of risk. Check the test would fail on the defect; distinguish a demonstrated finding from a hypothesis. Return concise location, impact, reproduction and severity for each issue; only approve with evidence and no blocking findings. Do not modify the developer worktree.
