'use client';

import { useState, useRef, useCallback, useEffect } from 'react';
import { FloorPlanAnnotation, FloorPlanPoint, FreehandPoint, FreehandStroke, MeasurementUnit, CanvasMode, ImageTransform } from '@/types';
import { v4 as uuidv4 } from 'uuid';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import {
  Ruler,
  MousePointer,
  Pencil,
  Undo2,
  Trash2,
  X,
  Check,
  Move,
} from 'lucide-react';

// ─── RDP Simplification ─────────────────────────────────────

function perpendicularDistance(
  point: FreehandPoint,
  lineStart: FreehandPoint,
  lineEnd: FreehandPoint
): number {
  const dx = lineEnd.x - lineStart.x;
  const dy = lineEnd.y - lineStart.y;
  const lenSq = dx * dx + dy * dy;
  if (lenSq === 0) {
    const ex = point.x - lineStart.x;
    const ey = point.y - lineStart.y;
    return Math.sqrt(ex * ex + ey * ey);
  }
  const t = Math.max(0, Math.min(1, ((point.x - lineStart.x) * dx + (point.y - lineStart.y) * dy) / lenSq));
  const projX = lineStart.x + t * dx;
  const projY = lineStart.y + t * dy;
  return Math.sqrt((point.x - projX) ** 2 + (point.y - projY) ** 2);
}

function rdpSimplify(points: FreehandPoint[], epsilon: number): FreehandPoint[] {
  if (points.length <= 2) return points;
  let maxDist = 0;
  let maxIdx = 0;
  const last = points.length - 1;
  for (let i = 1; i < last; i++) {
    const d = perpendicularDistance(points[i], points[0], points[last]);
    if (d > maxDist) { maxDist = d; maxIdx = i; }
  }
  if (maxDist > epsilon) {
    const left = rdpSimplify(points.slice(0, maxIdx + 1), epsilon);
    const right = rdpSimplify(points.slice(maxIdx), epsilon);
    return [...left.slice(0, -1), ...right];
  }
  return [points[0], points[last]];
}

function pointDist(a: { x: number; y: number }, b: { x: number; y: number }) {
  return Math.sqrt((a.x - b.x) ** 2 + (a.y - b.y) ** 2);
}

// ─── Constants ──────────────────────────────────────────────

type Mode = 'select' | 'draw' | 'freehand';

const ANNOTATION_COLORS = [
  { value: '#C4A962', label: 'Gold' },
  { value: '#ef4444', label: 'Red' },
  { value: '#22c55e', label: 'Green' },
  { value: '#3b82f6', label: 'Blue' },
  { value: '#a855f7', label: 'Purple' },
  { value: '#f97316', label: 'Orange' },
];

const DEFAULT_COLOR = '#C4A962';
const DEFAULT_THICKNESS = 1;

const THICKNESS_OPTIONS = [
  { value: 0.5, label: 'Thin' },
  { value: 1, label: 'Medium' },
  { value: 2, label: 'Thick' },
];

// ─── Props ──────────────────────────────────────────────────

interface Props {
  open: boolean;
  onClose: () => void;
  imageUrl?: string;
  canvasMode?: CanvasMode;
  annotations: FloorPlanAnnotation[];
  freehandStrokes?: FreehandStroke[];
  imageTransform?: ImageTransform;
  onSave: (
    annotations: FloorPlanAnnotation[],
    freehandStrokes: FreehandStroke[],
    canvasMode: CanvasMode,
    imageTransform?: ImageTransform
  ) => void;
  readOnly?: boolean;
}

// ─── Component ──────────────────────────────────────────────

