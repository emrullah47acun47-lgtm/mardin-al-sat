import React, { useState, useEffect } from 'react';
import { db, auth } from './firebase';
import { collection, onSnapshot, query, where, updateDoc, doc, addDoc, setDoc, deleteDoc, serverTimestamp, orderBy } from 'firebase/firestore';
import { Search, Home, PlusSquare, List, Heart, Moon, Sun, Bell, X, MessageCircle } from 'lucide-react';
import { AdMob, BannerAdSize, BannerAdPosition } from '@capacitor-community/admob';

import ListingCard from './components/ListingCard';
import ListingForm from './components/ListingForm';
import Auth from './components/Auth';
import ChatList from './components/ChatList';
import CityFeed from './components/CityFeed';
import UsernamePicker from './components/UsernamePicker';

export const sendNotification = async ({ userId, type, title, body, listingId, chatId, senderName }) => {
  if (!userId || !auth.currentUser || userId === auth.currentUser.uid) return;
  try {
    await addDoc(collection(db, "notifications"), {
      userId,
      type,
      title,
      body: body || "",
      listingId: listingId || null,
      chatId: chatId || null,
      senderName: senderName || "Kullanıcı",
      isRead: false,
      createdAt: serverTimestamp()
    });
  } catch (e) {
    console.error("sendNotification error:", e);
  }
};

