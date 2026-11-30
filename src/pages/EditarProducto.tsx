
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
  IonSpinner,
  IonCard,
  IonCardContent,
  useIonViewWillEnter
} from '@ionic/react';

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

  // Obtener la información del producto
  const cargarProducto = async () => {
    setCargando(true);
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
    }

    setCargando(false);
  };

  // Cargar al entrar a la pantalla
  useIonViewWillEnter(() => {
    cargarProducto();
  });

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
              disabled={guardando}
              onClick={guardarCambios}
            >
              {guardando ? 'Guardando...' : 'Guardar cambios'}
            </IonButton>

            <IonButton
              expand="block"
              fill="outline"
              color="medium"
              disabled={guardando}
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
