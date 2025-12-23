import { useState, useEffect } from "react";
import { Search, Trash2, Edit, Eye, Loader2 } from "lucide-react";
import { ref, onValue, remove, update } from "firebase/database";
import { database } from "@/lib/firebase";
import { Movie } from "@/hooks/useMovies";
import { Button } from "@/components/ui/button";
import { toast } from "@/hooks/use-toast";

const AdminManageMovies = () => {
  const [movies, setMovies] = useState<Movie[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");
  const [filterSection, setFilterSection] = useState("all");
  const [deleting, setDeleting] = useState<string | null>(null);

  useEffect(() => {
    const moviesRef = ref(database, "movies");
    
    const unsubscribe = onValue(moviesRef, (snapshot) => {
      const data = snapshot.val();
      if (data) {
        const moviesArray = Object.entries(data).map(([id, movie]) => ({
          id,
          ...(movie as Omit<Movie, "id">)
        })).sort((a, b) => b.uploadDate - a.uploadDate);
        setMovies(moviesArray);
      } else {
        setMovies([]);
      }
      setLoading(false);
    });

    return () => unsubscribe();
  }, []);

  const handleDelete = async (movieId: string) => {
    if (!confirm("Are you sure you want to delete this movie?")) return;
    
    setDeleting(movieId);
    try {
      await remove(ref(database, `movies/${movieId}`));
      toast({ title: "Movie deleted successfully" });
    } catch (error) {
      toast({ title: "Failed to delete movie", variant: "destructive" });
    } finally {
      setDeleting(null);
    }
  };

  const toggleFeatured = async (movieId: string, currentValue: boolean) => {
    try {
      await update(ref(database, `movies/${movieId}`), { featured: !currentValue });
      toast({ title: `Movie ${!currentValue ? "featured" : "unfeatured"}` });
    } catch (error) {
      toast({ title: "Failed to update", variant: "destructive" });
    }
  };

  const toggleTrending = async (movieId: string, currentValue: boolean) => {
    try {
      await update(ref(database, `movies/${movieId}`), { trending: !currentValue });
      toast({ title: `Movie ${!currentValue ? "added to" : "removed from"} trending` });
    } catch (error) {
      toast({ title: "Failed to update", variant: "destructive" });
    }
  };

  const filteredMovies = movies.filter(movie => {
    const matchesSearch = movie.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
                          movie.vj?.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesSection = filterSection === "all" || movie.section === filterSection;
    return matchesSearch && matchesSection;
  });

  return (
    <div>
      <h1 className="text-2xl font-bold text-foreground mb-6">Manage Movies</h1>

      {/* Filters */}
      <div className="flex flex-col md:flex-row gap-3 mb-6">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search by title or VJ..."
            className="w-full pl-10 pr-4 py-2 bg-card rounded-lg text-foreground border border-border focus:outline-none focus:ring-2 focus:ring-primary"
          />
        </div>
        <select
          value={filterSection}
          onChange={(e) => setFilterSection(e.target.value)}
          className="px-4 py-2 bg-card rounded-lg text-foreground border border-border focus:outline-none focus:ring-2 focus:ring-primary"
        >
          <option value="all">All Sections</option>
          <option value="popular">Popular</option>
          <option value="trending">Trending</option>
          <option value="new">New Releases</option>
          <option value="featured">Featured</option>
          <option value="animations">Animations</option>
        </select>
      </div>

      {/* Movies Grid */}
      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {Array.from({ length: 6 }).map((_, i) => (
            <div key={i} className="h-32 shimmer rounded-xl" />
          ))}
        </div>
      ) : filteredMovies.length === 0 ? (
        <div className="text-center py-12">
          <p className="text-muted-foreground">No movies found</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {filteredMovies.map((movie) => (
            <div key={movie.id} className="bg-card rounded-xl border border-border overflow-hidden">
              <div className="flex">
                <img
                  src={movie.poster || "/placeholder.svg"}
                  alt={movie.title}
                  className="w-20 h-28 object-cover flex-shrink-0"
                />
                <div className="flex-1 p-3 min-w-0">
                  <h3 className="font-semibold text-foreground truncate">{movie.title}</h3>
                  <p className="text-xs text-muted-foreground">
                    {movie.year} {movie.genre && `• ${movie.genre}`}
                  </p>
                  {movie.vj && (
                    <span className="inline-block mt-1 px-2 py-0.5 bg-secondary/20 text-secondary text-xs rounded">
                      {movie.vj}
                    </span>
                  )}
                  <div className="flex items-center gap-2 mt-2 text-xs text-muted-foreground">
                    <Eye className="w-3 h-3" />
                    <span>{movie.views || 0} views</span>
                    {movie.isSeries && (
                      <span className="px-1.5 py-0.5 bg-primary/20 text-primary rounded text-[10px]">
                        SERIES
                      </span>
                    )}
                  </div>
                </div>
              </div>

              {/* Actions */}
              <div className="flex items-center justify-between p-2 border-t border-border bg-muted/30">
                <div className="flex gap-1">
                  <button
                    onClick={() => toggleFeatured(movie.id, movie.featured)}
                    className={`px-2 py-1 text-xs rounded ${movie.featured ? "bg-primary text-primary-foreground" : "bg-muted text-muted-foreground"}`}
                  >
                    Featured
                  </button>
                  <button
                    onClick={() => toggleTrending(movie.id, movie.trending)}
                    className={`px-2 py-1 text-xs rounded ${movie.trending ? "bg-secondary text-secondary-foreground" : "bg-muted text-muted-foreground"}`}
                  >
                    Trending
                  </button>
                </div>
                <button
                  onClick={() => handleDelete(movie.id)}
                  disabled={deleting === movie.id}
                  className="p-2 text-destructive hover:bg-destructive/10 rounded-lg transition-colors"
                >
                  {deleting === movie.id ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <Trash2 className="w-4 h-4" />
                  )}
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      <p className="text-sm text-muted-foreground mt-4">
        Showing {filteredMovies.length} of {movies.length} movies
      </p>
    </div>
  );
};

export default AdminManageMovies;
