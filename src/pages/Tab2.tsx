
import React, { useState, useEffect, useRef } from 'react';

import {
  abrirCamaraWeb,
  pedirMovimientoWeb,
  type NivelLuz
} from '../lib/sensoresWeb';

import {
  IonPage,
  IonHeader,
  IonToolbar,
  IonTitle,
  IonContent,
  IonButton,
  IonIcon,
  IonSearchbar,
  IonCard,
  IonCardContent,
  IonBadge,
  IonSpinner,
  IonItem,
  IonInput,
  IonTextarea,
  IonText,
  IonModal,
  IonButtons,
  IonToggle,
  useIonViewWillEnter,
  useIonViewWillLeave
} from '@ionic/react';

import {
  cubeOutline,
  addOutline,
  refreshOutline,
  createOutline,
  folderOutline,
  pricetagOutline,
  barcodeOutline,
  arrowDownCircleOutline,
  arrowUpCircleOutline,
  closeOutline,
  sunnyOutline,
  moonOutline,
  phonePortraitOutline
} from 'ionicons/icons';

import { Capacitor } from '@capacitor/core';
import { Motion } from '@capacitor/motion';
import { LightSensor } from '@capgo/capacitor-light-sensor';

import {
  BarcodeScanner,
  BarcodeFormat
} from '@capacitor-mlkit/barcode-scanning';

import { useNavigate } from 'react-router-dom';
import { supabase } from '../lib/supabase';

// ========================================
// INTERFACES
// ========================================

interface Producto {
  id: string;
  nombre: string;
  cantidad: number;
  precio_venta: number;
  stock_minimo: number;
  codigo_barras: string | null;
  imagen_url: string | null;
}

type TipoMovimiento = 'entrada' | 'salida';

