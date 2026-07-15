import React from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useTheme } from '../context/ThemeContext.tsx';
import { Shield, Network, MapPin, Eye, Activity, Sun, Moon, User, ShieldAlert } from 'lucide-react';

const Navbar: React.FC = () => {
  const { theme, toggleTheme, setTheme } = useTheme();
  const location = useLocation();
  const navigate = useNavigate();

  const handleRoleChange = (role: 'citizen' | 'officer') => {
    if (role === 'citizen') {
      setTheme('light');
      navigate('/shield');
    } else {
      setTheme('dark');
      navigate('/command-center');
    }
  };

  const navItems = [
    { path: '/', label: 'Home', icon: Shield },
    { path: '/shield', label: 'Fraud Shield', icon: ShieldAlert },
    { path: '/currency', label: 'Currency Scanner', icon: Eye },
    { path: '/network-graph', label: 'Network Graph', icon: Network },
    { path: '/crime-map', label: 'Crime Map', icon: MapPin },
    { path: '/command-center', label: 'Command Center', icon: Activity },
  ];

  return (
    <header className="sticky top-0 z-50 w-full border-b border-slate-200 dark:border-slate-800 bg-white/80 dark:bg-slate-900/80 backdrop-blur-md transition-colors duration-300">
      {/* Tricolor Accent Line */}
      <div className="h-[3px] w-full flex">
        <div className="h-full w-1/3 bg-[#FF9933]"></div> {/* Saffron */}
        <div className="h-full w-1/3 bg-[#FFFFFF]"></div> {/* White */}
        <div className="h-full w-1/3 bg-[#138808]"></div> {/* Green */}
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex h-16 items-center justify-between">
          {/* Logo */}
          <div className="flex items-center">
            <Link to="/" className="flex items-center gap-2 group">
              <div className="p-1.5 bg-brand-navy dark:bg-brand-teal rounded-lg text-white group-hover:scale-105 transition-transform duration-200">
                <Shield className="h-5 w-5" />
              </div>
              <span className="font-mono text-xl font-bold tracking-tight text-brand-navy dark:text-white">
                SHIELD<span className="text-brand-teal">WIRE</span>
              </span>
            </Link>
          </div>

          {/* Desktop Navigation */}
          <nav className="hidden md:flex space-x-1 lg:space-x-2">
            {navItems.map((item) => {
              const Icon = item.icon;
              const isActive = location.pathname === item.path;
              return (
                <Link
                  key={item.path}
                  to={item.path}
                  className={`flex items-center gap-1.5 px-3 py-2 rounded-lg text-sm font-medium transition-all duration-200 cursor-pointer ${
                    isActive
                      ? 'bg-slate-100 dark:bg-slate-800 text-brand-navy dark:text-brand-teal font-semibold'
                      : 'text-slate-600 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-800/50 hover:text-slate-900 dark:hover:text-white'
                  }`}
                >
                  <Icon className="h-4 w-4" />
                  <span>{item.label}</span>
                </Link>
              );
            })}
          </nav>

          {/* Right side options: Theme toggle, Role Switcher */}
          <div className="flex items-center gap-3">
            {/* Theme Toggle */}
            <button
              onClick={toggleTheme}
              className="p-2 rounded-lg text-slate-500 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
              title="Toggle Theme"
            >
              {theme === 'dark' ? <Sun className="h-5 w-5" /> : <Moon className="h-5 w-5" />}
            </button>

            {/* Quick Role Switcher */}
            <div className="flex bg-slate-100 dark:bg-slate-800 p-0.5 rounded-lg border border-slate-200 dark:border-slate-700">
              <button
                onClick={() => handleRoleChange('citizen')}
                className={`flex items-center gap-1 px-3 py-1 rounded-md text-xs font-semibold transition-all duration-200 cursor-pointer ${
                  theme === 'light'
                    ? 'bg-white text-brand-navy shadow-sm'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                <User className="h-3 w-3" />
                <span>Citizen</span>
              </button>
              <button
                onClick={() => handleRoleChange('officer')}
                className={`flex items-center gap-1 px-3 py-1 rounded-md text-xs font-semibold transition-all duration-200 cursor-pointer ${
                  theme === 'dark'
                    ? 'bg-brand-navy dark:bg-slate-700 text-white shadow-sm'
                    : 'text-slate-500 hover:text-brand-navy'
                }`}
              >
                <Shield className="h-3 w-3" />
                <span>Officer</span>
              </button>
            </div>
          </div>
        </div>
      </div>
    </header>
  );
};

export default Navbar;
