import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { KeyRound, LogOut, Mail, Phone, Save, User, Users } from 'lucide-react';
import { api } from '../../api/client';
import Alert from '../../components/ui/Alert';
import Badge from '../../components/ui/Badge';
import Button from '../../components/ui/Button';
import Card from '../../components/ui/Card';
import { useAuth } from '../../hooks/useAuth';

export default function ParentProfilePage() {
  const { logout } = useAuth();
  const queryClient = useQueryClient();

  const profileQuery = useQuery({
    queryKey: ['parent', 'profile'],
    queryFn: () => api.get('/parent/profile'),
  });

  const profile = profileQuery.data?.profile;
  const [fullName, setFullName] = useState('');
  const [phone, setPhone] = useState('');
  const [profileInitialized, setProfileInitialized] = useState(false);
  const [profileMsg, setProfileMsg] = useState({ type: '', text: '' });

  if (profile && !profileInitialized) {
    setFullName(profile.fullName || '');
    setPhone(profile.phone || '');
    setProfileInitialized(true);
  }

  const [passwords, setPasswords] = useState({ currentPassword: '', newPassword: '', confirmPassword: '' });
  const [pwMsg, setPwMsg] = useState({ type: '', text: '' });

  const updateProfileMutation = useMutation({
    mutationFn: (payload) => api.patch('/parent/profile', payload),
    onSuccess: () => {
      setProfileMsg({ type: 'success', text: 'Profile updated successfully.' });
      queryClient.invalidateQueries({ queryKey: ['parent', 'profile'] });
    },
    onError: (err) => {
      setProfileMsg({ type: 'error', text: err?.message || 'Could not update profile.' });
    },
  });

  const changePasswordMutation = useMutation({
    mutationFn: (payload) => api.post('/auth/change-password', payload),
    onSuccess: () => {
      setPasswords({ currentPassword: '', newPassword: '', confirmPassword: '' });
      setPwMsg({ type: 'success', text: 'Password changed successfully.' });
    },
    onError: (err) => {
      setPwMsg({ type: 'error', text: err?.message || 'Could not change password.' });
    },
  });

  function handleProfileSubmit(e) {
    e.preventDefault();
    setProfileMsg({ type: '', text: '' });
    updateProfileMutation.mutate({ fullName: fullName.trim(), phone: phone.trim() || null });
  }

  function handlePasswordSubmit(e) {
    e.preventDefault();
    setPwMsg({ type: '', text: '' });
    if (passwords.newPassword.length < 8) {
      setPwMsg({ type: 'error', text: 'New password must be at least 8 characters.' });
      return;
    }
    if (passwords.newPassword !== passwords.confirmPassword) {
      setPwMsg({ type: 'error', text: 'New passwords do not match.' });
      return;
    }
    changePasswordMutation.mutate({
      currentPassword: passwords.currentPassword,
      newPassword: passwords.newPassword,
    });
  }

  if (profileQuery.isLoading) {
    return <Card><p className="text-secondary">Loading parent profile…</p></Card>;
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-6)' }}>
      <Card variant="elevated">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 'var(--space-4)' }}>
          <div>
            <Badge variant="secondary">Parent Account</Badge>
            <h1 style={{ marginTop: 'var(--space-2)', marginBottom: 'var(--space-1)', fontSize: 'var(--text-2xl)' }}>
              {profile?.fullName || 'My Profile'}
            </h1>
            <p className="text-secondary" style={{ marginBottom: 0, display: 'flex', alignItems: 'center', gap: 'var(--space-3)', flexWrap: 'wrap' }}>
              <span><Mail size={14} style={{ verticalAlign: 'middle', marginRight: '4px' }} />{profile?.email}</span>
              {profile?.createdAt && (
                <span>Member since {new Date(profile.createdAt).toLocaleDateString()}</span>
              )}
            </p>
          </div>
          <Button variant="outline" onClick={logout}>
            <LogOut size={16} aria-hidden="true" />
            Sign Out
          </Button>
        </div>
      </Card>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: 'var(--space-4)' }}>
        <Card>
          <h2 style={{ fontSize: 'var(--text-lg)', display: 'flex', alignItems: 'center', gap: 'var(--space-2)' }}>
            <User size={18} aria-hidden="true" />
            Personal Information
          </h2>
          <form onSubmit={handleProfileSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-3)', marginTop: 'var(--space-3)' }}>
            {profileMsg.text && <Alert variant={profileMsg.type}>{profileMsg.text}</Alert>}
            <div className="form-group">
              <label htmlFor="parent-fullname" className="form-label">Full Name</label>
              <input
                id="parent-fullname"
                type="text"
                className="form-input"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                required
              />
            </div>
            <div className="form-group">
              <label htmlFor="parent-phone" className="form-label">
                <Phone size={14} style={{ verticalAlign: 'middle', marginRight: '4px' }} />
                Phone Number
              </label>
              <input
                id="parent-phone"
                type="tel"
                className="form-input"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="Optional phone number"
              />
            </div>
            <Button type="submit" variant="primary" disabled={updateProfileMutation.isPending}>
              <Save size={16} aria-hidden="true" />
              {updateProfileMutation.isPending ? 'Saving…' : 'Save Changes'}
            </Button>
          </form>
        </Card>

        <Card>
          <h2 style={{ fontSize: 'var(--text-lg)', display: 'flex', alignItems: 'center', gap: 'var(--space-2)' }}>
            <KeyRound size={18} aria-hidden="true" />
            Change Password
          </h2>
          <form onSubmit={handlePasswordSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-3)', marginTop: 'var(--space-3)' }}>
            {pwMsg.text && <Alert variant={pwMsg.type}>{pwMsg.text}</Alert>}
            <div className="form-group">
              <label htmlFor="current-pw" className="form-label">Current Password</label>
              <input
                id="current-pw"
                type="password"
                className="form-input"
                value={passwords.currentPassword}
                onChange={(e) => setPasswords((p) => ({ ...p, currentPassword: e.target.value }))}
                required
              />
            </div>
            <div className="form-group">
              <label htmlFor="new-pw" className="form-label">New Password</label>
              <input
                id="new-pw"
                type="password"
                className="form-input"
                value={passwords.newPassword}
                onChange={(e) => setPasswords((p) => ({ ...p, newPassword: e.target.value }))}
                required
              />
            </div>
            <div className="form-group">
              <label htmlFor="confirm-pw" className="form-label">Confirm New Password</label>
              <input
                id="confirm-pw"
                type="password"
                className="form-input"
                value={passwords.confirmPassword}
                onChange={(e) => setPasswords((p) => ({ ...p, confirmPassword: e.target.value }))}
                required
              />
            </div>
            <Button type="submit" variant="secondary" disabled={changePasswordMutation.isPending}>
              {changePasswordMutation.isPending ? 'Updating…' : 'Update Password'}
            </Button>
          </form>
        </Card>
      </div>

      <Card>
        <h2 style={{ fontSize: 'var(--text-lg)', display: 'flex', alignItems: 'center', gap: 'var(--space-2)' }}>
          <Users size={18} aria-hidden="true" />
          Linked Children ({profile?.linkedChildren?.length ?? 0})
        </h2>
        {!profile?.linkedChildren?.length ? (
          <p className="text-secondary" style={{ marginBottom: 0 }}>No linked children yet.</p>
        ) : (
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 'var(--space-3)', marginTop: 'var(--space-3)' }}>
            {profile.linkedChildren.map((child) => (
              <div key={child.id} style={{ padding: 'var(--space-3)', border: '1px solid var(--color-border)', borderRadius: 'var(--radius-md)' }}>
                <div style={{ fontWeight: 700 }}>{child.fullName}</div>
                <Badge variant="primary" style={{ marginTop: 'var(--space-1)' }}>{child.className || 'Primary Class'}</Badge>
              </div>
            ))}
          </div>
        )}
      </Card>
    </div>
  );
}
