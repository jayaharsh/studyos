import { useState, useRef, useEffect } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { Icon } from '../ui/Icon';
import { Avatar } from '../ui/Avatar';
import { Wordmark } from './Wordmark';
import { useAuth } from '../../contexts/AuthContext';
import { signOut } from '../../lib/auth';

const TABS = [
  { id: 'home', path: '/', label: 'Home', icon: 'home' },
  { id: 'courses', path: '/courses', label: 'Courses', icon: 'library' },
  { id: 'plan', path: '/plan', label: 'Plan', icon: 'calendar' },
  { id: 'progress', path: '/progress', label: 'Progress', icon: 'line-chart' },
];

export function Navbar() {
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const { profile } = useAuth();
  const [unread] = useState(2);
  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const onClickOutside = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) setMenuOpen(false);
    };
    document.addEventListener('mousedown', onClickOutside);
    return () => document.removeEventListener('mousedown', onClickOutside);
  }, []);

  const handleSignOut = async () => {
    setMenuOpen(false);
    try {
      await signOut();
    } finally {
      navigate('/login', { replace: true });
    }
  };

  const isActive = (tab: typeof TABS[number]) => {
    if (tab.id === 'home') return pathname === '/';
    if (tab.id === 'courses') return pathname.startsWith('/courses');
    return pathname.startsWith(tab.path);
  };

  return (
    <header className="sticky top-0 z-40 bg-bg/80 backdrop-blur-xl border-b border-border">
      <div className="max-w-[1240px] mx-auto px-6 h-14 flex items-center gap-6">
        <Wordmark />

        {/* Desktop nav */}
        <nav className="hidden md:flex items-center gap-1 bg-elev border border-border rounded-xl px-1.5 py-1 ml-2">
          {TABS.map((tab) => {
            const active = isActive(tab);
            return (
              <button
                key={tab.id}
                onClick={() => navigate(tab.path)}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-[13px] font-medium transition-all ${
                  active
                    ? 'bg-brand/15 text-brand'
                    : 'text-ink4 hover:text-ink hover:bg-white/5'
                }`}
              >
                <Icon name={tab.icon} size={14} />
                {tab.label}
              </button>
            );
          })}
        </nav>

        <div className="ml-auto flex items-center gap-3">
          <button className="relative text-ink4 hover:text-ink transition-colors">
            <Icon name="bell" size={18} />
            {unread > 0 && (
              <span className="absolute -top-0.5 -right-0.5 w-2 h-2 bg-brand rounded-full" />
            )}
          </button>
          <div className="relative" ref={menuRef}>
            <button
              onClick={() => setMenuOpen((o) => !o)}
              className="hover:opacity-80 transition-opacity block"
            >
              <Avatar name={profile?.name ?? 'Student'} size={30} />
            </button>

            {menuOpen && (
              <div className="absolute right-0 mt-2 w-48 bg-elev border border-border rounded-xl shadow-lg overflow-hidden py-1 z-50">
                <div className="px-3 py-2 border-b border-border">
                  <p className="text-[13px] font-medium text-ink truncate">{profile?.name ?? 'Student'}</p>
                  <p className="text-[11px] text-ink4">
                    {profile?.grade ? `Grade ${profile.grade}` : 'Student'}
                    {profile?.board ? ` · ${profile.board}` : ''}
                  </p>
                </div>
                <button
                  onClick={() => { setMenuOpen(false); navigate('/settings'); }}
                  className="w-full flex items-center gap-2.5 px-3 py-2 text-[13px] text-ink2 hover:bg-white/5 transition-colors"
                >
                  <Icon name="settings" size={15} />
                  Settings
                </button>
                <button
                  onClick={() => void handleSignOut()}
                  className="w-full flex items-center gap-2.5 px-3 py-2 text-[13px] text-danger hover:bg-danger/10 transition-colors"
                >
                  <Icon name="log-out" size={15} />
                  Sign out
                </button>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Mobile nav */}
      <nav className="md:hidden flex items-center gap-1 overflow-x-auto px-4 pb-2 scrollbar-hide">
        {TABS.map((tab) => {
          const active = isActive(tab);
          return (
            <button
              key={tab.id}
              onClick={() => navigate(tab.path)}
              className={`flex-shrink-0 flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-[12px] font-medium transition-all ${
                active
                  ? 'bg-brand/15 text-brand'
                  : 'text-ink4 hover:text-ink hover:bg-white/5'
              }`}
            >
              <Icon name={tab.icon} size={13} />
              {tab.label}
            </button>
          );
        })}
      </nav>
    </header>
  );
}
