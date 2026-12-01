# StockGo | Sistema de Gestión de Inventarios

StockGo es una aplicación híbrida desarrollada para facilitar
la gestión y el control de inventarios de pequeñas empresas
y emprendimientos, mediante una plataforma accesible, segura
y adaptable a diferentes dispositivos.

## 1. Información del proyecto

- Institución: Instituto Tecnológico de Cancún (TecNM).
- Carrera: Ingeniería en Sistemas Computacionales.
- Asignatura: Programación Web Híbrida.
- Docente: Mtra. Ivette Marlene Parrao Alcocer.
- Proyecto: StockGo.

### Integrantes del equipo

- Gabriela Daniela Hernández Suárez.
- Marco Antonio Alejos Durán.
- Esban Antonio Mínguez Magallón.

## 2. Objetivo general

Desarrollar una aplicación híbrida que permita administrar
productos, controlar existencias, registrar movimientos
y generar reportes de inventario, incorporando tecnologías
web, servicios de almacenamiento en la nube y sensores
de dispositivos móviles.

## 3. Aplicación publicada

La versión web de StockGo se encuentra disponible en:

https://stockgo-n4ry.netlify.app/

Repositorio del proyecto:

https://github.com/dany120104/StockGo

## 4. Tecnologías utilizadas

| Tecnología | Aplicación dentro del proyecto |
|---|---|
| Ionic React | Desarrollo de interfaces multiplataforma |
| React | Desarrollo del frontend |
| TypeScript | Implementación de la lógica de programación |
| Vite | Entorno de desarrollo y compilación |
| Capacitor | Integración con dispositivos Android |
| Supabase | Servicios backend y autenticación |
| PostgreSQL | Administración de la base de datos relacional |
| Android Studio | Compilación y generación del APK |
| Figma | Diseño de interfaces UI/UX |
| Git | Control de versiones |
| GitHub | Almacenamiento y gestión del código fuente |
| Netlify | Despliegue de la aplicación web |
| Postman | Pruebas de la API REST |
| ZXing | Escaneo de códigos de barras mediante navegador |
| ML Kit | Escaneo de códigos de barras en Android |
| jsPDF | Generación de reportes en formato PDF |

## 5. Funcionalidades implementadas

### 5.1. Autenticación y usuarios

- Inicio y cierre de sesión.
- Administración de sesiones de usuario.
- Protección de rutas.
- Inventarios independientes por usuario.
- Validación de acceso a la información.

### 5.2. Panel principal

- Resumen general del inventario.
- Visualización de existencias.
- Identificación de productos con stock bajo.
- Consulta de entradas y salidas.
- Indicadores de inventario.

### 5.3. Administración de productos

- Registro de productos.
- Consulta de productos.
- Edición de información.
- Eliminación de productos.
- Búsqueda por nombre y código de barras.
- Clasificación mediante categorías y marcas.
- Registro de precios de compra y venta.
- Configuración de existencias mínimas.
- Confirmación previa a la eliminación.

### 5.4. Administración de categorías y marcas

- Registro y consulta de categorías.
- Registro y consulta de marcas.
- Asociación de marcas con categorías.
- Clasificación de productos.

### 5.5. Control de inventario

- Registro de entradas.
- Registro de salidas.
- Actualización de existencias.
- Validación de cantidades.
- Prevención de existencias negativas.
- Consulta del historial de movimientos.
- Identificación de productos agotados.

### 5.6. Reportes

- Generación de reportes semanales.
- Consulta de movimientos registrados.
- Resumen de entradas y salidas.
- Generación de documentos PDF.
- Exportación de reportes.

## 6. Arquitectura del sistema

StockGo utiliza una arquitectura cliente-servidor.

El frontend se encuentra desarrollado mediante Ionic React,
React y TypeScript, permitiendo la interacción del usuario
con las diferentes funciones del sistema.

El backend utiliza los servicios de Supabase, incluyendo
autenticación, API REST y funciones almacenadas.

PostgreSQL se encarga de almacenar la información y mantener
la integridad de los datos.

Capacitor permite integrar las funcionalidades web con
los recursos nativos disponibles en dispositivos Android.

Flujo general de comunicación:

Usuario
    |
    v
Interfaz de StockGo
    |
    v
Ionic React y TypeScript
    |
    v
API REST y funciones RPC
    |
    v
Supabase
    |
    v
PostgreSQL

## 7. Sensores e integración móvil

### 7.1. Acelerómetro

El acelerómetro permite detectar movimientos físicos
del dispositivo móvil.

StockGo utiliza este sensor para abrir automáticamente
el escáner de códigos de barras cuando el usuario agita
el dispositivo.

Implementación:

- Android: Capacitor Motion.
- iPhone: DeviceMotionEvent.

Esta funcionalidad facilita el acceso al escáner sin
necesidad de presionar manualmente un botón.

### 7.2. Sensor de iluminación

Esta funcionalidad permite identificar las condiciones
de iluminación del entorno.

En Android se utiliza el sensor de luz ambiental para
obtener lecturas de iluminación expresadas en lux.

En iPhone se realiza una estimación de iluminación
mediante el análisis de imágenes capturadas por la cámara.

