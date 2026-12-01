
import {
  BrowserMultiFormatReader,
  type IScannerControls
} from '@zxing/browser';

import {
  BarcodeFormat,
  DecodeHintType
} from '@zxing/library';

// Niveles estimados de iluminación
export type NivelLuz =
  | 'Poca iluminación'
  | 'Iluminación moderada'
  | 'Buena iluminación';

// ========================================
// PERMISO DEL ACELERÓMETRO EN IPHONE
// ========================================

export async function pedirMovimientoWeb(): Promise<boolean> {

  if (
    !window.isSecureContext ||
    typeof window.DeviceMotionEvent === 'undefined'
  ) {
    return false;
  }

  const Motion = window.DeviceMotionEvent as
    typeof DeviceMotionEvent & {
      requestPermission?: () => Promise<'granted' | 'denied'>;
    };

  if (typeof Motion.requestPermission === 'function') {

    const permiso = await Motion.requestPermission();

    return permiso === 'granted';
  }

  return true;
}

// ========================================
// CÁMARA, ESCÁNER E ILUMINACIÓN WEB
// ========================================

export function abrirCamaraWeb(
  modo: 'escanear' | 'luz',
  onLuz: (nivel: NivelLuz) => void,
  signal: AbortSignal
): Promise<string | null> {

  if (signal.aborted) {
    return Promise.resolve(null);
  }

  if (
    !window.isSecureContext ||
    !navigator.mediaDevices?.getUserMedia
  ) {
    return Promise.reject(
      new Error('La cámara requiere HTTPS.')
    );
  }

  return new Promise((resolve, reject) => {

    let cerrado = false;
    let stream: MediaStream | undefined;
    let controls: IScannerControls | undefined;
    let timer: number | undefined;

    // Ventana del escáner
    const panel = document.createElement('dialog');

    panel.style.cssText = `
      width: min(92vw, 500px);
      max-height: 90dvh;
      border: 0;
      border-radius: 16px;
      padding: 16px;
      background: white;
      color: #222;
      box-sizing: border-box;
    `;

    const titulo = document.createElement('h2');

    titulo.textContent =
      modo === 'escanear'
        ? 'Escanear código de barras'
        : 'Comprobar iluminación';

    panel.setAttribute(
      'aria-label',
      titulo.textContent
    );

    // Vista previa de cámara
    const video = document.createElement('video');

    video.autoplay = true;
    video.muted = true;
    video.playsInline = true;

    video.setAttribute('playsinline', '');

    video.style.cssText = `
      display: block;
      width: 100%;
      max-height: 55dvh;
      background: #111;
      object-fit: contain;
      border-radius: 10px;
    `;

    const estado = document.createElement('p');

    estado.textContent = 'Solicitando permiso de cámara...';

    estado.setAttribute('aria-live', 'polite');

    // Botón para cerrar la cámara
    const cerrar = document.createElement('button');

    cerrar.type = 'button';

    cerrar.textContent =
      modo === 'luz'
        ? 'Terminar'
        : 'Cerrar escáner';

    cerrar.style.cssText = `
      display: block;
      width: 100%;
      padding: 12px;
      background: #1761b5;
      color: white;
      border: 0;
      border-radius: 8px;
      font: inherit;
    `;

    // Liberar todos los recursos
    const terminar = (
      codigo: string | null,
      error?: unknown
    ) => {

      if (cerrado) return;

      cerrado = true;

      if (timer !== undefined) {
        window.clearInterval(timer);
      }

      try {
        controls?.stop();
      } catch {
        // Los tracks también se detienen abajo.
      }

      stream?.getTracks().forEach(track => {
        track.stop();
      });

      video.pause();
      video.srcObject = null;

      signal.removeEventListener('abort', cancelar);

      window.removeEventListener('pagehide', cancelar);

      document.removeEventListener(
        'visibilitychange',
        ocultar
      );

      panel.remove();

      if (error !== undefined) {
        reject(error);
      } else {
        resolve(codigo);
      }
    };

    const cancelar = () => terminar(null);

    const ocultar = () => {
      if (document.hidden) cancelar();
    };

    cerrar.onclick = cancelar;

    panel.addEventListener('cancel', e => {
      e.preventDefault();
      cancelar();
    });

    signal.addEventListener(
      'abort',
      cancelar,
      { once: true }
    );

    window.addEventListener('pagehide', cancelar);

    document.addEventListener(
      'visibilitychange',
      ocultar
    );

    panel.append(
      titulo,
      video,
      estado,
      cerrar
    );

    document.body.append(panel);

    try {
      panel.showModal();
    } catch (error) {
      terminar(null, error);
      return;
    }

    // ========================================
    // ESTIMAR ILUMINACIÓN MEDIANTE LA CÁMARA
    // ========================================

    const canvas = document.createElement('canvas');

    canvas.width = 32;
    canvas.height = 24;

    const ctx = canvas.getContext('2d', {
      willReadFrequently: true
    });

    const medir = () => {

      if (
        cerrado ||
        !ctx ||
        !video.videoWidth ||
        video.readyState < 2
      ) {
        return;
      }

      ctx.drawImage(video, 0, 0, 32, 24);

      const data = ctx.getImageData(
        0, 0, 32, 24
      ).data;

      let suma = 0;

      for (let i = 0; i < data.length; i += 4) {

        suma +=
          0.2126 * data[i] +
          0.7152 * data[i + 1] +
          0.0722 * data[i + 2];
      }

      const promedio = suma / (data.length / 4);

      let nivel: NivelLuz;

      if (promedio < 55) {

        nivel = 'Poca iluminación';

      } else if (promedio < 110) {

        nivel = 'Iluminación moderada';

      } else {

        nivel = 'Buena iluminación';
      }

      onLuz(nivel);

      estado.textContent =
        nivel + ' (estimación por cámara, no lux)';
    };

    // ========================================
    // INICIAR CÁMARA TRASERA
    // ========================================

    void (async () => {

      try {

        stream = await navigator.mediaDevices.getUserMedia({

          audio: false,

          video: {
            facingMode: {
              ideal: 'environment'
            },
            width: {
              ideal: 1280
            },
            height: {
              ideal: 720
            }
          }
        });

        if (cerrado) {

          stream.getTracks().forEach(t => t.stop());

          return;
        }

        video.srcObject = stream;

        await video.play();

        if (cerrado) return;

        estado.textContent = 'Comprobando iluminación...';

        timer = window.setInterval(medir, 500);

        // ========================================
        // ESCANEAR CÓDIGOS DE BARRAS
        // ========================================

        if (modo === 'escanear') {

          const hints = new Map<DecodeHintType, unknown>();

          hints.set(
            DecodeHintType.POSSIBLE_FORMATS,
            [
              BarcodeFormat.EAN_13,
              BarcodeFormat.EAN_8,
              BarcodeFormat.UPC_A,
              BarcodeFormat.UPC_E,
              BarcodeFormat.CODE_128,
              BarcodeFormat.CODE_39
            ]
          );

          const reader = new BrowserMultiFormatReader(hints);

          const activo = await reader.decodeFromStream(

            stream,

            video,

            (resultado, _error, control) => {

              if (!cerrado && resultado) {

                controls = control;

                terminar(
                  resultado.getText().trim() || null
                );
              }
            }
          );

          if (cerrado) {

            activo.stop();

          } else {

            controls = activo;
          }
        }

      } catch (error) {

        terminar(null, error);
      }

    })();

  });
}
