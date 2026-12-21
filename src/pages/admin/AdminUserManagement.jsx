import { useDeferredValue, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Save, Search, UserCheck, UserX, X } from 'lucide-react';
import { api } from '../../api/client';
import Alert from '../../components/ui/Alert';
import Badge from '../../components/ui/Badge';
import Button from '../../components/ui/Button';
import Card from '../../components/ui/Card';
import StateDisplay from '../../components/ui/StateDisplay';
import {
  ROLE_LABELS,
  TEACHER_APPLICATION_STATUS,
  USER_ROLES,
} from '../../data/roles';
import { useAuth } from '../../hooks/useAuth';
import '../public/PublicPages.css';

const ROLE_VARIANT = {
  [USER_ROLES.ADMIN]: 'neutral',
  [USER_ROLES.TEACHER]: 'primary',
  [USER_ROLES.STUDENT]: 'accent',
  [USER_ROLES.PARENT]: 'secondary',
};

const STATUS_LABELS = {
  [TEACHER_APPLICATION_STATUS.PENDING]: 'Pending approval',
  [TEACHER_APPLICATION_STATUS.APPROVED]: 'Approved',
  [TEACHER_APPLICATION_STATUS.REJECTED]: 'Rejected',
};

const ROLE_FILTERS = [
  { id: 'all', label: 'All Roles' },
  { id: USER_ROLES.STUDENT, label: ROLE_LABELS[USER_ROLES.STUDENT] },
  { id: USER_ROLES.PARENT, label: ROLE_LABELS[USER_ROLES.PARENT] },
  { id: USER_ROLES.TEACHER, label: ROLE_LABELS[USER_ROLES.TEACHER] },
  { id: USER_ROLES.ADMIN, label: ROLE_LABELS[USER_ROLES.ADMIN] },
];

