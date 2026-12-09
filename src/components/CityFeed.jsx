import React, { useState, useEffect } from 'react';
import { db, auth } from '../firebase';
import { collection, addDoc, onSnapshot, doc, deleteDoc, serverTimestamp, getDoc } from 'firebase/firestore';
import { MessageSquare, Send, Trash2, MapPin, Sparkles, Loader2, User, Clock, ChevronDown, ChevronUp } from 'lucide-react';
import { filterProfanity, containsProfanity } from '../utils/filter';

const PostReplySection = ({ post, currentUser, username }) => {
  const [replies, setReplies] = useState([]);
  const [replyText, setReplyText] = useState('');
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!post?.id) return;
    const unsubscribe = onSnapshot(
      collection(db, "city_posts", post.id, "replies"),
      (snapshot) => {
        const list = snapshot.docs.map(d => ({ id: d.id, ...d.data() }));
        list.sort((a, b) => (a.createdAt?.seconds || 0) - (b.createdAt?.seconds || 0));
        setReplies(list);
      }
    );
    return () => unsubscribe();
  }, [post.id]);

  const handleSendReply = async (e) => {
    e.preventDefault();
    const rawText = replyText.trim();
    if (!rawText || loading) return;
    if (!currentUser) return alert("Lütfen giriş yapın!");

    if (containsProfanity(rawText)) {
      return alert("Lütfen küfür veya argo kelimeler içeren yanıtlar göndermeyiniz!");
    }

    const text = filterProfanity(rawText);

    setLoading(true);
    try {
      await addDoc(collection(db, "city_posts", post.id, "replies"), {
        replyText: text,
        userId: currentUser.uid,
        authorName: username || currentUser.displayName || "Kullanıcı",
        createdAt: serverTimestamp()
      });

      // Gönderi sahibine bildirim gönder
      if (post.userId && post.userId !== currentUser.uid) {
        await addDoc(collection(db, "notifications"), {
          userId: post.userId,
          type: "message",
          title: "💬 Şehir Kürsüsü Cevabı!",
          body: `"${post.content.length > 20 ? post.content.substring(0, 20) + '...' : post.content}" sorunuza cevap geldi: ${text}`,
          isRead: false,
          createdAt: serverTimestamp()
        });
      }

      setReplyText('');
    } catch (err) {
      console.error(err);
      alert("Cevap gönderilemedi!");
    } finally {
      setLoading(false);
    }
  };

  const handleDeleteReply = async (replyId) => {
    if (window.confirm("Cevabınızı silmek istediğinize emin misiniz?")) {
      try {
        await deleteDoc(doc(db, "city_posts", post.id, "replies", replyId));
      } catch (err) {
        console.error(err);
      }
    }
  };

  return (
    <div className="mt-3 pt-3 border-t border-stone-100 dark:border-stone-800 space-y-2 animate-in fade-in duration-200">
      {/* Cevap Listesi */}
      {replies.length > 0 && (
        <div className="space-y-2 max-h-48 overflow-y-auto pr-1">
          {replies.map(rep => {
            const isMyReply = currentUser && rep.userId === currentUser.uid;
            return (
              <div key={rep.id} className="bg-stone-50 dark:bg-stone-800/60 p-2.5 rounded-2xl border border-stone-100 dark:border-stone-800 text-xs">
                <div className="flex items-center justify-between mb-1">
                  <span className="font-black text-[10px] text-amber-900 dark:text-amber-400 uppercase">
                    {rep.authorName || 'Kullanıcı'}
                  </span>
                  {isMyReply && (
                    <button
                      onClick={() => handleDeleteReply(rep.id)}
                      className="text-stone-400 hover:text-red-500 p-0.5 active:scale-125 transition-transform"
                      title="Cevabı Sil"
                    >
                      <Trash2 size={12} />
                    </button>
                  )}
                </div>
                <p className="text-stone-800 dark:text-stone-200 font-bold leading-tight">{filterProfanity(rep.replyText)}</p>
              </div>
            );
          })}
        </div>
      )}

      {/* Cevap Yazma Formu */}
      <form onSubmit={handleSendReply} className="flex gap-2 items-center pt-1">
        <input
          type="text"
          value={replyText}
          onChange={(e) => setReplyText(e.target.value)}
          placeholder="Cevap yaz..."
          className="flex-1 p-3 bg-stone-100 dark:bg-stone-800 rounded-xl text-xs font-bold text-stone-900 dark:text-white outline-none border-none placeholder-stone-400"
        />
        <button
          type="submit"
          disabled={!replyText.trim() || loading}
          className="bg-amber-800 dark:bg-amber-700 text-white p-3 rounded-xl font-black text-xs uppercase disabled:opacity-50 active:scale-90 transition-all shrink-0"
        >
          {loading ? <Loader2 size={14} className="animate-spin" /> : <Send size={14} />}
        </button>
      </form>
    </div>
  );
};

