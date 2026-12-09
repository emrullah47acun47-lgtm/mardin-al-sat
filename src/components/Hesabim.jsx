import React, { useEffect, useState } from 'react';
import { db, auth } from '../firebase';
import { collection, query, where, getDocs, deleteDoc, doc } from 'firebase/firestore';
import { useNavigate } from 'react-router-dom';
import { Trash2, ArrowLeft, X, Package, Loader2 } from 'lucide-react';

const Hesabim = () => {
  const [myListings, setMyListings] = useState([]);
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();

  useEffect(() => {
    const fetchMyListings = async () => {
      try {
        if (!auth.currentUser) {
          navigate('/'); // Giriş yoksa ana sayfaya at
          return;
        }

        // Sadece senin ID'ne sahip olan ilanları getirir
        const q = query(
          collection(db, "listings"),
          where("userId", "==", auth.currentUser.uid)
        );

        const querySnapshot = await getDocs(q);
        const data = querySnapshot.docs.map(doc => ({
          id: doc.id,
          ...doc.data()
        }));

        setMyListings(data);
      } catch (error) {
        console.error("Hata:", error);
      } finally {
        setLoading(false);
      }
    };

    fetchMyListings();
  }, [navigate]);

  const handleDelete = async (id) => {
    if (window.confirm("Bu ilanı silmek istediğinize emin misiniz?")) {
      try {
        await deleteDoc(doc(db, "listings", id));
        setMyListings(myListings.filter(item => item.id !== id));
        alert("İlan başarıyla silindi.");
      } catch (error) {
        alert("Silme hatası oluştu.");
      }
    }
  };

  return (
    <div className="min-h-screen bg-stone-50 flex flex-col">
      {/* Üst Bar - Geri Gitme ve Kapatma */}
      <div className="flex items-center justify-between p-4 bg-white shadow-sm border-b border-stone-100 sticky top-0 z-50">
        <div className="flex items-center gap-4">
          <button
            onClick={() => navigate('/')}
            className="p-2 hover:bg-stone-100 rounded-xl text-amber-900 transition-all"
          >
            <ArrowLeft size={24} />
          </button>
          <h1 className="text-xl font-black text-amber-900 uppercase tracking-tighter">İLANLARIM</h1>
        </div>
        <button
          onClick={() => navigate('/')}
          className="p-2 hover:bg-red-50 rounded-xl text-gray-400 hover:text-red-600 transition-all"
        >
          <X size={24} />
        </button>
      </div>

      {/* İçerik Alanı */}
      <div className="p-4 max-w-2xl mx-auto w-full">
        {loading ? (
          <div className="flex flex-col items-center justify-center pt-20">
            <Loader2 className="animate-spin text-amber-700" size={40} />
            <p className="mt-4 text-stone-400 font-bold">Yükleniyor...</p>
          </div>
        ) : myListings.length === 0 ? (
          <div className="text-center pt-20 bg-white p-10 rounded-[2.5rem] border border-stone-100 shadow-sm">
            <Package size={60} className="mx-auto text-stone-200 mb-4" />
            <p className="text-stone-500 font-bold text-lg">Henüz bir ilanınız yok.</p>
            <button
              onClick={() => navigate('/ilan-ver')}
              className="mt-6 bg-amber-800 text-white px-6 py-3 rounded-2xl font-black uppercase text-xs tracking-widest"
            >
              HEMEN İLAN VER
            </button>
          </div>
        ) : (
          <div className="grid gap-4">
            {myListings.map(listing => (
              <div key={listing.id} className="bg-white p-4 rounded-3xl shadow-sm border border-stone-100 flex items-center gap-4">
                <img
                  src={listing.imageUrl}
                  className="w-20 h-20 object-cover rounded-2xl bg-stone-100"
                  alt="ürün"
                  onError={(e) => { e.target.src = 'https://via.placeholder.com/150'; }}
                />
                <div className="flex-1">
                  <h3 className="font-bold text-stone-800 line-clamp-1">{listing.title}</h3>
                  <p className="text-amber-600 font-black">{listing.price} ₺</p>
                </div>
                <button
                  onClick={() => handleDelete(listing.id)}
                  className="p-3 text-red-500 hover:bg-red-50 rounded-full transition-colors"
                >
                  <Trash2 size={22} />
                </button>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

export default Hesabim;