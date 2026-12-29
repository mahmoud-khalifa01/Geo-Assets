import { useRef, useState, type FormEvent } from 'react';
import { CircleAlert, Eye, EyeOff } from 'lucide-react';
import { Navigate, useSearchParams } from 'react-router-dom';
import { Button, Card, CardContent, InlineAlert, TextInput } from '@dev-dga/react';
import { ErrorCode, LoginRequestSchema, type MessageKey } from '@geo-assets/shared';
import { ApiError } from '../../api/client';
import { safeReturnTo } from '../../app/return-to';
import { useSession } from '../../app/session';
import { errorText } from '../../components/error-text';
import { LoadFailed, PageLoading } from '../../components/SystemPages';
import { useText } from '../../i18n/useText';
import { Brand } from '../../shell/Brand';
import { LanguageSwitch } from '../../shell/LanguageSwitch';
import { OfflineBanner } from '../../shell/OfflineBanner';
import { ThemeSwitch } from '../../shell/ThemeSwitch';

type Field = 'username' | 'password';
type FieldErrors = Partial<Record<Field, MessageKey>>;

const INVALID: Record<Field, MessageKey> = {
  username: 'login.username_invalid',
  password: 'login.password_too_long',
};

function validate(values: Record<Field, string>): FieldErrors {
  const result = LoginRequestSchema.safeParse(values);
  if (result.success) return {};
  const errors: FieldErrors = {};
  for (const { path } of result.error.issues) {
    const field = path[0] as Field;
    errors[field] ??= values[field] === '' ? 'field.required' : INVALID[field];
  }
  return errors;
}

export function LoginPage() {
  const { t } = useText();
  const { session, signIn } = useSession();
  const [params] = useSearchParams();
  const [values, setValues] = useState({ username: '', password: '' });
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});
  // The error itself is kept, not its text, so the message follows a language switch.
  const [failure, setFailure] = useState<unknown>(null);
  const [submitting, setSubmitting] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const usernameInput = useRef<HTMLInputElement>(null);
  const passwordInput = useRef<HTMLInputElement>(null);

  if (session.status === 'authenticated') {
    return <Navigate to={safeReturnTo(params.get('next'))} replace />;
  }
  if (session.status === 'loading') return <PageLoading />;
  if (session.status === 'error') return <LoadFailed onRetry={session.retry} />;

  const failureText = (error: unknown): string => {
    if (error instanceof ApiError) {
      if (error.code === ErrorCode.INVALID_CREDENTIALS) return t('login.error');
      if (error.code === ErrorCode.ACCOUNT_LOCKED) {
        const minutes = Math.max(1, Math.ceil((error.retryAfterSeconds ?? 0) / 60));
        return t('login.locked', { minutes, count: minutes });
      }
    }
    return errorText(t, error);
  };

  const change = (field: Field, value: string) => {
    setValues((current) => ({ ...current, [field]: value }));
    setFieldErrors((current) => ({ ...current, [field]: undefined }));
  };

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    if (submitting) return;
    // Spaces around a username are typing slips; a password is sent exactly as typed.
    const credentials = { ...values, username: values.username.trim() };
    const errors = validate(credentials);
    setFieldErrors(errors);
    if (errors.username ?? errors.password) {
      setFailure(null);
      (errors.username ? usernameInput : passwordInput).current?.focus();
      return;
    }

    setSubmitting(true);
    try {
      await signIn(credentials);
    } catch (error) {
      setFailure(error);
      if (error instanceof ApiError && error.code === ErrorCode.INVALID_CREDENTIALS) {
        setValues((current) => ({ ...current, password: '' }));
        passwordInput.current?.focus();
      }
    } finally {
      setSubmitting(false);
    }
  };

  const fieldProps = (field: Field) => ({
    value: values[field],
    error: fieldErrors[field] !== undefined,
    errorMessage: fieldErrors[field] && t(fieldErrors[field]),
    onChange: (event: { target: HTMLInputElement }) => change(field, event.target.value),
  });

  return (
    <div className="ga-login">
      <header className="ga-login__bar">
        <Brand bilingual />
        <div className="ga-header__actions">
          <ThemeSwitch />
          <LanguageSwitch />
        </div>
      </header>
      <OfflineBanner />
      <main className="ga-login__main">
        <Card className="ga-login__card">
          <CardContent>
            <h1>{t('login.title')}</h1>
            <p className="ga-login__tagline">{t('app.tagline')}</p>
            {failure !== null ? (
              <InlineAlert
                type="destructive"
                live="assertive"
                icon={<CircleAlert aria-hidden="true" />}
                title={failureText(failure)}
              />
            ) : (
              session.reason === 'expired' && (
                <InlineAlert type="info" live="polite" title={t('login.session_expired')} />
              )
            )}
            <form noValidate onSubmit={(event) => void submit(event)}>
              <TextInput
                ref={usernameInput}
                size="lg"
                label={t('login.username')}
                helperText={t('login.username_hint')}
                name="username"
                autoComplete="username"
                autoCapitalize="none"
                spellCheck={false}
                dir="ltr"
                required
                {...fieldProps('username')}
              />
              <TextInput
                ref={passwordInput}
                size="lg"
                label={t('login.password')}
                helperText={t('login.help')}
                name="password"
                type={showPassword ? 'text' : 'password'}
                autoComplete="current-password"
                dir="ltr"
                required
                endAdornment={
                  <Button
                    variant="ghost"
                    size="icon-sm"
                    className="ga-reveal"
                    aria-label={t(showPassword ? 'login.hide_password' : 'login.show_password')}
                    onClick={() => setShowPassword((shown) => !shown)}
                  >
                    {showPassword ? <EyeOff aria-hidden="true" /> : <Eye aria-hidden="true" />}
                  </Button>
                }
                {...fieldProps('password')}
              />
              <Button type="submit" size="lg" loading={submitting}>
                {t('login.submit')}
              </Button>
            </form>
          </CardContent>
        </Card>
      </main>
    </div>
  );
}
