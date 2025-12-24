import { useState } from "react";
import { Search, Loader2, Plus, Trash2, ChevronDown, ChevronUp, Tv } from "lucide-react";
import { ref, push, set } from "firebase/database";
import { database } from "@/lib/firebase";
import { searchTVShows, getImageUrl, TMDBMovie } from "@/lib/tmdb";
import { Button } from "@/components/ui/button";
import { toast } from "@/hooks/use-toast";

interface Episode {
  title: string;
  streamUrl: string;
  backdrop: string;
}

interface Season {
  episodes: { [key: string]: Episode };
}

const AdminAddSeries = () => {
  const [searchQuery, setSearchQuery] = useState("");
  const [searchResults, setSearchResults] = useState<TMDBMovie[]>([]);
  const [searching, setSearching] = useState(false);
  const [saving, setSaving] = useState(false);
  const [expandedSeasons, setExpandedSeasons] = useState<string[]>(["season_1"]);
  
  const [formData, setFormData] = useState({
    title: "",
    description: "",
    year: "",
    genre: "",
    rating: "★★★★☆",
    vj: "",
    poster: "",
    backdrop: "",
    section: "popular",
    featured: false,
    trending: false,
  });

  const [seasons, setSeasons] = useState<{ [key: string]: Season }>({
    season_1: { episodes: {} }
  });

  const handleSearch = async () => {
    if (!searchQuery.trim()) return;
    
    setSearching(true);
    try {
      const results = await searchTVShows(searchQuery);
      setSearchResults(results.slice(0, 10));
    } catch (error) {
      toast({ title: "Search failed", variant: "destructive" });
    } finally {
      setSearching(false);
    }
  };

  const selectFromTMDB = (item: TMDBMovie) => {
    setFormData({
      ...formData,
      title: item.name || item.title || "",
      description: item.overview,
      year: (item.first_air_date || item.release_date || "").substring(0, 4),
      poster: getImageUrl(item.poster_path, "w500"),
      backdrop: getImageUrl(item.backdrop_path, "w1280"),
    });
    setSearchResults([]);
    setSearchQuery("");
  };

  const addSeason = () => {
    const seasonNumber = Object.keys(seasons).length + 1;
    const seasonKey = `season_${seasonNumber}`;
    setSeasons({
      ...seasons,
      [seasonKey]: { episodes: {} }
    });
    setExpandedSeasons([...expandedSeasons, seasonKey]);
  };

  const removeSeason = (seasonKey: string) => {
    if (Object.keys(seasons).length === 1) {
      toast({ title: "Must have at least one season", variant: "destructive" });
      return;
    }
    const newSeasons = { ...seasons };
    delete newSeasons[seasonKey];
    setSeasons(newSeasons);
    setExpandedSeasons(expandedSeasons.filter(s => s !== seasonKey));
  };

  const addEpisode = (seasonKey: string) => {
    const episodeNumber = Object.keys(seasons[seasonKey].episodes).length + 1;
    const episodeKey = `episode_${episodeNumber}`;
    setSeasons({
      ...seasons,
      [seasonKey]: {
        ...seasons[seasonKey],
        episodes: {
          ...seasons[seasonKey].episodes,
          [episodeKey]: { title: "", streamUrl: "", backdrop: "" }
        }
      }
    });
  };

  const removeEpisode = (seasonKey: string, episodeKey: string) => {
    const newEpisodes = { ...seasons[seasonKey].episodes };
    delete newEpisodes[episodeKey];
    setSeasons({
      ...seasons,
      [seasonKey]: { ...seasons[seasonKey], episodes: newEpisodes }
    });
  };

  const updateEpisode = (
    seasonKey: string, 
    episodeKey: string, 
    field: keyof Episode, 
    value: string
  ) => {
    setSeasons({
      ...seasons,
      [seasonKey]: {
        ...seasons[seasonKey],
        episodes: {
          ...seasons[seasonKey].episodes,
          [episodeKey]: {
            ...seasons[seasonKey].episodes[episodeKey],
            [field]: value
          }
        }
      }
    });
  };

  const toggleSeason = (seasonKey: string) => {
    if (expandedSeasons.includes(seasonKey)) {
      setExpandedSeasons(expandedSeasons.filter(s => s !== seasonKey));
    } else {
      setExpandedSeasons([...expandedSeasons, seasonKey]);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!formData.title.trim()) {
      toast({ title: "Title is required", variant: "destructive" });
      return;
    }

    // Check if there's at least one episode
    const hasEpisodes = Object.values(seasons).some(s => Object.keys(s.episodes).length > 0);
    if (!hasEpisodes) {
      toast({ title: "Add at least one episode", variant: "destructive" });
      return;
    }

    setSaving(true);
    try {
      const moviesRef = ref(database, "movies");
      const newSeriesRef = push(moviesRef);
      
      // Convert seasons to the expected format
      const episodesData: { [season: string]: { [ep: string]: Episode } } = {};
      Object.entries(seasons).forEach(([seasonKey, seasonData]) => {
        if (Object.keys(seasonData.episodes).length > 0) {
          episodesData[seasonKey] = seasonData.episodes;
        }
      });

      await set(newSeriesRef, {
        ...formData,
        isSeries: true,
        episodes: episodesData,
        views: 0,
        uploadDate: Date.now(),
        timestamp: Date.now(),
      });

      toast({ title: "Series added successfully!" });
      
      // Reset form
      setFormData({
        title: "",
        description: "",
        year: "",
        genre: "",
        rating: "★★★★☆",
        vj: "",
        poster: "",
        backdrop: "",
        section: "popular",
        featured: false,
        trending: false,
      });
      setSeasons({ season_1: { episodes: {} } });
    } catch (error) {
      toast({ title: "Failed to add series", variant: "destructive" });
    } finally {
      setSaving(false);
    }
  };

  return (
    <div>
      <h1 className="text-2xl font-bold text-foreground mb-6 flex items-center gap-2">
        <Tv className="w-6 h-6 text-primary" />
        Add New Series
      </h1>

      {/* TMDB Search */}
      <div className="bg-card rounded-xl p-4 mb-6 border border-border">
        <h3 className="text-sm font-semibold text-foreground mb-3">Search TMDB</h3>
        <div className="flex gap-2">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && handleSearch()}
              placeholder="Search TV shows..."
              className="w-full pl-10 pr-4 py-2 bg-muted rounded-lg text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary"
            />
          </div>
          <Button onClick={handleSearch} disabled={searching}>
            {searching ? <Loader2 className="w-4 h-4 animate-spin" /> : "Search"}
          </Button>
        </div>

        {searchResults.length > 0 && (
          <div className="mt-4 grid grid-cols-2 md:grid-cols-4 lg:grid-cols-5 gap-3">
            {searchResults.map((item) => (
              <button
                key={item.id}
                onClick={() => selectFromTMDB(item)}
                className="text-left bg-muted rounded-lg overflow-hidden hover:ring-2 hover:ring-primary transition-all"
              >
                <img
                  src={getImageUrl(item.poster_path)}
                  alt={item.name || item.title}
                  className="w-full aspect-[2/3] object-cover"
                />
                <div className="p-2">
                  <p className="text-xs font-medium text-foreground truncate">
                    {item.name || item.title}
                  </p>
                  <p className="text-xs text-muted-foreground">
                    {(item.first_air_date || item.release_date || "").substring(0, 4)}
                  </p>
                </div>
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Form */}
      <form onSubmit={handleSubmit} className="space-y-6">
        {/* Basic Info */}
        <div className="bg-card rounded-xl p-4 border border-border">
          <h3 className="text-sm font-semibold text-foreground mb-4">Series Information</h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-foreground mb-1">Title *</label>
              <input
                type="text"
                value={formData.title}
                onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                required
                className="w-full px-3 py-2 bg-muted rounded-lg text-foreground focus:outline-none focus:ring-2 focus:ring-primary"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-foreground mb-1">Year</label>
              <input
                type="text"
                value={formData.year}
                onChange={(e) => setFormData({ ...formData, year: e.target.value })}
                className="w-full px-3 py-2 bg-muted rounded-lg text-foreground focus:outline-none focus:ring-2 focus:ring-primary"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-foreground mb-1">Genre</label>
              <input
                type="text"
                value={formData.genre}
                onChange={(e) => setFormData({ ...formData, genre: e.target.value })}
                placeholder="Action, Drama, Comedy..."
                className="w-full px-3 py-2 bg-muted rounded-lg text-foreground focus:outline-none focus:ring-2 focus:ring-primary"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-foreground mb-1">VJ</label>
              <input
                type="text"
                value={formData.vj}
                onChange={(e) => setFormData({ ...formData, vj: e.target.value })}
                placeholder="VJ Junior, VJ Emmy..."
                className="w-full px-3 py-2 bg-muted rounded-lg text-foreground focus:outline-none focus:ring-2 focus:ring-primary"
              />
            </div>

            <div className="md:col-span-2">
              <label className="block text-sm font-medium text-foreground mb-1">Description</label>
              <textarea
                value={formData.description}
                onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                rows={3}
                className="w-full px-3 py-2 bg-muted rounded-lg text-foreground focus:outline-none focus:ring-2 focus:ring-primary resize-none"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-foreground mb-1">Poster URL</label>
              <input
                type="url"
                value={formData.poster}
                onChange={(e) => setFormData({ ...formData, poster: e.target.value })}
                className="w-full px-3 py-2 bg-muted rounded-lg text-foreground focus:outline-none focus:ring-2 focus:ring-primary"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-foreground mb-1">Backdrop URL</label>
              <input
                type="url"
                value={formData.backdrop}
                onChange={(e) => setFormData({ ...formData, backdrop: e.target.value })}
                className="w-full px-3 py-2 bg-muted rounded-lg text-foreground focus:outline-none focus:ring-2 focus:ring-primary"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-foreground mb-1">Section</label>
              <select
                value={formData.section}
                onChange={(e) => setFormData({ ...formData, section: e.target.value })}
                className="w-full px-3 py-2 bg-muted rounded-lg text-foreground focus:outline-none focus:ring-2 focus:ring-primary"
              >
                <option value="popular">Popular</option>
                <option value="trending">Trending</option>
                <option value="new">New Releases</option>
                <option value="featured">Featured</option>
              </select>
            </div>

            <div className="flex gap-6 items-center">
              <label className="flex items-center gap-2">
                <input
                  type="checkbox"
                  checked={formData.featured}
                  onChange={(e) => setFormData({ ...formData, featured: e.target.checked })}
                  className="w-4 h-4 accent-primary"
                />
                <span className="text-sm text-foreground">Featured</span>
              </label>
              <label className="flex items-center gap-2">
                <input
                  type="checkbox"
                  checked={formData.trending}
                  onChange={(e) => setFormData({ ...formData, trending: e.target.checked })}
                  className="w-4 h-4 accent-primary"
                />
                <span className="text-sm text-foreground">Trending</span>
              </label>
            </div>
          </div>

          {/* Image Previews */}
          {(formData.poster || formData.backdrop) && (
            <div className="mt-4 flex gap-4">
              {formData.poster && (
                <div>
                  <p className="text-xs text-muted-foreground mb-1">Poster Preview</p>
                  <img src={formData.poster} alt="Poster" className="w-20 h-28 object-cover rounded" />
                </div>
              )}
              {formData.backdrop && (
                <div>
                  <p className="text-xs text-muted-foreground mb-1">Backdrop Preview</p>
                  <img src={formData.backdrop} alt="Backdrop" className="w-40 h-24 object-cover rounded" />
                </div>
              )}
            </div>
          )}
        </div>

        {/* Seasons & Episodes */}
        <div className="bg-card rounded-xl p-4 border border-border">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-sm font-semibold text-foreground">Seasons & Episodes</h3>
            <Button type="button" variant="outline" size="sm" onClick={addSeason}>
              <Plus className="w-4 h-4 mr-1" />
              Add Season
            </Button>
          </div>

          <div className="space-y-4">
            {Object.entries(seasons).map(([seasonKey, seasonData]) => (
              <div key={seasonKey} className="border border-border rounded-lg overflow-hidden">
                {/* Season Header */}
                <button
                  type="button"
                  onClick={() => toggleSeason(seasonKey)}
                  className="w-full flex items-center justify-between p-3 bg-muted/50 hover:bg-muted transition-colors"
                >
                  <span className="font-medium text-foreground capitalize">
                    {seasonKey.replace("_", " ")}
                    <span className="text-muted-foreground text-sm ml-2">
                      ({Object.keys(seasonData.episodes).length} episodes)
                    </span>
                  </span>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={(e) => { e.stopPropagation(); removeSeason(seasonKey); }}
                      className="p-1 hover:bg-destructive/20 rounded"
                    >
                      <Trash2 className="w-4 h-4 text-destructive" />
                    </button>
                    {expandedSeasons.includes(seasonKey) ? (
                      <ChevronUp className="w-4 h-4 text-muted-foreground" />
                    ) : (
                      <ChevronDown className="w-4 h-4 text-muted-foreground" />
                    )}
                  </div>
                </button>

                {/* Episodes */}
                {expandedSeasons.includes(seasonKey) && (
                  <div className="p-3 space-y-3">
                    {Object.entries(seasonData.episodes).map(([epKey, episode]) => (
                      <div key={epKey} className="bg-muted/30 rounded-lg p-3">
                        <div className="flex items-center justify-between mb-2">
                          <span className="text-sm font-medium text-foreground capitalize">
                            {epKey.replace("_", " ")}
                          </span>
                          <button
                            type="button"
                            onClick={() => removeEpisode(seasonKey, epKey)}
                            className="p-1 hover:bg-destructive/20 rounded"
                          >
                            <Trash2 className="w-3.5 h-3.5 text-destructive" />
                          </button>
                        </div>
                        <div className="grid grid-cols-1 md:grid-cols-3 gap-2">
                          <input
                            type="text"
                            placeholder="Episode Title"
                            value={episode.title}
                            onChange={(e) => updateEpisode(seasonKey, epKey, "title", e.target.value)}
                            className="px-3 py-2 bg-muted rounded-lg text-foreground text-sm focus:outline-none focus:ring-2 focus:ring-primary"
                          />
                          <input
                            type="url"
                            placeholder="Stream URL"
                            value={episode.streamUrl}
                            onChange={(e) => updateEpisode(seasonKey, epKey, "streamUrl", e.target.value)}
                            className="px-3 py-2 bg-muted rounded-lg text-foreground text-sm focus:outline-none focus:ring-2 focus:ring-primary"
                          />
                          <input
                            type="url"
                            placeholder="Episode Backdrop URL"
                            value={episode.backdrop}
                            onChange={(e) => updateEpisode(seasonKey, epKey, "backdrop", e.target.value)}
                            className="px-3 py-2 bg-muted rounded-lg text-foreground text-sm focus:outline-none focus:ring-2 focus:ring-primary"
                          />
                        </div>
                      </div>
                    ))}
                    
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => addEpisode(seasonKey)}
                      className="w-full"
                    >
                      <Plus className="w-4 h-4 mr-1" />
                      Add Episode to {seasonKey.replace("_", " ")}
                    </Button>
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>

        <Button type="submit" className="w-full" disabled={saving}>
          {saving ? <Loader2 className="w-4 h-4 animate-spin mr-2" /> : null}
          {saving ? "Saving..." : "Add Series"}
        </Button>
      </form>
    </div>
  );
};

export default AdminAddSeries;
