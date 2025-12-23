import MainLayout from "@/components/MainLayout";
import ContentRow from "@/components/ContentRow";
import { SkeletonRow } from "@/components/Skeletons";
import { useMovies } from "@/hooks/useMovies";
import MovieCard from "@/components/MovieCard";

const Trending = () => {
  const { movies, loading, getTrendingMovies } = useMovies();
  const trending = getTrendingMovies();

  if (loading) {
    return (
      <MainLayout>
        <div className="pt-16 pb-8 px-4">
          <h1 className="text-2xl font-bold text-foreground mb-6">🔥 Trending Now</h1>
          <SkeletonRow />
        </div>
      </MainLayout>
    );
  }

  return (
    <MainLayout>
      <div className="pt-16 pb-8 px-4">
        <h1 className="text-2xl font-bold text-foreground mb-6">🔥 Trending Now</h1>
        
        {trending.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-20">
            <div className="w-16 h-16 mb-4 rounded-full bg-muted flex items-center justify-center">
              <span className="text-3xl">🔥</span>
            </div>
            <h2 className="text-lg font-semibold text-foreground mb-1">No Trending Content</h2>
            <p className="text-muted-foreground text-sm text-center">
              Check back later for trending movies and series.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-3">
            {trending.map((movie, index) => (
              <MovieCard key={movie.id} movie={movie} index={index} />
            ))}
          </div>
        )}
      </div>
    </MainLayout>
  );
};

export default Trending;
