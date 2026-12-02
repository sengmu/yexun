export interface FootContact {
  /** Normalized horizontal center of this shoe/foot sole [0..1] */
  cx: number;
  /** Normalized horizontal width of this shoe/foot sole [0..1] */
  width: number;
  /** Normalized vertical bottom edge of this shoe/foot sole [0..1] */
  bottomY: number;
}

export interface SpriteMetrics {
  topY: number;
  bottomY: number;
  leftX: number;
  rightX: number;
  footCenterX: number;
  footWidth: number;
  /** Horizontal center-of-mass of upper torso/head (top 8%..42%) for rock-steady idle<->walk alignment */
  torsoCenterX: number;
  /** Individual grounded shoe/foot contact regions detected from opaque sole pixels */
  footContacts: FootContact[];
}

export interface SceneGradeSpec {
  r: number;
  g: number;
  b: number;
  veilColor: [number, number, number];
  veilAlpha: number;
  bottomAo: number;
  bottomFade?: number;
  topRimAlpha?: number;
  /** Blends sprite hue/saturation toward veilColor while preserving luminance detail (0..0.75) */
  colorBlend?: number;
  /** Lifts crushed dark outlines/shadows toward veilColor via screen blend (0..0.45) */
  blackLift?: number;
  warmth?: 0 | 1 | 2;
  lightSide?: -1 | 0 | 1;
}

export interface BackgroundSample {
  r: number;
  g: number;
  b: number;
  luma: number;
}

const DEFAULT_METRICS: SpriteMetrics = {
  topY: 0.04,
  bottomY: 0.96,
  leftX: 0.12,
  rightX: 0.88,
  footCenterX: 0.5,
  footWidth: 0.52,
  torsoCenterX: 0.5,
  footContacts: [{ cx: 0.5, width: 0.44, bottomY: 0.96 }],
};

export class AssetManager {
  private images = new Map<string, HTMLImageElement>();
  private decodedKeys = new Set<string>();
  private failedAt = new Map<string, number>();
  private tintedCache = new Map<string, HTMLCanvasElement>();
  private gradedCache = new Map<string, HTMLCanvasElement>();
  private reflectionCache = new Map<string, HTMLCanvasElement>();
  private metricsCache = new Map<string, SpriteMetrics>();
  private walkFootContactsCache = new Map<string, FootContact[][]>();
  private bgSampleCache = new Map<string, { w: number; h: number; data: Uint8ClampedArray } | null>();
  private scanCanvas: HTMLCanvasElement | null = null;
  private loading = new Set<string>();
  private retries = new Map<string, number>();
  private retryTimers = new Map<string, number>();
  private prefetchQueue: string[] = [];
  private prefetchTimer: number | null = null;
  private prefetchIdleId: number | null = null;
  private progressListeners = new Set<() => void>();
  private externalUrls = new Map<string, string>();
  public onAssetLoaded?: () => void;

  public registerExternalUrl(key: string, url: string): void {
    if (!key || !url) return;
    this.externalUrls.set(key, url);
  }

  public getExternal(key: string): HTMLImageElement | null {
    const resolvedUrl = this.externalUrls.get(key);
    if (!resolvedUrl || typeof Image === "undefined") return null;
    const cacheKey = `ext:${key}`;
    const existing = this.images.get(cacheKey);
    if (existing) {
      if (this.isImageReady(cacheKey, existing)) return existing;
      if (existing.complete && existing.naturalWidth > 0) {
        this.decodedKeys.add(cacheKey);
        return existing;
      }
      return null;
    }
    if (this.loading.has(cacheKey)) return null;
    this.loading.add(cacheKey);
    const img = new Image();
    img.onload = () => {
      this.loading.delete(cacheKey);
      this.decodedKeys.add(cacheKey);
      this.images.set(cacheKey, img);
      this.onAssetLoaded?.();
      this.emitProgress();
    };
    img.onerror = () => {
      this.loading.delete(cacheKey);
    };
    img.src = resolvedUrl;
    this.images.set(cacheKey, img);
    return null;
  }

  private static readonly MAX_TINTED_CACHE = 64;
  private static readonly MAX_GRADED_CACHE = 128;
  private static readonly MAX_REFLECTION_CACHE = 64;
  private static readonly FAILED_COOLDOWN_MS = 4000;

  private releaseCanvas(canvas: HTMLCanvasElement): void {
    canvas.width = 0;
    canvas.height = 0;
  }

  private getCanvasLru(
    map: Map<string, HTMLCanvasElement>,
    key: string
  ): HTMLCanvasElement | undefined {
    const hit = map.get(key);
    if (!hit) return undefined;
    if (hit.width <= 0 || hit.height <= 0) {
      map.delete(key);
      return undefined;
    }
    map.delete(key);
    map.set(key, hit);
    return hit;
  }

  private setCanvasLru(
    map: Map<string, HTMLCanvasElement>,
    key: string,
    canvas: HTMLCanvasElement,
    maxEntries: number
  ): void {
    if (canvas.width <= 0 || canvas.height <= 0) return;
    const existing = map.get(key);
    if (existing && existing !== canvas) {
      map.delete(key);
    }
    map.set(key, canvas);
    // Drop oldest references without mutating width/height mid-frame so queued draw items stay intact
    while (map.size > maxEntries) {
      const oldest = map.keys().next().value;
      if (oldest === undefined) break;
      map.delete(oldest);
    }
  }