const CityFeed = () => {
  const [posts, setPosts] = useState([]);
  const [newContent, setNewContent] = useState('');
  const [location, setLocation] = useState('');
  const [loading, setLoading] = useState(false);
  const [username, setUsername] = useState('');
  const [expandedPostIds, setExpandedPostIds] = useState([]);

  const currentUser = auth.currentUser;

  useEffect(() => {
    if (!currentUser) return;
    const fetchUser = async () => {
      try {
        const uDoc = await getDoc(doc(db, "users", currentUser.uid));
        if (uDoc.exists() && uDoc.data()?.username) {
          setUsername(uDoc.data().username);
        } else if (currentUser.displayName) {
          setUsername(currentUser.displayName);
        }
      } catch (e) { console.error(e); }
    };
    fetchUser();
  }, [currentUser]);

  useEffect(() => {
    // Canlı gönderi dinleme
    const unsubscribe = onSnapshot(collection(db, "city_posts"), (snapshot) => {
      const nowSec = Math.floor(Date.now() / 1000);
      const ONE_HOUR = 3600;

      const list = snapshot.docs.map(d => ({ id: d.id, ...d.data() }));

      // 1 saatten eski olanları ele ve Firestore'dan temizle
      const validPosts = [];
      list.forEach(post => {
        const ageSec = post.createdAt?.seconds ? (nowSec - post.createdAt.seconds) : 0;
        if (ageSec >= ONE_HOUR) {
          deleteDoc(doc(db, "city_posts", post.id)).catch(() => {});
        } else {
          validPosts.push(post);
        }
      });

      validPosts.sort((a, b) => (b.createdAt?.seconds || 0) - (a.createdAt?.seconds || 0));
      setPosts(validPosts);
    });
    return () => unsubscribe();
  }, []);

  const handleCreatePost = async (e) => {
    e.preventDefault();
    const rawContent = newContent.trim();
    if (!rawContent || loading) return;
    if (!currentUser) return alert("Lütfen giriş yapın!");

    if (containsProfanity(rawContent)) {
      return alert("Lütfen küfür veya argo kelimeler içeren gönderiler paylaşmayınız!");
    }

    const content = filterProfanity(rawContent);

    setLoading(true);
    try {
      await addDoc(collection(db, "city_posts"), {
        content: content,
        district: location.trim() || "Genel",
        userId: currentUser.uid,
        authorName: username || currentUser.displayName || "Kullanıcı",
        createdAt: serverTimestamp()
      });
      setNewContent('');
      setLocation('');
    } catch (err) {
      console.error(err);
      alert("Gönderi paylaşılamadı!");
    } finally {
      setLoading(false);
    }
  };

  const handleDeletePost = async (postId) => {
    if (window.confirm("Bu gönderinizi silmek istediğinize emin misiniz?")) {
      try {
        await deleteDoc(doc(db, "city_posts", postId));
      } catch (err) {
        console.error(err);
        alert("Silinemedi!");
      }
    }
  };

  const toggleExpandPost = (postId) => {
    setExpandedPostIds(prev =>
      prev.includes(postId) ? prev.filter(id => id !== postId) : [...prev, postId]
    );
  };

  const getRemainingTime = (timestamp) => {
    if (!timestamp?.seconds) return '59 dk kaldı';
    const ageSec = Math.floor(Date.now() / 1000) - timestamp.seconds;
    const remainingSec = 3600 - ageSec;
    if (remainingSec <= 0) return 'Süresi doldu';
    const remainingMin = Math.ceil(remainingSec / 60);
    return `${remainingMin} dk kaldı`;
  };

  return (
    <div className="p-2 max-w-md mx-auto min-h-[80vh] pb-24 font-sans">
      {/* Header Banner */}
      <div className="bg-amber-800 dark:bg-amber-900/60 text-white p-5 rounded-3xl mb-4 shadow-xl border border-amber-700/50 relative overflow-hidden">
        <div className="relative z-10">
          <div className="flex items-center justify-between mb-1">
            <div className="flex items-center gap-1.5">
              <Sparkles size={18} className="text-amber-300 animate-pulse" />
              <span className="text-[10px] font-black uppercase tracking-widest text-amber-200">CANLI ŞEHİR KÜRSÜSÜ</span>
            </div>
            <div className="flex items-center gap-1 bg-amber-900/80 px-2.5 py-1 rounded-full text-[9px] font-black border border-amber-500/30 text-amber-200">
              <Clock size={12} /> 1 SAAT SÜRELİ
            </div>
          </div>
          <h2 className="text-xl font-black italic uppercase tracking-tight">📢 CANLI ŞEHİR KÜRSÜSÜ</h2>
          <p className="text-[10px] font-bold text-amber-100/80 mt-1">
            Tüm şehir ve ilçelerden sorularınız, tavsiyeleriniz ve duyurularınız!
          </p>
        </div>
      </div>

      {/* Paylaşım Oluşturma Formu */}
      <form onSubmit={handleCreatePost} className="bg-white dark:bg-stone-900 p-4 rounded-3xl border border-stone-200 dark:border-stone-800 shadow-md mb-4 space-y-3">
        <textarea
          required
          rows={3}
          value={newContent}
          onChange={(e) => setNewContent(e.target.value)}
          placeholder="Şehriniz hakkında ne sormak veya paylaşmak istersiniz? (Örn: Usta tavsiyesi, Elektrik kesintisi, Yol durumu vb.)"
          className="w-full p-4 bg-stone-50 dark:bg-stone-800 rounded-2xl text-xs font-bold text-stone-900 dark:text-white outline-none border-none resize-none placeholder-stone-400"
        />

        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-1.5 bg-stone-100 dark:bg-stone-800 px-3 py-2 rounded-2xl border border-stone-200 dark:border-stone-700 flex-1">
            <MapPin size={14} className="text-amber-800 dark:text-amber-400 shrink-0" />
            <input
              type="text"
              value={location}
              onChange={(e) => setLocation(e.target.value)}
              placeholder="Şehir / İlçe (Örn: Kadıköy, İstanbul)"
              className="w-full bg-transparent text-xs font-bold text-stone-900 dark:text-white outline-none placeholder-stone-400"
            />
          </div>

          <button
            type="submit"
            disabled={!newContent.trim() || loading}
            className="bg-amber-800 dark:bg-amber-700 text-white px-5 py-3 rounded-2xl font-black text-xs uppercase flex items-center justify-center gap-2 active:scale-95 disabled:opacity-50 transition-all shadow-md shrink-0"
          >
            {loading ? <Loader2 size={16} className="animate-spin" /> : <><Send size={14} /> PAYLAŞ</>}
          </button>
        </div>
      </form>

      {/* Gönderi Akışı */}
      <div className="space-y-3">
        {posts.length === 0 ? (
          <div className="bg-white dark:bg-stone-900 p-8 rounded-3xl text-center border border-stone-100 dark:border-stone-800 shadow-sm">
            <MessageSquare size={36} className="mx-auto text-stone-300 dark:text-stone-700 mb-2" />
            <p className="text-xs font-bold text-stone-500 dark:text-stone-400">Şu an aktif bir paylaşım yok.</p>
            <p className="text-[10px] font-bold text-amber-800 dark:text-amber-400 mt-1">İlk canlı soruyu veya paylaşımı sen yap!</p>
          </div>
        ) : (
          posts.map(post => {
            const isMyPost = currentUser && post.userId === currentUser.uid;
            const isExpanded = expandedPostIds.includes(post.id);

            return (
              <div
                key={post.id}
                className="bg-white dark:bg-stone-900 p-4 rounded-3xl border border-stone-200 dark:border-stone-800 shadow-sm relative transition-all"
              >
                <div className="flex items-center justify-between mb-2">
                  <div className="flex items-center gap-2">
                    <div className="bg-amber-100 dark:bg-amber-900/40 p-2 rounded-full text-amber-800 dark:text-amber-400">
                      <User size={16} />
                    </div>
                    <div>
                      <h4 className="text-xs font-black text-stone-900 dark:text-white uppercase leading-none">{post.authorName || 'Kullanıcı'}</h4>
                      <span className="text-[8px] font-bold text-amber-800 dark:text-amber-400 uppercase flex items-center gap-0.5 mt-0.5">
                        <MapPin size={8} /> {post.district || 'Genel'}
                      </span>
                    </div>
                  </div>

                  <div className="flex items-center gap-2">
                    <span className="text-[9px] font-black text-amber-800 dark:text-amber-400 bg-amber-50 dark:bg-amber-950/50 px-2 py-0.5 rounded-full border border-amber-200 dark:border-amber-800 flex items-center gap-1">
                      <Clock size={10} /> {getRemainingTime(post.createdAt)}
                    </span>
                    {isMyPost && (
                      <button
                        onClick={() => handleDeletePost(post.id)}
                        className="p-1.5 text-stone-400 hover:text-red-500 active:scale-125 transition-all"
                        title="Gönderimi Sil"
                      >
                        <Trash2 size={16} />
                      </button>
                    )}
                  </div>
                </div>

                <p className="text-xs font-bold text-stone-800 dark:text-stone-200 leading-relaxed whitespace-pre-wrap pl-1">
                  {filterProfanity(post.content)}
                </p>

                {/* Cevapları Göster / Cevap Yaz Butonu */}
                <button
                  onClick={() => toggleExpandPost(post.id)}
                  className="text-[10px] font-black text-amber-800 dark:text-amber-400 flex items-center gap-1 mt-3 hover:underline pt-1"
                >
                  <MessageSquare size={13} />
                  {isExpanded ? 'Cevapları Gizle' : 'Cevaplar & Cevap Yaz'}
                  {isExpanded ? <ChevronUp size={12} /> : <ChevronDown size={12} />}
                </button>

                {/* Cevap Alanı */}
                {isExpanded && (
                  <PostReplySection post={post} currentUser={currentUser} username={username} />
                )}
              </div>
            );
          })
        )}
      </div>
    </div>
  );
};

export default CityFeed;