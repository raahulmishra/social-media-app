import React, {
  useContext,
  useState,
} from 'react';
import {
  useLocation,
  useNavigate,
} from 'react-router-dom';
import { AuthContext } from '../context/AuthContext';
import {
  Home,
  LogOut,
  Menu,
  MessageCircle,
  PlusSquare,
  Search,
  User,
  X,
} from 'lucide-react';

export default function Navbar() {
  const { user, logout } = useContext(AuthContext);
  const navigate = useNavigate();
  const location = useLocation();
  const [menuOpen, setMenuOpen] = useState(false);

  const profilePath = `/profile/${user?.username}`;

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const openSearch = () => {
    navigate('/explore');
    setMenuOpen(false);
  };

  const scrollToCreatePost = () => {
    if (location.pathname !== '/') {
      navigate('/?create=1');
      return;
    }

    document
      .getElementById('create-post')
      ?.scrollIntoView({ behavior: 'smooth' });

    window.dispatchEvent(new Event('open-create-post'));
  };

  const isActive = (path) => {
    if (path === profilePath) {
      return location.pathname.startsWith('/profile');
    }

    return location.pathname === path;
  };

  const navItems = [
    {
      icon: Home,
      label: 'Home',
      path: '/',
      onClick: () => navigate('/'),
    },
    {
      icon: Search,
      label: 'Search',
      path: '/explore',
      onClick: openSearch,
    },
    {
      icon: MessageCircle,
      label: 'Messages',
      path: '/chat',
      onClick: () => navigate('/chat'),
    },
    {
      icon: PlusSquare,
      label: 'Create',
      path: '/create',
      onClick: scrollToCreatePost,
    },
    {
      icon: User,
      label: 'Profile',
      path: profilePath,
      onClick: () => navigate(profilePath),
    },
  ];

  return (
    <>
      <header className="fixed left-0 right-0 top-0 z-50 border-b border-gray-200 bg-white md:left-20 lg:left-64">
        <div className="mx-auto flex h-16 max-w-5xl items-center justify-between px-4">
          <button
            type="button"
            onClick={() => navigate('/')}
            className="flex items-center gap-3"
          >
            <span className="gray-logo-mark h-9 w-9 rounded-xl" />
            <span className="gray-brand text-lg">
              GRAY
            </span>
          </button>

          <button
            type="button"
            onClick={() => setMenuOpen(!menuOpen)}
            className="rounded-full p-2 text-gray-700 hover:bg-gray-100 md:hidden"
          >
            {menuOpen ? <X size={24} /> : <Menu size={24} />}
          </button>
        </div>

        {menuOpen && (
          <div className="border-t border-gray-200 bg-white px-4 py-3 md:hidden">
            <button
              type="button"
              onClick={handleLogout}
              className="flex w-full items-center gap-3 rounded-lg px-3 py-2 text-sm font-semibold text-red-500 hover:bg-red-50"
            >
              <LogOut size={20} />
              Logout
            </button>
          </div>
        )}
      </header>

      <aside className="fixed bottom-0 left-0 top-0 z-40 hidden border-r border-gray-200 bg-white md:block md:w-20 lg:w-64">
        <div className="flex h-full flex-col px-3 py-6">
          <button
            type="button"
            onClick={() => navigate('/')}
            className="mb-10 hidden items-center gap-3 px-3 text-left lg:flex"
          >
            <span className="gray-logo-mark" />
            <span className="gray-brand text-xl">
              GRAY
            </span>
          </button>

          <button
            type="button"
            onClick={() => navigate('/')}
            className="mb-8 flex h-12 w-12 items-center justify-center rounded-xl text-gray-950 hover:bg-gray-100 lg:hidden"
          >
            <span className="gray-logo-mark h-10 w-10 rounded-xl" />
          </button>

          <div className="space-y-2">
            {navItems.map((item) => {
              const Icon = item.icon;
              const active = isActive(item.path);

              return (
                <button
                  key={item.label}
                  type="button"
                  onClick={item.onClick}
                  className={`flex w-full items-center gap-4 rounded-lg px-3 py-3 text-left text-sm font-semibold transition ${
                    active
                      ? 'bg-gray-100 text-gray-950'
                      : 'text-gray-700 hover:bg-gray-100'
                  }`}
                  title={item.label}
                >
                  <Icon size={24} />

                  <span className="hidden lg:inline">
                    {item.label}
                  </span>
                </button>
              );
            })}
          </div>

          <button
            type="button"
            onClick={handleLogout}
            className="mt-auto flex w-full items-center gap-4 rounded-lg px-3 py-3 text-left text-sm font-semibold text-red-500 hover:bg-red-50"
            title="Logout"
          >
            <LogOut size={24} />

            <span className="hidden lg:inline">
              Logout
            </span>
          </button>
        </div>
      </aside>

      <nav className="fixed bottom-0 left-0 right-0 z-50 border-t border-gray-200 bg-white md:hidden">
        <div className="grid h-16 grid-cols-5 items-center">
          {navItems
            .slice(0, 5)
            .map((item) => {
              const Icon = item.icon;
              const active = isActive(item.path);

              return (
                <button
                  key={item.label}
                  type="button"
                  onClick={item.onClick}
                  className={`flex h-full items-center justify-center ${
                    active ? 'text-gray-950' : 'text-gray-500'
                  }`}
                  title={item.label}
                >
                  <Icon size={25} />
                </button>
              );
            })}
        </div>
      </nav>
    </>
  );
}
