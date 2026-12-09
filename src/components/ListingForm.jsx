import React, { useState } from 'react';
import { db, auth } from '../firebase';
import { collection, addDoc, serverTimestamp } from 'firebase/firestore';
import { X, Plus, Camera, Loader2, MapPin, RefreshCw } from 'lucide-react';
import ZoomableImageViewer from './ZoomableImageViewer';

const ListingForm = ({ onComplete }) => {
  const [formData, setFormData] = useState({
    title: '', price: '', description: '', phone: '', category: 'Elektronik', city: '', isTradeable: false
  });
  const [images, setImages] = useState([]);
  const [loading, setLoading] = useState(false);
  const [zoomImage, setZoomImage] = useState(null);

  const compressImage = (base64Str) => {
    return new Promise((resolve) => {
      const img = new Image();
      img.src = base64Str;
      img.onload = () => {
        const canvas = document.createElement('canvas');
        const MAX_WIDTH = 500;
        let width = img.width;
        let height = img.height;
        if (width > height) {
          if (width > MAX_WIDTH) { height *= MAX_WIDTH / width; width = MAX_WIDTH; }
        } else {
          if (height > MAX_WIDTH) { width *= MAX_WIDTH / height; height = MAX_WIDTH; }
        }
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        ctx.drawImage(img, 0, 0, width, height);
        resolve(canvas.toDataURL('image/jpeg', 0.5));
      };
    });
  };

  const handleImageChange = (e) => {
    const files = Array.from(e.target.files);
    files.forEach(file => {
      const reader = new FileReader();
      reader.onloadend = async () => {
        const compressed = await compressImage(reader.result);
        setImages(prev => [...prev, compressed].slice(0, 10));
      };
      reader.readAsDataURL(file);
    });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (images.length < 1) return alert("✨ En az 1 fotoğraf ekleyelim!");

    setLoading(true);
    try {
      await addDoc(collection(db, "listings"), {
        ...formData,
        price: Number(formData.price),
        images: images,
        imageUrl: images[0],
        userId: auth.currentUser?.uid || 'anonim',
        createdAt: serverTimestamp(),
        totalRating: 0,
        ratingCount: 0,
        averageRating: 0
      });

      alert("🎉 İlanınız başarıyla eklendi!");
      window.location.reload();
      if (onComplete) onComplete();

    } catch (err) {
      console.error("Firestore Hatası:", err);
      alert("İlan atılamadı: " + err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="p-4 bg-white dark:bg-stone-900 min-h-screen pb-24 text-black dark:text-white font-sans">
      {zoomImage && (
        <ZoomableImageViewer src={zoomImage} onClose={() => setZoomImage(null)} />
      )}

      <h2 className="text-xl font-black mb-6 uppercase italic flex items-center gap-2">
        <Camera size={24} className="text-amber-800 dark:text-amber-500" /> İLAN OLUŞTUR
      </h2>

      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="bg-stone-50 dark:bg-stone-800 p-3 rounded-2xl border-2 border-dashed border-stone-200 dark:border-stone-700">
            <div className="grid grid-cols-4 gap-2 mb-2">
                {images.map((img, i) => (
                    <div key={i} className="relative h-20 bg-white dark:bg-stone-900 rounded-lg overflow-hidden border shadow-sm border-stone-200 dark:border-stone-700">
                        <img src={img} className="w-full h-full object-cover cursor-zoom-in" onClick={() => setZoomImage(img)} alt="preview" />
                        <button type="button" onClick={() => setImages(images.filter((_, idx) => idx !== i))} className="absolute top-0 right-0 bg-red-500 text-white p-1">
                            <X size={12}/>
                        </button>
                    </div>
                ))}
                {images.length < 10 && (
                    <label className="h-20 bg-white dark:bg-stone-900 rounded-lg flex flex-col items-center justify-center text-stone-400 border cursor-pointer active:bg-stone-100 dark:active:bg-stone-800 border-stone-200 dark:border-stone-700">
                        <Plus size={20} />
                        <span className="text-[8px] font-bold">EKLE</span>
                        <input type="file" accept="image/*" multiple onChange={handleImageChange} className="hidden" />
                    </label>
                )}
            </div>
            <p className="text-[9px] font-bold text-amber-800 dark:text-amber-400 uppercase italic">Seçilen: {images.length} / 10</p>
        </div>

        <input required className="w-full p-5 bg-stone-100 dark:bg-stone-800 rounded-2xl border-none font-bold text-black dark:text-white placeholder-stone-500" placeholder="İLAN BAŞLIĞI" value={formData.title} onChange={e => setFormData({...formData, title: e.target.value})} />

        <div className="flex gap-2">
            <input required type="number" className="flex-1 p-5 bg-stone-100 dark:bg-stone-800 rounded-2xl border-none font-bold text-black dark:text-white placeholder-stone-500" placeholder="FİYAT (₺)" value={formData.price} onChange={e => setFormData({...formData, price: e.target.value})} />
            <select className="w-1/3 p-5 bg-stone-100 dark:bg-stone-800 rounded-2xl border-none font-bold text-stone-600 dark:text-stone-300 appearance-none text-xs" value={formData.category} onChange={e => setFormData({...formData, category: e.target.value})}>
                <option>Elektronik</option><option>Vasıta</option><option>Emlak</option><option>Giyim</option><option>Diğer</option>
            </select>
        </div>

        <input required className="w-full p-5 bg-stone-100 dark:bg-stone-800 rounded-2xl border-none font-bold text-black dark:text-white placeholder-stone-500" placeholder="TELEFON" value={formData.phone} onChange={e => setFormData({...formData, phone: e.target.value})} />

        <div className="relative">
            <MapPin className="absolute left-4 top-1/2 -translate-y-1/2 text-amber-800 dark:text-amber-500" size={18} />
            <input required className="w-full p-5 pl-12 bg-stone-100 dark:bg-stone-800 rounded-2xl border-none font-bold uppercase text-black dark:text-white placeholder-stone-500" placeholder="ŞEHİR / İLÇE" value={formData.city} onChange={e => setFormData({...formData, city: e.target.value})} />
        </div>

        <textarea required className="w-full p-5 bg-stone-100 dark:bg-stone-800 rounded-2xl border-none font-bold h-24 text-black dark:text-white placeholder-stone-500" placeholder="İLAN AÇIKLAMASI" value={formData.description} onChange={e => setFormData({...formData, description: e.target.value})} />

        <label className="flex items-center gap-3 p-4 bg-amber-50 dark:bg-amber-900/20 rounded-2xl cursor-pointer border border-amber-200 dark:border-amber-800">
            <input
              type="checkbox"
              checked={formData.isTradeable}
              onChange={e => setFormData({...formData, isTradeable: e.target.checked})}
              className="w-5 h-5 accent-amber-800 rounded cursor-pointer"
            />
            <div className="flex items-center gap-1.5 text-xs font-black text-amber-900 dark:text-amber-400 uppercase">
              <RefreshCw size={16} /> Takasa Açık İlan
            </div>
        </label>

        <button disabled={loading} type="submit" className="w-full bg-stone-900 dark:bg-stone-800 text-white py-6 rounded-3xl font-black uppercase shadow-xl active:scale-95 transition-all">
            {loading ? <Loader2 className="animate-spin mx-auto" /> : 'İLANİ YAYINLA'}
        </button>
      </form>
    </div>
  );
};

export default ListingForm;