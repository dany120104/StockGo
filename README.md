StockGo
Aplicación móvil híbrida para la gestión de inventarios de pequeños negocios y emprendimientos.
Objetivo
Facilitar el registro, control y consulta de productos, existencias y movimientos de inventario desde una aplicación sencilla, accesible y adaptable a dispositivos móviles.
Tecnologías utilizadas
Tecnología	Uso en el proyecto
Ionic React	Interfaz y componentes móviles
React + TypeScript	Desarrollo de pantallas y lógica
Capacitor	Integración de la aplicación web con Android
Android Studio	Compilación, emulación y pruebas Android
Supabase	Autenticación y comunicación con la base de datos
PostgreSQL	Almacenamiento de productos, categorías, marcas y movimientos
Git y GitHub	Control de versiones y colaboración
GitHub Projects	Plan de trabajo, responsables, fechas y seguimiento


Funcionalidades implementadas
- Inicio de sesión: acceso mediante Supabase Auth.
- Panel de inicio: resumen de productos, existencias bajas, entradas y salidas con información real.
- Productos: consulta, búsqueda por nombre, registro y edición de datos.
- Control de existencias: registro de cantidad inicial, entradas y salidas de inventario.
- Historial de movimientos: consulta de operaciones registradas.
- Validación de inventario: rechazo de salidas que superan las existencias disponibles.
- Avisos de stock bajo: identificación visual de productos con pocas existencias o agotados.
- Categorías y marcas: registro, consulta y asociación de marcas con categorías.
- Clasificación de productos: selección de categoría y marca al registrar un producto; relación verificada en PostgreSQL.
- Navegación móvil: acceso a Inicio, Productos y Movimientos, además de pantallas de gestión.
Estado: Prototipo funcional en desarrollo. La edición de categoría y marca de productos existentes, el filtrado por categoría/marca y otras mejoras siguen pendientes.

Equipo de desarrollo
Integrante	Área de responsabilidad
David	Diseño UX/UI
Rafa	Frontend móvil
Gama	Integración nativa, Capacitor y Supabase
Brayan	Pruebas de calidad (QA) y DevOps


Las contribuciones específicas se consultan en Commits, Pull Requests e Issues del repositorio. Las áreas indicadas corresponden a la distribución de responsabilidades del equipo.
Instalación y ejecución
Requisitos
- Node.js y npm.
- Git.
- Android Studio y Android SDK, para ejecutar la versión Android.
- Emulador Android o dispositivo Android compatible.
- Acceso a un proyecto Supabase configurado con el esquema y las funciones de StockGo.
Ejecutar en el navegador
1. Clonar el repositorio y abrir la carpeta del proyecto:
   git clone https://github.com/David2161/StockGo.git
   cd StockGo
2. Instalar dependencias:
   npm install
3. Configurar el archivo .env.local con la URL y la clave pública de Supabase, utilizando los nombres de variables que espera src/lib/supabase.ts. Este archivo no debe subirse al repositorio. Nunca utilizar ni publicar una clave service_role en la aplicación.
4. Iniciar el servidor de desarrollo:
   npm run dev
5. Abrir la dirección local que indique la terminal, normalmente http://localhost:5173.
En Windows PowerShell, si la política de ejecución impide usar npm o npx, se pueden ejecutar los comandos como npm.cmd y npx.cmd.

