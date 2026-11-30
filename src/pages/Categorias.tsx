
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
  IonTextarea,
  IonButton,
  IonSpinner,
  useIonViewWillEnter
} from '@ionic/react';

import { useNavigate } from 'react-router-dom';
import { supabase } from '../lib/supabase';

interface Categoria {
  id: string;
  nombre: string;
  descripcion: string | null;
}

const Categorias: React.FC = () => {
  const navigate = useNavigate();

  const [categorias, setCategorias] = useState<Categoria[]>([]);
  const [nombre, setNombre] = useState('');
  const [descripcion, setDescripcion] = useState('');

  const [cargando, setCargando] = useState(true);
  const [guardando, setGuardando] = useState(false);
  const [error, setError] = useState('');
  const [mensaje, setMensaje] = useState('');

  // Consultar categorias
  const cargarCategorias = async () => {
    setCargando(true);

    const { data, error: errorConsulta } = await supabase
      .from('categorias')
      .select('id, nombre, descripcion')
      .order('nombre', { ascending: true });

    if (errorConsulta) {
      console.error(errorConsulta);
      setError('No se pudieron cargar las categorías.');
    } else {
      setCategorias(data ?? []);
    }

    setCargando(false);
  };

  useIonViewWillEnter(() => {
    cargarCategorias();
  });

  // Guardar categoria
  const guardarCategoria = async () => {
    setError('');
    setMensaje('');

    if (!nombre.trim()) {
      setError('Escribe el nombre de la categoría.');
      return;
    }

    if (guardando) return;

    setGuardando(true);

    const { error: errorGuardar } = await supabase
      .from('categorias')
      .insert({
        nombre: nombre.trim(),
        descripcion: descripcion.trim() || null
      });

    setGuardando(false);

    if (errorGuardar) {
      console.error(errorGuardar);
      setError('No se pudo guardar la categoría.');
      return;
    }

    setNombre('');
    setDescripcion('');
    setMensaje('Categoría guardada correctamente.');

    await cargarCategorias();
  };

  return (
    <IonPage>
      <IonHeader>
        <IonToolbar color="primary">
          <IonTitle>Categorías</IonTitle>
        </IonToolbar>
      </IonHeader>

      <IonContent className="ion-padding">

        <h2>Administrar categorías</h2>

        <p>
          Organiza tus productos por categorías.
        </p>

        <IonCard>
          <IonCardContent>

            <h2>Nueva categoría</h2>

            <div className="ion-margin-bottom">
              <IonInput
                label="Nombre de la categoría"
                labelPlacement="stacked"
                fill="outline"
                placeholder="Ejemplo: Refrescos"
                value={nombre}
                onIonInput={(e) =>
                  setNombre(e.detail.value ?? '')
                }
              />
            </div>

            <div className="ion-margin-bottom">
              <IonTextarea
                label="Descripción (opcional)"
                labelPlacement="stacked"
                fill="outline"
                placeholder="Describe la categoría"
                value={descripcion}
                autoGrow
                onIonInput={(e) =>
                  setDescripcion(e.detail.value ?? '')
                }
              />
            </div>

            <IonButton
              expand="block"
              disabled={guardando}
              onClick={guardarCategoria}
            >
              {guardando
                ? 'Guardando...'
                : 'Guardar categoría'}
            </IonButton>

          </IonCardContent>
        </IonCard>

        {error && (
          <p style={{ color: 'red' }}>{error}</p>
        )}

        {mensaje && (
          <p style={{ color: 'green' }}>{mensaje}</p>
        )}

        <h2>Mis categorías</h2>

        {cargando ? (
          <div className="ion-text-center ion-padding">
            <IonSpinner />
            <p>Cargando categorías...</p>
          </div>
        ) : categorias.length === 0 ? (
          <p>Todavía no tienes categorías registradas.</p>
        ) : (
          categorias.map((categoria) => (
            <IonCard key={categoria.id}>
              <IonCardContent>
                <h2>{categoria.nombre}</h2>

                <p>
                  {categoria.descripcion ||
                    'Sin descripción'}
                </p>
              </IonCardContent>
            </IonCard>
          ))
        )}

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

export default Categorias;
