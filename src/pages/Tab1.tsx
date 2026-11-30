
import { useState } from 'react';
import { useIonViewWillEnter } from '@ionic/react';

import {
  IonPage,
  IonHeader,
  IonToolbar,
  IonTitle,
  IonButtons,
  IonContent,
  IonCard,
  IonCardContent,
  IonButton,
  IonIcon,
  IonGrid,
  IonRow,
  IonCol
} from '@ionic/react';

import {
  cubeOutline,
  warningOutline,
  arrowDownCircleOutline,
  arrowUpCircleOutline,
  addCircleOutline,
  swapHorizontalOutline,
  logOutOutline
} from 'ionicons/icons';

import { useNavigate } from 'react-router-dom';
import { supabase } from '../lib/supabase';
import './Tab1.css';

const Tab1: React.FC = () => {
  const navigate = useNavigate();

  const [totalProductos, setTotalProductos] = useState(0);
  const [existenciasBajas, setExistenciasBajas] = useState(0);
  const [totalEntradas, setTotalEntradas] = useState(0);
  const [totalSalidas, setTotalSalidas] = useState(0);
  const [cerrandoSesion, setCerrandoSesion] = useState(false);

  const cargarEstadisticas = async () => {
    try {
      const { data: productos, error: errorProductos } =
        await supabase
          .from('productos')
          .select('id, cantidad, stock_minimo');

      if (errorProductos) {
        console.error('Error al cargar productos:', errorProductos);
        return;
      }

      const listaProductos = productos ?? [];

      setTotalProductos(listaProductos.length);

      setExistenciasBajas(
        listaProductos.filter(
          (producto) =>
            producto.cantidad <= producto.stock_minimo
        ).length
      );

      const ahora = new Date();

      const inicioDia = new Date(
        ahora.getFullYear(),
        ahora.getMonth(),
        ahora.getDate()
      ).toISOString();

      const { data: movimientos, error: errorMovimientos } =
        await supabase
          .from('movimientos')
          .select('tipo, cantidad')
          .gte('fecha', inicioDia);

      if (errorMovimientos) {
        console.error('Error al cargar movimientos:', errorMovimientos);
        return;
      }

      const listaMovimientos = movimientos ?? [];

      setTotalEntradas(
        listaMovimientos
          .filter(
            (movimiento) => movimiento.tipo === 'entrada'
          )
          .reduce(
            (total, movimiento) =>
              total + movimiento.cantidad,
            0
          )
      );

      setTotalSalidas(
        listaMovimientos
          .filter(
            (movimiento) => movimiento.tipo === 'salida'
          )
          .reduce(
            (total, movimiento) =>
              total + movimiento.cantidad,
            0
          )
      );
    } catch (error) {
      console.error('Error al obtener estadísticas:', error);
    }
  };

  useIonViewWillEnter(() => {
    void cargarEstadisticas();
  });

  const cerrarSesion = async () => {
    if (cerrandoSesion) return;

    setCerrandoSesion(true);

    try {
      const { error } = await supabase.auth.signOut();

      if (error) {
        console.error('Error al cerrar sesión:', error);
        alert('No se pudo cerrar la sesión.');
      }
    } catch (error) {
      console.error('Error al cerrar sesión:', error);
      alert('Ocurrió un problema al cerrar la sesión.');
    } finally {
      setCerrandoSesion(false);
    }
  };

  return (
    <IonPage>

      {/* Encabezado principal */}
      <IonHeader>
        <IonToolbar color="primary">

          {/* Logotipo en la esquina superior izquierda */}
          <IonTitle>
            <span
              style={{
                fontSize: '26px',
                fontWeight: 800,
                color: '#ffffff',
                letterSpacing: '-0.5px'
              }}
            >
              Stock
              <span style={{ color: '#27c985' }}>
                Go
              </span>
            </span>
          </IonTitle>

          {/* Cerrar sesión en la esquina derecha */}
          <IonButtons slot="end">
            <IonButton
              onClick={cerrarSesion}
              disabled={cerrandoSesion}
              aria-label="Cerrar sesión"
            >
              <IonIcon
                icon={logOutOutline}
                slot="start"
              />
              Cerrar sesión
            </IonButton>
          </IonButtons>

        </IonToolbar>
      </IonHeader>

      <IonContent className="ion-padding dashboard-content">

        {/* Bienvenida sin campanita */}
        <div className="dashboard-welcome">
          <div>
            <h2>Bienvenido a StockGo</h2>
            <p>
              Administra tus productos y consulta tu inventario.
            </p>
          </div>
        </div>

        {/* Estadísticas del inventario */}
        <IonGrid>
          <IonRow>

            <IonCol size="6">
              <IonCard className="dashboard-card">
                <IonCardContent>
                  <IonIcon icon={cubeOutline} />
                  <h2>{totalProductos}</h2>
                  <p>Productos</p>
                </IonCardContent>
              </IonCard>
            </IonCol>

            <IonCol size="6">
              <IonCard className="dashboard-card">
                <IonCardContent>
                  <IonIcon icon={warningOutline} />
                  <h2>{existenciasBajas}</h2>
                  <p>Existencias bajas</p>
                </IonCardContent>
              </IonCard>
            </IonCol>

            <IonCol size="6">
              <IonCard className="dashboard-card">
                <IonCardContent>
                  <IonIcon icon={arrowDownCircleOutline} />
                  <h2>{totalEntradas}</h2>
                  <p>Entradas</p>
                </IonCardContent>
              </IonCard>
            </IonCol>

            <IonCol size="6">
              <IonCard className="dashboard-card">
                <IonCardContent>
                  <IonIcon icon={arrowUpCircleOutline} />
                  <h2>{totalSalidas}</h2>
                  <p>Salidas</p>
                </IonCardContent>
              </IonCard>
            </IonCol>

          </IonRow>
        </IonGrid>

        {/* Accesos rápidos */}
        <h3 className="dashboard-section-title">
          Accesos rápidos
        </h3>

        <IonGrid>
          <IonRow>

            <IonCol size="6">
              <IonButton
                expand="block"
                fill="outline"
                onClick={() => navigate('/tabs/tab2')}
              >
                <IonIcon
                  icon={addCircleOutline}
                  slot="start"
                />
                Productos
              </IonButton>
            </IonCol>

            <IonCol size="6">
              <IonButton
                expand="block"
                fill="outline"
                onClick={() => navigate('/tabs/tab3')}
              >
                <IonIcon
                  icon={swapHorizontalOutline}
                  slot="start"
                />
                Movimientos
              </IonButton>
            </IonCol>

          </IonRow>
        </IonGrid>

      </IonContent>
    </IonPage>
  );
};

export default Tab1;
