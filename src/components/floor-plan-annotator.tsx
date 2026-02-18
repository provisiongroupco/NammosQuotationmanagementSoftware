'use client';

import { useState, useRef, useCallback, useEffect } from 'react';
import { FloorPlanAnnotation, FloorPlanPoint, MeasurementUnit } from '@/types';
import { v4 as uuidv4 } from 'uuid';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import {
  Ruler,
  MousePointer,
  Undo2,
  Trash2,
  X,
  Check,
} from 'lucide-react';

type Mode = 'select' | 'draw';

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

interface Props {
  open: boolean;
  onClose: () => void;
  imageUrl: string;
  annotations: FloorPlanAnnotation[];
  onSave: (annotations: FloorPlanAnnotation[]) => void;
  readOnly?: boolean;
}

export function FloorPlanAnnotator({
  open,
  onClose,
  imageUrl,
  annotations: initialAnnotations,
  onSave,
  readOnly = false,
}: Props) {
  const [annotations, setAnnotations] = useState<FloorPlanAnnotation[]>(initialAnnotations);
  const [mode, setMode] = useState<Mode>(readOnly ? 'select' : 'draw');
  const [drawStart, setDrawStart] = useState<FloorPlanPoint | null>(null);
  const [cursorPos, setCursorPos] = useState<FloorPlanPoint | null>(null);
  const [pendingLine, setPendingLine] = useState<{ start: FloorPlanPoint; end: FloorPlanPoint } | null>(null);
  const [lengthInput, setLengthInput] = useState('');
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [activeColor, setActiveColor] = useState(DEFAULT_COLOR);
  const [activeThickness, setActiveThickness] = useState(DEFAULT_THICKNESS);
  const [unit, setUnit] = useState<MeasurementUnit>('cm');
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
  }, [initialAnnotations]);

  const getPercentPoint = useCallback((e: React.MouseEvent<SVGSVGElement>): FloorPlanPoint => {
    const svg = e.currentTarget;
    const rect = svg.getBoundingClientRect();
    return {
      x: ((e.clientX - rect.left) / rect.width) * 100,
      y: ((e.clientY - rect.top) / rect.height) * 100,
    };
  }, []);

  const handleSvgClick = useCallback(
    (e: React.MouseEvent<SVGSVGElement>) => {
      if (readOnly) return;
      if (mode === 'select') {
        setSelectedId(null);
        return;
      }
      if (mode !== 'draw') return;

      const pt = getPercentPoint(e);

      if (!drawStart) {
        // First click - set start point
        setDrawStart(pt);
      } else {
        // Second click - set end point, show length input
        setPendingLine({ start: drawStart, end: pt });
        setDrawStart(null);
        setCursorPos(null);
        setLengthInput('');
      }
    },
    [readOnly, mode, drawStart, getPercentPoint]
  );

  const handleSvgMouseMove = useCallback(
    (e: React.MouseEvent<SVGSVGElement>) => {
      if (readOnly) return;
      if (mode === 'draw' && drawStart) {
        setCursorPos(getPercentPoint(e));
      }
    },
    [readOnly, mode, drawStart, getPercentPoint]
  );

  const confirmLength = useCallback(() => {
    if (!pendingLine) return;
    const inputValue = parseFloat(lengthInput);
    if (!inputValue || inputValue <= 0) return;

    const annotation: FloorPlanAnnotation = {
      id: uuidv4(),
      start: pendingLine.start,
      end: pendingLine.end,
      measurement: inputValue,
      unit,
      color: activeColor,
      thickness: activeThickness,
    };

    setAnnotations((prev) => [...prev, annotation]);
    setPendingLine(null);
    setLengthInput('');
  }, [pendingLine, lengthInput, activeColor, activeThickness, unit]);

  const cancelDraw = useCallback(() => {
    setDrawStart(null);
    setCursorPos(null);
    setPendingLine(null);
    setLengthInput('');
  }, []);

  const undo = useCallback(() => {
    setAnnotations((prev) => prev.slice(0, -1));
  }, []);

  const clearAll = useCallback(() => {
    setAnnotations([]);
  }, []);

  const deleteAnnotation = useCallback((id: string) => {
    setAnnotations((prev) => prev.filter((a) => a.id !== id));
  }, []);

  const handleDone = useCallback(() => {
    onSave(annotations);
    onClose();
  }, [annotations, onSave, onClose]);

  // Keyboard shortcuts
  useEffect(() => {
    if (!open) return;

    const handler = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (pendingLine) {
          cancelDraw();
        } else if (drawStart) {
          cancelDraw();
        } else {
          onClose();
        }
      }
      if (e.key === 'Enter' && pendingLine) {
        confirmLength();
      }
      if ((e.metaKey || e.ctrlKey) && e.key === 'z') {
        e.preventDefault();
        undo();
      }
    };

    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, [open, pendingLine, drawStart, cancelDraw, confirmLength, undo, onClose]);

  if (!open) return null;

  const midpoint = (a: FloorPlanPoint, b: FloorPlanPoint) => ({
    x: (a.x + b.x) / 2,
    y: (a.y + b.y) / 2,
  });

  // Perpendicular tick endcaps
  const tickEndcap = (start: FloorPlanPoint, end: FloorPlanPoint) => {
    const dx = end.x - start.x;
    const dy = end.y - start.y;
    const len = Math.sqrt(dx * dx + dy * dy);
    if (len === 0) return { px: 0, py: 0 };
    // Perpendicular direction, 1.5% of viewport
    const scale = 1.5;
    return { px: (-dy / len) * scale, py: (dx / len) * scale };
  };

  const isVertical = (start: FloorPlanPoint, end: FloorPlanPoint) => {
    const dx = Math.abs(end.x - start.x);
    const dy = Math.abs(end.y - start.y);
    return dy > dx * 1.5;
  };

  return (
    <div className="fixed inset-0 z-50 flex flex-col bg-background">
      {/* Toolbar */}
      {!readOnly && (
        <div className="border-b bg-background/95 backdrop-blur-sm shrink-0">
          <div className="flex items-center justify-between px-4 py-3">
            <div className="flex items-center gap-2">
              <Button
                size="sm"
                variant={mode === 'draw' ? 'default' : 'outline'}
                onClick={() => { setMode('draw'); cancelDraw(); }}
                className="gap-1.5"
              >
                <Ruler className="size-4" />
                Draw Line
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
              {/* Unit toggle */}
              <div className="flex items-center rounded-md border border-border overflow-hidden">
                <button
                  onClick={() => setUnit('cm')}
                  className={`px-2 py-1 text-xs font-medium transition-colors ${
                    unit === 'cm'
                      ? 'bg-primary text-primary-foreground'
                      : 'hover:bg-secondary'
                  }`}
                >
                  cm
                </button>
                <button
                  onClick={() => setUnit('m')}
                  className={`px-2 py-1 text-xs font-medium transition-colors ${
                    unit === 'm'
                      ? 'bg-primary text-primary-foreground'
                      : 'hover:bg-secondary'
                  }`}
                >
                  m
                </button>
              </div>
              <div className="w-px h-6 bg-border mx-1" />
              <Button
                size="sm"
                variant="outline"
                onClick={undo}
                disabled={annotations.length === 0}
                className="gap-1.5"
              >
                <Undo2 className="size-4" />
                Undo
              </Button>
              <Button
                size="sm"
                variant="outline"
                onClick={clearAll}
                disabled={annotations.length === 0}
                className="gap-1.5 text-destructive hover:text-destructive"
              >
                <Trash2 className="size-4" />
                Clear All
              </Button>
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
          {drawStart && (
            <div className="px-4 pb-2">
              <p className="text-xs text-muted-foreground">
                Click second point to complete the measurement line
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
                    unit === 'cm'
                      ? 'bg-primary text-primary-foreground'
                      : 'hover:bg-secondary'
                  }`}
                >
                  cm
                </button>
                <button
                  onClick={() => setUnit('m')}
                  className={`px-2 py-1 text-xs font-medium transition-colors ${
                    unit === 'm'
                      ? 'bg-primary text-primary-foreground'
                      : 'hover:bg-secondary'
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

      {/* Floor plan + SVG overlay */}
      <div className="flex-1 flex items-center justify-center p-4 overflow-auto bg-secondary/30">
        <div
          ref={containerRef}
          className="relative inline-block max-w-full max-h-full"
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={imageUrl}
            alt="Floor plan"
            className="max-w-full max-h-[calc(100vh-80px)] object-contain rounded-lg"
            draggable={false}
          />
          <svg
            className="absolute inset-0 w-full h-full"
            viewBox="0 0 100 100"
            preserveAspectRatio="none"
            style={{ cursor: mode === 'draw' && !readOnly ? 'crosshair' : 'default' }}
            onClick={handleSvgClick}
            onMouseMove={handleSvgMouseMove}
          >
            {/* Completed annotations */}
            {annotations.map((ann) => {
              const color = ann.color || DEFAULT_COLOR;
              const sw = ann.thickness || DEFAULT_THICKNESS;
              const tick = tickEndcap(ann.start, ann.end);
              const mid = midpoint(ann.start, ann.end);
              const isSelected = selectedId === ann.id;
              const vertical = isVertical(ann.start, ann.end);
              return (
                <g key={ann.id}>
                  {/* Main line */}
                  <line
                    x1={ann.start.x}
                    y1={ann.start.y}
                    x2={ann.end.x}
                    y2={ann.end.y}
                    stroke={color}
                    strokeWidth={0.4 * sw}
                    vectorEffect="non-scaling-stroke"
                  />
                  {/* Start tick */}
                  <line
                    x1={ann.start.x - tick.px}
                    y1={ann.start.y - tick.py}
                    x2={ann.start.x + tick.px}
                    y2={ann.start.y + tick.py}
                    stroke={color}
                    strokeWidth={0.3 * sw}
                    vectorEffect="non-scaling-stroke"
                  />
                  {/* End tick */}
                  <line
                    x1={ann.end.x - tick.px}
                    y1={ann.end.y - tick.py}
                    x2={ann.end.x + tick.px}
                    y2={ann.end.y + tick.py}
                    stroke={color}
                    strokeWidth={0.3 * sw}
                    vectorEffect="non-scaling-stroke"
                  />
                  {/* Label (rotated for vertical lines) */}
                  <g transform={vertical ? `rotate(-90, ${mid.x}, ${mid.y})` : undefined}>
                    <rect
                      x={mid.x - 5}
                      y={mid.y - 1.8}
                      width={10}
                      height={3.6}
                      rx={0.5}
                      fill="rgba(20,20,20,0.85)"
                    />
                    <text
                      x={mid.x}
                      y={mid.y + 0.6}
                      textAnchor="middle"
                      fill={color}
                      fontSize="2"
                      fontWeight="600"
                    >
                      {formatLength(ann)}
                    </text>
                  </g>
                  {/* Delete button on click (select mode only) */}
                  {mode === 'select' && !readOnly && isSelected && (
                    <g
                      style={{ cursor: 'pointer' }}
                      onClick={(e) => {
                        e.stopPropagation();
                        deleteAnnotation(ann.id);
                      }}
                    >
                      <circle cx={mid.x + 5} cy={mid.y} r={1.5} fill="#ef4444" />
                      <text
                        x={mid.x + 5}
                        y={mid.y + 0.6}
                        textAnchor="middle"
                        fill="white"
                        fontSize="1.8"
                        fontWeight="bold"
                      >
                        x
                      </text>
                    </g>
                  )}
                  {/* Invisible hit area for click selection */}
                  {mode === 'select' && !readOnly && (
                    <line
                      x1={ann.start.x}
                      y1={ann.start.y}
                      x2={ann.end.x}
                      y2={ann.end.y}
                      stroke="transparent"
                      strokeWidth="3"
                      onClick={(e) => {
                        e.stopPropagation();
                        setSelectedId(selectedId === ann.id ? null : ann.id);
                      }}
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
                x1={drawStart.x}
                y1={drawStart.y}
                x2={cursorPos.x}
                y2={cursorPos.y}
                stroke={activeColor}
                strokeWidth="0.3"
                strokeDasharray="1 0.5"
                vectorEffect="non-scaling-stroke"
              />
            )}

            {/* Pending line (awaiting length input) */}
            {pendingLine && (
              <>
                <line
                  x1={pendingLine.start.x}
                  y1={pendingLine.start.y}
                  x2={pendingLine.end.x}
                  y2={pendingLine.end.y}
                  stroke={activeColor}
                  strokeWidth="0.4"
                  strokeDasharray="1 0.5"
                  vectorEffect="non-scaling-stroke"
                />
                <circle cx={pendingLine.start.x} cy={pendingLine.start.y} r="0.8" fill={activeColor} />
                <circle cx={pendingLine.end.x} cy={pendingLine.end.y} r="0.8" fill={activeColor} />
              </>
            )}
          </svg>

          {/* Length input popover (positioned over the image) */}
          {pendingLine && (
            <div
              className="absolute z-10 flex items-center gap-1.5 bg-background border rounded-lg shadow-lg p-2"
              style={{
                left: `${(pendingLine.start.x + pendingLine.end.x) / 2}%`,
                top: `${(pendingLine.start.y + pendingLine.end.y) / 2}%`,
                transform: 'translate(-50%, -50%)',
              }}
            >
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
            {annotations.length} annotation{annotations.length !== 1 ? 's' : ''}
            {mode === 'draw' && ' — Click two points to draw a measurement line'}
            {mode === 'select' && ' — Click a line to select it, then click the red circle to delete'}
          </p>
        </div>
      )}
    </div>
  );
}
