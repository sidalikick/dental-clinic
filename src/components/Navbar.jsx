import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { Stethoscope, Menu, X } from 'lucide-react';

export default function Navbar() {
  const [clinicInfo, setClinicInfo] = useState(null);
  const [menuOpen, setMenuOpen] = useState(false);

  React.useEffect(() => {
    fetch('/api/settings/clinic-info')
      .then(res => res.json())
      .then(data => setClinicInfo(data))
      .catch(err => console.error('Error fetching clinic info:', err));
  }, []);

  const closeMenu = () => setMenuOpen(false);

  return (
    <nav className="bg-white/90 backdrop-blur-xl border-b border-slate-200/70 shadow-sm sticky top-0 z-50 py-3 px-4 sm:py-3.5 sm:px-6 mb-3 sm:mb-6">
      <div className="max-w-7xl mx-auto flex justify-between items-center gap-3">
        {/* Logo */}
        <Link to="/" onClick={closeMenu} className="flex items-center gap-2.5 group min-w-0">
          <div className="bg-gradient-to-br from-primary to-secondary p-1.5 sm:p-2 rounded-xl text-white shadow-md group-hover:scale-105 transition-transform shrink-0">
            <Stethoscope size={22} className="sm:w-6 sm:h-6" />
          </div>
          <span className="text-base sm:text-xl font-bold bg-clip-text text-transparent bg-gradient-to-r from-primary to-secondary truncate">
            {clinicInfo?.name || 'عيادة الأسنان'}
          </span>
        </Link>

        {/* Desktop Links */}
        <div className="hidden md:flex items-center gap-3 text-sm font-semibold text-slate-600 shrink-0">
          <Link to="/" className="hover:text-primary transition-colors px-3 py-2 rounded-lg hover:bg-slate-50">
            الرئيسية
          </Link>
          <Link to="/track" className="hover:text-primary transition-colors px-3 py-2 rounded-lg hover:bg-slate-50">
            متابعة حجز
          </Link>
          <span className="w-px h-6 bg-slate-200 mx-1"></span>
          <Link to="/reception" className="text-xs bg-slate-100 hover:bg-slate-200 text-slate-700 px-3 py-2 rounded-lg transition-colors">
            بوابة الاستقبال
          </Link>
          <Link to="/doctor" className="text-xs bg-primary/10 hover:bg-primary/20 text-primary px-3 py-2 rounded-lg transition-colors">
            بوابة الطبيب
          </Link>
        </div>

        {/* Mobile Menu Toggle */}
        <button
          type="button"
          onClick={() => setMenuOpen(prev => !prev)}
          aria-label={menuOpen ? 'إغلاق القائمة' : 'فتح القائمة'}
          className="md:hidden p-2 rounded-xl bg-slate-100/80 text-slate-700 hover:bg-slate-200/80 active:scale-95 transition-all shrink-0"
        >
          {menuOpen ? <X size={22} /> : <Menu size={22} />}
        </button>
      </div>

      {/* Mobile Dropdown Menu */}
      {menuOpen && (
        <div className="md:hidden mt-3 pt-3 border-t border-slate-200/70 flex flex-col gap-2 text-sm font-semibold text-slate-700">
          <Link to="/" onClick={closeMenu} className="px-3.5 py-2.5 rounded-xl bg-slate-50 hover:bg-slate-100 hover:text-primary transition-colors">
            الرئيسية
          </Link>
          <Link to="/track" onClick={closeMenu} className="px-3.5 py-2.5 rounded-xl bg-slate-50 hover:bg-slate-100 hover:text-primary transition-colors">
            متابعة حجز
          </Link>
          <div className="grid grid-cols-2 gap-2 pt-2 border-t border-slate-200/60">
            <Link to="/reception" onClick={closeMenu} className="text-center text-xs bg-slate-100 hover:bg-slate-200 text-slate-700 px-3 py-2.5 rounded-xl transition-colors">
              بوابة الاستقبال
            </Link>
            <Link to="/doctor" onClick={closeMenu} className="text-center text-xs bg-primary/10 hover:bg-primary/20 text-primary px-3 py-2.5 rounded-xl transition-colors">
              بوابة الطبيب
            </Link>
          </div>
        </div>
      )}
    </nav>
  );
}

