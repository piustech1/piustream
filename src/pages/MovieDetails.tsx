import { useState, useRef, useEffect } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { ArrowLeft, Play, Share2, Star, Calendar, Film, AlertCircle, Download, ChevronDown, Lock } from "lucide-react";
import { motion } from "framer-motion";
import MainLayout from "@/components/MainLayout";
import { Button } from "@/components/ui/button";
import ContentRow from "@/components/ContentRow";
import VideoPlayer, { VideoPlayerRef } from "@/components/VideoPlayer";
import { useMovie, useMovies } from "@/hooks/useMovies";
import { useContinueWatching } from "@/hooks/useContinueWatching";
import { useDownloads } from "@/hooks/useDownloads";
import { useAuth } from "@/contexts/AuthContext";
import { toast } from "sonner";
import { ScrollArea, ScrollBar } from "@/components/ui/scroll-area";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

interface SelectedEpisode {
  season: string;
  episodeKey: string;
  title: string;
  streamUrl: string;
  backdrop?: string;
}

const MovieDetails = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { user } = useAuth();
  const { movie, loading } = useMovie(id || "");
  const { movies } = useMovies();
  const { saveProgress, getProgress } = useContinueWatching();
  const { addDownload, updateDownloadProgress, completeDownload, failDownload } = useDownloads();
  const [isPlaying, setIsPlaying] = useState(false);
  const [showFullDescription, setShowFullDescription] = useState(false);
  const [videoError, setVideoError] = useState(false);
  const [useIframe, setUseIframe] = useState(false);
  const [selectedEpisode, setSelectedEpisode] = useState<SelectedEpisode | null>(null);
  const [selectedSeason, setSelectedSeason] = useState<string | null>(null);
  const [isDownloading, setIsDownloading] = useState(false);
  const videoPlayerRef = useRef<VideoPlayerRef>(null);
  const lastProgressSaveRef = useRef(0);
  const [initialPlaybackTime, setInitialPlaybackTime] = useState(0);

  const savedProgress = getProgress(id || "");

  const getResumeTime = () => {
    if (!savedProgress) return 0;

    // For series, only resume if the saved episode matches the selected episode
    if (selectedEpisode) {
      const matchesEpisode =
        savedProgress.episode?.season === selectedEpisode.season &&
        savedProgress.episode?.episode === selectedEpisode.episodeKey;
      return matchesEpisode ? savedProgress.currentTime || 0 : 0;
    }

    return savedProgress.currentTime || 0;
  };

  // Set default season when movie loads
  useEffect(() => {
    if (movie?.isSeries && movie.episodes) {
      const seasons = Object.keys(movie.episodes);
      if (seasons.length > 0 && !selectedSeason) {
        setSelectedSeason(seasons[0]);
      }
    }
  }, [movie, selectedSeason]);

  // Keep initialPlaybackTime stable while playing (prevents constant seeking)
  useEffect(() => {
    if (isPlaying) return;
    setInitialPlaybackTime(getResumeTime());
  }, [id, isPlaying, selectedEpisode, savedProgress]);

  // Stop video when navigating away or selecting new content
  useEffect(() => {
    return () => {
      if (videoPlayerRef.current) {
        videoPlayerRef.current.pause();
      }
    };
  }, [id]);

  // Handle video time updates for saving progress (throttled to avoid feedback loop)
  const handleVideoTimeUpdate = (currentTime: number, duration: number) => {
    if (!movie || duration <= 0) return;

    const now = Date.now();
    const nearEnd = duration - currentTime < 3;

    // Save at most every 5s (but always allow near-end save)
    if (!nearEnd && now - lastProgressSaveRef.current < 5000) return;
    lastProgressSaveRef.current = now;

    saveProgress(
      movie.id,
      movie.title,
      movie.poster,
      movie.backdrop,
      currentTime,
      duration,
      movie.isSeries,
      selectedEpisode ? {
        season: selectedEpisode.season,
        episode: selectedEpisode.episodeKey,
        title: selectedEpisode.title
      } : undefined
    );
  };

  const handleShare = async () => {
    if (navigator.share) {
      try {
        await navigator.share({
          title: movie?.title,
          text: `Watch ${movie?.title} on MunoStream`,
          url: window.location.href,
        });
      } catch (err) {
        // User cancelled
      }
    } else {
      navigator.clipboard.writeText(window.location.href);
      toast.success("Link copied to clipboard!");
    }
  };

  const handleDownload = async () => {
    const streamUrl = selectedEpisode?.streamUrl || movie?.streamUrl;
    if (!streamUrl || !movie) {
      toast.error("No video available to download");
      return;
    }

    setIsDownloading(true);
    
    // Add to downloads tracker
    const downloadId = addDownload(
      movie.id,
      movie.title,
      movie.poster,
      movie.backdrop,
      selectedEpisode ? {
        season: selectedEpisode.season,
        episode: selectedEpisode.episodeKey,
        title: selectedEpisode.title
      } : undefined
    );

    toast.info("Starting download...", { description: "Check Downloads page for progress" });

    try {
      const response = await fetch(streamUrl);
      const contentLength = response.headers.get("content-length");
      const total = contentLength ? parseInt(contentLength, 10) : 0;
      
      const reader = response.body?.getReader();
      const chunks: BlobPart[] = [];
      let received = 0;

      if (reader) {
        while (true) {
          const { done, value } = await reader.read();
          if (done) break;
          chunks.push(value);
          received += value.length;
          
          if (total > 0) {
            const progress = Math.round((received / total) * 100);
            updateDownloadProgress(downloadId, progress);
          }
        }
      }

      const blob = new Blob(chunks);
      completeDownload(downloadId, blob.size);
      
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `${movie?.title}${selectedEpisode ? ` - ${selectedEpisode.title}` : ""}.mp4`;
      document.body.appendChild(a);
      a.click();
      window.URL.revokeObjectURL(url);
      document.body.removeChild(a);
      toast.success("Download completed!");
    } catch (error) {
      failDownload(downloadId);
      // Fallback: open in new tab
      window.open(streamUrl, "_blank");
      toast.info("Opening video in new tab for download");
    } finally {
      setIsDownloading(false);
    }
  };

  const handleEpisodeSelect = (
    season: string,
    episodeKey: string,
    episode: { title: string; streamUrl: string; backdrop?: string }
  ) => {
    // Stop current video if playing
    if (videoPlayerRef.current) {
      videoPlayerRef.current.pause();
    }
    setIsPlaying(false);
    lastProgressSaveRef.current = 0;
    setInitialPlaybackTime(0);

    const episodeTitle = episode.title || `Episode ${episodeKey.replace("episode_", "")}`;
    setSelectedEpisode({
      season,
      episodeKey,
      title: episodeTitle,
      streamUrl: episode.streamUrl,
      backdrop: episode.backdrop,
    });
    setVideoError(false);
    setUseIframe(false);
    toast.success(`Selected: ${episodeTitle}`, {
      description: `${season.replace("_", " ")} ready to play`,
    });
  };

  if (loading) {
    return (
      <MainLayout>
        <div className="min-h-screen bg-background">
          <div className="h-[50vh] shimmer" />
          <div className="p-4 space-y-4">
            <div className="h-8 w-2/3 shimmer rounded" />
            <div className="h-4 w-1/2 shimmer rounded" />
            <div className="h-20 shimmer rounded" />
          </div>
        </div>
      </MainLayout>
    );
  }

  if (!movie) {
    return (
      <MainLayout>
        <div className="min-h-screen flex items-center justify-center">
          <div className="text-center">
            <h2 className="text-xl font-bold text-foreground mb-2">Movie Not Found</h2>
            <Button onClick={() => navigate("/")}>Go Home</Button>
          </div>
        </div>
      </MainLayout>
    );
  }

  const similarMovies = movies
    .filter(m => m.id !== movie.id && m.genre === movie.genre)
    .slice(0, 10);

  // Truncate description for display
  const maxDescLength = 200;
  const isLongDescription = (movie.description?.length || 0) > maxDescLength;
  const displayDescription = showFullDescription 
    ? movie.description 
    : movie.description?.slice(0, maxDescLength) + (isLongDescription ? "..." : "");

  // Use selected episode stream or movie stream
  const currentStreamUrl = selectedEpisode?.streamUrl || movie.streamUrl;
  const currentBackdrop = selectedEpisode?.backdrop || movie.backdrop || movie.poster;
  
  const proxiedStreamUrl = currentStreamUrl
    ? `https://zfcsumtxuxgyxkabwatt.supabase.co/functions/v1/video-proxy?url=${encodeURIComponent(currentStreamUrl)}`
    : "";

  const startPlayback = () => {
    // Check if user is authenticated
    if (!user) {
      toast.error("Please sign in to watch", {
        description: "Create an account or login to enjoy movies",
        action: {
          label: "Sign In",
          onClick: () => navigate("/auth"),
        },
      });
      return;
    }

    // Trigger Android advertisement bridge
    if (typeof (window as any).Android?.sendData === "function") {
      (window as any).Android.sendData("Advertisement");
    }

    // Stop any currently playing video first
    if (videoPlayerRef.current) {
      videoPlayerRef.current.pause();
    }

    lastProgressSaveRef.current = 0;
    setInitialPlaybackTime(getResumeTime());
    setVideoError(false);
    setUseIframe(false);
    setIsPlaying(true);
  };

  // Get seasons list for dropdown
  const seasons = movie?.episodes ? Object.keys(movie.episodes) : [];
  const currentSeasonEpisodes = selectedSeason && movie?.episodes ? movie.episodes[selectedSeason] : {};

  return (
    <MainLayout>
      <div className="min-h-screen pb-4">
        {/* Back Button */}
        <button
          onClick={() => navigate(-1)}
          className="fixed top-4 left-4 z-50 p-2 rounded-full bg-background/50 backdrop-blur-sm hover:bg-background/80 transition-colors"
        >
          <ArrowLeft className="w-5 h-5 text-foreground" />
        </button>

        {/* Video Player or Backdrop */}
        <div className="relative h-[50vh] md:h-[60vh]">
          {isPlaying && currentStreamUrl ? (
            <div className="w-full h-full bg-black relative">
              {useIframe ? (
                <iframe
                  title={`${movie.title} player`}
                  src={proxiedStreamUrl}
                  className="w-full h-full border-0"
                  allowFullScreen
                  allow="autoplay; encrypted-media; fullscreen"
                />
              ) : (
                <>
                  <VideoPlayer
                    ref={videoPlayerRef}
                    src={proxiedStreamUrl}
                    title={selectedEpisode ? `${movie.title} - ${selectedEpisode.title}` : movie.title}
                    poster={currentBackdrop}
                    onError={() => setVideoError(true)}
                    onTimeUpdate={handleVideoTimeUpdate}
                    initialTime={initialPlaybackTime}
                    startPlayingImmediately={true}
                  />
                  {videoError && (
                    <div className="absolute inset-0 flex flex-col items-center justify-center bg-black/80">
                      <AlertCircle className="w-12 h-12 text-destructive mb-4" />
                      <p className="text-muted-foreground mb-4">Video failed to load</p>
                      <Button
                        onClick={() => {
                          setVideoError(false);
                          setUseIframe(true);
                        }}
                      >
                        Try Alternative Player
                      </Button>
                    </div>
                  )}
                </>
              )}
            </div>
          ) : (
            <>
              <img
                src={currentBackdrop}
                alt={movie.title}
                className="w-full h-full object-cover"
              />
              <div className="absolute inset-0 gradient-overlay" />
              
              {/* Play Button Overlay */}
              <button
                onClick={startPlayback}
                className="absolute inset-0 flex items-center justify-center"
              >
                <motion.div
                  whileHover={{ scale: 1.1 }}
                  whileTap={{ scale: 0.95 }}
                  className="w-20 h-20 rounded-full bg-primary/90 flex items-center justify-center shadow-2xl neon-glow"
                >
                  <Play className="w-8 h-8 text-primary-foreground fill-current ml-1" />
                </motion.div>
              </button>

              {/* Selected Episode Badge */}
              {selectedEpisode && (
                <div className="absolute top-16 left-4 right-4">
                  <div className="bg-primary/90 backdrop-blur-sm rounded-lg px-4 py-2 inline-block">
                    <span className="text-sm font-medium text-primary-foreground">
                      {selectedEpisode.season.replace("_", " ")} - {selectedEpisode.title}
                    </span>
                  </div>
                </div>
              )}

              {/* Resume Badge */}
              {savedProgress && savedProgress.progress > 0 && !selectedEpisode && (
                <div className="absolute bottom-4 left-4 right-4">
                  <div className="bg-background/80 backdrop-blur-sm rounded-lg p-3">
                    <div className="flex items-center justify-between mb-2">
                      <span className="text-sm text-muted-foreground">
                        Resume at {Math.floor(savedProgress.currentTime / 60)}:{String(Math.floor(savedProgress.currentTime % 60)).padStart(2, '0')}
                      </span>
                      <span className="text-xs text-primary">{savedProgress.progress}%</span>
                    </div>
                    <div className="h-1 bg-muted rounded-full overflow-hidden">
                      <div 
                        className="h-full bg-primary transition-all"
                        style={{ width: `${savedProgress.progress}%` }}
                      />
                    </div>
                  </div>
                </div>
              )}
            </>
          )}
        </div>

        {/* Content */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="relative -mt-10 px-4"
        >
          <div className="bg-card rounded-t-2xl p-4 md:p-6">
            {/* Title */}
            <h1 className="text-2xl md:text-3xl font-bold text-foreground mb-3">
              {movie.title}
            </h1>

            {/* Meta Info */}
            <div className="flex flex-wrap items-center gap-3 text-sm text-muted-foreground mb-4">
              {movie.rating && (
                <div className="flex items-center gap-1 text-primary">
                  <Star className="w-4 h-4 fill-current" />
                  <span>{movie.rating}</span>
                </div>
              )}
              {movie.year && (
                <div className="flex items-center gap-1">
                  <Calendar className="w-4 h-4" />
                  <span>{movie.year}</span>
                </div>
              )}
              {movie.genre && (
                <div className="flex items-center gap-1">
                  <Film className="w-4 h-4" />
                  <span>{movie.genre}</span>
                </div>
              )}
              {movie.vj && (
                <span className="px-2 py-0.5 bg-secondary text-secondary-foreground rounded text-xs font-semibold">
                  {movie.vj}
                </span>
              )}
              {movie.isSeries && (
                <span className="px-2 py-0.5 bg-primary text-primary-foreground rounded text-xs font-semibold">
                  SERIES
                </span>
              )}
            </div>

            {/* Action Buttons */}
            <div className="flex gap-3 mb-6">
              <Button 
                variant="hero" 
                className="flex-1"
                onClick={startPlayback}
              >
                <Play className="w-5 h-5 fill-current" />
                {selectedEpisode 
                  ? `Play ${selectedEpisode.title}`
                  : savedProgress && savedProgress.progress > 0 
                    ? "Resume" 
                    : "Play Now"}
              </Button>
              <Button 
                variant="outline" 
                size="icon" 
                className="w-12 h-12" 
                onClick={handleDownload}
                disabled={isDownloading}
              >
                <Download className={`w-5 h-5 ${isDownloading ? "animate-pulse" : ""}`} />
              </Button>
              <Button variant="outline" size="icon" className="w-12 h-12" onClick={handleShare}>
                <Share2 className="w-5 h-5" />
              </Button>
            </div>

            {/* Description */}
            {movie.description && (
              <div className="mb-6 p-4 bg-muted/50 rounded-xl">
                <h3 className="text-sm font-semibold text-foreground mb-2 flex items-center gap-2">
                  <Film className="w-4 h-4 text-primary" />
                  Synopsis
                </h3>
                <p className="text-muted-foreground text-sm leading-relaxed">
                  {displayDescription}
                </p>
                {isLongDescription && (
                  <button
                    onClick={() => setShowFullDescription(!showFullDescription)}
                    className="text-primary text-sm font-medium mt-2 flex items-center gap-1"
                  >
                    {showFullDescription ? "Show Less" : "Read More"}
                  </button>
                )}
              </div>
            )}

            {/* Episodes Section with Season Selector (for series) */}
            {movie.isSeries && movie.episodes && (
              <div className="mb-6">
                <div className="flex items-center justify-between mb-4">
                  <h3 className="text-lg font-bold text-foreground">Episodes</h3>
                  
                  {/* Season Selector Dropdown */}
                  {seasons.length > 1 && (
                    <DropdownMenu>
                      <DropdownMenuTrigger asChild>
                        <Button variant="outline" size="sm" className="gap-2">
                          {selectedSeason?.replace("_", " ") || "Select Season"}
                          <ChevronDown className="w-4 h-4" />
                        </Button>
                      </DropdownMenuTrigger>
                      <DropdownMenuContent align="end">
                        {seasons.map((season) => (
                          <DropdownMenuItem
                            key={season}
                            onClick={() => setSelectedSeason(season)}
                            className={selectedSeason === season ? "bg-primary/20" : ""}
                          >
                            <span className="capitalize">{season.replace("_", " ")}</span>
                            <span className="ml-2 text-muted-foreground text-xs">
                              ({Object.keys(movie.episodes![season]).length} eps)
                            </span>
                          </DropdownMenuItem>
                        ))}
                      </DropdownMenuContent>
                    </DropdownMenu>
                  )}
                </div>

                {/* Season Tabs for quick switching */}
                {seasons.length > 1 && (
                  <div className="flex gap-2 mb-4 overflow-x-auto pb-2">
                    {seasons.map((season) => (
                      <button
                        key={season}
                        onClick={() => setSelectedSeason(season)}
                        className={`px-4 py-2 rounded-lg text-sm font-medium whitespace-nowrap transition-colors ${
                          selectedSeason === season
                            ? "bg-primary text-primary-foreground"
                            : "bg-muted text-muted-foreground hover:bg-muted/80"
                        }`}
                      >
                        {season.replace("_", " ")}
                      </button>
                    ))}
                  </div>
                )}

                {/* Episodes for selected season */}
                {selectedSeason && currentSeasonEpisodes && (
                  <ScrollArea className="w-full whitespace-nowrap">
                    <div className="flex gap-3 pb-4">
                      {Object.entries(currentSeasonEpisodes).map(([epKey, episode]) => {
                        const isSelected = selectedEpisode?.episodeKey === epKey && selectedEpisode?.season === selectedSeason;
                        const episodeTitle = episode.title || `Episode ${epKey.replace("episode_", "")}`;
                        
                        return (
                          <motion.button
                            key={epKey}
                            whileTap={{ scale: 0.95 }}
                            onClick={() => handleEpisodeSelect(selectedSeason, epKey, episode)}
                            className={`relative flex-shrink-0 w-48 rounded-xl overflow-hidden border-2 transition-all ${
                              isSelected 
                                ? "border-primary shadow-lg shadow-primary/30" 
                                : "border-transparent hover:border-muted"
                            }`}
                          >
                            <div className="aspect-video relative bg-muted">
                              <img
                                src={episode.backdrop || movie.backdrop || movie.poster}
                                alt={episodeTitle}
                                className="w-full h-full object-cover"
                              />
                              <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/20 to-transparent" />
                              <div className="absolute inset-0 flex items-center justify-center">
                                <div className={`w-10 h-10 rounded-full flex items-center justify-center transition-colors ${
                                  isSelected ? "bg-primary" : "bg-white/20 backdrop-blur-sm"
                                }`}>
                                  <Play className={`w-4 h-4 fill-current ml-0.5 ${
                                    isSelected ? "text-primary-foreground" : "text-white"
                                  }`} />
                                </div>
                              </div>
                              {isSelected && (
                                <div className="absolute top-2 right-2">
                                  <span className="px-2 py-0.5 bg-primary text-primary-foreground text-[10px] font-bold rounded">
                                    SELECTED
                                  </span>
                                </div>
                              )}
                            </div>
                            <div className="p-2 bg-card">
                              <p className={`text-sm font-medium truncate ${
                                isSelected ? "text-primary" : "text-foreground"
                              }`}>
                                {episodeTitle}
                              </p>
                            </div>
                          </motion.button>
                        );
                      })}
                    </div>
                    <ScrollBar orientation="horizontal" />
                  </ScrollArea>
                )}
              </div>
            )}

            {/* More Like This - Always show similar content */}
            <div className="-mx-4">
              <ContentRow 
                title="More Like This" 
                movies={similarMovies.length > 0 
                  ? similarMovies 
                  : movies.filter(m => m.id !== movie.id).slice(0, 10)
                } 
              />
            </div>
          </div>
        </motion.div>
      </div>
    </MainLayout>
  );
};

export default MovieDetails;
