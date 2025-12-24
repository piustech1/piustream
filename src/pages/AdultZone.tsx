import { useState, useEffect } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { Lock, ArrowLeft, AlertTriangle, MessageCircle, Play, X } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import { ref, onValue } from "firebase/database";
import { database } from "@/lib/firebase";
import MainLayout from "@/components/MainLayout";
import { Button } from "@/components/ui/button";
import { SkeletonRow } from "@/components/Skeletons";
import { Movie } from "@/hooks/useMovies";

const DEFAULT_PIN = "pik1";

const AdultZone = () => {
  const navigate = useNavigate();
  const [isUnlocked, setIsUnlocked] = useState(false);
  const [pin, setPin] = useState("");
  const [error, setError] = useState("");
  const [adultContent, setAdultContent] = useState<Movie[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedMovie, setSelectedMovie] = useState<Movie | null>(null);

  useEffect(() => {
    const unlocked = sessionStorage.getItem("adultUnlocked") === "true";
    setIsUnlocked(unlocked);
  }, []);

  useEffect(() => {
    if (!isUnlocked) {
      setLoading(false);
      return;
    }

    const contentRef = ref(database, "adultContent");
    const unsubscribe = onValue(contentRef, (snapshot) => {
      const data = snapshot.val();
      if (data) {
        const contentList = Object.entries(data).map(([id, content]: [string, any]) => ({
          id,
          ...content,
        }));
        setAdultContent(contentList);
      }
      setLoading(false);
    });

    return () => unsubscribe();
  }, [isUnlocked]);

  const handlePinSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (pin === DEFAULT_PIN) {
      setIsUnlocked(true);
      sessionStorage.setItem("adultUnlocked", "true");
      setError("");
    } else {
      setError("Incorrect PIN. Please try again.");
      setPin("");
    }
  };

  const handleLock = () => {
    setIsUnlocked(false);
    sessionStorage.removeItem("adultUnlocked");
    setSelectedMovie(null);
  };

  if (!isUnlocked) {
    return (
      <MainLayout>
        <div className="min-h-screen flex items-center justify-center p-4">
          <motion.div
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            className="w-full max-w-sm"
          >
            <div className="bg-card rounded-2xl p-6 border border-border shadow-xl">
              <div className="text-center mb-6">
                <div className="w-16 h-16 mx-auto mb-4 rounded-full bg-gradient-to-br from-rose-500 to-pink-600 flex items-center justify-center">
                  <Lock className="w-7 h-7 text-white" />
                </div>
                <h1 className="text-xl font-bold text-foreground mb-1">Adult Zone</h1>
                <p className="text-sm text-muted-foreground">Enter PIN to access 18+ content</p>
              </div>

              <form onSubmit={handlePinSubmit} className="space-y-4">
                <div>
                  <input
                    type="password"
                    value={pin}
                    onChange={(e) => setPin(e.target.value)}
                    placeholder="Enter PIN"
                    className="w-full h-12 px-4 rounded-xl bg-muted border border-border text-foreground text-center text-lg tracking-widest placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-rose-500/50"
                    autoFocus
                  />
                  {error && (
                    <p className="text-destructive text-sm mt-2 text-center flex items-center justify-center gap-1">
                      <AlertTriangle className="w-3 h-3" />
                      {error}
                    </p>
                  )}
                </div>

                <Button
                  type="submit"
                  className="w-full h-11 bg-gradient-to-r from-rose-500 to-pink-600 hover:from-rose-600 hover:to-pink-700"
                >
                  Unlock
                </Button>
              </form>

              <div className="mt-6 pt-4 border-t border-border">
                <a
                  href="https://wa.me/256709728322?text=I%20need%20the%20Adult%20Zone%20PIN"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center justify-center gap-2 text-sm text-muted-foreground hover:text-foreground transition-colors"
                >
                  <MessageCircle className="w-4 h-4" />
                  Request PIN
                </a>
              </div>
            </div>

            <button
              onClick={() => navigate(-1)}
              className="mt-4 w-full text-sm text-muted-foreground hover:text-foreground transition-colors"
            >
              Go Back
            </button>
          </motion.div>
        </div>
      </MainLayout>
    );
  }

  return (
    <MainLayout>
      {/* Video Player Modal */}
      <AnimatePresence>
        {selectedMovie && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 bg-black"
          >
            <button
              onClick={() => setSelectedMovie(null)}
              className="absolute top-4 right-4 z-10 w-10 h-10 rounded-full bg-white/10 backdrop-blur-sm flex items-center justify-center hover:bg-white/20 transition-colors"
            >
              <X className="w-5 h-5 text-white" />
            </button>
            <video
              src={`https://zfcsumtxuxgyxkabwatt.supabase.co/functions/v1/video-proxy?url=${encodeURIComponent(selectedMovie.streamUrl)}`}
              controls
              autoPlay
              playsInline
              className="w-full h-full object-contain"
            />
          </motion.div>
        )}
      </AnimatePresence>

      <div className="pt-16 pb-24">
        {/* Header */}
        <div className="px-4 mb-6">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <button
                onClick={() => navigate(-1)}
                className="w-10 h-10 rounded-full bg-muted flex items-center justify-center hover:bg-muted/80 transition-colors"
              >
                <ArrowLeft className="w-5 h-5 text-foreground" />
              </button>
              <div className="flex items-center gap-2">
                <Lock className="w-5 h-5 text-rose-500" />
                <h1 className="text-xl font-bold text-foreground">Adult Zone</h1>
                <span className="px-1.5 py-0.5 bg-rose-500/20 text-rose-400 text-[10px] rounded font-bold">18+</span>
              </div>
            </div>
            <button
              onClick={handleLock}
              className="px-3 py-1.5 bg-muted rounded-lg text-sm text-muted-foreground hover:text-foreground transition-colors flex items-center gap-1.5"
            >
              <Lock className="w-3.5 h-3.5" />
              Lock
            </button>
          </div>
        </div>

        {/* Content */}
        {loading ? (
          <SkeletonRow />
        ) : adultContent.length > 0 ? (
          <div className="px-4">
            <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-5 lg:grid-cols-6 gap-3">
              {adultContent.map((movie, index) => (
                <motion.div
                  key={movie.id}
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: index * 0.05 }}
                  className="cursor-pointer group"
                  onClick={() => setSelectedMovie(movie)}
                >
                  <div className="relative aspect-[2/3] rounded-xl overflow-hidden bg-muted">
                    <img
                      src={movie.poster || "/placeholder.svg"}
                      alt={movie.title}
                      className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105"
                      loading="lazy"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity" />
                    <div className="absolute inset-0 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity">
                      <div className="w-12 h-12 rounded-full bg-rose-500/90 flex items-center justify-center">
                        <Play className="w-5 h-5 text-white fill-current ml-0.5" />
                      </div>
                    </div>
                  </div>
                </motion.div>
              ))}
            </div>
          </div>
        ) : (
          <div className="flex flex-col items-center justify-center py-20 px-4 text-center">
            <div className="w-16 h-16 mb-4 rounded-full bg-muted flex items-center justify-center">
              <Lock className="w-8 h-8 text-muted-foreground" />
            </div>
            <h2 className="text-lg font-bold text-foreground mb-1">No Content Available</h2>
            <p className="text-muted-foreground text-sm max-w-sm">
              Adult content will appear here when available.
            </p>
          </div>
        )}
      </div>
    </MainLayout>
  );
};

export default AdultZone;