Ejecutar en Android
Desde la carpeta principal del proyecto:
npm run build
npx cap sync android
npx cap open android
Después, en Android Studio:
1. Esperar a que finalice la sincronización de Gradle.
2. Seleccionar un emulador Android o un dispositivo conectado.
3. Elegir la configuración app.
4. Presionar Run ▶.
Para consultar el diagnóstico de Capacitor:
npx cap ls
npx cap doctor
Integración nativa: Capacitor Haptics
StockGo incorpora el plugin @capacitor/haptics para solicitar una respuesta táctil desde la aplicación Android.
- Ubicación: pantalla Inicio (src/pages/Tab1.tsx).
- Acción: botón Probar vibración.
- Implementación: Haptics.impact({ style: ImpactStyle.Medium }).
Evidencia de pruebas
- Capacitor CLI y Android configurados correctamente; diagnóstico Android is looking great!.
- Compilación web completada y sincronización npx cap sync android exitosa.
- Aplicación ejecutada en un emulador Android 17 (API 37).
- Botón de prueba ejecutado y registro relacionado con Respuesta tactil ejecutada observado en Logcat.
- La aplicación permaneció abierta en la prueba posterior.
Limitación: la vibración física no se ha comprobado en un teléfono Android real; en el emulador solo se verificó la ejecución de la llamada al plugin.
Base de datos y seguridad
Supabase y PostgreSQL almacenan la información en las tablas productos, categorias, marcas y movimientos.
- La función crear_producto registra el producto y gestiona sus existencias iniciales.
- La función registrar_movimiento gestiona entradas y salidas y actualiza el inventario.
- Se utilizan políticas de seguridad por filas (RLS) y permisos para proteger los datos.
- La cantidad disponible no se modifica directamente desde el formulario de edición de productos.
- Los archivos de migración se encuentran en supabase/migrations/.
Organización del equipo y control de versiones
Repositorio: https://github.com/David2161/StockGo

Tablero: GitHub Projects — StockGo - Plan de Desarrollo.

El equipo utiliza:
- GitHub Projects: actividades, responsables, fechas de entrega y estados.
- GitHub Issues: descripción y seguimiento de tareas.
- Ramas de Git: desarrollo aislado de funcionalidades.
- Pull Requests: revisión e integración de cambios.
- WhatsApp: coordinación, dudas y acuerdos del equipo.
Flujo de trabajo
1. Crear una rama feature/... para una funcionalidad.
2. Realizar cambios y commits descriptivos.
3. Subir la rama a GitHub.
4. Crear un Pull Request hacia develop.
5. Revisar y fusionar los cambios.
6. Actualizar la rama integration con los cambios aceptados.
La rama main se mantiene separada de este trabajo de integración.
Cómo consultar las contribuciones
- Abrir Commits para revisar autores, fechas y mensajes de cambios.
- Abrir Pull requests para ver qué funcionalidades se integraron.
- Consultar los Issues y el tablero para conocer tareas y responsables.
No se atribuyen commits específicos a integrantes sin comprobar su autoría en GitHub.
Pruebas funcionales realizadas
Prueba	Resultado
Inicio de sesión con Supabase	Realizada correctamente
Registro y edición de datos de productos	Realizada correctamente
Entradas y salidas de inventario	Realizada correctamente
Rechazo de salida con existencias insuficientes	Realizada correctamente
Consulta del historial de movimientos	Realizada correctamente
Registro de categorías y marcas	Realizada correctamente
Persistencia de categorías y marcas tras recargar	Verificada
Asociación de categoría y marca a un producto	Verificada mediante consulta SQL
Compilación y apertura de la app Android	Verificada
Ejecución de llamada a Haptics	Verificada en emulador y Logcat


La revisión general de QA por parte del responsable sigue pendiente de cierre.
Actividades pendientes
- Permitir editar la categoría y marca de un producto existente.
- Mostrar y filtrar productos por categoría y marca.
- Mejorar el proceso de creación para guardar todos los datos del producto en una sola operación segura.
- Completar la administración de categorías, marcas y productos (edición o eliminación segura).
- Incorporar fotografías de productos y mejorar los avisos de inventario.
- Completar las pruebas de calidad y de diseño adaptable en Android.
- Reunir evidencias de comunicación y coordinación del equipo.
- Preparar la presentación y demostración del prototipo.
Estado actual
Prototipo funcional en desarrollo. Ya se demostraron la navegación móvil, las operaciones básicas de inventario, la persistencia en Supabase y la ejecución de la integración nativa con Capacitor. Las funciones adicionales y la revisión final continúan en proceso.