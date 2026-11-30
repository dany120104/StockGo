
import React, { useEffect, useState } from 'react';

import {
  IonPage,
  IonHeader,
  IonToolbar,
  IonTitle,
  IonContent,
  IonCard,
  IonCardContent,
  IonButton,
  IonSegment,
  IonSegmentButton,
  IonLabel,
  IonSpinner,
  IonText
} from '@ionic/react';

import { supabase } from '../lib/supabase';
import { jsPDF } from 'jspdf';
import { autoTable } from 'jspdf-autotable';
import { Capacitor } from '@capacitor/core';
import { Filesystem, Directory } from '@capacitor/filesystem';
import { Share } from '@capacitor/share';

type Periodo = 'dia' | 'semana' | 'mes' | 'anio';

interface ProductoRelacion {
  nombre: string;
  imagen_url: string | null;
}

interface Movimiento {
  id: string;
  producto_id: string;
  tipo: 'entrada' | 'salida';
  cantidad: number;
  fecha: string;
  motivo: string | null;
  stock_anterior: number;
  stock_nuevo: number;
  productos: ProductoRelacion | null;
}

const textoPeriodo: Record<Periodo, string> = {
  dia: 'Diario',
  semana: 'Semanal',
  mes: 'Mensual',
  anio: 'Anual'
};

function fechaLocal(fecha: Date): string {
  const anio = fecha.getFullYear();
  const mes = String(fecha.getMonth() + 1).padStart(2, '0');
  const dia = String(fecha.getDate()).padStart(2, '0');

  return `${anio}-${mes}-${dia}`;
}

function inicioPeriodo(fecha: Date, periodo: Periodo): Date {
  const resultado = new Date(
    fecha.getFullYear(),
    fecha.getMonth(),
    fecha.getDate()
  );

  if (periodo === 'semana') {
    resultado.setDate(
      resultado.getDate() - ((resultado.getDay() + 6) % 7)
    );
  }

  if (periodo === 'mes') {
    resultado.setDate(1);
  }

  if (periodo === 'anio') {
    resultado.setMonth(0, 1);
  }

  return resultado;
}

function finPeriodo(inicio: Date, periodo: Periodo): Date {
  const resultado = new Date(inicio);

  if (periodo === 'dia') {
    resultado.setDate(resultado.getDate() + 1);
  }

  if (periodo === 'semana') {
    resultado.setDate(resultado.getDate() + 7);
  }

  if (periodo === 'mes') {
    resultado.setMonth(resultado.getMonth() + 1);
  }

  if (periodo === 'anio') {
    resultado.setFullYear(resultado.getFullYear() + 1);
  }

  return resultado;
}

function fechaVisible(fecha: Date): string {
  return fecha.toLocaleDateString('es-MX', {
    day: '2-digit',
    month: 'long',
    year: 'numeric'
  });
}

function moverPeriodo(
  fecha: Date,
  periodo: Periodo,
  paso: number
): Date {
  const resultado = inicioPeriodo(fecha, periodo);

  if (periodo === 'dia') {
    resultado.setDate(resultado.getDate() + paso);
  }

  if (periodo === 'semana') {
    resultado.setDate(resultado.getDate() + paso * 7);
  }

  if (periodo === 'mes') {
    resultado.setMonth(resultado.getMonth() + paso);
  }

  if (periodo === 'anio') {
    resultado.setFullYear(resultado.getFullYear() + paso);
  }

  return resultado;
}

// Convertir una imagen a JPEG para incorporarla al PDF
async function imagenComoJPEG(url: string): Promise<string> {
  const respuesta = await fetch(url);

  if (!respuesta.ok) {
    throw new Error(
      `No se pudo descargar la imagen: ${respuesta.status}`
    );
  }

  const blob = await respuesta.blob();
  const temporal = URL.createObjectURL(blob);

  try {
    const imagen = await new Promise<HTMLImageElement>(
      (resolve, reject) => {
        const img = new Image();

        img.onload = () => resolve(img);

        img.onerror = () => {
          reject(new Error('Formato de imagen no compatible'));
        };

        img.src = temporal;
      }
    );

    const maximo = 600;

    const escala = Math.min(
      1,
      maximo / Math.max(imagen.width, imagen.height)
    );

    const canvas = document.createElement('canvas');

    canvas.width = Math.max(
      1,
      Math.round(imagen.width * escala)
    );

    canvas.height = Math.max(
      1,
      Math.round(imagen.height * escala)
    );

    const contexto = canvas.getContext('2d');

    if (!contexto) {
      throw new Error('No se pudo preparar la imagen');
    }

    contexto.fillStyle = '#ffffff';

    contexto.fillRect(
      0,
      0,
      canvas.width,
      canvas.height
    );

    contexto.drawImage(
      imagen,
      0,
      0,
      canvas.width,
      canvas.height
    );

    return canvas.toDataURL('image/jpeg', 0.8);
  } finally {
    URL.revokeObjectURL(temporal);
  }
}

