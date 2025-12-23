import { Play, Info } from "lucide-react";
import { useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Button } from "@/components/ui/button";
import { Movie } from "@/hooks/useMovies";
import { useNavigate } from "react-router-dom";

interface HeroSliderProps {
  movies: Movie[];
}

const HeroSlider = ({ movies }: HeroSliderProps) => {
  const [currentIndex, setCurrentIndex] = useState(0);
  const navigate = useNavigate();

  useEffect(() => {
    if (movies.length <= 1) return;
    
    const interval = setInterval(() => {
      setCurrentIndex((prev) => (prev + 1) % movies.length);
    }, 5000);

    return () => clearInterval(interval);
  }, [movies.length]);

  if (!movies.length) {
    return (
      <div className="relative h-[70vh] md:h-[80vh] bg-muted animate-pulse">
        <div className="absolute inset-0 gradient-overlay" />
      </div>
    );
  }

  const currentMovie = movies[currentIndex];

  return (
    <div className="relative h-[70vh] md:h-[80vh] overflow-hidden">
      <AnimatePresence mode="wait">
        <motion.div
          key={currentMovie.id}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.8 }}
          className="absolute inset-0"
        >
          <img
            src={currentMovie.backdrop || currentMovie.poster}
            alt={currentMovie.title}
            className="w-full h-full object-cover"
          />
          <div className="absolute inset-0 gradient-hero" />
          <div className="absolute inset-0 gradient-overlay" />
        </motion.div>
      </AnimatePresence>

      <div className="absolute bottom-0 left-0 right-0 p-6 md:p-12 lg:p-16">
        <motion.div
          key={`content-${currentMovie.id}`}
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, delay: 0.3 }}
          className="max-w-2xl space-y-4"
        >
          <h1 className="text-3xl md:text-5xl lg:text-6xl font-bold text-foreground leading-tight">
            {currentMovie.title}
          </h1>
          
          <div className="flex items-center gap-3 text-sm text-muted-foreground">
            <span className="text-primary font-semibold">{currentMovie.rating}</span>
            <span>•</span>
            <span>{currentMovie.year}</span>
            <span>•</span>
            <span>{currentMovie.genre}</span>
            {currentMovie.vj && (
              <>
                <span>•</span>
                <span className="text-secondary">{currentMovie.vj}</span>
              </>
            )}
          </div>

          <p className="text-foreground/80 text-sm md:text-base line-clamp-3 max-w-xl">
            {currentMovie.description}
          </p>

          <div className="flex items-center gap-3 pt-2">
            <Button 
              variant="hero" 
              onClick={() => navigate(`/movie/${currentMovie.id}`)}
              className="gap-2"
            >
              <Play className="w-5 h-5 fill-current" />
              Play Now
            </Button>
            <Button 
              variant="heroOutline"
              size="lg"
              onClick={() => navigate(`/movie/${currentMovie.id}`)}
              className="gap-2"
            >
              <Info className="w-5 h-5" />
              More Info
            </Button>
          </div>
        </motion.div>

        {/* Slide Indicators */}
        {movies.length > 1 && (
          <div className="flex items-center gap-2 mt-6">
            {movies.map((_, index) => (
              <button
                key={index}
                onClick={() => setCurrentIndex(index)}
                className={`h-1 rounded-full transition-all duration-300 ${
                  index === currentIndex 
                    ? "w-8 bg-primary" 
                    : "w-4 bg-foreground/30 hover:bg-foreground/50"
                }`}
              />
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

export default HeroSlider;
