import React from 'react';
import { ShoppingBag, PlusSquare, LogOut, User } from 'lucide-react';
import { Link } from 'react-router-dom';
import { auth } from '../firebase';
import { signOut } from 'firebase/auth';

const Navbar = ({ user }) => {
  const handleLogout = () => {
    if (window.confirm("Çıkış yapmak istediğinize emin misiniz?")) {
      signOut(auth);
    }
  };

  return (
    <nav className="bg-slate-950/80 border-b border-slate-800 p-4 flex justify-between items-center sticky top-0 z-50 backdrop-blur-xl">
      {/* Logo Bölümü */}
      <Link to="/" className="flex items-center gap-2 text-indigo-400 font-black text-3xl tracking-tighter uppercase italic">
        <ShoppingBag className="text-indigo-500" size={28} /> TAFO
      </Link>

      <div className="flex items-center gap-4">
        {/* Kullanıcı Bilgisi (Sadece giriş yapılmışsa) */}
        {user && (
          <div className="hidden md:flex items-center gap-3 text-[10px] text-slate-400 bg-slate-900 px-4 py-2 rounded-2xl border border-slate-800">
            <div className="flex items-center gap-1.5 font-bold uppercase text-indigo-400">
              <User size={12} />
              {user.email.split('@')[0]}
            </div>
          </div>
        )}

        {/* İlan Verme Butonu */}
        <Link
          to="/ilan-ver"
          className="flex items-center gap-2 bg-indigo-600 text-white px-5 py-2.5 rounded-2xl text-xs font-black hover:bg-indigo-700 transition-all shadow-lg shadow-indigo-900/40 uppercase tracking-widest"
        >
          <PlusSquare size={18} /> İLAN YAYINLA
        </Link>

        {/* Çıkış Butonu */}
        {user && (
          <button
            onClick={handleLogout}
            className="p-2.5 text-slate-500 hover:text-red-400 hover:bg-red-500/10 rounded-2xl transition-all border border-transparent hover:border-red-500/20"
            title="Güvenli Çıkış"
          >
            <LogOut size={22} />
          </button>
        )}
      </div>
    </nav>
  );
};

export default Navbar;