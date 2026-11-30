
import React, { useEffect, useState } from 'react';

import {
  IonApp,
  IonRouterOutlet,
  IonTabs,
  IonTabBar,
  IonTabButton,
  IonIcon,
  IonLabel,
  IonPage,
  IonContent,
  IonSpinner,
  setupIonicReact
} from '@ionic/react';

import { IonReactRouter } from '@ionic/react-router';
import { Route, Navigate } from 'react-router-dom';

import {
  homeOutline,
  cubeOutline,
  swapHorizontalOutline,
  documentTextOutline
} from 'ionicons/icons';

import type { Session } from '@supabase/supabase-js';
import { supabase } from './lib/supabase';

// Pantallas principales
import Tab1 from './pages/Tab1';
import Tab2 from './pages/Tab2';
import Tab3 from './pages/Tab3';

// Pantalla de reportes semanales
import Reportes from './pages/Reportes';

// Pantallas de productos
import AgregarProducto from './pages/AgregarProducto';
import EditarProducto from './pages/EditarProducto';

// Pantallas de organización
import Categorias from './pages/Categorias';
import Marcas from './pages/Marcas';

// Inicio de sesión
import Login from './pages/Login';

// Estilos de Ionic
import '@ionic/react/css/core.css';
import '@ionic/react/css/normalize.css';
import '@ionic/react/css/structure.css';
import '@ionic/react/css/typography.css';

import '@ionic/react/css/padding.css';
import '@ionic/react/css/float-elements.css';
import '@ionic/react/css/text-alignment.css';
import '@ionic/react/css/text-transformation.css';
import '@ionic/react/css/flex-utils.css';

import './theme/variables.css';

setupIonicReact();

// Navegación principal de StockGo
const Tabs: React.FC = () => {
  return (
    <IonTabs>
      <IonRouterOutlet>

        {/* Dashboard / Inicio */}
        <Route
          path="/tabs/tab1"
          element={<Tab1 />}
        />

        {/* Productos */}
        <Route
          path="/tabs/tab2"
          element={<Tab2 />}
        />

        {/* Movimientos de inventario */}
        <Route
          path="/tabs/tab3"
          element={<Tab3 />}
        />

        {/* Reportes semanales */}
        <Route
          path="/tabs/reportes"
          element={<Reportes />}
        />

        {/* Agregar producto */}
        <Route
          path="/tabs/agregar-producto"
          element={<AgregarProducto />}
        />

        {/* Editar producto */}
        <Route
          path="/tabs/editar-producto/:id"
          element={<EditarProducto />}
        />

        {/* Administrar categorías */}
        <Route
          path="/tabs/categorias"
          element={<Categorias />}
        />

        {/* Administrar marcas */}
        <Route
          path="/tabs/marcas"
          element={<Marcas />}
        />

        {/* Ruta predeterminada */}
        <Route
          path="/tabs"
          element={<Navigate to="/tabs/tab1" replace />}
        />

      </IonRouterOutlet>

      {/* Menú inferior */}
      <IonTabBar slot="bottom">

        {/* Inicio */}
        <IonTabButton
          tab="tab1"
          href="/tabs/tab1"
        >
          <IonIcon icon={homeOutline} />
          <IonLabel>Inicio</IonLabel>
        </IonTabButton>

        {/* Productos */}
        <IonTabButton
          tab="tab2"
          href="/tabs/tab2"
        >
          <IonIcon icon={cubeOutline} />
          <IonLabel>Productos</IonLabel>
        </IonTabButton>

        {/* Movimientos */}
        <IonTabButton
          tab="tab3"
          href="/tabs/tab3"
        >
          <IonIcon icon={swapHorizontalOutline} />
          <IonLabel>Movimientos</IonLabel>
        </IonTabButton>

        {/* Reportes */}
        <IonTabButton
          tab="reportes"
          href="/tabs/reportes"
        >
          <IonIcon icon={documentTextOutline} />
          <IonLabel>Reportes</IonLabel>
        </IonTabButton>

      </IonTabBar>
    </IonTabs>
  );
};

// Aplicación principal
const App: React.FC = () => {

  const [session, setSession] = useState<Session | null>(null);
  const [cargando, setCargando] = useState(true);

  // Comprobar sesión actual
  useEffect(() => {
    let activo = true;

    const obtenerSesion = async () => {
      const { data } = await supabase.auth.getSession();

      if (activo) {
        setSession(data.session);
        setCargando(false);
      }
    };

    obtenerSesion();

    // Detectar inicio y cierre de sesión
    const { data: authListener } =
      supabase.auth.onAuthStateChange(
        (_event, nuevaSession) => {
          if (activo) {
            setSession(nuevaSession);
            setCargando(false);
          }
        }
      );

    return () => {
      activo = false;
      authListener.subscription.unsubscribe();
    };
  }, []);

  // Pantalla de carga
  if (cargando) {
    return (
      <IonApp>
        <IonPage>
          <IonContent className="ion-padding ion-text-center">
            <IonSpinner />
            <p>Cargando StockGo...</p>
          </IonContent>
        </IonPage>
      </IonApp>
    );
  }

  return (
    <IonApp>
      <IonReactRouter>
        <IonRouterOutlet>

          {/* Inicio de sesión */}
          <Route
            path="/login"
            element={
              session
                ? <Navigate to="/tabs/tab1" replace />
                : <Login />
            }
          />

          {/* Rutas protegidas */}
          <Route
            path="/tabs/*"
            element={
              session
                ? <Tabs />
                : <Navigate to="/login" replace />
            }
          />

          {/* Ruta inicial */}
          <Route
            path="/"
            element={
              <Navigate
                to={
                  session
                    ? '/tabs/tab1'
                    : '/login'
                }
                replace
              />
            }
          />

        </IonRouterOutlet>
      </IonReactRouter>
    </IonApp>
  );
};

export default App;