  /** Evicts offscreen graded/tinted/reflection canvases not in keepFiles to bound mobile GPU memory across chapters. */
  public pruneOffscreenCaches(keepFiles?: Set<string>): void {
    const pruneMap = (map: Map<string, HTMLCanvasElement>) => {
      for (const [k, canvas] of Array.from(map.entries())) {
        const baseFile = k.split("|")[0];
        if (!keepFiles || !keepFiles.has(baseFile)) {
          this.releaseCanvas(canvas);
          map.delete(k);
        }
      }
    };
    pruneMap(this.tintedCache);
    pruneMap(this.gradedCache);
    pruneMap(this.reflectionCache);
    for (const k of Array.from(this.bgSampleCache.keys())) {
      if (!keepFiles || !keepFiles.has(k)) {
        this.bgSampleCache.delete(k);
      }
    }
  }

  /** Cancels any pending low-priority background prefetch queue. */
  public cancelPrefetch(): void {
    this.prefetchQueue.length = 0;
    if (typeof window !== "undefined") {
      if (this.prefetchTimer !== null) {
        window.clearTimeout(this.prefetchTimer);
        this.prefetchTimer = null;
      }
      if (
        this.prefetchIdleId !== null &&
        typeof (window as Window & { cancelIdleCallback?: (id: number) => void }).cancelIdleCallback === "function"
      ) {
        (window as Window & { cancelIdleCallback: (id: number) => void }).cancelIdleCallback(this.prefetchIdleId);
        this.prefetchIdleId = null;
      }
    }
  }

  /** Releases pending retry timers and offscreen canvas memory on teardown. */
  public dispose(): void {
    this.cancelPrefetch();
    if (typeof window !== "undefined") {
      for (const timer of this.retryTimers.values()) {
        window.clearTimeout(timer);
      }
    }
    this.retryTimers.clear();
    this.progressListeners.clear();
    this.pruneOffscreenCaches();
    if (this.scanCanvas) {
      this.releaseCanvas(this.scanCanvas);
      this.scanCanvas = null;
    }
  }

  public subscribe(listener: () => void): () => void {
    this.progressListeners.add(listener);
    return () => {
      this.progressListeners.delete(listener);
    };
  }

  private emitProgress(): void {
    for (const fn of this.progressListeners) {
      fn();
    }
  }

  private normalizeKey(file: string): string {
    return file.replace(/\.png$/i, ".webp");
  }

  private toUrl(key: string, attempt = 0): string {
    const rawBase =
      typeof import.meta !== "undefined" && import.meta.env?.BASE_URL
        ? import.meta.env.BASE_URL
        : "/";
    const base = rawBase.endsWith("/") ? rawBase : `${rawBase}/`;
    const params: string[] = [];
    if (key.startsWith("char") || key.startsWith("walk_")) {
      params.push("v=21");
    } else if (
      key.startsWith("obj_umbrella") ||
      key.startsWith("obj_beam")
    ) {
      params.push("v=11");
    }
    if (attempt > 0) params.push(`r=${attempt}`);
    const suffix = params.length > 0 ? `?${params.join("&")}` : "";
    return `${base}art/${key}${suffix}`;
  }

  private isImageReady(key: string, img: HTMLImageElement | undefined): boolean {
    return Boolean(img && img.complete && img.naturalWidth > 0 && this.decodedKeys.has(key));
  }

  private startLoad(key: string, attempt: number): void {
    if (this.loading.has(key)) return;
    this.loading.add(key);
    this.failedAt.delete(key);

    const img = new Image();
    const finalizeReady = () => {
      this.loading.delete(key);
      this.retries.delete(key);
      this.failedAt.delete(key);
      this.decodedKeys.add(key);
      this.images.set(key, img);
      this.onAssetLoaded?.();
      this.emitProgress();
    };

    img.onload = () => {
      if (typeof img.decode === "function") {
        let settled = false;
        const done = () => {
          if (settled) return;
          settled = true;
          finalizeReady();
        };
        const timer =
          typeof window !== "undefined" ? window.setTimeout(done, 250) : null;
        img
          .decode()
          .catch(() => {
            // Fall back to already-loaded HTMLImageElement if decode() rejects
          })
          .finally(() => {
            if (timer !== null && typeof window !== "undefined") {
              window.clearTimeout(timer);
            }
            done();
          });
      } else {
        finalizeReady();
      }
    };
    img.onerror = () => {
      this.loading.delete(key);
      this.decodedKeys.delete(key);
      if (this.images.get(key) === img) {
        this.images.delete(key);
      }
      this.emitProgress();
      if (attempt < 4 && typeof window !== "undefined") {
        const next = attempt + 1;
        this.retries.set(key, next);
        const timer = window.setTimeout(() => {
          this.retryTimers.delete(key);
          if (!this.decodedKeys.has(key)) {
            this.startLoad(key, next);
          }
        }, 400 * next);
        this.retryTimers.set(key, timer);
      } else {
        this.failedAt.set(key, Date.now());
      }
    };
    img.src = this.toUrl(key, attempt);
    this.images.set(key, img);
    this.emitProgress();
  }

