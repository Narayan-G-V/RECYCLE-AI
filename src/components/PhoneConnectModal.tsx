import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import QRCode from 'qrcode';
import {
  AlertTriangle,
  Check,
  CheckCircle2,
  Copy,
  Loader2,
  RefreshCw,
  Smartphone,
  Wifi,
  X,
} from 'lucide-react';
import type { SupportedImageMime } from '../utils/imageUtils.ts';

interface LanInterfaceInfo {
  name: string;
  address: string;
}

interface SessionCreatedResponse {
  sessionId: string;
  token: string;
  expiresAt: string;
  lanIp: string | null;
  lanInterfaces: LanInterfaceInfo[];
}

interface PhoneConnectModalProps {
  isOpen: boolean;
  onClose: () => void;
  onPhotoReceived: (file: File) => void;
}

type ConnectionStage =
  | 'initializing'
  | 'waiting'
  | 'phone_connected'
  | 'transferring'
  | 'error'
  | 'expired';

function base64ToFile(base64: string, mimeType: SupportedImageMime, fileName: string): File {
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return new File([bytes], fileName, { type: mimeType });
}

export const PhoneConnectModal: React.FC<PhoneConnectModalProps> = ({
  isOpen,
  onClose,
  onPhotoReceived,
}) => {
  const [sessionId, setSessionId] = useState<string | null>(null);
  const [token, setToken] = useState<string | null>(null);
  const [lanInterfaces, setLanInterfaces] = useState<LanInterfaceInfo[]>([]);
  const [selectedIp, setSelectedIp] = useState<string>('');
  const [qrDataUrl, setQrDataUrl] = useState<string>('');
  const [stage, setStage] = useState<ConnectionStage>('initializing');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  const onPhotoReceivedRef = useRef(onPhotoReceived);
  useEffect(() => {
    onPhotoReceivedRef.current = onPhotoReceived;
  }, [onPhotoReceived]);

  const phoneUrl = useMemo(() => {
    if (!sessionId || !token) return '';
    const hostname = window.location.hostname;
    const isLocalhost = hostname === 'localhost' || hostname === '127.0.0.1' || hostname === '::1';
    const protocol = window.location.protocol;
    const port = window.location.port;

    let origin: string;
    if (!isLocalhost) {
      origin = window.location.origin;
    } else if (selectedIp) {
      origin = `${protocol}//${selectedIp}${port ? `:${port}` : ''}`;
    } else {
      return '';
    }

    return `${origin}/connect?session=${encodeURIComponent(sessionId)}&token=${encodeURIComponent(token)}`;
  }, [sessionId, token, selectedIp]);

  const cancelSessionOnServer = useCallback(async (sid: string | null, tok: string | null) => {
    if (!sid || !tok) return;
    try {
      await fetch(`/api/phone-session/${encodeURIComponent(sid)}?token=${encodeURIComponent(tok)}`, {
        method: 'DELETE',
      });
    } catch {
      // best-effort cleanup
    }
  }, []);

  const startSession = useCallback(async () => {
    setStage('initializing');
    setErrorMsg(null);
    setQrDataUrl('');

    try {
      const res = await fetch('/api/phone-session', { method: 'POST' });
      if (!res.ok) {
        throw new Error('Could not create a phone pairing session on the backend server.');
      }
      const data = (await res.json()) as SessionCreatedResponse;
      setSessionId(data.sessionId);
      setToken(data.token);
      setLanInterfaces(data.lanInterfaces);

      const hostname = window.location.hostname;
      const isLocalhost = hostname === 'localhost' || hostname === '127.0.0.1' || hostname === '::1';
      if (isLocalhost && !data.lanIp) {
        setSelectedIp('');
        setStage('error');
        setErrorMsg(
          'No local Wi-Fi/LAN IPv4 address was detected on this PC. Connect your PC and phone to the same Wi-Fi network and retry.',
        );
        return;
      }

      setSelectedIp(data.lanIp ?? hostname);
      setStage('waiting');
    } catch (err: unknown) {
      setStage('error');
      setErrorMsg(
        err instanceof Error ? err.message : 'Unable to start phone connection session.',
      );
    }
  }, []);

  // Start session when modal opens; cleanup when closed
  useEffect(() => {
    if (!isOpen) return;
    void startSession();
  }, [isOpen, startSession]);

  // Generate QR image whenever phoneUrl updates
  useEffect(() => {
    if (!phoneUrl) {
      setQrDataUrl('');
      return;
    }
    let active = true;
    QRCode.toDataURL(phoneUrl, {
      width: 240,
      margin: 2,
      color: {
        dark: '#103320',
        light: '#ffffff',
      },
    })
      .then((url) => {
        if (active) setQrDataUrl(url);
      })
      .catch(() => {
        if (active) setErrorMsg('Failed to render QR code.');
      });
    return () => {
      active = false;
    };
  }, [phoneUrl]);

  // Listen to SSE updates from backend
  useEffect(() => {
    if (!isOpen || !sessionId || !token) return;

    const es = new EventSource(
      `/api/phone-session/${encodeURIComponent(sessionId)}/events?token=${encodeURIComponent(token)}`,
    );

    es.addEventListener('phone_connected', () => {
      setStage('phone_connected');
    });

    es.addEventListener('photo_received', (evt) => {
      setStage('transferring');
      try {
        const payload = JSON.parse((evt as MessageEvent<string>).data) as {
          imageBase64: string;
          mimeType: SupportedImageMime;
          fileName: string;
        };
        const file = base64ToFile(payload.imageBase64, payload.mimeType, payload.fileName);
        es.close();
        void cancelSessionOnServer(sessionId, token);
        onPhotoReceivedRef.current(file);
      } catch {
        setStage('error');
        setErrorMsg('Received an invalid image payload from the phone.');
      }
    });

    es.addEventListener('session_expired', () => {
      setStage('expired');
      es.close();
    });

    es.addEventListener('session_cancelled', () => {
      es.close();
    });

    es.onerror = () => {
      // Allow transient reconnects unless session is already terminal
      if (es.readyState === EventSource.CLOSED) {
        setStage((prev) => (prev === 'transferring' ? prev : 'error'));
      }
    };

    return () => {
      es.close();
    };
  }, [isOpen, sessionId, token, cancelSessionOnServer]);

  const handleCancel = async () => {
    await cancelSessionOnServer(sessionId, token);
    setSessionId(null);
    setToken(null);
    onClose();
  };

  const handleCopyUrl = async () => {
    if (!phoneUrl) return;
    try {
      await navigator.clipboard.writeText(phoneUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // ignore clipboard denial
    }
  };

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="phone-connect-title"
    >
      <div className="w-full max-w-md rounded-3xl bg-white border border-slate-200 shadow-2xl p-5 sm:p-6 space-y-4">
        {/* Header */}
        <div className="flex items-start justify-between gap-3 border-b border-slate-100 pb-3.5">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-forest-100 text-forest-700">
              <Smartphone className="h-5 w-5" />
            </div>
            <div>
              <h3 id="phone-connect-title" className="font-display text-base font-bold text-slate-900">
                Scan Using Phone
              </h3>
              <p className="text-xs text-slate-500">Wireless Phone-to-PC Camera Link</p>
            </div>
          </div>
          <button
            type="button"
            onClick={handleCancel}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
            aria-label="Close phone connection modal"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Instruction Message */}
        <p className="text-sm font-medium text-center text-slate-800">
          Scan this QR code using your phone to connect.
        </p>

        {/* QR Code Area */}
        <div className="flex flex-col items-center justify-center rounded-2xl border border-slate-200 bg-slate-50/70 p-4 space-y-3">
          {stage === 'initializing' ? (
            <div className="h-52 flex flex-col items-center justify-center gap-2 text-slate-500">
              <Loader2 className="h-7 w-7 animate-spin text-forest-700" />
              <span className="text-xs">Generating pairing QR code...</span>
            </div>
          ) : qrDataUrl ? (
            <img
              src={qrDataUrl}
              alt="QR code to connect phone to RE:CYCLE AI"
              className="h-52 w-52 rounded-xl border border-slate-200 bg-white p-2 shadow-2xs"
            />
          ) : (
            <div className="h-52 flex flex-col items-center justify-center gap-2 text-center px-4">
              <AlertTriangle className="h-7 w-7 text-amber-600" />
              <p className="text-xs text-slate-600">QR code unavailable.</p>
            </div>
          )}

          {/* Real-time Connection Status */}
          <div className="w-full flex items-center justify-center">
            {stage === 'waiting' && (
              <span className="inline-flex items-center gap-2 rounded-full bg-amber-50 border border-amber-200 px-3 py-1 text-xs font-medium text-amber-800">
                <span className="h-2 w-2 rounded-full bg-amber-500 animate-pulse" />
                Waiting for phone to scan...
              </span>
            )}
            {stage === 'phone_connected' && (
              <span className="inline-flex items-center gap-2 rounded-full bg-emerald-50 border border-emerald-200 px-3 py-1 text-xs font-semibold text-emerald-800">
                <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" />
                Phone connected · Ready to capture photo
              </span>
            )}
            {stage === 'transferring' && (
              <span className="inline-flex items-center gap-2 rounded-full bg-forest-100 border border-forest-200 px-3 py-1 text-xs font-semibold text-forest-800">
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
                Receiving photo &amp; starting AI analysis...
              </span>
            )}
            {stage === 'expired' && (
              <span className="inline-flex items-center gap-2 rounded-full bg-rose-50 border border-rose-200 px-3 py-1 text-xs font-medium text-rose-800">
                Pairing session expired
              </span>
            )}
          </div>
        </div>

        {/* Network Adapter Selector & Copy Link (for same Wi-Fi) */}
        {lanInterfaces.length > 0 && (
          <div className="rounded-xl border border-slate-200 bg-slate-50 p-3 space-y-2 text-xs">
            <div className="flex items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1.5 font-semibold text-slate-700">
                <Wifi className="h-3.5 w-3.5 text-forest-600" />
                PC Wi-Fi / LAN IP
              </span>
              {lanInterfaces.length > 1 ? (
                <select
                  value={selectedIp}
                  onChange={(e) => setSelectedIp(e.target.value)}
                  aria-label="Select PC LAN IP address"
                  className="rounded-lg border border-slate-200 bg-white px-2 py-1 text-xs font-medium text-slate-800"
                >
                  {lanInterfaces.map((iface) => (
                    <option key={`${iface.name}-${iface.address}`} value={iface.address}>
                      {iface.address} ({iface.name})
                    </option>
                  ))}
                </select>
              ) : (
                <span className="font-mono font-semibold text-forest-800">{selectedIp}</span>
              )}
            </div>

            {phoneUrl && (
              <div className="flex items-center justify-between gap-2 rounded-lg bg-white border border-slate-200 px-2.5 py-1.5">
                <span className="truncate font-mono text-[11px] text-slate-500">{phoneUrl}</span>
                <button
                  type="button"
                  onClick={handleCopyUrl}
                  className="shrink-0 inline-flex items-center gap-1 text-[11px] font-semibold text-forest-700 hover:text-forest-900"
                >
                  {copied ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
                  {copied ? 'Copied' : 'Copy'}
                </button>
              </div>
            )}

            <p className="text-[11px] text-slate-500">
              Ensure your phone and PC are on the same Wi-Fi network.
            </p>
          </div>
        )}

        {errorMsg && (
          <div className="rounded-xl border border-rose-200 bg-rose-50 p-3 text-xs text-rose-800 flex items-start gap-2">
            <AlertTriangle className="h-4 w-4 text-rose-600 shrink-0 mt-0.5" />
            <span>{errorMsg}</span>
          </div>
        )}

        {/* Footer Actions */}
        <div className="flex items-center gap-2.5 pt-1">
          {(stage === 'error' || stage === 'expired') && (
            <button
              type="button"
              onClick={startSession}
              className="flex-1 inline-flex items-center justify-center gap-1.5 rounded-xl bg-forest-700 px-4 py-2.5 text-xs sm:text-sm font-semibold text-white hover:bg-forest-800"
            >
              <RefreshCw className="h-4 w-4" />
              New QR Code
            </button>
          )}
          <button
            type="button"
            onClick={handleCancel}
            className="flex-1 inline-flex items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-xs sm:text-sm font-semibold text-slate-700 hover:bg-slate-50"
          >
            Cancel Connection
          </button>
        </div>
      </div>
    </div>
  );
};
