import { useEffect, useState, type FormEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import { usersApi } from '../api/endpoints';
import { ApiError, errorMessage } from '../api/errors';
import { useAuth } from '../auth/AuthContext';
import { Avatar } from '../components/Avatar';
import { Alert, Button, Field, Spinner } from '../components/ui';
import { useAsync } from '../hooks/useAsync';
import { formatDate } from '../lib/format';

const PASSWORD_MIN = 12;
const PASSWORD_MAX = 128;

export function ProfilePage() {
  const { user, reload, logout } = useAuth();
  const navigate = useNavigate();
  const profile = useAsync(() => usersApi.get(user!.id), [user?.id]);

  const [displayName, setDisplayName] = useState('');
  const [email, setEmail] = useState('');
  const [saving, setSaving] = useState(false);
  const [profileError, setProfileError] = useState('');
  const [profileNotice, setProfileNotice] = useState('');

  const [oldPassword, setOldPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [changing, setChanging] = useState(false);
  const [passwordError, setPasswordError] = useState('');
  const [passwordNotice, setPasswordNotice] = useState('');

  const [deleting, setDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState('');

  useEffect(() => {
    if (profile.data) {
      setDisplayName(profile.data.displayName);
      setEmail(profile.data.email);
    }
  }, [profile.data]);

  async function handleProfile(event: FormEvent) {
    event.preventDefault();
    if (!user || !profile.data) return;
    setProfileError('');
    setProfileNotice('');
    if (!displayName.trim()) {
      setProfileError('Вкажіть ім’я.');
      return;
    }
    const emailChanged = email.trim().toLowerCase() !== profile.data.email.toLowerCase();
    setSaving(true);
    try {
      const updated = await usersApi.update(user.id, { displayName: displayName.trim(), email: email.trim() });
      if (emailChanged) {
        await logout();
        navigate('/login', { replace: true });
        return;
      }
      profile.setData(updated);
      await reload();
      setProfileNotice('Профіль оновлено.');
    } catch (err) {
      setProfileError(err instanceof ApiError && err.fieldErrors.length > 0 ? err.fieldErrors[0].message : errorMessage(err));
    } finally {
      setSaving(false);
    }
  }

  async function handlePassword(event: FormEvent) {
    event.preventDefault();
    if (!user) return;
    setPasswordError('');
    setPasswordNotice('');
    if (newPassword.length < PASSWORD_MIN || newPassword.length > PASSWORD_MAX) {
      setPasswordError(`Новий пароль має містити від ${PASSWORD_MIN} до ${PASSWORD_MAX} символів.`);
      return;
    }
    if (newPassword !== confirmPassword) {
      setPasswordError('Паролі не збігаються.');
      return;
    }
    setChanging(true);
    try {
      await usersApi.changePassword(user.id, { oldPassword, newPassword });
      setOldPassword('');
      setNewPassword('');
      setConfirmPassword('');
      setPasswordNotice('Пароль змінено.');
    } catch (err) {
      setPasswordError(errorMessage(err));
    } finally {
      setChanging(false);
    }
  }

  async function handleDelete() {
    if (!user) return;
    if (!window.confirm('Видалити обліковий запис? Ваші дані буде анонімізовано, а увійти більше не вдасться.')) return;
    setDeleting(true);
    setDeleteError('');
    try {
      await usersApi.remove(user.id);
      await logout();
      navigate('/login', { replace: true });
    } catch (err) {
      setDeleteError(errorMessage(err));
      setDeleting(false);
    }
  }

  if (profile.loading && !profile.data) return <Spinner />;
  if (profile.error || !profile.data) return <Alert>{errorMessage(profile.error)}</Alert>;

  return (
    <div className="stack" style={{ maxWidth: 720 }}>
      <div className="row">
        <Avatar name={profile.data.displayName} />
        <div>
          <h1 style={{ margin: 0 }}>{profile.data.displayName}</h1>
          <span className="muted small">
            {profile.data.email} · з нами з {formatDate(profile.data.createdAt)}
          </span>
        </div>
      </div>

      <form className="card stack" onSubmit={handleProfile} noValidate>
        <h3>Профіль</h3>
        <Alert>{profileError}</Alert>
        <Alert kind="success">{profileNotice}</Alert>
        <Field label="Ім’я" htmlFor="profile-name">
          <input
            id="profile-name"
            type="text"
            maxLength={100}
            value={displayName}
            onChange={(e) => setDisplayName(e.target.value)}
          />
        </Field>
        <Field label="Email" htmlFor="profile-email" hint="Після зміни email потрібно буде увійти знову.">
          <input id="profile-email" type="email" maxLength={254} value={email} onChange={(e) => setEmail(e.target.value)} />
        </Field>
        <div>
          <Button type="submit" variant="primary" loading={saving}>
            Зберегти
          </Button>
        </div>
      </form>

      <form className="card stack" onSubmit={handlePassword} noValidate>
        <h3>Зміна пароля</h3>
        <Alert>{passwordError}</Alert>
        <Alert kind="success">{passwordNotice}</Alert>
        <Field label="Поточний пароль" htmlFor="old-password">
          <input
            id="old-password"
            type="password"
            autoComplete="current-password"
            value={oldPassword}
            onChange={(e) => setOldPassword(e.target.value)}
          />
        </Field>
        <Field label="Новий пароль" htmlFor="new-password" hint={`Від ${PASSWORD_MIN} до ${PASSWORD_MAX} символів`}>
          <input
            id="new-password"
            type="password"
            autoComplete="new-password"
            maxLength={PASSWORD_MAX}
            value={newPassword}
            onChange={(e) => setNewPassword(e.target.value)}
          />
        </Field>
        <Field label="Повторіть новий пароль" htmlFor="confirm-password">
          <input
            id="confirm-password"
            type="password"
            autoComplete="new-password"
            maxLength={PASSWORD_MAX}
            value={confirmPassword}
            onChange={(e) => setConfirmPassword(e.target.value)}
          />
        </Field>
        <div>
          <Button type="submit" variant="primary" loading={changing} disabled={!oldPassword || !newPassword}>
            Змінити пароль
          </Button>
        </div>
      </form>

      <div className="card stack" style={{ borderColor: 'var(--danger)' }}>
        <h3>Видалення облікового запису</h3>
        <p className="small" style={{ margin: 0 }}>
          Якщо ви власник дому, де є інші учасники, спершу передайте власність. Доми, де ви єдиний учасник, буде видалено.
        </p>
        <Alert>{deleteError}</Alert>
        <div>
          <Button variant="danger" loading={deleting} onClick={handleDelete}>
            Видалити обліковий запис
          </Button>
        </div>
      </div>
    </div>
  );
}
