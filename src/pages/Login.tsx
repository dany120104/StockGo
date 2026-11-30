
import React, { useState } from 'react';
import {
  IonPage,
  IonContent,
  IonIcon,
  IonInput,
  IonItem,
  IonButton,
  IonCheckbox
} from '@ionic/react';

import {
  cubeOutline,
  personOutline,
  lockClosedOutline,
  eyeOutline,
  eyeOffOutline
} from 'ionicons/icons';

import './Login.css';
import { supabase } from '../lib/supabase';

const Login: React.FC = () => {
  const [usuario, setUsuario] = useState('');
  const [contrasena, setContrasena] = useState('');
  const [mostrarContrasena, setMostrarContrasena] = useState(false);
  const [recordarSesion, setRecordarSesion] = useState(false);
  const [cargando, setCargando] = useState(false);
  const [mensajeError, setMensajeError] = useState('');


  
 const iniciarSesion = async () => {
  if (!usuario.trim() || !contrasena) {
    setMensajeError('Ingresa tu correo y contraseña.');
    return;
  }

  setCargando(true);
  setMensajeError('');

  try {
    const { error } = await supabase.auth.signInWithPassword({
      email: usuario.trim(),
      password: contrasena
    });
if (error) {
  console.error('Error de Supabase:', error);
  setMensajeError(error.message);
  return;
}

    setContrasena('');
    console.log('Inicio de sesión correcto');

  } catch (error) {
    setMensajeError('No fue posible conectar con Supabase.');
    console.error(error);
  } finally {
    setCargando(false);
  }
 };

  return (
    <IonPage>
      <IonContent fullscreen className="login-content">

        <div className="login-header">
          <IonIcon icon={cubeOutline} className="login-logo" />
          <h1>Stock<span>Go</span></h1>
          <p>Tu inventario, bajo control.</p>
        </div>

        <div className="login-form">

          <IonItem className="login-input" lines="none">
            <IonIcon icon={personOutline} slot="start" />
            <IonInput
              type="text"
              placeholder="Usuario o correo"
              value={usuario}
              onIonInput={(e) => setUsuario(e.detail.value ?? '')}
            />
          </IonItem>

          <IonItem className="login-input" lines="none">
            <IonIcon icon={lockClosedOutline} slot="start" />
            <IonInput
              type={mostrarContrasena ? 'text' : 'password'}
              placeholder="Contraseña"
              value={contrasena}
              onIonInput={(e) => setContrasena(e.detail.value ?? '')}
            />
            <IonButton
              fill="clear"
              slot="end"
              onClick={() => setMostrarContrasena(!mostrarContrasena)}
              aria-label={mostrarContrasena
                ? 'Ocultar contraseña'
                : 'Mostrar contraseña'}
            >
              <IonIcon
                icon={mostrarContrasena ? eyeOffOutline : eyeOutline}
              />
            </IonButton>
          </IonItem>

          <div className="login-options">
            <IonCheckbox
              checked={recordarSesion}
              onIonChange={(e) => setRecordarSesion(e.detail.checked)}
              labelPlacement="end"
            >
              Recordar sesión
            </IonCheckbox>
          </div>

          
             <IonButton
              expand="block"
             className="login-button"
             onClick={iniciarSesion}
              disabled={cargando}
             >
               {cargando ? 'Verificando...' : 'Iniciar sesión'}
             </IonButton>

             {mensajeError && (
             <p className="login-error" role="alert">
             {mensajeError}
             </p>
             )}


          <p className="login-recovery">
            ¿Olvidaste tu contraseña?
          </p>

          <p className="login-notice">
            Acceso exclusivo para el encargado del negocio.
          </p>

        </div>

      </IonContent>
    </IonPage>
  );
};

export default Login;
