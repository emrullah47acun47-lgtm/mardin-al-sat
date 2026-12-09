import React, { useState, useRef, useEffect } from 'react';
import { X, Plus, Minus, RotateCcw, ArrowLeft } from 'lucide-react';

const ZoomableImageViewer = ({ src, onClose }) => {
  const [scale, setScale] = useState(1);
  const [position, setPosition] = useState({ x: 0, y: 0 });
  const containerRef = useRef(null);
  const imgRef = useRef(null);

  const touchStartDistRef = useRef(0);
  const touchStartScaleRef = useRef(1);
  const isDraggingRef = useRef(false);
  const startPanRef = useRef({ x: 0, y: 0 });
  const startPosRef = useRef({ x: 0, y: 0 });
  const lastTapTimeRef = useRef(0);

  // Android Donanım/Kaydırma Geri Butonu Desteği
  useEffect(() => {
    window.history.pushState({ isZoomOpen: true }, '');

    const handlePopState = () => {
      onClose();
    };

    window.addEventListener('popstate', handlePopState);

    return () => {
      window.removeEventListener('popstate', handlePopState);
      if (window.history.state?.isZoomOpen) {
        window.history.back();
      }
    };
  }, [onClose]);

  const getDistance = (touches) => {
    const dx = touches[0].clientX - touches[1].clientX;
    const dy = touches[0].clientY - touches[1].clientY;
    return Math.sqrt(dx * dx + dy * dy);
  };

  const handleTouchStart = (e) => {
    if (e.touches.length === 2) {
      isDraggingRef.current = false;
      const dist = getDistance(e.touches);
      touchStartDistRef.current = dist;
      touchStartScaleRef.current = scale;
    } else if (e.touches.length === 1) {
      const now = Date.now();
      if (now - lastTapTimeRef.current < 300) {
        if (scale > 1.2) {
          setScale(1);
          setPosition({ x: 0, y: 0 });
        } else {
          setScale(2.5);
        }
        lastTapTimeRef.current = 0;
        return;
      }
      lastTapTimeRef.current = now;

      if (scale > 1) {
        isDraggingRef.current = true;
        startPanRef.current = { x: e.touches[0].clientX, y: e.touches[0].clientY };
        startPosRef.current = { ...position };
      }
    }
  };

  const handleTouchMove = (e) => {
    if (e.touches.length === 2) {
      e.preventDefault();
      const dist = getDistance(e.touches);
      if (touchStartDistRef.current > 0) {
        const factor = dist / touchStartDistRef.current;
        let newScale = touchStartScaleRef.current * factor;
        newScale = Math.min(Math.max(newScale, 1), 5);
        setScale(newScale);
        if (newScale === 1) {
          setPosition({ x: 0, y: 0 });
        }
      }
    } else if (e.touches.length === 1 && isDraggingRef.current && scale > 1) {
      e.preventDefault();
      const dx = e.touches[0].clientX - startPanRef.current.x;
      const dy = e.touches[0].clientY - startPanRef.current.y;
      setPosition({
        x: startPosRef.current.x + dx,
        y: startPosRef.current.y + dy
      });
    }
  };

  const handleTouchEnd = (e) => {
    if (e.touches.length < 2) {
      touchStartDistRef.current = 0;
    }
    if (e.touches.length === 0) {
      isDraggingRef.current = false;
      if (scale <= 1) {
        setScale(1);
        setPosition({ x: 0, y: 0 });
      }
    }
  };

  const zoomInStep = () => {
    setScale(prev => Math.min(prev + 0.75, 5));
  };

  const zoomOutStep = () => {
    setScale(prev => {
      const next = Math.max(prev - 0.75, 1);
      if (next === 1) setPosition({ x: 0, y: 0 });
      return next;
    });
  };

  const resetZoom = () => {
    setScale(1);
    setPosition({ x: 0, y: 0 });
  };

  if (!src) return null;

  return (
    <div
      className="fixed inset-0 z-[250000] bg-black/95 flex items-center justify-center overflow-hidden touch-none select-none animate-in fade-in duration-200"
      onClick={(e) => {
        if (e.target === containerRef.current && scale === 1) {
          onClose();
        }
      }}
    >
      {/* Dokunmatik Resim Alanı */}
      <div
        ref={containerRef}
        onTouchStart={handleTouchStart}
        onTouchMove={handleTouchMove}
        onTouchEnd={handleTouchEnd}
        className="w-full h-full flex items-center justify-center cursor-grab active:cursor-grabbing pb-16"
      >
        <img
          ref={imgRef}
          src={src}
          alt="detay"
          style={{
            transform: `translate(${position.x}px, ${position.y}px) scale(${scale})`,
            transition: isDraggingRef.current ? 'none' : 'transform 0.1s ease-out',
            maxHeight: '80vh',
            maxWidth: '92vw',
            objectFit: 'contain'
          }}
          className="pointer-events-auto shadow-2xl"
        />
      </div>

      {/* ALT YÜZEN KONTROL ÇUBUĞU (TÜM TELEFONLAR İÇİN KUSURSUZ) */}
      <div className="absolute bottom-6 left-1/2 -translate-x-1/2 z-[250010] bg-stone-900/90 backdrop-blur-md px-4 py-2 rounded-full border border-white/20 shadow-2xl flex items-center gap-3 text-white max-w-[95vw]">
        {/* Sol Geri / Kapat Butonu */}
        <button
          type="button"
          onClick={onClose}
          className="flex items-center gap-1.5 bg-red-600 hover:bg-red-700 text-white px-3.5 py-1.5 rounded-full font-black text-xs active:scale-95 transition-all shadow-md shrink-0"
        >
          <ArrowLeft size={16} /> GERİ
        </button>

        <div className="w-[1px] h-5 bg-white/20 shrink-0" />

        {/* Zoom Oranı */}
        <span className="text-[11px] font-black tracking-wide shrink-0 min-w-[32px] text-center">
          {scale.toFixed(1)}x
        </span>

        {/* Kademeli Butonlar */}
        <div className="flex items-center gap-1 shrink-0">
          {scale > 1 && (
            <button
              type="button"
              onClick={resetZoom}
              className="p-1.5 bg-white/10 hover:bg-white/20 text-white rounded-full active:scale-90 transition-all"
              title="Sıfırla"
            >
              <RotateCcw size={16} />
            </button>
          )}
          <button
            type="button"
            onClick={zoomOutStep}
            disabled={scale <= 1}
            className="p-1.5 bg-white/10 hover:bg-white/20 text-white rounded-full disabled:opacity-30 active:scale-90 transition-all"
            title="Uzaklaştır"
          >
            <Minus size={16} />
          </button>
          <button
            type="button"
            onClick={zoomInStep}
            disabled={scale >= 5}
            className="p-1.5 bg-white/10 hover:bg-white/20 text-white rounded-full disabled:opacity-30 active:scale-90 transition-all"
            title="Yakınlaştır"
          >
            <Plus size={16} />
          </button>
        </div>

        <button
          type="button"
          onClick={onClose}
          className="p-1.5 bg-white/10 hover:bg-white/20 text-white rounded-full active:scale-90 transition-all ml-1 shrink-0"
          title="Kapat"
        >
          <X size={16} />
        </button>
      </div>
    </div>
  );
};

export default ZoomableImageViewer;