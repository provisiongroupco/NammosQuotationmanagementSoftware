'use client';

import { FloorPlanAnnotation, FloorPlanPoint, FreehandStroke, MeasurementUnit, ImageTransform } from '@/types';

const DEFAULT_COLOR = '#C4A962';
const DEFAULT_THICKNESS = 1;

interface Props {
  imageUrl?: string;
  annotations: FloorPlanAnnotation[];
  freehandStrokes?: FreehandStroke[];
  imageTransform?: ImageTransform;
  className?: string;
  displayUnit?: MeasurementUnit;
}

export function FloorPlanAnnotationViewer({
  imageUrl,
  annotations,
  freehandStrokes = [],
  imageTransform,
  className = '',
  displayUnit,
}: Props) {
  const formatLength = (ann: FloorPlanAnnotation) => {
    const target = displayUnit || ann.unit || 'm';
    const storedUnit = ann.unit || 'm';
    let value = ann.measurement;
    if (storedUnit !== target) {
      value = storedUnit === 'm' ? value * 100 : value / 100;
    }
    return target === 'cm' ? `${value.toFixed(0)}cm` : `${value.toFixed(2)}m`;
  };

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

  const hasContent = annotations.length > 0 || freehandStrokes.length > 0;
  const showWhiteCanvas = !imageUrl || !!imageTransform;

  return (
    <div className={`relative inline-block ${className}`}>
      {/* Image: full bleed (no imageTransform) or positioned (with imageTransform) */}
      {imageUrl && !imageTransform && (
        /* eslint-disable-next-line @next/next/no-img-element */
        <img
          src={imageUrl}
          alt="Floor plan"
          className="w-full h-full object-contain"
        />
      )}

      {/* White background for blank canvas or image+canvas */}
      {showWhiteCanvas && (
        <div className="w-full bg-white rounded" style={{ aspectRatio: '4/3' }} />
      )}

      {(hasContent || (imageUrl && imageTransform)) && (
        <svg
          className="absolute inset-0 w-full h-full pointer-events-none"
          viewBox={showWhiteCanvas ? '0 0 100 75' : '0 0 100 100'}
          preserveAspectRatio={showWhiteCanvas ? 'xMidYMid meet' : 'none'}
        >
          {/* Grid for blank canvas */}
          {showWhiteCanvas && (
            <g opacity={0.06}>
              {Array.from({ length: 20 }, (_, i) => (
                <line key={`gv-${i}`} x1={i * 5} y1={0} x2={i * 5} y2={75} stroke="#999" strokeWidth={0.15} />
              ))}
              {Array.from({ length: 15 }, (_, i) => (
                <line key={`gh-${i}`} x1={0} y1={i * 5} x2={100} y2={i * 5} stroke="#999" strokeWidth={0.15} />
              ))}
            </g>
          )}

          {/* Positioned image in image+canvas mode */}
          {imageUrl && imageTransform && (
            <image
              href={imageUrl}
              x={imageTransform.x}
              y={imageTransform.y}
              width={imageTransform.width}
              height={imageTransform.height}
              preserveAspectRatio="xMidYMid meet"
            />
          )}

          {/* Freehand strokes */}
          {freehandStrokes.map((stroke) => {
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
              />
            );
          })}

          {/* Measurement annotations */}
          {annotations.map((ann) => {
            const color = ann.color || DEFAULT_COLOR;
            const sw = ann.thickness || DEFAULT_THICKNESS;
            const tick = tickEndcap(ann.start, ann.end);
            const mid = midpoint(ann.start, ann.end);
            const vertical = isVertical(ann.start, ann.end);
            return (
              <g key={ann.id}>
                <line
                  x1={ann.start.x} y1={ann.start.y} x2={ann.end.x} y2={ann.end.y}
                  stroke={color} strokeWidth={0.5 * sw}
                />
                <line
                  x1={ann.start.x - tick.px} y1={ann.start.y - tick.py}
                  x2={ann.start.x + tick.px} y2={ann.start.y + tick.py}
                  stroke={color} strokeWidth={0.4 * sw}
                />
                <line
                  x1={ann.end.x - tick.px} y1={ann.end.y - tick.py}
                  x2={ann.end.x + tick.px} y2={ann.end.y + tick.py}
                  stroke={color} strokeWidth={0.4 * sw}
                />
                <g transform={vertical ? `rotate(-90, ${mid.x}, ${mid.y})` : undefined}>
                  <rect
                    x={mid.x - 7} y={mid.y - 2.2} width={14} height={4.4} rx={0.6}
                    fill="rgba(20,20,20,0.85)"
                  />
                  <text
                    x={mid.x} y={mid.y + 0.8}
                    textAnchor="middle" fill={color} fontSize="2.5" fontWeight="600"
                  >
                    {formatLength(ann)}
                  </text>
                </g>
              </g>
            );
          })}
        </svg>
      )}
    </div>
  );
}