export default function AdminUserManagement() {
  const { currentUser, updateCurrentUserProfile } = useAuth();
  const queryClient = useQueryClient();
  const [search, setSearch] = useState('');
  const deferredSearch = useDeferredValue(search.trim());
  const [roleFilter, setRoleFilter] = useState('all');
  const [editedUser, setEditedUser] = useState(null);
  const [editForm, setEditForm] = useState({ name: '', email: '' });
  const [feedback, setFeedback] = useState(null);
  const [updatingUserId, setUpdatingUserId] = useState('');

  const queryParams = new URLSearchParams();
  if (deferredSearch) queryParams.set('search', deferredSearch);
  if (roleFilter !== 'all') queryParams.set('role', roleFilter);
  const queryString = queryParams.toString();

  const { data, isLoading, isError, error, refetch, isFetching } = useQuery({
    queryKey: ['admin-users', { search: deferredSearch, role: roleFilter }],
    queryFn: () => api.get(`/api/admin/users${queryString ? `?${queryString}` : ''}`),
    staleTime: 15000,
  });

  const users = data?.users ?? [];

  const saveMutation = useMutation({
    mutationFn: async () => {
      if (!editedUser) throw new Error('No user selected.');
      if (editedUser.id === currentUser?.id) {
        const result = await updateCurrentUserProfile({
          name: editForm.name,
          email: editForm.email,
        });
        if (!result.ok) throw new Error(result.error || 'Could not save your profile.');
        return { user: result.user };
      }

      return api.patch(`/api/admin/users/${editedUser.id}`, {
        name: editForm.name.trim(),
        email: editForm.email.trim().toLowerCase(),
      });
    },
    onSuccess: (result) => {
      const updatedUser = result?.user;
      setFeedback({
        type: 'success',
        message: updatedUser
          ? `Saved changes for ${updatedUser.name}.`
          : 'Changes saved.',
      });
      if (updatedUser) {
        setEditedUser(updatedUser);
        setEditForm({ name: updatedUser.name, email: updatedUser.email });
      }
      queryClient.invalidateQueries({ queryKey: ['admin-users'] });
    },
    onError: (mutationError) => {
      setFeedback({
        type: 'error',
        message: mutationError?.message || 'Could not save changes.',
      });
    },
  });

  const statusMutation = useMutation({
    mutationFn: ({ userId, isActive }) =>
      api.patch(`/api/admin/users/${userId}`, { isActive }),
    onMutate: ({ userId }) => {
      setUpdatingUserId(userId);
      setFeedback(null);
    },
    onSuccess: (result) => {
      const updatedUser = result?.user;
      setFeedback({
        type: 'success',
        message: updatedUser
          ? `${updatedUser.name} is now ${updatedUser.isActive ? 'active' : 'inactive'}.`
          : 'User status updated.',
      });
      if (editedUser?.id === updatedUser?.id) {
        setEditedUser(updatedUser);
      }
      queryClient.invalidateQueries({ queryKey: ['admin-users'] });
    },
    onError: (mutationError) => {
      setFeedback({
        type: 'error',
        message: mutationError?.message || 'Could not update this account.',
      });
    },
    onSettled: () => {
      setUpdatingUserId('');
    },
  });

  function openEdit(user) {
    setEditedUser(user);
    setEditForm({ name: user.name, email: user.email });
    setFeedback(null);
  }

  function closeEdit() {
    setEditedUser(null);
    setEditForm({ name: '', email: '' });
  }

  function handleSave(event) {
    event.preventDefault();
    if (!editedUser) return;
    setFeedback(null);

    if (editForm.name.trim().length < 2) {
      setFeedback({ type: 'error', message: 'Full name must be at least 2 characters.' });
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(editForm.email.trim())) {
      setFeedback({ type: 'error', message: 'Please enter a valid email address.' });
      return;
    }

    saveMutation.mutate();
  }

  function handleToggleActive(user) {
    if (user.isActive && user.id === currentUser?.id) {
      setFeedback({ type: 'error', message: 'You cannot disable your own administrator account.' });
      return;
    }
    if (
      user.isActive &&
      !window.confirm(
        `Deactivate ${user.name}? They will be signed out and will not be able to sign in until reactivated.`
      )
    ) {
      return;
    }
    statusMutation.mutate({ userId: user.id, isActive: !user.isActive });
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-6)' }}>
      <div>
        <Badge variant="neutral">User Management</Badge>
        <h1 style={{ marginTop: 'var(--space-3)', marginBottom: 4 }}>Registered Users</h1>
        <p className="text-secondary" style={{ maxWidth: '64ch', marginBottom: 0 }}>
          View, search, and update platform users. Passwords are never exposed, and role changes
          require account recreation.
        </p>
      </div>

      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 'var(--space-3)', alignItems: 'center' }}>
        <div style={{ position: 'relative', flex: '1 1 260px', minWidth: 200 }}>
          <Search
            size={16}
            style={{
              position: 'absolute',
              left: '0.75rem',
              top: '50%',
              transform: 'translateY(-50%)',
              color: 'var(--color-text-muted)',
              pointerEvents: 'none',
            }}
            aria-hidden="true"
          />
          <input
            type="search"
            className="form-input"
            placeholder="Search by name or email…"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            style={{ paddingLeft: '2.25rem' }}
            aria-label="Search users"
          />
        </div>
        <div style={{ display: 'flex', gap: 'var(--space-2)', flexWrap: 'wrap' }} role="tablist" aria-label="Filter by role">
          {ROLE_FILTERS.map((option) => (
            <button
              key={option.id}
              type="button"
              role="tab"
              aria-selected={roleFilter === option.id}
              className={`filter-pill ${roleFilter === option.id ? 'filter-pill--active' : ''}`.trim()}
              onClick={() => setRoleFilter(option.id)}
            >
              {option.label}
            </button>
          ))}
        </div>
        <Button variant="outline" size="sm" onClick={() => refetch()} disabled={isFetching}>
          {isFetching ? 'Refreshing…' : 'Refresh'}
        </Button>
      </div>

      {feedback && (
        <Alert
          variant={feedback.type === 'success' ? 'success' : 'error'}
          title={feedback.type === 'success' ? 'Changes Saved' : 'Could Not Save'}
        >
          {feedback.message}
        </Alert>
      )}

      {data?.limited && (
        <Alert variant="info" title="Showing the newest 500 users">
          Narrow your search or role filter to find older accounts.
        </Alert>
      )}

      {isLoading ? (
        <StateDisplay type="loading" title="Loading users" message="Fetching registered accounts…" />
      ) : isError ? (
        <StateDisplay
          type="error"
          title="Could not load users"
          message={error?.message || 'Please try again.'}
          actionLabel="Retry"
          onAction={() => refetch()}
        />
      ) : users.length === 0 ? (
        <StateDisplay
          type="empty"
          title="No users found"
          message="Try adjusting your search or role filter."
          actionLabel={search || roleFilter !== 'all' ? 'Show All Users' : undefined}
          onAction={
            search || roleFilter !== 'all'
              ? () => {
                  setSearch('');
                  setRoleFilter('all');
                }
              : undefined
          }
        />
      ) : (
        <Card style={{ overflowX: 'auto' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 'var(--text-sm)' }}>
            <thead>
              <tr style={{ borderBottom: '2px solid var(--color-border)' }}>
                {['Name', 'Email', 'Role', 'Status', 'Actions'].map((heading) => (
                  <th
                    key={heading}
                    style={{
                      textAlign: 'left',
                      padding: 'var(--space-2) var(--space-3)',
                      fontWeight: 700,
                      color: 'var(--color-text-secondary)',
                      fontSize: 'var(--text-xs)',
                      textTransform: 'uppercase',
                    }}
                  >
                    {heading}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {users.map((user) => (
                <tr key={user.id} style={{ borderBottom: '1px solid var(--color-border)' }}>
                  <td style={{ padding: 'var(--space-2) var(--space-3)', fontWeight: 600 }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-2)' }}>
                      <div
                        style={{
                          width: 32,
                          height: 32,
                          borderRadius: 'var(--radius-full)',
                          backgroundColor: 'var(--color-primary-soft)',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          color: 'var(--color-primary)',
                          fontSize: 'var(--text-xs)',
                          fontWeight: 800,
                        }}
                        aria-hidden="true"
                      >
                        {user.name.charAt(0).toUpperCase()}
                      </div>
                      <div>{user.name}</div>
                    </div>
                  </td>
                  <td style={{ padding: 'var(--space-2) var(--space-3)', color: 'var(--color-text-secondary)' }}>
                    {user.email}
                  </td>
                  <td style={{ padding: 'var(--space-2) var(--space-3)' }}>
                    <Badge variant={ROLE_VARIANT[user.role] || 'neutral'}>
                      {ROLE_LABELS[user.role] || user.role}
                    </Badge>
                  </td>
                  <td style={{ padding: 'var(--space-2) var(--space-3)' }}>
                    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-start', gap: 'var(--space-1)' }}>
                      <Badge variant={user.isActive ? 'secondary' : 'neutral'}>
                        {user.isActive ? 'Active' : 'Inactive'}
                      </Badge>
                      {user.role === USER_ROLES.TEACHER && (
                        <Badge
                          variant={
                            user.approvalStatus === TEACHER_APPLICATION_STATUS.APPROVED
                              ? 'secondary'
                              : user.approvalStatus === TEACHER_APPLICATION_STATUS.REJECTED
                                ? 'neutral'
                                : 'warning'
                          }
                        >
                          {STATUS_LABELS[user.approvalStatus] || 'Not submitted'}
                        </Badge>
                      )}
                    </div>
                  </td>
                  <td style={{ padding: 'var(--space-2) var(--space-3)' }}>
                    <div style={{ display: 'flex', gap: 'var(--space-2)', flexWrap: 'wrap' }}>
                      <Button size="sm" variant="outline" onClick={() => openEdit(user)}>
                        Edit
                      </Button>
                      <Button
                        size="sm"
                        variant="ghost"
                        onClick={() => handleToggleActive(user)}
                        disabled={updatingUserId === user.id || (user.isActive && user.id === currentUser?.id)}
                      >
                        {updatingUserId === user.id ? (
                          'Saving…'
                        ) : user.isActive ? (
                          <>
                            <UserX size={14} aria-hidden="true" /> Deactivate
                          </>
                        ) : (
                          <>
                            <UserCheck size={14} aria-hidden="true" /> Reactivate
                          </>
                        )}
                      </Button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </Card>
      )}

      {editedUser && (
        <Card variant="elevated" style={{ maxWidth: '560px' }}>
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: 'var(--space-3)',
              marginBottom: 'var(--space-4)',
            }}
          >
            <h2 style={{ fontSize: 'var(--text-lg)', marginBottom: 0 }}>
              Edit User: {editedUser.name}
            </h2>
            <Button variant="ghost" size="sm" onClick={closeEdit} aria-label="Close edit panel">
              <X size={16} aria-hidden="true" />
            </Button>
          </div>

          <form className="form-stack" onSubmit={handleSave} noValidate>
            <div className="form-field">
              <label className="form-label" htmlFor="edit-name">Full Name</label>
              <input
                id="edit-name"
                className="form-input"
                value={editForm.name}
                onChange={(event) =>
                  setEditForm((prev) => ({ ...prev, name: event.target.value }))
                }
              />
            </div>
            <div className="form-field">
              <label className="form-label" htmlFor="edit-email">Email Address</label>
              <input
                id="edit-email"
                type="email"
                className="form-input"
                value={editForm.email}
                onChange={(event) =>
                  setEditForm((prev) => ({ ...prev, email: event.target.value }))
                }
              />
            </div>

            <div className="form-field">
              <label className="form-label">Role</label>
              <Badge variant={ROLE_VARIANT[editedUser.role] || 'neutral'}>
                {ROLE_LABELS[editedUser.role] || editedUser.role}
              </Badge>
              <p className="text-secondary" style={{ fontSize: 'var(--text-xs)', marginTop: 'var(--space-1)', marginBottom: 0 }}>
                Role changes require account recreation. Contact the user to re-register if needed.
              </p>
            </div>

            {editedUser.role === USER_ROLES.TEACHER && (
              <div className="form-field">
                <label className="form-label">Teacher Approval Status</label>
                <Badge
                  variant={
                    editedUser.approvalStatus === TEACHER_APPLICATION_STATUS.APPROVED
                      ? 'secondary'
                      : 'warning'
                  }
                >
                  {STATUS_LABELS[editedUser.approvalStatus] || 'Not submitted'}
                </Badge>
              </div>
            )}

            <div style={{ display: 'flex', gap: 'var(--space-3)', marginTop: 'var(--space-2)', flexWrap: 'wrap' }}>
              <Button type="submit" variant="primary" size="sm" disabled={saveMutation.isPending}>
                <Save size={15} aria-hidden="true" />
                {saveMutation.isPending ? 'Saving…' : 'Save Changes'}
              </Button>
              <Button type="button" variant="outline" size="sm" onClick={closeEdit} disabled={saveMutation.isPending}>
                Cancel
              </Button>
            </div>
          </form>
        </Card>
      )}
    </div>
  );
}
