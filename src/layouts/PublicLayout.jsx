import { useEffect, useState } from 'react';
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { LogIn, LogOut, Menu, Sparkles, UserPlus, X } from 'lucide-react';
import Button from '../components/ui/Button';
import { ROLE_HOME_ROUTES, ROLE_LABELS } from '../data/demoUsers';
import { useAuth } from '../hooks/useAuth';
import { ROUTES } from '../utils/routes';
import logoUrl from '/icons/favicon.svg';
import './PublicLayout.css';

const NAV_ITEMS = [
  { label: 'Home', to: ROUTES.HOME, end: true },
  { label: 'About', to: ROUTES.ABOUT },
  { label: 'Features', to: ROUTES.FEATURES },
  { label: 'How It Works', to: ROUTES.HOW_IT_WORKS },
  { label: 'Contact', to: ROUTES.CONTACT },
];

export default function PublicLayout() {
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const { currentUser, logout } = useAuth();
  const [openForPathname, setOpenForPathname] = useState(null);
  const mobileOpen = openForPathname === pathname;

  function handleLogout() {
    logout();
    navigate(ROUTES.HOME);
  }

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'auto' });
  }, [pathname]);

  function toggleMobileMenu() {
    setOpenForPathname((prev) => (prev === pathname ? null : pathname));
  }

  return (
    <div className="public-layout">
      <a className="skip-link" href="#main-content">
        Skip to main content
      </a>

      <header className="public-navbar">
        <div className="container public-navbar__inner">
          <Link to={ROUTES.HOME} className="public-brand" aria-label="AZ Primary Drill Home">
            <img
              src={logoUrl}
              alt=""
              className="public-brand__logo"
              aria-hidden="true"
            />
            <span>
              AZ PRIMARY DRILL
              <span className="public-brand__tag">Primary 1 – 5 Learning Hub</span>
            </span>
          </Link>

          <nav className="public-nav-links" aria-label="Main navigation">
            {NAV_ITEMS.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                className={({ isActive }) =>
                  `public-nav-link ${isActive ? 'public-nav-link--active' : ''}`.trim()
                }
              >
                {item.label}
              </NavLink>
            ))}
          </nav>

          <div className="public-nav-actions">
            {currentUser ? (
              <>
                <Button to={ROLE_HOME_ROUTES[currentUser.role]} variant="primary" size="sm">
                  <Sparkles size={15} aria-hidden="true" />
                  {ROLE_LABELS[currentUser.role]} Portal
                </Button>
                <Button variant="outline" size="sm" onClick={handleLogout}>
                  <LogOut size={15} aria-hidden="true" />
                  Sign Out
                </Button>
              </>
            ) : (
              <>
                <Button to={ROUTES.LOGIN} variant="outline" size="sm">
                  <LogIn size={15} aria-hidden="true" />
                  Log In
                </Button>
                <Button to={ROUTES.REGISTER} variant="primary" size="sm">
                  <UserPlus size={15} aria-hidden="true" />
                  Get Started
                </Button>
              </>            )}
          </div>

          <button
            type="button"
            className="public-mobile-toggle"
            aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
            aria-expanded={mobileOpen}
            aria-controls="public-mobile-menu"
            onClick={toggleMobileMenu}
          >
            {mobileOpen ? <X size={20} aria-hidden="true" /> : <Menu size={20} aria-hidden="true" />}
          </button>
        </div>

        {mobileOpen && (
          <div id="public-mobile-menu" className="public-mobile-drawer">
            <div className="container">
              <nav className="public-mobile-drawer__nav" aria-label="Mobile navigation">
                {NAV_ITEMS.map((item) => (
                  <NavLink
                    key={item.to}
                    to={item.to}
                    end={item.end}
                    className={({ isActive }) =>
                      `public-nav-link ${isActive ? 'public-nav-link--active' : ''}`.trim()
                    }
                  >
                    {item.label}
                  </NavLink>
                ))}
              </nav>
              <div className="public-mobile-drawer__actions">
                {currentUser ? (
                  <>
                    <Button to={ROLE_HOME_ROUTES[currentUser.role]} variant="primary" fullWidth>
                      <Sparkles size={15} aria-hidden="true" />
                      {ROLE_LABELS[currentUser.role]} Portal
                    </Button>
                    <Button variant="outline" fullWidth onClick={handleLogout}>
                      <LogOut size={15} aria-hidden="true" />
                      Sign Out
                    </Button>
                  </>
                ) : (
                  <>
                    <Button to={ROUTES.LOGIN} variant="outline" fullWidth>
                      <LogIn size={15} aria-hidden="true" />
                      Log In
                    </Button>
                    <Button to={ROUTES.REGISTER} variant="primary" fullWidth>
                      <UserPlus size={15} aria-hidden="true" />
                      Get Started
                    </Button>
                  </>
                )}
              </div>
            </div>
          </div>
        )}
      </header>

      <main id="main-content" className="public-main">
        <Outlet />
      </main>

      <footer className="public-footer">
        <div className="container">
          <div className="public-footer__grid">
            <div>
              <Link to={ROUTES.HOME} className="public-footer__brand">
                <img src={logoUrl} alt="" width={32} height={32} aria-hidden="true" />
                <span>AZ PRIMARY DRILL</span>
              </Link>
              <p className="public-footer__desc">
                Free interactive learning, subject practice, and examination readiness for Nigerian
                primary school pupils from Primary 1 to Primary 5.
              </p>
            </div>

            <div>
              <h3 className="public-footer__heading">Explore</h3>
              <ul className="public-footer__list">
                <li>
                  <Link to={ROUTES.HOME}>Home</Link>
                </li>
                <li>
                  <Link to={ROUTES.ABOUT}>About AZ Primary Drill</Link>
                </li>
                <li>
                  <Link to={ROUTES.FEATURES}>Platform Features</Link>
                </li>
                <li>
                  <Link to={ROUTES.HOW_IT_WORKS}>How It Works</Link>
                </li>
                <li>
                  <Link to={ROUTES.CONTACT}>Contact &amp; Feedback</Link>
                </li>
              </ul>
            </div>

            <div>
              <h3 className="public-footer__heading">Classes Covered</h3>
              <ul className="public-footer__list">
                <li>Primary 1 — Early Foundations</li>
                <li>Primary 2 — Core Literacy &amp; Numeracy</li>
                <li>Primary 3 — Concept Building</li>
                <li>Primary 4 — Analytical Skills</li>
                <li>Primary 5 — Common Entrance Prep</li>
              </ul>
            </div>

            <div>
              <h3 className="public-footer__heading">Four Dedicated Roles</h3>
              <ul className="public-footer__list">
                <li>Pupil Practice &amp; Rewards</li>
                <li>Parent Progress Monitoring</li>
                <li>Teacher Class &amp; Exam Tools</li>
                <li>Administrator Management</li>
              </ul>
            </div>
          </div>

          <div className="public-footer__bottom">
            <span>© {new Date().getFullYear()} AZ Primary Drill. Free Educational Platform.</span>
            <span>
              Contact:{' '}
              <a href="mailto:abdulazizusmanaum01@gmail.com" style={{ color: 'inherit' }}>
                abdulazizusmanaum01@gmail.com
              </a>
            </span>
          </div>
        </div>
      </footer>
    </div>
  );
}
