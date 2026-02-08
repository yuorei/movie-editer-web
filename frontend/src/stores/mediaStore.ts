import { create } from "zustand";
import { immer } from "zustand/middleware/immer";
import { MediaItem, MediaType } from "@/types/media";

export type MediaFilterType = MediaType | "all";

interface MediaState {
  mediaItems: MediaItem[];
  uploading: boolean;
  searchQuery: string;
  filterType: MediaFilterType;
  setMediaItems: (items: MediaItem[]) => void;
  addMediaItem: (item: MediaItem) => void;
  removeMediaItem: (id: string) => void;
  setUploading: (uploading: boolean) => void;
  setSearchQuery: (query: string) => void;
  setFilterType: (type: MediaFilterType) => void;
}

export const useMediaStore = create<MediaState>()(
  immer((set) => ({
    mediaItems: [],
    uploading: false,
    searchQuery: "",
    filterType: "all",
    setMediaItems: (items) =>
      set((state) => {
        state.mediaItems = items;
      }),
    addMediaItem: (item) =>
      set((state) => {
        state.mediaItems.push(item);
      }),
    removeMediaItem: (id) =>
      set((state) => {
        state.mediaItems = state.mediaItems.filter((m) => m.id !== id);
      }),
    setUploading: (uploading) =>
      set((state) => {
        state.uploading = uploading;
      }),
    setSearchQuery: (query) =>
      set((state) => {
        state.searchQuery = query;
      }),
    setFilterType: (type) =>
      set((state) => {
        state.filterType = type;
      }),
  }))
);
