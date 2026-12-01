
import React, { useState } from 'react';

import {
  IonPage,
  IonHeader,
  IonToolbar,
  IonTitle,
  IonContent,
  IonInput,
  IonTextarea,
  IonButton,
  IonIcon,
  useIonAlert,
  IonSpinner,
  IonCard,
  IonCardContent,
  useIonViewWillEnter
} from '@ionic/react';
import { trashOutline } from 'ionicons/icons';
import { useNavigate, useParams } from 'react-router-dom';
import { supabase } from '../lib/supabase';

const EditarProducto: React.FC = () => {
  const navigate = useNavigate();
  const { id } = useParams<{ id: string }>();

  const [nombre, setNombre] = useState('');
  const [descripcion, setDescripcion] = useState('');
  const [codigoBarras, setCodigoBarras] = useState('');
  const [precioCompra, setPrecioCompra] = useState('');
  const [precioVenta, setPrecioVenta] = useState('');
  const [stockMinimo, setStockMinimo] = useState('');
  const [cantidad, setCantidad] = useState(0);

  const [cargando, setCargando] = useState(true);
  const [guardando, setGuardando] = useState(false);
  const [error, setError] = useState('');
  const [eliminando, setEliminando] = useState(false);
const [productoCargado, setProductoCargado] = useState(false);
const [presentAlert] = useIonAlert();

  // Obtener la información del producto
  const cargarProducto = async () => {
    setCargando(true);
    setProductoCargado(false);
    setError('');

    const { data, error: errorConsulta } = await supabase
      .from('productos')
      .select(`
        nombre,
        descripcion,
        codigo_barras,
        precio_compra,
        precio_venta,
        stock_minimo,
        cantidad
      `)
      .eq('id', id)
      .single();

    if (errorConsulta || !data) {
      setError('No se pudo cargar el producto.');
    } else {
      setNombre(data.nombre);
      setDescripcion(data.descripcion ?? '');
      setCodigoBarras(data.codigo_barras ?? '');
      setPrecioCompra(String(data.precio_compra));
      setPrecioVenta(String(data.precio_venta));
      setStockMinimo(String(data.stock_minimo));
      setCantidad(data.cantidad);
      setProductoCargado(true);
    }

    setCargando(false);
  };

  // Cargar al entrar a la pantalla
  useIonViewWillEnter(() => {
    cargarProducto();
  });

  // Eliminar producto de Supabase
const eliminarProducto = async () => {
  if (!id || eliminando || guardando || !productoCargado) {
    return;
  }

  setEliminando(true);
  setError('');

  try {
    const { data, error: errorEliminar } = await supabase
      .from('productos')
      .delete()
      .eq('id', id)
      .select('id');

    if (errorEliminar) {
      throw errorEliminar;
    }

    if (!data || data.length === 0) {
      setError('No se pudo eliminar el producto.');
      return;
    }

    navigate('/tabs/tab2', { replace: true });

  } catch (err: any) {
    console.error(err);

    if (err.code === '23503') {
      setError(
        'No puedes eliminar este producto porque tiene movimientos registrados.'
      );
    } else {
      setError('Ocurrió un error al eliminar el producto.');
    }

  } finally {
    setEliminando(false);
  }
};

// Confirmar antes de eliminar
const confirmarEliminacion = () => {
  presentAlert({
    header: 'Eliminar producto',
    message: '¿Estás seguro de eliminar este producto? Esta acción no se puede deshacer.',
    buttons: [
      {
        text: 'Cancelar',
        role: 'cancel'
      },
      {
        text: 'Eliminar',
        role: 'destructive',
        handler: () => {
          void eliminarProducto();
        }
      }
    ]
  });
};

  // Guardar los cambios
  const guardarCambios = async () => {
    setError('');

    if (!nombre.trim()) {
      setError('El nombre del producto es obligatorio.');
      return;
    }

    if (
      precioCompra.trim() === '' ||
      precioVenta.trim() === '' ||
      stockMinimo.trim() === ''
    ) {
      setError('Completa los precios y las existencias mínimas.');
      return;
    }

    const compra = Number(precioCompra);
    const venta = Number(precioVenta);
    const minimo = Number(stockMinimo);

    if (
      !Number.isFinite(compra) ||
      !Number.isFinite(venta) ||
      compra < 0 ||
      venta < 0
    ) {
      setError('Los precios deben ser números válidos.');
      return;
    }

    if (!Number.isInteger(minimo) || minimo < 0) {
      setError('Las existencias mínimas deben ser un número entero.');
      return;
    }

    setGuardando(true);

    const { error: errorGuardar } = await supabase
      .from('productos')
      .update({
        nombre: nombre.trim(),
        descripcion: descripcion.trim() || null,
        codigo_barras: codigoBarras.trim() || null,
        precio_compra: compra,
        precio_venta: venta,
        stock_minimo: minimo
      })
      .eq('id', id)
      .select('id')
      .single();

    setGuardando(false);

    if (errorGuardar) {
      console.error(errorGuardar);
      setError('No se pudieron guardar los cambios.');
      return;
    }

    navigate('/tabs/tab2');
  };

  return (
    <IonPage>
      <IonHeader>
        <IonToolbar color="primary">
          <IonTitle>Editar producto</IonTitle>
        </IonToolbar>
      </IonHeader>

      <IonContent className="ion-padding">

        {cargando ? (
          <div className="ion-text-center ion-padding">
            <IonSpinner />
            <p>Cargando producto...</p>
          </div>
        ) : (
          <>
            <h2>Modificar producto</h2>
            <p>
              Actualiza los datos del producto
              sin cambiar sus existencias.
            </p>

            <IonCard>
              <IonCardContent>

                <div className="ion-margin-bottom">
                  <IonInput
                    label="Nombre del producto"
                    labelPlacement="stacked"
                    fill="outline"
                    value={nombre}
                    onIonInput={(e) =>
                      setNombre(e.detail.value ?? '')
                    }
                  />
                </div>

                <div className="ion-margin-bottom">
                  <IonTextarea
                    label="Descripción"
                    labelPlacement="stacked"
                    fill="outline"
                    autoGrow
                    value={descripcion}
                    onIonInput={(e) =>
                      setDescripcion(e.detail.value ?? '')
                    }
                  />
                </div>

                <div className="ion-margin-bottom">
                  <IonInput
                    label="Código de barras"
                    labelPlacement="stacked"
                    fill="outline"
                    value={codigoBarras}
                    onIonInput={(e) =>
                      setCodigoBarras(e.detail.value ?? '')
                    }
                  />
                </div>

                <div className="ion-margin-bottom">
                  <IonInput
                    label="Precio de compra"
                    labelPlacement="stacked"
                    fill="outline"
                    type="number"
                    value={precioCompra}
                    onIonInput={(e) =>
                      setPrecioCompra(String(e.detail.value ?? ''))
                    }
                  />
                </div>

                <div className="ion-margin-bottom">
                  <IonInput
                    label="Precio de venta"
                    labelPlacement="stacked"
                    fill="outline"
                    type="number"
                    value={precioVenta}
                    onIonInput={(e) =>
                      setPrecioVenta(String(e.detail.value ?? ''))
                    }
                  />
                </div>

                <div className="ion-margin-bottom">
                  <IonInput
                    label="Existencias mínimas"
                    labelPlacement="stacked"
                    fill="outline"
                    type="number"
                    value={stockMinimo}
                    onIonInput={(e) =>
                      setStockMinimo(String(e.detail.value ?? ''))
                    }
                  />
                </div>

              </IonCardContent>
            </IonCard>

            <IonCard color="light">
              <IonCardContent>
                <h3>Existencias actuales: {cantidad}</h3>
                <p>
                  Para modificar las existencias,
                  utiliza la pestaña Movimientos.
                </p>
              </IonCardContent>
            </IonCard>

            {error && (
              <p className="ion-text-center" style={{ color: 'red' }}>
                {error}
              </p>
            )}

                       <IonButton
              expand="block"
              disabled={guardando || eliminando || !productoCargado}
              onClick={guardarCambios}
            >
              {guardando ? 'Guardando...' : 'Guardar cambios'}
            </IonButton>

            <IonButton
              expand="block"
              color="danger"
              disabled={guardando || eliminando || !productoCargado}
              onClick={confirmarEliminacion}
            >
              <IonIcon slot="start" icon={trashOutline} />

              {eliminando ? 'Eliminando...' : 'Eliminar producto'}
            </IonButton>

            <IonButton
              expand="block"
              fill="outline"
              color="medium"
              disabled={guardando || eliminando}
              onClick={() => navigate('/tabs/tab2')}
            >
              Cancelar
            </IonButton>

          </>
        )}

      </IonContent>
    </IonPage>
  );
};

export default EditarProducto;