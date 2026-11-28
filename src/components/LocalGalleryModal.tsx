import React, { useEffect, useState, useCallback, useMemo, useRef } from 'react';
import { Media, MediaAlbum, MediaAsset } from '@capacitor-community/media';
import {
  X,
  ZoomIn,
  Check,
  RefreshCw,
  FolderOpen,
  Image as ImageIcon,
  ArrowUpDown,
  GripVertical,
  ChevronDown,
  ChevronUp,
  ArrowUp,
  ArrowDown,
  Eye,
  EyeOff,
} from 'lucide-react';
import { getThumbnailSrc, loadAndCompressMediaAsset } from '../utils/mediaLoader';
import { useBackHandler } from '../hooks/useAndroidBackButton';

export const LAST_ALBUM_STORAGE_KEY = 'docutek_last_album_identifier';
const CACHED_ALBUMS_SESSION_KEY = 'docutek_cached_albums_v1';
const CUSTOM_ALBUM_ORDER_KEY = 'docutek_custom_album_order_v1';
const ALBUM_SORT_MODE_KEY = 'docutek_album_sort_mode_v1';
const PHOTO_SORT_ORDER_KEY = 'docutek_photo_sort_order_v1';
const ALL_ALBUMS_ID = '__ALL__';
const PAGE_SIZE = 30;

type PhotoSortOrder = 'desc' | 'asc';
type AlbumSortMode = 'custom' | 'az' | 'za';

interface LocalGalleryModalProps {
  isOpen: boolean;
  usedMediaIds?: string[];
  onSelectPhoto: (compressedDataUrl: string, sourceMediaId?: string) => void;
  onFallbackFilePicker: () => void;
  onClose: () => void;
}

function readCachedAlbumsFromSession(): MediaAlbum[] {
  try {
    const raw = sessionStorage.getItem(CACHED_ALBUMS_SESSION_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as MediaAlbum[]) : [];
  } catch {
    return [];
  }
}

