import React, { useState } from 'react';import { db } from '../firebase';
import { doc, updateDoc, increment } from 'firebase/firestore';
import { Star } from 'lucide-react';

const StarRating = ({ listingId, currentAverage, totalCount, totalRating }) => {
  const [hover, setHover] = useState(0);
  const [rated, setRated] = useState(false);

  const handleRate = async (value) => {
    if (rated) return alert("Bu ilanı zaten puanladınız!");
    try {
      const docRef = doc(db, "listings", listingId);
      const newTotalRating = (totalRating || 0) + value;
      const newCount = (totalCount || 0) + 1;
      const newAverage = (newTotalRating / newCount).toFixed(1);

      await updateDoc(docRef, {
        totalRating: increment(value),
        ratingCount: increment(1),
        averageRating: Number(newAverage)
      });

      setRated(true);
      alert("⭐ Puanınız için teşekkürler!");
    } catch (err) {
      console.error(err);
    }
  };

  return (
    <div className="flex flex-col gap-1 p-2 bg-stone-50 rounded-xl mt-2 border border-stone-100">
      <div className="flex items-center gap-1">
        {[1, 2, 3, 4, 5].map((star) => (
          <button key={star} type="button" onClick={() => handleRate(star)} onMouseEnter={() => setHover(star)} onMouseLeave={() => setHover(0)}>
            <Star size={16} fill={(hover || currentAverage || 0) >= star ? "#fbbf24" : "none"} color={(hover || currentAverage || 0) >= star ? "#fbbf24" : "#d6d3d1"} />
          </button>
        ))}
        <span className="text-xs font-black ml-2 text-stone-700">{currentAverage || "0.0"}</span>
      </div>
      <p className="text-[8px] text-stone-400 font-bold uppercase">{totalCount || 0} DEĞERLENDİRME</p>
    </div>
  );
};
export default StarRating;