  public get(file: string): HTMLImageElement | null {
    const key = this.normalizeKey(file);
    const existing = this.images.get(key);
    if (existing) {
      if (this.isImageReady(key, existing)) {
        return existing;
      }
      // If still loading/decoding, wait; if broken and not retrying, drop and reload
      if (!this.loading.has(key) && !this.retryTimers.has(key)) {
        if (existing.complete && existing.naturalWidth > 0) {
          this.decodedKeys.add(key);
          return existing;
        }
        this.images.delete(key);
        this.decodedKeys.delete(key);
        this.startLoad(key, (this.retries.get(key) ?? 0) + 1);
      }
      return null;
    }
    if (!this.loading.has(key) && !this.retryTimers.has(key)) {
      const lastFail = this.failedAt.get(key);
      if (lastFail !== undefined && Date.now() - lastFail < AssetManager.FAILED_COOLDOWN_MS) {
        return null;
      }
      this.startLoad(key, lastFail !== undefined ? 1 : (this.retries.get(key) ?? 0));
    }
    return null;
  }

  public preload(files: string[]): void {
    this.cancelPrefetch();
    for (const f of files) {
      this.get(f);
    }
  }

  /**
   * Queues upcoming chapter assets for low-priority idle prefetching.
   * Only starts loading one file at a time once no active chapter assets are loading,
   * and automatically cancels if a new chapter preload or dispose() occurs.
   */
  public prefetch(files: string[]): void {
    this.cancelPrefetch();
    if (typeof window === "undefined" || files.length === 0) return;

    const seen = new Set<string>();
    for (const f of files) {
      const key = this.normalizeKey(f);
      if (seen.has(key) || this.decodedKeys.has(key) || this.loading.has(key)) continue;
      seen.add(key);
      this.prefetchQueue.push(key);
    }
    if (this.prefetchQueue.length > 0) {
      this.scheduleNextPrefetch(450);
    }
  }

  private scheduleNextPrefetch(delayMs: number): void {
    if (typeof window === "undefined" || this.prefetchQueue.length === 0) return;
    if (this.prefetchTimer !== null || this.prefetchIdleId !== null) return;

    const runStep = () => {
      this.prefetchTimer = null;
      this.prefetchIdleId = null;
      if (this.prefetchQueue.length === 0) return;

      // Yield whenever active chapter loads are still in flight
      if (this.loading.size > 0) {
        this.scheduleNextPrefetch(300);
        return;
      }

      while (this.prefetchQueue.length > 0) {
        const nextKey = this.prefetchQueue.shift()!;
        if (this.decodedKeys.has(nextKey) || this.loading.has(nextKey)) continue;
        this.get(nextKey);
        break;
      }

      if (this.prefetchQueue.length > 0) {
        this.scheduleNextPrefetch(180);
      }
    };

    this.prefetchTimer = window.setTimeout(() => {
      this.prefetchTimer = null;
      const ric = (window as Window & {
        requestIdleCallback?: (cb: () => void, opts?: { timeout: number }) => number;
      }).requestIdleCallback;
      if (typeof ric === "function") {
        this.prefetchIdleId = ric(runStep, { timeout: 1200 });
      } else {
        runStep();
      }
    }, delayMs);
  }

  /** Reports live asset load progress for a given file list (or all tracked assets if omitted). */
  public getProgress(files?: string[]): { loaded: number; total: number; ratio: number } {
    const keys = files ? files.map((f) => this.normalizeKey(f)) : Array.from(this.images.keys());
    const total = keys.length;
    if (total === 0) return { loaded: 0, total: 0, ratio: 1 };
    let loaded = 0;
    for (const key of keys) {
      const img = this.images.get(key);
      if (this.isImageReady(key, img)) {
        loaded++;
      }
    }
    return { loaded, total, ratio: loaded / total };
  }

  public waitFor(file: string, timeoutMs = 1500): Promise<boolean> {
    const key = this.normalizeKey(file);
    const existing = this.get(key);
    if (existing) return Promise.resolve(true);

    return new Promise((resolve) => {
      let settled = false;
      const done = (ok: boolean) => {
        if (settled) return;
        settled = true;
        resolve(ok);
      };
      const timer = setTimeout(() => done(false), timeoutMs);
      const check = () => {
        const img = this.images.get(key);
        if (this.isImageReady(key, img)) {
          clearTimeout(timer);
          done(true);
          return;
        }
        if (!settled) setTimeout(check, 50);
      };
      check();
    });
  }

