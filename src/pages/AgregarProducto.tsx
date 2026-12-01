
import React, { useState, useEffect } from 'react';

import {
  IonPage,
  IonHeader,
  IonToolbar,
  IonTitle,
  IonButtons,
  IonBackButton,
  IonContent,
  IonItem,
  IonInput,
  IonTextarea,
  IonSelect,
  IonSelectOption,
  IonButton,
  IonText,
  IonSpinner,
  useIonViewWillEnter
} from '@ionic/react';

import './AgregarProducto.css';
import { supabase } from '../lib/supabase';
import {
  useNavigate,
  useLocation
} from 'react-router-dom';

// Datos de una categoría
interface Categoria {
  id: string;
  nombre: string;
}

// Datos de una marca
interface Marca {
  id: string;
  nombre: string;
  categoria_id: string | null;
}

const AgregarProducto: React.FC = () => {
  const navigate = useNavigate();
  const location = useLocation();

  const [guardando, setGuardando] = useState(false);
  const [mensajeError, setMensajeError] = useState('');

  // Datos del producto
  const [nombre, setNombre] = useState('');
  const [descripcion, setDescripcion] = useState('');
  const [codigoBarras, setCodigoBarras] = useState('');
  const [precioCompra, setPrecioCompra] = useState('');
  const [precioVenta, setPrecioVenta] = useState('');
  const [cantidad, setCantidad] = useState('');
  const [stockMinimo, setStockMinimo] = useState('5');

// Rellenar automáticamente el código escaneado
useEffect(() => {

  if (location.pathname === '/tabs/agregar-producto') {

    const parametros = new URLSearchParams(
      location.search
    );

    const codigoEscaneado = parametros.get(
      'codigo_barras'
    );

    setCodigoBarras(codigoEscaneado ?? '');

  }

}, [location.pathname, location.search]);

  // NUEVO: Categorías y marcas
  const [categorias, setCategorias] = useState<Categoria[]>([]);
  const [marcas, setMarcas] = useState<Marca[]>([]);

  const [categoriaId, setCategoriaId] = useState('');
  const [marcaId, setMarcaId] = useState('');

  const [cargandoOpciones, setCargandoOpciones] = useState(true);
  const [errorOpciones, setErrorOpciones] = useState('');

  // Obtener categorías y marcas desde Supabase
  const cargarOpciones = async () => {
    setCargandoOpciones(true);
    setErrorOpciones('');

    const [resultadoCategorias, resultadoMarcas] =
      await Promise.all([
        supabase
          .from('categorias')
          .select('id, nombre')
          .order('nombre', { ascending: true }),

        supabase
          .from('marcas')
          .select('id, nombre, categoria_id')
          .order('nombre', { ascending: true })
      ]);

    if (resultadoCategorias.error || resultadoMarcas.error) {
      console.error(
        resultadoCategorias.error || resultadoMarcas.error
      );

      setErrorOpciones(
        'No se pudieron cargar las categorías y marcas.'
      );
    } else {
      setCategorias(resultadoCategorias.data ?? []);
      setMarcas(resultadoMarcas.data ?? []);
    }

    setCargandoOpciones(false);
  };

  // Actualizar opciones cada vez que entramos
  useIonViewWillEnter(() => {
    cargarOpciones();
  });

  // Mostrar solamente las marcas de la categoría elegida
  const marcasDisponibles = marcas.filter(
    (marca) => marca.categoria_id === categoriaId
  );

  // NUEVO: Cambiar categoría
  const cambiarCategoria = (id: string) => {
    setCategoriaId(id);

    // Limpiar la marca anterior
    setMarcaId('');
  };

  // Guardar producto
  const guardarProducto = async () => {
    if (guardando) return;

    const nombreLimpio = nombre.trim();

    const compra = precioCompra.trim() === ''
      ? 0
      : Number(precioCompra);

    const venta = precioVenta.trim() === ''
      ? 0
      : Number(precioVenta);

    const cantidadInicial = cantidad.trim() === ''
      ? 0
      : Number(cantidad);

    const minimo = Number(stockMinimo);

    setMensajeError('');

    // Validar nombre
    if (!nombreLimpio) {
      setMensajeError('Escribe el nombre del producto.');
      return;
    }

    // Validar precios y cantidades
    if (
      !Number.isFinite(compra) || compra < 0 ||
      !Number.isFinite(venta) || venta < 0 ||
      !Number.isSafeInteger(cantidadInicial) ||
      cantidadInicial < 0 ||
      !Number.isSafeInteger(minimo) ||
      minimo < 0 ||
      cantidadInicial > 2147483647 ||
      minimo > 2147483647
    ) {
      setMensajeError(
        'Revisa los precios y las cantidades.'
      );
      return;
    }

    // Validar la relación de categoría y marca
    if (marcaId) {
      const marcaSeleccionada = marcas.find(
        (marca) => marca.id === marcaId
      );

      if (
        !marcaSeleccionada ||
        marcaSeleccionada.categoria_id !== categoriaId
      ) {
        setMensajeError(
          'La marca no pertenece a la categoría seleccionada.'
        );
        return;
      }
    }

    setGuardando(true);

    // Saber si el producto ya se creó
    let productoCreado = false;

    try {

      // PASO 1:
      // Crear producto usando la función segura existente.
      // Esta función también registra el inventario inicial.

      const {
        data: nuevoProductoId,
        error: errorCrear
      } = await supabase.rpc('crear_producto', {
        p_nombre: nombreLimpio,
        p_descripcion: descripcion.trim() || null,
        p_codigo_barras: codigoBarras.trim() || null,
        p_precio_compra: compra,
        p_precio_venta: venta,
        p_cantidad: cantidadInicial,
        p_stock_minimo: minimo
      });

      if (errorCrear) {
        console.error(
          'Error al crear producto:',
          errorCrear
        );

        setMensajeError(
          'No se pudo guardar el producto. Revisa los datos.'
        );
        return;
      }

      productoCreado = true;

      // PASO 2:
      // Asignar la categoría y marca al producto creado.
      // No modificamos la cantidad ni el historial.

      if (categoriaId || marcaId) {

        if (
          typeof nuevoProductoId !== 'string' ||
          !nuevoProductoId
        ) {
          setMensajeError(
            'El producto se creó, pero no se pudo obtener su ID ' +
            'para asignar la categoría y marca. ' +
            'No vuelvas a guardarlo para evitar duplicados.'
          );
          return;
        }

        const { data: productoActualizado, error: errorActualizar } =
          await supabase
            .from('productos')
            .update({
              categoria_id: categoriaId || null,
              marca_id: marcaId || null
            })
            .eq('id', nuevoProductoId)
            .select('id')
            .single();

        if (errorActualizar || !productoActualizado) {
          console.error(
            'Error al asignar categoría y marca:',
            errorActualizar
          );

          setMensajeError(
            'El producto se creó correctamente, pero no ' +
            'se pudieron asignar su categoría y marca. ' +
            'No vuelvas a guardarlo para evitar duplicados.'
          );
          return;
        }
      }

      // Regresar al inventario
      navigate('/tabs/tab2', { replace: true });

    } catch (error) {
      console.error(error);

      setMensajeError(
        productoCreado
          ? 'El producto ya se creó, pero ocurrió un error ' +
            'al finalizar. No vuelvas a guardarlo para ' +
            'evitar duplicados.'
          : 'No fue posible conectar con Supabase.'
      );
    } finally {
      setGuardando(false);
    }
  };

  return (
    <IonPage>

      <IonHeader>
        <IonToolbar color="primary">
          <IonButtons slot="start">
            <IonBackButton defaultHref="/tabs/tab2" />
          </IonButtons>

          <IonTitle>Agregar producto</IonTitle>
        </IonToolbar>
      </IonHeader>

      <IonContent
        className="ion-padding agregar-producto-content"
      >

        <h2>Nuevo producto</h2>

        <p>
          Completa los datos de la mercancía.
        </p>

        {/* Nombre */}
        <IonItem>
          <IonInput
            label="Nombre del producto"
            labelPlacement="stacked"
            placeholder="Ej. Coca-Cola 600 ml"
            value={nombre}
            onIonInput={(e) =>
              setNombre(e.detail.value ?? '')
            }
            required
          />
        </IonItem>

        {/* Descripción */}
        <IonItem>
          <IonTextarea
            label="Descripción (opcional)"
            labelPlacement="stacked"
            placeholder="Detalles del producto"
            value={descripcion}
            onIonInput={(e) =>
              setDescripcion(e.detail.value ?? '')
            }
            rows={2}
          />
        </IonItem>

        {/* Código de barras */}
        <IonItem>
          <IonInput
            label="Código de barras (opcional)"
            labelPlacement="stacked"
            placeholder="Escribe el código"
            value={codigoBarras}
            onIonInput={(e) =>
              setCodigoBarras(e.detail.value ?? '')
            }
          />
        </IonItem>

        {/* NUEVO: Categoría */}
        <IonItem>
          <IonSelect
            label="Categoría (opcional)"
            labelPlacement="stacked"
            placeholder="Selecciona una categoría"
            value={categoriaId}
            disabled={cargandoOpciones}
            onIonChange={(e) =>
              cambiarCategoria(e.detail.value ?? '')
            }
          >
            <IonSelectOption value="">
              Sin categoría
            </IonSelectOption>

            {categorias.map((categoria) => (
              <IonSelectOption
                key={categoria.id}
                value={categoria.id}
              >
                {categoria.nombre}
              </IonSelectOption>
            ))}

          </IonSelect>
        </IonItem>

        {/* NUEVO: Marca */}
        <IonItem>
          <IonSelect
            label="Marca (opcional)"
            labelPlacement="stacked"
            placeholder={
              categoriaId
                ? 'Selecciona una marca'
                : 'Selecciona primero una categoría'
            }
            value={marcaId}
            disabled={!categoriaId || cargandoOpciones}
            onIonChange={(e) =>
              setMarcaId(e.detail.value ?? '')
            }
          >

            <IonSelectOption value="">
              Sin marca
            </IonSelectOption>

            {marcasDisponibles.map((marca) => (
              <IonSelectOption
                key={marca.id}
                value={marca.id}
              >
                {marca.nombre}
              </IonSelectOption>
            ))}

          </IonSelect>
        </IonItem>

        {/* Mensajes al cargar las opciones */}
        {cargandoOpciones && (
          <div className="ion-text-center ion-padding">
            <IonSpinner />
            <p>Cargando categorías y marcas...</p>
          </div>
        )}

        {errorOpciones && (
          <IonText color="danger">
            <p role="alert">{errorOpciones}</p>
          </IonText>
        )}

        {/* Precio de compra */}
        <IonItem>
          <IonInput
            type="number"
            label="Precio de compra"
            labelPlacement="stacked"
            placeholder="0.00"
            min="0"
            value={precioCompra}
            onIonInput={(e) =>
              setPrecioCompra(e.detail.value ?? '')
            }
          />
        </IonItem>

        {/* Precio de venta */}
        <IonItem>
          <IonInput
            type="number"
            label="Precio de venta"
            labelPlacement="stacked"
            placeholder="0.00"
            min="0"
            value={precioVenta}
            onIonInput={(e) =>
              setPrecioVenta(e.detail.value ?? '')
            }
          />
        </IonItem>

        {/* Cantidad inicial */}
        <IonItem>
          <IonInput
            type="number"
            label="Cantidad inicial"
            labelPlacement="stacked"
            placeholder="0"
            min="0"
            value={cantidad}
            onIonInput={(e) =>
              setCantidad(e.detail.value ?? '')
            }
          />
        </IonItem>

        {/* Stock mínimo */}
        <IonItem>
          <IonInput
            type="number"
            label="Stock mínimo"
            labelPlacement="stacked"
            min="0"
            value={stockMinimo}
            onIonInput={(e) =>
              setStockMinimo(e.detail.value ?? '')
            }
          />
        </IonItem>

        <IonText color="medium">
          <p>
            Las fotografías se agregarán en los
            siguientes pasos.
          </p>
        </IonText>

        {/* Mensaje de error */}
        {mensajeError && (
          <IonText color="danger">
            <p role="alert">{mensajeError}</p>
          </IonText>
        )}

        {/* Guardar producto */}
        <IonButton
          expand="block"
          onClick={guardarProducto}
          disabled={guardando || cargandoOpciones}
        >
          {guardando
            ? 'Guardando...'
            : 'Guardar producto'}
        </IonButton>

      </IonContent>

    </IonPage>
  );
};

export default AgregarProducto;
