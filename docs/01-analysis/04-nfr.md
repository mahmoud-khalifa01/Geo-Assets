# 04 – Non-Functional Requirements

Phase: Analysis · Version: draft 1 (provisional) · Date: 2026-12-19 · Framework: ISO/IEC 25010

Numeric targets marked **(proposed)** are analyst proposals made so the requirement is measurable; they are not stated in the brief and need confirmation (see [05-provisional-decisions.md](05-provisional-decisions.md)).

| NFR | Requirement | Measure / target | Source |
|-----|-------------|------------------|--------|
| NFR-CAP-001 | Capacity | Supports 50 concurrent users and 10,000 assets with the targets below; designed to grow to 50,000 assets without redesign **(proposed)** | BR-022, Q-028 |
| NFR-PERF-001 | Map load | With 10,000 assets, first meaningful map render ≤ 3 s on a typical broadband desktop and ≤ 5 s on a mid-range phone over 4G; pan/zoom stays interactive (no freeze > 200 ms) **(proposed)** | BR-010, BR-022, Q-028 |
| NFR-PERF-002 | List, search, filter | 95th percentile server response ≤ 1 s for list, sort, search and filter over 10,000 assets **(proposed)** | BR-013, BR-022 |
| NFR-PERF-003 | Nearby detection | Result ≤ 1 s at 10,000 assets (95th percentile) **(proposed)** | BR-014 |
| NFR-PERF-004 | Dashboard | Loads ≤ 2 s at 10,000 assets **(proposed)** | BR-015…017 |
| NFR-SEC-001 | Transport | All traffic over HTTPS/TLS 1.2+; no mixed content | BR-024 |
| NFR-SEC-002 | Passwords | Stored only as salted hashes with a modern algorithm (Argon2id or bcrypt). Policy: ≥ 10 characters with at least a letter and a digit; no reuse of the temporary password **(proposed)** | BR-024, Q-016 |
| NFR-SEC-003 | Authorisation | Every endpoint checks role on the server; tested for each role × action | BR-024 |
| NFR-SEC-004 | Sessions and brute force | Session expires after 30 min of inactivity; 5 failed sign-ins lock the account for 15 min **(proposed)**; cookies are HttpOnly, Secure, SameSite | BR-024 |
| NFR-SEC-005 | Uploads | Type verified by content (not extension), size limit 5 MB, EXIF metadata (incl. embedded GPS) stripped, stored outside executable paths | BR-024, Q-024 |
| NFR-SEC-006 | Web vulnerabilities | Protected against OWASP Top 10 classes (injection, XSS, CSRF, broken access control); verified in testing against OWASP ASVS L1 **(proposed)** | BR-024 |
| NFR-SEC-007 | Audit stamps | created-by/at and updated-by/at on assets; status history immutable | Q-019, Q-005 |
| NFR-SEC-008 | Data minimisation | Personal data limited to user name, email and activity stamps; no real personal data in demo environments | BR-024, Q-015 |
| NFR-I18N-001 | Languages | 100% of UI strings available in Arabic and English; no hard-coded text; RTL/LTR tested on every screen | BR-019 |
| NFR-USA-001 | Simplicity | In a test with 5 target users, ≥ 4 complete *register an asset* and *find an asset on the map* without help; registering takes ≤ 2 minutes for a trained Admin on mobile **(proposed)** | BR-023 |
| NFR-USA-002 | Accessibility | Core flows meet WCAG 2.2 AA for contrast, keyboard operation and labels (Should for POC) **(proposed)** | BR-023, BR-020 |
| NFR-COMP-001 | Browsers and devices | Latest two versions of Chrome, Edge, Safari (macOS and iOS) and Chrome Android; screen widths 360–1920 px **(proposed)** | BR-018, BR-020, Q-029 |
| NFR-HOST-001 | Hosting | POC may run on any cloud **with no real data**. Production hosting model and Saudi data-residency/regulatory compliance (PDPL, NCA controls) are decided by Q-015 before Technical Planning | BR-021, BR-024, Q-015 |
| NFR-AVAIL-001 | Availability and recovery | POC: best effort, daily backup of the database and images. Production targets (uptime, RPO/RTO) decided by Q-031 | Q-031 |
| NFR-MAINT-001 | Maintainability | Configuration (nearby radius, upload limits, session timeout) held in settings, not code | Q-011 |
