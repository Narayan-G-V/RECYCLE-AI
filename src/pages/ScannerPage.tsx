import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  Camera,
  CheckCircle2,
  FileImage,
  HelpCircle,
  Loader2,
  Recycle,
  RefreshCw,
  ShieldAlert,
  Smartphone,
  Sparkles,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import type { ScanRecord, WasteAnalysisResult } from '../../shared/types.ts';
import { PhoneConnectModal } from '../components/PhoneConnectModal.tsx';
import { RecoveryLogger } from '../components/RecoveryLogger.tsx';
import { useApp } from '../context/AppContext.tsx';
import { DEMO_SAMPLE_PRESETS, type DemoSamplePreset } from '../data/demoData.ts';
import { ApiClientError, requestWasteAnalysis } from '../services/apiClient.ts';
import { prepareImageForAnalysis, type PreparedImage } from '../utils/imageUtils.ts';

export const ScannerPage: React.FC = () => {
  const { addScanRecord, backendHealth, openScanInReuse } = useApp();

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);

  const [prepared, setPrepared] = useState<PreparedImage | null>(null);
  const [notes, setNotes] = useState('');
  const [isDragging, setIsDragging] = useState(false);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const [isCameraOpen, setIsCameraOpen] = useState(false);
  const [isCameraStarting, setIsCameraStarting] = useState(false);
  const [isCameraReady, setIsCameraReady] = useState(false);
  const [cameraSessionId, setCameraSessionId] = useState(0);
  const [cameraError, setCameraError] = useState<string | null>(null);
  const [capturedFromCamera, setCapturedFromCamera] = useState(false);
  const [isPhoneModalOpen, setIsPhoneModalOpen] = useState(false);

  const [activeResult, setActiveResult] = useState<WasteAnalysisResult | null>(null);
  const [activeScanRecord, setActiveScanRecord] = useState<ScanRecord | null>(null);
  const [activePreviewUrl, setActivePreviewUrl] = useState<string | null>(null);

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

  const closeCamera = useCallback(() => {
    stopCameraStream();
    setIsCameraOpen(false);
    setIsCameraStarting(false);
  }, [stopCameraStream]);

  useEffect(() => {
    return () => {
      stopCameraStream();
    };
  }, [stopCameraStream]);

  useEffect(() => {
    if (!isCameraOpen || !streamRef.current || !videoRef.current) return;
    const videoEl = videoRef.current;
    videoEl.srcObject = streamRef.current;
    videoEl.play().catch(() => {
      // Autoplay handled by user-gesture startCamera; ignore interrupted play calls
    });
  }, [isCameraOpen, cameraSessionId]);

  const startCamera = async () => {
    setCameraError(null);
    setErrorMsg(null);

    if (typeof window !== 'undefined' && !window.isSecureContext) {
      setCameraError(
        'Camera access requires a secure HTTPS connection or localhost. You can still upload a photo using Choose File.',
      );
      return;
    }

    if (typeof navigator === 'undefined' || !navigator.mediaDevices?.getUserMedia) {
      setCameraError(
        'Live camera access is not supported in this browser. Please upload an image using Choose File instead.',
      );
      return;
    }

    stopCameraStream();
    setIsCameraStarting(true);

    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: { ideal: 'environment' } },
        audio: false,
      });
      streamRef.current = stream;
      setIsCameraReady(false);
      setIsCameraOpen(true);
      setCameraSessionId((id) => id + 1);
    } catch (err: unknown) {
      stopCameraStream();
      setIsCameraOpen(false);
      const errName =
        err && typeof err === 'object' && 'name' in err
          ? String((err as { name: unknown }).name)
          : '';
      if (errName === 'NotAllowedError' || errName === 'PermissionDeniedError') {
        setCameraError(
          'Camera permission was denied. Allow camera access in your browser settings and try again, or upload a photo with Choose File.',
        );
      } else if (errName === 'NotFoundError' || errName === 'DevicesNotFoundError') {
        setCameraError(
          'No camera device was detected. Please connect a camera or upload an image using Choose File.',
        );
      } else if (errName === 'NotReadableError' || errName === 'TrackStartError') {
        setCameraError(
          'Your camera is currently in use by another application. Close other camera apps or upload an image instead.',
        );
      } else {
        setCameraError(
          'Unable to access the device camera. Please check permissions or use Choose File to upload an image.',
        );
      }
    } finally {
      setIsCameraStarting(false);
    }
  };

  const handleFileSelected = async (
    file: File | undefined | null,
    fromCamera = false,
  ) => {
    if (!file) return;
    closeCamera();
    setCameraError(null);
    setErrorMsg(null);
    setActiveResult(null);
    setActiveScanRecord(null);
    try {
      const processed = await prepareImageForAnalysis(file);
      setPrepared(processed);
      setActivePreviewUrl(processed.previewDataUrl);
      setCapturedFromCamera(fromCamera);
    } catch (err: unknown) {
      setPrepared(null);
      setActivePreviewUrl(null);
      setCapturedFromCamera(false);
      setErrorMsg(err instanceof Error ? err.message : 'Failed to process selected image.');
    }
  };

  const handleCapturePhoto = () => {
    const videoEl = videoRef.current;
    const canvasEl = canvasRef.current;
    if (!videoEl || !canvasEl || videoEl.videoWidth === 0 || videoEl.videoHeight === 0) {
      setCameraError('Camera preview is still initializing. Please wait a moment and try again.');
      return;
    }

    canvasEl.width = videoEl.videoWidth;
    canvasEl.height = videoEl.videoHeight;
    const ctx = canvasEl.getContext('2d');
    if (!ctx) {
      setCameraError('Could not access canvas context to capture photo.');
      return;
    }

    ctx.drawImage(videoEl, 0, 0, canvasEl.width, canvasEl.height);
    canvasEl.toBlob(
      (blob) => {
        if (!blob) {
          setCameraError('Failed to capture photograph from camera stream.');
          return;
        }
        const capturedFile = new File([blob], `camera-capture-${Date.now()}.jpg`, {
          type: 'image/jpeg',
        });
        void handleFileSelected(capturedFile, true);
      },
      'image/jpeg',
      0.92,
    );
  };

  const handleClearImage = () => {
    closeCamera();
    setPrepared(null);
    setActivePreviewUrl(null);
    setCapturedFromCamera(false);
    setActiveResult(null);
    setActiveScanRecord(null);
    setErrorMsg(null);
    setCameraError(null);
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const runAnalysis = async (targetPrepared: PreparedImage) => {
    setErrorMsg(null);
    setIsAnalyzing(true);
    try {
      const result = await requestWasteAnalysis({
        imageBase64: targetPrepared.apiBase64,
        mimeType: targetPrepared.mimeType,
        notes: notes.trim() || undefined,
      });
      setActiveResult(result);
      const saved = await addScanRecord(result, targetPrepared.thumbnailDataUrl);
      setActiveScanRecord(saved);
    } catch (err: unknown) {
      if (err instanceof ApiClientError) {
        setErrorMsg(err.message);
      } else {
        setErrorMsg(err instanceof Error ? err.message : 'Image analysis failed unexpectedly.');
      }
    } finally {
      setIsAnalyzing(false);
    }
  };

  const handleAnalyze = async () => {
    if (!prepared) {
      setErrorMsg('Please upload or capture an image of a waste item first.');
      return;
    }
    await runAnalysis(prepared);
  };

  const handlePhonePhotoReceived = async (file: File) => {
    setIsPhoneModalOpen(false);
    closeCamera();
    setCameraError(null);
    setErrorMsg(null);
    setActiveResult(null);
    setActiveScanRecord(null);
    try {
      const processed = await prepareImageForAnalysis(file);
      setPrepared(processed);
      setActivePreviewUrl(processed.previewDataUrl);
      setCapturedFromCamera(false);
      await runAnalysis(processed);
    } catch (err: unknown) {
      setPrepared(null);
      setActivePreviewUrl(null);
      setErrorMsg(
        err instanceof Error ? err.message : 'Failed to process image received from phone.',
      );
    }
  };

  const handleLoadDemoPreset = async (preset: DemoSamplePreset) => {
    closeCamera();
    setCameraError(null);
    setErrorMsg(null);
    setPrepared(null);
    setCapturedFromCamera(false);
    setActivePreviewUrl(preset.imageUrl);
    setActiveResult(preset.analysis);
    const saved = await addScanRecord(preset.analysis, preset.imageUrl);
    setActiveScanRecord(saved);
  };

  return (
    <div className="space-y-6">
      {/* API Status Notice if Gemini key is missing */}
      {backendHealth && !backendHealth.geminiConfigured && (
        <div className="rounded-2xl border border-amber-200 bg-amber-50 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-start gap-3">
            <AlertTriangle className="h-5 w-5 text-amber-600 shrink-0 mt-0.5" />
            <div className="text-xs sm:text-sm text-amber-900">
              <p className="font-semibold">Gemini API Key Not Configured on Server</p>
              <p className="mt-0.5 text-amber-800">
                Real image analysis requires <code className="font-mono bg-amber-100 px-1 rounded">GEMINI_API_KEY</code> in your server <code className="font-mono bg-amber-100 px-1 rounded">.env</code>. You can still test the full interface right now using the labelled <strong>Demo Sample Items</strong> below.
              </p>
            </div>
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left Column: Image Upload + Demo Presets */}
        <div className="lg:col-span-5 space-y-5">
          <div className="rounded-2xl bg-white border border-slate-200/80 shadow-2xs p-5 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-base font-bold text-slate-900">
                Upload or Capture Waste Photo
              </h2>
              <span className="text-[11px] font-medium text-slate-500">JPG, PNG, WEBP</span>
            </div>

            {/* Hidden file input & capture canvas */}
            <input
              ref={fileInputRef}
              type="file"
              accept="image/jpeg,image/png,image/webp"
              className="hidden"
              onChange={(e) => handleFileSelected(e.target.files?.[0])}
            />
            <canvas ref={canvasRef} className="hidden" />

            {isCameraOpen ? (
              <div className="space-y-3">
                <div className="relative overflow-hidden rounded-2xl border border-forest-200 bg-slate-900">
                  <video
                    ref={videoRef}
                    autoPlay
                    playsInline
                    muted
                    onLoadedMetadata={() => setIsCameraReady(true)}
                    onCanPlay={() => setIsCameraReady(true)}
                    className="w-full max-h-72 object-cover mx-auto"
                  />
                  <span className="absolute top-3 left-3 inline-flex items-center gap-1.5 rounded-full bg-emerald-600/90 px-2.5 py-1 text-[11px] font-semibold text-white shadow-xs">
                    <span className="h-1.5 w-1.5 rounded-full bg-white animate-pulse" />
                    LIVE CAMERA
                  </span>
                </div>

                <div className="grid grid-cols-2 gap-2.5">
                  <button
                    type="button"
                    disabled={!isCameraReady}
                    onClick={handleCapturePhoto}
                    className="inline-flex items-center justify-center gap-2 rounded-xl bg-forest-700 px-3 py-2.5 text-xs sm:text-sm font-semibold text-white shadow-xs hover:bg-forest-800 disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    <Camera className="h-4 w-4" />
                    Capture Photo
                  </button>
                  <button
                    type="button"
                    onClick={closeCamera}
                    className="inline-flex items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-xs sm:text-sm font-semibold text-slate-700 hover:bg-slate-50"
                  >
                    <X className="h-4 w-4" />
                    Cancel Camera
                  </button>
                </div>
              </div>
            ) : !activePreviewUrl ? (
              <div
                onDragOver={(e) => {
                  e.preventDefault();
                  setIsDragging(true);
                }}
                onDragLeave={() => setIsDragging(false)}
                onDrop={(e) => {
                  e.preventDefault();
                  setIsDragging(false);
                  handleFileSelected(e.dataTransfer.files?.[0]);
                }}
                onClick={() => fileInputRef.current?.click()}
                className={`cursor-pointer rounded-2xl border-2 border-dashed p-8 text-center transition-all ${
                  isDragging
                    ? 'border-forest-600 bg-forest-50'
                    : 'border-slate-300 bg-slate-50/70 hover:border-forest-400 hover:bg-forest-50/40'
                }`}
              >
                <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-forest-100 text-forest-700">
                  <Upload className="h-6 w-6" />
                </div>
                <p className="mt-3 text-sm font-semibold text-slate-800">
                  Click to upload or drag &amp; drop an image
                </p>
                <p className="mt-1 text-xs text-slate-500">
                  Good lighting &amp; a clear view of labels or material improves identification.
                </p>
              </div>
            ) : (
              <div className="space-y-3">
                <div className="relative overflow-hidden rounded-2xl border border-slate-200 bg-slate-100">
                  <img
                    src={activePreviewUrl}
                    alt="Uploaded waste preview"
                    className="w-full max-h-72 object-contain mx-auto bg-white"
                  />
                  {activeResult?.source === 'demo-sample' && (
                    <span className="absolute top-3 left-3 rounded-full bg-amber-500 px-2.5 py-1 text-[11px] font-bold text-white shadow-xs">
                      DEMO SAMPLE
                    </span>
                  )}
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500">
                  {prepared ? (
                    <span>
                      Ready: {prepared.compressedSizeKb} KB (from {prepared.originalSizeKb} KB)
                    </span>
                  ) : (
                    <span>Sample preset preview loaded</span>
                  )}
                  <div className="flex items-center gap-2">
                    {capturedFromCamera && (
                      <button
                        type="button"
                        onClick={startCamera}
                        className="inline-flex items-center gap-1 rounded-lg border border-forest-200 bg-forest-50 px-2.5 py-1.5 text-xs font-medium text-forest-800 hover:bg-forest-100"
                      >
                        <Camera className="h-3.5 w-3.5" /> Retake
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => fileInputRef.current?.click()}
                      className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
                    >
                      <RefreshCw className="h-3.5 w-3.5" /> Replace
                    </button>
                    <button
                      type="button"
                      onClick={handleClearImage}
                      className="inline-flex items-center gap-1 rounded-lg border border-rose-200 bg-rose-50 px-2.5 py-1.5 text-xs font-medium text-rose-700 hover:bg-rose-100"
                    >
                      <Trash2 className="h-3.5 w-3.5" /> Remove
                    </button>
                  </div>
                </div>
              </div>
            )}

            {/* Upload / Camera Buttons */}
            <div className="grid grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="inline-flex items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-xs sm:text-sm font-semibold text-slate-700 hover:bg-slate-50"
              >
                <FileImage className="h-4 w-4 text-forest-600" />
                Choose File
              </button>
              <button
                type="button"
                disabled={isCameraStarting}
                onClick={startCamera}
                className="inline-flex items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-xs sm:text-sm font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-60"
              >
                {isCameraStarting ? (
                  <Loader2 className="h-4 w-4 animate-spin text-forest-600" />
                ) : (
                  <Camera className="h-4 w-4 text-forest-600" />
                )}
                {isCameraOpen ? 'Restart Camera' : 'Use Camera'}
              </button>
            </div>

            <button
              type="button"
              onClick={() => {
                closeCamera();
                setIsPhoneModalOpen(true);
              }}
              className="w-full inline-flex items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-xs sm:text-sm font-semibold text-slate-700 hover:bg-slate-50"
            >
              <Smartphone className="h-4 w-4 text-forest-600" />
              Scan Using Phone
            </button>

            {cameraError && (
              <div
                role="alert"
                className="rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs text-amber-900 flex items-start gap-2.5"
              >
                <AlertTriangle className="h-4 w-4 text-amber-600 shrink-0 mt-0.5" />
                <div>
                  <p className="font-semibold">Camera unavailable</p>
                  <p className="mt-0.5 leading-relaxed">{cameraError}</p>
                </div>
              </div>
            )}

            {/* Optional Context */}
            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">
                Optional context (helps AI when labels are obscured)
              </label>
              <input
                type="text"
                maxLength={200}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="e.g. Empty yogurt cup, slightly oily inside"
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs sm:text-sm focus:border-forest-500 focus:outline-none"
              />
            </div>

            {/* Analyse CTA */}
            <button
              type="button"
              disabled={!prepared || isAnalyzing}
              onClick={handleAnalyze}
              className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-forest-700 px-4 py-3 text-sm font-semibold text-white shadow-sm hover:bg-forest-800 disabled:opacity-50 disabled:cursor-not-allowed transition-all"
            >
              {isAnalyzing ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Analysing Image with Gemini Vision...
                </>
              ) : (
                <>
                  <Sparkles className="h-4 w-4" />
                  Analyse Waste
                </>
              )}
            </button>

            {errorMsg && (
              <div
                role="alert"
                className="rounded-xl border border-rose-200 bg-rose-50 p-3.5 text-xs text-rose-800 flex items-start gap-2.5"
              >
                <AlertTriangle className="h-4 w-4 text-rose-600 shrink-0 mt-0.5" />
                <div>
                  <p className="font-semibold">Analysis could not be completed</p>
                  <p className="mt-0.5 leading-relaxed">{errorMsg}</p>
                </div>
              </div>
            )}
          </div>

          {/* Demo Sample Presets */}
          <div className="rounded-2xl bg-white border border-slate-200/80 shadow-2xs p-5 space-y-3">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="font-display text-sm font-bold text-slate-900">
                  Demonstration Mode Samples
                </h3>
                <p className="text-[11px] text-slate-500">
                  Explicitly labelled preset scans — never substituted for live AI failures.
                </p>
              </div>
              <span className="rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-bold text-amber-800">
                DEMO
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {DEMO_SAMPLE_PRESETS.map((preset) => (
                <button
                  key={preset.id}
                  type="button"
                  onClick={() => handleLoadDemoPreset(preset)}
                  className="flex items-center gap-2.5 rounded-xl border border-slate-200 bg-slate-50/70 p-2.5 text-left hover:border-forest-400 hover:bg-forest-50/50 transition-colors"
                >
                  <img
                    src={preset.imageUrl}
                    alt={preset.label}
                    className="h-10 w-10 rounded-lg object-cover border border-slate-200 bg-white shrink-0"
                  />
                  <div className="min-w-0">
                    <p className="text-xs font-semibold text-slate-900 truncate">{preset.label}</p>
                    <p className="text-[11px] text-slate-500 truncate">{preset.subtitle}</p>
                  </div>
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Right Column: Structured AI Results Panel */}
        <div className="lg:col-span-7">
          {isAnalyzing ? (
            <div className="rounded-2xl bg-white border border-slate-200/80 shadow-2xs p-10 text-center space-y-4">
              <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-forest-50 text-forest-700">
                <Loader2 className="h-7 w-7 animate-spin" />
              </div>
              <div>
                <h3 className="font-display text-base font-bold text-slate-900">
                  Inspecting Material &amp; Contamination...
                </h3>
                <p className="mt-1 text-xs text-slate-500 max-w-md mx-auto">
                  Gemini Vision is evaluating material composition, contamination cues, safety
                  hazards, Indian municipal segregation rules, and reuse opportunities.
                </p>
              </div>
            </div>
          ) : !activeResult ? (
            <div className="rounded-2xl bg-white border border-slate-200/80 shadow-2xs p-10 text-center space-y-3">
              <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-emerald-50 text-forest-700">
                <Recycle className="h-7 w-7" />
              </div>
              <h3 className="font-display text-base font-bold text-slate-900">
                Ready for Waste Intelligence
              </h3>
              <p className="text-xs sm:text-sm text-slate-500 max-w-md mx-auto">
                Upload a waste photo and click <strong>Analyse Waste</strong>, or pick a{' '}
                <strong>Demo Sample</strong> on the left to inspect structured classification,
                segregation steps, and recovery logging.
              </p>
            </div>
          ) : (
            <div className="rounded-2xl bg-white border border-slate-200/80 shadow-2xs p-5 sm:p-6 space-y-5">
              {/* Result Header */}
              <div className="flex flex-wrap items-start justify-between gap-3 border-b border-slate-100 pb-4">
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <span
                      className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
                        activeResult.source === 'gemini-ai'
                          ? 'bg-emerald-100 text-emerald-800'
                          : 'bg-amber-100 text-amber-800'
                      }`}
                    >
                      {activeResult.source === 'gemini-ai'
                        ? `Live Gemini AI (${activeResult.modelUsed || 'Vision'})`
                        : 'Demo Sample Preset'}
                    </span>
                    <span className="rounded-full bg-forest-100 px-2.5 py-0.5 text-[11px] font-semibold text-forest-800">
                      {activeResult.category}
                    </span>
                    <span className="rounded-full bg-sky-100 px-2.5 py-0.5 text-[11px] font-semibold text-sky-900">
                      {activeResult.segregationCategory}
                    </span>
                  </div>
                  <h2 className="mt-2 font-display text-xl sm:text-2xl font-bold text-slate-900">
                    {activeResult.objectName}
                  </h2>
                  <p className="text-xs sm:text-sm text-slate-600 mt-0.5">
                    {activeResult.material}
                    {activeResult.materialSubtype ? ` · ${activeResult.materialSubtype}` : ''}
                  </p>
                </div>

                <div className="text-right">
                  <div className="text-[11px] font-medium text-slate-500">
                    Model Clarity Indicator
                  </div>
                  <div className="font-display text-xl font-bold text-forest-800">
                    {Math.round(activeResult.confidence * 100)}%
                  </div>
                  <div className="text-[10px] text-slate-400">Uncalibrated visual estimate</div>
                </div>
              </div>

              {/* Uncertainty Warning */}
              {activeResult.isUncertain && (
                <div className="rounded-xl border border-amber-300 bg-amber-50 p-4 flex items-start gap-3">
                  <HelpCircle className="h-5 w-5 text-amber-700 shrink-0 mt-0.5" />
                  <div className="text-xs sm:text-sm text-amber-900">
                    <p className="font-bold">Uncertain Identification — Clearer Photo Needed</p>
                    <p className="mt-1">
                      {activeResult.uncertaintyReason ||
                        'The image does not show enough visual detail to reliably classify this material. Please upload a brighter, closer, unobstructed photograph.'}
                    </p>
                  </div>
                </div>
              )}

              {/* Hazardous Handling Banner */}
              {activeResult.isHazardous && (
                <div className="rounded-xl border border-rose-300 bg-rose-50 p-4 space-y-2">
                  <div className="flex items-center gap-2 text-rose-900 font-bold text-sm">
                    <ShieldAlert className="h-5 w-5 text-rose-600" />
                    Hazardous / Special Handling Required
                  </div>
                  <ul className="list-disc pl-5 space-y-1 text-xs text-rose-800">
                    {activeResult.cautionaryGuidance.length > 0 ? (
                      activeResult.cautionaryGuidance.map((item, i) => <li key={i}>{item}</li>)
                    ) : (
                      <li>
                        Do not mix with household wet or dry bins. Keep intact and deliver to an
                        authorized hazardous or e-waste collection point.
                      </li>
                    )}
                  </ul>
                </div>
              )}

              {/* Key Attributes Grid */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div className="rounded-xl bg-slate-50 border border-slate-200/70 p-3">
                  <p className="text-[11px] font-medium text-slate-500">Estimated Condition</p>
                  <p className="mt-1 text-xs sm:text-sm font-semibold text-slate-900">
                    {activeResult.condition}
                  </p>
                </div>
                <div className="rounded-xl bg-slate-50 border border-slate-200/70 p-3">
                  <p className="text-[11px] font-medium text-slate-500">Recyclability Status</p>
                  <p className="mt-1 text-xs sm:text-sm font-semibold text-slate-900">
                    {activeResult.recyclability}
                  </p>
                </div>
                <div
                  className={`rounded-xl border p-3 ${
                    activeResult.isContaminated
                      ? 'bg-amber-50 border-amber-200'
                      : 'bg-emerald-50/60 border-emerald-200'
                  }`}
                >
                  <p className="text-[11px] font-medium text-slate-500">Contamination Check</p>
                  <p className="mt-1 text-xs sm:text-sm font-semibold text-slate-900">
                    {activeResult.contamination}
                  </p>
                </div>
              </div>

              {/* Segregation & Disposal Steps */}
              <div className="rounded-2xl border border-slate-200 p-4 space-y-2.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h3 className="font-display text-sm font-bold text-slate-900">
                    Segregation &amp; Preparation Instructions
                  </h3>
                  <span className="rounded-lg bg-sky-50 border border-sky-200 px-2.5 py-1 text-xs font-semibold text-sky-900">
                    Stream: {activeResult.segregationCategory}
                  </span>
                </div>
                <ol className="space-y-1.5 text-xs sm:text-sm text-slate-700">
                  {activeResult.disposalInstructions.map((step, idx) => (
                    <li key={idx} className="flex items-start gap-2">
                      <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0 mt-0.5" />
                      <span>{step}</span>
                    </li>
                  ))}
                </ol>
                <p className="text-[11px] text-slate-500 pt-1">
                  Note: Municipal dry/wet/hazardous collection rules vary by city and ward.
                </p>
              </div>

              {/* Reuse & Repair Preview */}
              <div className="rounded-2xl border border-slate-200 p-4 space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <h3 className="font-display text-sm font-bold text-slate-900">
                    Reuse &amp; Repair Intelligence
                  </h3>
                  {activeScanRecord && (
                    <button
                      type="button"
                      onClick={() => openScanInReuse(activeScanRecord.scanId)}
                      className="inline-flex items-center gap-1 text-xs font-semibold text-forest-700 hover:text-forest-900"
                    >
                      Open in Reuse Studio <ArrowRight className="h-3.5 w-3.5" />
                    </button>
                  )}
                </div>

                {activeResult.isHazardous ? (
                  <p className="text-xs text-rose-700">
                    DIY reuse is disabled because this item is flagged as hazardous. Check repair or
                    authorized take-back options only if safe.
                  </p>
                ) : activeResult.reuseIdeas.length === 0 ? (
                  <p className="text-xs text-slate-500">
                    No safe DIY reuse ideas suggested for this item. Prioritize proper segregation or
                    open Reuse Intelligence to explore alternatives.
                  </p>
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {activeResult.reuseIdeas.slice(0, 2).map((idea, idx) => (
                      <div
                        key={idx}
                        className="rounded-xl bg-forest-50/60 border border-forest-100 p-3 space-y-1"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-xs font-bold text-forest-900">{idea.title}</span>
                          <span className="rounded-full bg-white px-2 py-0.5 text-[10px] font-semibold text-forest-700 border border-forest-200">
                            {idea.difficulty}
                          </span>
                        </div>
                        <p className="text-xs text-slate-600">{idea.description}</p>
                      </div>
                    ))}
                  </div>
                )}

                <div className="rounded-xl bg-emerald-50/70 border border-emerald-200/70 px-3 py-2 text-xs text-forest-900">
                  <strong>Sustainability Tip:</strong> {activeResult.environmentalTip}
                </div>
              </div>

              {/* Eco-Points Recovery Action Logger */}
              {activeScanRecord && <RecoveryLogger scan={activeScanRecord} />}
            </div>
          )}
        </div>
      </div>

      <PhoneConnectModal
        isOpen={isPhoneModalOpen}
        onClose={() => setIsPhoneModalOpen(false)}
        onPhotoReceived={handlePhonePhotoReceived}
      />
    </div>
  );
};