const Tab2: React.FC = () => {

  const navigate = useNavigate();

  const esNativo = Capacitor.isNativePlatform();

  // ========================================
  // ESTADOS DEL INVENTARIO
  // ========================================

  const [productos, setProductos] =
    useState<Producto[]>([]);

  const [busqueda, setBusqueda] = useState('');
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState('');
  const [mensaje, setMensaje] = useState('');

  // ========================================
  // ESTADOS DEL ESCÁNER
  // ========================================

  const [escaneando, setEscaneando] = useState(false);

  const [codigoManual, setCodigoManual] = useState('');

  const [codigoNoEncontrado, setCodigoNoEncontrado] =
    useState('');

  const [productoSeleccionado, setProductoSeleccionado] =
    useState<Producto | null>(null);

  // ========================================
  // ESTADOS DE MOVIMIENTOS
  // ========================================

  const [tipoMovimiento, setTipoMovimiento] =
    useState<TipoMovimiento>('entrada');

  const [cantidadMovimiento, setCantidadMovimiento] =
    useState('');

  const [motivoMovimiento, setMotivoMovimiento] =
    useState('');

  const [guardandoMovimiento, setGuardandoMovimiento] =
    useState(false);

  const [errorMovimiento, setErrorMovimiento] =
    useState('');

  // ========================================
  // ESTADOS DE LOS SENSORES
  // ========================================

  const [vistaActiva, setVistaActiva] = useState(false);

  const [agitarActivo, setAgitarActivo] = useState(false);

  const [lux, setLux] = useState<number | null>(null);

  const [luzWeb, setLuzWeb] =
    useState<NivelLuz | null>(null);

  const [sensorLuzDisponible, setSensorLuzDisponible] =
    useState(false);

  const [estadoLuz, setEstadoLuz] =
    useState('Comprobando iluminación...');

  const [estadoMovimiento, setEstadoMovimiento] =
    useState('Desactivado');

  // Referencias para evitar escaneos repetidos

  const ultimoGesto = useRef(0);

  const bloqueoEscaner = useRef(false);

  const permisoMovimientoPendiente = useRef(false);

  const camaraWeb = useRef<AbortController | null>(null);

  const escanearRef = useRef<() => void>(() => {});

  // ========================================
  // CARGAR PRODUCTOS
  // ========================================

  const cargarProductos = async () => {

    setCargando(true);
    setError('');

    try {

      const { data, error: errorConsulta } =
        await supabase
          .from('productos')
          .select(`
            id,
            nombre,
            cantidad,
            precio_venta,
            stock_minimo,
            codigo_barras,
            imagen_url
          `)
          .order('nombre', { ascending: true });

      if (errorConsulta) {
        throw errorConsulta;
      }

      setProductos(data ?? []);

    } catch (err) {

      console.error('Error al cargar productos:', err);

      setError('No se pudieron cargar los productos.');

    } finally {

      setCargando(false);
    }
  };

  // ========================================
  // CICLO DE VIDA DE LA PANTALLA
  // ========================================

  useIonViewWillEnter(() => {

    setVistaActiva(true);

    void cargarProductos();
  });

  useIonViewWillLeave(() => {

    setVistaActiva(false);

    camaraWeb.current?.abort();
  });

  // Liberar cámara cuando se cierra la pantalla o sesión

  useEffect(() => {

    return () => {

      camaraWeb.current?.abort();
    };

  }, []);

  // ========================================
  // FILTRAR PRODUCTOS
  // ========================================

  const productosFiltrados = productos.filter(producto => {

    const texto = busqueda.toLowerCase().trim();

    return (
      producto.nombre.toLowerCase().includes(texto) ||
      (producto.codigo_barras ?? '').includes(texto)
    );
  });

  // ========================================
  // BUSCAR POR CÓDIGO DE BARRAS
  // ========================================

  const buscarPorCodigo = async (
  codigo: string,
  desdeEscaner: boolean = false
) => {

    const codigoLimpio = codigo.trim();

    setError('');
    setMensaje('');
    setCodigoNoEncontrado('');

    if (!codigoLimpio) {

      setError('Escribe o escanea un código válido.');

      return;
    }

    try {

      const { data: usuario, error: errorAuth } =
        await supabase.auth.getUser();

      if (errorAuth || !usuario.user) {

        throw new Error('No existe una sesión activa.');
      }

      const { data, error: errorConsulta } =
        await supabase
          .from('productos')
          .select(`
            id,
            nombre,
            cantidad,
            precio_venta,
            stock_minimo,
            codigo_barras,
            imagen_url
          `)
          .eq('encargado_id', usuario.user.id)
          .eq('codigo_barras', codigoLimpio)
          .limit(2);

      if (errorConsulta) {
        throw errorConsulta;
      }

      if (!data || data.length === 0) {

  if (desdeEscaner) {

    navigate(
      '/tabs/agregar-producto?codigo_barras=' +
      encodeURIComponent(codigoLimpio)
    );

  } else {

    setCodigoNoEncontrado(codigoLimpio);

  }

  return;
}

      if (data.length > 1) {

        setError(
          'Existen productos duplicados con este código de barras.'
        );

        return;
      }

      const producto = data[0] as Producto;

      setProductoSeleccionado(producto);

      setCantidadMovimiento('');
      setMotivoMovimiento('');
      setTipoMovimiento('entrada');
      setErrorMovimiento('');
      setBusqueda('');

    } catch (err) {

      console.error('Error al buscar código:', err);

      setError(
        'No se pudo consultar el código en Supabase.'
      );
    }
  };

  // ========================================
  // ESCÁNER DE CÓDIGOS DE BARRAS
  // ANDROID, IPHONE Y WEB
  // ========================================

  const escanearCodigo = async () => {

    if (
      bloqueoEscaner.current ||
      escaneando ||
      cargando ||
      productoSeleccionado
    ) {
      return;
    }

    bloqueoEscaner.current = true;

    setEscaneando(true);
    setError('');
    setMensaje('');
    setCodigoNoEncontrado('');

    try {

      // ====================================
      // ESCÁNER WEB PARA IPHONE Y SAFARI
      // ====================================

      if (!esNativo) {

        const controlador = new AbortController();

        camaraWeb.current = controlador;

        setLuzWeb(null);

        try {

          const codigo = await abrirCamaraWeb(
            'escanear',
            setLuzWeb,
            controlador.signal
          );

          if (codigo && !controlador.signal.aborted) {

            setCodigoManual(codigo);

            await buscarPorCodigo(codigo, true);
          }

        } finally {

          if (camaraWeb.current === controlador) {

            camaraWeb.current = null;
          }
        }

        return;
      }

      // ====================================
      // ESCÁNER NATIVO DE CAPACITOR
      // ====================================

      const { supported } =
        await BarcodeScanner.isSupported();

      if (!supported) {

        setError(
          'Este dispositivo no admite el escáner.'
        );

        return;
      }

      // Comprobar módulo de Google en Android

      if (Capacitor.getPlatform() === 'android') {

        const { available } =
          await BarcodeScanner
            .isGoogleBarcodeScannerModuleAvailable();

        if (!available) {

          await BarcodeScanner
            .installGoogleBarcodeScannerModule();

          setMensaje(
            'Se inició la instalación del módulo de escaneo. ' +
            'Cuando termine, vuelve a intentarlo.'
          );

          return;
        }
      }

      const resultado = await BarcodeScanner.scan({

        formats: [
          BarcodeFormat.Ean13,
          BarcodeFormat.Ean8,
          BarcodeFormat.UpcA,
          BarcodeFormat.UpcE,
          BarcodeFormat.Code128,
          BarcodeFormat.Code39
        ],

        autoZoom: true
      });

      const codigo =
        resultado.barcodes[0]?.rawValue?.trim();

      if (!codigo) {
        return;
      }

      setCodigoManual(codigo);

      await buscarPorCodigo(codigo);

    } catch (err) {

      console.error('Error del escáner:', err);

      setError(

        Capacitor.getPlatform() === 'android'

          ? 'No se pudo abrir el escáner. Comprueba el módulo de Google.'

          : 'No se pudo abrir la cámara. Revisa los permisos e intenta abrirla con el botón.'
      );

    } finally {

      setEscaneando(false);

      bloqueoEscaner.current = false;

      ultimoGesto.current = Date.now();
    }
  };

  // Actualizar referencia del escáner

  useEffect(() => {

    escanearRef.current = () => {

      void escanearCodigo();
    };

  });

  // ========================================
  // SOLICITAR PERMISO DE MOVIMIENTO
  // ========================================

  const cambiarAgitar = async (activar: boolean) => {

    if (!activar) {

      setAgitarActivo(false);

      setEstadoMovimiento('Desactivado');

      return;
    }

    if (permisoMovimientoPendiente.current) {
      return;
    }

    permisoMovimientoPendiente.current = true;

    try {

      // Safari requiere autorización del usuario

      if (!esNativo) {

        const permitido = await pedirMovimientoWeb();

        if (!permitido) {

          setAgitarActivo(false);

          setEstadoMovimiento(
            'Permiso de movimiento no disponible'
          );

          return;
        }
      }

      setAgitarActivo(true);

    } catch (err) {

      console.error('Permiso de movimiento:', err);

      setAgitarActivo(false);

      setEstadoMovimiento(
        'No se pudo solicitar el permiso de movimiento'
      );

    } finally {

      permisoMovimientoPendiente.current = false;
    }
  };

  // ========================================
  // SENSOR 1: ACELERÓMETRO
  // AGITAR PARA ABRIR EL ESCÁNER
  // ========================================

  useEffect(() => {

    if (!vistaActiva || !agitarActivo) {
      return;
    }

    let cancelado = false;

    let listener:
      | { remove: () => Promise<void> }
      | undefined;

    // Detectar aceleración del teléfono

    const detectarMovimiento = (
      x: number,
      y: number,
      z: number
    ) => {

      if (
        cancelado ||
        bloqueoEscaner.current ||
        document.hidden
      ) {
        return;
      }

      if (![x, y, z].every(Number.isFinite)) {
        return;
      }

      // Magnitud de la aceleración

      const magnitud = Math.sqrt(
        x * x + y * y + z * z
      );

      // Restar aproximadamente la gravedad

      const movimiento = Math.abs(
        magnitud - 9.81
      );

      const ahora = Date.now();

      // Umbral para detectar sacudidas

      const sacudida = movimiento > 15;

      // Evitar aperturas repetidas

      const intervaloCumplido =
        ahora - ultimoGesto.current > 4000;

      if (sacudida && intervaloCumplido) {

        ultimoGesto.current = ahora;

        setEstadoMovimiento(
          'Movimiento detectado'
        );

        escanearRef.current();
      }
    };

    // ====================================
    // ACELERÓMETRO IPHONE Y SAFARI
    // ====================================

    if (!esNativo) {

      let primeraLectura = false;

      setEstadoMovimiento(
        'Esperando lecturas del acelerómetro...'
      );

      const detectar = (evento: DeviceMotionEvent) => {

        const aceleracion =
          evento.accelerationIncludingGravity;

        if (
          !aceleracion ||
          aceleracion.x === null ||
          aceleracion.y === null ||
          aceleracion.z === null
        ) {
          return;
        }

        if (!primeraLectura) {

          primeraLectura = true;

          setEstadoMovimiento(
            'Activo: agita para escanear'
          );
        }

        detectarMovimiento(
          aceleracion.x,
          aceleracion.y,
          aceleracion.z
        );
      };

      window.addEventListener(
        'devicemotion',
        detectar
      );

      const aviso = window.setTimeout(() => {

        if (!primeraLectura && !cancelado) {

          setEstadoMovimiento(
            'Sin lecturas. Revisa el permiso de movimiento de Safari.'
          );
        }

      }, 5000);

      return () => {

        cancelado = true;

        window.clearTimeout(aviso);

        window.removeEventListener(
          'devicemotion',
          detectar
        );
      };
    }

    // ====================================
    // ACELERÓMETRO NATIVO ANDROID
    // ====================================

    const iniciarAcelerometro = async () => {

      try {

        const nuevoListener =
          await Motion.addListener(
            'accel',
            evento => {

              const aceleracion =
                evento.accelerationIncludingGravity;

              if (!aceleracion) {
                return;
              }

              detectarMovimiento(
                aceleracion.x ?? 0,
                aceleracion.y ?? 0,
                aceleracion.z ?? 0
              );
            }
          );

        if (cancelado) {

          await nuevoListener.remove();

          return;
        }

        listener = nuevoListener;

        setEstadoMovimiento(
          'Activo: agita para escanear'
        );

      } catch (err) {

        console.error('Error del acelerómetro:', err);

        if (!cancelado) {

          setEstadoMovimiento(
            'No se pudo activar el acelerómetro'
          );
        }
      }
    };

    void iniciarAcelerometro();

    return () => {

      cancelado = true;

      if (listener) {

        void listener.remove();
      }
    };

  }, [vistaActiva, agitarActivo, esNativo]);

  // ========================================
  // SENSOR 2: LUZ AMBIENTAL ANDROID
  // ========================================

  useEffect(() => {

    if (
      !vistaActiva ||
      Capacitor.getPlatform() !== 'android'
    ) {

      setLux(null);

      setSensorLuzDisponible(false);

      setEstadoLuz(

        esNativo

          ? 'Sensor ambiental no disponible'

          : 'Estimación por cámara, no equivale a lux'
      );

      return;
    }

    let cancelado = false;

    let sensorIniciado = false;

    let listener:
      | { remove: () => Promise<void> }
      | undefined;

    const iniciarLuz = async () => {

      try {

        const { available } =
          await LightSensor.isAvailable();

        if (cancelado) {
          return;
        }

        setSensorLuzDisponible(available);

        if (!available) {

          setEstadoLuz(
            'Este dispositivo no permite leer la luz'
          );

          return;
        }

        const nuevoListener =
          await LightSensor.addListener(
            'lightSensorChange',
            datos => {

              if (cancelado) {
                return;
              }

              const lectura = datos.illuminance;

              if (!Number.isFinite(lectura)) {
                return;
              }

              setLux(lectura);

              if (lectura < 30) {

                setEstadoLuz(
                  'Poca iluminación para escanear'
                );

              } else if (lectura < 150) {

                setEstadoLuz(
                  'Iluminación moderada'
                );

              } else {

                setEstadoLuz(
                  'Buena iluminación'
                );
              }
            }
          );

        if (cancelado) {

          await nuevoListener.remove();

          return;
        }

        listener = nuevoListener;

        // Leer iluminación cada medio segundo

        await LightSensor.start({

          updateInterval: 500
        });

        sensorIniciado = true;

        if (cancelado) {

          await LightSensor.stop();
        }

      } catch (err) {

        console.error('Error del sensor de luz:', err);

        if (!cancelado) {

          setEstadoLuz(
            'No se pudo iniciar el sensor de luz'
          );

          setSensorLuzDisponible(false);
        }
      }
    };

    void iniciarLuz();

    return () => {

      cancelado = true;

      if (listener) {

        void listener.remove();
      }

      if (sensorIniciado) {

        void LightSensor.stop();
      }
    };

  }, [vistaActiva, esNativo]);

  // ========================================
  // ILUMINACIÓN WEB PARA IPHONE
  // ========================================

  const comprobarLuzWeb = async () => {

    if (
      bloqueoEscaner.current ||
      cargando ||
      productoSeleccionado
    ) {
      return;
    }

    bloqueoEscaner.current = true;

    setEscaneando(true);

    setError('');

    setLuzWeb(null);

    const controlador = new AbortController();

    camaraWeb.current = controlador;

    try {

      await abrirCamaraWeb(
        'luz',
        setLuzWeb,
        controlador.signal
      );

    } catch (err) {

      console.error('Error de cámara:', err);

      setError(
        'No se pudo comprobar la iluminación. ' +
        'Revisa el permiso de cámara.'
      );

    } finally {

      if (camaraWeb.current === controlador) {

        camaraWeb.current = null;
      }

      bloqueoEscaner.current = false;

      setEscaneando(false);

      ultimoGesto.current = Date.now();
    }
  };

  // Detectar poca luz en cualquiera de las plataformas

  const pocaLuz = esNativo

    ? sensorLuzDisponible && lux !== null && lux < 30

    : luzWeb === 'Poca iluminación';

  // ========================================
  // AGREGAR PRODUCTO ESCANEADO
  // ========================================

  const agregarProductoEscaneado = () => {

    if (!codigoNoEncontrado) {
      return;
    }

    navigate(

      '/tabs/agregar-producto?codigo_barras=' +

      encodeURIComponent(codigoNoEncontrado)
    );
  };

  // ========================================
  // SELECCIONAR MOVIMIENTO
  // ========================================

  const seleccionarMovimiento = (
    tipo: TipoMovimiento
  ) => {

    setTipoMovimiento(tipo);

    setCantidadMovimiento('');

    setMotivoMovimiento('');

    setErrorMovimiento('');
  };

  // ========================================
  // REGISTRAR ENTRADAS Y SALIDAS
  // ========================================

  const registrarMovimiento = async () => {

    if (
      !productoSeleccionado ||
      guardandoMovimiento
    ) {
      return;
    }

    const numero = Number(cantidadMovimiento);

    if (
      cantidadMovimiento.trim() === '' ||
      !Number.isSafeInteger(numero) ||
      numero <= 0 ||
      numero > 2147483647
    ) {

      setErrorMovimiento(
        'Escribe una cantidad válida mayor que cero.'
      );

      return;
    }

    if (
      tipoMovimiento === 'salida' &&
      numero > productoSeleccionado.cantidad
    ) {

      setErrorMovimiento(
        'No hay suficientes existencias.'
      );

      return;
    }

    setGuardandoMovimiento(true);

    setErrorMovimiento('');

    try {

      const { error: errorRegistro } =
        await supabase.rpc(

          'registrar_movimiento',

          {
            p_producto_id: productoSeleccionado.id,

            p_tipo: tipoMovimiento,

            p_cantidad: numero,

            p_motivo: motivoMovimiento.trim() || null
          }
        );

      if (errorRegistro) {

        console.error(
          'Error del movimiento:',
          errorRegistro
        );

        setErrorMovimiento(
          'No se pudo registrar el movimiento. ' +
          'Comprueba las existencias.'
        );

        return;
      }

      setMensaje(

        tipoMovimiento === 'entrada'

          ? `Entrada registrada: ${numero} unidades.`

          : `Salida registrada: ${numero} unidades.`
      );

      setProductoSeleccionado(null);

      setCantidadMovimiento('');

      setMotivoMovimiento('');

      await cargarProductos();

    } catch (err) {

      console.error('Error de conexión:', err);

      setErrorMovimiento(
        'No fue posible conectar con Supabase.'
      );

    } finally {

      setGuardandoMovimiento(false);
    }
  };

  // ========================================
  // INTERFAZ PRINCIPAL
  // ========================================

  return (

    <IonPage>

      <IonHeader>

        <IonToolbar color="primary">

          <IonTitle>Productos</IonTitle>

        </IonToolbar>

      </IonHeader>

      <IonContent className="ion-padding">

        {/* ENCABEZADO */}

        <div className="ion-text-center">

          <IonIcon
            icon={cubeOutline}
            color="primary"
            style={{ fontSize: '45px' }}
          />

          <h2>Mi inventario</h2>

          <p>
            Consulta y administra tus productos.
          </p>

        </div>

        {/* ==================================
            SENSORES INTELIGENTES
        ================================== */}

        <IonCard>

          <IonCardContent>

            <h2>
              <strong>Sensores inteligentes</strong>
            </h2>

            <p>
              Utiliza los sensores de tu celular
              para facilitar el escaneo.
            </p>

            {/* ACELERÓMETRO */}

            <IonItem lines="none">

              <IonIcon
                icon={phonePortraitOutline}
                slot="start"
                color="primary"
              />

              <IonToggle

                checked={agitarActivo}

                onIonChange={e =>
                  void cambiarAgitar(e.detail.checked)
                }

              >

                Agitar para escanear

              </IonToggle>

            </IonItem>

            <p
              style={{
                fontSize: '13px',
                marginLeft: '12px'
              }}
            >

              {estadoMovimiento}

            </p>

            {/* SENSOR DE ILUMINACIÓN */}

            <IonItem lines="none">

              <IonIcon

                icon={
                  pocaLuz
                    ? moonOutline
                    : sunnyOutline
                }

                color={
                  pocaLuz
                    ? 'warning'
                    : 'primary'
                }

                slot="start"
              />

              <div style={{ padding: '10px 0' }}>

                <strong>

                  {esNativo

                    ? 'Iluminación ambiental'

                    : 'Iluminación estimada por cámara'}

                </strong>

                <p>

                  {esNativo

                    ? (
                        lux === null

                          ? 'Sin lectura'

                          : `${lux.toFixed(1)} lux`
                      )

                    : (
                        luzWeb ?? 'Sin lectura de cámara'
                      )
                  }

                </p>

                <p
                  style={{
                    fontSize: '13px',
                    color: pocaLuz
                      ? '#b7791f'
                      : undefined
                  }}
                >

                  {estadoLuz}

                </p>

              </div>

            </IonItem>

            {/* BOTÓN DE ILUMINACIÓN PARA IPHONE */}

            {!esNativo && (

              <IonButton

                expand="block"

                fill="outline"

                disabled={escaneando || cargando}

                onClick={() =>
                  void comprobarLuzWeb()
                }

              >

                <IonIcon
                  icon={sunnyOutline}
                  slot="start"
                />

                Comprobar iluminación con cámara

              </IonButton>

            )}

            {/* AVISO DE POCA ILUMINACIÓN */}

            {pocaLuz && (

              <IonText color="warning">

                <p>

                  Hay poca iluminación.
                  Busca una zona con más luz
                  para facilitar el escaneo.

                </p>

              </IonText>

            )}

          </IonCardContent>

        </IonCard>

        {/* ==================================
            ESCÁNER DE CÓDIGOS DE BARRAS
        ================================== */}

        <IonButton

          expand="block"

          color="primary"

          onClick={() => void escanearCodigo()}

          disabled={escaneando || cargando}

        >

          <IonIcon
            icon={barcodeOutline}
            slot="start"
          />

          {escaneando

            ? 'Cámara en uso...'

            : 'Escanear código de barras'}

        </IonButton>

        {/* BUSCAR CÓDIGO MANUALMENTE */}

        <IonItem className="ion-margin-top">

          <IonInput

            label="Código de barras"

            labelPlacement="stacked"

            placeholder="Escribe el código manualmente"

            value={codigoManual}

            onIonInput={e =>
              setCodigoManual(
                String(e.detail.value ?? '')
              )
            }

          />

        </IonItem>

        <IonButton

          expand="block"

          fill="outline"

          onClick={() =>
            void buscarPorCodigo(codigoManual)
          }

        >

          Buscar por código

        </IonButton>

        {/* PRODUCTO NO ENCONTRADO */}

        {codigoNoEncontrado && (

          <IonCard>

            <IonCardContent>

              <h3>Producto no registrado</h3>

              <p>No encontramos el código:</p>

              <p>
                <strong>{codigoNoEncontrado}</strong>
              </p>

              <IonButton

                expand="block"

                onClick={agregarProductoEscaneado}

              >

                <IonIcon
                  icon={addOutline}
                  slot="start"
                />

                Agregar nuevo producto

              </IonButton>

              <IonText color="medium">

                <p>

                  El código se enviará al formulario
                  de registro del producto.

                </p>

              </IonText>

            </IonCardContent>

          </IonCard>

        )}

        {/* MENSAJES */}

        {mensaje && (

          <IonText color="success">

            <p role="status">{mensaje}</p>

          </IonText>

        )}

        {error && (

          <IonText color="danger">

            <p role="alert">{error}</p>

          </IonText>

        )}

        {/* AGREGAR PRODUCTO */}

        <IonButton

          expand="block"

          className="ion-margin-top"

          onClick={() =>
            navigate('/tabs/agregar-producto')
          }

        >

          <IonIcon
            icon={addOutline}
            slot="start"
          />

          Agregar producto

        </IonButton>

        {/* ADMINISTRAR CATEGORÍAS */}

        <IonButton

          expand="block"

          fill="outline"

          onClick={() =>
            navigate('/tabs/categorias')
          }

        >

          <IonIcon
            icon={folderOutline}
            slot="start"
          />

          Administrar categorías

        </IonButton>

        {/* ADMINISTRAR MARCAS */}

        <IonButton

          expand="block"

          fill="outline"

          onClick={() =>
            navigate('/tabs/marcas')
          }

        >

          <IonIcon
            icon={pricetagOutline}
            slot="start"
          />

          Administrar marcas

        </IonButton>

        {/* ACTUALIZAR PRODUCTOS */}

        <IonButton

          expand="block"

          fill="clear"

          onClick={() => void cargarProductos()}

          disabled={cargando}

        >

          <IonIcon
            icon={refreshOutline}
            slot="start"
          />

          Actualizar productos

        </IonButton>

        {/* BUSCADOR */}

        <IonSearchbar

          placeholder="Buscar producto o código..."

          value={busqueda}

          onIonInput={e =>
            setBusqueda(e.detail.value ?? '')
          }

        />

        <h2>Lista de productos</h2>

        {/* ==================================
            LISTA DE PRODUCTOS
        ================================== */}

        {cargando ? (

          <div className="ion-text-center ion-padding">

            <IonSpinner />

            <p>Cargando productos...</p>

          </div>

        ) : error && productos.length === 0 ? (

          <IonText color="danger">

            <p>{error}</p>

          </IonText>

        ) : productosFiltrados.length === 0 ? (

          <div className="ion-text-center ion-padding">

            <IonIcon
              icon={cubeOutline}
              color="medium"
              style={{ fontSize: '40px' }}
            />

            <p>

              {busqueda

                ? 'No se encontraron productos.'

                : 'Todavía no hay productos registrados.'}

            </p>

          </div>

        ) : (

          productosFiltrados.map(producto => {

            const agotado =
              producto.cantidad <= 0;

            const stockBajo =

              !agotado &&

              producto.cantidad <= producto.stock_minimo;

            const estado = agotado

              ? 'Agotado'

              : stockBajo

                ? 'Stock bajo'

                : 'Disponible';

            const colorEstado = agotado

              ? 'danger'

              : stockBajo

                ? 'warning'

                : 'success';

            return (

              <IonCard key={producto.id}>

                <IonCardContent>

                  {/* FOTO DEL PRODUCTO */}

                  {producto.imagen_url && (

                    <img

                      src={producto.imagen_url}

                      alt={producto.nombre}

                      style={{

                        width: '100%',

                        maxHeight: '160px',

                        objectFit: 'contain',

                        borderRadius: '10px',

                        marginBottom: '12px'
                      }}

                    />

                  )}

                  {/* NOMBRE */}

                  <h2>

                    <strong>
                      {producto.nombre}
                    </strong>

                  </h2>

                  {/* EXISTENCIAS */}

                  <p>

                    <strong>Existencias:</strong>{' '}

                    {producto.cantidad}

                  </p>

                  {/* PRECIO */}

                  <p>

                    <strong>Precio de venta:</strong>{' '}

                    ${Number(
                      producto.precio_venta
                    ).toFixed(2)}

                  </p>

                  {/* STOCK MÍNIMO */}

                  <p>

                    <strong>Stock mínimo:</strong>{' '}

                    {producto.stock_minimo}

                  </p>

                  {/* CÓDIGO DE BARRAS */}

                  {producto.codigo_barras && (

                    <p>

                      <strong>
                        Código de barras:
                      </strong>{' '}

                      {producto.codigo_barras}

                    </p>

                  )}

                  {/* ESTADO DEL PRODUCTO */}

                  <div className="ion-margin-top">

                    <IonBadge color={colorEstado}>

                      {estado}

                    </IonBadge>

                  </div>

                  {/* EDITAR PRODUCTO */}

                  <IonButton

                    expand="block"

                    fill="outline"

                    className="ion-margin-top"

                    onClick={() =>

                      navigate(
                        `/tabs/editar-producto/${producto.id}`
                      )

                    }

                  >

                    <IonIcon
                      icon={createOutline}
                      slot="start"
                    />

                    Editar producto

                  </IonButton>

                  {/* ENTRADAS Y SALIDAS */}

                  <IonButton

                    expand="block"

                    fill="clear"

                    onClick={() => {

                      setProductoSeleccionado(producto);

                      seleccionarMovimiento('entrada');
                    }}

                  >

                    <IonIcon
                      icon={arrowDownCircleOutline}
                      slot="start"
                    />

                    Entrada / salida

                  </IonButton>

                </IonCardContent>

              </IonCard>

            );
          })

        )}

        {/* ==================================
            MODAL DE MOVIMIENTOS
        ================================== */}

        <IonModal

          isOpen={productoSeleccionado !== null}

          canDismiss={!guardandoMovimiento}

          onDidDismiss={() => {

            if (!guardandoMovimiento) {

              setProductoSeleccionado(null);
            }
          }}

        >

          <IonHeader>

            <IonToolbar color="primary">

              <IonTitle>
                Producto identificado
              </IonTitle>

              <IonButtons slot="end">

                <IonButton

                  disabled={guardandoMovimiento}

                  onClick={() =>
                    setProductoSeleccionado(null)
                  }

                >

                  <IonIcon icon={closeOutline} />

                </IonButton>

              </IonButtons>

            </IonToolbar>

          </IonHeader>

          <IonContent className="ion-padding">

            {productoSeleccionado && (

              <>

                <IonCard>

                  <IonCardContent>

                    {/* FOTO DEL PRODUCTO */}

                    {productoSeleccionado.imagen_url && (

                      <img

                        src={productoSeleccionado.imagen_url}

                        alt={productoSeleccionado.nombre}

                        style={{

                          width: '100%',

                          height: '170px',

                          objectFit: 'contain'
                        }}

                      />

                    )}

                    <h2>
                      {productoSeleccionado.nombre}
                    </h2>

                    <p>

                      Existencias actuales:{' '}

                      <strong>
                        {productoSeleccionado.cantidad}
                      </strong>

                    </p>

                    <p>

                      Código:{' '}

                      {productoSeleccionado.codigo_barras}

                    </p>

                  </IonCardContent>

                </IonCard>

                <h3>Seleccionar operación</h3>

                <div
                  style={{
                    display: 'grid',
                    gridTemplateColumns: '1fr 1fr',
                    gap: '10px'
                  }}
                >

                  {/* ENTRADA */}

                  <IonButton

                    color={
                      tipoMovimiento === 'entrada'
                        ? 'success'
                        : 'medium'
                    }

                    fill={
                      tipoMovimiento === 'entrada'
                        ? 'solid'
                        : 'outline'
                    }

                    onClick={() =>
                      seleccionarMovimiento('entrada')
                    }

                  >

                    <IonIcon
                      icon={arrowDownCircleOutline}
                      slot="start"
                    />

                    Entrada

                  </IonButton>

                  {/* SALIDA */}

                  <IonButton

                    color={
                      tipoMovimiento === 'salida'
                        ? 'danger'
                        : 'medium'
                    }

                    fill={
                      tipoMovimiento === 'salida'
                        ? 'solid'
                        : 'outline'
                    }

                    onClick={() =>
                      seleccionarMovimiento('salida')
                    }

                  >

                    <IonIcon
                      icon={arrowUpCircleOutline}
                      slot="start"
                    />

                    Salida

                  </IonButton>

                </div>

                {/* CANTIDAD */}

                <IonItem className="ion-margin-top">

                  <IonInput

                    label="Cantidad de unidades"

                    labelPlacement="stacked"

                    type="number"

                    min="1"

                    placeholder="Ej. 5"

                    value={cantidadMovimiento}

                    onIonInput={e =>

                      setCantidadMovimiento(
                        String(e.detail.value ?? '')
                      )

                    }

                  />

                </IonItem>

                {/* MOTIVO */}

                <IonItem>

                  <IonTextarea

                    label="Motivo (opcional)"

                    labelPlacement="stacked"

                    placeholder="Ej. Venta o compra"

                    value={motivoMovimiento}

                    rows={2}

                    onIonInput={e =>

                      setMotivoMovimiento(
                        String(e.detail.value ?? '')
                      )

                    }

                  />

                </IonItem>

                {/* ERRORES */}

                {errorMovimiento && (

                  <IonText color="danger">

                    <p role="alert">
                      {errorMovimiento}
                    </p>

                  </IonText>

                )}

                {/* CONFIRMAR MOVIMIENTO */}

                <IonButton

                  expand="block"

                  color={

                    tipoMovimiento === 'entrada'

                      ? 'success'

                      : 'danger'
                  }

                  disabled={guardandoMovimiento}

                  onClick={() =>
                    void registrarMovimiento()
                  }

                  className="ion-margin-top"

                >

                  {guardandoMovimiento

                    ? 'Guardando...'

                    : tipoMovimiento === 'entrada'

                      ? 'Confirmar entrada'

                      : 'Confirmar salida'}

                </IonButton>

              </>

            )}

          </IonContent>

        </IonModal>

      </IonContent>

    </IonPage>

  );
};

export default Tab2;
