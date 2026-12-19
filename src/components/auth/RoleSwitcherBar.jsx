import { useNavigate } from 'react-router-dom';
import { Compass, RotateCcw } from 'lucide-react';
import { ROLE_LABELS, USER_ROLES } from '../../data/demoUsers';
import { useAuth } from '../../hooks/useAuth';
import Button from '../ui/Button';
import './RoleSwitcherBar.css';

const ALL_ROLES = [
  USER_ROLES.STUDENT,
  USER_ROLES.PARENT,
  USER_ROLES.TEACHER,
  USER_ROLES.ADMIN,
];

/**
 * Demo navigation strip for switching between all 4 user roles and resetting demo data.
 * Only available in development mode to prevent privilege escalation in production.
 */
export default function RoleSwitcherBar({ onResetComplete }) {
  const { currentUser, loginAsDemoRole, resetDemoData } = useAuth();
  const navigate = useNavigate();

  // Only render in development mode — never in production
  if (import.meta.env.DEV !== true) {
    return null;
  }

  async function handleSwitchRole(role) {
    const res = await loginAsDemoRole(role);
    if (res.ok) {
      navigate(res.redirectTo);
    }
  }

  function handleReset() {
    const restored = resetDemoData({ keepRole: currentUser?.role });
    if (onResetComplete) {
      onResetComplete(restored);
    }
  }

  return (
    <div className="role-switcher" role="region" aria-label="Demo role switcher">
      <span className="role-switcher__label">
        <Compass size={15} aria-hidden="true" />
        Demo Role Switcher (Dev Only):
      </span>

      <div className="role-switcher__controls">
        {ALL_ROLES.map((role) => {
          const isActive = currentUser?.role === role;
          return (
            <button
              key={role}
              type="button"
              className={`role-switcher__btn ${isActive ? 'role-switcher__btn--active' : ''}`.trim()}
              aria-pressed={isActive}
              onClick={() => handleSwitchRole(role)}
            >
              {ROLE_LABELS[role]}
            </button>
          );
        })}
        <Button variant="ghost" size="sm" onClick={handleReset} title="Reset prototype LocalStorage">
          <RotateCcw size={14} aria-hidden="true" />
          Reset Demo Data
        </Button>
      </div>
    </div>
  );
}
