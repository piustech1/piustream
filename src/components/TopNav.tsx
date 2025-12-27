import { Search, Film, Bell, Lock } from "lucide-react";
import { useState, useEffect } from "react";
import { useNavigate, Link } from "react-router-dom";
import { motion } from "framer-motion";
import { ref, onValue } from "firebase/database";
import { database } from "@/lib/firebase";

interface Notification {
  id: string;
  read?: boolean;
}

const TopNav = () => {
  const [unreadCount, setUnreadCount] = useState(0);
  const navigate = useNavigate();

  // Fetch unread notifications count
  useEffect(() => {
    const notificationsRef = ref(database, "notifications");
    
    const unsubscribe = onValue(notificationsRef, (snapshot) => {
      const data = snapshot.val();
      if (data) {
        // Count notifications that aren't marked as read
        const notifications = Object.entries(data).map(([id, notif]) => ({
          id,
          ...(notif as object)
        })) as Notification[];
        
        // For simplicity, count all as unread (you can add read/unread tracking)
        setUnreadCount(notifications.length);
      } else {
        setUnreadCount(0);
      }
    });

    return () => unsubscribe();
  }, []);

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
        <div className="flex items-center gap-1">
          {/* Search */}
          <button
            onClick={() => navigate("/search")}
            className="p-2 rounded-full hover:bg-muted transition-colors"
          >
            <Search className="w-5 h-5 text-foreground" />
          </button>

          {/* Notifications with Badge */}
          <button
            onClick={() => navigate("/notifications")}
            className="p-2 rounded-full hover:bg-muted transition-colors relative"
          >
            <motion.div
              animate={unreadCount > 0 ? { 
                rotate: [0, -10, 10, -10, 10, 0],
              } : {}}
              transition={{ 
                duration: 0.5, 
                repeat: unreadCount > 0 ? Infinity : 0,
                repeatDelay: 3
              }}
            >
              <Bell className="w-5 h-5 text-foreground" />
            </motion.div>
            {unreadCount > 0 && (
              <motion.span
                initial={{ scale: 0 }}
                animate={{ scale: 1 }}
                className="absolute -top-0.5 -right-0.5 min-w-[18px] h-[18px] px-1 flex items-center justify-center bg-destructive text-destructive-foreground text-[10px] font-bold rounded-full"
              >
                {unreadCount > 99 ? "99+" : unreadCount}
              </motion.span>
            )}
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
