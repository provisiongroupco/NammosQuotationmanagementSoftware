'use client';

import { FloorPlanAnnotation, FloorPlanPoint, MeasurementUnit } from '@/types';

const DEFAULT_COLOR = '#C4A962';
const DEFAULT_THICKNESS = 1;

interface Props {
  imageUrl: string;
  annotations: FloorPlanAnnotation[];
  className?: string;
  displayUnit?: MeasurementUnit;
}

export function FloorPlanAnnotationViewer({ imageUrl, annotations, className = '', displayUnit }: Props) {
  const formatLength = (ann: FloorPlanAnnotation) => {
    const target = displayUnit || ann.unit || 'm';
    const storedUnit = ann.unit || 'm';
    let value = ann.measurement;
    // Convert if display unit differs from stored unit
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

  return (
    <div className={`relative inline-block ${className}`}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={imageUrl}
        alt="Floor plan"
        className="w-full h-full object-contain"
      />
      {annotations.length > 0 && (
        <svg
          className="absolute inset-0 w-full h-full pointer-events-none"
          viewBox="0 0 100 100"
          preserveAspectRatio="none"
        >
          {annotations.map((ann) => {
            const color = ann.color || DEFAULT_COLOR;
            const sw = ann.thickness || DEFAULT_THICKNESS;
            const tick = tickEndcap(ann.start, ann.end);
            const mid = midpoint(ann.start, ann.end);
            const vertical = isVertical(ann.start, ann.end);
            return (
              <g key={ann.id}>
                <line
                  x1={ann.start.x}
                  y1={ann.start.y}
                  x2={ann.end.x}
                  y2={ann.end.y}
                  stroke={color}
                  strokeWidth={0.5 * sw}
                />
                <line
                  x1={ann.start.x - tick.px}
                  y1={ann.start.y - tick.py}
                  x2={ann.start.x + tick.px}
                  y2={ann.start.y + tick.py}
                  stroke={color}
                  strokeWidth={0.4 * sw}
                />
                <line
                  x1={ann.end.x - tick.px}
                  y1={ann.end.y - tick.py}
                  x2={ann.end.x + tick.px}
                  y2={ann.end.y + tick.py}
                  stroke={color}
                  strokeWidth={0.4 * sw}
                />
                <g transform={vertical ? `rotate(-90, ${mid.x}, ${mid.y})` : undefined}>
                  <rect
                    x={mid.x - 7}
                    y={mid.y - 2.2}
                    width={14}
                    height={4.4}
                    rx={0.6}
                    fill="rgba(20,20,20,0.85)"
                  />
                  <text
                    x={mid.x}
                    y={mid.y + 0.8}
                    textAnchor="middle"
                    fill={color}
                    fontSize="2.5"
                    fontWeight="600"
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
