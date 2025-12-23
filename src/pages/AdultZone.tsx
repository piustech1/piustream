import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { Lock, ArrowLeft, MessageCircle, AlertTriangle, Film, Flame, Clock, Star } from "lucide-react";
import { motion } from "framer-motion";
import { ref, onValue } from "firebase/database";
import MainLayout from "@/components/MainLayout";
import ContentRow from "@/components/ContentRow";
import { Button } from "@/components/ui/button";
import { database } from "@/lib/firebase";
import { Movie } from "@/hooks/useMovies";
import { toast } from "sonner";

const DEFAULT_PIN = "pik1";

const AdultZone = () => {
  const navigate = useNavigate();
  const [isUnlocked, setIsUnlocked] = useState(false);
  const [pin, setPin] = useState("");
  const [error, setError] = useState("");
  const [adultContent, setAdultContent] = useState<Movie[]>([]);
  const [loading, setLoading] = useState(true);

  // Check session storage for unlock status
  useEffect(() => {
    const unlocked = sessionStorage.getItem("adult_zone_unlocked");
    if (unlocked === "true") {
      setIsUnlocked(true);
    }
  }, []);

  // Load adult content from Firebase
  useEffect(() => {
    if (!isUnlocked) {
      setLoading(false);
      return;
    }

    const adultRef = ref(database, "adultContent");
    
    const unsubscribe = onValue(adultRef, (snapshot) => {
      const data = snapshot.val();
      if (data) {
        const contentArray = Object.entries(data).map(([id, content]) => ({
          id,
          ...(content as Omit<Movie, "id">)
        }));
        setAdultContent(contentArray);
      } else {
        setAdultContent([]);
      }
      setLoading(false);
    });

    return () => unsubscribe();
  }, [isUnlocked]);

  const handlePinSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    
    if (pin === DEFAULT_PIN) {
      setIsUnlocked(true);
      sessionStorage.setItem("adult_zone_unlocked", "true");
      setError("");
      toast.success("Access granted!");
    } else {
      setError("Incorrect PIN. Contact support for help.");
      setPin("");
    }
  };

  const handleRequestPin = () => {
    window.open("https://wa.me/256709728322?text=Hi,%20I%20need%20the%20Adult%20Zone%20PIN%20for%20MUNOWATCH+", "_blank");
  };

  const getFeatured = () => adultContent.filter(m => m.featured);
  const getPopular = () => [...adultContent].sort((a, b) => (b.views || 0) - (a.views || 0));
  const getNew = () => [...adultContent].sort((a, b) => (b.uploadDate || 0) - (a.uploadDate || 0));

  // PIN Entry Screen
  if (!isUnlocked) {
    return (
      <MainLayout>
        <div className="min-h-screen flex items-center justify-center p-4">
          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            className="w-full max-w-sm"
          >
            {/* Back Button */}
            <button
              onClick={() => navigate(-1)}
              className="flex items-center gap-2 text-muted-foreground hover:text-foreground mb-8 transition-colors"
            >
              <ArrowLeft className="w-5 h-5" />
              <span>Go Back</span>
            </button>

            {/* Lock Icon */}
            <div className="flex justify-center mb-6">
              <div className="w-20 h-20 rounded-full bg-gradient-to-br from-rose-500 to-pink-600 flex items-center justify-center shadow-lg">
                <Lock className="w-10 h-10 text-white" />
              </div>
            </div>

            {/* Title */}
            <div className="text-center mb-6">
              <div className="flex items-center justify-center gap-2 mb-2">
                <h1 className="text-2xl font-bold text-foreground">Adult Zone</h1>
                <span className="px-2 py-0.5 bg-rose-500/20 text-rose-400 text-xs rounded font-bold">18+</span>
              </div>
              <p className="text-muted-foreground text-sm">
                Enter your PIN to access age-restricted content
              </p>
            </div>

            {/* Age Warning */}
            <div className="flex items-start gap-3 p-4 bg-destructive/10 rounded-xl mb-6">
              <AlertTriangle className="w-5 h-5 text-destructive flex-shrink-0 mt-0.5" />
              <p className="text-sm text-destructive">
                This section contains adult content. You must be 18+ to access.
              </p>
            </div>

            {/* PIN Form */}
            <form onSubmit={handlePinSubmit} className="space-y-4">
              <div>
                <input
                  type="password"
                  value={pin}
                  onChange={(e) => setPin(e.target.value)}
                  placeholder="Enter PIN"
                  className="w-full h-14 text-center text-2xl tracking-[0.5em] bg-muted border border-border rounded-xl text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary/50"
                  maxLength={10}
                />
                {error && (
                  <p className="text-destructive text-sm text-center mt-2">{error}</p>
                )}
              </div>

              <Button type="submit" className="w-full h-12" disabled={!pin}>
                <Lock className="w-4 h-4 mr-2" />
                Unlock
              </Button>
            </form>

            {/* Get PIN */}
            <div className="mt-6 text-center">
              <p className="text-sm text-muted-foreground mb-3">Don't have a PIN?</p>
              <Button
                variant="outline"
                onClick={handleRequestPin}
                className="gap-2"
              >
                <MessageCircle className="w-4 h-4" />
                Request PIN via WhatsApp
              </Button>
            </div>
          </motion.div>
        </div>
      </MainLayout>
    );
  }

  // Adult Content View
  return (
    <MainLayout>
      <div className="min-h-screen pt-16 pb-24">
        {/* Header */}
        <div className="flex items-center justify-between px-4 py-4 border-b border-border">
          <div className="flex items-center gap-3">
            <button
              onClick={() => navigate(-1)}
              className="p-2 rounded-full hover:bg-muted transition-colors"
            >
              <ArrowLeft className="w-5 h-5 text-foreground" />
            </button>
            <div className="flex items-center gap-2">
              <h1 className="text-lg font-bold text-foreground">Adult Zone</h1>
              <span className="px-1.5 py-0.5 bg-rose-500/20 text-rose-400 text-[10px] rounded font-bold">18+</span>
            </div>
          </div>
          <Button
            variant="ghost"
            size="sm"
            onClick={() => {
              sessionStorage.removeItem("adult_zone_unlocked");
              setIsUnlocked(false);
            }}
            className="text-muted-foreground"
          >
            <Lock className="w-4 h-4 mr-1" />
            Lock
          </Button>
        </div>

        {/* Content */}
        {loading ? (
          <div className="p-4 space-y-6">
            {[...Array(3)].map((_, i) => (
              <div key={i}>
                <div className="h-5 w-32 shimmer rounded mb-3" />
                <div className="flex gap-3 overflow-hidden">
                  {[...Array(4)].map((_, j) => (
                    <div key={j} className="w-28 aspect-[2/3] shimmer rounded-xl flex-shrink-0" />
                  ))}
                </div>
              </div>
            ))}
          </div>
        ) : adultContent.length > 0 ? (
          <div className="py-4">
            {getFeatured().length > 0 && (
              <ContentRow title="Featured" icon={<Flame className="w-4 h-4 text-orange-500" />} movies={getFeatured()} />
            )}
            {getNew().length > 0 && (
              <ContentRow title="New Releases" icon={<Clock className="w-4 h-4 text-primary" />} movies={getNew().slice(0, 10)} />
            )}
            {getPopular().length > 0 && (
              <ContentRow title="Most Popular" icon={<Star className="w-4 h-4 text-yellow-500" />} movies={getPopular().slice(0, 10)} />
            )}
          </div>
        ) : (
          <div className="flex flex-col items-center justify-center py-20 text-center px-4">
            <div className="w-14 h-14 mb-3 rounded-full bg-muted flex items-center justify-center">
              <Film className="w-6 h-6 text-muted-foreground" />
            </div>
            <h3 className="text-base font-semibold text-foreground mb-1">No Content Yet</h3>
            <p className="text-muted-foreground text-sm max-w-sm">
              Adult content is being added. Check back soon!
            </p>
          </div>
        )}
      </div>
    </MainLayout>
  );
};

export default AdultZone;