function App() {
  const [listings, setListings] = useState([]);
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("Hepsi");
  const [activeTab, setActiveTab] = useState("home");
  const [user, setUser] = useState(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [notifications, setNotifications] = useState([]);
  const [showNotifications, setShowNotifications] = useState(false);
  const [latestToast, setLatestToast] = useState(null);

  const [darkMode, setDarkMode] = useState(() => {
    return localStorage.getItem("darkMode") === "true";
  });
  const [favorites, setFavorites] = useState(() => {
    const saved = localStorage.getItem("favorites");
    return saved ? JSON.parse(saved) : [];
  });

  const categories = ["Hepsi", "Elektronik", "Vasıta", "Emlak", "Giyim", "Diğer"];

  useEffect(() => {
    if (darkMode) {
      document.documentElement.classList.add("dark");
    } else {
      document.documentElement.classList.remove("dark");
    }
    localStorage.setItem("darkMode", darkMode ? "true" : "false");
  }, [darkMode]);

  useEffect(() => {
    const startAds = async () => {
      try {
        await AdMob.initialize();
        await AdMob.showBanner({
          adId: 'ca-app-pub-5989754791518120/3884489439',
          adSize: BannerAdSize.ADAPTIVE_BANNER,
          position: BannerAdPosition.TOP_CENTER,
          margin: 0,
          isTesting: false
        });
      } catch (e) { console.log(e); }
    };
    startAds();

    const unsubscribeAuth = auth.onAuthStateChanged((u) => {
      setUser(u);
      setAuthLoading(false);
    });

    const q = query(collection(db, "listings"), orderBy("createdAt", "desc"));
    const unsubscribeListings = onSnapshot(q, (snapshot) => {
      setListings(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() })));
    });

    return () => { unsubscribeAuth(); unsubscribeListings(); };
  }, []);

  // BİLDİRİMLERİ DİNLE
  useEffect(() => {
    if (!user) return;
    const qNotif = query(collection(db, "notifications"), where("userId", "==", user.uid));
    const unsubscribeNotif = onSnapshot(qNotif, (snapshot) => {
      const data = snapshot.docs.map(d => ({ id: d.id, ...d.data() }));
      data.sort((a, b) => (b.createdAt?.seconds || 0) - (a.createdAt?.seconds || 0));
      setNotifications(data);

      const unreadList = data.filter(n => !n.isRead);
      if (unreadList.length > 0) {
        const newest = unreadList[0];
        const nowSec = Math.floor(Date.now() / 1000);
        if (newest.createdAt?.seconds && (nowSec - newest.createdAt.seconds) < 15) {
          setLatestToast(newest);
          setTimeout(() => setLatestToast(null), 4000);
        }
      }
    });

    return () => unsubscribeNotif();
  }, [user]);

  const toggleFavorite = (item) => {
    const id = typeof item === 'object' ? item.id : item;
    const isFav = favorites.includes(id);

    setFavorites(prev => {
      const newFavs = prev.includes(id) ? prev.filter(f => f !== id) : [...prev, id];
      localStorage.setItem("favorites", JSON.stringify(newFavs));
      return newFavs;
    });

    if (user) {
      const favDocRef = doc(db, "favorites_user", `${user.uid}_${id}`);
      if (!isFav) {
        setDoc(favDocRef, {
          userId: user.uid,
          listingId: id,
          createdAt: serverTimestamp()
        }, { merge: true }).catch(console.error);

        if (typeof item === 'object' && item.userId && item.userId !== user.uid) {
          sendNotification({
            userId: item.userId,
            type: "favorite",
            title: "❤️ İlanınız Favorilendi!",
            body: `"${item.title}" ilanınız favorilere eklendi.`,
            listingId: item.id,
            senderName: user.displayName || "Bir alıcı"
          });
        }
      } else {
        deleteDoc(favDocRef).catch(console.error);
      }
    }
  };

  const markAsRead = async (notif) => {
    try {
      if (!notif.isRead) {
        await updateDoc(doc(db, "notifications", notif.id), { isRead: true });
      }
    } catch (e) { console.error(e); }
  };

  const markAllAsRead = async () => {
    try {
      const unread = notifications.filter(n => !n.isRead);
      for (const n of unread) {
        await updateDoc(doc(db, "notifications", n.id), { isRead: true });
      }
    } catch (e) { console.error(e); }
  };

  const unreadCount = notifications.filter(n => !n.isRead).length;

  const filteredListings = listings.filter(item => {
    const term = searchTerm.toLowerCase();
    const matchesSearch = item.title?.toLowerCase().includes(term) ||
                          item.description?.toLowerCase().includes(term) ||
                          item.city?.toLowerCase().includes(term);
    const matchesCategory = selectedCategory === "Hepsi" || item.category === selectedCategory;
    return matchesSearch && matchesCategory;
  });

  if (authLoading) return <div className="min-h-screen flex items-center justify-center font-black text-amber-900 text-xs">YÜKLENİYOR...</div>;
  if (!user) return <Auth />;

  return (
    <div className="min-h-screen bg-stone-50 text-stone-900 dark:bg-stone-950 dark:text-stone-100 pb-28 transition-colors duration-300">
      {/* İLK GİRİŞTE KULLANICI ADI İSTEME MODALI */}
      <UsernamePicker />

      {/* CANLI TOAST BİLDİRİM BANNER'I */}
      {latestToast && (
        <div
          onClick={() => { markAsRead(latestToast); setLatestToast(null); setShowNotifications(true); }}
          className="fixed top-14 left-4 right-4 z-[200000] max-w-md mx-auto bg-stone-900 text-white p-4 rounded-2xl shadow-2xl border border-amber-500 flex items-center justify-between animate-in slide-in-from-top duration-300 cursor-pointer"
        >
          <div className="flex items-center gap-3 min-w-0">
            <span className="text-xl">
              {latestToast.type === 'message' ? '💬' : latestToast.type === 'favorite' ? '❤️' : latestToast.type === 'price_drop' ? '📉' : '🔄'}
            </span>
            <div className="min-w-0">
              <h4 className="text-xs font-black truncate uppercase text-amber-400">{latestToast.title}</h4>
              <p className="text-[10px] font-bold text-stone-300 truncate">{latestToast.body}</p>
            </div>
          </div>
          <button onClick={(e) => { e.stopPropagation(); setLatestToast(null); }} className="p-1 rounded-full text-stone-400"><X size={16} /></button>
        </div>
      )}

      {/* BİLDİRİM MODALI */}
      {showNotifications && (
        <div className="fixed inset-0 z-[200000] bg-black/80 flex items-center justify-center p-4">
          <div className="bg-white dark:bg-stone-900 rounded-3xl p-6 w-full max-w-sm max-h-[80vh] flex flex-col shadow-2xl border border-stone-200 dark:border-stone-800 animate-in zoom-in-95">
            <div className="flex justify-between items-center mb-4 border-b pb-3 border-stone-100 dark:border-stone-800">
              <h3 className="text-sm font-black uppercase text-amber-900 dark:text-amber-500 flex items-center gap-2">
                <Bell size={18} /> Bildirimler ({notifications.length})
              </h3>
              <div className="flex items-center gap-2">
                {unreadCount > 0 && (
                  <button onClick={markAllAsRead} className="text-[9px] font-bold text-amber-800 dark:text-amber-400 underline">
                    Tümünü Oku
                  </button>
                )}
                <button onClick={() => setShowNotifications(false)} className="p-1 rounded-full bg-stone-100 dark:bg-stone-800 text-stone-700 dark:text-stone-300">
                  <X size={18} />
                </button>
              </div>
            </div>

            <div className="flex-1 overflow-y-auto space-y-2 pr-1">
              {notifications.length === 0 ? (
                <div className="text-center py-12 text-stone-400 text-xs font-bold">Henüz bildiriminiz yok.</div>
              ) : (
                notifications.map(notif => (
                  <div
                    key={notif.id}
                    onClick={() => markAsRead(notif)}
                    className={`p-3 rounded-2xl border transition-all cursor-pointer ${
                      !notif.isRead ? 'bg-amber-50 dark:bg-amber-950/40 border-amber-300 dark:border-amber-700' : 'bg-stone-50 dark:bg-stone-800/50 border-stone-100 dark:border-stone-800'
                    }`}
                  >
                    <div className="flex items-start justify-between">
                      <span className="text-xs font-black text-stone-900 dark:text-white flex items-center gap-1.5">
                        {notif.type === 'message' && '💬'}
                        {notif.type === 'favorite' && '❤️'}
                        {notif.type === 'price_drop' && '📉'}
                        {notif.type === 'trade' && '🔄'}
                        {notif.title}
                      </span>
                      {!notif.isRead && <span className="w-2 h-2 rounded-full bg-red-600 shrink-0 mt-1" />}
                    </div>
                    <p className="text-[10px] font-bold text-stone-600 dark:text-stone-300 mt-1">{notif.body}</p>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}

      {/* 1. REKLAM İÇİN TERTEMİZ 50PX BOŞLUĞU */}
      <div className="h-[50px] w-full bg-white dark:bg-stone-900"></div>

      {activeTab === "home" && (
        <div className="bg-white dark:bg-stone-900 sticky top-0 z-[100] shadow-sm p-3 border-b border-stone-200 dark:border-stone-800">
          {/* 2. LOGO, KARANLIK MOD, BİLDİRİM ZİLİ VE ŞEHİR KÜRSÜSÜ */}
          <div className="flex items-center justify-between mb-2 px-1 max-w-md mx-auto">
            <div className="flex items-center gap-1.5">
              <button
                onClick={() => setShowNotifications(true)}
                className="p-2 rounded-xl bg-stone-100 dark:bg-stone-800 text-stone-700 dark:text-amber-400 active:scale-90 transition-all border border-stone-200 dark:border-stone-700 relative"
                title="Bildirimler"
              >
                <Bell size={18} />
                {unreadCount > 0 && (
                  <span className="absolute -top-1 -right-1 bg-red-600 text-white text-[9px] font-black w-4 h-4 rounded-full flex items-center justify-center animate-pulse">
                    {unreadCount > 9 ? '9+' : unreadCount}
                  </span>
                )}
              </button>

              <button
                onClick={() => setActiveTab(activeTab === 'city_feed' ? 'home' : 'city_feed')}
                className={`p-2 px-2.5 rounded-xl font-black text-[10px] uppercase flex items-center gap-1 active:scale-90 transition-all border ${
                  activeTab === 'city_feed' ? 'bg-amber-800 text-white border-amber-700' : 'bg-amber-100 dark:bg-amber-900/40 text-amber-900 dark:text-amber-300 border-amber-300 dark:border-amber-700'
                }`}
                title="Şehir Kürsüsü"
              >
                📢 KÜRSÜ
              </button>
            </div>

            <h1 onClick={() => setActiveTab("home")} className="text-xl font-black text-amber-900 dark:text-amber-500 italic tracking-tighter uppercase cursor-pointer">HIZLI PAZAR</h1>

            <button
              onClick={() => setDarkMode(!darkMode)}
              className="p-2 rounded-xl bg-stone-100 dark:bg-stone-800 text-stone-700 dark:text-amber-400 active:scale-90 transition-all border border-stone-200 dark:border-stone-700"
              title={darkMode ? "Gündüz Modu" : "Gece Modu"}
            >
              {darkMode ? <Sun size={18} /> : <Moon size={18} />}
            </button>
          </div>

          {/* 3. ARAMA ÇUBUĞU */}
          <div className="relative mb-2 max-w-md mx-auto">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-amber-800 dark:text-amber-500 opacity-60" size={14} />
            <input
              type="text" placeholder="İlan, açıklama veya şehir ara..."
              className="w-full bg-stone-100 dark:bg-stone-800 rounded-xl py-2 pl-9 pr-4 text-[11px] font-bold text-black dark:text-white outline-none border border-transparent dark:border-stone-700"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
          </div>

          {/* KATEGORİLER */}
          <div className="flex gap-1.5 overflow-x-auto no-scrollbar max-w-md mx-auto px-1">
            {categories.map(cat => (
              <button key={cat} onClick={() => setSelectedCategory(cat)}
                className={`px-3 py-1.5 rounded-full text-[8px] font-black uppercase whitespace-nowrap transition-all ${selectedCategory === cat ? 'bg-amber-800 text-white' : 'bg-white dark:bg-stone-800 text-stone-500 dark:text-stone-300 border border-stone-100 dark:border-stone-700'}`}
              >{cat}</button>
            ))}
          </div>
        </div>
      )}

      {/* İÇERİK ALANI (VİTRİN) */}
      <div className="max-w-md mx-auto px-1 mt-2">
        {activeTab === "home" && (
          <div className="grid grid-cols-2 gap-1">
            {filteredListings.length > 0 ? (
              filteredListings.map(l => <ListingCard key={l.id} listing={l} isFavorite={favorites.includes(l.id)} onToggleFavorite={toggleFavorite} />)
            ) : (
              <div className="col-span-2 text-center py-20 text-stone-400 dark:text-stone-500 text-[10px] font-bold uppercase italic">İlan bulunamadı.</div>
            )}
          </div>
        )}

        {/* ŞEHİR KÜRSÜSÜ TABI */}
        {activeTab === "city_feed" && (
          <CityFeed />
        )}

        {/* FAVORİLER TABI */}
        {activeTab === "favorites" && (
          <div>
            <h2 className="text-sm font-black text-amber-900 dark:text-amber-500 p-3 uppercase italic">Favorilerim</h2>
            <div className="grid grid-cols-2 gap-1">
              {listings.filter(l => favorites.includes(l.id)).map(l => <ListingCard key={l.id} listing={l} isFavorite={true} onToggleFavorite={toggleFavorite} />)}
            </div>
          </div>
        )}

        {/* MESAJLARIM (DM KUTUSU) TABI */}
        {activeTab === "messages" && (
          <ChatList isInboxMode={true} />
        )}

        {/* İLANLARIM TABI */}
        {activeTab === "listings" && (
          <div>
            <h2 className="text-sm font-black text-amber-900 dark:text-amber-500 p-3 uppercase italic">İlanlarım</h2>
            <div className="grid grid-cols-2 gap-1">
              {listings.filter(l => l.userId === user.uid).map(l => <ListingCard key={l.id} listing={l} isFavorite={favorites.includes(l.id)} onToggleFavorite={toggleFavorite} />)}
            </div>
          </div>
        )}

        {/* İLAN EKLEME TABI */}
        {activeTab === "add" && <div className="p-2"><ListingForm onComplete={() => setActiveTab("home")} /></div>}
      </div>

      {/* ALT NAVİGASYON MENÜSÜ */}
      <div className="fixed bottom-0 left-0 right-0 bg-white dark:bg-stone-900 border-t border-stone-200 dark:border-stone-800 h-14 flex justify-around items-center z-[1000] px-1 shadow-lg">
        <button onClick={() => setActiveTab("home")} className={`flex flex-col items-center flex-1 ${activeTab === "home" ? 'text-amber-800 dark:text-amber-500' : 'text-stone-400 dark:text-stone-500'}`}>
          <Home size={18} /><span className="text-[7px] font-black uppercase mt-0.5">Vitrin</span>
        </button>
        <button onClick={() => setActiveTab("favorites")} className={`flex flex-col items-center flex-1 ${activeTab === "favorites" ? 'text-amber-800 dark:text-amber-500' : 'text-stone-400 dark:text-stone-500'}`}>
          <Heart size={18} className={activeTab === "favorites" ? "fill-amber-800 dark:fill-amber-500" : ""} /><span className="text-[7px] font-black uppercase mt-0.5">Favoriler</span>
        </button>
        <div className="flex-1 flex justify-center -mt-8">
          <button onClick={() => setActiveTab("add")} className="bg-amber-800 dark:bg-amber-700 text-white p-3 rounded-xl shadow-lg border-2 border-white dark:border-stone-800 active:scale-90 transition-all">
            <PlusSquare size={22} />
          </button>
        </div>
        <button onClick={() => setActiveTab("messages")} className={`flex flex-col items-center flex-1 ${activeTab === "messages" ? 'text-amber-800 dark:text-amber-500' : 'text-stone-400 dark:text-stone-500'}`}>
          <MessageCircle size={18} /><span className="text-[7px] font-black uppercase mt-0.5">Mesajlarım</span>
        </button>
        <button onClick={() => setActiveTab("listings")} className={`flex flex-col items-center flex-1 ${activeTab === "listings" ? 'text-amber-800 dark:text-amber-500' : 'text-stone-400 dark:text-stone-500'}`}>
          <List size={18} /><span className="text-[7px] font-black uppercase mt-0.5">İlanlarım</span>
        </button>
      </div>
    </div>
  );
}

export default App;