// Obtener el logotipo de StockGo
async function logoDelReporte(): Promise<string> {
  try {
    return await imagenComoJPEG('/stockgo-logo.png');
  } catch {
    // Crear un logotipo alternativo
    const canvas = document.createElement('canvas');

    canvas.width = 600;
    canvas.height = 160;

    const contexto = canvas.getContext('2d');

    if (!contexto) {
      throw new Error('No se pudo preparar el logotipo');
    }

    contexto.fillStyle = '#ffffff';
    contexto.fillRect(0, 0, 600, 160);

    contexto.fillStyle = '#1256a5';
    contexto.fillRect(10, 15, 130, 130);

    contexto.fillStyle = '#ffffff';
    contexto.font = 'bold 70px Arial';
    contexto.fillText('SG', 22, 105);

    contexto.fillStyle = '#182c45';
    contexto.font = 'bold 78px Arial';
    contexto.fillText('StockGo', 165, 105);

    return canvas.toDataURL('image/jpeg', 0.9);
  }
}

// Crear la gráfica de entradas y salidas
function crearGrafica(
  movimientos: Movimiento[],
  periodo: Periodo,
  inicio: Date
): string {
  const etiquetas: string[] = [];
  const valoresEntrada: number[] = [];
  const valoresSalida: number[] = [];

  const total =
    periodo === 'dia'
      ? 24
      : periodo === 'semana'
        ? 7
        : periodo === 'mes'
          ? new Date(
              inicio.getFullYear(),
              inicio.getMonth() + 1,
              0
            ).getDate()
          : 12;

  for (let i = 0; i < total; i++) {
    let etiqueta = '';

    if (periodo === 'dia') {
      etiqueta = `${i}h`;
    } else if (periodo === 'semana') {
      etiqueta = ['L', 'M', 'M', 'J', 'V', 'S', 'D'][i];
    } else if (periodo === 'mes') {
      etiqueta = String(i + 1);
    } else {
      etiqueta = [
        'Ene', 'Feb', 'Mar', 'Abr',
        'May', 'Jun', 'Jul', 'Ago',
        'Sep', 'Oct', 'Nov', 'Dic'
      ][i];
    }

    etiquetas.push(etiqueta);
    valoresEntrada.push(0);
    valoresSalida.push(0);
  }

  // Sumar entradas y salidas por fecha
  for (const movimiento of movimientos) {
    const fecha = new Date(movimiento.fecha);

    let indice = 0;

    if (periodo === 'dia') {
      indice = fecha.getHours();
    } else if (periodo === 'semana') {
      indice = (fecha.getDay() + 6) % 7;
    } else if (periodo === 'mes') {
      indice = fecha.getDate() - 1;
    } else {
      indice = fecha.getMonth();
    }

    if (indice < 0 || indice >= total) {
      continue;
    }

    if (movimiento.tipo === 'entrada') {
      valoresEntrada[indice] += Number(movimiento.cantidad);
    } else {
      valoresSalida[indice] += Number(movimiento.cantidad);
    }
  }

  const canvas = document.createElement('canvas');

  canvas.width = 1120;
  canvas.height = 450;

  const contexto = canvas.getContext('2d');

  if (!contexto) {
    throw new Error('No se pudo generar la gráfica');
  }

  contexto.fillStyle = '#ffffff';
  contexto.fillRect(0, 0, canvas.width, canvas.height);

  contexto.fillStyle = '#182c45';
  contexto.font = 'bold 25px Arial';

  contexto.fillText(
    'Entradas y salidas por periodo',
    38,
    38
  );

  // Leyenda de colores
  contexto.fillStyle = '#238653';
  contexto.fillRect(740, 19, 18, 16);

  contexto.fillStyle = '#333333';
  contexto.font = '17px Arial';
  contexto.fillText('Entradas', 767, 34);

  contexto.fillStyle = '#db6a3c';
  contexto.fillRect(905, 19, 18, 16);

  contexto.fillStyle = '#333333';
  contexto.fillText('Salidas', 932, 34);

  const x0 = 64;
  const y0 = 375;
  const ancho = 1000;
  const alto = 280;

  const maximo = Math.max(
    1,
    ...valoresEntrada,
    ...valoresSalida
  );

  // Dibujar líneas de referencia
  contexto.strokeStyle = '#d8dfe7';
  contexto.font = '16px Arial';

  for (let i = 0; i <= 4; i++) {
    const y = y0 - (i / 4) * alto;

    contexto.beginPath();
    contexto.moveTo(x0, y);
    contexto.lineTo(x0 + ancho, y);
    contexto.stroke();

    contexto.fillStyle = '#5f6770';

    contexto.fillText(
      String(Math.round(maximo * i / 4)),
      5,
      y + 5
    );
  }

  const grupo = ancho / total;

  // Dibujar barras
  for (let i = 0; i < total; i++) {
    const barra = Math.max(
      2,
      Math.min(19, grupo * 0.32)
    );

    const x = x0 + i * grupo + grupo / 2;

    const altoEntrada =
      (valoresEntrada[i] / maximo) * alto;

    const altoSalida =
      (valoresSalida[i] / maximo) * alto;

    contexto.fillStyle = '#238653';

    contexto.fillRect(
      x - barra - 1,
      y0 - altoEntrada,
      barra,
      altoEntrada
    );

    contexto.fillStyle = '#db6a3c';

    contexto.fillRect(
      x + 1,
      y0 - altoSalida,
      barra,
      altoSalida
    );

    if (
      total <= 12 ||
      i % 5 === 0 ||
      i === total - 1
    ) {
      contexto.fillStyle = '#444444';
      contexto.font = '14px Arial';
      contexto.textAlign = 'center';

      contexto.fillText(
        etiquetas[i],
        x,
        y0 + 25
      );

      contexto.textAlign = 'start';
    }
  }

  return canvas.toDataURL('image/png');
}

