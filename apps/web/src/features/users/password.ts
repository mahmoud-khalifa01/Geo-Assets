import { Limits } from '@geo-assets/shared';

// Without 0/O and 1/l/I, which are easily mistaken when the password is read out.
const LETTERS = 'abcdefghijkmnpqrstuvwxyzABCDEFGHJKLMNPQRSTUVWXYZ';
const DIGITS = '23456789';
const LENGTH = 16;

/** Unbiased: values beyond the last full multiple are drawn again. */
function pick(from: string): string {
  const limit = 256 - (256 % from.length);
  const [byte] = crypto.getRandomValues(new Uint8Array(1));
  return byte < limit ? from[byte % from.length] : pick(from);
}

/** Every fourth character is a digit, so the policy is always met. */
export const generatePassword = (): string =>
  Array.from({ length: LENGTH }, (_, i) => pick(i % 4 === 3 ? DIGITS : LETTERS)).join('');

export const isValidPassword = (password: string): boolean =>
  password.length >= Limits.passwordMinLength &&
  password.length <= Limits.passwordMaxLength &&
  /[A-Za-z]/.test(password) &&
  /\d/.test(password);
