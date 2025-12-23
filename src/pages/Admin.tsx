import { useState, useEffect } from "react";
import { motion } from "framer-motion";
import { 
  LayoutDashboard, 
  Film, 
  Tv, 
  Users, 
  Bell, 
  Menu, 
  X,
  Plus,
  TrendingUp,
  Eye,
  MessageSquare,
  ChevronRight
} from "lucide-react";
import { ref, onValue } from "firebase/database";
import { database } from "@/lib/firebase";
import { Button } from "@/components/ui/button";
import AdminAddMovie from "@/components/admin/AdminAddMovie";
import AdminManageMovies from "@/components/admin/AdminManageMovies";
import AdminNotifications from "@/components/admin/AdminNotifications";
import AdminRequests from "@/components/admin/AdminRequests";
import AdminUsers from "@/components/admin/AdminUsers";

type AdminSection = "dashboard" | "add-movie" | "add-series" | "manage-movies" | "requests" | "notifications" | "users";

const Admin = () => {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [activeSection, setActiveSection] = useState<AdminSection>("dashboard");
  const [stats, setStats] = useState({
    totalMovies: 0,
    totalSeries: 0,
    totalUsers: 0,
    totalRequests: 0,
    totalViews: 0,
  });

  useEffect(() => {
    // Fetch stats
    const moviesRef = ref(database, "movies");
    const usersRef = ref(database, "users");
    const requestsRef = ref(database, "movieRequests");

    const unsubMovies = onValue(moviesRef, (snapshot) => {
      const data = snapshot.val();
      if (data) {
        const movies = Object.values(data) as any[];
        const totalMovies = movies.filter(m => !m.isSeries).length;
        const totalSeries = movies.filter(m => m.isSeries).length;
        const totalViews = movies.reduce((sum, m) => sum + (m.views || 0), 0);
        setStats(prev => ({ ...prev, totalMovies, totalSeries, totalViews }));
      }
    });

    const unsubUsers = onValue(usersRef, (snapshot) => {
      const data = snapshot.val();
      if (data) {
        setStats(prev => ({ ...prev, totalUsers: Object.keys(data).length }));
      }
    });

    const unsubRequests = onValue(requestsRef, (snapshot) => {
      const data = snapshot.val();
      if (data) {
        setStats(prev => ({ ...prev, totalRequests: Object.keys(data).length }));
      }
    });

    return () => {
      unsubMovies();
      unsubUsers();
      unsubRequests();
    };
  }, []);

  const menuItems = [
    { id: "dashboard", icon: LayoutDashboard, label: "Dashboard" },
    { id: "add-movie", icon: Plus, label: "Add Movie" },
    { id: "add-series", icon: Tv, label: "Add Series" },
    { id: "manage-movies", icon: Film, label: "Manage Movies" },
    { id: "requests", icon: MessageSquare, label: "Movie Requests" },
    { id: "notifications", icon: Bell, label: "Notifications" },
    { id: "users", icon: Users, label: "Users" },
  ];

  const renderContent = () => {
    switch (activeSection) {
      case "add-movie":
        return <AdminAddMovie isSeries={false} />;
      case "add-series":
        return <AdminAddMovie isSeries={true} />;
      case "manage-movies":
        return <AdminManageMovies />;
      case "requests":
        return <AdminRequests />;
      case "notifications":
        return <AdminNotifications />;
      case "users":
        return <AdminUsers />;
      default:
        return <DashboardView stats={stats} setActiveSection={setActiveSection} />;
    }
  };

  return (
    <div className="min-h-screen bg-background">
      {/* Mobile Header */}
      <header className="lg:hidden fixed top-0 left-0 right-0 z-50 bg-card border-b border-border">
        <div className="flex items-center justify-between p-4">
          <button onClick={() => setSidebarOpen(true)} className="p-2 hover:bg-muted rounded-lg">
            <Menu className="w-5 h-5 text-foreground" />
          </button>
          <span className="font-bold text-foreground">
            MUNOWATCH <span className="text-primary">ADMIN</span>
          </span>
          <div className="w-9" />
        </div>
      </header>

      {/* Sidebar */}
      <aside className={`fixed inset-y-0 left-0 z-50 w-64 bg-card border-r border-border transform transition-transform lg:translate-x-0 ${sidebarOpen ? "translate-x-0" : "-translate-x-full"}`}>
        <div className="flex items-center justify-between p-4 border-b border-border">
          <span className="text-lg font-bold text-foreground">
            MUNO<span className="text-primary">WATCH</span>
          </span>
          <button onClick={() => setSidebarOpen(false)} className="lg:hidden p-2 hover:bg-muted rounded-lg">
            <X className="w-5 h-5 text-foreground" />
          </button>
        </div>

        <nav className="p-4 space-y-1">
          {menuItems.map((item) => {
            const Icon = item.icon;
            const isActive = activeSection === item.id;
            return (
              <button
                key={item.id}
                onClick={() => {
                  setActiveSection(item.id as AdminSection);
                  setSidebarOpen(false);
                }}
                className={`w-full flex items-center gap-3 px-4 py-3 rounded-lg transition-colors ${
                  isActive 
                    ? "bg-primary text-primary-foreground" 
                    : "text-muted-foreground hover:bg-muted hover:text-foreground"
                }`}
              >
                <Icon className="w-5 h-5" />
                <span className="font-medium">{item.label}</span>
              </button>
            );
          })}
        </nav>
      </aside>

      {/* Overlay */}
      {sidebarOpen && (
        <div 
          className="fixed inset-0 z-40 bg-background/80 lg:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* Main Content */}
      <main className="lg:ml-64 pt-16 lg:pt-0 min-h-screen">
        <div className="p-4 lg:p-8">
          {renderContent()}
        </div>
      </main>
    </div>
  );
};

interface DashboardViewProps {
  stats: {
    totalMovies: number;
    totalSeries: number;
    totalUsers: number;
    totalRequests: number;
    totalViews: number;
  };
  setActiveSection: (section: AdminSection) => void;
}

const DashboardView = ({ stats, setActiveSection }: DashboardViewProps) => {
  const statCards = [
    { label: "Total Movies", value: stats.totalMovies, icon: Film, color: "bg-primary/20 text-primary" },
    { label: "Total Series", value: stats.totalSeries, icon: Tv, color: "bg-secondary/20 text-secondary" },
    { label: "Total Users", value: stats.totalUsers, icon: Users, color: "bg-purple-500/20 text-purple-500" },
    { label: "Movie Requests", value: stats.totalRequests, icon: MessageSquare, color: "bg-orange-500/20 text-orange-500" },
    { label: "Total Views", value: stats.totalViews, icon: Eye, color: "bg-pink-500/20 text-pink-500" },
  ];

  return (
    <div>
      <h1 className="text-2xl font-bold text-foreground mb-6">Dashboard</h1>
      
      {/* Stats Grid */}
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-4 mb-8">
        {statCards.map((stat, index) => {
          const Icon = stat.icon;
          return (
            <motion.div
              key={stat.label}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: index * 0.05 }}
              className="bg-card rounded-xl p-4 border border-border"
            >
              <div className={`w-10 h-10 rounded-lg ${stat.color} flex items-center justify-center mb-3`}>
                <Icon className="w-5 h-5" />
              </div>
              <p className="text-2xl font-bold text-foreground">{stat.value}</p>
              <p className="text-sm text-muted-foreground">{stat.label}</p>
            </motion.div>
          );
        })}
      </div>

      {/* Quick Actions */}
      <h2 className="text-lg font-bold text-foreground mb-4">Quick Actions</h2>
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        <button
          onClick={() => setActiveSection("add-movie")}
          className="flex items-center justify-between p-4 bg-card rounded-xl border border-border hover:border-primary transition-colors"
        >
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-lg bg-primary/20 flex items-center justify-center">
              <Plus className="w-5 h-5 text-primary" />
            </div>
            <span className="font-medium text-foreground">Add New Movie</span>
          </div>
          <ChevronRight className="w-5 h-5 text-muted-foreground" />
        </button>

        <button
          onClick={() => setActiveSection("add-series")}
          className="flex items-center justify-between p-4 bg-card rounded-xl border border-border hover:border-primary transition-colors"
        >
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-lg bg-secondary/20 flex items-center justify-center">
              <Tv className="w-5 h-5 text-secondary" />
            </div>
            <span className="font-medium text-foreground">Add New Series</span>
          </div>
          <ChevronRight className="w-5 h-5 text-muted-foreground" />
        </button>

        <button
          onClick={() => setActiveSection("notifications")}
          className="flex items-center justify-between p-4 bg-card rounded-xl border border-border hover:border-primary transition-colors"
        >
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-lg bg-orange-500/20 flex items-center justify-center">
              <Bell className="w-5 h-5 text-orange-500" />
            </div>
            <span className="font-medium text-foreground">Send Notification</span>
          </div>
          <ChevronRight className="w-5 h-5 text-muted-foreground" />
        </button>
      </div>
    </div>
  );
};

export default Admin;