La estimación mediante cámara no constituye una medición
física certificada en lux.

### 7.3. Escáner de códigos de barras

El escáner permite identificar productos mediante
la cámara del dispositivo.

Tecnologías utilizadas:

- Android: ML Kit Barcode Scanning.
- Navegadores compatibles: ZXing.

Proceso de funcionamiento:

1. El usuario escanea un código de barras.
2. El sistema consulta el código en Supabase.
3. Se verifica si pertenece al inventario del usuario.
4. Si existe, se muestran las opciones de movimientos.
5. Si no existe, se abre el formulario de registro.
6. El código de barras se rellena automáticamente.
7. El usuario completa los datos y registra el producto.

## 8. Base de datos

StockGo utiliza PostgreSQL como sistema gestor de base
de datos relacional, administrado mediante Supabase.

### 8.1. Tablas principales

| Tabla | Descripción |
|---|---|
| productos | Almacena la información de los productos |
| categorias | Almacena las categorías del inventario |
| marcas | Almacena las marcas y su clasificación |
| movimientos | Registra las entradas y salidas |

### 8.2. Funciones almacenadas

#### crear_producto

Permite registrar productos y gestionar sus existencias
iniciales mediante una función almacenada en PostgreSQL.

#### registrar_movimiento

Permite registrar entradas y salidas de inventario,
validar las existencias disponibles y actualizar
la cantidad correspondiente.

Estas funciones se ejecutan mediante llamadas RPC
(Remote Procedure Call).

### 8.3. Integridad referencial

La base de datos utiliza claves primarias, claves foráneas
y restricciones para mantener la consistencia de la
información.

Los productos que tienen movimientos asociados no pueden
eliminarse físicamente de la base de datos.

Esta restricción permite conservar el historial de
operaciones y evitar inconsistencias en los reportes
de inventario.

## 9. Seguridad del sistema

StockGo incorpora mecanismos de seguridad para proteger
la información almacenada.

- Autenticación mediante Supabase Auth.
- Validación de sesiones.
- Protección de rutas.
- Políticas Row Level Security (RLS).
- Separación de inventarios por usuario.
- Restricción de acceso a registros de otros usuarios.
- Validación de entradas y salidas.
- Protección de la integridad referencial.
- Confirmación de operaciones de eliminación.
- Administración de variables de entorno.

Las políticas RLS permiten controlar el acceso a los
registros de la base de datos de acuerdo con la identidad
del usuario autenticado.

## 10. API REST

StockGo utiliza los servicios de autenticación y la API
REST proporcionados por Supabase para establecer la
comunicación entre el frontend y la base de datos.

### 10.1. Operaciones de la API

| Método HTTP | Endpoint | Operación |
|---|---|---|
| POST | /auth/v1/token?grant_type=password | Iniciar sesión |
| GET | /rest/v1/productos | Consultar productos |
| POST | /rest/v1/rpc/crear_producto | Registrar producto |
| PATCH | /rest/v1/productos?id=eq.ID | Actualizar producto |
| DELETE | /rest/v1/productos?id=eq.ID | Eliminar producto |
| POST | /rest/v1/rpc/registrar_movimiento | Registrar entrada |
| POST | /rest/v1/rpc/registrar_movimiento | Registrar salida |
| GET | /rest/v1/movimientos | Consultar movimientos |

### 10.2. Métodos HTTP utilizados

- GET: consulta de información.
- POST: creación de registros y ejecución de funciones.
- PATCH: actualización parcial de información.
- DELETE: eliminación de registros.

### 10.3. Operaciones CRUD

El sistema incorpora las cuatro operaciones fundamentales
para la administración de información:

| Operación | Descripción |
|---|---|
| Create | Creación de productos |
| Read | Consulta de productos |
| Update | Actualización de productos |
| Delete | Eliminación de productos |

Las operaciones de la API fueron comprobadas mediante
Postman.

## 11. Pruebas funcionales

| Prueba | Resultado |
|---|---|
| Inicio de sesión | Satisfactorio |
| Cierre de sesión | Satisfactorio |
| Registro de productos | Satisfactorio |
| Consulta de productos | Satisfactorio |
| Edición de productos | Satisfactorio |
| Eliminación de productos | Satisfactorio |
| Registro de entradas | Satisfactorio |
| Registro de salidas | Satisfactorio |
| Historial de movimientos | Satisfactorio |
| Validación de existencias | Satisfactorio |
| Separación de inventarios | Satisfactorio |
| Escaneo de códigos de barras | Satisfactorio |
| Registro automático mediante escáner | Satisfactorio |
| Autocompletado de código de barras | Satisfactorio |
| Acelerómetro en Android | Satisfactorio |
| Acelerómetro en iPhone | Satisfactorio |
| Sensor de iluminación en Android | Satisfactorio |
| Estimación de iluminación en iPhone | Satisfactorio |
| Generación de reportes semanales | Satisfactorio |
| Exportación de documentos PDF | Satisfactorio |
| Protección del historial de movimientos | Satisfactorio |
| Generación e instalación del APK | Satisfactorio |
| Pruebas de API en Postman | Satisfactorio |

