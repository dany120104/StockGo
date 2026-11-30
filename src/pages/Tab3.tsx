
import React, { useEffect, useState } from 'react';

import {
  IonPage,
  IonHeader,
  IonToolbar,
  IonTitle,
  IonContent,
  IonItem,
  IonSelect,
  IonSelectOption,
  IonInput,
  IonTextarea,
  IonButton,
  IonSegment,
  IonSegmentButton,
  IonLabel,
  IonText,
  IonSpinner,
  IonCard,
  IonCardContent
} from '@ionic/react';

import { supabase } from '../lib/supabase';
import {
  arrowDownCircleOutline,
  arrowUpCircleOutline
} from 'ionicons/icons';
import './Tab3.css';

interface Producto {
  id: string;
  nombre: string;
  cantidad: number;
}


interface Movimiento {
  id: string;
  tipo: 'entrada' | 'salida';
  cantidad: number;
  stock_anterior: number;
  stock_nuevo: number;
  motivo: string | null;
  fecha: string;
  producto_id: string;
  productos: {
    nombre: string;
  } | null;
}


const Tab3: React.FC = () => {
  const [productos, setProductos] = useState<Producto[]>([]);
  const [productoId, setProductoId] = useState('');
  const [tipo, setTipo] = useState<'entrada' | 'salida'>('entrada');
  const [cantidad, setCantidad] = useState('');
  const [motivo, setMotivo] = useState('');
  const [guardando, setGuardando] = useState(false);
  const [cargando, setCargando] = useState(true);
  const [mensaje, setMensaje] = useState('');
  const [error, setError] = useState('');
  const [movimientos, setMovimientos] = useState<Movimiento[]>([]);
 const [cargandoHistorial, setCargandoHistorial] = useState(false);





 
const cargarHistorial = async () => {
  setCargandoHistorial(true);

  try {
    const { data, error: errorConsulta } = await supabase
      .from('movimientos')
      .select(`
        id,
        tipo,
        cantidad,
        stock_anterior,
        stock_nuevo,
        motivo,
        fecha,
        producto_id,
        productos!movimiento_producto_fk(nombre)
      `)
      .order('fecha', { ascending: false })
      .limit(30);

    if (errorConsulta) {
      console.error('Error al consultar historial:', errorConsulta);
      setError('No se pudo cargar el historial.');
      return;
    }

    setMovimientos(
  (data ?? []).map((movimiento) => ({
    ...movimiento,
    productos: Array.isArray(movimiento.productos)
      ? movimiento.productos[0] ?? null
      : movimiento.productos
  }))
);

  } catch (err) {
    console.error('Error de conexión:', err);
    setError('Error de conexión al consultar el historial.');
  } finally {
    setCargandoHistorial(false);
  }
};

  const cargarProductos = async () => {
    setCargando(true);
    setError('');

    const { data, error: errorConsulta } = await supabase
      .from('productos')
      .select('id, nombre, cantidad')
      .order('nombre');

    if (errorConsulta) {
      console.error(errorConsulta);
      setError('No se pudieron cargar los productos.');
    } else {
      setProductos(data ?? []);
    }

    setCargando(false);
  };

  useEffect(() => {
  cargarProductos();
  cargarHistorial();
}, []);

  const registrarMovimiento = async () => {
    const numero = Number(cantidad);

    if (!productoId) {
      setError('Selecciona un producto.');
      return;
    }

    if (
      cantidad.trim() === '' ||
      !Number.isSafeInteger(numero) ||
      numero <= 0 ||
      numero > 2147483647
    ) {
      setError('Escribe una cantidad válida.');
      return;
    }

    setGuardando(true);
    setError('');
    setMensaje('');

    try {
      const { data, error: errorRegistro } = await supabase.rpc(
        'registrar_movimiento',
        {
          p_producto_id: productoId,
          p_tipo: tipo,
          p_cantidad: numero,
          p_motivo: motivo.trim() || null
        }
      );

      if (errorRegistro) {
        console.error(errorRegistro);
        setError(
          'No se pudo registrar el movimiento. Verifica las existencias.'
        );
        return;
      }

      setMensaje(
        `Movimiento registrado. Existencia nueva: ${data.stock_nuevo}`
      );

      setCantidad('');
      setMotivo('');
      await cargarProductos();
      await cargarHistorial();

    } catch (err) {
      console.error(err);
      setError('No fue posible conectar con Supabase.');
    } finally {
      setGuardando(false);
    }
  };

  return (
    <IonPage>
      <IonHeader>
        <IonToolbar color="primary">
          <IonTitle>Movimientos</IonTitle>
        </IonToolbar>
      </IonHeader>

      <IonContent className="ion-padding movimientos-content">
        <h2>Registrar movimiento</h2>
        <p>Controla las entradas y salidas de mercancía.</p>

        <IonSegment
          value={tipo}
          onIonChange={(e) => {
            setTipo(e.detail.value as 'entrada' | 'salida');
            setError('');
            setMensaje('');
          }}
        >
          <IonSegmentButton value="entrada">
            <IonLabel>Entrada</IonLabel>
          </IonSegmentButton>

          <IonSegmentButton value="salida">
            <IonLabel>Salida</IonLabel>
          </IonSegmentButton>
        </IonSegment>

        {cargando ? (
          <IonSpinner />
        ) : (
          <IonItem>
            <IonSelect
              label="Producto"
              labelPlacement="stacked"
              placeholder="Selecciona un producto"
              value={productoId}
              onIonChange={(e) => setProductoId(e.detail.value)}
            >
              {productos.map((producto) => (
                <IonSelectOption
                  key={producto.id}
                  value={producto.id}
                >
                  {producto.nombre} ({producto.cantidad} disponibles)
                </IonSelectOption>
              ))}
            </IonSelect>
          </IonItem>
        )}

        <IonItem>
          <IonInput
            label="Cantidad"
            labelPlacement="stacked"
            type="number"
            min="1"
            placeholder="Ej. 5"
            value={cantidad}
            onIonInput={(e) => setCantidad(e.detail.value ?? '')}
          />
        </IonItem>

        <IonItem>
          <IonTextarea
            label="Motivo (opcional)"
            labelPlacement="stacked"
            placeholder="Ej. Venta de mercancía"
            value={motivo}
            onIonInput={(e) => setMotivo(e.detail.value ?? '')}
            rows={2}
          />
        </IonItem>

        {error && (
          <IonText color="danger">
            <p role="alert">{error}</p>
          </IonText>
        )}

        {mensaje && (
          <IonText color="success">
            <p role="status">{mensaje}</p>
          </IonText>
        )}

        <IonButton
          expand="block"
          disabled={guardando || cargando || productos.length === 0}
          onClick={registrarMovimiento}
        >
          {guardando ? 'Guardando...' : 'Registrar movimiento'}
          </IonButton>

          
<h3 className="movimientos-historial-titulo">
  Historial de movimientos
</h3>

{cargandoHistorial ? (
  <div className="movimientos-historial-mensaje">
    <IonSpinner />
    <p>Cargando historial...</p>
  </div>
) : movimientos.length === 0 ? (
  <div className="movimientos-historial-mensaje">
    <p>Todavía no hay movimientos registrados.</p>
  </div>
) : (
  movimientos.map((movimiento) => (
    <IonCard
      key={movimiento.id}
      className="movimiento-card"
    >
      <IonCardContent>
        <div className="movimiento-card-encabezado">
          <div>
            <h3>
              {movimiento.productos?.nombre ??
                'Producto no disponible'}
            </h3>

            <p>
              {movimiento.tipo === 'entrada'
                ? 'Entrada de mercancía'
                : 'Salida de mercancía'}
            </p>
          </div>

          <span
            className={
              movimiento.tipo === 'entrada'
                ? 'movimiento-cantidad entrada'
                : 'movimiento-cantidad salida'
            }
          >
            {movimiento.tipo === 'entrada' ? '+' : '-'}
            {movimiento.cantidad}
          </span>
        </div>

        <p>
          Existencias: {movimiento.stock_anterior}
          {' → '}
          {movimiento.stock_nuevo}
        </p>

        {movimiento.motivo && (
          <p>Motivo: {movimiento.motivo}</p>
        )}

        <p>
          Fecha: {new Date(movimiento.fecha).toLocaleString(
            'es-MX'
          )}
        </p>
      </IonCardContent>
    </IonCard>
  ))
)}

      </IonContent>
    </IonPage>
  );
};

export default Tab3;
