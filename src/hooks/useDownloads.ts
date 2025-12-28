import { useState, useEffect, useCallback } from "react";

export interface Download {
  id: string;
  movieId: string;
  title: string;
  poster: string;
  backdrop?: string;
  episodeTitle?: string;
  season?: string;
  episode?: string;
  downloadedAt: number;
  fileSize?: number;
  status: "pending" | "downloading" | "completed" | "failed";
  progress: number;
}

const DOWNLOADS_KEY = "munostream_downloads";

export const useDownloads = () => {
  const [downloads, setDownloads] = useState<Download[]>([]);

  useEffect(() => {
    const stored = localStorage.getItem(DOWNLOADS_KEY);
    if (stored) {
      try {
        setDownloads(JSON.parse(stored));
      } catch {
        setDownloads([]);
      }
    }
  }, []);

  const saveDownloads = useCallback((newDownloads: Download[]) => {
    localStorage.setItem(DOWNLOADS_KEY, JSON.stringify(newDownloads));
    setDownloads(newDownloads);
  }, []);

  const addDownload = useCallback(
    (
      movieId: string,
      title: string,
      poster: string,
      backdrop?: string,
      episodeInfo?: { season?: string; episode?: string; title?: string }
    ) => {
      const id = `${movieId}_${episodeInfo?.season || ""}_${episodeInfo?.episode || ""}_${Date.now()}`;
      
      const newDownload: Download = {
        id,
        movieId,
        title,
        poster,
        backdrop,
        episodeTitle: episodeInfo?.title,
        season: episodeInfo?.season,
        episode: episodeInfo?.episode,
        downloadedAt: Date.now(),
        status: "downloading",
        progress: 0,
      };

      const updated = [newDownload, ...downloads];
      saveDownloads(updated);
      return id;
    },
    [downloads, saveDownloads]
  );

  const updateDownloadProgress = useCallback(
    (id: string, progress: number, status?: Download["status"]) => {
      const updated = downloads.map((d) =>
        d.id === id
          ? { ...d, progress, status: status || d.status }
          : d
      );
      saveDownloads(updated);
    },
    [downloads, saveDownloads]
  );

  const completeDownload = useCallback(
    (id: string, fileSize?: number) => {
      const updated = downloads.map((d) =>
        d.id === id
          ? { ...d, status: "completed" as const, progress: 100, fileSize }
          : d
      );
      saveDownloads(updated);
    },
    [downloads, saveDownloads]
  );

  const failDownload = useCallback(
    (id: string) => {
      const updated = downloads.map((d) =>
        d.id === id ? { ...d, status: "failed" as const } : d
      );
      saveDownloads(updated);
    },
    [downloads, saveDownloads]
  );

  const removeDownload = useCallback(
    (id: string) => {
      const updated = downloads.filter((d) => d.id !== id);
      saveDownloads(updated);
    },
    [downloads, saveDownloads]
  );

  const clearAllDownloads = useCallback(() => {
    saveDownloads([]);
  }, [saveDownloads]);

  return {
    downloads,
    addDownload,
    updateDownloadProgress,
    completeDownload,
    failDownload,
    removeDownload,
    clearAllDownloads,
  };
};
