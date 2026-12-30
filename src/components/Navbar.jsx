import React, { useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { Menu, X } from 'lucide-react';
import { useClinic } from '../context/ClinicContext';

export default function Navbar() {
  const { clinicInfo } = useClinic();
  const [menuOpen, setMenuOpen] = useState(false);
  const { pathname } = useLocation();

  const closeMenu = () => setMenuOpen(false);
  const clinicName = clinicInfo?.name || 'عيادة طب الأسنان';

  const isActive = (path) => pathname === path;

  return (
    <header className="sticky top-0 z-50 bg-white/95 backdrop-blur-md border-b border-slate-200/80">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
        {/* Brand */}
        <Link
          to="/"
          onClick={closeMenu}
          className="flex items-center gap-2.5 min-w-0 group"
        >
          <span className="w-9 h-9 rounded-xl bg-teal-700 text-white flex items-center justify-center shrink-0 shadow-sm">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M12 5.5c-1.5-2-4.5-2.5-6.5-1S3.5 9 4.5 12c.8 2.4 1.5 5.5 2.5 7.5.6 1.2 2 1.2 2.5-.1.7-1.9 1.3-3.9 2.5-3.9s1.8 2 2.5 3.9c.5 1.3 1.9 1.3 2.5.1 1-2 1.7-5.1 2.5-7.5 1-3 1-6-1-7.5s-5-1-6.5 1Z" />
            </svg>
          </span>
          <span className="font-bold text-base sm:text-lg text-slate-900 truncate">
            {clinicName}
          </span>
        </Link>

        {/* Desktop Nav */}
        <nav className="hidden md:flex items-center gap-1 shrink-0">
          <Link
            to="/"
            className={`px-3.5 py-2 rounded-lg text-sm font-semibold transition-colors ${
              isActive('/')
                ? 'text-teal-700 bg-teal-50'
                : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
            }`}
          >
            حجز موعد
          </Link>
          <Link
            to="/track"
            className={`px-3.5 py-2 rounded-lg text-sm font-semibold transition-colors ${
              pathname.startsWith('/track')
                ? 'text-teal-700 bg-teal-50'
                : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
            }`}
          >
            متابعة الحجز
          </Link>
          <span className="w-px h-5 bg-slate-200 mx-2" />
          <Link
            to="/reception"
            className="px-3 py-1.5 rounded-lg text-xs font-semibold text-slate-600 border border-slate-200 hover:border-slate-300 hover:text-slate-900 transition-colors"
          >
            الاستقبال
          </Link>
          <Link
            to="/doctor"
            className="px-3 py-1.5 rounded-lg text-xs font-semibold text-white bg-slate-900 hover:bg-slate-800 transition-colors"
          >
            الطبيب
          </Link>
        </nav>

        {/* Mobile Menu Button */}
        <button
          type="button"
          onClick={() => setMenuOpen(prev => !prev)}
          aria-label={menuOpen ? 'إغلاق القائمة' : 'فتح القائمة'}
          aria-expanded={menuOpen}
          className="md:hidden w-10 h-10 rounded-xl border border-slate-200 bg-white text-slate-700 flex items-center justify-center hover:bg-slate-50 active:scale-95 transition shrink-0"
        >
          {menuOpen ? <X size={20} /> : <Menu size={20} />}
        </button>
      </div>

      {/* Mobile Drawer */}
      {menuOpen && (
        <div className="md:hidden border-t border-slate-200 bg-white px-4 py-4 space-y-2 shadow-lg">
          <Link
            to="/"
            onClick={closeMenu}
            className={`block px-4 py-3 rounded-xl text-sm font-bold transition-colors ${
              isActive('/')
                ? 'bg-teal-50 text-teal-800'
                : 'text-slate-700 hover:bg-slate-50'
            }`}
          >
            حجز موعد
          </Link>
          <Link
            to="/track"
            onClick={closeMenu}
            className={`block px-4 py-3 rounded-xl text-sm font-bold transition-colors ${
              pathname.startsWith('/track')
                ? 'bg-teal-50 text-teal-800'
                : 'text-slate-700 hover:bg-slate-50'
            }`}
          >
            متابعة الحجز
          </Link>
          <div className="pt-3 mt-2 border-t border-slate-100 grid grid-cols-2 gap-2.5">
            <Link
              to="/reception"
              onClick={closeMenu}
              className="text-center py-2.5 rounded-xl text-xs font-bold text-slate-700 bg-slate-100 hover:bg-slate-200 transition-colors"
            >
              بوابة الاستقبال
            </Link>
            <Link
              to="/doctor"
              onClick={closeMenu}
              className="text-center py-2.5 rounded-xl text-xs font-bold text-white bg-slate-900 hover:bg-slate-800 transition-colors"
            >
              بوابة الطبيب
            </Link>
          </div>
        </div>
      )}
    </header>
  );
}
