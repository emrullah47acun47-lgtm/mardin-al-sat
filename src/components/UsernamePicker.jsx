import React, { useState, useEffect } from 'react';
import { db, auth } from '../firebase';
import { doc, getDoc, setDoc } from 'firebase/firestore';
import { onAuthStateChanged, updateProfile } from 'firebase/auth';
import { containsProfanity } from '../utils/filter';
import { UserCheck } from 'lucide-react';

const UsernamePicker = () => {
  const [show, setShow] = useState(false);
  const [name, setName] = useState("");
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (user) => {
      if (user) {
        try {
          const userDoc = await getDoc(doc(db, "users", user.uid));
          if (!userDoc.exists() || !userDoc.data()?.username) {
            setShow(true);
          } else {
            setShow(false);
          }
        } catch (e) {
          console.error(e);
        }
      } else {
        setShow(false);
      }
    });
    return () => unsub();
  }, []);

  const handleSave = async (e) => {
    e.preventDefault();
    const cleanName = name.trim();
    if (cleanName.length < 3) return alert("Kullanıcı adı en az 3 harf olmalıdır!");

    if (containsProfanity(cleanName)) {
      return alert("Lütfen küfür veya uygunsuz kelime içermeyen bir kullanıcı adı yazınız!");
    }

    setLoading(true);
    try {
      if (auth.currentUser) {
        await setDoc(doc(db, "users", auth.currentUser.uid), {
          username: cleanName,
          uid: auth.currentUser.uid
        }, { merge: true });

        try {
          await updateProfile(auth.currentUser, { displayName: cleanName });
        } catch (pe) {}

        setShow(false);
        window.location.reload();
      }
    } catch (err) {
      console.error(err);
      alert("Kullanıcı adı kaydedilemedi, lütfen tekrar deneyin.");
    } finally {
      setLoading(false);
    }
  };

  if (!show) return null;

  return (
    <div className="fixed inset-0 z-[300000] bg-stone-950/98 backdrop-blur-md flex items-center justify-center p-6">
      <form onSubmit={handleSave} className="bg-white dark:bg-stone-900 p-8 rounded-3xl w-full max-w-sm space-y-4 shadow-2xl border-t-8 border-amber-800 dark:border-amber-700 animate-in zoom-in-95">
        <div className="w-12 h-12 bg-amber-100 dark:bg-amber-900/40 text-amber-800 dark:text-amber-400 rounded-full flex items-center justify-center mx-auto">
          <UserCheck size={24} />
        </div>
        <h2 className="text-xl font-black text-stone-900 dark:text-white text-center uppercase">Kullanıcı Adı Belirleyin</h2>
        <p className="text-[10px] text-stone-500 dark:text-stone-400 font-bold text-center uppercase">
          İlanlarda, Şehir Kürsüsü'nde ve tüm sohbetlerde bu isminiz görünecektir. Tek seferliktir.
        </p>
        <input
          required
          className="w-full p-5 bg-stone-100 dark:bg-stone-800 rounded-2xl font-bold text-black dark:text-white outline-none border-2 border-transparent focus:border-amber-800 dark:focus:border-amber-500"
          placeholder="Kullanıcı Adınız (Örn: Mehmet47)"
          value={name}
          onChange={(e) => setName(e.target.value)}
        />
        <button disabled={loading} type="submit" className="w-full bg-stone-900 dark:bg-stone-800 text-white py-5 rounded-2xl font-black uppercase shadow-lg active:scale-95 transition-all">
          {loading ? "KAYDEDİLİYOR..." : "KAYDET VE BAŞLA"}
        </button>
      </form>
    </div>
  );
};

export default UsernamePicker;