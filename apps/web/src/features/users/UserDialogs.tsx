import { useState } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { Eye, EyeOff, WandSparkles } from 'lucide-react';
import { Button, Radio, RadioGroup, Switch, TextInput, toast } from '@dev-dga/react';
import {
  ErrorCode,
  Limits,
  type MessageKey,
  type UserDto,
  type UserRoleType,
} from '@geo-assets/shared';
import { ApiError } from '../../api/client';
import { USERS_KEY, usersApi } from '../../api/resources';
import { useCurrentUser, useSession } from '../../app/session';
import { Code } from '../../components/Code';
import { Dialog } from '../../components/Dialog';
import { useText } from '../../i18n/useText';
import { generatePassword, isValidPassword } from './password';

type UserField = 'name' | 'username' | 'password';
type UserErrors = Partial<Record<UserField, MessageKey>>;
const NAME_MAX_LENGTH = 100;

const MESSAGES: Partial<Record<string, MessageKey>> = {
  [ErrorCode.LAST_ADMIN]: 'user.last_admin',
  [ErrorCode.SELF_ROLE_CHANGE_FORBIDDEN]: 'user.self_action',
  [ErrorCode.SELF_DEACTIVATION_FORBIDDEN]: 'user.self_action',
};

function serverErrors(error: unknown): UserErrors {
  if (!(error instanceof ApiError)) return {};
  if (error.code === ErrorCode.USERNAME_TAKEN) return { username: 'user.username_taken' };
  return {
    ...(error.fields.name && { name: 'field.invalid' as const }),
    ...(error.fields.username && { username: 'user.username_invalid' as const }),
    ...(error.fields.password && { password: 'user.password_invalid' as const }),
  };
}

function PasswordInput({
  label,
  value,
  error,
  onChange,
}: {
  label: string;
  value: string;
  error: string | undefined;
  onChange: (value: string) => void;
}) {
  const { t } = useText();
  const [shown, setShown] = useState(false);
  return (
    <div className="ga-password">
      <TextInput
        size="lg"
        label={label}
        name="new-password"
        type={shown ? 'text' : 'password'}
        autoComplete="new-password"
        dir="ltr"
        required
        value={value}
        error={error !== undefined}
        errorMessage={error}
        helperText={t('user.password_hint')}
        onChange={(event) => onChange(event.target.value)}
        endAdornment={
          <Button
            variant="ghost"
            size="icon-sm"
            className="ga-reveal"
            aria-label={t(shown ? 'login.hide_password' : 'login.show_password')}
            onClick={() => setShown((current) => !current)}
          >
            {shown ? <EyeOff aria-hidden="true" /> : <Eye aria-hidden="true" />}
          </Button>
        }
      />
      <Button
        variant="outline"
        startIcon={<WandSparkles aria-hidden="true" />}
        onClick={() => {
          onChange(generatePassword());
          // The Admin has to pass it on, and it is not shown again.
          setShown(true);
        }}
      >
        {t('user.generate')}
      </Button>
    </div>
  );
}

