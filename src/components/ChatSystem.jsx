import React, { useState, useEffect, useRef } from 'react';
import { db, auth } from '../firebase';
import { collection, addDoc, query, where, orderBy, onSnapshot, serverTimestamp, doc, updateDoc, getDoc, setDoc } from 'firebase/firestore';
import { Send, X, Camera, Mic, Square, Trash2, Play, Pause, Volume2, RefreshCw } from 'lucide-react';
import ZoomableImageViewer from './ZoomableImageViewer';
import { filterProfanity, containsProfanity } from '../utils/filter';

const AudioMessagePlayer = ({ audioUrl, isMe }) => {
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const audioRef = useRef(null);

  const togglePlay = () => {
    if (!audioRef.current) return;
    if (isPlaying) {
      audioRef.current.pause();
    } else {
      audioRef.current.play();
    }
  };

  const handleTimeUpdate = () => {
    if (audioRef.current) {
      setCurrentTime(audioRef.current.currentTime);
    }
  };

  const handleLoadedMetadata = () => {
    if (audioRef.current) {
      setDuration(audioRef.current.duration);
    }
  };

  const handleSeek = (e) => {
    const time = Number(e.target.value);
    setCurrentTime(time);
    if (audioRef.current) {
      audioRef.current.currentTime = time;
    }
  };

  const formatSecs = (sec) => {
    if (isNaN(sec) || !sec) return "0:00";
    const m = Math.floor(sec / 60);
    const s = Math.floor(sec % 60);
    return `${m}:${s < 10 ? '0' : ''}${s}`;
  };

  return (
    <div className={`flex items-center gap-2 p-2 rounded-xl my-1 min-w-[190px] ${isMe ? 'bg-stone-800 text-white' : 'bg-stone-100 text-stone-800'}`}>
      <audio
        ref={audioRef}
        src={audioUrl}
        onPlay={() => setIsPlaying(true)}
        onPause={() => setIsPlaying(false)}
        onEnded={() => { setIsPlaying(false); setCurrentTime(0); }}
        onTimeUpdate={handleTimeUpdate}
        onLoadedMetadata={handleLoadedMetadata}
      />
      <button
        type="button"
        onClick={togglePlay}
        className={`p-2 rounded-full ${isMe ? 'bg-amber-800 text-white' : 'bg-stone-900 text-white'} active:scale-90 transition-transform shrink-0`}
      >
        {isPlaying ? <Pause size={14} /> : <Play size={14} className="ml-0.5" />}
      </button>
      <div className="flex-1 flex flex-col justify-center">
        <input
          type="range"
          min="0"
          max={duration || 100}
          value={currentTime}
          onChange={handleSeek}
          className="w-full h-1 bg-stone-300 rounded-lg appearance-none cursor-pointer accent-amber-800"
        />
        <div className="flex justify-between text-[8px] opacity-75 mt-0.5">
          <span>{formatSecs(currentTime)}</span>
          <span>{formatSecs(duration)}</span>
        </div>
      </div>
    </div>
  );
};

