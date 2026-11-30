import { useEffect, useRef, useState } from "react";
import { BrowserMultiFormatReader } from "@zxing/browser";
import { DecodeHintType, BarcodeFormat } from "@zxing/library";

const HINTS = new Map([
  [
    DecodeHintType.POSSIBLE_FORMATS,
    [
      BarcodeFormat.EAN_13,
      BarcodeFormat.EAN_8,
      BarcodeFormat.UPC_A,
      BarcodeFormat.UPC_E,
      BarcodeFormat.CODE_128,
      BarcodeFormat.CODE_39,
      BarcodeFormat.QR_CODE,
    ],
  ],
]);

/**
 * Opens the rear camera and calls onDetected(text) once per scan.
 * The camera is released on unmount or when `active` becomes false.
 * Browsers only allow camera access on HTTPS or localhost.
 */
function BarcodeScanner({ active = true, onDetected }) {
  const videoRef = useRef(null);
  const onDetectedRef = useRef(onDetected);
  const [startError, setStartError] = useState("");
  const cameraSupported = Boolean(navigator.mediaDevices?.getUserMedia);
  const error = cameraSupported
    ? startError
    : "Camera is not available. Open this page over HTTPS (or localhost) and allow camera access.";

  useEffect(() => {
    onDetectedRef.current = onDetected;
  }, [onDetected]);

  useEffect(() => {
    if (!active) return undefined;

    if (!cameraSupported) return undefined;

    let controls = null;
    let cancelled = false;
    let handled = false;

    const reader = new BrowserMultiFormatReader(HINTS);

    reader
      .decodeFromConstraints(
        { video: { facingMode: { ideal: "environment" } } },
        videoRef.current,
        (result) => {
          if (!result || handled) return;
          handled = true;
          if (navigator.vibrate) navigator.vibrate(60);
          onDetectedRef.current?.(result.getText());
        },
      )
      .then((c) => {
        if (cancelled) c.stop();
        else controls = c;
      })
      .catch((err) => {
        if (cancelled) return;
        setStartError(
          err?.name === "NotAllowedError"
            ? "Camera permission was denied. Allow camera access in your browser settings."
            : "Could not start the camera. You can type the barcode instead.",
        );
      });

    return () => {
      cancelled = true;
      controls?.stop();
    };
  }, [active, cameraSupported]);

  return (
    <div className="space-y-2">
      <div className="relative overflow-hidden rounded-lg bg-black">
        <video
          ref={videoRef}
          className="aspect-[4/3] w-full object-cover"
          muted
          playsInline
        />
        <div className="pointer-events-none absolute inset-x-8 top-1/2 h-0.5 -translate-y-1/2 bg-red-500/80" />
      </div>
      {error && <p className="text-sm text-red-600">{error}</p>}
    </div>
  );
}

export default BarcodeScanner;