  /**
   * Computes and caches normalized opaque pixel bounds and base/foot contact metrics
   * using a downscaled alpha scan so contact shadows, reflections, and AO match exact pixels.
   */
  public getMetrics(file: string): SpriteMetrics {
    const keyName = this.normalizeKey(file);
    const cached = this.metricsCache.get(keyName);
    if (cached) return cached;

    const img = this.get(keyName);
    if (!img || typeof document === "undefined") {
      return DEFAULT_METRICS;
    }

    const nw = img.naturalWidth;
    const nh = img.naturalHeight;
    if (nw <= 0 || nh <= 0) return DEFAULT_METRICS;

    try {
      const maxDim = 256;
      const scale = Math.min(1, maxDim / Math.max(nw, nh));
      const sw = Math.max(8, Math.round(nw * scale));
      const sh = Math.max(8, Math.round(nh * scale));

      if (!this.scanCanvas) {
        this.scanCanvas = document.createElement("canvas");
      }
      this.scanCanvas.width = sw;
      this.scanCanvas.height = sh;
      const sctx = this.scanCanvas.getContext("2d", { willReadFrequently: true });
      if (!sctx) {
        this.metricsCache.set(keyName, DEFAULT_METRICS);
        return DEFAULT_METRICS;
      }

      sctx.clearRect(0, 0, sw, sh);
      sctx.drawImage(img, 0, 0, sw, sh);
      const data = sctx.getImageData(0, 0, sw, sh).data;

      let minY = sh;
      let maxY = -1;
      let solidMaxY = -1;
      let minX = sw;
      let maxX = -1;

      for (let y = 0; y < sh; y++) {
        const row = y * sw * 4;
        for (let x = 0; x < sw; x++) {
          const a = data[row + x * 4 + 3];
          if (a > 28) {
            if (y < minY) minY = y;
            if (y > maxY) maxY = y;
            if (x < minX) minX = x;
            if (x > maxX) maxX = x;
          }
          if (a > 96 && y > solidMaxY) {
            solidMaxY = y;
          }
        }
      }

      if (maxY < minY || maxX < minX) {
        this.metricsCache.set(keyName, DEFAULT_METRICS);
        return DEFAULT_METRICS;
      }

      // Anchor bottomY strictly to the true opaque sole pixel (alpha > 96) so soft anti-aliased
      // edge halos never push bottomY downward and lift characters off the ground plane.
      const effectiveMaxY = solidMaxY >= minY ? solidMaxY : maxY;
      const contentH = Math.max(1, effectiveMaxY - minY + 1);
      const bandStart = Math.max(minY, Math.floor(effectiveMaxY - contentH * 0.14));
      let footMinX = sw;
      let footMaxX = -1;
      let footSumX = 0;
      let footCount = 0;

      for (let y = bandStart; y <= effectiveMaxY; y++) {
        const row = y * sw * 4;
        for (let x = minX; x <= maxX; x++) {
          if (data[row + x * 4 + 3] > 72) {
            if (x < footMinX) footMinX = x;
            if (x > footMaxX) footMaxX = x;
            footSumX += x;
            footCount++;
          }
        }
      }

      const torsoStart = Math.max(minY, Math.floor(minY + contentH * 0.08));
      const torsoEnd = Math.min(effectiveMaxY, Math.ceil(minY + contentH * 0.42));
      let torsoSumX = 0;
      let torsoWeight = 0;
      for (let y = torsoStart; y <= torsoEnd; y++) {
        const row = y * sw * 4;
        for (let x = minX; x <= maxX; x++) {
          const a = data[row + x * 4 + 3];
          if (a > 48) {
            torsoSumX += x * a;
            torsoWeight += a;
          }
        }
      }

      const footContacts = this.extractFootContacts(
        data,
        sw,
        sh,
        0,
        sw,
        minY,
        effectiveMaxY,
        contentH,
      );

      const metrics: SpriteMetrics = {
        topY: minY / sh,
        bottomY: (effectiveMaxY + 1) / sh,
        leftX: minX / sw,
        rightX: (maxX + 1) / sw,
        footCenterX:
          footCount > 0 ? (footSumX / footCount + 0.5) / sw : (minX + maxX + 1) / (2 * sw),
        footWidth:
          footMaxX >= footMinX
            ? Math.max(0.16, (footMaxX - footMinX + 1) / sw)
            : Math.max(0.24, ((maxX - minX + 1) / sw) * 0.65),
        torsoCenterX:
          torsoWeight > 0 ? (torsoSumX / torsoWeight + 0.5) / sw : (minX + maxX + 1) / (2 * sw),
        footContacts,
      };

      this.metricsCache.set(keyName, metrics);
      return metrics;
    } catch {
      this.metricsCache.set(keyName, DEFAULT_METRICS);
      return DEFAULT_METRICS;
    }
  }

