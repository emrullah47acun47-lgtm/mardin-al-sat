import React, { useState, useEffect } from 'react';
import { db, auth } from '../firebase';
import { collection, query, where, onSnapshot, doc, deleteDoc } from 'firebase/firestore';
import { X, MessageCircle, ChevronRight, User, Trash2 } from 'lucide-react';
import ChatSystem from './ChatSystem';

const ChatList = ({ listing, onClose, isInboxMode = false }) => {
  const [chats, setChats] = useState([]);
  const [selectedChat, setSelectedChat] = useState(null);

  useEffect(() => {
    const currentUser = auth.currentUser;
    if (!currentUser) return;

    let q;
    if (listing?.id) {
      q = query(collection(db, "chats"), where("listingId", "==", listing.id));
    } else {
      // Genel DM Kutusu: Kullanıcının katıldığı (satıcı veya alıcı olduğu) tüm sohbetler
      q = query(collection(db, "chats"), where("participants", "array-contains", currentUser.uid));
    }

    const unsubscribe = onSnapshot(q, (snapshot) => {
      const data = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
      data.sort((a, b) => (b.updatedAt?.seconds || 0) - (a.updatedAt?.seconds || 0));
      setChats(data);
    });

    return () => unsubscribe();
  }, [listing?.id, isInboxMode]);

  const handleDeleteChat = async (e, chatId) => {
    e.stopPropagation();
    if (window.confirm("Bu sohbeti silmek istediğinizden emin misiniz?")) {
      try {
        await deleteDoc(doc(db, "chats", chatId));
      } catch (err) {
        console.error(err);
        alert("Sohbet silinemedi!");
      }
    }
  };

  if (selectedChat) {
    return (
      <ChatSystem
        listing={listing || { id: selectedChat.listingId, title: selectedChat.listingTitle, userId: selectedChat.sellerId }}
        onClose={() => setSelectedChat(null)}
        chatFromList={selectedChat}
      />
    );
  }

  const currentUser = auth.currentUser;

  return (
    <div className={`${isInboxMode ? 'p-2' : 'fixed inset-0 z-[100000] bg-white dark:bg-stone-900 flex flex-col animate-in slide-in-from-bottom'}`}>
      {!isInboxMode && (
        <div className="pt-16 pb-4 px-4 border-b flex items-center justify-between bg-amber-800 text-white shadow-xl">
          <button onClick={onClose} className="p-2 bg-amber-900/50 rounded-full"><X size={24} /></button>
          <div className="flex-1 text-center"><h3 className="text-sm font-black uppercase">İlan Mesajları</h3></div>
          <div className="w-10"></div>
        </div>
      )}

      {isInboxMode && (
        <h2 className="text-sm font-black text-amber-900 dark:text-amber-500 p-3 uppercase italic flex items-center gap-2">
          <MessageCircle size={20} /> Mesajlarım (DM)
        </h2>
      )}

      <div className="flex-1 overflow-y-auto bg-stone-50 dark:bg-stone-950 rounded-2xl">
        {chats.length === 0 ? (
          <div className="flex flex-col items-center justify-center h-64 text-stone-400 dark:text-stone-600">
            <MessageCircle size={48} className="mb-2 opacity-20" />
            <p className="font-bold text-xs">Henüz hiç mesajınız yok.</p>
          </div>
        ) : (
          chats.map(chat => {
            const isBuyer = currentUser && chat.buyerId === currentUser.uid;
            const partnerName = isBuyer ? (chat.sellerName || 'Satıcı') : (chat.buyerName || 'Alıcı');

            return (
              <div
                key={chat.id}
                onClick={() => setSelectedChat(chat)}
                className="p-4 border-b border-stone-100 dark:border-stone-800 bg-white dark:bg-stone-900 flex items-center justify-between active:bg-stone-50 dark:active:bg-stone-800 transition-colors cursor-pointer"
              >
                <div className="flex items-center gap-3 min-w-0 flex-1 mr-2">
                  <div className="bg-amber-50 dark:bg-amber-900/30 p-3 rounded-full text-amber-800 dark:text-amber-400 shrink-0">
                    <User size={20}/>
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between">
                      <h4 className="text-xs font-black text-stone-900 dark:text-white uppercase truncate">{partnerName}</h4>
                      <span className="text-[8px] font-bold text-amber-800 dark:text-amber-400 uppercase truncate max-w-[90px]">{chat.listingTitle}</span>
                    </div>
                    <p className="text-[10px] text-stone-500 dark:text-stone-400 font-bold truncate mt-0.5">{chat.lastMessage || 'Konuşma başlatıldı'}</p>
                  </div>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <button
                    onClick={(e) => handleDeleteChat(e, chat.id)}
                    className="p-2 text-stone-400 hover:text-red-500 active:scale-125 transition-all"
                    title="Sohbeti Sil"
                  >
                    <Trash2 size={16} />
                  </button>
                  <ChevronRight size={18} className="text-stone-300 dark:text-stone-600" />
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
};

export default ChatList;