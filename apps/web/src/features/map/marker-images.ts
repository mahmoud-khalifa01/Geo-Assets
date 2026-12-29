import type { Map as MapLibre } from 'maplibre-gl';
import { AssetStatus, type AssetStatusType } from '@geo-assets/shared';
import { STATUS_SHAPES } from '../../components/status-shapes';

const STATUS_COLOURS: Record<AssetStatusType, string> = {
  [AssetStatus.good]: '#067647',
  [AssetStatus.needsMaintenance]: '#b54708',
  [AssetStatus.outOfService]: '#b42318',
};
const NAVY = '#17365d';
const RATIO = 2;
const MARKER_SIZE = 32;
const CLUSTER_PREFIX = 'cluster-';

export const markerImage = (status: AssetStatusType) => `status-${status}`;

function draw(size: number, paint: (context: CanvasRenderingContext2D) => void): ImageData {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = size * RATIO;
  const context = canvas.getContext('2d') as CanvasRenderingContext2D;
  context.scale(RATIO, RATIO);
  paint(context);
  return context.getImageData(0, 0, canvas.width, canvas.height);
}

const drawStatus = (status: AssetStatusType) =>
  draw(MARKER_SIZE, (context) => {
    const { shape, glyph } = STATUS_SHAPES[status];
    context.translate(3, 3);
    context.scale((MARKER_SIZE - 6) / 20, (MARKER_SIZE - 6) / 20);
    context.lineJoin = context.lineCap = 'round';
    context.strokeStyle = '#fff';
    // White outline first, so that markers stand out on any base map.
    context.lineWidth = 4;
    context.stroke(new Path2D(shape));
    context.fillStyle = STATUS_COLOURS[status];
    context.fill(new Path2D(shape));
    context.lineWidth = 2;
    context.stroke(new Path2D(glyph));
  });

function drawCluster(label: string): ImageData {
  const count = Number.parseFloat(label) * (label.endsWith('k') ? 1000 : 1);
  const size = count >= 1000 ? 56 : count >= 100 ? 48 : 40;
  return draw(size, (context) => {
    context.beginPath();
    context.arc(size / 2, size / 2, size / 2 - 2, 0, 2 * Math.PI);
    context.fillStyle = NAVY;
    context.fill();
    context.lineWidth = 3;
    context.strokeStyle = '#fff';
    context.stroke();
    context.fillStyle = '#fff';
    context.font = `700 14px 'Cairo Variable', sans-serif`;
    context.textAlign = 'center';
    context.textBaseline = 'middle';
    context.fillText(label, size / 2, size / 2 + 1);
  });
}

/**
 * Counts are drawn as images in the application's own font. MapLibre text would need a glyph
 * server, which a raster base map does not have.
 */
export const CLUSTER_IMAGE = ['concat', CLUSTER_PREFIX, ['get', 'point_count_abbreviated']];

/** Safe to call again after the style was replaced. */
export function addMarkerImages(map: MapLibre): () => void {
  for (const status of Object.values(AssetStatus)) {
    if (!map.hasImage(markerImage(status))) {
      map.addImage(markerImage(status), drawStatus(status), { pixelRatio: RATIO });
    }
  }
  const addCluster = ({ id }: { id: string }) => {
    if (!id.startsWith(CLUSTER_PREFIX) || map.hasImage(id)) return;
    map.addImage(id, drawCluster(id.slice(CLUSTER_PREFIX.length)), { pixelRatio: RATIO });
  };
  map.on('styleimagemissing', addCluster);
  return () => map.off('styleimagemissing', addCluster);
}
