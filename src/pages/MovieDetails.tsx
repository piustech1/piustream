import { useState, useRef, useEffect } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { ArrowLeft, Play, Share2, Star, Calendar, Film, AlertCircle } from "lucide-react";
import { motion } from "framer-motion";
import MainLayout from "@/components/MainLayout";
import { Button } from "@/components/ui/button";
import ContentRow from "@/components/ContentRow";
import { useMovie, useMovies } from "@/hooks/useMovies";
import { useContinueWatching } from "@/hooks/useContinueWatching";
import { toast } from "sonner";
import { ScrollArea, ScrollBar } from "@/components/ui/scroll-area";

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
  const { movie, loading } = useMovie(id || "");
  const { movies } = useMovies();
  const { saveProgress, getProgress } = useContinueWatching();
  const [isPlaying, setIsPlaying] = useState(false);
  const [showFullDescription, setShowFullDescription] = useState(false);
  const [videoError, setVideoError] = useState(false);
  const [useIframe, setUseIframe] = useState(false);
  const [selectedEpisode, setSelectedEpisode] = useState<SelectedEpisode | null>(null);
  const videoRef = useRef<HTMLVideoElement>(null);

  const savedProgress = getProgress(id || "");

  // Save progress periodically
  useEffect(() => {
    if (!isPlaying || !videoRef.current || !movie) return;

    const video = videoRef.current;
    
    const handleTimeUpdate = () => {
      if (video.duration > 0) {
        saveProgress(
          movie.id,
          movie.title,
          movie.poster,
          movie.backdrop,
          video.currentTime,
          video.duration,
          movie.isSeries
        );
      }
    };

    // Save every 10 seconds
    const interval = setInterval(() => {
      if (!video.paused) {
        handleTimeUpdate();
      }
    }, 10000);

    video.addEventListener("pause", handleTimeUpdate);
    video.addEventListener("ended", handleTimeUpdate);

    return () => {
      clearInterval(interval);
      video.removeEventListener("pause", handleTimeUpdate);
      video.removeEventListener("ended", handleTimeUpdate);
    };
  }, [isPlaying, movie, saveProgress]);

  // Resume from saved position
  useEffect(() => {
    if (isPlaying && videoRef.current && savedProgress) {
      videoRef.current.currentTime = savedProgress.currentTime;
    }
  }, [isPlaying, savedProgress]);

  const handleShare = async () => {
    if (navigator.share) {
      try {
        await navigator.share({
          title: movie?.title,
          text: `Watch ${movie?.title} on MUNOWATCH+`,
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

  const handleEpisodeSelect = (
    season: string,
    episodeKey: string,
    episode: { title: string; streamUrl: string; backdrop?: string }
  ) => {
    const episodeTitle = episode.title || `Episode ${episodeKey.replace("episode_", "")}`;
    setSelectedEpisode({
      season,
      episodeKey,
      title: episodeTitle,
      streamUrl: episode.streamUrl,
      backdrop: episode.backdrop,
    });
    setIsPlaying(false);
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
    setVideoError(false);
    setUseIframe(false);
    setIsPlaying(true);
  };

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
                  <video
                    ref={videoRef}
                    controls
                    autoPlay
                    playsInline
                    className="w-full h-full"
                    onError={() => {
                      setVideoError(true);
                    }}
                  >
                    <source src={proxiedStreamUrl} type="video/mp4" />
                    Your browser does not support the video tag.
                  </video>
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

            {/* Episodes Horizontal Slider (for series) */}
            {movie.isSeries && movie.episodes && (
              <div className="mb-6">
                <h3 className="text-lg font-bold text-foreground mb-3">Episodes</h3>
                {Object.entries(movie.episodes).map(([season, episodes]) => (
                  <div key={season} className="mb-4">
                    <h4 className="text-sm font-semibold text-muted-foreground mb-3 uppercase">
                      {season.replace("_", " ")}
                    </h4>
                    <ScrollArea className="w-full whitespace-nowrap">
                      <div className="flex gap-3 pb-4">
                        {Object.entries(episodes).map(([epKey, episode]) => {
                          const isSelected = selectedEpisode?.episodeKey === epKey && selectedEpisode?.season === season;
                          const episodeTitle = episode.title || `Episode ${epKey.replace("episode_", "")}`;
                          
                          return (
                            <motion.button
                              key={epKey}
                              whileTap={{ scale: 0.95 }}
                              onClick={() => handleEpisodeSelect(season, epKey, episode)}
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
                  </div>
                ))}
              </div>
            )}

            {/* Similar Movies */}
            {similarMovies.length > 0 && (
              <div className="-mx-4">
                <ContentRow title="You May Also Like" movies={similarMovies} />
              </div>
            )}
          </div>
        </motion.div>
      </div>
    </MainLayout>
  );
};

export default MovieDetails;