export function FloorPlanAnnotator({
  open,
  onClose,
  imageUrl,
  canvasMode: initialCanvasMode,
  annotations: initialAnnotations,
  freehandStrokes: initialStrokes = [],
  imageTransform: initialImageTransform,
  onSave,
  readOnly = false,
}: Props) {
  const resolvedCanvasMode: CanvasMode = initialCanvasMode ?? (imageUrl ? 'image_annotation' : 'blank_canvas');

  const [annotations, setAnnotations] = useState<FloorPlanAnnotation[]>(initialAnnotations);
  const [strokes, setStrokes] = useState<FreehandStroke[]>(initialStrokes);
  const [imgTransform, setImgTransform] = useState<ImageTransform>(
    initialImageTransform ?? { x: 10, y: 10, width: 80, height: 80 }
  );
  const [mode, setMode] = useState<Mode>(readOnly ? 'select' : 'freehand');
  const [drawStart, setDrawStart] = useState<FloorPlanPoint | null>(null);
  const [cursorPos, setCursorPos] = useState<FloorPlanPoint | null>(null);
  const [pendingLine, setPendingLine] = useState<{ start: FloorPlanPoint; end: FloorPlanPoint } | null>(null);
  const [lengthInput, setLengthInput] = useState('');
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [activeColor, setActiveColor] = useState(DEFAULT_COLOR);
  const [activeThickness, setActiveThickness] = useState(DEFAULT_THICKNESS);
  const [unit, setUnit] = useState<MeasurementUnit>('cm');

  // Freehand drawing state
  const [drawingStroke, setDrawingStroke] = useState<FreehandPoint[] | null>(null);

  // Undo history
  const [history, setHistory] = useState<{ type: 'annotation' | 'stroke'; id: string }[]>([]);

  // Image drag state for image_and_canvas mode
  const pointersRef = useRef<Map<number, { x: number; y: number }>>(new Map());
  const [isDraggingImage, setIsDraggingImage] = useState(false);
  const gestureStartRef = useRef<{ distance: number; center: { x: number; y: number }; transform: ImageTransform } | null>(null);

  const svgRef = useRef<SVGSVGElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);

  const formatLength = (ann: FloorPlanAnnotation) => {
    const stored = ann.measurement;
    const storedUnit = ann.unit || 'm';
    if (storedUnit === unit) {
      return unit === 'cm' ? `${stored.toFixed(0)}cm` : `${stored.toFixed(2)}m`;
    }
    if (unit === 'cm') return `${(stored * 100).toFixed(0)}cm`;
    return `${(stored / 100).toFixed(2)}m`;
  };

  // Sync when re-opened with new initial annotations
  useEffect(() => {
    setAnnotations(initialAnnotations);
    setStrokes(initialStrokes);
  }, [initialAnnotations, initialStrokes]);

  // ─── SVG coordinate helper ──────────────────────────────

  const getPercentPoint = useCallback((clientX: number, clientY: number): FloorPlanPoint => {
    const svg = svgRef.current;
    if (!svg) return { x: 0, y: 0 };
    const rect = svg.getBoundingClientRect();
    return {
      x: Math.max(0, Math.min(100, ((clientX - rect.left) / rect.width) * 100)),
      y: Math.max(0, Math.min(100, ((clientY - rect.top) / rect.height) * 100)),
    };
  }, []);

  const isOverImage = useCallback((x: number, y: number): boolean => {
    if (resolvedCanvasMode !== 'image_and_canvas') return false;
    return (
      x >= imgTransform.x &&
      x <= imgTransform.x + imgTransform.width &&
      y >= imgTransform.y &&
      y <= imgTransform.y + imgTransform.height
    );
  }, [resolvedCanvasMode, imgTransform]);

  // ─── Pointer events (unified mouse/touch/pen) ──────────

  const handlePointerDown = useCallback((e: React.PointerEvent<SVGSVGElement>) => {
    if (readOnly) return;
    const pt = getPercentPoint(e.clientX, e.clientY);

    // Track pointer for multi-touch
    pointersRef.current.set(e.pointerId, { x: e.clientX, y: e.clientY });

    // Two-finger gesture in image_and_canvas
    if (resolvedCanvasMode === 'image_and_canvas' && pointersRef.current.size === 2) {
      const pts = Array.from(pointersRef.current.values());
      const distance = Math.sqrt((pts[0].x - pts[1].x) ** 2 + (pts[0].y - pts[1].y) ** 2);
      const center = { x: (pts[0].x + pts[1].x) / 2, y: (pts[0].y + pts[1].y) / 2 };
      gestureStartRef.current = { distance, center, transform: { ...imgTransform } };
      setIsDraggingImage(true);
      e.preventDefault();
      return;
    }

    // Single-finger image drag with select tool
    if (resolvedCanvasMode === 'image_and_canvas' && mode === 'select' && isOverImage(pt.x, pt.y)) {
      setIsDraggingImage(true);
      (e.target as Element).setPointerCapture?.(e.pointerId);
      return;
    }

    if (mode === 'freehand') {
      (e.target as Element).setPointerCapture?.(e.pointerId);
      setDrawingStroke([{ x: pt.x, y: pt.y, pressure: e.pressure }]);
    } else if (mode === 'draw') {
      if (!drawStart) {
        setDrawStart(pt);
      } else {
        setPendingLine({ start: drawStart, end: pt });
        setDrawStart(null);
        setCursorPos(null);
        setLengthInput('');
      }
    } else if (mode === 'select') {
      setSelectedId(null);
    }
  }, [readOnly, getPercentPoint, resolvedCanvasMode, mode, isOverImage, imgTransform, drawStart]);

  const handlePointerMove = useCallback((e: React.PointerEvent<SVGSVGElement>) => {
    if (readOnly) return;
    const pt = getPercentPoint(e.clientX, e.clientY);

    if (pointersRef.current.has(e.pointerId)) {
      pointersRef.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    }

    // Two-finger gesture
    if (isDraggingImage && pointersRef.current.size === 2 && gestureStartRef.current) {
      const pts = Array.from(pointersRef.current.values());
      const distance = Math.sqrt((pts[0].x - pts[1].x) ** 2 + (pts[0].y - pts[1].y) ** 2);
      const center = { x: (pts[0].x + pts[1].x) / 2, y: (pts[0].y + pts[1].y) / 2 };
      const scale = distance / gestureStartRef.current.distance;
      const svg = svgRef.current;
      if (!svg) return;
      const rect = svg.getBoundingClientRect();
      const startCenterSvg = {
        x: ((gestureStartRef.current.center.x - rect.left) / rect.width) * 100,
        y: ((gestureStartRef.current.center.y - rect.top) / rect.height) * 100,
      };
      const currentCenterSvg = {
        x: ((center.x - rect.left) / rect.width) * 100,
        y: ((center.y - rect.top) / rect.height) * 100,
      };
      const orig = gestureStartRef.current.transform;
      const newWidth = Math.max(10, Math.min(100, orig.width * scale));
      const newHeight = Math.max(10, Math.min(100, orig.height * scale));
      const dx = currentCenterSvg.x - startCenterSvg.x;
      const dy = currentCenterSvg.y - startCenterSvg.y;
      setImgTransform({
        x: Math.max(0, Math.min(100 - newWidth, orig.x + dx)),
        y: Math.max(0, Math.min(100 - newHeight, orig.y + dy)),
        width: newWidth,
        height: newHeight,
      });
      e.preventDefault();
      return;
    }

    // Single-finger image drag
    if (isDraggingImage && resolvedCanvasMode === 'image_and_canvas' && pointersRef.current.size === 1) {
      setImgTransform((prev) => ({
        ...prev,
        x: Math.max(0, Math.min(100 - prev.width, pt.x - prev.width / 2)),
        y: Math.max(0, Math.min(100 - prev.height, pt.y - prev.height / 2)),
      }));
      return;
    }

    // Freehand drawing
    if (mode === 'freehand' && drawingStroke) {
      const lastPt = drawingStroke[drawingStroke.length - 1];
      if (pointDist(lastPt, pt) > 0.5) {
        setDrawingStroke((prev) => prev ? [...prev, { x: pt.x, y: pt.y, pressure: e.pressure }] : null);
      }
    }

    // Measurement line preview
    if (mode === 'draw' && drawStart) {
      setCursorPos(pt);
    }
  }, [readOnly, getPercentPoint, isDraggingImage, resolvedCanvasMode, mode, drawingStroke, drawStart]);

  const handlePointerUp = useCallback((e: React.PointerEvent<SVGSVGElement>) => {
    pointersRef.current.delete(e.pointerId);

    if (isDraggingImage) {
      if (pointersRef.current.size < 2) {
        setIsDraggingImage(false);
        gestureStartRef.current = null;
      }
      return;
    }

    // Finalize freehand stroke
    if (mode === 'freehand' && drawingStroke && drawingStroke.length > 1) {
      const simplified = rdpSimplify(drawingStroke, 0.3);
      const id = uuidv4();
      const newStroke: FreehandStroke = {
        id,
        points: simplified,
        color: activeColor,
        thickness: activeThickness,
      };
      setStrokes((prev) => [...prev, newStroke]);
      setHistory((prev) => [...prev, { type: 'stroke', id }]);
    }
    setDrawingStroke(null);
  }, [isDraggingImage, mode, drawingStroke, activeColor, activeThickness]);

  // ─── Measurement line confirm ───────────────────────────

  const confirmLength = useCallback(() => {
    if (!pendingLine) return;
    const inputValue = parseFloat(lengthInput);
    if (!inputValue || inputValue <= 0) return;

    const id = uuidv4();
    const annotation: FloorPlanAnnotation = {
      id,
      start: pendingLine.start,
      end: pendingLine.end,
      measurement: inputValue,
      unit,
      color: activeColor,
      thickness: activeThickness,
    };

    setAnnotations((prev) => [...prev, annotation]);
    setHistory((prev) => [...prev, { type: 'annotation', id }]);
    setPendingLine(null);
    setLengthInput('');
  }, [pendingLine, lengthInput, activeColor, activeThickness, unit]);

  const cancelDraw = useCallback(() => {
    setDrawStart(null);
    setCursorPos(null);
    setPendingLine(null);
    setLengthInput('');
  }, []);

  // ─── Undo ───────────────────────────────────────────────

  const undo = useCallback(() => {
    if (history.length > 0) {
      const last = history[history.length - 1];
      if (last.type === 'annotation') {
        setAnnotations((prev) => prev.filter((a) => a.id !== last.id));
      } else {
        setStrokes((prev) => prev.filter((s) => s.id !== last.id));
      }
      setHistory((prev) => prev.slice(0, -1));
    } else {
      // Fallback: undo last annotation (for annotations not tracked in history)
      setAnnotations((prev) => prev.slice(0, -1));
    }
  }, [history]);

  const clearAll = useCallback(() => {
    setAnnotations([]);
    setStrokes([]);
    setHistory([]);
  }, []);

  const deleteAnnotation = useCallback((id: string) => {
    setAnnotations((prev) => prev.filter((a) => a.id !== id));
    setHistory((prev) => prev.filter((h) => h.id !== id));
  }, []);

  const handleDone = useCallback(() => {
    onSave(
      annotations,
      strokes,
      resolvedCanvasMode,
      resolvedCanvasMode === 'image_and_canvas' ? imgTransform : undefined
    );
    onClose();
  }, [annotations, strokes, resolvedCanvasMode, imgTransform, onSave, onClose]);

  // ─── Keyboard shortcuts ─────────────────────────────────

  useEffect(() => {
    if (!open) return;
    const handler = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (pendingLine) cancelDraw();
        else if (drawStart) cancelDraw();
        else onClose();
      }
      if (e.key === 'Enter' && pendingLine) confirmLength();
      if ((e.metaKey || e.ctrlKey) && e.key === 'z') {
        e.preventDefault();
        undo();
      }
    };
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, [open, pendingLine, drawStart, cancelDraw, confirmLength, undo, onClose]);

  if (!open) return null;

  // ─── SVG helpers ────────────────────────────────────────

  const midpoint = (a: FloorPlanPoint, b: FloorPlanPoint) => ({
    x: (a.x + b.x) / 2,
    y: (a.y + b.y) / 2,
  });

  const tickEndcap = (start: FloorPlanPoint, end: FloorPlanPoint) => {
    const dx = end.x - start.x;
    const dy = end.y - start.y;
    const len = Math.sqrt(dx * dx + dy * dy);
    if (len === 0) return { px: 0, py: 0 };
    const scale = 1.5;
    return { px: (-dy / len) * scale, py: (dx / len) * scale };
  };

  const isVertical = (start: FloorPlanPoint, end: FloorPlanPoint) => {
    const dx = Math.abs(end.x - start.x);
    const dy = Math.abs(end.y - start.y);
    return dy > dx * 1.5;
  };

  const renderStroke = (stroke: FreehandStroke, isPreview = false) => {
    if (stroke.points.length < 2) return null;
    const hasPressure = stroke.points.some((p) => p.pressure !== undefined && p.pressure !== 0.5);
    if (hasPressure) {
      return stroke.points.slice(1).map((pt, i) => {
        const prev = stroke.points[i];
        const pressure = pt.pressure ?? 0.5;
        const width = (stroke.thickness ?? 1) * (0.3 + pressure * 0.7);
        return (
          <line
            key={`${stroke.id}-seg-${i}`}
            x1={prev.x} y1={prev.y} x2={pt.x} y2={pt.y}
            stroke={stroke.color ?? DEFAULT_COLOR}
            strokeWidth={width}
            strokeLinecap="round"
            opacity={isPreview ? 0.6 : 1}
          />
        );
      });
    }
    const pointsStr = stroke.points.map((p) => `${p.x},${p.y}`).join(' ');
    return (
      <polyline
        key={stroke.id}
        points={pointsStr}
        fill="none"
        stroke={stroke.color ?? DEFAULT_COLOR}
        strokeWidth={stroke.thickness ?? 1}
        strokeLinecap="round"
        strokeLinejoin="round"
        opacity={isPreview ? 0.6 : 1}
      />
    );
  };

  const showImage = resolvedCanvasMode === 'image_annotation' || resolvedCanvasMode === 'image_and_canvas';
  const showWhiteCanvas = resolvedCanvasMode === 'blank_canvas' || resolvedCanvasMode === 'image_and_canvas';

  return (
    <div className="fixed inset-0 z-50 flex flex-col bg-background">
      {/* Toolbar */}
      {!readOnly && (
        <div className="border-b bg-background/95 backdrop-blur-sm shrink-0">
          <div className="flex items-center justify-between px-4 py-3">
            <div className="flex items-center gap-2">
              {/* Tool buttons */}
              <Button
                size="sm"
                variant={mode === 'freehand' ? 'default' : 'outline'}
                onClick={() => { setMode('freehand'); cancelDraw(); }}
                className="gap-1.5"
              >
                <Pencil className="size-4" />
                Draw
              </Button>
              <Button
                size="sm"
                variant={mode === 'draw' ? 'default' : 'outline'}
                onClick={() => { setMode('draw'); cancelDraw(); }}
                className="gap-1.5"
              >
                <Ruler className="size-4" />
                Measure
              </Button>
              <Button
                size="sm"
                variant={mode === 'select' ? 'default' : 'outline'}
                onClick={() => { setMode('select'); cancelDraw(); }}
                className="gap-1.5"
              >
                <MousePointer className="size-4" />
                Select
              </Button>
              <div className="w-px h-6 bg-border mx-1" />
              {/* Color picker */}
              <div className="flex items-center gap-1.5">
                {ANNOTATION_COLORS.map((c) => (
                  <button
                    key={c.value}
                    title={c.label}
                    onClick={() => setActiveColor(c.value)}
                    className="size-6 rounded-full border-2 transition-transform hover:scale-110"
                    style={{
                      backgroundColor: c.value,
                      borderColor: activeColor === c.value ? 'white' : 'transparent',
                      transform: activeColor === c.value ? 'scale(1.15)' : undefined,
                    }}
                  />
                ))}
              </div>
              <div className="w-px h-6 bg-border mx-1" />
              {/* Thickness picker */}
              <div className="flex items-center gap-1">
                {THICKNESS_OPTIONS.map((t) => (
                  <button
                    key={t.value}
                    title={t.label}
                    onClick={() => setActiveThickness(t.value)}
                    className={`flex items-center justify-center size-7 rounded transition-colors ${
                      activeThickness === t.value
                        ? 'bg-primary/20 ring-1 ring-primary'
                        : 'hover:bg-secondary'
                    }`}
                  >
                    <div
                      className="rounded-full"
                      style={{
                        width: `${12 + t.value * 8}px`,
                        height: `${1 + t.value * 1.5}px`,
                        backgroundColor: activeColor,
                      }}
                    />
                  </button>
                ))}
              </div>
              <div className="w-px h-6 bg-border mx-1" />
              <Button
                size="sm"
                variant="outline"
                onClick={undo}
                disabled={annotations.length === 0 && strokes.length === 0}
                className="gap-1.5"
              >
                <Undo2 className="size-4" />
                Undo
              </Button>
              <Button
                size="sm"
                variant="outline"
                onClick={clearAll}
                disabled={annotations.length === 0 && strokes.length === 0}
                className="gap-1.5 text-destructive hover:text-destructive"
              >
                <Trash2 className="size-4" />
                Clear All
              </Button>
              {resolvedCanvasMode === 'image_and_canvas' && (
                <div className="flex items-center gap-1 px-2 py-1 bg-secondary rounded text-xs text-muted-foreground">
                  <Move className="size-3" />
                  Pinch to resize image
                </div>
              )}
            </div>
            <div className="flex items-center gap-2">
              <Button size="sm" variant="ghost" onClick={onClose}>
                Cancel
              </Button>
              <Button size="sm" onClick={handleDone} className="gap-1.5">
                <Check className="size-4" />
                Done
              </Button>
            </div>
          </div>
          {mode === 'draw' && drawStart && (
            <div className="px-4 pb-2">
              <p className="text-xs text-muted-foreground">
                Click second point to complete the measurement line
              </p>
            </div>
          )}
          {mode === 'freehand' && (
            <div className="px-4 pb-2">
              <p className="text-xs text-muted-foreground">
                Draw with finger, stylus, or mouse — release to finish stroke
              </p>
            </div>
          )}
        </div>
      )}

      {/* Read-only close button */}
      {readOnly && (
        <div className="border-b bg-background/95 backdrop-blur-sm shrink-0">
          <div className="flex items-center justify-between px-4 py-3">
            <p className="text-sm font-medium">Floor Plan Annotations</p>
            <div className="flex items-center gap-2">
              <div className="flex items-center rounded-md border border-border overflow-hidden">
                <button
                  onClick={() => setUnit('cm')}
                  className={`px-2 py-1 text-xs font-medium transition-colors ${
                    unit === 'cm' ? 'bg-primary text-primary-foreground' : 'hover:bg-secondary'
                  }`}
                >
                  cm
                </button>
                <button
                  onClick={() => setUnit('m')}
                  className={`px-2 py-1 text-xs font-medium transition-colors ${
                    unit === 'm' ? 'bg-primary text-primary-foreground' : 'hover:bg-secondary'
                  }`}
                >
                  m
                </button>
              </div>
              <Button size="sm" variant="ghost" onClick={onClose}>
                <X className="size-4" />
              </Button>
            </div>
          </div>
        </div>
      )}

      {/* Canvas area */}
      <div className="flex-1 flex items-center justify-center p-4 overflow-auto bg-secondary/30">
        <div
          ref={containerRef}
          className="relative inline-block max-w-full max-h-full"
          style={showWhiteCanvas ? { width: '100%', maxWidth: '1200px', aspectRatio: '4/3' } : undefined}
        >
          {/* Background for blank/image+canvas modes */}
          {showWhiteCanvas && (
            <div className="absolute inset-0 bg-white rounded-lg" />
          )}

          {/* Full-bleed image for image_annotation mode */}
          {resolvedCanvasMode === 'image_annotation' && imageUrl && (
            /* eslint-disable-next-line @next/next/no-img-element */
            <img
              src={imageUrl}
              alt="Floor plan"
              className="max-w-full max-h-[calc(100vh-80px)] object-contain rounded-lg"
              draggable={false}
            />
          )}

          {/* Blank canvas placeholder to establish dimensions */}
          {showWhiteCanvas && !imageUrl && (
            <div className="w-full" style={{ aspectRatio: '4/3' }} />
          )}
          {showWhiteCanvas && imageUrl && (
            <div className="w-full" style={{ aspectRatio: '4/3' }} />
          )}

          {/* SVG overlay */}
          <svg
            ref={svgRef}
            className="absolute inset-0 w-full h-full"
            viewBox="0 0 100 75"
            preserveAspectRatio={resolvedCanvasMode === 'image_annotation' ? 'none' : 'xMidYMid meet'}
            style={{
              cursor: mode === 'freehand' && !readOnly ? 'crosshair' :
                mode === 'draw' && !readOnly ? 'crosshair' :
                mode === 'select' && resolvedCanvasMode === 'image_and_canvas' ? 'grab' : 'default',
              touchAction: 'none',
            }}
            onPointerDown={handlePointerDown}
            onPointerMove={handlePointerMove}
            onPointerUp={handlePointerUp}
            onPointerCancel={handlePointerUp}
          >
            {/* Grid for blank/image+canvas */}
            {showWhiteCanvas && (
              <g opacity={0.08}>
                {Array.from({ length: 20 }, (_, i) => (
                  <line key={`gv-${i}`} x1={i * 5} y1={0} x2={i * 5} y2={75} stroke="#999" strokeWidth={0.15} />
                ))}
                {Array.from({ length: 15 }, (_, i) => (
                  <line key={`gh-${i}`} x1={0} y1={i * 5} x2={100} y2={i * 5} stroke="#999" strokeWidth={0.15} />
                ))}
              </g>
            )}

            {/* Image in image+canvas mode (positioned) */}
            {resolvedCanvasMode === 'image_and_canvas' && imageUrl && (
              <>
                <image
                  href={imageUrl}
                  x={imgTransform.x}
                  y={imgTransform.y}
                  width={imgTransform.width}
                  height={imgTransform.height}
                  preserveAspectRatio="xMidYMid meet"
                  style={{ pointerEvents: 'none' }}
                />
                <rect
                  x={imgTransform.x}
                  y={imgTransform.y}
                  width={imgTransform.width}
                  height={imgTransform.height}
                  fill="none"
                  stroke="#3b82f6"
                  strokeWidth={0.3}
                  strokeDasharray="1.5 1"
                  opacity={0.4}
                />
              </>
            )}

            {/* Saved freehand strokes */}
            {strokes.map((stroke) => renderStroke(stroke))}

            {/* Active freehand stroke being drawn */}
            {drawingStroke && drawingStroke.length > 1 && renderStroke({
              id: 'preview',
              points: drawingStroke,
              color: activeColor,
              thickness: activeThickness,
            }, true)}

            {/* Completed measurement annotations */}
            {annotations.map((ann) => {
              const color = ann.color || DEFAULT_COLOR;
              const sw = ann.thickness || DEFAULT_THICKNESS;
              const tick = tickEndcap(ann.start, ann.end);
              const mid = midpoint(ann.start, ann.end);
              const isSelected = selectedId === ann.id;
              const vertical = isVertical(ann.start, ann.end);
              return (
                <g key={ann.id}>
                  <line
                    x1={ann.start.x} y1={ann.start.y} x2={ann.end.x} y2={ann.end.y}
                    stroke={color} strokeWidth={0.4 * sw} vectorEffect="non-scaling-stroke"
                  />
                  <line
                    x1={ann.start.x - tick.px} y1={ann.start.y - tick.py}
                    x2={ann.start.x + tick.px} y2={ann.start.y + tick.py}
                    stroke={color} strokeWidth={0.3 * sw} vectorEffect="non-scaling-stroke"
                  />
                  <line
                    x1={ann.end.x - tick.px} y1={ann.end.y - tick.py}
                    x2={ann.end.x + tick.px} y2={ann.end.y + tick.py}
                    stroke={color} strokeWidth={0.3 * sw} vectorEffect="non-scaling-stroke"
                  />
                  <g transform={vertical ? `rotate(-90, ${mid.x}, ${mid.y})` : undefined}>
                    <rect
                      x={mid.x - 5} y={mid.y - 1.8} width={10} height={3.6} rx={0.5}
                      fill="rgba(20,20,20,0.85)"
                    />
                    <text
                      x={mid.x} y={mid.y + 0.6}
                      textAnchor="middle" fill={color} fontSize="2" fontWeight="600"
                    >
                      {formatLength(ann)}
                    </text>
                  </g>
                  {mode === 'select' && !readOnly && isSelected && (
                    <g
                      style={{ cursor: 'pointer' }}
                      onClick={(e) => { e.stopPropagation(); deleteAnnotation(ann.id); }}
                    >
                      <circle cx={mid.x + 5} cy={mid.y} r={1.5} fill="#ef4444" />
                      <text x={mid.x + 5} y={mid.y + 0.6} textAnchor="middle" fill="white" fontSize="1.8" fontWeight="bold">
                        x
                      </text>
                    </g>
                  )}
                  {mode === 'select' && !readOnly && (
                    <line
                      x1={ann.start.x} y1={ann.start.y} x2={ann.end.x} y2={ann.end.y}
                      stroke="transparent" strokeWidth="3"
                      onClick={(e) => { e.stopPropagation(); setSelectedId(selectedId === ann.id ? null : ann.id); }}
                      style={{ cursor: 'pointer' }}
                    />
                  )}
                </g>
              );
            })}

            {/* Drawing in progress - start dot */}
            {drawStart && (
              <circle cx={drawStart.x} cy={drawStart.y} r="1" fill={activeColor}>
                <animate attributeName="r" values="0.8;1.3;0.8" dur="1.2s" repeatCount="indefinite" />
              </circle>
            )}

            {/* Drawing in progress - dashed line to cursor */}
            {drawStart && cursorPos && (
              <line
                x1={drawStart.x} y1={drawStart.y} x2={cursorPos.x} y2={cursorPos.y}
                stroke={activeColor} strokeWidth="0.3" strokeDasharray="1 0.5"
                vectorEffect="non-scaling-stroke"
              />
            )}

            {/* Pending line (awaiting length input) */}
            {pendingLine && (
              <>
                <line
                  x1={pendingLine.start.x} y1={pendingLine.start.y}
                  x2={pendingLine.end.x} y2={pendingLine.end.y}
                  stroke={activeColor} strokeWidth="0.4" strokeDasharray="1 0.5"
                  vectorEffect="non-scaling-stroke"
                />
                <circle cx={pendingLine.start.x} cy={pendingLine.start.y} r="0.8" fill={activeColor} />
                <circle cx={pendingLine.end.x} cy={pendingLine.end.y} r="0.8" fill={activeColor} />
              </>
            )}
          </svg>

          {/* Length input popover */}
          {pendingLine && (
            <div
              className="absolute z-10 flex items-center gap-1.5 bg-background border rounded-lg shadow-lg p-2"
              style={{
                left: `${(pendingLine.start.x + pendingLine.end.x) / 2}%`,
                top: `${(pendingLine.start.y + pendingLine.end.y) / 2}%`,
                transform: 'translate(-50%, -50%)',
              }}
            >
              <div className="flex items-center rounded-md border border-border overflow-hidden shrink-0">
                <button
                  onClick={() => setUnit('cm')}
                  className={`px-2 py-1 text-xs font-medium transition-colors ${
                    unit === 'cm' ? 'bg-primary text-primary-foreground' : 'hover:bg-secondary'
                  }`}
                >
                  cm
                </button>
                <button
                  onClick={() => setUnit('m')}
                  className={`px-2 py-1 text-xs font-medium transition-colors ${
                    unit === 'm' ? 'bg-primary text-primary-foreground' : 'hover:bg-secondary'
                  }`}
                >
                  m
                </button>
              </div>
              <Input
                type="number"
                min={0}
                step={0.01}
                value={lengthInput}
                onChange={(e) => setLengthInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') confirmLength();
                  if (e.key === 'Escape') cancelDraw();
                }}
                placeholder={unit === 'cm' ? 'cm' : 'meters'}
                className="w-24 h-8 text-sm"
                autoFocus
              />
              <Button
                size="icon"
                className="size-8 shrink-0"
                onClick={confirmLength}
                disabled={!lengthInput || parseFloat(lengthInput) <= 0}
              >
                <Check className="size-4" />
              </Button>
              <Button
                size="icon"
                variant="ghost"
                className="size-8 shrink-0"
                onClick={cancelDraw}
              >
                <X className="size-4" />
              </Button>
            </div>
          )}
        </div>
      </div>

      {/* Bottom status bar */}
      {!readOnly && (
        <div className="border-t bg-background/95 backdrop-blur-sm shrink-0 px-4 py-2">
          <p className="text-xs text-muted-foreground">
            {annotations.length} measurement{annotations.length !== 1 ? 's' : ''}
            {' · '}{strokes.length} stroke{strokes.length !== 1 ? 's' : ''}
            {mode === 'draw' && ' — Click two points to draw a measurement line'}
            {mode === 'freehand' && ' — Draw freely, release to finish'}
            {mode === 'select' && ' — Click a line to select it'}
          </p>
        </div>
      )}
    </div>
  );
}