  /**
   * Extracts 1..2 grounded shoe/foot contact regions from the lowest opaque pixels of a sprite
   * (or walk-sheet cell), preserving perspective-staggered left/right shoe heights so every shoe
   * receives its own flush contact shadow directly under its sole.
   */
  private extractFootContacts(
    data: Uint8ClampedArray,
    bufW: number,
    bufH: number,
    cellX0: number,
    cellW: number,
    minY: number,
    effectiveMaxY: number,
    contentH: number,
  ): FootContact[] {
    const scanBandStart = Math.max(minY, Math.floor(effectiveMaxY - contentH * 0.095));
    const colMaxY = new Int16Array(cellW);
    colMaxY.fill(-1);

    for (let x = 0; x < cellW; x++) {
      const gx = cellX0 + x;
      for (let y = effectiveMaxY; y >= scanBandStart; y--) {
        if (data[(y * bufW + gx) * 4 + 3] > 96) {
          colMaxY[x] = y;
          break;
        }
      }
    }

    // Bridge 1..2px micro-gaps inside a single shoe while keeping distinct left/right shoes separated
    const maxGap = Math.max(1, Math.round(cellW * 0.018));
    let lastValid = -1;
    for (let x = 0; x < cellW; x++) {
      if (colMaxY[x] >= 0) {
        if (lastValid >= 0 && x - lastValid - 1 > 0 && x - lastValid - 1 <= maxGap) {
          const fillY = Math.max(colMaxY[lastValid], colMaxY[x]);
          for (let gx = lastValid + 1; gx < x; gx++) {
            colMaxY[gx] = fillY;
          }
        }
        lastValid = x;
      }
    }

    const minSpan = Math.max(2, Math.round(cellW * 0.032));
    const maxLiftPx = Math.max(3, contentH * 0.075);
    const rawClusters: { x0: number; x1: number; sumX: number; count: number; maxY: number }[] = [];

    let inSpan = false;
    let sx = 0;
    let sSumX = 0;
    let sCount = 0;
    let sMaxY = -1;

    const flushCluster = (endX: number) => {
      if (sCount >= minSpan && effectiveMaxY - sMaxY <= maxLiftPx) {
        rawClusters.push({ x0: sx, x1: endX, sumX: sSumX, count: sCount, maxY: sMaxY });
      }
    };

    for (let x = 0; x < cellW; x++) {
      const cy = colMaxY[x];
      if (cy >= 0) {
        if (!inSpan) {
          inSpan = true;
          sx = x;
          sSumX = 0;
          sCount = 0;
          sMaxY = cy;
        }
        if (cy > sMaxY) sMaxY = cy;
        sSumX += x;
        sCount++;
      } else if (inSpan) {
        flushCluster(x - 1);
        inSpan = false;
      }
    }
    if (inSpan) flushCluster(cellW - 1);

    if (rawClusters.length === 0) {
      return [{ cx: 0.5, width: 0.36, bottomY: (effectiveMaxY + 1) / bufH }];
    }

    // Keep at most the 2 lowest/most substantial grounded foot clusters
    const kept =
      rawClusters.length <= 2
        ? rawClusters
        : [...rawClusters]
            .sort((a, b) => b.maxY - a.maxY || b.count - a.count)
            .slice(0, 2)
            .sort((a, b) => a.x0 - b.x0);

    return kept.map((c) => ({
      cx: (c.sumX / Math.max(1, c.count) + 0.5) / cellW,
      width: Math.max(0.08, (c.x1 - c.x0 + 1) / cellW),
      bottomY: (c.maxY + 1) / bufH,
    }));
  }

  /**
   * Lazily scans and caches per-frame grounded shoe contact regions for a horizontal
   * walk-cycle sprite sheet so walking characters also receive crisp dual-shoe shadows.
   */
  public getWalkFrameFootContacts(file: string, frames: number): FootContact[][] | null {
    if (frames <= 0) return null;
    const keyName = this.normalizeKey(file);
    const cacheKey = `${keyName}#${frames}`;
    const cached = this.walkFootContactsCache.get(cacheKey);
    if (cached) return cached;

    const img = this.get(keyName);
    if (!img || typeof document === "undefined") return null;
    const nw = img.naturalWidth;
    const nh = img.naturalHeight;
    if (nw <= 0 || nh <= 0) return null;

    try {
      const cellSrcW = nw / frames;
      const targetCellH = Math.min(nh, 160);
      const scale = targetCellH / nh;
      const cellW = Math.max(16, Math.round(cellSrcW * scale));
      const sh = Math.max(16, Math.round(nh * scale));
      const sw = cellW * frames;

      if (!this.scanCanvas) {
        this.scanCanvas = document.createElement("canvas");
      }
      this.scanCanvas.width = sw;
      this.scanCanvas.height = sh;
      const sctx = this.scanCanvas.getContext("2d", { willReadFrequently: true });
      if (!sctx) return null;

      sctx.clearRect(0, 0, sw, sh);
      sctx.drawImage(img, 0, 0, sw, sh);
      const data = sctx.getImageData(0, 0, sw, sh).data;

      const result: FootContact[][] = [];
      for (let f = 0; f < frames; f++) {
        const x0 = f * cellW;
        let minY = sh;
        let solidMaxY = -1;
        for (let y = 0; y < sh; y++) {
          const row = y * sw * 4;
          for (let x = 0; x < cellW; x++) {
            const a = data[row + (x0 + x) * 4 + 3];
            if (a > 96) {
              if (y < minY) minY = y;
              if (y > solidMaxY) solidMaxY = y;
            }
          }
        }
        if (solidMaxY < minY) {
          result.push([{ cx: 0.5, width: 0.24, bottomY: 0.94 }]);
        } else {
          const contentH = Math.max(1, solidMaxY - minY + 1);
          result.push(
            this.extractFootContacts(data, sw, sh, x0, cellW, minY, solidMaxY, contentH),
          );
        }
      }

      this.walkFootContactsCache.set(cacheKey, result);
      return result;
    } catch {
      return null;
    }
  }

