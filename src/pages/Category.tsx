import { useParams, useNavigate } from "react-router-dom";
import { ArrowLeft, Film, Star, Clock, Tv, Sparkles, Palette } from "lucide-react";
import { motion } from "framer-motion";
import MainLayout from "@/components/MainLayout";
import MovieCard from "@/components/MovieCard";
import { useMovies } from "@/hooks/useMovies";

const categoryConfig: Record<string, { title: string; icon: React.ReactNode }> = {
  popular: { title: "Popular Movies", icon: <Star className="w-5 h-5 text-yellow-500" /> },
  new: { title: "New Releases", icon: <Clock className="w-5 h-5 text-primary" /> },
  series: { title: "TV Series", icon: <Tv className="w-5 h-5 text-secondary" /> },
  featured: { title: "Featured", icon: <Sparkles className="w-5 h-5 text-primary" /> },
  animations: { title: "Animations", icon: <Palette className="w-5 h-5 text-pink-500" /> },
};

const Category = () => {
  const { category } = useParams<{ category: string }>();
  const navigate = useNavigate();
  const { movies, loading, getPopularMovies, getNewReleases, getSeries, getFeaturedMovies } = useMovies();

  const getCategoryMovies = () => {
    switch (category) {
      case "popular":
        return getPopularMovies();
      case "new":
        return getNewReleases();
      case "series":
        return getSeries();
      case "featured":
        return getFeaturedMovies();
      case "animations":
        return movies.filter(m => m.genre?.toLowerCase().includes("animation"));
      default:
        return movies.filter(m => m.genre?.toLowerCase().includes(category?.toLowerCase() || ""));
    }
  };

  const categoryMovies = getCategoryMovies();
  const config = categoryConfig[category || ""] || { 
    title: `${category?.charAt(0).toUpperCase()}${category?.slice(1)} Movies`, 
    icon: <Film className="w-5 h-5 text-primary" /> 
  };

  return (
    <MainLayout>
      <div className="min-h-screen pt-16 pb-24">
        {/* Header */}
        <div className="flex items-center gap-3 px-4 py-4 border-b border-border">
          <button
            onClick={() => navigate(-1)}
            className="p-2 rounded-full hover:bg-muted transition-colors"
          >
            <ArrowLeft className="w-5 h-5 text-foreground" />
          </button>
          <div className="flex items-center gap-2">
            {config.icon}
            <h1 className="text-lg font-bold text-foreground">{config.title}</h1>
          </div>
        </div>

        {/* Content Grid - 4 columns */}
        <div className="px-4 py-6">
          {loading ? (
            <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-5 lg:grid-cols-6 gap-3">
              {[...Array(12)].map((_, i) => (
                <div key={i} className="aspect-[2/3] rounded-xl shimmer" />
              ))}
            </div>
          ) : categoryMovies.length > 0 ? (
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-5 lg:grid-cols-6 gap-3"
            >
              {categoryMovies.map((movie, index) => (
                <MovieCard key={movie.id} movie={movie} index={index} />
              ))}
            </motion.div>
          ) : (
            <div className="flex flex-col items-center justify-center py-20 text-center">
              <div className="w-14 h-14 mb-3 rounded-full bg-muted flex items-center justify-center">
                <Film className="w-6 h-6 text-muted-foreground" />
              </div>
              <h3 className="text-base font-semibold text-foreground mb-1">No Content Yet</h3>
              <p className="text-muted-foreground text-sm">
                Check back soon for new {category} content!
              </p>
            </div>
          )}
        </div>
      </div>
    </MainLayout>
  );
};

export default Category;
