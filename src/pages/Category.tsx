import { useParams, useNavigate } from "react-router-dom";
import { ArrowLeft } from "lucide-react";
import { motion } from "framer-motion";
import MainLayout from "@/components/MainLayout";
import MovieCard from "@/components/MovieCard";
import { useMovies } from "@/hooks/useMovies";

const categoryTitles: Record<string, string> = {
  popular: "⭐ Popular Movies",
  new: "🆕 New Releases",
  series: "📺 TV Series",
  featured: "✨ Featured",
  animations: "🎨 Animations",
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
  const title = categoryTitles[category || ""] || `${category?.charAt(0).toUpperCase()}${category?.slice(1)} Movies`;

  return (
    <MainLayout>
      <div className="min-h-screen pt-16 pb-24">
        {/* Header */}
        <div className="flex items-center gap-4 px-4 py-4 border-b border-border">
          <button
            onClick={() => navigate(-1)}
            className="p-2 rounded-full hover:bg-muted transition-colors"
          >
            <ArrowLeft className="w-5 h-5 text-foreground" />
          </button>
          <h1 className="text-xl font-bold text-foreground">{title}</h1>
        </div>

        {/* Content Grid */}
        <div className="px-4 py-6">
          {loading ? (
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-4">
              {[...Array(10)].map((_, i) => (
                <div key={i} className="aspect-[2/3] rounded-xl shimmer" />
              ))}
            </div>
          ) : categoryMovies.length > 0 ? (
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-4"
            >
              {categoryMovies.map((movie, index) => (
                <MovieCard key={movie.id} movie={movie} index={index} />
              ))}
            </motion.div>
          ) : (
            <div className="flex flex-col items-center justify-center py-20 text-center">
              <div className="w-16 h-16 mb-4 rounded-full bg-muted flex items-center justify-center">
                <span className="text-3xl">🎬</span>
              </div>
              <h3 className="text-lg font-semibold text-foreground mb-2">No Content Yet</h3>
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
