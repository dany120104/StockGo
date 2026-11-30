
import React, { useState } from 'react';

import {
  IonPage,
  IonHeader,
  IonToolbar,
  IonTitle,
  IonContent,
  IonCard,
  IonCardContent,
  IonInput,
  IonSelect,
  IonSelectOption,
  IonButton,
  IonSpinner,
  useIonViewWillEnter
} from '@ionic/react';

import { useNavigate } from 'react-router-dom';
import { supabase } from '../lib/supabase';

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

const Marcas: React.FC = () => {
  const navigate = useNavigate();

  const [marcas, setMarcas] = useState<Marca[]>([]);
  const [categorias, setCategorias] = useState<Categoria[]>([]);

  const [nombre, setNombre] = useState('');
  const [categoriaId, setCategoriaId] = useState('');

  const [cargando, setCargando] = useState(true);
  const [guardando, setGuardando] = useState(false);

  const [error, setError] = useState('');
  const [mensaje, setMensaje] = useState('');

  // Consultar marcas y categorías
  const cargarDatos = async () => {
    setCargando(true);
    setError('');

    const resultadoCategorias = await supabase
      .from('categorias')
      .select('id, nombre')
      .order('nombre', { ascending: true });

    const resultadoMarcas = await supabase
      .from('marcas')
      .select('id, nombre, categoria_id')
      .order('nombre', { ascending: true });

    if (resultadoCategorias.error || resultadoMarcas.error) {
      console.error(
        resultadoCategorias.error || resultadoMarcas.error
      );

      setError('No se pudieron cargar las marcas.');
    } else {
      setCategorias(resultadoCategorias.data ?? []);
      setMarcas(resultadoMarcas.data ?? []);
    }

    setCargando(false);
  };

  // Actualizar al entrar a la pantalla
  useIonViewWillEnter(() => {
    cargarDatos();
  });

  // Registrar una marca
  const guardarMarca = async () => {
    setError('');
    setMensaje('');

    if (!nombre.trim()) {
      setError('Escribe el nombre de la marca.');
      return;
    }

    if (guardando) return;

    setGuardando(true);

    const { error: errorGuardar } = await supabase
      .from('marcas')
      .insert({
        nombre: nombre.trim(),
        categoria_id: categoriaId || null
      });

    setGuardando(false);

    if (errorGuardar) {
      console.error(errorGuardar);
      setError('No se pudo guardar la marca.');
      return;
    }

    setNombre('');
    setCategoriaId('');

    setMensaje('Marca guardada correctamente.');

    await cargarDatos();
  };

  // Obtener el nombre de la categoría
  const obtenerCategoria = (id: string | null) => {
    if (!id) {
      return 'Sin categoría';
    }

    const categoria = categorias.find(
      (item) => item.id === id
    );

    return categoria?.nombre ?? 'Sin categoría';
  };

  return (
    <IonPage>

      <IonHeader>
        <IonToolbar color="primary">
          <IonTitle>Marcas</IonTitle>
        </IonToolbar>
      </IonHeader>

      <IonContent className="ion-padding">

        <h2>Administrar marcas</h2>

        <p>
          Registra las marcas de tus productos.
        </p>

        {/* Formulario para crear marca */}
        <IonCard>
          <IonCardContent>

            <h2>Nueva marca</h2>

            <div className="ion-margin-bottom">
              <IonInput
                label="Nombre de la marca"
                labelPlacement="stacked"
                fill="outline"
                placeholder="Ejemplo: Coca-Cola"
                value={nombre}
                onIonInput={(e) =>
                  setNombre(e.detail.value ?? '')
                }
              />
            </div>

            {/* Seleccionar categoría */}
            <div className="ion-margin-bottom">
              <IonSelect
                label="Categoría (opcional)"
                labelPlacement="stacked"
                fill="outline"
                value={categoriaId}
                placeholder="Selecciona una categoría"
                onIonChange={(e) =>
                  setCategoriaId(e.detail.value ?? '')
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
            </div>

            <IonButton
              expand="block"
              disabled={guardando || cargando}
              onClick={guardarMarca}
            >
              {guardando
                ? 'Guardando...'
                : 'Guardar marca'}
            </IonButton>

          </IonCardContent>
        </IonCard>

        {/* Mensajes */}
        {error && (
          <p style={{ color: 'red' }}>
            {error}
          </p>
        )}

        {mensaje && (
          <p style={{ color: 'green' }}>
            {mensaje}
          </p>
        )}

        <h2>Mis marcas</h2>

        {cargando ? (

          <div className="ion-text-center ion-padding">
            <IonSpinner />
            <p>Cargando marcas...</p>
          </div>

        ) : marcas.length === 0 ? (

          <p>Todavía no tienes marcas registradas.</p>

        ) : (

          marcas.map((marca) => (
            <IonCard key={marca.id}>
              <IonCardContent>

                <h2>
                  <strong>{marca.nombre}</strong>
                </h2>

                <p>
                  Categoría:{' '}
                  {obtenerCategoria(marca.categoria_id)}
                </p>

              </IonCardContent>
            </IonCard>
          ))

        )}

        {/* Volver al inventario */}
        <IonButton
          expand="block"
          fill="outline"
          color="medium"
          onClick={() => navigate('/tabs/tab2')}
        >
          Volver a productos
        </IonButton>

      </IonContent>

    </IonPage>
  );
};

export default Marcas;
