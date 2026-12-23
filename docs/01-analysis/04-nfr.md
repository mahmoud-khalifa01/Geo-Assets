# 04 – Non-Functional Requirements

Phase: Analysis · Version: 2 (updated per 2026-12-23 review decisions) · Date: 2026-12-23 · Framework: ISO/IEC 25010

Numeric targets marked **(proposed)** are analyst/engineering proposals, not yet stated as final business targets. Per A-12, performance targets were adopted; password policy, session settings and login-attempt protection are to be studied and approved in Technical Planning.

| NFR | Requirement | Measure / target | Source |
|-----|-------------|------------------|--------|
| NFR-CAP-001 | Capacity | Initial volume: 10,000 assets and 50 user accounts. 50 user accounts is not a requirement for 50 concurrent sessions. These numbers are not the system maximum; the solution must be able to grow beyond them without redesign. | BR-022, Q-028, Q-032 |
| NFR-PERF-001 | Page open | Pages open within ≤ 3 s under documented test conditions (10,000 assets, defined hardware and network). | BR-010, BR-022, Q-028 |
| NFR-PERF-002 | Search and filter | Search and filter return results within ≤ 2 s under documented test conditions at 10,000 assets. | BR-013, BR-022, Q-028 |
| NFR-PERF-003 | Nearby detection | Nearby detection returns its result within ≤ 1 s at 10,000 assets **(proposed, to confirm in Technical Planning)**. | BR-014, Q-011 |
| NFR-PERF-004 | Dashboard | Dashboard loads within the page-open target (≤ 3 s) at 10,000 assets. | BR-015…017, Q-028 |
| NFR-SEC-001 | Transport | All traffic over HTTPS/TLS 1.2+; no mixed content. | BR-024 |
| NFR-SEC-002 | Passwords | Stored only as salted hashes with a modern algorithm (Argon2id or bcrypt). Passwords are case-sensitive. Detailed policy (minimum length/composition) to be proposed and approved in Technical Planning (A-12). | BR-024, Q-016, A-12 |
| NFR-SEC-003 | Authorisation | Every endpoint checks role on the server; tested for each role × action. | BR-024 |
| NFR-SEC-004 | Sessions and brute force | Session timeout, login-attempt lockout/throttling and cookie settings to be studied and approved in Technical Planning (A-12). Cookies are HttpOnly, Secure, SameSite. | BR-024, A-12 |
| NFR-SEC-005 | Uploads | Type verified by content (not extension), size limit 5 MB, EXIF metadata (incl. embedded GPS) stripped, stored outside executable paths. | BR-024, Q-024 |
| NFR-SEC-006 | Web vulnerabilities | Protected against OWASP Top 10 classes (injection, XSS, CSRF, broken access control); verified in testing against OWASP ASVS L1 **(proposed)**. | BR-024 |
| NFR-SEC-007 | Technical and security logs | Appropriate technical and security logs retained per engineering design. No business audit module or functional change log; created-by/at and updated-by/at remain as technical metadata on assets. | Q-019 |
| NFR-SEC-008 | Data minimisation | Personal data limited to user name, username and activity stamps; no real personal data or real asset data in demo environments. | BR-024, Q-015 |
| NFR-I18N-001 | Languages | 100% of UI strings available in Arabic and English; no hard-coded text; RTL/LTR tested on every screen; Arabic default and device-level language choice. | BR-019, Q-020, A-06 |
| NFR-USA-001 | Simplicity | In a test with 5 target users, ≥ 4 complete *register an asset* and *find an asset on the map* without help; registering takes ≤ 2 minutes for a trained Admin on mobile **(proposed)**. | BR-023 |
| NFR-USA-002 | Accessibility | Core flows meet WCAG 2.2 AA for contrast, keyboard operation and labels (Should for POC) **(proposed)**. | BR-023, BR-020 |
| NFR-COMP-001 | Browsers and devices | Recent stable versions of Chrome, Edge, Firefox and Safari, including mobile browsers; screen widths 360–1920 px. | BR-018, BR-020, Q-029 |
| NFR-HOST-001 | Hosting and future considerations | No production hosting or cloud contracting in the current scope (Q-015). The POC runs locally/without real data and remains deployment-agnostic. Future hosting, security, Saudi data-residency and regulatory (PDPL/NCA) considerations are documented and retained as engineering considerations. | BR-021, BR-024, Q-015 |
| NFR-AVAIL-001 | Backup and recovery | Backup and restore appropriate to the project (e.g. database and image backup/restore procedure with a documented restore check). No production SLA or High Availability requirement is imposed at present. | Q-031 |
| NFR-MAINT-001 | Maintainability | Configuration (nearby radius, upload limits, session settings, etc.) held in settings, not code. | Q-011, A-09, A-12 |
