import { z } from 'zod';

// Must run before any schema is created: Zod otherwise probes for eval, which the
// Content-Security-Policy reports as a violation.
z.config({ jitless: true });
