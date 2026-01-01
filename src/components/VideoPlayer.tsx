import { useState, useRef, useEffect, forwardRef, useImperativeHandle, useCallback } from "react";
import { Play, Pause, Volume2, VolumeX, Maximize, Minimize, SkipBack, SkipForward, PictureInPicture2, AlertCircle, Gauge } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import { Button } from "@/components/ui/button";

interface VideoPlayerProps {
  src: string;
  title?: string;
  poster?: string;
  onError?: () => void;
  onTimeUpdate?: (currentTime: number, duration: number) => void;
  initialTime?: number;
  autoPlay?: boolean;
  startPlayingImmediately?: boolean;
}

export interface VideoPlayerRef {
  play: () => void;
  pause: () => void;
  seek: (time: number) => void;
  getCurrentTime: () => number;
  getDuration: () => number;
  togglePiP: () => void;
  setPlaybackSpeed: (speed: number) => void;
}

const PLAYBACK_SPEEDS = [0.5, 0.75, 1, 1.25, 1.5, 2];

const VideoPlayer = forwardRef<VideoPlayerRef, VideoPlayerProps>(
  ({ src, title, poster, onError, onTimeUpdate, initialTime = 0, autoPlay = false, startPlayingImmediately = false }, ref) => {
    const videoRef = useRef<HTMLVideoElement>(null);
    const containerRef = useRef<HTMLDivElement>(null);
    const progressRef = useRef<HTMLDivElement>(null);
    
    const [isPlaying, setIsPlaying] = useState(false);
    const [isMuted, setIsMuted] = useState(false);
    const [isFullscreen, setIsFullscreen] = useState(false);
    const [isPiP, setIsPiP] = useState(false);
    const [currentTime, setCurrentTime] = useState(0);
    const [duration, setDuration] = useState(0);
    const [buffered, setBuffered] = useState(0);
    const [showControls, setShowControls] = useState(true);
    const [volume, setVolume] = useState(1);
    const [isLoading, setIsLoading] = useState(true);
    const [hasError, setHasError] = useState(false);
    const [playbackSpeed, setPlaybackSpeed] = useState(1);
    const [showSpeedMenu, setShowSpeedMenu] = useState(false);
    
    const hideControlsTimeout = useRef<NodeJS.Timeout>();
    const userInteracted = useRef(false);
    const initialTimeApplied = useRef(false);
    const autoPlayAttempted = useRef(false);

    useEffect(() => {
      initialTimeApplied.current = false;
      autoPlayAttempted.current = false;
    }, [src]);

    // Toggle Picture-in-Picture
    const togglePiP = useCallback(async () => {
      if (!videoRef.current) return;
      
      try {
        if (document.pictureInPictureElement) {
          await document.exitPictureInPicture();
        } else if (document.pictureInPictureEnabled) {
          await videoRef.current.requestPictureInPicture();
        }
      } catch (err) {
        console.error("PiP error:", err);
      }
    }, []);

    // Change playback speed
    const changePlaybackSpeed = useCallback((speed: number) => {
      if (videoRef.current) {
        videoRef.current.playbackRate = speed;
        setPlaybackSpeed(speed);
        setShowSpeedMenu(false);
      }
    }, []);

    // Expose methods via ref
    useImperativeHandle(ref, () => ({
      play: () => videoRef.current?.play(),
      pause: () => videoRef.current?.pause(),
      seek: (time: number) => {
        if (videoRef.current) videoRef.current.currentTime = time;
      },
      getCurrentTime: () => videoRef.current?.currentTime || 0,
      getDuration: () => videoRef.current?.duration || 0,
      togglePiP,
      setPlaybackSpeed: changePlaybackSpeed,
    }));

    // Format time as MM:SS or HH:MM:SS
    const formatTime = (seconds: number) => {
      if (isNaN(seconds)) return "0:00";
      const hrs = Math.floor(seconds / 3600);
      const mins = Math.floor((seconds % 3600) / 60);
      const secs = Math.floor(seconds % 60);
      
      if (hrs > 0) {
        return `${hrs}:${mins.toString().padStart(2, "0")}:${secs.toString().padStart(2, "0")}`;
      }
      return `${mins}:${secs.toString().padStart(2, "0")}`;
    };

    // Auto-hide controls
    const resetHideTimer = () => {
      setShowControls(true);
      if (hideControlsTimeout.current) {
        clearTimeout(hideControlsTimeout.current);
      }
      if (isPlaying) {
        hideControlsTimeout.current = setTimeout(() => {
          setShowControls(false);
        }, 3000);
      }
    };

    // Apply initial time ONCE per src (prevents constant seeking if parent keeps updating resume time)
    useEffect(() => {
      const video = videoRef.current;
      if (!video) return;
      if (initialTimeApplied.current) return;
      if (!initialTime || initialTime <= 0) return;

      const apply = () => {
        const v = videoRef.current;
        if (!v) return;
        if (initialTimeApplied.current) return;
        try {
          v.currentTime = initialTime;
          initialTimeApplied.current = true;
        } catch {
          // ignore
        }
      };

      if (video.readyState >= 1) {
        apply();
      } else {
        video.addEventListener("loadedmetadata", apply, { once: true });
      }

      return () => {
        video.removeEventListener("loadedmetadata", apply);
      };
    }, [initialTime, src]);

    // Handle video events
    useEffect(() => {
      const video = videoRef.current;
      if (!video) return;

      const handlePlay = () => {
        userInteracted.current = true;
        setIsPlaying(true);
      };
      const handlePause = () => {
        // Only update if user has interacted - prevents auto-pause loop
        if (userInteracted.current) {
          setIsPlaying(false);
        }
      };
      const handleTimeUpdate = () => {
        setCurrentTime(video.currentTime);
        onTimeUpdate?.(video.currentTime, video.duration);
      };
      const handleDurationChange = () => setDuration(video.duration);
      const handleProgress = () => {
        if (video.buffered.length > 0) {
          setBuffered(video.buffered.end(video.buffered.length - 1));
        }
      };
      const handleLoadedData = () => {
        setIsLoading(false);
        // Auto-play if explicitly requested OR startPlayingImmediately is true
        if ((autoPlay || startPlayingImmediately) && video.paused && !autoPlayAttempted.current) {
          autoPlayAttempted.current = true;
          userInteracted.current = true;
          video.play().catch(() => {
            // Auto-play blocked by browser, that's okay
            setIsPlaying(false);
          });
        }
      };
      const handleWaiting = () => setIsLoading(true);
      const handleCanPlay = () => setIsLoading(false);
      const handleError = () => {
        setHasError(true);
        onError?.();
      };
      const handleEnterPiP = () => setIsPiP(true);
      const handleLeavePiP = () => setIsPiP(false);

      video.addEventListener("play", handlePlay);
      video.addEventListener("pause", handlePause);
      video.addEventListener("timeupdate", handleTimeUpdate);
      video.addEventListener("durationchange", handleDurationChange);
      video.addEventListener("progress", handleProgress);
      video.addEventListener("loadeddata", handleLoadedData);
      video.addEventListener("waiting", handleWaiting);
      video.addEventListener("canplay", handleCanPlay);
      video.addEventListener("error", handleError);
      video.addEventListener("enterpictureinpicture", handleEnterPiP);
      video.addEventListener("leavepictureinpicture", handleLeavePiP);

      return () => {
        video.removeEventListener("play", handlePlay);
        video.removeEventListener("pause", handlePause);
        video.removeEventListener("timeupdate", handleTimeUpdate);
        video.removeEventListener("durationchange", handleDurationChange);
        video.removeEventListener("progress", handleProgress);
        video.removeEventListener("loadeddata", handleLoadedData);
        video.removeEventListener("waiting", handleWaiting);
        video.removeEventListener("canplay", handleCanPlay);
        video.removeEventListener("error", handleError);
        video.removeEventListener("enterpictureinpicture", handleEnterPiP);
        video.removeEventListener("leavepictureinpicture", handleLeavePiP);
      };
    }, [onError, onTimeUpdate, autoPlay, startPlayingImmediately]);

    // Handle fullscreen changes
    useEffect(() => {
      const handleFullscreenChange = () => {
        setIsFullscreen(!!document.fullscreenElement);
      };
      document.addEventListener("fullscreenchange", handleFullscreenChange);
      return () => document.removeEventListener("fullscreenchange", handleFullscreenChange);
    }, []);

    // Keyboard controls
    useEffect(() => {
      const handleKeyDown = (e: KeyboardEvent) => {
        if (!containerRef.current?.contains(document.activeElement) && document.activeElement !== document.body) return;
        
        switch (e.key) {
          case " ":
          case "k":
            e.preventDefault();
            togglePlay();
            break;
          case "ArrowLeft":
            e.preventDefault();
            skip(-10);
            break;
          case "ArrowRight":
            e.preventDefault();
            skip(10);
            break;
          case "m":
            e.preventDefault();
            toggleMute();
            break;
          case "f":
            e.preventDefault();
            toggleFullscreen();
            break;
        }
      };

      window.addEventListener("keydown", handleKeyDown);
      return () => window.removeEventListener("keydown", handleKeyDown);
    }, []);

    const togglePlay = () => {
      userInteracted.current = true;
      if (videoRef.current?.paused) {
        videoRef.current.play().catch(() => {});
      } else {
        videoRef.current?.pause();
      }
      resetHideTimer();
    };

    const toggleMute = () => {
      if (videoRef.current) {
        videoRef.current.muted = !videoRef.current.muted;
        setIsMuted(!isMuted);
      }
    };

    const toggleFullscreen = async () => {
      if (!containerRef.current) return;
      
      try {
        if (document.fullscreenElement) {
          await document.exitFullscreen();
        } else {
          await containerRef.current.requestFullscreen();
        }
      } catch (err) {
        console.error("Fullscreen error:", err);
      }
    };

    const skip = (seconds: number) => {
      if (videoRef.current) {
        videoRef.current.currentTime = Math.max(0, Math.min(duration, videoRef.current.currentTime + seconds));
      }
      resetHideTimer();
    };

    const handleProgressClick = (e: React.MouseEvent<HTMLDivElement>) => {
      if (!progressRef.current || !videoRef.current) return;
      const rect = progressRef.current.getBoundingClientRect();
      const percentage = (e.clientX - rect.left) / rect.width;
      videoRef.current.currentTime = percentage * duration;
      resetHideTimer();
    };

    const handleVolumeChange = (e: React.ChangeEvent<HTMLInputElement>) => {
      const newVolume = parseFloat(e.target.value);
      setVolume(newVolume);
      if (videoRef.current) {
        videoRef.current.volume = newVolume;
        setIsMuted(newVolume === 0);
      }
    };

    const progressPercentage = duration > 0 ? (currentTime / duration) * 100 : 0;
    const bufferedPercentage = duration > 0 ? (buffered / duration) * 100 : 0;

    if (hasError) {
      return (
        <div className="w-full h-full bg-black flex flex-col items-center justify-center">
          <AlertCircle className="w-12 h-12 text-destructive mb-4" />
          <p className="text-muted-foreground mb-4">Video failed to load</p>
        </div>
      );
    }

    return (
      <div
        ref={containerRef}
        className="relative w-full h-full bg-black group"
        onMouseMove={resetHideTimer}
        onMouseLeave={() => isPlaying && setShowControls(false)}
        onClick={(e) => {
          if (e.target === e.currentTarget || (e.target as HTMLElement).tagName === "VIDEO") {
            togglePlay();
          }
        }}
      >
        {/* Video Element */}
        <video
          ref={videoRef}
          src={src}
          poster={poster}
          className="w-full h-full object-contain"
          playsInline
        />

        {/* Loading Spinner */}
        <AnimatePresence>
          {isLoading && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="absolute inset-0 flex items-center justify-center bg-black/50"
            >
              <div className="w-12 h-12 border-4 border-primary border-t-transparent rounded-full animate-spin" />
            </motion.div>
          )}
        </AnimatePresence>

        {/* Center Play/Pause Button (on click) */}
        <AnimatePresence>
          {!isPlaying && !isLoading && (
            <motion.button
              initial={{ opacity: 0, scale: 0.8 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.8 }}
              onClick={togglePlay}
              className="absolute inset-0 flex items-center justify-center"
            >
              <div className="w-20 h-20 rounded-full bg-primary/90 flex items-center justify-center shadow-2xl neon-glow">
                <Play className="w-8 h-8 text-primary-foreground fill-current ml-1" />
              </div>
            </motion.button>
          )}
        </AnimatePresence>

        {/* Controls Overlay - Always visible progress bar at bottom */}
        <AnimatePresence>
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: showControls || !isPlaying ? 1 : 0 }}
            className="absolute bottom-0 left-0 right-0 bg-gradient-to-t from-black/90 via-black/60 to-transparent pt-16 pb-2 px-4"
          >
            {/* Title */}
            {title && (
              <div className="mb-3">
                <h3 className="text-white font-medium text-sm truncate">{title}</h3>
              </div>
            )}

            {/* Progress Bar - Always Visible */}
            <div
              ref={progressRef}
              className="relative h-2 bg-white/20 rounded-full cursor-pointer group/progress mb-3"
              onClick={handleProgressClick}
            >
              {/* Buffered */}
              <div
                className="absolute h-full bg-white/30 rounded-full"
                style={{ width: `${bufferedPercentage}%` }}
              />
              {/* Progress */}
              <div
                className="absolute h-full bg-primary rounded-full transition-all"
                style={{ width: `${progressPercentage}%` }}
              />
              {/* Seek Thumb */}
              <div
                className="absolute top-1/2 -translate-y-1/2 w-4 h-4 bg-primary rounded-full shadow-lg opacity-0 group-hover/progress:opacity-100 transition-opacity"
                style={{ left: `calc(${progressPercentage}% - 8px)` }}
              />
            </div>

            {/* Controls Row */}
            <div className="flex items-center justify-between gap-4">
              <div className="flex items-center gap-2">
                {/* Play/Pause */}
                <button
                  onClick={togglePlay}
                  className="p-2 rounded-full hover:bg-white/20 transition-colors"
                >
                  {isPlaying ? (
                    <Pause className="w-5 h-5 text-white fill-current" />
                  ) : (
                    <Play className="w-5 h-5 text-white fill-current" />
                  )}
                </button>

                {/* Skip Backward */}
                <button
                  onClick={() => skip(-10)}
                  className="p-2 rounded-full hover:bg-white/20 transition-colors"
                >
                  <SkipBack className="w-5 h-5 text-white" />
                </button>

                {/* Skip Forward */}
                <button
                  onClick={() => skip(10)}
                  className="p-2 rounded-full hover:bg-white/20 transition-colors"
                >
                  <SkipForward className="w-5 h-5 text-white" />
                </button>

                {/* Volume */}
                <div className="flex items-center gap-1">
                  <button
                    onClick={toggleMute}
                    className="p-2 rounded-full hover:bg-white/20 transition-colors min-w-[40px] flex items-center justify-center"
                  >
                    {isMuted || volume === 0 ? (
                      <VolumeX className="w-5 h-5 text-white flex-shrink-0" />
                    ) : (
                      <Volume2 className="w-5 h-5 text-white flex-shrink-0" />
                    )}
                  </button>
                  <input
                    type="range"
                    min="0"
                    max="1"
                    step="0.1"
                    value={isMuted ? 0 : volume}
                    onChange={handleVolumeChange}
                    className="w-16 sm:w-20 h-1 bg-white/30 rounded-full appearance-none cursor-pointer accent-primary"
                  />
                </div>

                {/* Time Display */}
                <span className="text-white text-sm font-medium ml-2">
                  {formatTime(currentTime)} / {formatTime(duration)}
                </span>
              </div>

              <div className="flex items-center gap-2">
                {/* Playback Speed */}
                <div className="relative">
                  <button
                    onClick={() => setShowSpeedMenu(!showSpeedMenu)}
                    className={`p-2 rounded-full hover:bg-white/20 transition-colors flex items-center gap-1 ${playbackSpeed !== 1 ? 'bg-primary/50' : ''}`}
                    title="Playback Speed"
                  >
                    <Gauge className="w-4 h-4 text-white" />
                    <span className="text-xs text-white font-medium">{playbackSpeed}x</span>
                  </button>
                  
                  <AnimatePresence>
                    {showSpeedMenu && (
                      <motion.div
                        initial={{ opacity: 0, y: 10 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: 10 }}
                        className="absolute bottom-full right-0 mb-2 bg-black/90 backdrop-blur-sm rounded-lg border border-white/20 overflow-hidden"
                      >
                        {PLAYBACK_SPEEDS.map((speed) => (
                          <button
                            key={speed}
                            onClick={() => changePlaybackSpeed(speed)}
                            className={`block w-full px-4 py-2 text-sm text-left hover:bg-white/20 transition-colors ${
                              playbackSpeed === speed ? 'bg-primary text-primary-foreground' : 'text-white'
                            }`}
                          >
                            {speed}x
                          </button>
                        ))}
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>

                {/* Picture-in-Picture */}
                {document.pictureInPictureEnabled && (
                  <button
                    onClick={togglePiP}
                    className={`p-2 rounded-full hover:bg-white/20 transition-colors ${isPiP ? 'bg-primary/50' : ''}`}
                    title="Picture-in-Picture"
                  >
                    <PictureInPicture2 className="w-5 h-5 text-white" />
                  </button>
                )}
                
                {/* Fullscreen */}
                <button
                  onClick={toggleFullscreen}
                  className="p-2 rounded-full hover:bg-white/20 transition-colors min-w-[40px] flex items-center justify-center"
                >
                  {isFullscreen ? (
                    <Minimize className="w-5 h-5 text-white flex-shrink-0" />
                  ) : (
                    <Maximize className="w-5 h-5 text-white flex-shrink-0" />
                  )}
                </button>
              </div>
            </div>
          </motion.div>
        </AnimatePresence>
      </div>
    );
  }
);

VideoPlayer.displayName = "VideoPlayer";

export default VideoPlayer;
