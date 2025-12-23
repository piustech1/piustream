import { useState, useMemo } from "react";
import MainLayout from "@/components/MainLayout";
import HeroSlider from "@/components/HeroSlider";
import ContentRow from "@/components/ContentRow";
import ContinueWatchingRow from "@/components/ContinueWatchingRow";
import GenreChips from "@/components/GenreChips";
import WelcomeDialog from "@/components/WelcomeDialog";
import { SkeletonHero, SkeletonRow } from "@/components/Skeletons";
import { useMovies } from "@/hooks/useMovies";
import { Lock } from "lucide-react";
import { useNavigate } from "react-router-dom";

const Index = () => {
  const navigate = useNavigate();
  const [selectedGenre, setSelectedGenre] = useState<string | null>(null);
  const { 
    movies, 
    loading, 
    getFeaturedMovies, 
    getTrendingMovies, 
    getPopularMovies, 
    getNewReleases,
    getSeries 
  } = useMovies();

  // Filter movies by selected genre
  const filteredMovies = useMemo(() => {
    if (!selectedGenre) return null;
    return movies.filter(m => 
      m.genre?.toLowerCase().includes(selectedGenre.toLowerCase())
    );
  }, [movies, selectedGenre]);

  if (loading) {
    return (
      <MainLayout>
        <SkeletonHero />
        <SkeletonRow />
        <SkeletonRow />
        <SkeletonRow />
      </MainLayout>
    );
  }

  const featured = getFeaturedMovies();
  const trending = getTrendingMovies();
  const popular = getPopularMovies();
  const newReleases = getNewReleases();
  const series = getSeries();

  // Use popular or all movies for hero if no featured
  const heroMovies = featured.length > 0 ? featured : popular.slice(0, 5);

  return (
    <MainLayout>
      <WelcomeDialog />
      <HeroSlider movies={heroMovies} />
      
      <div className="relative -mt-20 z-10">
        {/* Genre Chips */}
        <GenreChips onGenreSelect={setSelectedGenre} selectedGenre={selectedGenre} />

        {/* Filtered Content by Genre */}
        {selectedGenre && filteredMovies && (
          <ContentRow 
            title={`🎬 ${selectedGenre} Movies`} 
            movies={filteredMovies.slice(0, 15)} 
            seeMoreLink={`/category/${selectedGenre.toLowerCase()}`}
          />
        )}

        {/* Continue Watching */}
        {!selectedGenre && <ContinueWatchingRow />}
        
        {!selectedGenre && (
          <>
            {trending.length > 0 && (
              <ContentRow 
                title="🔥 Trending Now" 
                movies={trending.slice(0, 10)} 
                seeMoreLink="/trending"
              />
            )}
            
            {popular.length > 0 && (
              <ContentRow 
                title="⭐ Popular Movies" 
                movies={popular.slice(0, 10)} 
                seeMoreLink="/category/popular"
              />
            )}

            {newReleases.length > 0 && (
              <ContentRow 
                title="🆕 New Releases" 
                movies={newReleases.slice(0, 10)} 
                seeMoreLink="/category/new"
              />
            )}

            {series.length > 0 && (
              <ContentRow 
                title="📺 TV Series" 
                movies={series.slice(0, 10)} 
                seeMoreLink="/category/series"
              />
            )}

            {/* Adult Zone Card */}
            <section className="py-4 px-4">
              <button
                onClick={() => navigate("/adult")}
                className="w-full p-6 bg-gradient-to-r from-red-900/30 to-pink-900/30 border border-red-500/30 rounded-2xl flex items-center gap-4 hover:border-red-500/50 transition-colors group"
              >
                <div className="w-14 h-14 rounded-full bg-red-500/20 flex items-center justify-center group-hover:bg-red-500/30 transition-colors">
                  <Lock className="w-7 h-7 text-red-400" />
                </div>
                <div className="text-left">
                  <div className="flex items-center gap-2">
                    <h3 className="text-lg font-bold text-foreground">Adult Zone</h3>
                    <span className="px-2 py-0.5 bg-red-500/20 text-red-400 text-xs rounded font-semibold">18+</span>
                  </div>
                  <p className="text-sm text-muted-foreground">PIN protected adult content</p>
                </div>
              </button>
            </section>
          </>
        )}

        {movies.length === 0 && !selectedGenre && (
          <div className="flex flex-col items-center justify-center py-20 px-4 text-center">
            <div className="w-20 h-20 mb-6 rounded-full bg-muted flex items-center justify-center">
              <span className="text-4xl">🎬</span>
            </div>
            <h2 className="text-xl font-bold text-foreground mb-2">No Movies Yet</h2>
            <p className="text-muted-foreground max-w-sm">
              Content is being added. Check back soon for amazing movies and series!
            </p>
          </div>
        )}
      </div>
    </MainLayout>
  );
};

export default Index;