const ChatSystem = ({ listing, onClose, chatFromList = null }) => {
  const [messages, setMessages] = useState([]);
  const [newMessage, setNewMessage] = useState("");
  const [selectedImage, setSelectedImage] = useState(null);
  const [selectedAudio, setSelectedAudio] = useState(null);
  const [zoomImage, setZoomImage] = useState(null);
  const [chatId, setChatId] = useState(chatFromList?.id || null);
  const [isPhoneRevealed, setIsPhoneRevealed] = useState(false);
  const [username, setUsername] = useState("");
  const [showNamePicker, setShowNamePicker] = useState(false);
  const [isSending, setIsSending] = useState(false);

  // Ses Kaydı Durumları
  const [isRecording, setIsRecording] = useState(false);
  const [recordingTime, setRecordingTime] = useState(0);
  const mediaRecorderRef = useRef(null);
  const audioChunksRef = useRef([]);
  const timerRef = useRef(null);
  const audioStreamRef = useRef(null);

  const scrollRef = useRef();
  const fileInputRef = useRef();

  const currentUser = auth.currentUser;

  const activeListing = listing || {
    id: chatFromList?.listingId,
    title: chatFromList?.listingTitle || 'İlan',
    userId: chatFromList?.sellerId,
    phone: chatFromList?.sellerPhone
  };

  const isSeller = currentUser && activeListing && currentUser.uid === activeListing.userId;

  // 1. KULLANICI ADI KONTROLÜ
  useEffect(() => {
    if (!currentUser) return;
    const checkUser = async () => {
      try {
        const userDoc = await getDoc(doc(db, "users", currentUser.uid));
        if (userDoc.exists()) {
          setUsername(userDoc.data().username);
        } else {
          setShowNamePicker(true);
        }
      } catch (err) { console.error(err); }
    };
    checkUser();
  }, [currentUser]);

  // 2. SOHBETİ DİNLE
  useEffect(() => {
    if (!currentUser || !activeListing?.id || showNamePicker) return;

    let unsubscribe;
    if (chatId) {
      const msgQ = query(collection(db, "chats", chatId, "messages"), orderBy("createdAt", "asc"));
      unsubscribe = onSnapshot(msgQ, (snap) => {
        setMessages(snap.docs.map(d => ({ id: d.id, ...d.data() })));
      });

      onSnapshot(doc(db, "chats", chatId), (d) => {
        if(d.exists()) setIsPhoneRevealed(d.data().isPhoneRevealed);
      });
    } else if (!isSeller && username) {
      const q = query(collection(db, "chats"), where("listingId", "==", activeListing.id), where("buyerId", "==", currentUser.uid));
      onSnapshot(q, (snapshot) => {
        if (!snapshot.empty) setChatId(snapshot.docs[0].id);
      });
    }
    return () => unsubscribe && unsubscribe();
  }, [chatId, activeListing?.id, username, showNamePicker, currentUser, isSeller]);

  useEffect(() => {
    scrollRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, selectedImage, selectedAudio]);

  // Temizlik (Component unmount olduğunda ses kaydını kapat)
  useEffect(() => {
    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
      if (audioStreamRef.current) {
        audioStreamRef.current.getTracks().forEach(track => track.stop());
      }
    };
  }, []);

  const handleSetUsername = async (e) => {
    e.preventDefault();
    const name = e.target.uname.value.trim();
    if (name.length < 2) return alert("İsim çok kısa!");
    try {
      await setDoc(doc(db, "users", currentUser.uid), { username: name }, { merge: true });
      setUsername(name);
      setShowNamePicker(false);
    } catch (err) { alert("İsim kaydedilemedi!"); }
  };

  // Fotoğraf Sıkıştırma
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

  const handleImageSelect = (e) => {
    const file = e.target.files && e.target.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onloadend = async () => {
      const compressed = await compressImage(reader.result);
      setSelectedImage(compressed);
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  // SES KAYDI BAŞLATMA VE DURDURMA
  const startRecording = async () => {
    try {
      if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
        return alert("Cihazınızda mikrofon erişimi desteklenmiyor.");
      }
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      audioStreamRef.current = stream;

      let mimeType = 'audio/webm';
      if (typeof MediaRecorder !== 'undefined' && MediaRecorder.isTypeSupported) {
        if (!MediaRecorder.isTypeSupported('audio/webm')) {
          if (MediaRecorder.isTypeSupported('audio/mp4')) mimeType = 'audio/mp4';
          else if (MediaRecorder.isTypeSupported('audio/aac')) mimeType = 'audio/aac';
          else mimeType = '';
        }
      }

      const mediaRecorder = mimeType ? new MediaRecorder(stream, { mimeType }) : new MediaRecorder(stream);
      mediaRecorderRef.current = mediaRecorder;
      audioChunksRef.current = [];

      mediaRecorder.ondataavailable = (event) => {
        if (event.data && event.data.size > 0) {
          audioChunksRef.current.push(event.data);
        }
      };

      mediaRecorder.onstop = () => {
        if (audioChunksRef.current.length > 0) {
          const audioBlob = new Blob(audioChunksRef.current, { type: mediaRecorder.mimeType || 'audio/webm' });
          const reader = new FileReader();
          reader.onloadend = () => {
            setSelectedAudio(reader.result);
          };
          reader.readAsDataURL(audioBlob);
        }
        if (audioStreamRef.current) {
          audioStreamRef.current.getTracks().forEach(track => track.stop());
          audioStreamRef.current = null;
        }
      };

      mediaRecorder.start();
      setIsRecording(true);
      setRecordingTime(0);

      timerRef.current = setInterval(() => {
        setRecordingTime(prev => prev + 1);
      }, 1000);

    } catch (err) {
      console.error("Mikrofon hatası:", err);
      alert("Mikrofon erişim izni verilmeli.");
    }
  };

  const stopRecording = (shouldSave = true) => {
    if (timerRef.current) {
      clearInterval(timerRef.current);
      timerRef.current = null;
    }
    if (mediaRecorderRef.current && isRecording) {
      if (!shouldSave) {
        audioChunksRef.current = [];
        mediaRecorderRef.current.onstop = () => {
          if (audioStreamRef.current) {
            audioStreamRef.current.getTracks().forEach(track => track.stop());
            audioStreamRef.current = null;
          }
        };
      }
      mediaRecorderRef.current.stop();
    }
    setIsRecording(false);
  };

  const handleTradeResponse = async (msgId, status, tradeTitle) => {
    try {
      await updateDoc(doc(db, "chats", chatId, "messages", msgId), {
        tradeStatus: status
      });
      const statusText = status === 'accepted' ? `✅ TAKAS TEKLİFİ KABUL EDİLDİ: "${tradeTitle}"` : `❌ TAKAS TEKLİFİ REDDEDİLDİ: "${tradeTitle}"`;
      await addDoc(collection(db, "chats", chatId, "messages"), {
        text: statusText,
        isSystem: true,
        createdAt: serverTimestamp()
      });
    } catch (err) {
      console.error(err);
      alert("Hata oluştu!");
    }
  };

  const formatSecs = (seconds) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs < 10 ? '0' : ''}${secs}`;
  };

  // MESAJ GÖNDERME (YAZI, FOTOĞRAF VEYA SES KAYDI)
  const sendMessage = async (e) => {
    e?.preventDefault();
    const rawText = newMessage.trim();
    if ((!rawText && !selectedImage && !selectedAudio) || isSending) return;
    if (!currentUser) return alert("Lütfen giriş yapın!");

    if (rawText && containsProfanity(rawText)) {
      return alert("Lütfen küfür veya uygunsuz ifadeler içeren mesajlar göndermeyiniz!");
    }

    const text = rawText ? filterProfanity(rawText) : "";

    setIsSending(true);
    try {
      let currentId = chatId;

      // Eğer henüz oda (chatId) yoksa, mesajı atmadan hemen önce oluştur
      if (!currentId) {
        const newChat = await addDoc(collection(db, "chats"), {
          listingId: activeListing.id,
          listingTitle: activeListing.title,
          sellerId: activeListing.userId,
          buyerId: currentUser.uid,
          buyerName: username || "Alıcı",
          participants: [activeListing.userId, currentUser.uid],
          isPhoneRevealed: false,
          updatedAt: serverTimestamp(),
          createdAt: serverTimestamp()
        });
        currentId = newChat.id;
        setChatId(currentId);
      }

      const msgData = {
        senderId: currentUser.uid,
        senderName: username || "Kullanıcı",
        createdAt: serverTimestamp()
      };

      if (text) msgData.text = text;
      if (selectedImage) msgData.imageUrl = selectedImage;
      if (selectedAudio) msgData.audioUrl = selectedAudio;

      // Mesajı gönder
      await addDoc(collection(db, "chats", currentId, "messages"), msgData);

      // Listede başa çekmek için ana odayı güncelle
      let lastMsgSummary = text;
      if (!lastMsgSummary) {
        if (selectedAudio) lastMsgSummary = "🎤 Sesli Mesaj";
        else if (selectedImage) lastMsgSummary = "📷 Fotoğraf";
      }

      await updateDoc(doc(db, "chats", currentId), {
        lastMessage: lastMsgSummary,
        updatedAt: serverTimestamp(),
        buyerName: isSeller ? (chatFromList?.buyerName || "Alıcı") : (username || "Alıcı")
      });

      // Bildirim Gönder
      const targetUserId = isSeller ? (chatFromList?.buyerId) : activeListing.userId;
      if (targetUserId && targetUserId !== currentUser.uid) {
        await addDoc(collection(db, "notifications"), {
          userId: targetUserId,
          type: "message",
          title: `📩 ${username || "Kullanıcı"} mesaj gönderdi`,
          body: lastMsgSummary,
          listingId: activeListing.id,
          chatId: currentId,
          senderName: username || "Kullanıcı",
          isRead: false,
          createdAt: serverTimestamp()
        });
      }

      setNewMessage("");
      setSelectedImage(null);
      setSelectedAudio(null);
    } catch (err) {
      console.error(err);
      alert("Hata: Mesaj gidemedi!");
    } finally {
      setIsSending(false);
    }
  };

  if (showNamePicker) {
    return (
      <div className="fixed inset-0 z-[200000] bg-stone-900/95 flex items-center justify-center p-6">
        <form onSubmit={handleSetUsername} className="bg-white p-8 rounded-3xl w-full max-w-sm space-y-4">
          <h2 className="text-xl font-black text-stone-900 uppercase">İsminiz Ne Olsun?</h2>
          <input name="uname" required className="w-full p-5 bg-stone-100 rounded-2xl font-bold text-black border-none" placeholder="Adınız..." />
          <button type="submit" className="w-full bg-amber-800 text-white py-5 rounded-2xl font-black uppercase">KAYDET VE BAŞLA</button>
        </form>
      </div>
    );
  }

  return (
    <div className="fixed inset-0 z-[100000] bg-white dark:bg-stone-900 flex flex-col animate-in slide-in-from-right">
      {/* Büyük Fotoğraf Gösterme Modal (Zoom) */}
      {zoomImage && (
        <ZoomableImageViewer src={zoomImage} onClose={() => setZoomImage(null)} />
      )}

      {/* Header */}
      <div className="pt-16 pb-4 px-4 border-b flex items-center justify-between bg-stone-900 dark:bg-stone-950 text-white shadow-xl">
        <button onClick={onClose} className="p-2 bg-stone-800 rounded-full"><X size={24} /></button>
        <div className="flex-1 text-center px-2">
            <h3 className="text-[10px] font-black uppercase truncate">{activeListing.title}</h3>
            <p className="text-[8px] text-amber-500 font-bold uppercase">
                {isSeller ? `ALICI: ${chatFromList?.buyerName || 'Müşteri'}` : 'SATICI İLE SOHBET'}
            </p>
        </div>
        {isSeller && !isPhoneRevealed && chatId && activeListing.phone ? (
          <button onClick={async () => {
             await updateDoc(doc(db, "chats", chatId), { isPhoneRevealed: true });
             await addDoc(collection(db, "chats", chatId, "messages"), {
                text: `📞 NUMARAM: ${activeListing.phone}`,
                isSystem: true,
                createdAt: serverTimestamp()
             });
             setIsPhoneRevealed(true);
          }} className="bg-green-600 text-white px-3 py-2 rounded-xl text-[9px] font-black border border-green-400">NO AÇ</button>
        ) : <div className="w-10"></div>}
      </div>

      {/* Mesaj Listesi */}
      <div className="flex-1 overflow-y-auto p-4 space-y-3 bg-stone-50 dark:bg-stone-950">
        {messages.map((msg) => {
          const isMe = msg.senderId === currentUser?.uid;
          return (
            <div key={msg.id} className={`flex ${msg.isSystem ? 'justify-center' : isMe ? 'justify-end' : 'justify-start'}`}>
              <div className={`max-w-[85%] p-3 rounded-2xl text-xs font-bold shadow-sm ${
                msg.isSystem ? 'bg-amber-100 dark:bg-amber-900/40 text-amber-900 dark:text-amber-300 border border-amber-300 dark:border-amber-700 text-center' :
                isMe ? 'bg-stone-900 dark:bg-stone-800 text-white' : 'bg-white dark:bg-stone-900 border border-stone-200 dark:border-stone-800 text-stone-800 dark:text-stone-100'
              }`}>
                {msg.isTradeOffer ? (
                  <div className="bg-amber-50 dark:bg-amber-950/50 p-3 rounded-2xl border-2 border-amber-400 dark:border-amber-600 my-1 text-stone-900 dark:text-stone-100 shadow-md min-w-[210px]">
                    <div className="flex items-center gap-1.5 text-[10px] font-black text-amber-900 dark:text-amber-400 uppercase mb-2">
                      <RefreshCw size={14} className="text-amber-800 dark:text-amber-400" /> TAKAS TEKLİFİ
                    </div>
                    {msg.tradeListingImage && (
                      <img src={msg.tradeListingImage} className="w-full h-32 object-cover rounded-xl mb-2 border border-amber-200 dark:border-amber-800" alt="takas ürün" />
                    )}
                    <h4 className="text-xs font-black uppercase text-stone-900 dark:text-white truncate">{msg.tradeListingTitle}</h4>
                    <p className="text-amber-800 dark:text-amber-400 font-black text-sm">{msg.tradeListingPrice} ₺</p>

                    {msg.tradeStatus === 'accepted' ? (
                      <div className="mt-2 text-[10px] font-black text-green-700 dark:text-green-400 bg-green-100 dark:bg-green-900/40 p-2 rounded-xl text-center border border-green-300 dark:border-green-800">
                        ✅ TAKAS KABUL EDİLDİ
                      </div>
                    ) : msg.tradeStatus === 'rejected' ? (
                      <div className="mt-2 text-[10px] font-black text-red-700 dark:text-red-400 bg-red-100 dark:bg-red-900/40 p-2 rounded-xl text-center border border-red-300 dark:border-red-800">
                        ❌ TAKAS REDDEDİLDİ
                      </div>
                    ) : isSeller ? (
                      <div className="flex gap-2 mt-3">
                        <button
                          type="button"
                          onClick={() => handleTradeResponse(msg.id, 'accepted', msg.tradeListingTitle)}
                          className="flex-1 bg-green-600 hover:bg-green-700 text-white py-2 rounded-xl text-[10px] font-black uppercase active:scale-95 shadow"
                        >
                          Kabul Et
                        </button>
                        <button
                          type="button"
                          onClick={() => handleTradeResponse(msg.id, 'rejected', msg.tradeListingTitle)}
                          className="flex-1 bg-red-600 hover:bg-red-700 text-white py-2 rounded-xl text-[10px] font-black uppercase active:scale-95 shadow"
                        >
                          Reddet
                        </button>
                      </div>
                    ) : (
                      <div className="mt-2 text-[9px] font-bold text-amber-800 dark:text-amber-400 italic text-center">
                        ⏳ Yanıt bekleniyor...
                      </div>
                    )}
                  </div>
                ) : (
                  <>
                    {(msg.imageUrl || msg.image) && (
                      <div className="mb-1 rounded-xl overflow-hidden border border-black/10 cursor-pointer" onClick={() => setZoomImage(msg.imageUrl || msg.image)}>
                        <img src={msg.imageUrl || msg.image} className="w-full max-h-56 object-cover" alt="fotoğraf" />
                      </div>
                    )}
                    {(msg.audioUrl || msg.audio) && (
                      <AudioMessagePlayer audioUrl={msg.audioUrl || msg.audio} isMe={isMe} />
                    )}
                    {msg.text && <div>{msg.text}</div>}
                  </>
                )}
              </div>
            </div>
          );
        })}
        <div ref={scrollRef} />
      </div>

      {/* Seçilen Fotoğraf Önizlemesi */}
      {selectedImage && (
        <div className="px-4 pt-2 bg-white dark:bg-stone-900 flex items-center justify-between border-t border-stone-100 dark:border-stone-800">
          <div className="relative inline-block">
            <img src={selectedImage} className="w-16 h-16 object-cover rounded-xl border-2 border-amber-800" alt="önizleme" />
            <button
              type="button"
              onClick={() => setSelectedImage(null)}
              className="absolute -top-2 -right-2 bg-red-600 text-white rounded-full p-1 shadow"
            >
              <X size={12} />
            </button>
          </div>
          <span className="text-[10px] text-stone-500 font-bold">Fotoğraf Eklendi</span>
        </div>
      )}

      {/* Kaydedilen Ses Hazır Önizlemesi */}
      {selectedAudio && (
        <div className="px-4 pt-2 bg-white dark:bg-stone-900 flex items-center justify-between border-t border-stone-100 dark:border-stone-800">
          <div className="flex items-center gap-2 bg-stone-100 dark:bg-stone-800 p-2 rounded-xl border border-stone-200 dark:border-stone-700">
            <Volume2 size={18} className="text-amber-800 dark:text-amber-400" />
            <span className="text-[10px] text-stone-800 dark:text-stone-200 font-bold">Ses Kaydı Hazır</span>
          </div>
          <button
            type="button"
            onClick={() => setSelectedAudio(null)}
            className="bg-red-600 text-white rounded-full p-1 shadow"
          >
            <X size={12} />
          </button>
        </div>
      )}

      {/* Yazma / Kayıt Alanı */}
      <div className="p-2 sm:p-4 border-t border-stone-200 dark:border-stone-800 bg-white dark:bg-stone-900 pb-12 sm:pb-14 w-full max-w-full overflow-hidden">
        {isRecording ? (
          <div className="flex items-center justify-between bg-red-50 dark:bg-red-950/40 p-2.5 sm:p-3 rounded-2xl border border-red-200 dark:border-red-900 w-full min-w-0">
            <div className="flex items-center gap-1.5 min-w-0 truncate">
              <div className="w-2.5 h-2.5 bg-red-600 rounded-full animate-ping shrink-0" />
              <span className="text-[11px] font-black text-red-700 dark:text-red-400 truncate">Kaydediliyor... {formatSecs(recordingTime)}</span>
            </div>
            <div className="flex items-center gap-1.5 shrink-0 ml-1">
              <button
                type="button"
                onClick={() => stopRecording(false)}
                className="p-2 bg-stone-200 dark:bg-stone-800 text-stone-700 dark:text-stone-300 rounded-full active:scale-90"
                title="İptal Et"
              >
                <Trash2 size={16} />
              </button>
              <button
                type="button"
                onClick={() => stopRecording(true)}
                className="p-2 bg-red-600 text-white rounded-full active:scale-90"
                title="Kaydı Bitir"
              >
                <Square size={16} />
              </button>
            </div>
          </div>
        ) : (
          <form onSubmit={sendMessage} className="flex gap-1.5 sm:gap-2 items-center w-full min-w-0">
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="bg-stone-100 dark:bg-stone-800 text-stone-700 dark:text-stone-300 p-2.5 sm:p-3 rounded-2xl active:scale-90 border border-stone-200 dark:border-stone-700 flex items-center justify-center shrink-0"
              title="Fotoğraf Ekle"
            >
              <Camera size={18} />
            </button>
            <input
              type="file"
              accept="image/*"
              ref={fileInputRef}
              onChange={handleImageSelect}
              className="hidden"
            />
            <button
              type="button"
              onClick={startRecording}
              className="bg-stone-100 dark:bg-stone-800 text-amber-800 dark:text-amber-400 p-2.5 sm:p-3 rounded-2xl active:scale-90 border border-stone-200 dark:border-stone-700 flex items-center justify-center shrink-0"
              title="Ses Kaydet"
            >
              <Mic size={18} />
            </button>
            <input
              className="flex-1 min-w-0 p-2.5 sm:p-3 bg-stone-100 dark:bg-stone-800 rounded-2xl text-xs font-bold outline-none text-black dark:text-white placeholder-stone-500"
              placeholder="Mesaj yaz..."
              value={newMessage}
              onChange={(e) => setNewMessage(e.target.value)}
            />
            <button
              type="submit"
              disabled={(!newMessage.trim() && !selectedImage && !selectedAudio) || isSending}
              className="bg-stone-900 dark:bg-stone-800 text-white p-2.5 sm:p-3 rounded-2xl active:scale-90 disabled:opacity-50 shrink-0 border border-transparent dark:border-stone-700"
            >
              {isSending ? <div className="animate-spin h-4 w-4 border-2 border-white rounded-full border-t-transparent" /> : <Send size={18}/>}
            </button>
          </form>
        )}
      </div>
    </div>
  );
};

export default ChatSystem;