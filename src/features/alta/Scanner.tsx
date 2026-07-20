// ponytail: PRENDIDO. BarcodeDetector es nativo del navegador — cero dependencias.
// Firefox y iOS no lo traen: ahí no rompemos, mostramos el fallback y queda el input manual.
// No se simplifica el manejo de permisos: cámara denegada se dice, no se traga.
import { useEffect, useRef, useState } from 'react';
import { Button } from '../../ui/atoms';

// BarcodeDetector todavía no está en las libs de TS. Declaración mínima de lo que usamos.
type Detector = { detect(source: CanvasImageSource): Promise<{ rawValue: string }[]> };
type DetectorCtor = new (opts?: { formats?: string[] }) => Detector;

const soportado = () => typeof window !== 'undefined' && 'BarcodeDetector' in window;

export function mensajeError(e: unknown): string {
  if (e instanceof DOMException && e.name === 'NotAllowedError') {
    return 'Permiso de cámara denegado. Usá el input manual de EAN.';
  }
  return 'No se pudo abrir la cámara. Usá el input manual de EAN.';
}

export function Scanner({ onDetect, onCerrar }: { onDetect: (ean: string) => void; onCerrar: () => void }) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const onDetectRef = useRef(onDetect); // en un ref para no re-lanzar el efecto en cada render del padre
  onDetectRef.current = onDetect;
  const [error, setError] = useState<string | null>(null);
  const hay = soportado();

  useEffect(() => {
    if (!hay) return;
    const Ctor = (window as unknown as { BarcodeDetector: DetectorCtor }).BarcodeDetector;
    const detector = new Ctor({ formats: ['ean_13', 'ean_8', 'upc_a', 'upc_e'] });
    let stream: MediaStream | null = null;
    let timer: number | undefined;
    let hecho = false; // dispara onDetect una sola vez

    (async () => {
      try {
        stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' } });
        const v = videoRef.current;
        if (!v) return;
        v.srcObject = stream;
        await v.play();
        // ponytail: sondeo cada 300 ms. Suficiente para un mostrador; subir a rAF si hiciera falta fluidez.
        timer = window.setInterval(async () => {
          if (hecho) return;
          try {
            const [primero] = await detector.detect(v);
            if (primero?.rawValue) {
              hecho = true;
              onDetectRef.current(primero.rawValue);
            }
          } catch {
            /* frame sin código legible: seguir */
          }
        }, 300);
      } catch (e) {
        setError(mensajeError(e));
      }
    })();

    return () => {
      if (timer) clearInterval(timer);
      stream?.getTracks().forEach((t) => t.stop()); // apagar la cámara al cerrar/desmontar
    };
  }, [hay]);

  if (!hay) {
    return (
      <p className="flex flex-wrap items-center gap-2 text-tinta-2">
        Tu navegador no soporta escaneo con cámara (Firefox/iOS). Usá el input manual de EAN de arriba.
        <Button variant="sec" onClick={onCerrar}>Cerrar</Button>
      </p>
    );
  }

  return (
    <div className="flex flex-col gap-2">
      {error ? <p className="text-tinta-2">{error}</p> : <video ref={videoRef} width={320} playsInline muted />}
      <div><Button variant="sec" onClick={onCerrar}>Cerrar cámara</Button></div>
    </div>
  );
}
