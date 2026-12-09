import React, { useState, useRef, useEffect } from 'react';
import { MapPin, Phone, Trash2, MessageCircle, X, Heart, ChevronLeft, ChevronRight, Edit2, Check, RotateCcw, Star, ZoomIn, RefreshCw } from 'lucide-react';
import { db, auth } from '../firebase';
import { doc, deleteDoc, updateDoc, collection, query, where, getDocs, addDoc, serverTimestamp } from 'firebase/firestore';
import StarRating from './StarRating';
import ChatSystem from './ChatSystem';
import ChatList from './ChatList';
import ZoomableImageViewer from './ZoomableImageViewer';

const TradeOfferModal = ({ targetListing, onClose, onSelectTradeListing }) => {
  const [myListings, setMyListings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedId, setSelectedId] = useState(null);

  useEffect(() => {
    const fetchMyListings = async () => {
      if (!auth.currentUser) return;
      try {
        const q = query(collection(db, "listings"), where("userId", "==", auth.currentUser.uid));
        const snap = await getDocs(q);
        setMyListings(snap.docs.map(doc => ({ id: doc.id, ...doc.data() })));
      } catch (e) {
        console.error(e);
      } finally {
        setLoading(false);
      }
    };
    fetchMyListings();
  }, []);

  const handleSendOffer = () => {
    const selected = myListings.find(l => l.id === selectedId);
    if (!selected) return alert("Lütfen takas edeceğiniz ilanınızı seçin!");
    onSelectTradeListing(selected);
  };

  return (
    <div className="fixed inset-0 z-[200000] bg-black/80 flex items-center justify-center p-4">
      <div className="bg-white dark:bg-stone-900 rounded-3xl p-6 w-full max-w-sm max-h-[80vh] flex flex-col shadow-2xl border border-stone-200 dark:border-stone-800 animate-in zoom-in-95">
        <div className="flex justify-between items-center mb-4 border-b pb-3 border-stone-100 dark:border-stone-800">
          <h3 className="text-sm font-black uppercase text-amber-900 dark:text-amber-500 flex items-center gap-2">
            <RefreshCw size={18} /> Takas Teklifi Et
          </h3>
          <button onClick={onClose} className="p-1 rounded-full bg-stone-100 dark:bg-stone-800 text-stone-700 dark:text-stone-300"><X size={18} /></button>
        </div>

        <p className="text-[11px] font-bold text-stone-600 dark:text-stone-400 mb-3">
          "{targetListing.title}" ürünü için kendi ilanlarınızdan birini seçin:
        </p>

        <div className="flex-1 overflow-y-auto space-y-2 mb-4 pr-1">
          {loading ? (
            <div className="text-center py-8 text-stone-400 text-xs font-bold">İlanlarınız yükleniyor...</div>
          ) : myListings.length === 0 ? (
            <div className="text-center py-8 text-stone-500 text-xs font-bold">
              Takas teklifi edebilmek için önce bir ilan yayınlamalısınız.
            </div>
          ) : (
            myListings.map(item => (
              <div
                key={item.id}
                onClick={() => setSelectedId(item.id)}
                className={`p-3 rounded-2xl border-2 flex items-center gap-3 cursor-pointer transition-all ${
                  selectedId === item.id ? 'border-amber-800 bg-amber-50 dark:bg-amber-900/30' : 'border-stone-100 dark:border-stone-800 bg-stone-50 dark:bg-stone-800/50'
                }`}
              >
                <img src={item.imageUrl || item.images?.[0]} className="w-12 h-12 object-cover rounded-xl shrink-0" alt="img" />
                <div className="flex-1 min-w-0">
                  <h4 className="text-xs font-black truncate text-stone-900 dark:text-white uppercase">{item.title}</h4>
                  <p className="text-[10px] font-black text-amber-800 dark:text-amber-400">{item.price} ₺</p>
                </div>
              </div>
            ))
          )}
        </div>

        {myListings.length > 0 && (
          <button
            onClick={handleSendOffer}
            disabled={!selectedId}
            className="w-full bg-amber-800 dark:bg-amber-700 text-white py-4 rounded-2xl font-black text-xs uppercase disabled:opacity-50 active:scale-95 transition-all shadow-lg"
          >
            TEKLİFİ GÖNDER
          </button>
        )}
      </div>
    </div>
  );
};

