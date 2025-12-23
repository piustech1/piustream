import { Play, Heart } from "lucide-react";
import { motion } from "framer-motion";
import { useNavigate } from "react-router-dom";
import { Movie } from "@/hooks/useMovies";
import { useFavorites } from "@/hooks/useFavorites";

interface MovieCardProps {
  movie: Movie;
  index?: number;
  showMetadata?: boolean;
}

const MovieCard = ({ movie, index = 0, showMetadata = false }: MovieCardProps) => {
  const navigate = useNavigate();
  const { isFavorite, toggleFavorite } = useFavorites();
  const isLiked = isFavorite(movie.id);

  const handleFavoriteClick = (e: React.MouseEvent) => {
    e.stopPropagation();
    toggleFavorite(movie);
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4, delay: index * 0.05 }}
      className="flex-shrink-0 w-28 md:w-36 lg:w-40 group cursor-pointer"
      onClick={() => navigate(`/movie/${movie.id}`)}
    >
      <div className="relative aspect-[2/3] rounded-xl overflow-hidden bg-muted card-hover">
        <img
          src={movie.poster || "/placeholder.svg"}
          alt={movie.title}
          className="w-full h-full object-cover"
          loading="lazy"
        />
        
        {/* Favorite Button */}
        <button
          onClick={handleFavoriteClick}
          className={`absolute top-2 right-2 w-8 h-8 rounded-full flex items-center justify-center transition-all z-10 ${
            isLiked 
              ? "bg-primary text-primary-foreground" 
              : "bg-background/60 backdrop-blur-sm text-foreground opacity-0 group-hover:opacity-100"
          }`}
        >
          <Heart className={`w-4 h-4 ${isLiked ? "fill-current" : ""}`} />
        </button>
        
        {/* Overlay on hover */}
        <div className="absolute inset-0 bg-background/60 opacity-0 group-hover:opacity-100 transition-opacity duration-300 flex items-center justify-center">
          <div className="w-10 h-10 rounded-full bg-primary flex items-center justify-center transform scale-75 group-hover:scale-100 transition-transform duration-300">
            <Play className="w-4 h-4 text-primary-foreground fill-current ml-0.5" />
          </div>
        </div>

        {/* VJ Badge */}
        {movie.vj && (
          <div className="absolute top-2 left-2 px-2 py-0.5 bg-secondary/90 text-secondary-foreground text-[10px] font-semibold rounded">
            {movie.vj}
          </div>
        )}

        {/* Series Badge */}
        {movie.isSeries && (
          <div className="absolute bottom-2 left-2 px-2 py-0.5 bg-primary/90 text-primary-foreground text-[10px] font-semibold rounded">
            SERIES
          </div>
        )}
      </div>

      {/* Title Only - Clean */}
      <div className="mt-2 px-0.5">
        <h3 className="text-xs font-medium text-foreground truncate group-hover:text-primary transition-colors">
          {movie.title}
        </h3>
        {showMetadata && (
          <p className="text-[10px] text-muted-foreground truncate">
            {movie.year} {movie.genre && `• ${movie.genre}`}
          </p>
        )}
      </div>
    </motion.div>
  );
};

export default MovieCard;
