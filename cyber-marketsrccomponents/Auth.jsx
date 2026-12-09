import React, { useState } from 'react';
import { auth, db } from '../firebase';
import { createUserWithEmailAndPassword, signInWithEmailAndPassword } from 'firebase/auth';
import { doc, setDoc } from 'firebase/firestore';

const Auth = ({ onLogin }) => {
  const [isLogin, setIsLogin] = useState(true);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      if (isLogin) {
        const userCredential = await signInWithEmailAndPassword(auth, email, password);
        onLogin(userCredential.user);
      } else {
        const userCredential = await createUserWithEmailAndPassword(auth, email, password);
        await setDoc(doc(db, "users", userCredential.user.uid), {
          email,
          uid: userCredential.user.uid
        });
        onLogin(userCredential.user);
      }
    } catch (error) {
      alert("Hata: Bilgilerinizi kontrol edin veya kayıt olun.");
    }
  };

  return (
    <div
      className="min-h-screen flex items-center justify-center p-4 relative font-sans overflow-hidden"
      style={{
        // Gerçek Mardin Taşı (Sarı Kalker) tonları
        backgroundColor: '#e2d1b3',
        backgroundImage: "linear-gradient(to bottom right, #e2d1b3, #d4c3a3, #c9b896)",
      }}
    >
      {/* Arka plana taş dokusu hissi veren ince bir desen katmanı */}
      <div
        className="absolute inset-0 opacity-10 pointer-events-none"
        style={{ backgroundImage: "url('https://www.transparenttextures.com/patterns/p6.png')" }}
      ></div>

      <div className="max-w-md w-full p-10 bg-white/80 backdrop-blur-lg border border-stone-300 rounded-[2.5rem] shadow-[0_25px_60px_rgba(84,68,45,0.2)] text-stone-900 relative z-10">

        <div className="text-center mb-10">
          <h1 className="text-5xl font-black text-amber-900 tracking-tighter mb-2 uppercase italic drop-shadow-sm">
            MARDİN AL SAT
          </h1>
          <div className="h-1.5 w-20 bg-amber-700/60 mx-auto rounded-full"></div>
        </div>

        <h2 className="text-sm font-black text-stone-500 mb-8 text-center uppercase tracking-[0.3em]">
          {isLogin ? 'HOŞ GELDİNİZ' : 'YENİ HESAP OLUŞTUR'}
        </h2>

        <form onSubmit={handleSubmit} className="space-y-6">
          <div>
            <label className="text-[10px] font-black text-amber-900/50 uppercase ml-2 mb-1 block tracking-widest">E-Posta</label>
            <input
              type="email"
              placeholder="örnek@gmail.com"
              className="w-full bg-stone-100/50 border border-stone-200 p-4 rounded-2xl outline-none focus:ring-2 focus:ring-amber-600 transition-all text-black font-semibold"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
            />
          </div>

          <div>
            <label className="text-[10px] font-black text-amber-900/50 uppercase ml-2 mb-1 block tracking-widest">Şifre</label>
            <input
              type="password"
              placeholder="••••••••"
              className="w-full bg-stone-100/50 border border-stone-200 p-4 rounded-2xl outline-none focus:ring-2 focus:ring-amber-600 transition-all text-black font-semibold"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
            />
          </div>

          <button className="w-full bg-amber-800 text-white py-4 rounded-2xl font-black uppercase tracking-widest hover:bg-amber-900 transition-all shadow-xl shadow-amber-900/20 active:scale-95">
            {isLogin ? 'GİRİŞ YAP' : 'KAYDI TAMAMLA'}
          </button>
        </form>

        <div className="mt-10 pt-6 border-t border-stone-200 text-center">
          <button
            className="text-amber-900 font-black hover:underline text-xs tracking-widest uppercase"
            onClick={() => setIsLogin(!isLogin)}
          >
            {isLogin ? 'Hesabın yok mu? Kayıt Ol' : 'Giriş Ekranına Dön'}
          </button>
        </div>
      </div>
    </div>
  );
};

export default Auth;