  /**
   * Returns an offscreen canvas with Godot-style multiplicative RGB tint
   * (equivalent to Sprite2D.modulate rgb), cached per (key, tintKey).
   */
  public getTinted(
    file: string,
    r: number,
    g: number,
    b: number
  ): HTMLCanvasElement | HTMLImageElement | null {
    const keyName = this.normalizeKey(file);
    const img = this.get(keyName);
    if (!img) return null;
    if (r >= 0.99 && g >= 0.99 && b >= 0.99) return img;
    if (typeof document === "undefined") return img;

    const key = `${keyName}|${r.toFixed(2)},${g.toFixed(2)},${b.toFixed(2)}`;
    const cached = this.getCanvasLru(this.tintedCache, key);
    if (cached) return cached;

    const w = img.naturalWidth;
    const h = img.naturalHeight;
    if (w <= 0 || h <= 0) return img;

    try {
      const off = document.createElement("canvas");
      off.width = w;
      off.height = h;
      const octx = off.getContext("2d");
      if (!octx || off.width <= 0 || off.height <= 0) return img;

      octx.drawImage(img, 0, 0);
      octx.globalCompositeOperation = "multiply";
      octx.fillStyle = `rgb(${Math.round(r * 255)}, ${Math.round(g * 255)}, ${Math.round(b * 255)})`;
      octx.fillRect(0, 0, w, h);
      octx.globalCompositeOperation = "destination-in";
      octx.drawImage(img, 0, 0);

      this.setCanvasLru(this.tintedCache, key, off, AssetManager.MAX_TINTED_CACHE);
      return off;
    } catch {
      return img;
    }
  }

