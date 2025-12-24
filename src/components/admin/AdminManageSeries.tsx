import { useState, useMemo } from "react";
import { Tv, Search, Edit2, Trash2, Plus, ChevronDown, ChevronUp, Play, Loader2 } from "lucide-react";
import { ref, remove, update } from "firebase/database";
import { database } from "@/lib/firebase";
import { useMovies, Movie } from "@/hooks/useMovies";
import { Button } from "@/components/ui/button";
import { toast } from "@/hooks/use-toast";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";

interface Episode {
  title: string;
  streamUrl: string;
  backdrop: string;
}

const AdminManageSeries = () => {
  const { movies } = useMovies();
  const [searchQuery, setSearchQuery] = useState("");
  const [expandedSeries, setExpandedSeries] = useState<string | null>(null);
  const [editingSeries, setEditingSeries] = useState<Movie | null>(null);
  const [editingEpisodes, setEditingEpisodes] = useState<{ [season: string]: { [ep: string]: Episode } }>({});
  const [saving, setSaving] = useState(false);

  const series = useMemo(() => 
    movies.filter(m => m.isSeries).sort((a, b) => b.uploadDate - a.uploadDate),
    [movies]
  );

  const filteredSeries = series.filter(s => 
    s.title.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const handleDelete = async (seriesId: string) => {
    if (!confirm("Delete this series and all its episodes?")) return;
    
    try {
      await remove(ref(database, `movies/${seriesId}`));
      toast({ title: "Series deleted" });
    } catch {
      toast({ title: "Failed to delete series", variant: "destructive" });
    }
  };

  const startEditing = (seriesItem: Movie) => {
    setEditingSeries(seriesItem);
    setEditingEpisodes(seriesItem.episodes || {});
  };

  const addSeason = () => {
    const seasonNum = Object.keys(editingEpisodes).length + 1;
    setEditingEpisodes({
      ...editingEpisodes,
      [`season_${seasonNum}`]: {}
    });
  };

  const removeSeason = (seasonKey: string) => {
    const newEpisodes = { ...editingEpisodes };
    delete newEpisodes[seasonKey];
    setEditingEpisodes(newEpisodes);
  };

  const addEpisode = (seasonKey: string) => {
    const epNum = Object.keys(editingEpisodes[seasonKey] || {}).length + 1;
    setEditingEpisodes({
      ...editingEpisodes,
      [seasonKey]: {
        ...editingEpisodes[seasonKey],
        [`episode_${epNum}`]: { title: "", streamUrl: "", backdrop: "" }
      }
    });
  };

  const removeEpisode = (seasonKey: string, epKey: string) => {
    const newSeasonEps = { ...editingEpisodes[seasonKey] };
    delete newSeasonEps[epKey];
    setEditingEpisodes({
      ...editingEpisodes,
      [seasonKey]: newSeasonEps
    });
  };

  const updateEpisode = (seasonKey: string, epKey: string, field: keyof Episode, value: string) => {
    setEditingEpisodes({
      ...editingEpisodes,
      [seasonKey]: {
        ...editingEpisodes[seasonKey],
        [epKey]: {
          ...editingEpisodes[seasonKey][epKey],
          [field]: value
        }
      }
    });
  };

  const handleSave = async () => {
    if (!editingSeries) return;
    
    setSaving(true);
    try {
      await update(ref(database, `movies/${editingSeries.id}`), {
        episodes: editingEpisodes
      });
      toast({ title: "Episodes updated" });
      setEditingSeries(null);
    } catch {
      toast({ title: "Failed to save", variant: "destructive" });
    } finally {
      setSaving(false);
    }
  };

  const getEpisodeCount = (seriesItem: Movie) => {
    if (!seriesItem.episodes) return 0;
    return Object.values(seriesItem.episodes).reduce(
      (total, season) => total + Object.keys(season).length, 
      0
    );
  };

  const getSeasonCount = (seriesItem: Movie) => {
    return seriesItem.episodes ? Object.keys(seriesItem.episodes).length : 0;
  };

  return (
    <div>
      <h1 className="text-2xl font-bold text-foreground mb-6 flex items-center gap-2">
        <Tv className="w-6 h-6 text-primary" />
        Manage Series
      </h1>

      {/* Search */}
      <div className="relative mb-6">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
        <input
          type="text"
          placeholder="Search series..."
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          className="w-full pl-10 pr-4 py-2 bg-muted rounded-lg text-foreground focus:outline-none focus:ring-2 focus:ring-primary"
        />
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 gap-4 mb-6">
        <div className="bg-card rounded-xl p-4 border border-border">
          <p className="text-2xl font-bold text-foreground">{series.length}</p>
          <p className="text-sm text-muted-foreground">Total Series</p>
        </div>
        <div className="bg-card rounded-xl p-4 border border-border">
          <p className="text-2xl font-bold text-foreground">
            {series.reduce((total, s) => total + getEpisodeCount(s), 0)}
          </p>
          <p className="text-sm text-muted-foreground">Total Episodes</p>
        </div>
      </div>

      {/* Series List */}
      <div className="space-y-3">
        {filteredSeries.map(seriesItem => (
          <div key={seriesItem.id} className="bg-card rounded-xl border border-border overflow-hidden">
            {/* Header */}
            <div 
              className="flex items-center gap-3 p-3 cursor-pointer hover:bg-muted/50 transition-colors"
              onClick={() => setExpandedSeries(expandedSeries === seriesItem.id ? null : seriesItem.id)}
            >
              <img 
                src={seriesItem.poster} 
                alt={seriesItem.title} 
                className="w-12 h-16 object-cover rounded"
              />
              <div className="flex-1 min-w-0">
                <h3 className="font-semibold text-foreground truncate">{seriesItem.title}</h3>
                <p className="text-sm text-muted-foreground">
                  {getSeasonCount(seriesItem)} seasons • {getEpisodeCount(seriesItem)} episodes
                </p>
              </div>
              <div className="flex items-center gap-2">
                <button
                  onClick={(e) => { e.stopPropagation(); startEditing(seriesItem); }}
                  className="p-2 rounded-lg hover:bg-muted transition-colors"
                >
                  <Edit2 className="w-4 h-4 text-muted-foreground" />
                </button>
                <button
                  onClick={(e) => { e.stopPropagation(); handleDelete(seriesItem.id); }}
                  className="p-2 rounded-lg hover:bg-destructive/20 transition-colors"
                >
                  <Trash2 className="w-4 h-4 text-destructive" />
                </button>
                {expandedSeries === seriesItem.id ? (
                  <ChevronUp className="w-5 h-5 text-muted-foreground" />
                ) : (
                  <ChevronDown className="w-5 h-5 text-muted-foreground" />
                )}
              </div>
            </div>

            {/* Expanded Episodes View */}
            {expandedSeries === seriesItem.id && seriesItem.episodes && (
              <div className="border-t border-border p-3 bg-muted/30">
                {Object.entries(seriesItem.episodes).map(([seasonKey, episodes]) => (
                  <div key={seasonKey} className="mb-3 last:mb-0">
                    <h4 className="text-sm font-semibold text-muted-foreground uppercase mb-2">
                      {seasonKey.replace("_", " ")}
                    </h4>
                    <div className="grid gap-2">
                      {Object.entries(episodes).map(([epKey, episode]) => (
                        <div 
                          key={epKey}
                          className="flex items-center gap-3 p-2 bg-card rounded-lg border border-border"
                        >
                          <div className="w-20 h-12 bg-muted rounded overflow-hidden flex-shrink-0">
                            {episode.backdrop ? (
                              <img src={episode.backdrop} alt={episode.title} className="w-full h-full object-cover" />
                            ) : (
                              <div className="w-full h-full flex items-center justify-center">
                                <Play className="w-4 h-4 text-muted-foreground" />
                              </div>
                            )}
                          </div>
                          <div className="flex-1 min-w-0">
                            <p className="text-sm font-medium text-foreground truncate">
                              {episode.title || epKey.replace("_", " ")}
                            </p>
                            <p className="text-xs text-muted-foreground truncate">
                              {episode.streamUrl || "No stream URL"}
                            </p>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                ))}
                {!seriesItem.episodes && (
                  <p className="text-center text-muted-foreground py-4">No episodes added</p>
                )}
              </div>
            )}
          </div>
        ))}

        {filteredSeries.length === 0 && (
          <div className="text-center py-12 text-muted-foreground">
            {searchQuery ? "No series match your search" : "No series found"}
          </div>
        )}
      </div>

      {/* Edit Episodes Dialog */}
      <Dialog open={!!editingSeries} onOpenChange={() => setEditingSeries(null)}>
        <DialogContent className="max-w-2xl max-h-[85vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Edit Episodes - {editingSeries?.title}</DialogTitle>
          </DialogHeader>
          
          <div className="space-y-4">
            {Object.entries(editingEpisodes).map(([seasonKey, episodes]) => (
              <div key={seasonKey} className="border border-border rounded-lg overflow-hidden">
                <div className="flex items-center justify-between p-3 bg-muted/50">
                  <span className="font-medium text-foreground capitalize">
                    {seasonKey.replace("_", " ")}
                  </span>
                  <button
                    onClick={() => removeSeason(seasonKey)}
                    className="p-1 hover:bg-destructive/20 rounded"
                  >
                    <Trash2 className="w-4 h-4 text-destructive" />
                  </button>
                </div>
                
                <div className="p-3 space-y-3">
                  {Object.entries(episodes).map(([epKey, episode]) => (
                    <div key={epKey} className="bg-muted/30 rounded-lg p-3">
                      <div className="flex items-center justify-between mb-2">
                        <span className="text-sm font-medium text-foreground capitalize">
                          {epKey.replace("_", " ")}
                        </span>
                        <button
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
                          placeholder="Backdrop URL"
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
                    Add Episode
                  </Button>
                </div>
              </div>
            ))}

            <Button variant="outline" onClick={addSeason} className="w-full">
              <Plus className="w-4 h-4 mr-1" />
              Add Season
            </Button>

            <div className="flex gap-2">
              <Button variant="outline" onClick={() => setEditingSeries(null)} className="flex-1">
                Cancel
              </Button>
              <Button onClick={handleSave} className="flex-1" disabled={saving}>
                {saving ? <Loader2 className="w-4 h-4 animate-spin mr-2" /> : null}
                Save Changes
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default AdminManageSeries;
