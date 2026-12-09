import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { auth } from '../firebase';
import { User, LogOut, Package, ChevronDown, PlusSquare } from 'lucide-react';

const Navbar = () => {
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const navigate = useNavigate();

  const handleLogout = async () => {
    await auth.signOut();
    navigate('/');
    setIsMenuOpen(false);
  };

  return (
    <nav className="flex justify-between items-center p-4 bg-amber-900 text-white shadow-lg sticky top-0 z-50">
      {/* Sol Taraf - Logo */}
      <Link to="/" className="text-xl font-black italic tracking-tighter uppercase hover:opacity-80 transition-opacity">
        HIZLI PAZAR
      </Link>

      {/* Sağ Taraf - Butonlar */}
      <div className="flex items-center gap-3">

        {/* İLAN YAYINLA BUTONU (Geri Geldi!) */}
        <Link
          to="/ilan-ver"
          className="flex items-center gap-2 bg-indigo-600 text-white px-5 py-2.5 rounded-2xl text-xs font-black hover:bg-indigo-700 shadow-lg transition-all active:scale-95 uppercase tracking-tighter"
        >
          <PlusSquare size={18} />
          <span>İLAN YAYINLA</span>
        </Link>

        {/* Hesabım Menüsü */}
        <div className="relative">
          <button
            onClick={() => setIsMenuOpen(!isMenuOpen)}
            className="flex items-center gap-2 bg-amber-800 px-4 py-2.5 rounded-2xl hover:bg-amber-700 transition-all border border-amber-700/50 shadow-md"
          >
            <User size={18} />
            <ChevronDown size={14} className={`transition-transform duration-300 ${isMenuOpen ? 'rotate-180' : ''}`} />
          </button>

          {/* Açılır Menü (Dropdown) */}
          {isMenuOpen && (
            <div className="absolute right-0 mt-3 w-52 bg-white rounded-3xl shadow-2xl border border-stone-100 overflow-hidden text-stone-800 animate-in fade-in zoom-in duration-200">
              <div className="p-4 border-b border-stone-50 bg-stone-50/50">
                <p className="text-[10px] font-black text-stone-400 uppercase tracking-widest">Kullanıcı Paneli</p>
              </div>

              <Link
                to="/hesabim"
                className="flex items-center gap-3 px-5 py-4 hover:bg-amber-50 transition-colors text-sm font-bold text-stone-700"
                onClick={() => setIsMenuOpen(false)}
              >
                <Package size={18} className="text-amber-700" />
                İlanlarım
              </Link>

              <button
                onClick={handleLogout}
                className="w-full flex items-center gap-3 px-5 py-4 hover:bg-red-50 text-red-600 transition-colors text-sm font-bold border-t border-stone-50"
              >
                <LogOut size={18} />
                Çıkış Yap
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Menü dışına tıklandığında kapatmak için */}
      {isMenuOpen && (
        <div className="fixed inset-0 z-[-1]" onClick={() => setIsMenuOpen(false)}></div>
      )}
    </nav>
  );
};

export default Navbar;