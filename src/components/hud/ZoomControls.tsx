import { Minus, Plus } from 'lucide-react';
import { useGraphStore } from '../../store/useGraphStore';

export function ZoomControls() {
  const zoomRatio = useGraphStore((s) => s.zoomRatio);
  const language = useGraphStore((s) => s.language);
  const requestZoomRatio = useGraphStore((s) => s.requestZoomRatio);
  const fitAllToView = useGraphStore((s) => s.fitAllToView);

  const stepZoom = (delta: number) => {
    requestZoomRatio(Math.max(0, Math.min(100, zoomRatio + delta)));
  };

  return (
    <div className="pointer-events-auto fixed left-4 top-1/2 z-20 flex -translate-y-1/2 flex-col items-center gap-1.5 rounded-2xl border border-white/10 bg-[#131722]/90 px-1.5 py-2 shadow-xl backdrop-blur-xl">
      <button
        type="button"
        onClick={() => stepZoom(10)}
        title={language === 'tr' ? 'Yakınlaştır' : 'Zoom In'}
        className="flex h-6 w-6 items-center justify-center rounded-lg text-slate-300 transition hover:bg-white/10 hover:text-white"
      >
        <Plus className="h-3.5 w-3.5" />
      </button>

      {/* Vertical Zoom Slider */}
      <div className="relative flex h-28 w-6 items-center justify-center">
        <input
          type="range"
          min={0}
          max={100}
          value={zoomRatio}
          onChange={(e) => requestZoomRatio(Number(e.target.value))}
          aria-label="Zoom"
          style={{ writingMode: 'vertical-lr', direction: 'rtl' }}
          className="h-24 w-1.5 cursor-pointer appearance-none rounded-full bg-white/15 accent-blue-500"
        />
      </div>

      {/* Optimal "Fit All" Dot Button */}
      <button
        type="button"
        onClick={fitAllToView}
        title={
          language === 'tr'
            ? 'Optimal Görünüm (Tümünü Sığdır)'
            : 'Optimal View (Fit All)'
        }
        className="group flex h-6 w-6 items-center justify-center rounded-lg transition hover:bg-blue-500/20"
      >
        <span className="h-2.5 w-2.5 rounded-full bg-blue-400 ring-2 ring-blue-400/30 transition group-hover:scale-110 group-hover:bg-blue-300" />
      </button>

      <button
        type="button"
        onClick={() => stepZoom(-10)}
        title={language === 'tr' ? 'Uzaklaştır' : 'Zoom Out'}
        className="flex h-6 w-6 items-center justify-center rounded-lg text-slate-300 transition hover:bg-white/10 hover:text-white"
      >
        <Minus className="h-3.5 w-3.5" />
      </button>
    </div>
  );
}
