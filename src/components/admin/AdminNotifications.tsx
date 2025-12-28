import { useState, useEffect } from "react";
import { Send, Loader2, Bell, Film, Tv, Megaphone, Gift, RefreshCw, Image, Search, Smartphone } from "lucide-react";
import { ref, push, onValue } from "firebase/database";
import { database } from "@/lib/firebase";
import { Button } from "@/components/ui/button";
import { toast } from "@/hooks/use-toast";
import { motion } from "framer-motion";
import { searchMovies, searchTVShows, getImageUrl, TMDBMovie } from "@/lib/tmdb";
import { usePushNotifications } from "@/hooks/usePushNotifications";

interface Movie {
  id: string;
  title: string;
  poster: string;
  isSeries?: boolean;
}

type NotificationType = "new_movie" | "new_series" | "update" | "announcement" | "promo";

const notificationTypes = [
  { value: "new_movie", label: "New Movie", icon: Film, color: "from-blue-500 to-purple-500" },
  { value: "new_series", label: "New Series", icon: Tv, color: "from-green-500 to-teal-500" },
  { value: "update", label: "Update", icon: RefreshCw, color: "from-orange-500 to-yellow-500" },
  { value: "announcement", label: "Announcement", icon: Megaphone, color: "from-pink-500 to-red-500" },
  { value: "promo", label: "Promo", icon: Gift, color: "from-purple-500 to-indigo-500" },
] as const;

