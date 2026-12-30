import { useEffect, useRef, useState } from 'react';
import { Camera, Download, X, RefreshCw } from 'lucide-react';

interface CameraModalProps {
  open: boolean;
  onClose: () => void;
}

export function CameraModal({ open, onClose }: CameraModalProps) {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [snapshot, setSnapshot] = useState<string | null>(null);
  const [facingMode, setFacingMode] = useState<'environment' | 'user'>('environment');

  useEffect(() => {
    if (!open) {
      if (streamRef.current) {
        streamRef.current.getTracks().forEach((t) => t.stop());
        streamRef.current = null;
      }
      setSnapshot(null);
      setError(null);
      return;
    }

    let cancelled = false;
    const startCamera = async () => {
      setError(null);
      if (!navigator.mediaDevices?.getUserMedia) {
        setError('Camera access is not available in this browser.');
        return;
      }
      try {
        if (streamRef.current) {
          streamRef.current.getTracks().forEach((t) => t.stop());
        }
        const stream = await navigator.mediaDevices.getUserMedia({
          video: { facingMode },
          audio: false,
        });
        if (cancelled) {
          stream.getTracks().forEach((t) => t.stop());
          return;
        }
        streamRef.current = stream;
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          await videoRef.current.play().catch(() => undefined);
        }
      } catch {
        if (!cancelled) {
          setError('Camera permission denied or no camera detected.');
        }
      }
    };

    startCamera();

    return () => {
      cancelled = true;
      if (streamRef.current) {
        streamRef.current.getTracks().forEach((t) => t.stop());
        streamRef.current = null;
      }
    };
  }, [open, facingMode]);

  if (!open) return null;

  const handleCapture = () => {
    const video = videoRef.current;
    if (!video || !video.videoWidth) return;
    const canvas = document.createElement('canvas');
    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.drawImage(video, 0, 0);
    setSnapshot(canvas.toDataURL('image/png'));
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 p-4 backdrop-blur-sm">
      <div className="w-full max-w-lg overflow-hidden rounded-2xl border border-sky-400/25 bg-[#070d18]">
        <div className="flex items-center justify-between border-b border-sky-400/15 px-5 py-3.5">
          <div className="flex items-center gap-2.5 text-sm font-medium text-sky-100">
            <Camera className="h-4 w-4 text-sky-400" />
            <span>Camera View</span>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close camera"
            className="flex h-10 w-10 items-center justify-center rounded-lg text-slate-300 hover:bg-sky-500/10 hover:text-white transition-colors"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="relative aspect-[4/3] w-full bg-black">
          {error ? (
            <div className="flex h-full flex-col items-center justify-center px-6 text-center">
              <p className="text-sm text-sky-100">{error}</p>
              <p className="mt-2 text-xs text-slate-400">Allow camera permission in your browser settings to capture photos.</p>
            </div>
          ) : snapshot ? (
            <img src={snapshot} alt="Captured photo" className="h-full w-full object-cover" />
          ) : (
            <video ref={videoRef} playsInline muted className="h-full w-full object-cover" />
          )}
        </div>

        <div className="flex items-center justify-between gap-3 px-5 py-4">
          {snapshot ? (
            <>
              <button
                type="button"
                onClick={() => setSnapshot(null)}
                className="min-h-[44px] rounded-xl border border-sky-400/25 px-4 py-2 text-sm font-medium text-sky-100 hover:bg-sky-500/10 transition-colors"
              >
                Retake
              </button>
              <a
                href={snapshot}
                download={`jarvis-photo-${Date.now()}.png`}
                className="flex min-h-[44px] items-center gap-2 rounded-xl bg-sky-500 px-5 py-2 text-sm font-semibold text-[#03060c] hover:bg-sky-400 transition-colors"
              >
                <Download className="h-4 w-4" />
                Save Photo
              </a>
            </>
          ) : (
            <>
              <button
                type="button"
                onClick={() => setFacingMode((m) => (m === 'environment' ? 'user' : 'environment'))}
                className="flex min-h-[44px] items-center gap-2 rounded-xl border border-sky-400/25 px-4 py-2 text-sm font-medium text-sky-100 hover:bg-sky-500/10 transition-colors"
              >
                <RefreshCw className="h-4 w-4" />
                Flip
              </button>
              <button
                type="button"
                onClick={handleCapture}
                disabled={Boolean(error)}
                className="min-h-[44px] rounded-xl bg-sky-500 px-6 py-2 text-sm font-semibold text-[#03060c] hover:bg-sky-400 transition-colors disabled:opacity-40"
              >
                Capture Photo
              </button>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