function readCustomAlbumOrder(): string[] {
  try {
    const raw = localStorage.getItem(CUSTOM_ALBUM_ORDER_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.filter((x): x is string => typeof x === 'string') : [];
  } catch {
    return [];
  }
}

function readInitialAlbumSortMode(): AlbumSortMode {
  try {
    const v = localStorage.getItem(ALBUM_SORT_MODE_KEY);
    if (v === 'az' || v === 'za' || v === 'custom') return v;
  } catch {
    // ignore
  }
  return 'custom';
}

function readInitialPhotoSortOrder(): PhotoSortOrder {
  try {
    const v = localStorage.getItem(PHOTO_SORT_ORDER_KEY);
    if (v === 'asc' || v === 'desc') return v;
  } catch {
    // ignore
  }
  return 'desc';
}

export const LocalGalleryModal: React.FC<LocalGalleryModalProps> = ({
  isOpen,
  usedMediaIds = [],
  onSelectPhoto,
  onFallbackFilePicker,
  onClose,
}) => {
  const [rawAlbums, setRawAlbums] = useState<MediaAlbum[]>(() => readCachedAlbumsFromSession());
  const [selectedAlbumId, setSelectedAlbumId] = useState<string>(() => {
    try {
      return localStorage.getItem(LAST_ALBUM_STORAGE_KEY) || ALL_ALBUMS_ID;
    } catch {
      return ALL_ALBUMS_ID;
    }
  });

  // Sort & Drag states
  const [photoSortOrder, setPhotoSortOrder] = useState<PhotoSortOrder>(readInitialPhotoSortOrder);
  const [albumSortMode, setAlbumSortMode] = useState<AlbumSortMode>(readInitialAlbumSortMode);
  const [customAlbumOrder, setCustomAlbumOrder] = useState<string[]>(readCustomAlbumOrder);
  const [isFolderDrawerOpen, setIsFolderDrawerOpen] = useState(false);
  const [drawerHeight, setDrawerHeight] = useState<number>(240);
  const [draggingAlbumId, setDraggingAlbumId] = useState<string | null>(null);

  // Already-inserted filter state (defaults to true every time gallery opens)
  const [hideUsedPhotos, setHideUsedPhotos] = useState(true);

  // Media fetch states
  const [rawPhotos, setRawPhotos] = useState<MediaAsset[]>([]);
  const [hasMore, setHasMore] = useState(false);
  const [isLoadingAlbums, setIsLoadingAlbums] = useState(false);
  const [isLoadingPhotos, setIsLoadingPhotos] = useState(false);
  const [isLoadingMore, setIsLoadingMore] = useState(false);
  const [isSelectingPhoto, setIsSelectingPhoto] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [previewAsset, setPreviewAsset] = useState<MediaAsset | null>(null);

  const rawOffsetRef = useRef<number>(0);
  const drawerDragRef = useRef<{ startY: number; startHeight: number; wasOpen: boolean } | null>(null);
  const activeLoadIdRef = useRef<number>(0);

  const usedIdSet = useMemo(() => new Set(usedMediaIds), [usedMediaIds]);

  const sortAlbumsPriority = useCallback((albumsList: MediaAlbum[]): MediaAlbum[] => {
    const priorityOrder = [
      'timemark',
      'timestamp',
      'camera',
      'dcim',
      'whatsapp',
      'screenshots',
      'pictures',
      'download',
    ];
    const seen = new Set<string>();
    const unique = albumsList.filter((alb) => {
      if (!alb.identifier || seen.has(alb.identifier)) return false;
      seen.add(alb.identifier);
      return true;
    });

    return unique.sort((a, b) => {
      const aName = (a.name || '').toLowerCase();
      const bName = (b.name || '').toLowerCase();
      const aIdx = priorityOrder.findIndex((p) => aName.includes(p));
      const bIdx = priorityOrder.findIndex((p) => bName.includes(p));
      if (aIdx !== -1 && bIdx !== -1) return aIdx - bIdx;
      if (aIdx !== -1) return -1;
      if (bIdx !== -1) return 1;
      return aName.localeCompare(bName);
    });
  }, []);

  const orderedAlbums = useMemo(() => {
    const base = [...rawAlbums];
    if (albumSortMode === 'az') {
      return base.sort((a, b) => (a.name || '').localeCompare(b.name || ''));
    }
    if (albumSortMode === 'za') {
      return base.sort((a, b) => (b.name || '').localeCompare(a.name || ''));
    }

    // 'custom': respect user-dragged customAlbumOrder first, then priority order
    if (customAlbumOrder.length === 0) return base;
    const rankMap = new Map<string, number>();
    customAlbumOrder.forEach((id, idx) => rankMap.set(id, idx));

    return base.sort((a, b) => {
      const aRank = rankMap.get(a.identifier);
      const bRank = rankMap.get(b.identifier);
      if (aRank !== undefined && bRank !== undefined) return aRank - bRank;
      if (aRank !== undefined) return -1;
      if (bRank !== undefined) return 1;
      return 0;
    });
  }, [rawAlbums, albumSortMode, customAlbumOrder]);

  const saveCustomOrder = useCallback((ids: string[]) => {
    setCustomAlbumOrder(ids);
    setAlbumSortMode('custom');
    try {
      localStorage.setItem(CUSTOM_ALBUM_ORDER_KEY, JSON.stringify(ids));
      localStorage.setItem(ALBUM_SORT_MODE_KEY, 'custom');
    } catch {
      // ignore
    }
  }, []);

  const moveAlbumStep = useCallback(
    (albumId: string, direction: -1 | 1) => {
      const currentIds = orderedAlbums.map((a) => a.identifier);
      const idx = currentIds.indexOf(albumId);
      if (idx === -1) return;
      const targetIdx = idx + direction;
      if (targetIdx < 0 || targetIdx >= currentIds.length) return;
      const next = [...currentIds];
      const [item] = next.splice(idx, 1);
      next.splice(targetIdx, 0, item);
      saveCustomOrder(next);
    },
    [orderedAlbums, saveCustomOrder]
  );

  const reorderAlbumToIndex = useCallback(
    (dragId: string, targetIdx: number) => {
      const currentIds = orderedAlbums.map((a) => a.identifier);
      const fromIdx = currentIds.indexOf(dragId);
      if (fromIdx === -1 || fromIdx === targetIdx) return;
      const next = [...currentIds];
      const [item] = next.splice(fromIdx, 1);
      next.splice(targetIdx, 0, item);
      saveCustomOrder(next);
    },
    [orderedAlbums, saveCustomOrder]
  );

  const loadAlbums = useCallback(
    async (forceRefresh: boolean = false) => {
      const cached = readCachedAlbumsFromSession();
      if (!forceRefresh && cached.length > 0) {
        setRawAlbums(cached);
        return;
      }

      setIsLoadingAlbums(true);
      setErrorMessage(null);
      try {
        const res = await Media.getAlbums();
        const sorted = sortAlbumsPriority(res.albums || []);
        setRawAlbums(sorted);
        try {
          sessionStorage.setItem(CACHED_ALBUMS_SESSION_KEY, JSON.stringify(sorted));
        } catch {
          // Ignore sessionStorage quota issues
        }

        setSelectedAlbumId((prev) => {
          if (prev === ALL_ALBUMS_ID) return ALL_ALBUMS_ID;
          const stillExists = sorted.some((a) => a.identifier === prev);
          return stillExists ? prev : ALL_ALBUMS_ID;
        });
      } catch (err) {
        console.error('Error loading local albums:', err);
        if (cached.length === 0) {
          setErrorMessage('Izin akses foto diperlukan untuk menampilkan folder galeri lokal.');
        }
      } finally {
        setIsLoadingAlbums(false);
      }
    },
    [sortAlbumsPriority]
  );

  const fetchMediasBatch = useCallback(
    async (albumId: string, offset: number, sortOrder: PhotoSortOrder) => {
      const options = {
        quantity: PAGE_SIZE,
        offset,
        thumbnailWidth: 250,
        thumbnailHeight: 250,
        thumbnailQuality: 60,
        types: 'photos' as const,
        ...(albumId !== ALL_ALBUMS_ID ? { albumIdentifier: albumId } : {}),
        sort: [{ key: 'creationDate' as const, ascending: sortOrder === 'asc' }],
      };

      const res = await Media.getMedias(
        options as Parameters<typeof Media.getMedias>[0]
      );
      return res.medias || [];
    },
    []
  );

  const loadInitialMedias = useCallback(
    async (albumId: string, sortOrder: PhotoSortOrder) => {
      const requestId = ++activeLoadIdRef.current;
      setIsLoadingPhotos(true);
      setErrorMessage(null);
      setRawPhotos([]);
      setHasMore(false);
      rawOffsetRef.current = 0;

      try {
        let collected: MediaAsset[] = [];
        let seenIds = new Set<string>();
        let offset = 0;
        let serverHasMore = true;
        let visibleCount = 0;

        // Fetch up to 5 batches if top photos are already inserted in the report
        for (let attempt = 0; attempt < 5 && serverHasMore && visibleCount < PAGE_SIZE; attempt++) {
          const batch = await fetchMediasBatch(albumId, offset, sortOrder);
          if (requestId !== activeLoadIdRef.current) return;

          offset += batch.length;
          serverHasMore = batch.length >= PAGE_SIZE;

          for (const item of batch) {
            if (item.identifier && !seenIds.has(item.identifier)) {
              seenIds.add(item.identifier);
              collected.push(item);
              if (!usedIdSet.has(item.identifier)) {
                visibleCount++;
              }
            }
          }
        }

        if (requestId !== activeLoadIdRef.current) return;
        rawOffsetRef.current = offset;
        setRawPhotos(collected);
        setHasMore(serverHasMore);
      } catch (err) {
        if (requestId !== activeLoadIdRef.current) return;
        console.error('Error loading local medias:', err);
        setErrorMessage('Gagal memuat foto dari folder ini.');
        setRawPhotos([]);
      } finally {
        if (requestId === activeLoadIdRef.current) {
          setIsLoadingPhotos(false);
        }
      }
    },
    [fetchMediasBatch, usedIdSet]
  );

  const handleLoadMore = async () => {
    if (isLoadingMore || !hasMore) return;
    const requestId = activeLoadIdRef.current;
    setIsLoadingMore(true);

    try {
      let offset = rawOffsetRef.current;
      let serverHasMore: boolean = hasMore;
      const seen = new Set(rawPhotos.map((p) => p.identifier));
      const appended: MediaAsset[] = [];
      let newVisibleCount = 0;

      for (let attempt = 0; attempt < 4 && serverHasMore && newVisibleCount < PAGE_SIZE; attempt++) {
        const nextBatch = await fetchMediasBatch(selectedAlbumId, offset, photoSortOrder);
        if (requestId !== activeLoadIdRef.current) return;

        offset += nextBatch.length;
        serverHasMore = nextBatch.length >= PAGE_SIZE;

        for (const item of nextBatch) {
          if (item.identifier && !seen.has(item.identifier)) {
            seen.add(item.identifier);
            appended.push(item);
            if (!hideUsedPhotos || !usedIdSet.has(item.identifier)) {
              newVisibleCount++;
            }
          }
        }
      }

      if (requestId !== activeLoadIdRef.current) return;
      rawOffsetRef.current = offset;
      setRawPhotos((prev) => [...prev, ...appended]);
      setHasMore(serverHasMore);
    } catch (err) {
      console.error('Error loading more medias:', err);
    } finally {
      setIsLoadingMore(false);
    }
  };

  useBackHandler(isOpen, onClose, 60);
  useBackHandler(isOpen && isFolderDrawerOpen, () => setIsFolderDrawerOpen(false), 65);
  useBackHandler(isOpen && Boolean(previewAsset), () => setPreviewAsset(null), 70);

  useEffect(() => {
    if (!isOpen) {
      setPreviewAsset(null);
      setIsFolderDrawerOpen(false);
      setRawPhotos([]);
      setHasMore(false);
      rawOffsetRef.current = 0;
      return;
    }
    setPreviewAsset(null);
    setHideUsedPhotos(true);
    const savedAlbum = (() => {
      try {
        return localStorage.getItem(LAST_ALBUM_STORAGE_KEY) || ALL_ALBUMS_ID;
      } catch {
        return ALL_ALBUMS_ID;
      }
    })();
    setSelectedAlbumId(savedAlbum);
    void loadAlbums(false);
  }, [isOpen, loadAlbums]);

  useEffect(() => {
    if (!isOpen) return;
    void loadInitialMedias(selectedAlbumId, photoSortOrder);
    // Intentionally omit usedIdSet so selecting a photo doesn't wipe the list mid-render;
    // visibility reacts immediately via visiblePhotos useMemo, and next open refreshes cleanly.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isOpen, selectedAlbumId, photoSortOrder]);

  const visiblePhotos = useMemo(() => {
    if (!hideUsedPhotos) return rawPhotos;
    return rawPhotos.filter((asset) => !asset.identifier || !usedIdSet.has(asset.identifier));
  }, [rawPhotos, hideUsedPhotos, usedIdSet]);

  const hiddenUsedCount = useMemo(() => {
    return rawPhotos.filter((asset) => asset.identifier && usedIdSet.has(asset.identifier)).length;
  }, [rawPhotos, usedIdSet]);

  const handleSelectAlbum = (albumId: string) => {
    setSelectedAlbumId(albumId);
    setIsFolderDrawerOpen(false);
    try {
      localStorage.setItem(LAST_ALBUM_STORAGE_KEY, albumId);
    } catch {
      // Ignore storage errors
    }
  };

  const handleTogglePhotoSort = () => {
    const next: PhotoSortOrder = photoSortOrder === 'desc' ? 'asc' : 'desc';
    setPhotoSortOrder(next);
    try {
      localStorage.setItem(PHOTO_SORT_ORDER_KEY, next);
    } catch {
      // ignore
    }
  };

  const handleSetAlbumSortMode = (mode: AlbumSortMode) => {
    setAlbumSortMode(mode);
    try {
      localStorage.setItem(ALBUM_SORT_MODE_KEY, mode);
    } catch {
      // ignore
    }
  };

  // Drag handle atas-bawah to open/resize vertical folder drawer
  const handleDrawerGripPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    e.currentTarget.setPointerCapture(e.pointerId);
    drawerDragRef.current = {
      startY: e.clientY,
      startHeight: isFolderDrawerOpen ? drawerHeight : 0,
      wasOpen: isFolderDrawerOpen,
    };
  };

  const handleDrawerGripPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!drawerDragRef.current) return;
    const deltaY = e.clientY - drawerDragRef.current.startY;
    const nextHeight = drawerDragRef.current.startHeight + deltaY;
    if (nextHeight > 45) {
      if (!isFolderDrawerOpen) setIsFolderDrawerOpen(true);
      setDrawerHeight(Math.max(150, Math.min(380, nextHeight)));
    } else if (nextHeight <= 45 && drawerDragRef.current.wasOpen) {
      setIsFolderDrawerOpen(false);
    }
  };

  const handleDrawerGripPointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!drawerDragRef.current) return;
    const deltaY = Math.abs(e.clientY - drawerDragRef.current.startY);
    if (deltaY < 6) {
      // Simple tap toggles vertical folder drawer
      setIsFolderDrawerOpen((prev) => !prev);
      if (!isFolderDrawerOpen && drawerHeight < 180) {
        setDrawerHeight(240);
      }
    }
    drawerDragRef.current = null;
  };

  // Drag handle atas-bawah to reorder folders vertically
  const handleAlbumRowDragPointerDown = (
    e: React.PointerEvent<HTMLButtonElement>,
    albumId: string
  ) => {
    e.stopPropagation();
    e.currentTarget.setPointerCapture(e.pointerId);
    setDraggingAlbumId(albumId);
  };

  const handleAlbumRowDragPointerMove = (e: React.PointerEvent<HTMLButtonElement>) => {
    if (!draggingAlbumId) return;
    const el = document.elementFromPoint(e.clientX, e.clientY);
    const rowEl = el?.closest('[data-album-row-index]') as HTMLElement | null;
    if (!rowEl) return;
    const idxAttr = rowEl.getAttribute('data-album-row-index');
    if (idxAttr === null) return;
    const targetIdx = Number(idxAttr);
    if (!Number.isNaN(targetIdx)) {
      reorderAlbumToIndex(draggingAlbumId, targetIdx);
    }
  };

  const handleAlbumRowDragPointerUp = () => {
    setDraggingAlbumId(null);
  };

  const handleConfirmAsset = async (asset: MediaAsset) => {
    try {
      setIsSelectingPhoto(true);
      const compressed = await loadAndCompressMediaAsset(asset);
      onSelectPhoto(compressed, asset.identifier);
      setPreviewAsset(null);
      onClose();
    } catch (err) {
      console.error('Error selecting media asset:', err);
      setErrorMessage('Gagal memproses foto yang dipilih. Coba pilih foto lain.');
    } finally {
      setIsSelectingPhoto(false);
    }
  };

  const selectedAlbumName =
    selectedAlbumId === ALL_ALBUMS_ID
      ? 'Semua'
      : orderedAlbums.find((a) => a.identifier === selectedAlbumId)?.name || 'Folder';

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 bg-black/80 backdrop-blur-xs flex flex-col sm:items-center sm:justify-center sm:p-4"
      onClick={onClose}
    >
      <div
        className="w-full h-full sm:h-[85vh] sm:max-w-lg bg-white border-0 sm:border-2 sm:border-black flex flex-col overflow-hidden shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Modal Header */}
        <div className="bg-[#166534] text-white px-3 py-2.5 flex items-center justify-between border-b border-[#14532D] shrink-0 gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <FolderOpen className="w-4 h-4 text-[#FACC15] shrink-0" />
            <span className="font-bold text-sm truncate">Pilih Foto</span>
          </div>
          <div className="flex items-center gap-1.5 shrink-0">
            {/* Tombol Sort Foto (Terbaru ↓ / Terlama ↑) */}
            <button
              type="button"
              onClick={handleTogglePhotoSort}
              className="px-2 py-1 bg-[#14532D] hover:bg-[#0B3B1E] text-[#FACC15] border border-white/25 text-[11px] font-bold flex items-center gap-1"
              title="Urutkan foto: Terbaru ke Terlama atau Terlama ke Terbaru"
            >
              <ArrowUpDown className="w-3 h-3 shrink-0" />
              <span>{photoSortOrder === 'desc' ? 'Terbaru ↓' : 'Terlama ↑'}</span>
            </button>

            <button
              type="button"
              onClick={() => {
                void loadAlbums(true);
                void loadInitialMedias(selectedAlbumId, photoSortOrder);
              }}
              className="p-1.5 bg-[#14532D] hover:bg-[#0B3B1E] text-white border border-white/25"
              title="Muat ulang daftar folder & foto"
            >
              <RefreshCw
                className={`w-3.5 h-3.5 ${
                  isLoadingAlbums || isLoadingPhotos ? 'animate-spin' : ''
                }`}
              />
            </button>
            <button
              type="button"
              onClick={onClose}
              className="px-2 py-1 bg-[#14532D] hover:bg-[#0B3B1E] text-white border border-white/25 text-xs font-bold flex items-center gap-1"
            >
              <X className="w-3.5 h-3.5" />
              <span>Tutup</span>
            </button>
          </div>
        </div>

        {/* Horizontal Scrollable Album Tabs (Geser Kanan-Kiri) + Tombol Buka Daftar Vertikal */}
        <div className="bg-slate-100 border-b border-slate-300 shrink-0">
          <div className="flex items-center gap-1.5 px-2 pt-2 pb-1.5">
            <div className="flex-1 overflow-x-auto min-w-0">
              <div className="flex items-center gap-1.5 min-w-max">
                <button
                  type="button"
                  onClick={() => handleSelectAlbum(ALL_ALBUMS_ID)}
                  className={`px-3 py-1.5 text-xs font-bold border transition whitespace-nowrap ${
                    selectedAlbumId === ALL_ALBUMS_ID
                      ? 'bg-[#166534] text-white border-[#14532D]'
                      : 'bg-white text-slate-700 border-slate-300 hover:bg-green-50'
                  }`}
                >
                  Semua
                </button>

                {orderedAlbums.map((album) => {
                  const isSelected = selectedAlbumId === album.identifier;
                  return (
                    <button
                      key={album.identifier}
                      type="button"
                      onClick={() => handleSelectAlbum(album.identifier)}
                      className={`px-3 py-1.5 text-xs font-bold border transition whitespace-nowrap ${
                        isSelected
                          ? 'bg-[#166534] text-white border-[#14532D]'
                          : 'bg-white text-slate-700 border-slate-300 hover:bg-green-50'
                      }`}
                    >
                      {album.name || 'Folder'}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Tombol Sort & Buka Daftar Folder Vertikal (Atas-Bawah) */}
            <button
              type="button"
              onClick={() => setIsFolderDrawerOpen((prev) => !prev)}
              className={`shrink-0 px-2 py-1.5 text-[11px] font-bold border flex items-center gap-1 transition ${
                isFolderDrawerOpen
                  ? 'bg-[#14532D] text-[#FACC15] border-[#052E16]'
                  : 'bg-white text-[#052E16] border-[#14532D] hover:bg-green-50'
              }`}
              title="Buka daftar folder vertikal (geser & urutkan atas-bawah)"
            >
              <ArrowUpDown className="w-3 h-3 shrink-0" />
              <span>Folder</span>
              {isFolderDrawerOpen ? (
                <ChevronUp className="w-3.5 h-3.5 shrink-0" />
              ) : (
                <ChevronDown className="w-3.5 h-3.5 shrink-0" />
              )}
            </button>
          </div>

          {/* Expanded Vertical Folder Panel (Scroll & Drag Atas-Bawah) */}
          {isFolderDrawerOpen && (
            <div className="border-t border-slate-300 bg-white flex flex-col">
              {/* Sub-header: Sort Mode Folder */}
              <div className="px-2.5 py-1.5 bg-green-50/70 border-b border-slate-200 flex flex-wrap items-center justify-between gap-1.5">
                <span className="text-[10px] font-bold text-[#052E16]">
                  Daftar Folder (Tahan ⋮⋮ lalu geser atas-bawah):
                </span>
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => handleSetAlbumSortMode('custom')}
                    className={`px-1.5 py-0.5 text-[10px] font-bold border ${
                      albumSortMode === 'custom'
                        ? 'bg-[#166534] text-white border-[#14532D]'
                        : 'bg-white text-slate-700 border-slate-300'
                    }`}
                  >
                    Kustom
                  </button>
                  <button
                    type="button"
                    onClick={() => handleSetAlbumSortMode('az')}
                    className={`px-1.5 py-0.5 text-[10px] font-bold border ${
                      albumSortMode === 'az'
                        ? 'bg-[#166534] text-white border-[#14532D]'
                        : 'bg-white text-slate-700 border-slate-300'
                    }`}
                  >
                    A–Z ↓
                  </button>
                  <button
                    type="button"
                    onClick={() => handleSetAlbumSortMode('za')}
                    className={`px-1.5 py-0.5 text-[10px] font-bold border ${
                      albumSortMode === 'za'
                        ? 'bg-[#166534] text-white border-[#14532D]'
                        : 'bg-white text-slate-700 border-slate-300'
                    }`}
                  >
                    Z–A ↑
                  </button>
                </div>
              </div>

              {/* Scrollable Vertical Folder List */}
              <div
                style={{ maxHeight: `${drawerHeight}px` }}
                className="overflow-y-auto divide-y divide-slate-200"
              >
                <button
                  type="button"
                  onClick={() => handleSelectAlbum(ALL_ALBUMS_ID)}
                  className={`w-full px-3 py-2 text-left text-xs font-bold flex items-center justify-between ${
                    selectedAlbumId === ALL_ALBUMS_ID
                      ? 'bg-[#166534] text-white'
                      : 'bg-white text-slate-800 hover:bg-green-50'
                  }`}
                >
                  <span>Semua Folder</span>
                  {selectedAlbumId === ALL_ALBUMS_ID && <Check className="w-3.5 h-3.5 text-[#FACC15]" />}
                </button>

                {orderedAlbums.map((album, idx) => {
                  const isSelected = selectedAlbumId === album.identifier;
                  const isDragging = draggingAlbumId === album.identifier;
                  return (
                    <div
                      key={album.identifier}
                      data-album-row-index={idx}
                      className={`flex items-center gap-1 pr-1.5 transition ${
                        isDragging
                          ? 'bg-yellow-100 ring-1 ring-[#166534]'
                          : isSelected
                          ? 'bg-[#166534] text-white'
                          : 'bg-white text-slate-800 hover:bg-green-50'
                      }`}
                    >
                      {/* Drag Handle Atas-Bawah */}
                      <button
                        type="button"
                        onPointerDown={(e) => handleAlbumRowDragPointerDown(e, album.identifier)}
                        onPointerMove={handleAlbumRowDragPointerMove}
                        onPointerUp={handleAlbumRowDragPointerUp}
                        onPointerCancel={handleAlbumRowDragPointerUp}
                        title="Tahan dan geser atas-bawah untuk urutkan folder"
                        className={`touch-none px-2 py-2 cursor-grab active:cursor-grabbing shrink-0 ${
                          isSelected ? 'text-[#FACC15]' : 'text-slate-400 hover:text-[#14532D]'
                        }`}
                      >
                        <GripVertical className="w-4 h-4" />
                      </button>

                      {/* Pilih Folder */}
                      <button
                        type="button"
                        onClick={() => handleSelectAlbum(album.identifier)}
                        className="flex-1 min-w-0 py-2 text-left text-xs font-bold truncate flex items-center justify-between gap-2"
                      >
                        <span className="truncate">{album.name || 'Folder'}</span>
                        {isSelected && <Check className="w-3.5 h-3.5 text-[#FACC15] shrink-0" />}
                      </button>

                      {/* Tombol Naik / Turun Cepat */}
                      <div className="flex items-center gap-0.5 shrink-0">
                        <button
                          type="button"
                          disabled={idx === 0}
                          onClick={(e) => {
                            e.stopPropagation();
                            moveAlbumStep(album.identifier, -1);
                          }}
                          title="Geser folder ke atas"
                          className={`p-1 border disabled:opacity-30 ${
                            isSelected
                              ? 'border-white/30 text-white hover:bg-[#14532D]'
                              : 'border-slate-300 text-slate-600 hover:bg-slate-100'
                          }`}
                        >
                          <ArrowUp className="w-3 h-3" />
                        </button>
                        <button
                          type="button"
                          disabled={idx === orderedAlbums.length - 1}
                          onClick={(e) => {
                            e.stopPropagation();
                            moveAlbumStep(album.identifier, 1);
                          }}
                          title="Geser folder ke bawah"
                          className={`p-1 border disabled:opacity-30 ${
                            isSelected
                              ? 'border-white/30 text-white hover:bg-[#14532D]'
                              : 'border-slate-300 text-slate-600 hover:bg-slate-100'
                          }`}
                        >
                          <ArrowDown className="w-3 h-3" />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* Tactile Drag Handle Bar Atas-Bawah untuk tarik/buka daftar folder */}
          <div
            onPointerDown={handleDrawerGripPointerDown}
            onPointerMove={handleDrawerGripPointerMove}
            onPointerUp={handleDrawerGripPointerUp}
            onPointerCancel={handleDrawerGripPointerUp}
            className="touch-none select-none w-full py-1 bg-slate-200/80 hover:bg-slate-200 border-t border-slate-300 flex items-center justify-center gap-1.5 cursor-ns-resize text-[10px] font-semibold text-slate-600"
            title="Tarik ke bawah/atas atau ketuk untuk lihat & urutkan daftar folder vertikal"
          >
            <span className="w-8 h-1 rounded-full bg-slate-400" />
            <span>
              {isFolderDrawerOpen
                ? 'Tarik ke atas untuk tutup folder'
                : `Folder: ${selectedAlbumName} (Tarik/ketuk untuk daftar atas-bawah)`}
            </span>
          </div>
        </div>

        {/* Info Strip: Foto yang sudah diinsert disembunyikan sementara */}
        {hiddenUsedCount > 0 && (
          <div className="bg-green-50 border-b border-[#14532D]/25 px-3 py-1.5 flex items-center justify-between gap-2 text-[11px] shrink-0">
            <div className="flex items-center gap-1.5 text-[#052E16] font-semibold min-w-0">
              {hideUsedPhotos ? (
                <EyeOff className="w-3.5 h-3.5 text-[#14532D] shrink-0" />
              ) : (
                <Eye className="w-3.5 h-3.5 text-[#14532D] shrink-0" />
              )}
              <span className="truncate">
                {hideUsedPhotos
                  ? `${hiddenUsedCount} foto sudah diinsert (disembunyikan sementara)`
                  : `Menampilkan semua foto (${hiddenUsedCount} sudah diinsert)`}
              </span>
            </div>
            <button
              type="button"
              onClick={() => setHideUsedPhotos((prev) => !prev)}
              className="shrink-0 px-2 py-0.5 bg-white hover:bg-green-100 text-[#052E16] border border-[#14532D] font-bold text-[10px]"
            >
              {hideUsedPhotos ? 'Tampilkan' : 'Sembunyikan'}
            </button>
          </div>
        )}

        {/* Body: 3-Column Photo Grid */}
        <div className="flex-1 overflow-y-auto p-2 bg-slate-50 relative">
          {isSelectingPhoto && (
            <div className="absolute inset-0 z-20 bg-white/80 flex flex-col items-center justify-center gap-2">
              <div className="w-6 h-6 border-2 border-slate-900 border-t-transparent rounded-full animate-spin" />
              <span className="text-xs font-bold text-slate-800">
                Memasukkan foto ke kotak...
              </span>
            </div>
          )}

          {errorMessage ? (
            <div className="h-full flex flex-col items-center justify-center text-center p-4 space-y-3">
              <ImageIcon className="w-10 h-10 text-slate-400" />
              <p className="text-xs text-slate-700 font-medium max-w-xs">{errorMessage}</p>
              <div className="flex flex-wrap items-center justify-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    void loadAlbums(true);
                    void loadInitialMedias(selectedAlbumId, photoSortOrder);
                  }}
                  className="px-3 py-1.5 bg-slate-900 text-white text-xs font-bold border border-black"
                >
                  Coba Lagi
                </button>
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onFallbackFilePicker();
                  }}
                  className="px-3 py-1.5 bg-white text-slate-800 text-xs font-semibold border border-slate-400"
                >
                  Buka Pemilih File HP
                </button>
              </div>
            </div>
          ) : isLoadingPhotos && rawPhotos.length === 0 ? (
            <div className="h-full flex flex-col items-center justify-center gap-2 py-12">
              <div className="w-6 h-6 border-2 border-slate-900 border-t-transparent rounded-full animate-spin" />
              <span className="text-xs text-slate-600 font-medium">Memuat foto terbaru...</span>
            </div>
          ) : visiblePhotos.length === 0 ? (
            <div className="h-full flex flex-col items-center justify-center text-center p-6 space-y-2.5">
              <ImageIcon className="w-9 h-9 text-slate-400" />
              <p className="text-xs text-slate-700 font-medium max-w-xs">
                {rawPhotos.length > 0 && hideUsedPhotos
                  ? 'Semua foto yang dimuat di folder ini sudah masuk ke laporan.'
                  : 'Belum ada foto di folder ini.'}
              </p>
              <div className="flex flex-wrap items-center justify-center gap-2">
                {rawPhotos.length > 0 && hideUsedPhotos && (
                  <button
                    type="button"
                    onClick={() => setHideUsedPhotos(false)}
                    className="px-3 py-1.5 bg-[#166534] text-white text-xs font-bold border border-[#14532D]"
                  >
                    Tampilkan Foto Terpakai
                  </button>
                )}
                {hasMore && (
                  <button
                    type="button"
                    disabled={isLoadingMore}
                    onClick={() => void handleLoadMore()}
                    className="px-3 py-1.5 bg-white text-slate-900 text-xs font-bold border border-slate-400"
                  >
                    {isLoadingMore ? 'Memuat...' : 'Muat Foto Lainnya'}
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onFallbackFilePicker();
                  }}
                  className="px-3 py-1.5 bg-slate-800 text-white text-xs font-semibold border border-black"
                >
                  Cari Lewat File Manager
                </button>
              </div>
            </div>
          ) : (
            <div className="space-y-2.5">
              <div className="grid grid-cols-3 gap-1.5 sm:gap-2">
                {visiblePhotos.map((asset) => {
                  const thumbSrc = getThumbnailSrc(asset);
                  const isAlreadyUsed = Boolean(asset.identifier && usedIdSet.has(asset.identifier));
                  return (
                    <div
                      key={asset.identifier}
                      onClick={() => void handleConfirmAsset(asset)}
                      className={`relative aspect-square bg-slate-200 border overflow-hidden cursor-pointer group active:scale-98 transition ${
                        isAlreadyUsed ? 'border-[#166534] opacity-75' : 'border-slate-300'
                      }`}
                    >
                      {thumbSrc ? (
                        <img
                          src={thumbSrc}
                          alt="Foto lokal"
                          className="w-full h-full object-cover"
                          loading="lazy"
                        />
                      ) : (
                        <div className="w-full h-full flex items-center justify-center text-slate-400">
                          <ImageIcon className="w-5 h-5" />
                        </div>
                      )}

                      {isAlreadyUsed && (
                        <div className="absolute bottom-1 left-1 bg-[#166534]/90 text-[#FACC15] px-1 py-0.5 text-[9px] font-bold border border-white/40">
                          Sudah Diinsert
                        </div>
                      )}

                      {/* Tombol Preview / Perbesar kecil di pojok kanan atas */}
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          setPreviewAsset(asset);
                        }}
                        title="Perbesar / Preview foto"
                        className="absolute top-1 right-1 w-6 h-6 bg-black/75 hover:bg-black text-white flex items-center justify-center border border-white/40 shadow-sm"
                      >
                        <ZoomIn className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  );
                })}
              </div>

              {hasMore && (
                <button
                  type="button"
                  disabled={isLoadingMore}
                  onClick={() => void handleLoadMore()}
                  className="w-full py-2 bg-white hover:bg-slate-100 disabled:opacity-50 text-slate-900 font-bold text-xs border border-slate-400 flex items-center justify-center gap-1.5"
                >
                  {isLoadingMore ? (
                    <>
                      <div className="w-3.5 h-3.5 border-2 border-slate-900 border-t-transparent rounded-full animate-spin" />
                      <span>Memuat foto lainnya...</span>
                    </>
                  ) : (
                    <span>Muat Lebih Banyak</span>
                  )}
                </button>
              )}
            </div>
          )}
        </div>

        {/* Footer Info & Alternative File Picker */}
        <div className="bg-white border-t border-slate-300 px-3 py-2 flex items-center justify-between gap-2 text-[11px] text-slate-600 shrink-0">
          <span className="truncate">
            Ketuk foto untuk memilih &bull; Kaca pembesar untuk preview
          </span>
          <button
            type="button"
            onClick={() => {
              onClose();
              onFallbackFilePicker();
            }}
            className="shrink-0 font-bold text-slate-800 hover:text-black underline"
          >
            File Lain
          </button>
        </div>
      </div>

      {/* Fullscreen Preview Overlay Before Picking */}
      {previewAsset && (
        <div
          className="fixed inset-0 z-[60] bg-black flex flex-col justify-between p-3"
          onClick={(e) => {
            e.stopPropagation();
            setPreviewAsset(null);
          }}
        >
          <div className="flex items-center justify-between text-white pb-2 border-b border-slate-800">
            <span className="font-bold text-xs">Pratinjau Foto Penuh</span>
            <button
              type="button"
              onClick={() => setPreviewAsset(null)}
              className="bg-slate-800 px-3 py-1 text-xs font-bold border border-slate-700"
            >
              Kembali
            </button>
          </div>

          <div
            className="flex-1 flex items-center justify-center overflow-hidden py-2"
            onClick={(e) => e.stopPropagation()}
          >
            <img
              src={
                previewAsset.identifier
                  ? getThumbnailSrc({ ...previewAsset, data: '' }) || getThumbnailSrc(previewAsset)
                  : getThumbnailSrc(previewAsset)
              }
              onError={(e) => {
                const fallback = getThumbnailSrc(previewAsset);
                if (fallback && e.currentTarget.src !== fallback) {
                  e.currentTarget.src = fallback;
                }
              }}
              alt="Preview penuh"
              className="max-h-full max-w-full object-contain"
            />
          </div>

          <div
            className="grid grid-cols-2 gap-2 pt-2 border-t border-slate-800"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              onClick={() => setPreviewAsset(null)}
              className="py-2.5 bg-slate-800 hover:bg-slate-700 text-white text-xs font-bold border border-slate-600"
            >
              Batal
            </button>
            <button
              type="button"
              disabled={isSelectingPhoto}
              onClick={() => void handleConfirmAsset(previewAsset)}
              className="py-2.5 bg-[#FACC15] hover:bg-yellow-300 text-slate-950 text-xs font-black border border-[#14532D] flex items-center justify-center gap-1.5"
            >
              <Check className="w-4 h-4 stroke-[2.5]" />
              <span>Gunakan Foto Ini</span>
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