const AdminNotifications = () => {
  const [loading, setLoading] = useState(false);
  const [testLoading, setTestLoading] = useState(false);
  const [movies, setMovies] = useState<Movie[]>([]);
  const [searchQuery, setSearchQuery] = useState("");
  const [searchResults, setSearchResults] = useState<TMDBMovie[]>([]);
  const [searching, setSearching] = useState(false);
  const [formData, setFormData] = useState({
    title: "",
    message: "",
    type: "announcement" as NotificationType,
    poster: "",
    movieId: "",
  });
  
  const { token, isEnabled, requestPermission } = usePushNotifications();

  const sendTestNotification = async () => {
    if (!isEnabled) {
      const granted = await requestPermission();
      if (!granted) return;
    }
    
    const currentToken = token || localStorage.getItem("munostream_fcm_token");
    if (!currentToken) {
      toast({ title: "No device token", description: "Enable notifications first.", variant: "destructive" });
      return;
    }

    setTestLoading(true);
    try {
      // Show a local notification directly via service worker
      if ("serviceWorker" in navigator && "Notification" in window && Notification.permission === "granted") {
        const registration = await navigator.serviceWorker.ready;
        await registration.showNotification("🎬 Test Notification", {
          body: "Push notifications are working! You'll receive alerts for new content.",
          icon: "/favicon.ico",
          badge: "/favicon.ico",
          tag: "test-notification",
          data: { test: true },
        } as NotificationOptions);
        toast({ title: "Test notification sent!", description: "Check your device notifications." });
      } else {
        toast({ title: "Cannot send test", description: "Notifications not available.", variant: "destructive" });
      }
    } catch (error) {
      console.error("Test notification error:", error);
      toast({ title: "Failed to send test", variant: "destructive" });
    } finally {
      setTestLoading(false);
    }
  };

  // Fetch movies for quick selection
  useEffect(() => {
    const moviesRef = ref(database, "movies");
    const unsubscribe = onValue(moviesRef, (snapshot) => {
      const data = snapshot.val();
      if (data) {
        const moviesArray = Object.entries(data).map(([id, movie]) => ({
          id,
          ...(movie as Omit<Movie, "id">),
        }));
        setMovies(moviesArray.slice(-20).reverse()); // Last 20 movies
      }
    });
    return () => unsubscribe();
  }, []);

  const handleSearch = async () => {
    if (!searchQuery.trim()) return;
    setSearching(true);
    try {
      const movieResults = await searchMovies(searchQuery);
      const tvResults = await searchTVShows(searchQuery);
      setSearchResults([...movieResults, ...tvResults].slice(0, 8));
    } catch {
      toast({ title: "Search failed", variant: "destructive" });
    } finally {
      setSearching(false);
    }
  };

  const selectTMDBItem = (item: TMDBMovie) => {
    setFormData({
      ...formData,
      title: `🎬 New: ${item.title || item.name}`,
      message: item.overview?.slice(0, 100) + "..." || "Now available on MunoStream",
      poster: getImageUrl(item.poster_path, "w500"),
      type: item.name ? "new_series" : "new_movie",
    });
    setSearchResults([]);
    setSearchQuery("");
  };

  const selectMovie = (movie: Movie) => {
    setFormData({
      ...formData,
      title: `🎬 New: ${movie.title}`,
      message: `${movie.title} is now available on MunoStream. Watch it now!`,
      poster: movie.poster,
      movieId: movie.id,
      type: movie.isSeries ? "new_series" : "new_movie",
    });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!formData.title.trim() || !formData.message.trim()) {
      toast({ title: "Please fill in all fields", variant: "destructive" });
      return;
    }

    setLoading(true);
    try {
      const notificationsRef = ref(database, "notifications");
      await push(notificationsRef, {
        title: formData.title,
        message: formData.message,
        type: formData.type,
        poster: formData.poster || null,
        movieId: formData.movieId || null,
        timestamp: Date.now(),
        read: false,
      });

      toast({ title: "Notification sent successfully!" });
      setFormData({ title: "", message: "", type: "announcement", poster: "", movieId: "" });
    } catch (error) {
      toast({ title: "Failed to send notification", variant: "destructive" });
    } finally {
      setLoading(false);
    }
  };

  const selectedType = notificationTypes.find(t => t.value === formData.type);
  const TypeIcon = selectedType?.icon || Bell;

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div className="flex items-center gap-3">
          <div className="p-3 rounded-xl bg-gradient-to-br from-primary/20 to-primary/5">
            <Bell className="w-6 h-6 text-primary" />
          </div>
          <div>
            <h1 className="text-2xl font-bold text-foreground">Send Notification</h1>
            <p className="text-sm text-muted-foreground">Broadcast messages to all app users</p>
          </div>
        </div>
        
        <Button
          onClick={sendTestNotification}
          disabled={testLoading}
          variant="outline"
          className="gap-2"
        >
          {testLoading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Smartphone className="w-4 h-4" />}
          Test on This Device
        </Button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Form Section */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="bg-card rounded-2xl p-6 border border-border shadow-lg"
        >
          <form onSubmit={handleSubmit} className="space-y-5">
            {/* Notification Type Selector */}
            <div>
              <label className="block text-sm font-medium text-foreground mb-3">Notification Type</label>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                {notificationTypes.map((type) => {
                  const Icon = type.icon;
                  const isSelected = formData.type === type.value;
                  return (
                    <button
                      key={type.value}
                      type="button"
                      onClick={() => setFormData({ ...formData, type: type.value })}
                      className={`p-3 rounded-xl border-2 transition-all ${
                        isSelected
                          ? "border-primary bg-primary/10"
                          : "border-border hover:border-muted-foreground/30"
                      }`}
                    >
                      <div className={`w-8 h-8 rounded-lg bg-gradient-to-br ${type.color} flex items-center justify-center mx-auto mb-2`}>
                        <Icon className="w-4 h-4 text-white" />
                      </div>
                      <p className={`text-xs font-medium ${isSelected ? "text-primary" : "text-muted-foreground"}`}>
                        {type.label}
                      </p>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* TMDB Search */}
            <div>
              <label className="block text-sm font-medium text-foreground mb-2">Search TMDB (Optional)</label>
              <div className="flex gap-2">
                <div className="relative flex-1">
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    onKeyDown={(e) => e.key === "Enter" && (e.preventDefault(), handleSearch())}
                    placeholder="Search movie or series..."
                    className="w-full pl-10 pr-4 py-2.5 bg-muted rounded-xl text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary"
                  />
                </div>
                <Button type="button" onClick={handleSearch} disabled={searching} variant="outline">
                  {searching ? <Loader2 className="w-4 h-4 animate-spin" /> : "Search"}
                </Button>
              </div>
              
              {searchResults.length > 0 && (
                <div className="mt-3 grid grid-cols-4 gap-2">
                  {searchResults.map((item) => (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => selectTMDBItem(item)}
                      className="rounded-lg overflow-hidden hover:ring-2 hover:ring-primary transition-all"
                    >
                      <img
                        src={getImageUrl(item.poster_path)}
                        alt={item.title || item.name}
                        className="w-full aspect-[2/3] object-cover"
                      />
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* Quick Select from Recent Movies */}
            {movies.length > 0 && (
              <div>
                <label className="block text-sm font-medium text-foreground mb-2">Quick Select (Recent Uploads)</label>
                <div className="flex gap-2 overflow-x-auto pb-2">
                  {movies.slice(0, 8).map((movie) => (
                    <button
                      key={movie.id}
                      type="button"
                      onClick={() => selectMovie(movie)}
                      className={`flex-shrink-0 w-14 rounded-lg overflow-hidden transition-all ${
                        formData.movieId === movie.id ? "ring-2 ring-primary" : "hover:ring-2 hover:ring-muted-foreground/50"
                      }`}
                    >
                      <img
                        src={movie.poster}
                        alt={movie.title}
                        className="w-full aspect-[2/3] object-cover"
                      />
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* Title Input */}
            <div>
              <label className="block text-sm font-medium text-foreground mb-2">Title *</label>
              <input
                type="text"
                value={formData.title}
                onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                placeholder="e.g., 🎬 New Movie Alert!"
                required
                className="w-full px-4 py-2.5 bg-muted rounded-xl text-foreground focus:outline-none focus:ring-2 focus:ring-primary"
              />
            </div>

            {/* Message Input */}
            <div>
              <label className="block text-sm font-medium text-foreground mb-2">Message *</label>
              <textarea
                value={formData.message}
                onChange={(e) => setFormData({ ...formData, message: e.target.value })}
                placeholder="Write your notification message..."
                required
                rows={3}
                className="w-full px-4 py-2.5 bg-muted rounded-xl text-foreground focus:outline-none focus:ring-2 focus:ring-primary resize-none"
              />
            </div>

            {/* Poster URL */}
            <div>
              <label className="block text-sm font-medium text-foreground mb-2">
                <span className="flex items-center gap-2">
                  <Image className="w-4 h-4" />
                  Poster URL (Optional)
                </span>
              </label>
              <input
                type="url"
                value={formData.poster}
                onChange={(e) => setFormData({ ...formData, poster: e.target.value })}
                placeholder="https://image.tmdb.org/..."
                className="w-full px-4 py-2.5 bg-muted rounded-xl text-foreground focus:outline-none focus:ring-2 focus:ring-primary"
              />
            </div>

            <Button type="submit" className="w-full h-12 text-base" disabled={loading}>
              {loading ? (
                <Loader2 className="w-5 h-5 animate-spin mr-2" />
              ) : (
                <Send className="w-5 h-5 mr-2" />
              )}
              {loading ? "Sending..." : "Send Notification"}
            </Button>
          </form>
        </motion.div>

        {/* Preview Section */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
          className="space-y-4"
        >
          <h3 className="text-lg font-semibold text-foreground">Preview</h3>
          
          {/* Mobile Preview */}
          <div className="bg-card rounded-2xl border border-border overflow-hidden shadow-lg">
            <div className="bg-muted/50 px-4 py-2 border-b border-border">
              <p className="text-xs text-muted-foreground text-center">Notification Preview</p>
            </div>
            
            <div className="p-4">
              {formData.title || formData.message ? (
                <div className="flex gap-3">
                  {/* Icon */}
                  <div className={`w-12 h-12 rounded-xl bg-gradient-to-br ${selectedType?.color || "from-primary to-primary/60"} flex items-center justify-center flex-shrink-0`}>
                    {formData.poster ? (
                      <img src={formData.poster} alt="Poster" className="w-full h-full object-cover rounded-xl" />
                    ) : (
                      <TypeIcon className="w-6 h-6 text-white" />
                    )}
                  </div>
                  
                  {/* Content */}
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 mb-1">
                      <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold bg-gradient-to-r ${selectedType?.color || "from-primary to-primary/60"} text-white`}>
                        {selectedType?.label.toUpperCase() || "NOTIFICATION"}
                      </span>
                      <span className="text-[10px] text-muted-foreground">Just now</span>
                    </div>
                    <p className="text-sm font-semibold text-foreground truncate">
                      {formData.title || "Notification Title"}
                    </p>
                    <p className="text-xs text-muted-foreground line-clamp-2">
                      {formData.message || "Your message will appear here..."}
                    </p>
                  </div>
                </div>
              ) : (
                <div className="flex items-center justify-center h-24 text-muted-foreground text-sm">
                  Start typing to see preview
                </div>
              )}
            </div>

            {/* Large Poster Preview */}
            {formData.poster && (
              <div className="px-4 pb-4">
                <div className="rounded-xl overflow-hidden">
                  <img 
                    src={formData.poster} 
                    alt="Notification Poster" 
                    className="w-full h-48 object-cover"
                  />
                </div>
              </div>
            )}
          </div>

          {/* Tips */}
          <div className="bg-muted/50 rounded-xl p-4 border border-border">
            <h4 className="text-sm font-semibold text-foreground mb-2">💡 Tips</h4>
            <ul className="text-xs text-muted-foreground space-y-1">
              <li>• Use emojis to make notifications more engaging</li>
              <li>• Add a poster image for new movie/series notifications</li>
              <li>• Keep messages short and actionable</li>
              <li>• Use "New Movie" or "New Series" type when uploading content</li>
            </ul>
          </div>
        </motion.div>
      </div>
    </div>
  );
};

export default AdminNotifications;