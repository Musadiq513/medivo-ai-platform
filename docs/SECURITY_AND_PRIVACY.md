# Security and privacy notes

This is a local-development starter, not a compliance-certified healthcare system.

Implemented safeguards:
- Passwords are hashed using bcrypt via Passlib.
- JWT bearer authentication protects private endpoints.
- Report queries are scoped to the authenticated owner.
- Upload extension, size and basic file signature are checked.
- Files are stored in per-user folders with randomized names.
- Admin endpoint exposes aggregate counts only.
- Privileged actions are recorded in an audit table.
- Basic per-IP throttling is included for development.

Before production:
- Use HTTPS everywhere and secure, short-lived refresh/session strategy.
- Rotate a strong secret via a secrets manager.
- Move files to private object storage with encryption, malware scanning and lifecycle deletion.
- Use Redis-backed rate limiting and background jobs.
- Add database migrations, backups, monitoring and alerting.
- Add email verification, reset-password flow and account deletion workflow.
- Perform threat modeling, penetration testing and jurisdiction-specific privacy/legal review.
- Review AI provider retention and data processing terms before sending any patient data.
- Do not give administrators access to report contents by default.
