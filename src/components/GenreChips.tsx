import { useState } from "react";
import { motion } from "framer-motion";
import { useMovies } from "@/hooks/useMovies";

interface GenreChipsProps {
  onGenreSelect: (genre: string | null) => void;
  selectedGenre: string | null;
}

const GenreChips = ({ onGenreSelect, selectedGenre }: GenreChipsProps) => {
  const { movies } = useMovies();

  // Extract unique genres from movies
  const genres = Array.from(
    new Set(
      movies
        .map(m => m.genre)
        .filter(Boolean)
        .flatMap(g => g.split(/[,/]/).map(s => s.trim()))
    )
  ).sort();

  const allGenres = ["All", ...genres];

  return (
    <section className="py-3 overflow-hidden">
      <div className="flex items-center gap-2 overflow-x-auto scrollbar-hide px-4 pb-2">
        {allGenres.map((genre) => {
          const isSelected = genre === "All" ? !selectedGenre : selectedGenre === genre;
          
          return (
            <motion.button
              key={genre}
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.95 }}
              onClick={() => onGenreSelect(genre === "All" ? null : genre)}
              className={`flex-shrink-0 px-4 py-2 rounded-full text-sm font-medium transition-all ${
                isSelected
                  ? "bg-primary text-primary-foreground shadow-lg"
                  : "bg-muted text-muted-foreground hover:bg-muted/80"
              }`}
            >
              {genre}
            </motion.button>
          );
        })}
      </div>
    </section>
  );
};

export default GenreChips;
