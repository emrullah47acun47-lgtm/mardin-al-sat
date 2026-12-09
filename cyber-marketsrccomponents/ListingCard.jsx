import React from 'react';
import { MessageSquare, Trash2, MapPin, Tag, Heart } from 'lucide-react';
import { db } from '../firebase';
import { doc, deleteDoc } from 'firebase/firestore';

const ListingCard = ({ item, isOwner, isFavorite, onFavorite }) => {
  const openWhatsApp = () => {
    let cleanPhone = item.phone.replace(/\D/g, '');
    if (cleanPhone.startsWith('0')) {
      cleanPhone = '90' + cleanPhone.substring(1);
    } else if (cleanPhone.startsWith('5')) {
      cleanPhone = '90' + cleanPhone;
    }
    const message = `Merhaba, ${item.title} ilanınızla ilgileniyorum.`;
    window.open(`https://wa.me/${cleanPhone}?text=${encodeURIComponent(message)}`, '_blank');
  };

  const handleDelete = async () => {
    if(window.confirm("Bu ilanı silmek istediğinize emin misiniz?")) {
        try {
          await deleteDoc(doc(db, "listings", item.id));
        } catch (error) {
          console.error("Silme hatası:", error);
        }
    }
  };

  return (
    <div className="bg-slate-900 border border-slate-800 p-4 rounded-[2rem] group hover:border-indigo-500/50 transition-all duration-500 shadow-lg relative overflow-hidden backdrop-blur-sm">

      {/* Fiyat Etiketi */}
      <div className="absolute top-4 left-4 px-3 py-1 bg-indigo-600 text-white text-xs font-black rounded-full z-10 shadow-lg">
        {item.price} ₺
      </div>

      {/* FAVORİ BUTONU (KALP) */}
      <button
        onClick={(e) => {
          e.preventDefault();
          onFavorite();
        }}
        className={`absolute top-4 right-4 p-2 rounded-full z-20 transition-all duration-300 ${
          isFavorite
          ? 'bg-red-500 text-white shadow-[0_0_15px_rgba(239,68,68,0.5)]'
          : 'bg-black/20 text-white hover:bg-white hover:text-red-500 backdrop-blur-md'
        }`}
      >
        <Heart size={18} fill={isFavorite ? "currentColor" : "none"} />
      </button>

      {/* SİLME BUTONU */}
      {isOwner && (
        <button
          onClick={handleDelete}
          className="absolute bottom-20 right-4 p-2 bg-slate-800 text-slate-400 rounded-full hover:bg-red-500 hover:text-white transition-all z-10 border border-slate-700"
        >
          <Trash2 size={14} />
        </button>
      )}

      {/* Ürün Görseli */}
      <div className="relative h-48 w-full mb-4 overflow-hidden rounded-[1.5rem]">
        <img
            src={item.imageUrl || 'https://via.placeholder.com/300x200?text=TAFO'}
            alt={item.title}
            className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-110"
        />
      </div>

      <div className="flex gap-2 mb-3">
        <span className="flex items-center gap-1 text-[9px] bg-indigo-500/10 text-indigo-400 px-2 py-1 rounded-full font-bold uppercase tracking-wider border border-indigo-500/20">
          <Tag size={10} /> {item.category || 'Genel'}
        </span>
        <span className="flex items-center gap-1 text-[9px] bg-cyan-500/10 text-cyan-400 px-2 py-1 rounded-full font-bold uppercase tracking-wider border border-cyan-500/20">
          <MapPin size={10} /> {item.city || 'Belirtilmedi'}
        </span>
      </div>

      <h3 className="text-white font-bold text-lg uppercase tracking-tight truncate mb-1">{item.title}</h3>
      <p className="text-slate-400 text-xs mb-5 line-clamp-2 leading-relaxed">{item.description}</p>

      <button
        onClick={openWhatsApp}
        className="w-full flex items-center justify-center gap-2 bg-indigo-600 text-white py-3 rounded-2xl font-black text-xs hover:bg-indigo-700 transition-all shadow-lg shadow-indigo-900/20 uppercase tracking-widest"
      >
        <MessageSquare size={16} /> İletişime Geç
      </button>
    </div>
  );
};

export default ListingCard;