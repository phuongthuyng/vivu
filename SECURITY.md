# Security policy

This is a portfolio project; no real payments or personal data are processed. Still, please report vulnerabilities
privately via GitHub Security Advisories instead of public issues.

## Measures in place
- Passwords hashed with BCrypt (cost 10); login rate-limited per account; no account enumeration in error messages.
- Short-lived RS256 JWT access tokens; refresh tokens stored only as SHA-256, rotated on use, family revoked on reuse.
- Role-based authorization plus ownership checks; foreign resources answer 404.
- Payment callbacks verified with HMAC (constant-time comparison) and amount checks; payment return URLs allow-listed.
- Least-privilege container (non-root), secrets only via environment variables, Dependabot updates.

## Personal data (Nghị định 13/2023/NĐ-CP)
Guest contact data is stored only for fulfilling bookings. Roadmap: field-level encryption of phone numbers, data
export and account deletion endpoints, and an audit log for staff access.
