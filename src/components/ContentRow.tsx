import { ChevronRight } from "lucide-react";
import { useNavigate } from "react-router-dom";
import MovieCard from "@/components/MovieCard";
import { Movie } from "@/hooks/useMovies";

interface ContentRowProps {
  title: string;
  movies: Movie[];
  seeMoreLink?: string;
}

const ContentRow = ({ title, movies, seeMoreLink }: ContentRowProps) => {
  const navigate = useNavigate();

  if (!movies.length) return null;

  return (
    <section className="py-4">
      <div className="flex items-center justify-between mb-3 px-4">
        <h2 className="text-lg md:text-xl font-bold text-foreground">{title}</h2>
        {seeMoreLink && (
          <button
            onClick={() => navigate(seeMoreLink)}
            className="flex items-center gap-1 text-sm text-muted-foreground hover:text-primary transition-colors"
          >
            See More
            <ChevronRight className="w-4 h-4" />
          </button>
        )}
      </div>
      
      <div className="content-row px-4">
        {movies.map((movie, index) => (
          <MovieCard key={movie.id} movie={movie} index={index} />
        ))}
      </div>
    </section>
  );
};

export default ContentRow;
