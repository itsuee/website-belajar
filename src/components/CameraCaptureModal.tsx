import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { Camera, RefreshCw, Upload, X } from 'lucide-react';
import type { LensImageAttachment } from '../types/study';
import { captureFrameFromVideo } from '../utils/imagePrep';

interface CameraCaptureModalProps {
  isOpen: boolean;
  onCapture: (attachment: LensImageAttachment) => void;
  onPickFromFile: () => void;
  onClose: () => void;
}

const EASE_CALM = [0.22, 1, 0.36, 1] as const;

export function CameraCaptureModal({
  isOpen,
  onCapture,
  onPickFromFile,
  onClose,
}: CameraCaptureModalProps) {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);

  const [facingMode, setFacingMode] = useState<'environment' | 'user'>('environment');
  const [cameraState, setCameraState] = useState<'starting' | 'ready' | 'unavailable'>('starting');
  const [cameraError, setCameraError] = useState<string | null>(null);

  useEffect(() => {
    if (!isOpen) {
      if (streamRef.current) {
        streamRef.current.getTracks().forEach((track) => track.stop());
        streamRef.current = null;
      }
      return;
    }

    let cancelled = false;
    const startCamera = async () => {
      if (streamRef.current) {
        streamRef.current.getTracks().forEach((track) => track.stop());
        streamRef.current = null;
      }

      if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
        setCameraState('unavailable');
        setCameraError(
          'Perangkat atau browser ini belum mendukung kamera langsung. Kamu tetap bisa memilih foto atau menjepret dari galeri ya.'
        );
        return;
      }

      setCameraState('starting');
      setCameraError(null);

      try {
        const stream = await navigator.mediaDevices.getUserMedia({
          video: {
            facingMode: { ideal: facingMode },
            width: { ideal: 1600 },
            height: { ideal: 1200 },
          },
          audio: false,
        });

        if (cancelled) {
          stream.getTracks().forEach((track) => track.stop());
          return;
        }

        streamRef.current = stream;
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          await videoRef.current.play().catch(() => undefined);
        }
        setCameraState('ready');
      } catch {
        if (cancelled) return;
        setCameraState('unavailable');
        setCameraError(
          'Kamera tidak dapat diakses (izin ditolak atau belum ada kamera tersambung). Kamu bisa pilih file foto soal langsung dari perangkat.'
        );
      }
    };

    void startCamera();

    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleEsc);

    return () => {
      cancelled = true;
      window.removeEventListener('keydown', handleEsc);
      if (streamRef.current) {
        streamRef.current.getTracks().forEach((track) => track.stop());
        streamRef.current = null;
      }
    };
  }, [isOpen, facingMode, onClose]);

  const handleSnap = () => {
    if (!videoRef.current || cameraState !== 'ready') return;
    try {
      const captured = captureFrameFromVideo(
        videoRef.current,
        `lensa-soal-${Date.now()}.jpg`
      );
      onCapture(captured);
      onClose();
    } catch {
      setCameraError('Gagal mengambil gambar dari kamera. Coba ulangi atau unggah foto.');
    }
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="camera-lens-title"
        >
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.4, ease: 'easeOut' }}
            onClick={onClose}
            className="fixed inset-0 bg-[#2E2327]/45"
          />

          <motion.div
            initial={{ opacity: 0, scale: 0.97, y: 10 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.97, y: 10 }}
            transition={{ duration: 0.52, ease: EASE_CALM }}
            className="relative z-10 w-full max-w-xl bg-[#FDF7F8] border border-[#EAD8DD] rounded-xl p-5 sm:p-7 space-y-4"
          >
            <div className="flex items-center justify-between gap-3 pb-3 border-b border-[#EAD8DD]">
              <div className="flex items-center gap-2">
                <Camera className="w-4 h-4 text-[#B85D74]" aria-hidden="true" />
                <h2
                  id="camera-lens-title"
                  className="font-serif text-lg sm:text-xl font-medium text-[#2E2327]"
                >
                  Arahkan Kamera ke Soal
                </h2>
              </div>
              <button
                type="button"
                onClick={onClose}
                aria-label="Tutup kamera"
                className="btn-editorial inline-flex items-center justify-center min-w-[44px] min-h-[44px] -mr-2 rounded-lg text-[#6E5B61] hover:text-[#2E2327] hover:bg-[#F8ECEF] cursor-pointer"
              >
                <X className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>

            {cameraState === 'unavailable' ? (
              <div className="bg-[#F8ECEF] border border-[#EAD8DD] rounded-xl p-6 text-center space-y-4">
                <p className="text-sm text-[#2E2327] leading-relaxed">
                  {cameraError}
                </p>
                <div className="flex flex-wrap items-center justify-center gap-3">
                  <button
                    type="button"
                    onClick={() => {
                      onClose();
                      onPickFromFile();
                    }}
                    className="btn-editorial inline-flex items-center justify-center gap-2 bg-[#B85D74] hover:bg-[#A14D63] text-[#FDF7F8] text-sm font-medium min-h-[44px] px-5 py-2.5 rounded-lg cursor-pointer"
                  >
                    <Upload className="w-4 h-4" aria-hidden="true" />
                    <span>Pilih Foto Soal</span>
                  </button>
                  <button
                    type="button"
                    onClick={onClose}
                    className="btn-editorial inline-flex items-center justify-center bg-[#FFFBFB] border border-[#EAD8DD] text-sm text-[#6E5B61] hover:text-[#2E2327] min-h-[44px] px-4 py-2.5 rounded-lg cursor-pointer"
                  >
                    Tutup
                  </button>
                </div>
              </div>
            ) : (
              <>
                <div className="relative overflow-hidden rounded-xl border border-[#EAD8DD] bg-[#2E2327]/90 aspect-[4/3] flex items-center justify-center">
                  <video
                    ref={videoRef}
                    playsInline
                    muted
                    autoPlay
                    className="w-full h-full object-cover"
                  />

                  {/* Subtle Lens Framing Guides */}
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-6 sm:inset-8"
                  >
                    <span className="absolute top-0 left-0 w-7 h-7 border-t-2 border-l-2 border-[#FDF7F8]/85 rounded-tl-md" />
                    <span className="absolute top-0 right-0 w-7 h-7 border-t-2 border-r-2 border-[#FDF7F8]/85 rounded-tr-md" />
                    <span className="absolute bottom-0 left-0 w-7 h-7 border-b-2 border-l-2 border-[#FDF7F8]/85 rounded-bl-md" />
                    <span className="absolute bottom-0 right-0 w-7 h-7 border-b-2 border-r-2 border-[#FDF7F8]/85 rounded-br-md" />
                  </div>

                  {cameraState === 'starting' && (
                    <div className="absolute inset-0 flex items-center justify-center bg-[#2E2327]/70">
                      <p className="text-xs sm:text-sm text-[#FDF7F8]">
                        Membuka kamera...
                      </p>
                    </div>
                  )}
                </div>

                <p className="text-xs text-[#6E5B61] text-center">
                  Pastikan tulisan atau angka di dalam soal terlihat cukup terang dan tidak buram ya.
                </p>

                <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                  <button
                    type="button"
                    onClick={() =>
                      setFacingMode((prev) =>
                        prev === 'environment' ? 'user' : 'environment'
                      )
                    }
                    className="btn-editorial inline-flex items-center gap-2 bg-[#F8ECEF] hover:bg-[#EAD8DD]/60 border border-[#EAD8DD] text-xs font-medium text-[#2E2327] min-h-[44px] px-4 py-2.5 rounded-lg cursor-pointer"
                  >
                    <RefreshCw className="w-3.5 h-3.5 text-[#B85D74]" aria-hidden="true" />
                    <span>Putar Kamera</span>
                  </button>

                  <button
                    type="button"
                    onClick={handleSnap}
                    disabled={cameraState !== 'ready'}
                    className="btn-editorial inline-flex items-center justify-center gap-2 bg-[#B85D74] hover:bg-[#A14D63] disabled:opacity-50 text-[#FDF7F8] text-sm font-medium min-h-[44px] px-6 py-2.5 rounded-lg cursor-pointer"
                  >
                    <Camera className="w-4 h-4" aria-hidden="true" />
                    <span>Jepret Soal Ini</span>
                  </button>
                </div>
              </>
            )}
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
