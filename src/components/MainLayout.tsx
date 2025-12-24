import { ReactNode } from "react";
import TopNav from "@/components/TopNav";
import BottomNav from "@/components/BottomNav";

interface MainLayoutProps {
  children: ReactNode;
  showTopNav?: boolean;
}

const MainLayout = ({ 
  children, 
  showTopNav = true
}: MainLayoutProps) => {
  return (
    <div className="min-h-screen bg-background">
      {showTopNav && <TopNav />}
      <main className="pb-24">
        {children}
      </main>
      <BottomNav />
    </div>
  );
};

export default MainLayout;
