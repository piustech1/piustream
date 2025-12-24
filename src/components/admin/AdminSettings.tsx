import { useState } from "react";
import { Trash2, AlertTriangle, Loader2, Link2, Link2Off, RefreshCw } from "lucide-react";
import { ref, remove, get, update } from "firebase/database";
import { database } from "@/lib/firebase";
import { Button } from "@/components/ui/button";
import { toast } from "@/hooks/use-toast";
import { motion } from "framer-motion";

interface LinkStatus {
  id: string;
  title: string;
  streamUrl: string;
  status: "checking" | "working" | "broken" | "unknown";
}

const AdminSettings = () => {
  const [clearing, setClearing] = useState(false);
  const [checkingLinks, setCheckingLinks] = useState(false);
  const [linkStatuses, setLinkStatuses] = useState<LinkStatus[]>([]);
  const [showLinkChecker, setShowLinkChecker] = useState(false);

  const handleClearAllData = async () => {
    const confirmed = window.confirm(
      "⚠️ WARNING: This will permanently delete ALL data including movies, users, requests, and history. This action cannot be undone. Are you absolutely sure?"
    );

    if (!confirmed) return;

    const doubleConfirm = window.confirm(
      "This is your final warning. Type 'DELETE' in the next prompt to confirm."
    );

    if (!doubleConfirm) return;

    const typed = window.prompt("Type DELETE to confirm:");
    if (typed !== "DELETE") {
      toast({ title: "Deletion cancelled", variant: "destructive" });
      return;
    }

    setClearing(true);
    try {
      // Clear all data nodes
      await Promise.all([
        remove(ref(database, "movies")),
        remove(ref(database, "users")),
        remove(ref(database, "movieRequests")),
        remove(ref(database, "watchHistory")),
        remove(ref(database, "favorites")),
        remove(ref(database, "notifications")),
        remove(ref(database, "adultContent")),
      ]);

      toast({ title: "All data cleared successfully" });
    } catch (error) {
      toast({ title: "Failed to clear data", variant: "destructive" });
    } finally {
      setClearing(false);
    }
  };

  const checkStreamingLinks = async () => {
    setCheckingLinks(true);
    setShowLinkChecker(true);
    setLinkStatuses([]);

    try {
      const moviesRef = ref(database, "movies");
      const snapshot = await get(moviesRef);
      const data = snapshot.val();

      if (!data) {
        toast({ title: "No movies found" });
        setCheckingLinks(false);
        return;
      }

      const movies = Object.entries(data).map(([id, m]: [string, any]) => ({
        id,
        title: m.title,
        streamUrl: m.streamUrl || "",
        status: "checking" as const,
      }));

      setLinkStatuses(movies);

      // Check each link
      for (let i = 0; i < movies.length; i++) {
        const movie = movies[i];
        
        if (!movie.streamUrl) {
          setLinkStatuses(prev => 
            prev.map(m => m.id === movie.id ? { ...m, status: "broken" as const } : m)
          );
          continue;
        }

        try {
          // We can't directly check video URLs due to CORS, but we can check if it's a valid URL format
          const url = new URL(movie.streamUrl);
          const isValidFormat = url.protocol === "http:" || url.protocol === "https:";
          
          setLinkStatuses(prev => 
            prev.map(m => m.id === movie.id ? { 
              ...m, 
              status: isValidFormat ? "working" : "broken" 
            } : m)
          );
        } catch {
          setLinkStatuses(prev => 
            prev.map(m => m.id === movie.id ? { ...m, status: "broken" as const } : m)
          );
        }

        // Small delay to show progress
        await new Promise(resolve => setTimeout(resolve, 100));
      }

      const broken = movies.filter(m => !m.streamUrl || m.streamUrl.trim() === "").length;
      toast({ 
        title: `Link check complete`, 
        description: `${broken} movies have missing/invalid stream URLs`
      });
    } catch (error) {
      toast({ title: "Failed to check links", variant: "destructive" });
    } finally {
      setCheckingLinks(false);
    }
  };

  const fixBrokenLink = async (movieId: string) => {
    const newUrl = window.prompt("Enter new stream URL:");
    if (!newUrl) return;

    try {
      await update(ref(database, `movies/${movieId}`), { streamUrl: newUrl });
      setLinkStatuses(prev => 
        prev.map(m => m.id === movieId ? { ...m, streamUrl: newUrl, status: "working" as const } : m)
      );
      toast({ title: "Stream URL updated" });
    } catch {
      toast({ title: "Failed to update URL", variant: "destructive" });
    }
  };

  const workingCount = linkStatuses.filter(l => l.status === "working").length;
  const brokenCount = linkStatuses.filter(l => l.status === "broken").length;
  const checkingCount = linkStatuses.filter(l => l.status === "checking").length;

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold text-foreground">Admin Settings</h1>

      {/* Link Checker Section */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="bg-card rounded-xl p-6 border border-border"
      >
        <div className="flex items-center gap-3 mb-4">
          <div className="w-10 h-10 rounded-lg bg-blue-500/20 flex items-center justify-center">
            <Link2 className="w-5 h-5 text-blue-500" />
          </div>
          <div>
            <h2 className="text-lg font-semibold text-foreground">Stream Link Checker</h2>
            <p className="text-sm text-muted-foreground">Scan all movies for broken or missing stream URLs</p>
          </div>
        </div>

        <Button
          onClick={checkStreamingLinks}
          disabled={checkingLinks}
          className="gap-2"
        >
          {checkingLinks ? (
            <>
              <Loader2 className="w-4 h-4 animate-spin" />
              Checking Links...
            </>
          ) : (
            <>
              <RefreshCw className="w-4 h-4" />
              Check All Links
            </>
          )}
        </Button>

        {showLinkChecker && linkStatuses.length > 0 && (
          <div className="mt-4">
            {/* Summary */}
            <div className="flex gap-4 mb-4 text-sm">
              <span className="text-muted-foreground">
                Checking: <span className="text-foreground font-medium">{checkingCount}</span>
              </span>
              <span className="text-green-500">
                Working: <span className="font-medium">{workingCount}</span>
              </span>
              <span className="text-red-500">
                Broken: <span className="font-medium">{brokenCount}</span>
              </span>
            </div>

            {/* List */}
            <div className="max-h-80 overflow-y-auto space-y-2 border border-border rounded-lg p-2">
              {linkStatuses
                .filter(l => l.status === "broken" || l.status === "checking")
                .map((link) => (
                  <div
                    key={link.id}
                    className="flex items-center justify-between p-2 rounded-lg bg-muted/50"
                  >
                    <div className="flex items-center gap-2 min-w-0">
                      {link.status === "checking" && (
                        <Loader2 className="w-4 h-4 text-muted-foreground animate-spin flex-shrink-0" />
                      )}
                      {link.status === "working" && (
                        <Link2 className="w-4 h-4 text-green-500 flex-shrink-0" />
                      )}
                      {link.status === "broken" && (
                        <Link2Off className="w-4 h-4 text-red-500 flex-shrink-0" />
                      )}
                      <span className="text-sm text-foreground truncate">{link.title}</span>
                    </div>
                    {link.status === "broken" && (
                      <Button
                        size="sm"
                        variant="ghost"
                        onClick={() => fixBrokenLink(link.id)}
                        className="text-xs"
                      >
                        Fix
                      </Button>
                    )}
                  </div>
                ))}
            </div>
          </div>
        )}
      </motion.div>

      {/* Danger Zone */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.1 }}
        className="bg-card rounded-xl p-6 border border-destructive/30"
      >
        <div className="flex items-center gap-3 mb-4">
          <div className="w-10 h-10 rounded-lg bg-destructive/20 flex items-center justify-center">
            <AlertTriangle className="w-5 h-5 text-destructive" />
          </div>
          <div>
            <h2 className="text-lg font-semibold text-foreground">Danger Zone</h2>
            <p className="text-sm text-muted-foreground">Irreversible and destructive actions</p>
          </div>
        </div>

        <div className="bg-destructive/10 rounded-lg p-4 border border-destructive/20">
          <div className="flex items-start justify-between gap-4">
            <div>
              <h3 className="font-medium text-foreground">Clear All App Data</h3>
              <p className="text-sm text-muted-foreground mt-1">
                This will permanently delete all movies, users, requests, watch history, favorites, and notifications. 
                This action cannot be undone.
              </p>
            </div>
            <Button
              variant="destructive"
              onClick={handleClearAllData}
              disabled={clearing}
              className="flex-shrink-0"
            >
              {clearing ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <>
                  <Trash2 className="w-4 h-4 mr-2" />
                  Clear All
                </>
              )}
            </Button>
          </div>
        </div>
      </motion.div>
    </div>
  );
};

export default AdminSettings;