  /**
   * Returns a cached offscreen canvas graded to integrate naturally into the chapter's
   * ink-wash atmosphere: ambient night multiply, atmospheric mist veil (black-point match),
   * optional directional warm lantern key light, cool moonlight top rim, and bottom contact AO.
   */
  public getSceneGraded(
    file: string,
    spec: SceneGradeSpec,
    stripFrames = 1
  ): HTMLCanvasElement | HTMLImageElement | null {
    const keyName = this.normalizeKey(file);
    const img = this.get(keyName);
    if (!img) return null;
    if (typeof document === "undefined") return img;

    const warmth = spec.warmth ?? 0;
    const lightSide = spec.lightSide ?? 0;
    const topRim = spec.topRimAlpha ?? 0;
    const bottomFade = spec.bottomFade ?? 0;
    const colorBlend = spec.colorBlend ?? 0;
    const blackLift = spec.blackLift ?? 0;
    const frames = Math.max(1, Math.round(stripFrames));
    const key = [
      keyName,
      spec.r.toFixed(2),
      spec.g.toFixed(2),
      spec.b.toFixed(2),
      spec.veilColor[0],
      spec.veilColor[1],
      spec.veilColor[2],
      spec.veilAlpha.toFixed(2),
      spec.bottomAo.toFixed(2),
      bottomFade.toFixed(2),
      topRim.toFixed(2),
      colorBlend.toFixed(2),
      blackLift.toFixed(2),
      warmth,
      lightSide,
      frames > 1 ? `f${frames}` : "",
    ].join("|");

    const cached = this.getCanvasLru(this.gradedCache, key);
    if (cached) return cached;

    const w = img.naturalWidth;
    const h = img.naturalHeight;
    if (w <= 0 || h <= 0) return img;

    try {
      const off = document.createElement("canvas");
      off.width = w;
      off.height = h;
      const octx = off.getContext("2d");
      if (!octx || off.width <= 0 || off.height <= 0) return img;

      const metrics = this.getMetrics(keyName);
      const topPx = metrics.topY * h;
      const botPx = metrics.bottomY * h;
      const contentH = Math.max(8, botPx - topPx);
      const [vr, vg, vb] = spec.veilColor;

      // 1. Base sprite
      octx.drawImage(img, 0, 0);

      // 2. Hue & saturation harmonization into the room's ink-wash palette (preserves brushwork luminance)
      if (colorBlend > 0.005) {
        octx.globalCompositeOperation = "color";
        octx.fillStyle = `rgba(${vr}, ${vg}, ${vb}, ${colorBlend})`;
        octx.fillRect(0, 0, w, h);
      }

      // 3. Ambient scene lighting multiply (calibrates exposure to the local room light level)
      octx.globalCompositeOperation = "multiply";
      octx.fillStyle = `rgb(${Math.round(spec.r * 255)}, ${Math.round(spec.g * 255)}, ${Math.round(spec.b * 255)})`;
      octx.fillRect(0, 0, w, h);

      // 4. Grounded bottom ambient occlusion BEFORE atmospheric mist so dark bases share the room's lifted black-point
      if (spec.bottomAo > 0.01) {
        const aoR = Math.round(vr * 0.42);
        const aoG = Math.round(vg * 0.45);
        const aoB = Math.round(vb * 0.48);
        const aoStart = topPx + contentH * 0.62;
        const aoGrad = octx.createLinearGradient(0, aoStart, 0, botPx);
        aoGrad.addColorStop(0, `rgba(${aoR}, ${aoG}, ${aoB}, 0)`);
        aoGrad.addColorStop(0.65, `rgba(${aoR}, ${aoG}, ${aoB}, ${spec.bottomAo * 0.5})`);
        aoGrad.addColorStop(1, `rgba(${aoR}, ${aoG}, ${aoB}, ${spec.bottomAo})`);
        octx.globalCompositeOperation = "source-over";
        octx.fillStyle = aoGrad;
        octx.fillRect(0, aoStart, w, botPx - aoStart + 2);
      }

      // 5. Atmospheric mist veil (softens local contrast to match painted room air)
      if (spec.veilAlpha > 0.005) {
        octx.globalCompositeOperation = "source-over";
        octx.fillStyle = `rgba(${vr}, ${vg}, ${vb}, ${spec.veilAlpha})`;
        octx.fillRect(0, 0, w, h);
      }

      // 6. Atmospheric black-point lift via screen blend (prevents dark ink lines from reading darker than background shadows)
      if (blackLift > 0.005) {
        octx.globalCompositeOperation = "screen";
        octx.fillStyle = `rgb(${Math.round(vr * blackLift)}, ${Math.round(vg * blackLift)}, ${Math.round(vb * blackLift)})`;
        octx.fillRect(0, 0, w, h);
      }

      // 6b. Tight bottom-4% sole/base contact darkening so bright white cloth shoe soles meet the floor shadow cleanly
      if (spec.bottomAo > 0.05) {
        const soleStart = botPx - Math.max(4, contentH * 0.042);
        const soleGrad = octx.createLinearGradient(0, soleStart, 0, botPx);
        soleGrad.addColorStop(0, "rgba(18, 16, 16, 0)");
        soleGrad.addColorStop(1, `rgba(18, 16, 16, ${Math.min(0.36, spec.bottomAo * 0.95)})`);
        octx.globalCompositeOperation = "source-over";
        octx.fillStyle = soleGrad;
        octx.fillRect(0, soleStart, w, botPx - soleStart + 2);
      }

      // 7. Local directional warm lantern / candle key light spill (per-cell for walk strips)
      if (warmth > 0) {
        const cellW = w / frames;
        const ly = topPx + contentH * 0.36;
        const rad = Math.max(cellW, contentH) * (warmth === 2 ? 0.85 : 0.72);
        const warmAlpha = warmth === 2 ? 0.24 : 0.13;
        octx.globalCompositeOperation = "screen";
        for (let f = 0; f < frames; f++) {
          const fx0 = f * cellW;
          const lx = fx0 + (0.5 + lightSide * 0.34) * cellW;
          const wGrad = octx.createRadialGradient(lx, ly, rad * 0.08, lx, ly, rad);
          wGrad.addColorStop(0, `rgba(255, 194, 110, ${warmAlpha})`);
          wGrad.addColorStop(0.55, `rgba(240, 156, 78, ${warmAlpha * 0.45})`);
          wGrad.addColorStop(1, "rgba(240, 156, 78, 0)");
          octx.fillStyle = wGrad;
          octx.fillRect(fx0, 0, cellW, h);
        }
      }

      // 8. Subtle cool rainy-night / moonlight rim along the upper silhouette
      if (topRim > 0.005) {
        const rimGrad = octx.createLinearGradient(0, topPx, 0, topPx + contentH * 0.26);
        rimGrad.addColorStop(0, `rgba(160, 198, 224, ${topRim})`);
        rimGrad.addColorStop(1, "rgba(160, 198, 224, 0)");
        octx.globalCompositeOperation = "screen";
        octx.fillStyle = rimGrad;
        octx.fillRect(0, topPx, w, contentH * 0.26);
      }

      // 9. Restore crisp original alpha silhouette
      octx.globalCompositeOperation = "destination-in";
      octx.drawImage(img, 0, 0);

      // 8. Optional ethereal lower-edge dissolve for spirit apparitions
      if (bottomFade > 0.01) {
        const fadeStart = topPx + contentH * 0.72;
        const fGrad = octx.createLinearGradient(0, fadeStart, 0, botPx);
        fGrad.addColorStop(0, "rgba(0, 0, 0, 0)");
        fGrad.addColorStop(1, `rgba(0, 0, 0, ${bottomFade})`);
        octx.globalCompositeOperation = "destination-out";
        octx.fillStyle = fGrad;
        octx.fillRect(0, fadeStart, w, botPx - fadeStart + 2);
      }

      this.setCanvasLru(this.gradedCache, key, off, AssetManager.MAX_GRADED_CACHE);
      return off;
    } catch {
      return img;
    }
  }

