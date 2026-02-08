"use client";

import { useMemo } from "react";
import { useMediaStore, MediaFilterType } from "@/stores/mediaStore";
import { MediaItem } from "./MediaItem";
import { MediaUploader } from "./MediaUploader";
import { Search, Film, Music, ImageIcon, X } from "lucide-react";

const filterButtons: { type: MediaFilterType; label: string; icon?: React.ElementType }[] = [
  { type: "all", label: "全て" },
  { type: "video", label: "動画", icon: Film },
  { type: "audio", label: "音声", icon: Music },
  { type: "image", label: "画像", icon: ImageIcon },
];

export function MediaLibrary() {
  const mediaItems = useMediaStore((s) => s.mediaItems);
  const searchQuery = useMediaStore((s) => s.searchQuery);
  const filterType = useMediaStore((s) => s.filterType);
  const setSearchQuery = useMediaStore((s) => s.setSearchQuery);
  const setFilterType = useMediaStore((s) => s.setFilterType);

  const filteredItems = useMemo(() => {
    let items = mediaItems;

    if (filterType !== "all") {
      items = items.filter((m) => m.type === filterType);
    }

    if (searchQuery.trim()) {
      const query = searchQuery.trim().toLowerCase();
      items = items.filter((m) => m.name.toLowerCase().includes(query));
    }

    return items;
  }, [mediaItems, filterType, searchQuery]);

  return (
    <div className="flex flex-col h-full">
      <div className="p-3 border-b border-border">
        <h2 className="text-sm font-semibold mb-2">メディアライブラリ</h2>
        <MediaUploader />

        <div className="relative mt-2">
          <Search className="absolute left-2 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-muted-foreground" />
          <input
            type="text"
            placeholder="検索..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-7 pr-7 py-1.5 text-xs rounded-md border border-border bg-background focus:outline-none focus:ring-1 focus:ring-ring"
          />
          {searchQuery && (
            <button
              onClick={() => setSearchQuery("")}
              className="absolute right-2 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </div>

        <div className="flex gap-1 mt-2">
          {filterButtons.map(({ type, label, icon: Icon }) => (
            <button
              key={type}
              onClick={() => setFilterType(type)}
              className={`flex items-center gap-1 px-2 py-1 text-xs rounded-md border transition-colors ${
                filterType === type
                  ? "border-primary bg-primary/10 text-primary"
                  : "border-border text-muted-foreground hover:text-foreground hover:border-foreground/30"
              }`}
            >
              {Icon && <Icon className="w-3 h-3" />}
              {label}
            </button>
          ))}
        </div>
      </div>
      <div className="flex-1 overflow-y-auto p-3">
        <div className="grid grid-cols-2 gap-2">
          {filteredItems.map((media) => (
            <MediaItem key={media.id} media={media} />
          ))}
        </div>
        {mediaItems.length === 0 && (
          <p className="text-xs text-muted-foreground text-center mt-8">
            メディアをアップロードしてください
          </p>
        )}
        {mediaItems.length > 0 && filteredItems.length === 0 && (
          <p className="text-xs text-muted-foreground text-center mt-8">
            一致するメディアがありません
          </p>
        )}
      </div>
    </div>
  );
}
