import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  Camera,
  CheckCircle2,
  FileImage,
  Loader2,
  Recycle,
  RefreshCw,
  Send,
  Smartphone,
  X,
} from 'lucide-react';
import { prepareImageForAnalysis, type PreparedImage } from '../utils/imageUtils.ts';

export const PhoneConnectPage: React.FC = () => {
  const params = useMemo(() => new URLSearchParams(window.location.search), []);
  const sessionId = params.get('session') ?? '';
  const token = params.get('token') ?? '';

  const nativeCameraInputRef = useRef<HTMLInputElement | null>(null);
  const galleryInputRef = useRef<HTMLInputElement | null>(null);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);

  const [connectionState, setConnectionState] = useState<'connecting' | 'connected' | 'error'>(
    'connecting',
  );
  const [connectionError, setConnectionError] = useState<string | null>(null);

  const [isLiveCameraOpen, setIsLiveCameraOpen] = useState(false);
  const [isCameraReady, setIsCameraReady] = useState(false);
  const [cameraSessionId, setCameraSessionId] = useState(0);

  const [prepared, setPrepared] = useState<PreparedImage | null>(null);
  const [captureError, setCaptureError] = useState<string | null>(null);

  const [isUploading, setIsUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [uploadSuccess, setUploadSuccess] = useState(false);

  const canUseLiveGetUserMedia =
    typeof window !== 'undefined' &&
    window.isSecureContext &&
    typeof navigator !== 'undefined' &&
    Boolean(navigator.mediaDevices?.getUserMedia);

  const stopCameraStream = useCallback(() => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
    setIsCameraReady(false);
  }, []);

  useEffect(() => {
    return () => stopCameraStream();
  }, [stopCameraStream]);

  useEffect(() => {
    if (!isLiveCameraOpen || !streamRef.current || !videoRef.current) return;
    const videoEl = videoRef.current;
    videoEl.srcObject = streamRef.current;
    videoEl.play().catch(() => {});
  }, [isLiveCameraOpen, cameraSessionId]);

  // Check in with PC pairing session on load
  useEffect(() => {
    if (!sessionId || !token) {
      setConnectionState('error');
      setConnectionError(
        'Missing pairing parameters. Please scan the QR code again from your PC.',
      );
      return;
    }

    let active = true;
    (async () => {
      try {
        const res = await fetch(`/api/phone-session/${encodeURIComponent(sessionId)}/connect`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ token }),
        });
        const body = (await res.json()) as { message?: string };
        if (!res.ok) {
          throw new Error(body.message || 'Could not pair with the PC session.');
        }
        if (active) {
          setConnectionState('connected');
        }
      } catch (err: unknown) {
        if (active) {
          setConnectionState('error');
          setConnectionError(
            err instanceof Error
              ? err.message
              : 'Could not reach the PC. Make sure both devices are on the same Wi-Fi.',
          );
        }
      }
    })();

    return () => {
      active = false;
    };
  }, [sessionId, token]);

  const handleFileSelected = async (file: File | undefined | null) => {
    if (!file) return;
    stopCameraStream();
    setIsLiveCameraOpen(false);
    setCaptureError(null);
    setUploadSuccess(false);
    setUploadProgress(0);
    try {
      const processed = await prepareImageForAnalysis(file);
      setPrepared(processed);
    } catch (err: unknown) {
      setPrepared(null);
      setCaptureError(err instanceof Error ? err.message : 'Invalid image file.');
    }
  };

  const handleOpenCamera = async () => {
    setCaptureError(null);
    setUploadSuccess(false);

    if (!canUseLiveGetUserMedia) {
      // On plain HTTP Wi-Fi LAN, mobile browsers block getUserMedia() because HTTP is non-secure.
      // Native capture="environment" directly launches the Android/iOS rear camera.
      nativeCameraInputRef.current?.click();
      return;
    }

    stopCameraStream();
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: { ideal: 'environment' } },
        audio: false,
      });
      streamRef.current = stream;
      setIsCameraReady(false);
      setIsLiveCameraOpen(true);
      setCameraSessionId((id) => id + 1);
    } catch {
      // Fall back smoothly to native rear camera input on mobile permission/API quirks
      nativeCameraInputRef.current?.click();
    }
  };

  const handleCaptureFrame = () => {
    const videoEl = videoRef.current;
    const canvasEl = canvasRef.current;
    if (!videoEl || !canvasEl || videoEl.videoWidth === 0 || videoEl.videoHeight === 0) {
      setCaptureError('Camera is still initializing. Please try again in a moment.');
      return;
    }
    canvasEl.width = videoEl.videoWidth;
    canvasEl.height = videoEl.videoHeight;
    const ctx = canvasEl.getContext('2d');
    if (!ctx) return;
    ctx.drawImage(videoEl, 0, 0, canvasEl.width, canvasEl.height);
    canvasEl.toBlob(
      (blob) => {
        if (!blob) {
          setCaptureError('Could not capture photograph.');
          return;
        }
        const file = new File([blob], `phone-capture-${Date.now()}.jpg`, {
          type: 'image/jpeg',
        });
        void handleFileSelected(file);
      },
      'image/jpeg',
      0.92,
    );
  };

  const handleRetake = () => {
    setPrepared(null);
    setUploadSuccess(false);
    setUploadProgress(0);
    setCaptureError(null);
    void handleOpenCamera();
  };

  const handleSendToPc = () => {
    if (!prepared || !sessionId || !token) return;
    setIsUploading(true);
    setUploadProgress(5);
    setCaptureError(null);

    const payload = JSON.stringify({
      token,
      imageBase64: prepared.apiBase64,
      mimeType: prepared.mimeType,
      fileName: `phone-capture-${Date.now()}.jpg`,
    });

    const xhr = new XMLHttpRequest();
    xhr.open('POST', `/api/phone-session/${encodeURIComponent(sessionId)}/upload`);
    xhr.setRequestHeader('Content-Type', 'application/json');

    xhr.upload.onprogress = (evt) => {
      if (evt.lengthComputable) {
        const pct = Math.min(95, Math.round((evt.loaded / evt.total) * 100));
        setUploadProgress(pct);
      }
    };

    xhr.onload = () => {
      setIsUploading(false);
      if (xhr.status >= 200 && xhr.status < 300) {
        setUploadProgress(100);
        setUploadSuccess(true);
      } else {
        try {
          const errBody = JSON.parse(xhr.responseText) as { message?: string };
          setCaptureError(errBody.message || 'Transfer to PC failed.');
        } catch {
          setCaptureError('Transfer to PC failed.');
        }
      }
    };

    xhr.onerror = () => {
      setIsUploading(false);
      setCaptureError('Network error while sending photo to PC. Check Wi-Fi connection.');
    };

    xhr.send(payload);
  };

  return (
    <div className="min-h-screen bg-[#F6F8F6] text-slate-900 px-4 py-6 flex flex-col items-center">
      <div className="w-full max-w-md space-y-5">
        {/* Brand Header */}
        <header className="flex items-center justify-between rounded-2xl bg-white border border-slate-200/80 px-4 py-3.5 shadow-2xs">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-forest-700 text-white">
              <Recycle className="h-5 w-5" />
            </div>
            <div>
              <h1 className="font-display text-base font-bold text-forest-900">RE:CYCLE CONNECT</h1>
              <p className="text-[11px] text-slate-500">Wireless Mobile Waste Scanner</p>
            </div>
          </div>

          {connectionState === 'connected' && (
            <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-100 px-2.5 py-1 text-[11px] font-semibold text-emerald-800">
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-600" />
              Paired
            </span>
          )}
        </header>

        {/* Connection Error or Loading */}
        {connectionState === 'connecting' && (
          <div className="rounded-2xl bg-white border border-slate-200 p-8 text-center space-y-3 shadow-2xs">
            <Loader2 className="mx-auto h-7 w-7 animate-spin text-forest-700" />
            <p className="text-sm font-medium text-slate-700">Connecting to your PC...</p>
          </div>
        )}

        {connectionState === 'error' && (
          <div className="rounded-2xl bg-white border border-rose-200 p-6 space-y-3 shadow-2xs">
            <div className="flex items-center gap-2 text-rose-800 font-bold text-sm">
              <AlertTriangle className="h-5 w-5 text-rose-600 shrink-0" />
              Connection Failed
            </div>
            <p className="text-xs text-slate-600 leading-relaxed">{connectionError}</p>
          </div>
        )}

        {connectionState === 'connected' && (
          <main className="rounded-2xl bg-white border border-slate-200/80 shadow-2xs p-5 space-y-4">
            {/* Hidden Inputs & Capture Canvas */}
            <input
              ref={nativeCameraInputRef}
              type="file"
              accept="image/jpeg,image/png,image/webp"
              capture="environment"
              className="hidden"
              onChange={(e) => handleFileSelected(e.target.files?.[0])}
            />
            <input
              ref={galleryInputRef}
              type="file"
              accept="image/jpeg,image/png,image/webp"
              className="hidden"
              onChange={(e) => handleFileSelected(e.target.files?.[0])}
            />
            <canvas ref={canvasRef} className="hidden" />

            {uploadSuccess ? (
              <div className="py-6 text-center space-y-4">
                <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-emerald-100 text-emerald-700">
                  <CheckCircle2 className="h-8 w-8" />
                </div>
                <div>
                  <h2 className="font-display text-lg font-bold text-slate-900">
                    Photo Sent to PC!
                  </h2>
                  <p className="mt-1 text-xs text-slate-600">
                    Your PC is automatically analysing the waste item with Gemini Vision. Check your
                    PC screen for results.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setPrepared(null);
                    setUploadSuccess(false);
                    setUploadProgress(0);
                  }}
                  className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-forest-700 px-4 py-3 text-sm font-semibold text-white hover:bg-forest-800"
                >
                  <Camera className="h-4 w-4" />
                  Scan Another Item
                </button>
              </div>
            ) : isLiveCameraOpen ? (
              <div className="space-y-3">
                <div className="relative overflow-hidden rounded-2xl border border-forest-200 bg-slate-900">
                  <video
                    ref={videoRef}
                    autoPlay
                    playsInline
                    muted
                    onLoadedMetadata={() => setIsCameraReady(true)}
                    onCanPlay={() => setIsCameraReady(true)}
                    className="w-full max-h-80 object-cover"
                  />
                </div>
                <div className="grid grid-cols-2 gap-2.5">
                  <button
                    type="button"
                    disabled={!isCameraReady}
                    onClick={handleCaptureFrame}
                    className="inline-flex items-center justify-center gap-2 rounded-xl bg-forest-700 px-4 py-3 text-sm font-semibold text-white disabled:opacity-50"
                  >
                    <Camera className="h-4 w-4" />
                    Capture
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      stopCameraStream();
                      setIsLiveCameraOpen(false);
                    }}
                    className="inline-flex items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm font-semibold text-slate-700"
                  >
                    <X className="h-4 w-4" />
                    Cancel
                  </button>
                </div>
              </div>
            ) : !prepared ? (
              <div className="space-y-4">
                <div className="rounded-2xl bg-forest-50/70 border border-forest-100 p-4 text-center space-y-2">
                  <Smartphone className="mx-auto h-8 w-8 text-forest-700" />
                  <h2 className="font-display text-sm font-bold text-forest-900">
                    Capture a Waste Item
                  </h2>
                  <p className="text-xs text-slate-600">
                    Use your phone&apos;s rear camera or choose an existing photo from your gallery
                    to send directly to your PC scanner.
                  </p>
                </div>

                <div className="space-y-2.5">
                  <button
                    type="button"
                    onClick={handleOpenCamera}
                    className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-forest-700 px-4 py-3.5 text-sm font-semibold text-white shadow-sm hover:bg-forest-800"
                  >
                    <Camera className="h-4 w-4" />
                    Capture Photo (Rear Camera)
                  </button>
                  <button
                    type="button"
                    onClick={() => galleryInputRef.current?.click()}
                    className="w-full inline-flex items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm font-semibold text-slate-700 hover:bg-slate-50"
                  >
                    <FileImage className="h-4 w-4 text-forest-600" />
                    Upload from Gallery
                  </button>
                </div>

                {!canUseLiveGetUserMedia && (
                  <p className="text-[11px] text-slate-500 text-center">
                    Connected over local Wi-Fi HTTP — tapping Capture opens your phone&apos;s
                    native rear camera directly.
                  </p>
                )}
              </div>
            ) : (
              <div className="space-y-4">
                <div className="overflow-hidden rounded-2xl border border-slate-200 bg-slate-50">
                  <img
                    src={prepared.previewDataUrl}
                    alt="Captured waste preview"
                    className="w-full max-h-80 object-contain mx-auto bg-white"
                  />
                </div>
                <p className="text-xs text-slate-500 text-center">
                  Ready to send ({prepared.compressedSizeKb} KB)
                </p>

                {isUploading && (
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between text-xs font-medium text-forest-800">
                      <span>Sending to PC...</span>
                      <span>{uploadProgress}%</span>
                    </div>
                    <div className="h-2 w-full rounded-full bg-slate-100 overflow-hidden">
                      <div
                        className="h-full rounded-full bg-forest-600 transition-all duration-200"
                        style={{ width: `${uploadProgress}%` }}
                      />
                    </div>
                  </div>
                )}

                <div className="grid grid-cols-2 gap-2.5">
                  <button
                    type="button"
                    disabled={isUploading}
                    onClick={handleRetake}
                    className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-3 text-sm font-semibold text-slate-700 disabled:opacity-50"
                  >
                    <RefreshCw className="h-4 w-4" />
                    Retake
                  </button>
                  <button
                    type="button"
                    disabled={isUploading}
                    onClick={handleSendToPc}
                    className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-forest-700 px-3 py-3 text-sm font-semibold text-white shadow-sm hover:bg-forest-800 disabled:opacity-50"
                  >
                    {isUploading ? (
                      <Loader2 className="h-4 w-4 animate-spin" />
                    ) : (
                      <Send className="h-4 w-4" />
                    )}
                    Send to PC
                  </button>
                </div>
              </div>
            )}

            {captureError && (
              <div className="rounded-xl border border-rose-200 bg-rose-50 p-3 text-xs text-rose-800 flex items-start gap-2">
                <AlertTriangle className="h-4 w-4 text-rose-600 shrink-0 mt-0.5" />
                <span>{captureError}</span>
              </div>
            )}
          </main>
        )}
      </div>
    </div>
  );
};
