import MainLayout from "@/components/MainLayout";
import HeroSlider from "@/components/HeroSlider";
import ContentRow from "@/components/ContentRow";
import { SkeletonHero, SkeletonRow } from "@/components/Skeletons";
import { useMovies } from "@/hooks/useMovies";

const Index = () => {
  const { 
    movies, 
    loading, 
    getFeaturedMovies, 
    getTrendingMovies, 
    getPopularMovies, 
    getNewReleases,
    getSeries 
  } = useMovies();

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
      <HeroSlider movies={heroMovies} />
      
      <div className="relative -mt-20 z-10">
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

        {movies.length === 0 && (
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
