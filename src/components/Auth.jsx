import React, { useState } from 'react';
import { auth, db } from '../firebase';
import {
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  updateProfile
} from 'firebase/auth';
import { doc, setDoc } from 'firebase/firestore';
import { Heart, Loader2, Mail, Lock, User, UserPlus, LogIn, ShieldCheck } from 'lucide-react';
import { filterProfanity, containsProfanity } from '../utils/filter';

const Auth = ({ onLogin }) => {
  const [isLogin, setIsLogin] = useState(true);
  const [username, setUsername] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);

  // E-POSTA VE KULLANICI ADI İLE GİRİŞ / KAYIT
  const handleSubmit = async (e) => {
    e.preventDefault();
    const cleanEmail = email.trim();
    const cleanPass = password.trim();
    const cleanUser = username.trim();

    if (!cleanEmail || !cleanPass) return alert("Lütfen e-posta ve şifrenizi giriniz!");
    if (cleanPass.length < 6) return alert("Şifre en az 6 karakter olmalıdır!");

    if (!isLogin && cleanUser) {
      if (cleanUser.length < 3) return alert("Kullanıcı adı en az 3 karakter olmalıdır!");
      if (containsProfanity(cleanUser)) return alert("Lütfen küfür içermeyen uygun bir kullanıcı adı seçiniz!");
    }

    setLoading(true);
    try {
      if (isLogin) {
        const userCredential = await signInWithEmailAndPassword(auth, cleanEmail, cleanPass);
        if (typeof onLogin === 'function') {
          onLogin(userCredential.user);
        }
      } else {
        const userCredential = await createUserWithEmailAndPassword(auth, cleanEmail, cleanPass);
        const user = userCredential.user;
        const finalName = filterProfanity(cleanUser || cleanEmail.split('@')[0]);

        await setDoc(doc(db, "users", user.uid), {
          email: cleanEmail,
          username: finalName,
          uid: user.uid,
          createdAt: new Date().toISOString()
        }, { merge: true });

        try {
          await updateProfile(user, { displayName: finalName });
        } catch (pe) {}

        if (typeof onLogin === 'function') {
          onLogin(user);
        }
      }
    } catch (error) {
      console.error("Auth error:", error);
      let msg = "✨ Bilgileri kontrol edip tekrar deneyiniz.";
      if (error.code === 'auth/wrong-password') msg = "🔑 Şifreniz hatalı.";
      if (error.code === 'auth/user-not-found') msg = "👤 Bu e-posta ile kayıtlı kullanıcı bulunamadı.";
      if (error.code === 'auth/email-already-in-use') msg = "⚠️ Bu e-posta adresi zaten kayıtlı. Giriş yapabilirsiniz.";
      if (error.code === 'auth/invalid-email') msg = "📧 Geçerli bir e-posta adresi giriniz.";
      alert(msg);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center p-4 sm:p-6 bg-stone-100 dark:bg-stone-950 font-sans transition-colors">
      <div className="max-w-md w-full p-8 sm:p-10 bg-white dark:bg-stone-900 rounded-[3.5rem] shadow-2xl border border-stone-200 dark:border-stone-800 animate-in zoom-in-95 relative overflow-hidden">

        {/* Logo & Başlık */}
        <div className="text-center mb-8">
          <div className="bg-amber-50 dark:bg-amber-900/40 w-16 h-16 rounded-full flex items-center justify-center mx-auto mb-4 border border-amber-200 dark:border-amber-800 shadow-sm">
            <Heart size={32} className="text-amber-800 dark:text-amber-500 fill-amber-800 dark:fill-amber-500" />
          </div>
          <h1 className="text-3xl font-black text-amber-900 dark:text-amber-500 uppercase italic tracking-tight">HIZLI PAZAR</h1>
          <p className="text-[10px] font-bold text-stone-500 dark:text-stone-400 mt-1 uppercase tracking-wider flex items-center justify-center gap-1">
            <ShieldCheck size={14} className="text-green-600" /> Güvenli İkinci El Alım & Satım
          </p>
        </div>

        {/* GİRİŞ / KAYIT MODU SEKMEDEN SEÇİMİ */}
        <div className="flex bg-stone-100 dark:bg-stone-800 p-1.5 rounded-2xl mb-6 border border-stone-200 dark:border-stone-700">
          <button
            type="button"
            onClick={() => setIsLogin(true)}
            className={`flex-1 py-3 rounded-xl font-black text-xs uppercase flex items-center justify-center gap-1.5 transition-all cursor-pointer ${
              isLogin ? 'bg-white dark:bg-stone-900 text-stone-900 dark:text-white shadow-md' : 'text-stone-500 dark:text-stone-400'
            }`}
          >
            <LogIn size={15} /> Giriş Yap
          </button>
          <button
            type="button"
            onClick={() => setIsLogin(false)}
            className={`flex-1 py-3 rounded-xl font-black text-xs uppercase flex items-center justify-center gap-1.5 transition-all cursor-pointer ${
              !isLogin ? 'bg-amber-800 dark:bg-amber-700 text-white shadow-md' : 'text-stone-500 dark:text-stone-400'
            }`}
          >
            <UserPlus size={15} /> Kayıt Ol
          </button>
        </div>

        {/* FORMU DOLDURMA */}
        <form onSubmit={handleSubmit} className="space-y-4">
          {/* KAYIT OLURKEN KULLANICI ADI GİRİŞİ */}
          {!isLogin && (
            <div className="space-y-1 animate-in fade-in">
              <label className="text-[10px] font-black uppercase text-stone-500 dark:text-stone-400 pl-2">
                Kullanıcı Adı (İsim / Rumuz)
              </label>
              <div className="relative">
                <User className="absolute left-4 top-1/2 -translate-y-1/2 text-amber-800 dark:text-amber-500" size={16} />
                <input
                  type="text"
                  placeholder="Kullanıcı Adınız (Örn: Mehmet47)"
                  className="w-full p-4 pl-11 bg-stone-50 dark:bg-stone-800 border border-stone-200 dark:border-stone-700/60 rounded-2xl text-black dark:text-white font-bold text-xs outline-none focus:ring-2 ring-amber-500 placeholder-stone-400"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  required={!isLogin}
                />
              </div>
            </div>
          )}

          <div className="space-y-1">
            <label className="text-[10px] font-black uppercase text-stone-500 dark:text-stone-400 pl-2">
              E-Posta Adresi
            </label>
            <div className="relative">
              <Mail className="absolute left-4 top-1/2 -translate-y-1/2 text-amber-800 dark:text-amber-500" size={16} />
              <input
                type="email"
                autoComplete="email"
                placeholder="ornek@mail.com"
                className="w-full p-4 pl-11 bg-stone-50 dark:bg-stone-800 border border-stone-200 dark:border-stone-700/60 rounded-2xl text-black dark:text-white font-bold text-xs outline-none focus:ring-2 ring-amber-500 placeholder-stone-400"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
              />
            </div>
          </div>

          <div className="space-y-1">
            <label className="text-[10px] font-black uppercase text-stone-500 dark:text-stone-400 pl-2">
              Şifre
            </label>
            <div className="relative">
              <Lock className="absolute left-4 top-1/2 -translate-y-1/2 text-amber-800 dark:text-amber-500" size={16} />
              <input
                type="password"
                placeholder="••••••••"
                className="w-full p-4 pl-11 bg-stone-50 dark:bg-stone-800 border border-stone-200 dark:border-stone-700/60 rounded-2xl text-black dark:text-white font-bold text-xs outline-none focus:ring-2 ring-amber-500 placeholder-stone-400"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
              />
            </div>
          </div>

          <button
            disabled={loading}
            type="submit"
            className="w-full bg-stone-900 dark:bg-stone-800 hover:bg-black text-white py-5 rounded-2xl font-black text-xs uppercase shadow-xl active:scale-95 transition-all cursor-pointer border border-transparent dark:border-stone-700 flex items-center justify-center gap-2 mt-2"
          >
            {loading ? (
              <Loader2 size={18} className="animate-spin" />
            ) : (
              isLogin ? 'Uygulamaya Giriş Yap' : 'Hesabımı Oluştur ve Başla'
            )}
          </button>
        </form>

        <p className="text-[9px] font-bold text-stone-400 dark:text-stone-500 text-center mt-6 uppercase">
          🔒 Tüm işlemleriniz 256-bit SSL ve Firebase Güvencesindedir.
        </p>
      </div>
    </div>
  );
};

export default Auth;