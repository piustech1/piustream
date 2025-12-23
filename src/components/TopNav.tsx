import { Search, Film, Bell, Lock } from "lucide-react";
import { useState } from "react";
import { useNavigate, Link } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";

const TopNav = () => {
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const navigate = useNavigate();

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    if (searchQuery.trim()) {
      navigate(`/search?q=${encodeURIComponent(searchQuery.trim())}`);
      setSearchOpen(false);
      setSearchQuery("");
    }
  };

  return (
    <header className="fixed top-0 left-0 right-0 z-50 bg-gradient-to-b from-background via-background/80 to-transparent">
      <div className="flex items-center justify-between px-4 py-3">
        {/* Logo */}
        <Link to="/" className="flex items-center gap-2">
          <span className="text-xl md:text-2xl font-bold">
            <span className="text-foreground">MUNO</span>
            <span className="text-primary neon-text">WATCH+</span>
          </span>
        </Link>

        {/* Right Actions */}
        <div className="flex items-center gap-2">
          {/* Search */}
          <button
            onClick={() => navigate("/search")}
            className="p-2 rounded-full hover:bg-muted transition-colors"
          >
            <Search className="w-5 h-5 text-foreground" />
          </button>

          {/* Notifications */}
          <button
            onClick={() => navigate("/notifications")}
            className="p-2 rounded-full hover:bg-muted transition-colors"
          >
            <Bell className="w-5 h-5 text-foreground" />
          </button>

          {/* Movie Request */}
          <button
            onClick={() => navigate("/request")}
            className="p-2 rounded-full hover:bg-muted transition-colors"
          >
            <Film className="w-5 h-5 text-foreground" />
          </button>

          {/* Adult Zone */}
          <button
            onClick={() => navigate("/adult")}
            className="p-2 rounded-full hover:bg-muted transition-colors relative"
          >
            <Lock className="w-5 h-5 text-red-400" />
          </button>
        </div>
      </div>
    </header>
  );
};

export default TopNav;
