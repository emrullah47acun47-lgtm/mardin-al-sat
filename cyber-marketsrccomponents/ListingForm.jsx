import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';

const ListingForm = () => {
  const [formData, setFormData] = useState({ title: '', price: '', description: '' });
  const [imagePreview, setImagePreview] = useState(null);
  const navigate = useNavigate();

  const handleImageChange = (e) => {
    const file = e.target.files[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => setImagePreview(reader.result);
      reader.readAsDataURL(file);
    }
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    // Firebase yok, bekleme yok!
    const newListing = { ...formData, imageUrl: imagePreview, id: Date.now() };
    const existing = JSON.parse(localStorage.getItem('listings') || '[]');
    localStorage.setItem('listings', JSON.stringify([newListing, ...existing]));
    alert("İlan başarıyla eklendi!");
    navigate('/');
    window.location.reload();
  };

  return (
    <div style={{ padding: '20px', background: 'white', borderRadius: '20px' }}>
      <h2 style={{ textAlign: 'center', color: '#f57c00' }}>MARDİN İLAN EKLE</h2>
      <form onSubmit={handleSubmit}>
        <input type="file" onChange={handleImageChange} style={{ marginBottom: '10px' }} />
        <input placeholder="Ürün Adı" style={{ width: '100%', marginBottom: '10px', padding: '10px' }} onChange={e => setFormData({...formData, title: e.target.value})} required />
        <input placeholder="Fiyat" type="number" style={{ width: '100%', marginBottom: '10px', padding: '10px' }} onChange={e => setFormData({...formData, price: e.target.value})} required />
        <textarea placeholder="Açıklama" style={{ width: '100%', marginBottom: '10px', padding: '10px' }} onChange={e => setFormData({...formData, description: e.target.value})} required />
        <button type="submit" style={{ width: '100%', padding: '15px', background: '#f57c00', color: 'white', border: 'none', borderRadius: '10px', fontWeight: 'bold' }}>
          İLAN YAYINLA
        </button>
      </form>
    </div>
  );
};
export default ListingForm;