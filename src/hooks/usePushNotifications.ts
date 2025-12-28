import { useState, useEffect, useCallback } from "react";
import { getMessaging, getToken, onMessage, isSupported } from "firebase/messaging";
import { ref, set, get } from "firebase/database";
import { database } from "@/lib/firebase";
import app from "@/lib/firebase";
import { useToast } from "@/hooks/use-toast";

const VAPID_KEY = "BHmApSRO5gd4hk-n2IDARVVIUuyYajgeZzzcGO7h-fG5nuMs7_6_ATA-Vtxb8f9e_bJx390WmrNOK5rnXKXWrCo";

export const usePushNotifications = () => {
  const [permission, setPermission] = useState<NotificationPermission>("default");
  const [isSupported_, setIsSupported] = useState(false);
  const [token, setToken] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const { toast } = useToast();

  useEffect(() => {
    const checkSupport = async () => {
      const supported = await isSupported();
      setIsSupported(supported);
      
      if (supported && "Notification" in window) {
        setPermission(Notification.permission);
      }
      setLoading(false);
    };
    
    checkSupport();
  }, []);

  const requestPermission = useCallback(async () => {
    if (!isSupported_) {
      toast({
        title: "Not Supported",
        description: "Push notifications are not supported on this device.",
        variant: "destructive",
      });
      return false;
    }

    try {
      const result = await Notification.requestPermission();
      setPermission(result);

      if (result === "granted") {
        const messaging = getMessaging(app);
        
        // Register service worker
        const registration = await navigator.serviceWorker.register("/firebase-messaging-sw.js");
        
        // Get FCM token
        const fcmToken = await getToken(messaging, {
          vapidKey: VAPID_KEY,
          serviceWorkerRegistration: registration,
        });

        if (fcmToken) {
          setToken(fcmToken);
          
          // Store token in Firebase for sending notifications later
          const tokenRef = ref(database, `fcmTokens/${fcmToken.substring(0, 20)}`);
          await set(tokenRef, {
            token: fcmToken,
            createdAt: Date.now(),
            userAgent: navigator.userAgent,
          });

          toast({
            title: "Notifications Enabled",
            description: "You'll receive alerts for new movies and updates.",
          });
          
          return true;
        }
      } else {
        toast({
          title: "Permission Denied",
          description: "You won't receive push notifications.",
          variant: "destructive",
        });
      }
      
      return false;
    } catch (error) {
      console.error("Error requesting notification permission:", error);
      toast({
        title: "Error",
        description: "Failed to enable notifications. Please try again.",
        variant: "destructive",
      });
      return false;
    }
  }, [isSupported_, toast]);

  // Listen for foreground messages
  useEffect(() => {
    if (!isSupported_) return;

    const setupForegroundListener = async () => {
      try {
        const messaging = getMessaging(app);
        
        const unsubscribe = onMessage(messaging, (payload) => {
          console.log("Foreground message received:", payload);
          
          // Show toast for foreground notifications
          toast({
            title: payload.notification?.title || payload.data?.title || "New Notification",
            description: payload.notification?.body || payload.data?.message,
          });
        });

        return unsubscribe;
      } catch (error) {
        console.error("Error setting up foreground listener:", error);
      }
    };

    if (permission === "granted") {
      setupForegroundListener();
    }
  }, [isSupported_, permission, toast]);

  return {
    permission,
    isSupported: isSupported_,
    token,
    loading,
    requestPermission,
    isEnabled: permission === "granted",
  };
};