  /**
   * Returns a cached vertically-feathered reflection canvas for wet flagstones / water,
   * pre-masked from the sprite's opaque base upward so reflections dissolve cleanly with zero hard edges.
   */
  public getSoftReflection(
    file: string,
    r: number,
    g: number,
    b: number
  ): HTMLCanvasElement | null {
    const keyName = this.normalizeKey(file);
    const img = this.get(keyName);
    if (!img || typeof document === "undefined") return null;

    const key = `${keyName}|ref|${r.toFixed(2)},${g.toFixed(2)},${b.toFixed(2)}`;
    const cached = this.getCanvasLru(this.reflectionCache, key);
    if (cached) return cached;

    const w = img.naturalWidth;
    const h = img.naturalHeight;
    if (w <= 0 || h <= 0) return null;

    const metrics = this.getMetrics(keyName);
    const botPx = metrics.bottomY * h;
    const contentH = Math.max(8, (metrics.bottomY - metrics.topY) * h);
    const fadeTop = Math.max(0, botPx - contentH * 0.68);

    // Downscale reflection canvas slightly for soft wet-stone blur feel and lower memory
    const rw = Math.max(32, Math.round(w * 0.5));
    const rh = Math.max(32, Math.round(h * 0.5));
    const off = document.createElement("canvas");
    off.width = rw;
    off.height = rh;
    const octx = off.getContext("2d");
    if (!octx) return null;

    octx.drawImage(img, 0, 0, rw, rh);
    octx.globalCompositeOperation = "multiply";
    octx.fillStyle = `rgb(${Math.round(r * 215)}, ${Math.round(g * 228)}, ${Math.round(b * 242)})`;
    octx.fillRect(0, 0, rw, rh);

    octx.globalCompositeOperation = "destination-in";
    octx.drawImage(img, 0, 0, rw, rh);

    // Feather from base upward so flipped reflection fades seamlessly into wet stone
    const maskGrad = octx.createLinearGradient(0, fadeTop * 0.5, 0, botPx * 0.5);
    maskGrad.addColorStop(0, "rgba(0, 0, 0, 0)");
    maskGrad.addColorStop(0.45, "rgba(0, 0, 0, 0.36)");
    maskGrad.addColorStop(1, "rgba(0, 0, 0, 0.92)");
    octx.globalCompositeOperation = "destination-in";
    octx.fillStyle = maskGrad;
    octx.fillRect(0, 0, rw, rh);

    this.setCanvasLru(this.reflectionCache, key, off, AssetManager.MAX_REFLECTION_CACHE);
    return off;
  }

  /**
   * Samples the local background color and luminance at normalized coordinates (0..1)
   * using a lazily downscaled offscreen buffer (cached once per background image).
   */
  public sampleBackgroundColor(
    file: string,
    normX: number,
    normY: number
  ): BackgroundSample | null {
    const keyName = this.normalizeKey(file);
    let buf = this.bgSampleCache.get(keyName);

    if (buf === undefined) {
      const img = this.get(keyName);
      if (!img || typeof document === "undefined") return null;
      const nw = img.naturalWidth;
      const nh = img.naturalHeight;
      if (nw <= 0 || nh <= 0) return null;

      try {
        const sw = Math.min(160, Math.max(32, Math.round(nw * 0.08)));
        const sh = Math.min(90, Math.max(18, Math.round(nh * 0.08)));
        if (!this.scanCanvas) {
          this.scanCanvas = document.createElement("canvas");
        }
        this.scanCanvas.width = sw;
        this.scanCanvas.height = sh;
        const sctx = this.scanCanvas.getContext("2d", { willReadFrequently: true });
        if (!sctx) {
          this.bgSampleCache.set(keyName, null);
          return null;
        }
        sctx.clearRect(0, 0, sw, sh);
        sctx.drawImage(img, 0, 0, sw, sh);
        const data = sctx.getImageData(0, 0, sw, sh).data;
        buf = { w: sw, h: sh, data };
        this.bgSampleCache.set(keyName, buf);
      } catch {
        this.bgSampleCache.set(keyName, null);
        return null;
      }
    }

    if (!buf) return null;
    const cx = Math.max(0, Math.min(buf.w - 1, Math.round(normX * (buf.w - 1))));
    const cy = Math.max(0, Math.min(buf.h - 1, Math.round(normY * (buf.h - 1))));

    let rSum = 0;
    let gSum = 0;
    let bSum = 0;
    let count = 0;

    for (let dy = -1; dy <= 1; dy++) {
      const sy = cy + dy;
      if (sy < 0 || sy >= buf.h) continue;
      for (let dx = -1; dx <= 1; dx++) {
        const sx = cx + dx;
        if (sx < 0 || sx >= buf.w) continue;
        const idx = (sy * buf.w + sx) * 4;
        rSum += buf.data[idx];
        gSum += buf.data[idx + 1];
        bSum += buf.data[idx + 2];
        count++;
      }
    }

    if (count === 0) return null;
    const r = rSum / (count * 255);
    const g = gSum / (count * 255);
    const b = bSum / (count * 255);
    const luma = 0.2126 * r + 0.7152 * g + 0.0722 * b;
    return { r, g, b, luma };
  }

  public getSpiritTinted(file: string): HTMLCanvasElement | HTMLImageElement | null {
    return this.getTinted(file, 0.62, 0.82, 0.95);
  }
}

export { AssetManager as AssetStore };
