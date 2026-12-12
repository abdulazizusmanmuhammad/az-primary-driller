import { useState } from 'react';
import { Save, Search, X } from 'lucide-react';
import Alert from '../../components/ui/Alert';
import Badge from '../../components/ui/Badge';
import Button from '../../components/ui/Button';
import Card from '../../components/ui/Card';
import StateDisplay from '../../components/ui/StateDisplay';
import {
  ROLE_LABELS,
  TEACHER_APPLICATION_STATUS,
  USER_ROLES,
} from '../../data/demoUsers';
import { useAuth } from '../../hooks/useAuth';
import '../public/PublicPages.css';

const ROLE_VARIANT = {
  [USER_ROLES.ADMIN]: 'neutral',
  [USER_ROLES.TEACHER]: 'primary',
  [USER_ROLES.STUDENT]: 'accent',
  [USER_ROLES.PARENT]: 'secondary',
};

const ROLE_FILTERS = [
  { id: 'all', label: 'All Roles' },
  { id: USER_ROLES.STUDENT, label: ROLE_LABELS[USER_ROLES.STUDENT] },
  { id: USER_ROLES.PARENT, label: ROLE_LABELS[USER_ROLES.PARENT] },
  { id: USER_ROLES.TEACHER, label: ROLE_LABELS[USER_ROLES.TEACHER] },
  { id: USER_ROLES.ADMIN, label: ROLE_LABELS[USER_ROLES.ADMIN] },
];

export default function AdminUserManagement() {
  const { users, updateUserById } = useAuth();
  const [search, setSearch] = useState('');
  const [roleFilter, setRoleFilter] = useState('all');
  const [editedUser, setEditedUser] = useState(null);
  const [editForm, setEditForm] = useState({ name: '', email: '' });
  const [editError, setEditError] = useState('');
  const [editSuccess, setEditSuccess] = useState('');

  const normalizedQuery = search.trim().toLowerCase();
  const visible = users.filter((user) => {
    const matchesSearch =
      !normalizedQuery ||
      user.name.toLowerCase().includes(normalizedQuery) ||
      user.email.toLowerCase().includes(normalizedQuery);
    const matchesRole = roleFilter === 'all' || user.role === roleFilter;
    return matchesSearch && matchesRole;
  });

  function openEdit(user) {
    setEditedUser(user);
    setEditForm({ name: user.name, email: user.email });
    setEditError('');
    setEditSuccess('');
  }

  function closeEdit() {
    setEditedUser(null);
    setEditForm({ name: '', email: '' });
    setEditError('');
    setEditSuccess('');
  }

  function handleSave(event) {
    event.preventDefault();
    if (!editedUser) return;
    setEditError('');
    setEditSuccess('');

    const result = updateUserById({
      userId: editedUser.id,
      updates: editForm,
    });

    if (!result.ok) {
      setEditError(result.error || 'Could not save changes.');
      return;
    }

    setEditedUser(result.user);
    setEditSuccess(`Saved changes for ${result.user.name}.`);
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
      </div>

      {editSuccess && <Alert variant="success" title="Changes Saved">{editSuccess}</Alert>}
      {editError && <Alert variant="error" title="Could Not Save">{editError}</Alert>}

      {visible.length === 0 ? (
        <StateDisplay
          type="empty"
          title="No users found"
          message="Try adjusting your search or role filter."
          actionLabel="Show All Users"
          onAction={() => {
            setSearch('');
            setRoleFilter('all');
          }}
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
              {visible.map((user) => (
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
                    {user.role === USER_ROLES.TEACHER ? (
                      <Badge
                        variant={
                          user.approvalStatus === TEACHER_APPLICATION_STATUS.APPROVED
                            ? 'secondary'
                            : user.approvalStatus === TEACHER_APPLICATION_STATUS.REJECTED
                              ? 'neutral'
                              : 'warning'
                        }
                      >
                        {user.approvalStatus || 'pending'}
                      </Badge>
                    ) : (
                      <Badge variant="secondary">
                        {user.isActive !== false ? 'Active' : 'Inactive'}
                      </Badge>
                    )}
                  </td>
                  <td style={{ padding: 'var(--space-2) var(--space-3)' }}>
                    <Button size="sm" variant="outline" onClick={() => openEdit(user)}>
                      Edit
                    </Button>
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
                  {editedUser.approvalStatus || 'pending'}
                </Badge>
              </div>
            )}

            <div style={{ display: 'flex', gap: 'var(--space-3)', marginTop: 'var(--space-2)', flexWrap: 'wrap' }}>
              <Button type="submit" variant="primary" size="sm">
                <Save size={15} aria-hidden="true" />
                Save Changes
              </Button>
              <Button type="button" variant="outline" size="sm" onClick={closeEdit}>
                Cancel
              </Button>
            </div>
          </form>
        </Card>
      )}
    </div>
  );
}