## 12. Compatibilidad y adaptabilidad

StockGo fue probado en diferentes tipos de dispositivos
para comprobar su funcionamiento y adaptabilidad.

| Dispositivo | Modalidad de ejecución | Estado |
|---|---|---|
| Computadora | Navegador web | Verificado |
| Android | Aplicación APK | Verificado |
| iPhone | Navegador Safari | Verificado |
| Tableta | Interfaz adaptable | Verificado |

La disponibilidad de los sensores depende de las
características del dispositivo, los permisos otorgados
y la compatibilidad del navegador.

## 13. Instalación y configuración

### 13.1. Requisitos

- Node.js.
- npm.
- Git.
- Visual Studio Code.
- Android Studio.
- Android SDK.
- Java Development Kit (JDK).
- Proyecto Supabase configurado.

### 13.2. Clonar el repositorio

```bash
git clone https://github.com/dany120104/StockGo.git
cd StockGo
```

### 13.3. Instalar dependencias

```bash
npm install
```

### 13.4. Configurar variables de entorno

Crear un archivo .env.local en la carpeta principal
del proyecto.

Agregar las siguientes variables:

```env
VITE_SUPABASE_URL=TU_URL_SUPABASE
VITE_SUPABASE_PUBLISHABLE_KEY=TU_CLAVE_PUBLICA
```

Las claves privadas y credenciales administrativas
no deben incluirse dentro del código fuente.

No se debe utilizar la clave service_role dentro
del frontend.

### 13.5. Ejecutar el proyecto localmente

```bash
npm run dev
```

Abrir en el navegador la dirección indicada por
la terminal.

Generalmente:

http://localhost:5173/

### 13.6. Compilar el proyecto

```bash
npm run build
```

### 13.7. Sincronizar con Capacitor

```bash
npx cap sync android
```

### 13.8. Abrir en Android Studio

```bash
npx cap open android
```

## 14. Generación del APK

Desde la carpeta principal del proyecto, ejecutar:

```powershell
npm run build
npx cap sync android
cd android
.\gradlew.bat assembleDebug
```

Si Java no está disponible en la terminal de Windows,
se puede utilizar el entorno Java incluido en Android
Studio, siempre que corresponda a la ruta de instalación.

```powershell
$env:JAVA_HOME = "C:\Program Files\Android\Android Studio\jbr"
$env:Path = "$env:JAVA_HOME\bin;$env:Path"
```

Después, ejecutar nuevamente:

```powershell
.\gradlew.bat assembleDebug
```

El archivo APK generado se encuentra en:

android/app/build/outputs/apk/debug/app-debug.apk

## 15. Estructura del proyecto

```text
StockGo/
|
|-- android/
|-- public/
|-- src/
|   |-- lib/
|   |-- pages/
|-- supabase/
|   |-- migrations/
|-- .gitignore
|-- package.json
|-- README.md
```

| Directorio o archivo | Descripción |
|---|---|
| android/ | Proyecto nativo para Android |
| public/ | Recursos públicos de la aplicación |
| src/pages/ | Pantallas y componentes principales |
| src/lib/ | Conexión con Supabase y utilidades |
| supabase/migrations/ | Archivos de migración SQL |
| .gitignore | Exclusión de archivos del repositorio |
| package.json | Dependencias y comandos del proyecto |
| README.md | Documentación general |

## 16. Control de versiones

El proyecto utiliza Git y GitHub para administrar
el código fuente, registrar modificaciones y mantener
un historial del desarrollo.

### Convenciones de commits

| Prefijo | Descripción |
|---|---|
| feat | Implementación de nuevas funcionalidades |
| fix | Corrección de errores |
| docs | Actualización de documentación |
| test | Registro y actualización de pruebas |
| refactor | Reorganización y mejora del código |
| chore | Actividades de mantenimiento |

## 17. Despliegue

La versión web de StockGo se encuentra publicada
mediante Netlify.

La aplicación utiliza los servicios de Supabase
para la autenticación, comunicación con la API
y almacenamiento de información.

El repositorio de GitHub permite administrar
las actualizaciones del código fuente y su
integración con el servicio de despliegue.

## 18. Estado actual del proyecto

StockGo es una aplicación híbrida funcional,
desarrollada, compilada, publicada y probada
en diferentes dispositivos.

El desarrollo y las pruebas funcionales se encuentran
completados de acuerdo con las verificaciones realizadas.

Actualmente, el proyecto se encuentra en la etapa
de documentación académica y preparación de la
presentación final.

## 19. Conclusión

StockGo integra tecnologías de desarrollo web híbrido,
servicios backend en la nube, bases de datos relacionales
y sensores de dispositivos móviles para proporcionar
una solución de administración de inventarios.

El sistema permite gestionar productos y movimientos
mediante una interfaz adaptable, incorporando mecanismos
de seguridad, automatización de procesos y generación
de reportes.

El proyecto demuestra la aplicación de conocimientos
relacionados con el desarrollo frontend y backend,
la integración de servicios, el consumo de API REST,
la administración de bases de datos, el control de
versiones y el desarrollo multiplataforma.