// Pantalla principal de reportes
const Reportes: React.FC = () => {
  const [periodo, setPeriodo] = useState<Periodo>('semana');

  const [fecha, setFecha] = useState<Date>(
    () => new Date()
  );

  const [movimientos, setMovimientos] =
    useState<Movimiento[]>([]);

  const [cargando, setCargando] = useState(false);
  const [cargado, setCargado] = useState(false);
  const [generando, setGenerando] = useState(false);

  const [error, setError] = useState('');
  const [aviso, setAviso] = useState('');

  const inicio = inicioPeriodo(fecha, periodo);
  const fin = finPeriodo(inicio, periodo);

  const ultimoDia = new Date(fin.getTime() - 1);

  const entradas = movimientos
    .filter((m) => m.tipo === 'entrada')
    .reduce(
      (total, m) => total + Number(m.cantidad),
      0
    );

  const salidas = movimientos
    .filter((m) => m.tipo === 'salida')
    .reduce(
      (total, m) => total + Number(m.cantidad),
      0
    );

  const balance = entradas - salidas;

  // Consultar movimientos desde Supabase
  useEffect(() => {
    let cancelado = false;

    const consultar = async () => {
      setCargando(true);
      setCargado(false);
      setError('');
      setAviso('');
      setMovimientos([]);

      try {
        const {
          data: auth,
          error: errorAuth
        } = await supabase.auth.getUser();

        if (errorAuth || !auth.user) {
          throw new Error('Inicia sesión nuevamente');
        }

        const resultado: Movimiento[] = [];

        let desde = 0;
        const tamano = 500;

        while (true) {
          const {
            data,
            error: errorConsulta
          } = await supabase
            .from('movimientos')
            .select(`
              id,
              producto_id,
              tipo,
              cantidad,
              fecha,
              motivo,
              stock_anterior,
              stock_nuevo,
              productos!movimiento_producto_fk(
                nombre,
                imagen_url
              )
            `)
            .eq('encargado_id', auth.user.id)
            .gte('fecha', inicio.toISOString())
            .lt('fecha', fin.toISOString())
            .order('fecha', { ascending: true })
            .order('id', { ascending: true })
            .range(
              desde,
              desde + tamano - 1
            );

          if (errorConsulta) {
            throw errorConsulta;
          }

          if (cancelado) {
            return;
          }

          const lote = (data ?? []).map((m) => ({
            ...m,
            tipo: m.tipo as 'entrada' | 'salida',
            productos: Array.isArray(m.productos)
              ? m.productos[0] ?? null
              : m.productos
          })) as Movimiento[];

          resultado.push(...lote);

          if (lote.length < tamano) {
            break;
          }

          desde += tamano;
        }

        if (!cancelado) {
          setMovimientos(resultado);
          setCargado(true);
        }
      } catch (err) {
        console.error(
          'Error al consultar movimientos:',
          err
        );

        if (!cancelado) {
          setError(
            'No se pudieron cargar los movimientos.'
          );
        }
      } finally {
        if (!cancelado) {
          setCargando(false);
        }
      }
    };

    void consultar();

    return () => {
      cancelado = true;
    };
  }, [periodo, fecha]);

  // Generar el documento PDF
  const generarPDF = async () => {
    if (!cargado || cargando || generando) {
      return;
    }

    setGenerando(true);
    setError('');
    setAviso('');

    try {
      const pdf = new jsPDF({
        orientation: 'landscape',
        format: 'a4'
      });

      const ancho = pdf.internal.pageSize.getWidth();
      const altura = pdf.internal.pageSize.getHeight();

      // Encabezado con logotipo
      const logo = await logoDelReporte();

      pdf.addImage(
        logo,
        'JPEG',
        14,
        10,
        54,
        14
      );

      pdf.setFont('helvetica', 'bold');
      pdf.setFontSize(16);

      pdf.text(
        `REPORTE ${textoPeriodo[periodo].toUpperCase()}`,
        75,
        20
      );

      pdf.setFont('helvetica', 'normal');
      pdf.setFontSize(10);

      pdf.text(
        `Periodo: ${fechaVisible(inicio)} al ${fechaVisible(ultimoDia)}`,
        14,
        36
      );

      pdf.text(
        `Generado: ${new Date().toLocaleString('es-MX')}`,
        14,
        43
      );

      // Resumen del inventario
      pdf.text(
        `Movimientos: ${movimientos.length}`,
        14,
        53
      );

      pdf.text(
        `Entradas: ${entradas} unidades`,
        82,
        53
      );

      pdf.text(
        `Salidas: ${salidas} unidades`,
        155,
        53
      );

      pdf.text(
        `Balance: ${balance} unidades`,
        227,
        53
      );

      // Gráfica de movimientos
      const grafica = crearGrafica(
        movimientos,
        periodo,
        inicio
      );

      pdf.addImage(
        grafica,
        'PNG',
        14,
        60,
        ancho - 28,
        91
      );

      // Tabla de movimientos
      pdf.setFont('helvetica', 'bold');
      pdf.setFontSize(11);

      pdf.text(
        'Detalle de movimientos',
        14,
        161
      );

      autoTable(pdf, {
        startY: 166,

        head: [[
          'Fecha',
          'Producto',
          'Tipo',
          'Cantidad',
          'Antes',
          'Despues',
          'Motivo'
        ]],

        body: movimientos.length > 0
          ? movimientos.map((m) => [
              new Date(m.fecha).toLocaleString('es-MX'),
              m.productos?.nombre ??
                'Producto no disponible',
              m.tipo === 'entrada'
                ? 'Entrada'
                : 'Salida',
              String(m.cantidad),
              String(m.stock_anterior),
              String(m.stock_nuevo),
              m.motivo ?? '-'
            ])
          : [[
              '-',
              'No hubo movimientos',
              '-',
              '0',
              '-',
              '-',
              '-'
            ]],

        theme: 'grid',

        styles: {
          fontSize: 8,
          cellPadding: 2,
          overflow: 'linebreak'
        },

        headStyles: {
          fillColor: [18, 86, 165]
        },

        margin: {
          left: 14,
          right: 14,
          top: 18,
          bottom: 15
        }
      });

      // Galería de fotografías de productos
      const porProducto = new Map<
        string,
        { nombre: string; url: string }
      >();

      for (const movimiento of movimientos) {
        const foto = movimiento.productos?.imagen_url;

        if (
          foto &&
          !porProducto.has(movimiento.producto_id)
        ) {
          porProducto.set(movimiento.producto_id, {
            nombre:
              movimiento.productos?.nombre ?? 'Producto',
            url: foto
          });
        }
      }

      let fotosIncluidas = 0;
      let fotosOmitidas = 0;

      let x = 14;
      let y = 30;

      const anchoFoto = 44;
      const altoFoto = 35;

      const espacioX = 10;
      const espacioY = 16;

      let paginaGaleria = false;

      for (const producto of porProducto.values()) {
        let imagen: string;

        try {
          imagen = await imagenComoJPEG(producto.url);
        } catch (err) {
          console.warn(
            'No se pudo cargar la fotografía:',
            producto.nombre,
            err
          );

          fotosOmitidas++;
          continue;
        }

        // Crear primera página de galería
        if (!paginaGaleria) {
          pdf.addPage();
          paginaGaleria = true;

          pdf.setFont('helvetica', 'bold');
          pdf.setFontSize(13);

          pdf.text(
            'Fotografias de productos del periodo',
            14,
            18
          );
        }

        // Pasar a la siguiente fila
        if (x + anchoFoto > ancho - 14) {
          x = 14;
          y += altoFoto + espacioY;
        }

        // Crear otra página si ya no hay espacio
        if (y + altoFoto + 10 > altura - 15) {
          pdf.addPage();

          pdf.setFont('helvetica', 'bold');
          pdf.setFontSize(13);

          pdf.text(
            'Fotografias de productos (continuacion)',
            14,
            18
          );

          x = 14;
          y = 30;
        }

        // Insertar fotografía
        pdf.addImage(
          imagen,
          'JPEG',
          x,
          y,
          anchoFoto,
          altoFoto
        );

        pdf.setFont('helvetica', 'normal');
        pdf.setFontSize(8);

        const lineas = pdf.splitTextToSize(
          producto.nombre,
          anchoFoto
        );

        pdf.text(
          lineas.slice(0, 2),
          x,
          y + altoFoto + 5
        );

        fotosIncluidas++;

        x += anchoFoto + espacioX;
      }

      // Avisos sobre las fotografías
      if (
        porProducto.size > 0 &&
        fotosOmitidas > 0
      ) {
        setAviso(
          `${fotosIncluidas} fotos agregadas; ` +
          `${fotosOmitidas} no se pudieron cargar. ` +
          'Revisa las URL o permisos de las imágenes.'
        );
      } else if (porProducto.size === 0) {
        setAviso(
          'PDF generado. No hay fotografías ' +
          'registradas para los productos de este periodo.'
        );
      }

      // Numeración de páginas
      const paginas = pdf.getNumberOfPages();

      for (let pagina = 1; pagina <= paginas; pagina++) {
        pdf.setPage(pagina);

        pdf.setFont('helvetica', 'normal');
        pdf.setFontSize(8);
        pdf.setTextColor(90);

        pdf.text(
          `StockGo | Pagina ${pagina} de ${paginas}`,
          14,
          altura - 6
        );
      }

      // Nombre del archivo generado
      const nombreArchivo =
        `StockGo_${periodo}_${fechaLocal(inicio)}.pdf`;

      // Guardar en Android
      if (Capacitor.isNativePlatform()) {
        const base64 = pdf
          .output('datauristring')
          .split(',')[1];

        const archivo = await Filesystem.writeFile({
          path: nombreArchivo,
          data: base64,
          directory: Directory.Cache
        });

        await Share.share({
          title: 'Reporte de inventario StockGo',
          text:
            `Reporte ${textoPeriodo[periodo].toLowerCase()}`,
          url: archivo.uri,
          dialogTitle: 'Guardar o compartir PDF'
        });
      } else {
        // Descargar en el navegador
        pdf.save(nombreArchivo);
      }
    } catch (err) {
      console.error(
        'Error al generar el PDF:',
        err
      );

      setError(
        'No se pudo generar o compartir el PDF.'
      );
    } finally {
      setGenerando(false);
    }
  };

  return (
    <IonPage>
      <IonHeader>
        <IonToolbar color="primary">
          <IonTitle>
            Reportes de inventario
          </IonTitle>
        </IonToolbar>
      </IonHeader>

      <IonContent className="ion-padding">

        <h2>
          Generar reporte
        </h2>

        <p>
          Elige el periodo y descarga el PDF
          con gráfica y fotografías disponibles.
        </p>

        {/* Selección del periodo */}
        <IonCard>
          <IonCardContent>

            <h3>Tipo de reporte</h3>

            <IonSegment
              scrollable
              value={periodo}
              onIonChange={(e) => {
                const seleccionado =
                  e.detail.value as Periodo | undefined;

                if (seleccionado) {
                  setPeriodo(seleccionado);
                }
              }}
            >
              <IonSegmentButton value="dia">
                <IonLabel>Diario</IonLabel>
              </IonSegmentButton>

              <IonSegmentButton value="semana">
                <IonLabel>Semanal</IonLabel>
              </IonSegmentButton>

              <IonSegmentButton value="mes">
                <IonLabel>Mensual</IonLabel>
              </IonSegmentButton>

              <IonSegmentButton value="anio">
                <IonLabel>Anual</IonLabel>
              </IonSegmentButton>
            </IonSegment>

            {/* Selección de fecha */}
            <p>
              <strong>Fecha de referencia:</strong>
            </p>

            <input
              type="date"
              aria-label="Fecha de referencia"
              value={fechaLocal(fecha)}
              onChange={(e) => {
                if (!e.target.value) {
                  return;
                }

                const [anio, mes, dia] =
                  e.target.value
                    .split('-')
                    .map(Number);

                setFecha(
                  new Date(anio, mes - 1, dia)
                );
              }}
              style={{
                padding: 12,
                width: '100%',
                maxWidth: 280,
                fontSize: 16,
                borderRadius: 8,
                border: '1px solid #aaa'
              }}
            />

            <h3>Periodo consultado</h3>

            <p>
              {fechaVisible(inicio)}
              {' al '}
              {fechaVisible(ultimoDia)}
            </p>

            {/* Navegación entre periodos */}
            <div
              style={{
                display: 'flex',
                flexWrap: 'wrap',
                gap: 8
              }}
            >
              <IonButton
                fill="outline"
                onClick={() =>
                  setFecha(
                    moverPeriodo(fecha, periodo, -1)
                  )
                }
              >
                Anterior
              </IonButton>

              <IonButton
                fill="outline"
                onClick={() =>
                  setFecha(
                    moverPeriodo(fecha, periodo, 1)
                  )
                }
              >
                Siguiente
              </IonButton>

              <IonButton
                fill="clear"
                onClick={() => setFecha(new Date())}
              >
                Actual
              </IonButton>
            </div>

          </IonCardContent>
        </IonCard>

        {/* Resumen */}
        <IonCard>
          <IonCardContent>
            <h3>Resumen del periodo</h3>

            {cargando ? (
              <IonSpinner />
            ) : cargado ? (
              <>
                <p>
                  Movimientos: {movimientos.length}
                </p>

                <p>
                  Entradas: {entradas} unidades
                </p>

                <p>
                  Salidas: {salidas} unidades
                </p>

                <p>
                  Balance: {balance} unidades
                </p>
              </>
            ) : (
              <p>Sin datos disponibles.</p>
            )}

          </IonCardContent>
        </IonCard>

        {/* Mensajes */}
        {error && (
          <IonText color="danger">
            <p role="alert">{error}</p>
          </IonText>
        )}

        {aviso && (
          <IonText color="medium">
            <p role="status">{aviso}</p>
          </IonText>
        )}

        {/* Botón para generar PDF */}
        <IonButton
          expand="block"
          disabled={!cargado || cargando || generando}
          onClick={() => void generarPDF()}
        >
          {generando
            ? 'Preparando PDF...'
            : 'Generar PDF'}
        </IonButton>

      </IonContent>
    </IonPage>
  );
};

export default Reportes;
