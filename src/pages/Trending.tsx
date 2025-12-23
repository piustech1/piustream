import MainLayout from "@/components/MainLayout";
import { SkeletonRow } from "@/components/Skeletons";
import { useMovies } from "@/hooks/useMovies";
import MovieCard from "@/components/MovieCard";
import { Flame } from "lucide-react";

const Trending = () => {
  const { loading, getTrendingMovies } = useMovies();
  const trending = getTrendingMovies();

  if (loading) {
    return (
      <MainLayout>
        <div className="pt-16 pb-8 px-4">
          <div className="flex items-center gap-2 mb-6">
            <Flame className="w-5 h-5 text-orange-500" />
            <h1 className="text-xl font-bold text-foreground">Trending Now</h1>
          </div>
          <SkeletonRow />
        </div>
      </MainLayout>
    );
  }

  return (
    <MainLayout>
      <div className="pt-16 pb-24 px-4">
        <div className="flex items-center gap-2 mb-6">
          <Flame className="w-5 h-5 text-orange-500" />
          <h1 className="text-xl font-bold text-foreground">Trending Now</h1>
        </div>
        
        {trending.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-20">
            <div className="w-14 h-14 mb-3 rounded-full bg-muted flex items-center justify-center">
              <Flame className="w-6 h-6 text-muted-foreground" />
            </div>
            <h2 className="text-base font-semibold text-foreground mb-1">No Trending Content</h2>
            <p className="text-muted-foreground text-sm text-center">
              Check back later for trending movies and series.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-5 lg:grid-cols-6 gap-3">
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