const ListingCard = ({ listing, isFavorite, onToggleFavorite, initialShowDetails = false }) => {
  const [showDetails, setShowDetails] = useState(initialShowDetails);
  const [currentImgIndex, setCurrentImgIndex] = useState(0);
  const [isDeleted, setIsDeleted] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const [showChat, setShowChat] = useState(false);
  const [showChatList, setShowChatList] = useState(false);
  const [showTradeModal, setShowTradeModal] = useState(false);
  const [zoomImage, setZoomImage] = useState(null);
  const [similarListings, setSimilarListings] = useState([]);
  const [selectedSimilarListing, setSelectedSimilarListing] = useState(null);
  const [editData, setEditData] = useState({ title: listing?.title || '', price: listing?.price || 0, description: listing?.description || '', isTradeable: !!listing?.isTradeable });
  const scrollRef = useRef(null);

  useEffect(() => {
    if (!showDetails || !listing?.id) return;

    const fetchSimilar = async () => {
      try {
        const q = query(
          collection(db, "listings"),
          where("category", "==", listing.category || "Elektronik")
        );
        const snap = await getDocs(q);
        let items = snap.docs
          .map(d => ({ id: d.id, ...d.data() }))
          .filter(d => d.id !== listing.id);

        if (items.length < 3) {
          const allSnap = await getDocs(query(collection(db, "listings")));
          const fallback = allSnap.docs
            .map(d => ({ id: d.id, ...d.data() }))
            .filter(d => d.id !== listing.id);
          items = fallback;
        }

        setSimilarListings(items.slice(0, 10));
      } catch (e) {
        console.error("Similar listings error:", e);
      }
    };

    fetchSimilar();
  }, [showDetails, listing?.id, listing?.category]);

  const images = listing?.images || [listing?.imageUrl];
  if (!listing || isDeleted) return null;
  const isOwner = auth.currentUser && listing.userId === auth.currentUser.uid;

  const handleDelete = async (e) => {
    e.stopPropagation();
    if (window.confirm("İlanı silmek istediğine emin misin?")) {
      try { await deleteDoc(doc(db, "listings", listing.id)); setIsDeleted(true); } catch (e) { alert("Hata!"); }
    }
  };

  const handleUpdate = async () => {
    try {
      const oldPrice = Number(listing.price);
      const newPrice = Number(editData.price);

      await updateDoc(doc(db, "listings", listing.id), { ...editData, price: newPrice });

      if (newPrice < oldPrice) {
        try {
          const qFav = query(
            collection(db, "favorites_user"),
            where("listingId", "==", listing.id)
          );
          const snapFav = await getDocs(qFav);

          for (const favDoc of snapFav.docs) {
            const favUserId = favDoc.data().userId;
            if (favUserId && favUserId !== auth.currentUser?.uid) {
              await addDoc(collection(db, "notifications"), {
                userId: favUserId,
                type: "price_drop",
                title: "📉 Favori İlanınızda İndirim!",
                body: `"${listing.title}" ilanının fiyatı ${oldPrice} ₺ yerine ${newPrice} ₺ olarak düşürüldü!`,
                listingId: listing.id,
                isRead: false,
                createdAt: serverTimestamp()
              });
            }
          }
        } catch (ne) {
          console.error("Price drop notification error:", ne);
        }
      }

      setIsEditing(false);
      alert("Güncellendi!");
    } catch (e) { alert("Hata!"); }
  };

  const handleSelectTradeListing = async (offeredListing) => {
    setShowTradeModal(false);
    if (!auth.currentUser) return alert("Lütfen giriş yapın!");

    try {
      let currentId = null;
      const q = query(collection(db, "chats"), where("listingId", "==", listing.id), where("buyerId", "==", auth.currentUser.uid));
      const snap = await getDocs(q);

      if (!snap.empty) {
        currentId = snap.docs[0].id;
      } else {
        const newChat = await addDoc(collection(db, "chats"), {
          listingId: listing.id,
          listingTitle: listing.title,
          sellerId: listing.userId,
          buyerId: auth.currentUser.uid,
          buyerName: auth.currentUser.displayName || "Alıcı",
          participants: [listing.userId, auth.currentUser.uid],
          isPhoneRevealed: false,
          updatedAt: serverTimestamp(),
          createdAt: serverTimestamp()
        });
        currentId = newChat.id;
      }

      await addDoc(collection(db, "chats", currentId, "messages"), {
        text: `🔄 TAKAS TEKLİFİ: "${offeredListing.title}" (${offeredListing.price} ₺) ürünü ile takas teklif edildi.`,
        isTradeOffer: true,
        tradeListingId: offeredListing.id,
        tradeListingTitle: offeredListing.title,
        tradeListingImage: offeredListing.imageUrl || offeredListing.images?.[0],
        tradeListingPrice: offeredListing.price,
        senderId: auth.currentUser.uid,
        senderName: "Kullanıcı",
        createdAt: serverTimestamp()
      });

      await updateDoc(doc(db, "chats", currentId), {
        lastMessage: `🔄 Takas Teklifi: ${offeredListing.title}`,
        updatedAt: serverTimestamp()
      });

      if (listing.userId && listing.userId !== auth.currentUser.uid) {
        await addDoc(collection(db, "notifications"), {
          userId: listing.userId,
          type: "trade",
          title: "🔄 Yeni Takas Teklifi!",
          body: `"${offeredListing.title}" ürünü ile takas teklif edildi.`,
          listingId: listing.id,
          chatId: currentId,
          senderName: auth.currentUser.displayName || "Bir alıcı",
          isRead: false,
          createdAt: serverTimestamp()
        });
      }

      setShowChat(true);

    } catch (err) {
      console.error(err);
      alert("Takas teklifi gönderilemedi!");
    }
  };

  const scrollToIndex = (index) => {
    if (scrollRef.current) {
      scrollRef.current.scrollTo({ left: index * scrollRef.current.clientWidth, behavior: 'smooth' });
      setCurrentImgIndex(index);
    }
  };

  return (
    <>
      {zoomImage && (
        <ZoomableImageViewer src={zoomImage} onClose={() => setZoomImage(null)} />
      )}

      {showTradeModal && (
        <TradeOfferModal
          targetListing={listing}
          onClose={() => setShowTradeModal(false)}
          onSelectTradeListing={handleSelectTradeListing}
        />
      )}

      <div onClick={() => setShowDetails(true)} className="bg-white dark:bg-stone-900 rounded shadow-sm border border-stone-100 dark:border-stone-800 m-0.5 flex flex-col h-full relative cursor-pointer active:scale-95 transition-all overflow-hidden w-full max-w-[170px] mx-auto">
        <div className="relative h-24 w-full bg-stone-900 flex items-center justify-center">
          <img src={listing.imageUrl} className="w-full h-full object-contain" alt="img" />
          <div className="absolute top-0.5 right-0.5 bg-amber-800 text-white px-1 py-0.5 rounded-[2px] text-[6px] font-black">{listing.price} ₺</div>
          {listing.isTradeable && (
            <div className="absolute bottom-0.5 left-0.5 bg-amber-800/90 text-white px-1 py-0.5 rounded-[2px] text-[5px] font-black uppercase flex items-center gap-0.5">
              <RefreshCw size={6} /> TAKASLI
            </div>
          )}
          <button onClick={(e) => { e.stopPropagation(); onToggleFavorite(listing); }} className="absolute top-0.5 left-0.5 p-1 rounded-full bg-black/20">
            <Heart size={10} className={isFavorite ? "fill-red-500 text-red-500" : "text-white"} />
          </button>
        </div>
        <div className="p-1 flex flex-col flex-1">
          <h3 className="text-[8px] font-black text-stone-800 dark:text-stone-100 truncate uppercase mb-0.5">{listing.title}</h3>
          <div className="flex items-center gap-0.5 mb-1">
            <Star size={8} fill="#fbbf24" color="#fbbf24" />
            <span className="text-[7px] font-black text-stone-600 dark:text-stone-300">{listing.averageRating ? Number(listing.averageRating).toFixed(1) : "0.0"}</span>
          </div>
          <div className="mt-auto pt-1 border-t border-stone-50 dark:border-stone-800 flex items-center justify-between">
            <div className="text-[6px] font-bold text-stone-400 dark:text-stone-500 uppercase flex items-center"><MapPin size={6} className="mr-0.5 text-amber-700 dark:text-amber-500" />{listing.city || 'Genel'}</div>
            <div className="flex gap-1.5 items-center">
              {isOwner && <button onClick={handleDelete} className="text-red-500 p-0.5 active:scale-125 transition-transform"><Trash2 size={14} /></button>}
              <MessageCircle size={14} className="text-amber-800 dark:text-amber-500" />
            </div>
          </div>
        </div>
      </div>

      {showDetails && (
        <div className="fixed inset-0 z-[9999] flex items-end justify-center bg-black/60 backdrop-blur-sm">
          <div className="bg-white dark:bg-stone-900 w-full max-w-sm rounded-t-3xl relative shadow-2xl animate-in slide-in-from-bottom duration-300 max-h-[95vh] flex flex-col overflow-hidden border-t border-stone-200 dark:border-stone-800">
            <div className="relative h-72 w-full bg-stone-900 shrink-0">
              <button onClick={() => { setShowDetails(false); setIsEditing(false); }} className="absolute top-4 right-4 bg-white/90 text-stone-900 p-2 rounded-full z-[10001] shadow-lg active:scale-90 transition-all border border-stone-200"><X size={20} strokeWidth={3} /></button>
              <div ref={scrollRef} className="flex h-full overflow-x-auto snap-x snap-mandatory no-scrollbar" onScroll={(e) => setCurrentImgIndex(Math.round(e.target.scrollLeft / e.target.clientWidth))}>
                {images.map((img, i) => (
                  <div key={i} className="min-w-full h-full snap-center flex items-center justify-center relative cursor-zoom-in" onClick={() => setZoomImage(img)}>
                    <img src={img} className="w-full h-full object-contain" alt={`d-${i}`} />
                  </div>
                ))}
              </div>
              {currentImgIndex > 0 && <button onClick={(e) => { e.stopPropagation(); scrollToIndex(currentImgIndex - 1); }} className="absolute left-2 top-1/2 -translate-y-1/2 bg-black/20 text-white p-2 rounded-full"><ChevronLeft size={24}/></button>}
              {currentImgIndex < images.length - 1 && <button onClick={(e) => { e.stopPropagation(); scrollToIndex(currentImgIndex + 1); }} className="absolute right-2 top-1/2 -translate-y-1/2 bg-black/20 text-white p-2 rounded-full"><ChevronRight size={24}/></button>}
              <div className="absolute bottom-4 left-4 bg-black/50 text-white px-3 py-1 rounded-full text-[10px] font-black">{currentImgIndex+1} / {images.length}</div>
            </div>
            <div className="p-4 pb-12 overflow-y-auto">
              {isEditing ? (
                <div className="space-y-3">
                  <input className="w-full p-4 text-xs border border-stone-200 dark:border-stone-700 rounded-2xl font-black text-black dark:text-white bg-stone-50 dark:bg-stone-800" value={editData.title} onChange={(e) => setEditData({...editData, title: e.target.value})} />
                  <input type="number" className="w-full p-4 text-xs border border-stone-200 dark:border-stone-700 rounded-2xl font-black text-black dark:text-white bg-stone-50 dark:bg-stone-800" value={editData.price} onChange={(e) => setEditData({...editData, price: e.target.value})} />
                  <textarea className="w-full p-4 text-xs border border-stone-200 dark:border-stone-700 rounded-2xl font-black text-black dark:text-white h-24 bg-stone-50 dark:bg-stone-800" value={editData.description} onChange={(e) => setEditData({...editData, description: e.target.value})} />
                  <label className="flex items-center gap-2 p-3 bg-stone-100 dark:bg-stone-800 rounded-2xl cursor-pointer">
                    <input type="checkbox" checked={editData.isTradeable} onChange={(e) => setEditData({...editData, isTradeable: e.target.checked})} className="w-4 h-4 accent-amber-800" />
                    <span className="text-xs font-bold text-stone-800 dark:text-stone-200">Takasa Açık</span>
                  </label>
                  <button onClick={handleUpdate} className="w-full bg-green-600 text-white py-4 rounded-2xl font-black text-[12px] uppercase flex items-center justify-center gap-2 shadow-lg"><Check size={18} /> KAYDET</button>
                </div>
              ) : (
                <>
                  <div className="flex justify-between items-start mb-2">
                    <div>
                      <h2 className="text-lg font-black uppercase text-stone-900 dark:text-white leading-tight">{listing.title}</h2>
                      <p className="text-amber-800 dark:text-amber-500 font-black text-2xl mt-1">{listing.price} ₺</p>
                    </div>
                    <div className="flex gap-2">
                      {isOwner && <button onClick={() => setIsEditing(true)} className="p-3 rounded-2xl bg-stone-100 dark:bg-stone-800 text-amber-800 dark:text-amber-400"><Edit2 size={24} /></button>}
                      <button onClick={() => onToggleFavorite(listing)} className="p-3 rounded-2xl bg-stone-100 dark:bg-stone-800"><Heart size={24} className={isFavorite ? "fill-red-500 text-red-500" : "text-stone-400"} /></button>
                    </div>
                  </div>

                  {listing.isTradeable && (
                    <div className="inline-flex items-center gap-1.5 bg-amber-100 dark:bg-amber-900/40 text-amber-900 dark:text-amber-400 text-[10px] font-black px-3 py-1.5 rounded-full border border-amber-300 dark:border-amber-700 mb-3">
                      <RefreshCw size={12} /> TAKASA AÇIK İLAN
                    </div>
                  )}

                  <StarRating listingId={listing.id} currentAverage={listing.averageRating} totalCount={listing.ratingCount} totalRating={listing.totalRating} />
                  <div className="bg-stone-50 dark:bg-stone-800 p-4 rounded-2xl mb-4 mt-4 text-[12px] text-stone-600 dark:text-stone-300 whitespace-pre-wrap leading-relaxed border border-stone-100 dark:border-stone-700 italic">
                    {listing.description || "Açıklama belirtilmemiş."}
                  </div>
                  <div className="flex gap-2">
                    {!isOwner && listing.isTradeable && (
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          setShowTradeModal(true);
                        }}
                        className="flex-1 bg-amber-800 dark:bg-amber-700 text-white py-4 rounded-2xl font-black text-[11px] uppercase flex items-center justify-center gap-1.5 shadow-lg active:scale-95 transition-all"
                      >
                        <RefreshCw size={16} /> TAKAS TEKLİFİ ET
                      </button>
                    )}
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        if(isOwner) setShowChatList(true);
                        else setShowChat(true);
                      }}
                      className={`flex-1 ${isOwner ? 'bg-amber-800 dark:bg-amber-700' : 'bg-stone-900 dark:bg-stone-800'} text-white py-4 rounded-2xl font-black text-[11px] uppercase flex items-center justify-center gap-1.5 shadow-lg active:scale-95 transition-all`}
                    >
                      <MessageCircle size={16} /> {isOwner ? 'GELEN MESAJLARIM' : 'SOHBETİ BAŞLAT'}
                    </button>
                  </div>

                  {/* BENZER İLANLAR ŞERİDİ */}
                  {similarListings.length > 0 && (
                    <div className="mt-6 pt-4 border-t border-stone-100 dark:border-stone-800">
                      <h3 className="text-xs font-black uppercase text-amber-900 dark:text-amber-500 mb-3 flex items-center gap-1.5">
                        💡 Bunlar da İlginizi Çekebilir
                      </h3>
                      <div className="flex gap-2.5 overflow-x-auto no-scrollbar pb-2 pt-1">
                        {similarListings.map((simItem) => (
                          <div
                            key={simItem.id}
                            onClick={(e) => {
                              e.stopPropagation();
                              setSelectedSimilarListing(simItem);
                            }}
                            className="w-28 shrink-0 bg-stone-50 dark:bg-stone-800/60 p-2 rounded-2xl border border-stone-200 dark:border-stone-700/60 cursor-pointer active:scale-95 transition-all shadow-sm"
                          >
                            <div className="relative h-20 w-full bg-stone-900 rounded-xl overflow-hidden mb-1.5 flex items-center justify-center pointer-events-none">
                              <img src={simItem.imageUrl || simItem.images?.[0]} className="w-full h-full object-contain" alt="similar" />
                              <span className="absolute top-1 right-1 bg-amber-800 text-white text-[7px] font-black px-1 rounded">
                                {simItem.price} ₺
                              </span>
                            </div>
                            <h4 className="text-[9px] font-black uppercase truncate text-stone-900 dark:text-white leading-tight mb-0.5 pointer-events-none">
                              {simItem.title}
                            </h4>
                            <p className="text-[7px] font-bold text-stone-500 dark:text-stone-400 truncate pointer-events-none">
                              📍 {simItem.city || 'Genel'}
                            </p>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </>
              )}
            </div>
          </div>
        </div>
      )}
      {showChat && <ChatSystem listing={listing} onClose={() => setShowChat(false)} />}
      {showChatList && <ChatList listing={listing} onClose={() => setShowChatList(false)} />}
      {selectedSimilarListing && (
        <ListingCard
          listing={selectedSimilarListing}
          isFavorite={isFavorite}
          onToggleFavorite={onToggleFavorite}
          initialShowDetails={true}
        />
      )}
    </>
  );
};
export default ListingCard;