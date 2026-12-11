## What & why
<!-- One or two sentences. Link the issue: Closes #123 -->

## How it was tested
- [ ] `./mvnw verify` passes (unit + integration + modularity tests)
- [ ] New behaviour has a test (unit, or IT for cross-module flows)

## Checklist
- [ ] DB changes are a new Flyway migration (never edit a released one)
- [ ] No module reaches into another module's `internal` package
- [ ] Docs / ADR updated if this changes architecture or a public API