/** Create, or edit without a password: that has its own dialog. */
export function UserDialog({ user, onClose }: { user?: UserDto; onClose: () => void }) {
  const { t } = useText();
  const client = useQueryClient();
  const isSelf = useCurrentUser().id === user?.id;
  const [values, setValues] = useState({
    name: user?.name ?? '',
    username: user?.username ?? '',
    password: '',
  });
  const [role, setRole] = useState<UserRoleType>(user?.role ?? 'viewer');
  const [active, setActive] = useState(user ? user.state === 'active' : true);
  const [confirming, setConfirming] = useState(false);
  const [errors, setErrors] = useState<UserErrors>({});

  const save = useMutation({
    mutationFn: () => {
      const { name, username, password } = values;
      return user
        ? usersApi.update(user.id, {
            name,
            username,
            // Own role and state are not sent: the server refuses to change them.
            ...(!isSelf && { role, state: active ? 'active' : 'inactive' }),
          })
        : usersApi.create({ name, username, role, password });
    },
    onSuccess: async () => {
      await client.invalidateQueries({ queryKey: USERS_KEY });
      if (isSelf) await client.invalidateQueries({ queryKey: ['auth', 'me'] });
      toast.success(t('user.saved'));
      onClose();
    },
    onError: (error) => {
      setConfirming(false);
      setErrors(serverErrors(error));
    },
  });

  const change = (field: UserField, value: string) => {
    setValues((current) => ({ ...current, [field]: value }));
    setErrors((current) => ({ ...current, [field]: undefined }));
  };
  const submit = () => {
    const found: UserErrors = {};
    const name = values.name.trim();
    if (!name) found.name = 'field.required';
    else if (name.length > NAME_MAX_LENGTH) found.name = 'user.name_too_long';
    if (!Limits.usernamePattern.test(values.username.trim().toLowerCase())) {
      found.username = 'user.username_invalid';
    }
    if (!user && !isValidPassword(values.password)) found.password = 'user.password_invalid';
    setErrors(found);
    if (Object.keys(found).length > 0) return;
    if (user?.state === 'active' && !active) setConfirming(true);
    else save.mutate();
  };

  if (confirming) {
    return (
      <Dialog
        destructive
        title={t('user.deactivate_title')}
        description={t('user.deactivate_hint')}
        submitLabel={t('user.deactivate')}
        pending={save.isPending}
        onSubmit={() => save.mutate()}
        onClose={() => setConfirming(false)}
      >
        <strong dir="auto">{values.name}</strong>
      </Dialog>
    );
  }

  const known = save.error instanceof ApiError ? MESSAGES[save.error.code] : undefined;
  const onField = Object.keys(serverErrors(save.error)).length > 0;
  const text = (field: UserField) => ({
    value: values[field],
    error: errors[field] !== undefined,
    errorMessage: errors[field] && t(errors[field]),
    onChange: (event: { target: HTMLInputElement }) => change(field, event.target.value),
  });
  return (
    <Dialog
      title={t(user ? 'user.edit' : 'user.add')}
      error={onField ? null : save.error}
      {...(known && { errorMessage: t(known) })}
      submitLabel={t('common.save')}
      pending={save.isPending}
      onSubmit={submit}
      onClose={onClose}
    >
      <TextInput
        size="lg"
        label={t('common.name')}
        name="name"
        required
        dir="auto"
        autoComplete="off"
        {...text('name')}
      />
      <TextInput
        size="lg"
        label={t('login.username')}
        name="username"
        required
        dir="ltr"
        autoComplete="off"
        autoCapitalize="none"
        spellCheck={false}
        helperText={t('user.username_hint')}
        {...text('username')}
      />
      {!user && (
        <PasswordInput
          label={t('user.initial_password')}
          value={values.password}
          error={errors.password && t(errors.password)}
          onChange={(value) => change('password', value)}
        />
      )}
      <RadioGroup
        label={t('user.role')}
        value={role}
        disabled={isSelf}
        onValueChange={(value) => setRole(value as UserRoleType)}
        {...(isSelf && { helperText: t('user.self_action') })}
      >
        <Radio value="viewer" label={t('role.viewer')} />
        <Radio value="admin" label={t('role.admin')} />
      </RadioGroup>
      {user && (
        <Switch
          label={t('user.active')}
          checked={active}
          disabled={isSelf}
          onCheckedChange={setActive}
        />
      )}
    </Dialog>
  );
}

export function ResetPasswordDialog({ user, onClose }: { user: UserDto; onClose: () => void }) {
  const { t } = useText();
  const { id } = useCurrentUser();
  const { sessionEnded } = useSession();
  const [password, setPassword] = useState('');
  const [invalid, setInvalid] = useState(false);
  const reset = useMutation({
    mutationFn: () => usersApi.resetPassword(user.id, password),
    onSuccess: () => {
      toast.success(t('user.password_reset'));
      onClose();
      // Resetting the own password ends this session too.
      if (user.id === id) sessionEnded();
    },
  });
  return (
    <Dialog
      title={t('user.reset_title')}
      description={t(user.id === id ? 'user.reset_hint_self' : 'user.reset_hint')}
      error={reset.error}
      submitLabel={t('user.reset_password')}
      pending={reset.isPending}
      onSubmit={() => {
        if (isValidPassword(password)) reset.mutate();
        else setInvalid(true);
      }}
      onClose={onClose}
    >
      <p>
        <strong dir="auto">{user.name}</strong> (<Code>{user.username}</Code>)
      </p>
      <PasswordInput
        label={t('user.new_password')}
        value={password}
        error={invalid ? t('user.password_invalid') : undefined}
        onChange={(value) => {
          setPassword(value);
          setInvalid(false);
        }}
      />
    </Dialog>
  );
}
