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

    if (typeof window !== "undefined" && window.location.protocol !== "https:" && window.location.hostname !== "localhost") {
      toast({
        title: "Requires HTTPS",
        description: "Push notifications require HTTPS.",
        variant: "destructive",
      });
      return false;
    }

    try {
      const result = await Notification.requestPermission();
      setPermission(result);

      if (result !== "granted") {
        toast({
          title: "Permission Denied",
          description: "You won't receive push notifications.",
          variant: "destructive",
        });
        return false;
      }

      const messaging = getMessaging(app);

      let registration: ServiceWorkerRegistration;
      try {
        registration = await navigator.serviceWorker.register("/firebase-messaging-sw.js", { scope: "/" });
        await navigator.serviceWorker.ready;
      } catch (e) {
        console.error("Service worker registration failed:", e);
        toast({
          title: "Service Worker Error",
          description: "Failed to register the notification service worker.",
          variant: "destructive",
        });
        return false;
      }

      let fcmToken: string | null = null;
      try {
        fcmToken = await getToken(messaging, {
          vapidKey: VAPID_KEY,
          serviceWorkerRegistration: registration,
        });
      } catch (e: any) {
        console.error("FCM getToken failed:", e);
        const code = e?.code ? ` (${e.code})` : "";
        toast({
          title: "FCM Error",
          description: `Failed to get notification token${code}.`,
          variant: "destructive",
        });
        return false;
      }

      if (!fcmToken) {
        toast({
          title: "FCM Error",
          description: "No notification token was returned. Please try again.",
          variant: "destructive",
        });
        return false;
      }

      setToken(fcmToken);
      try {
        localStorage.setItem("munostream_fcm_token", fcmToken);
      } catch {
        // ignore
      }

      // Store token in Firebase for sending notifications later (non-blocking)
      try {
        const tokenRef = ref(database, `fcmTokens/${fcmToken.substring(0, 20)}`);
        await set(tokenRef, {
          token: fcmToken,
          createdAt: Date.now(),
          userAgent: navigator.userAgent,
        });
      } catch (e) {
        // Token storage failing shouldn't block enabling notifications.
        console.warn("Failed to save FCM token to database:", e);
      }

      toast({
        title: "Notifications Enabled",
        description: "You'll receive alerts for new movies and updates.",
      });

      return true;
    } catch (error: any) {
      console.error("Error enabling push notifications:", error);
      const code = error?.code ? ` (${error.code})` : "";
      const message = error?.message ? `: ${error.message}` : "";
      toast({
        title: "Error",
        description: `Failed to enable notifications${code}${message}`,
        variant: "destructive",
      });
      return false;
    }
  }, [isSupported_, toast]);

  // Listen for foreground messages
  useEffect(() => {
    if (!isSupported_ || permission !== "granted") return;

    const messaging = getMessaging(app);
    const unsubscribe = onMessage(messaging, (payload) => {
      console.log("Foreground message received:", payload);

      // Show toast for foreground notifications
      toast({
        title: payload.notification?.title || payload.data?.title || "New Notification",
        description: payload.notification?.body || payload.data?.message,
      });
    });

    return () => unsubscribe();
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
