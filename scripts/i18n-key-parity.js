/**
 * i18n key-parity check.
 * Verifies that ar/en key sets in shared translationKeys are identical and non-empty.
 * Used in CI before build.
 */
import { translationKeys } from '../packages/shared/src/i18n.ts';

let failed = false;

const keys = Object.keys(translationKeys);

if (keys.length === 0) {
  console.error('❌ No i18n translation keys found');
  failed = true;
}

for (const key of keys) {
  const entry = translationKeys[key];
  const ar = String(entry.ar ?? '').trim();
  const en = String(entry.en ?? '').trim();

  if (!ar) {
    console.error(`❌ Missing Arabic translation for key: ${key}`);
    failed = true;
  }
  if (!en) {
    console.error(`❌ Missing English translation for key: ${key}`);
    failed = true;
  }
}

if (failed) {
  console.error('❌ i18n key-parity check failed');
  process.exit(1);
}

console.log(`✅ i18n key-parity check passed (${keys.length} keys)`);
