import { ReactNode } from "react";
import TopNav from "@/components/TopNav";
import BottomNav from "@/components/BottomNav";

interface MainLayoutProps {
  children: ReactNode;
  showTopNav?: boolean;
  showBottomNav?: boolean;
}

const MainLayout = ({ 
  children, 
  showTopNav = true, 
  showBottomNav = true 
}: MainLayoutProps) => {
  return (
    <div className="min-h-screen bg-background">
      {showTopNav && <TopNav />}
      <main className={`${showBottomNav ? "pb-20" : ""}`}>
        {children}
      </main>
      {showBottomNav && <BottomNav />}
    </div>
  );
};

export default MainLayout;
