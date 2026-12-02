# Documento de Contexto Integral del Proyecto: EventoVivo ()

## 1. Visión y Propósito del Sistema

**EventoVivo** es una plataforma universitaria concebida para la gestión integral de talleres prácticos, hackatones y conferencias académicas presenciales en la **Universidad Laica Eloy Alfaro de Manabí (ULEAM)**. El sistema prioriza el control riguroso de concurrencia, la optimización de espacios físicos y la agilidad en la acreditación sin transacciones financieras (cero cobros).

### Pilares del Dominio:
1. **Control de Aforo y Concurrencia:** Asignación atómica de plazas disponibles evitando sobreventa o condiciones de carrera en cupos límite.
2. **Detección de Choques Horarios:** Prevención activa de solapamientos temporales tanto en una misma sala física como en la agenda de un participante.
3. **Lista de Espera Secuencial (FIFO):** Promoción automatizada y emisión de credencial al liberar plazas por cancelación.
4. **Acreditación QR Criptográfica e Idempotente:** Emisión de credenciales dinámicas con firma/hash y validación de acceso único en lectores de entrada (prevención de doble escaneo o reintentos rápidos).

---

## 2. Marco Metodológico: Sistema Kanban–XP

Para gobernar el desarrollo con un equipo de 4 desarrolladores, se implementó el método **Kanban** articulado con prácticas de ingeniería de **Extreme Programming (XP)** (TDD, diseño simple y revisión por pares).

### Estructura de Columnas, Límites WIP y Políticas (DoD)

| Columna | Límite WIP | Política de Entrada (Pull) | Política de Salida |
| :--- | :---: | :--- | :--- |
| **1. Backlog** | Sin límite | Historia aprobada con formato «Como… quiero… para…», ID único (US-XX) y prioridad MoSCoW. | Criterios de aceptación comprobables en formato Dado–Cuando–Entonces y asignación de responsable. |
| **2. Por hacer** | Máx. 3 tarjetas | Dependencias técnicas resueltas en *Hecho* y espacio libre en el límite de la columna. | Un desarrollador con capacidad libre arrastra la tarjeta a *En desarrollo*. |
| **3. En desarrollo** | Máx. 2 tarjetas | La columna cuenta con estrictamente menos de 2 elementos en curso. | Código fuente implementado, pruebas unitarias TDD locales en verde y solicitud de PR/revisión creada. |
| **4. En revisión** | Máx. 2 tarjetas | Tarjeta con commit/rama verificable y columna con espacio disponible (< 2). | Revisión por pares aprobada por otro integrante validando reglas de dominio e integridad. |
| **5. Pruebas** | Máx. 2 tarjetas | Código validado en revisión y columna con capacidad (< 2). | Ejecución de pruebas funcionales, concurrencia y validación de criterios sin defectos abiertos. |
| **6. Hecho** | Sin límite | Cumplimiento estricto de la Definición de Terminado (DoD). | Incremento listo para demostración operativa en vivo. |

> **Definición de Terminado (DoD):** Criterios verificables que certifican la finalización: código implementado, pruebas unitarias/integración en verde, revisión cruzada aprobada, cero defectos bloqueantes y despliegue local operativo comprobado.

---

## 3. Inventario de Historias de Usuario (Backlog del Proyecto)

| ID | Historia / Tarea | Responsable | Criterio de Aceptación Principal | Estado del Flujo |
| :--- | :--- | :--- | :--- | :--- |
| **US-00** | Crear sesiones con cupo, horario y ubicación | Sully Toala | Guarda sesión con cupo > 0 y rechaza franjas horarias inválidas (inicio $\ge$ fin o choque en sala). | **Hecho** *(Implementado en Frontend)* |
| **US-01** | Consultar agenda con cupos libres en tiempo real | Jordan Laz | Muestra horario, aula, plazas libres y etiqueta «Cupo lleno» si aforo = 0. | **Hecho** |
| **US-02** | Inscribirse validando aforo límite y choques horarios | Joustin Vinces | Asigna la última plaza bajo alta concurrencia una sola vez y bloquea cruces en la agenda. | **Hecho** |
| **US-03** | Cancelar inscripción y liberar cupo reservado | Sully Toala | Modifica estado a cancelado, revoca QR emitido y libera la plaza inmediatamente. | **Hecho** *(Implementado en Frontend)* |
| **US-04** | Emitir credencial QR o código único por inscripción | Nikolai Molina | Genera token criptográfico individual no predecible para participantes confirmados. | **Hecho** |
| **US-05** | Validar credencial QR una sola vez al ingreso | Jordan Laz | Registra asistencia en el primer escaneo y rechaza lecturas duplicadas (idempotencia). | **Hecho** |
| **US-06** | Unirse a lista de espera FIFO en sesión llena | Joustin Vinces | Asigna turno secuencial (#1, #2) por orden de solicitud impidiendo registros dobles. | **En desarrollo** |
| **US-07** | Promover automáticamente al siguiente en espera | Nikolai Molina | Al cancelarse un cupo, asciende al primero en cola FIFO y le emite su credencial QR. | **Hecho** |
| **US-08** | Panel operativo de ocupación y asistencia | Sully Toala | Presenta aforo total, confirmados, cola de espera y asistencias QR en tiempo real. | **En desarrollo** |
| **US-09** | Encuesta breve de satisfacción post-asistencia | Jordan Laz | Permite calificar del 1 al 5 exclusivamente a asistentes con QR validado en puerta. | **Hecho** *(Implementado en Frontend)* |
| **US-10** | Reducir aforo o reprogramar sesión existente | Nikolai Molina | Reubica excedentes a espera prioritaria y alerta choques de horario con otras sesiones. | **Hecho** *(Implementado en Frontend)* |

---

## 4. Evolución del Flujo, Bloqueos y Mejora Continua

Durante la iteración de control del equipo se identificaron incidentes críticos de dominio y flujo:

### Bloqueos Técnicos Detectados y Resueltos:
1. **Condición de carrera en última plaza (`US-02` / `US-03`):**
   * *Problema:* 20 solicitudes simultáneas sobre una sesión con 1 plaza causaban doble asignación.
   * *Resolución:* Implementación de bloqueo pesimista a nivel de fila (`SELECT ... FOR UPDATE` en PostgreSQL) garantizando 1 sola confirmación y 19 rechazos.
2. **Doble lectura rápida de credencial QR (`US-05`):**
   * *Problema:* Escaneos con diferencia inferior a 400 ms en puerta duplicaban la asistencia.
   * *Resolución:* Restricción única compuesta `(session_id, attendee_id)` y respuesta idempotente (`already_checked_in`).

### Cuello de Botella y Mejora Continua:
* **Incidencia:** La columna *En revisión* saturó su límite WIP (2/2) durante más de 18 horas porque los integrantes priorizaban avanzar sus propias tareas en desarrollo antes de revisar las ajenas.
* **Política de mejora:** *"Stop starting, start finishing"*. Ningún desarrollador puede extraer una tarea nueva de *Por hacer* si existe una tarjeta esperando en *En revisión*.
* **Impacto cuantitativo:**
  * Reducción del **82,7 %** en el tiempo de espera en revisión (de 18,5 h a 3,2 h).
  * Incremento del **50 %** en la tasa de entrega (*Throughput* subió de 0,67 a 1,00 tarjeta/día).
  * *Lead Time* promedio: **2,41 días** | *Cycle Time* promedio: **1,75 días**.

---

## 5. Arquitectura Técnica y Estado Actual del Software

El sistema está preparado bajo una arquitectura moderna desacoplada:

```
EventoVivo/
├── frontend/                     # SPA React 19 + TypeScript + Vite + Tailwind CSS
│   ├── src/
│   │   ├── app/                  # Rutas y navegación SPA sin dependencias
│   │   │   ├── routing.ts        # Resolución pura de /, /admin, /login y /registro
│   │   │   └── navigation.ts     # usePathname + navigate (History API)
│   │   ├── auth/                 # Sesión local, cuentas y roles
│   │   │   ├── types.ts          # UserAccount, AuthSession y resultados
│   │   │   ├── password.ts       # PBKDF2-SHA256, salt y verificación
│   │   │   ├── validation.ts     # Usuario, dominios de correo y contraseña
│   │   │   ├── userStorage.ts    # Registro, login, roles y cambio de contraseña
│   │   │   ├── useAuth.ts        # Hook de sesión autenticada
│   │   │   ├── useUsers.ts       # Hook de gestión de usuarios
│   │   │   └── attendee.ts       # UserAccount -> AttendeeProfile
│   │   ├── components/
│   │   │   ├── auth/
│   │   │   │   ├── AuthLayout.tsx
│   │   │   │   ├── LoginPage.tsx
│   │   │   │   ├── RegisterPage.tsx
│   │   │   │   ├── PasswordInput.tsx
│   │   │   │   └── ChangePasswordModal.tsx
│   │   │   ├── organizer/        # Interfaz de administración (US-00, Métricas, Accesos QR)
│   │   │   │   ├── OrganizerDashboard.tsx
│   │   │   │   ├── CreateSessionModal.tsx
│   │   │   │   ├── UsersView.tsx  # Conceder/revocar rol de administrador
│   │   │   │   └── QRScannerView.tsx # Lector real con cámara @zxing/browser
│   │   │   └── participant/      # Portal del participante
│   │   │       ├── ParticipantPortal.tsx   # Shell con tabs y feedback
│   │   │       ├── ParticipantHeader.tsx   # Navegación, contraseña y logout
│   │   │       ├── SessionCatalog.tsx
│   │   │       ├── ReservationsView.tsx
│   │   │       ├── QRCredentialView.tsx    # Un QR real por sesión + descarga PNG
│   │   │       └── SatisfactionSurvey.tsx  # US-09: encuesta post-asistencia
│   │   ├── data/                 # Persistencia: sesiones, inscripciones, credenciales y check-in
│   │   │   ├── credential.ts     # US-04: emisión/revocación de tokens QR
│   │   │   ├── checkIn.ts        # US-05: validación idempotente de ingreso
│   │   │   ├── enrollmentStorage.ts # Aislamiento de inscripciones por attendeeId
│   │   │   ├── waitlistStorage.ts   # Cola FIFO aislada por attendeeId
│   │   │   ├── participantActions.ts # US-03/US-06: cancelar y abandonar espera
│   │   │   └── satisfaction.ts   # US-09: encuesta 1-5 para asistentes con QR válido
│   │   ├── types/                # Modelos de Dominio tipados estrictamente
│   │   └── utils/
│   │       ├── enrollmentValidation.ts # Reglas de negocio US-02
│   │       └── participantReservations.ts # Adaptador Enrollment/Waitlist -> Reservation
│   └── package.json
├── CONTEXTO_PROYECTO.md          # Documentación metodológica y técnica centralizada
└── README.md
```

### Componente Implementado: Panel de Control del Organizador (US-00)
1. **Diseño Visual Fiel al Prototipo Institucional:**
   * **Barra lateral izquierda:** Color azul oscuro institucional (`#0c1e38`), navegación a *Agenda*, *Acreditación*, *Lista de Espera*, *Estadísticas* y *Usuarios*.
   * **Header:** Identificación de la *Universidad Laica Eloy Alfaro de Manabí*, cuenta autenticada, cambio de contraseña, cierre de sesión, campana de notificaciones y avatar de organizador en gris neutro.
   * **Métricas en tiempo real:** Inicializadas en valores base (`0%` ocupación, `0/0` asistencias QR, `0` en espera, `0.0 ★` satisfacción).
   * **Secciones resumidas:** 3 sesiones activas y 3 accesos QR recientes para un control visual ágil.
2. **Historia de Usuario US-00 (Validación en Formulario):**
   * **Cupo > 0:** Rechaza números $\le 0$, valores nulos o caracteres inválidos.
   * **Franjas horarias válidas:** Verifica que la hora de inicio sea estrictamente anterior a la hora de fin y que la sesión cumpla una duración mínima.
   * **Detección de solapamiento en sala:** Verifica en tiempo real que la ubicación física no colisione con otra sesión programada en el mismo horario.
   * **Persistencia Local (`localStorage`):** Los datos se almacenan en el navegador bajo la clave `eventovivo_organizer_sessions`, garantizando que las sesiones creadas permanezcan tras recargar la página.

### Historia de Usuario US-07 (Promoción FIFO de lista de espera)
1. **Ingreso y orden de la cola:** En una sesión llena, el participante puede unirse a la lista de espera; las inscripciones activas se conservan en `localStorage` en orden de llegada y se evita duplicar a una persona en la misma sesión.
2. **Promoción al cancelar:** Al cancelar una inscripción confirmada, se invalida su credencial y se promueve únicamente al primer turno de esa sesión. Si no hay turnos pendientes, el cupo queda libre.
3. **Nueva credencial QR:** La promoción crea la inscripción y emite un token criptográfico individual con `issueCredential`; el participante ve el código QR y el token en la agenda.
4. **Panel del organizador:** La sección «Lista de Espera» muestra los turnos FIFO y permite abrir la sesión; el control de inscripciones distingue confirmados y cancelados.
5. **Verificación:** `npm test` ejecuta las pruebas de emisión de credenciales, promoción FIFO y persistencia de turnos.

### Componente Implementado: Validación QR de Acceso Único (US-05)
1. **Almacén de asistencias (`eventovivo_checkins`):** Cada ingreso válido se persiste como un registro `CheckIn` con `reservationId`, `sessionId`, `attendeeId`, `token` y `checkedInAt`.
2. **Idempotencia por clave compuesta `(sessionId, attendeeId)`:** La validación lee → verifica → escribe de forma síncrona. El primer escaneo registra la asistencia; cualquier lectura posterior del mismo asistente en la misma sesión responde `already_checked_in` sin duplicar el registro (cubre reintentos rápidos < 400 ms).
3. **Fuente de verdad criptográfica:** El token se resuelve con `findActiveCredential` sobre `eventovivo_credentials` (US-04). Tokens falsificados, desconocidos o revocados se rechazan con `invalid_token`.
4. **Puente US-04 → US-05:** `seedCredentialsFromAttendees` sincroniza los tokens del registro de asistentes del organizador hacia `eventovivo_credentials`. Al cancelar una inscripción se revoca la credencial y al restaurarla se reactiva.
5. **Integración de UI:** La pestaña *Acreditación* del panel monta `QRScannerView`, que usa la cámara con `@zxing/browser`, valida tokens reales y mantiene la bitácora de accesos. Incluye token manual de respaldo y botones de prueba con datos reales.
6. **Cámara del navegador:** la lectura se inicia con un gesto del usuario, prefiere la cámara trasera (`facingMode: environment`), se detiene al detectar el QR y permite reactivarse. Requiere `localhost` o HTTPS; si el permiso falla, queda disponible el token manual.
7. **Pruebas TDD:** `src/data/checkIn.test.ts` cubre primer escaneo, duplicado, reintento rápido, token falsificado, credencial revocada, múltiples sesiones por asistente y la clave compuesta. La cámara real se valida manualmente en navegador.

### Historia de Usuario US-10 (Aforo y reprogramación)
1. **Edición de sesión:** El organizador puede actualizar el aforo, fecha, horario y ubicación de una sesión existente.
2. **Aforo reducido:** Si las inscripciones superan el nuevo aforo, se conservan las más antiguas y las restantes se trasladan a la cola prioritaria, delante de los turnos FIFO regulares. Sus credenciales vigentes se revocan y no se desplaza a quien ya registró asistencia.
3. **Choques de horario:** Se advierten otras sesiones que coinciden en horario; los solapamientos en la misma sala se rechazan.
4. **Sincronización:** Los datos de agenda, inscripciones y cola se actualizan de forma coordinada bajo el cerrojo compartido de inscripciones. Si los contadores no permiten identificar cada excedente con seguridad, la operación se rechaza sin modificar datos.
5. **Pruebas:** `npm test` verifica prioridad frente a FIFO, revocación de credenciales, conservación de asistentes antiguos, alertas de horario y protección de asistentes ya acreditados.

### Componente Implementado: Encuesta de Satisfacción Post-Asistencia (US-09)
1. **Elegibilidad estricta por puerta:** `isEligibleToRate` exige un `CheckIn` en `eventovivo_checkins` para la misma `(sessionId, attendeeId)`, de modo que solo califica quien registró un QR válido en puerta (US-05).
2. **Rango exclusivo 1–5:** `saveSatisfaction` rechaza valores no enteros o fuera de 1–5 (`invalid_rating`) y a asistentes sin check-in (`not_checked_in`).
3. **Respuesta editable sin duplicados:** una sola encuesta por asistente y sesión; si ya existe se actualiza conservando `submittedAt` y registrando `updatedAt`.
4. **Persistencia local (`eventovivo_satisfaction`):** guarda `sessionId`, `attendeeId`, `rating`, `comment` opcional y marcas de tiempo.
5. **UI participante (`SatisfactionSurvey`):** estrellas 1–5 accesibles, comentario opcional, precarga de la respuesta existente y botones «Enviar»/«Actualizar encuesta».
6. **Métrica del organizador:** la tarjeta «Satisfacción» y la sección «Estadísticas» muestran el promedio global (1 decimal) y por sesión, recalculados desde las respuestas.
7. **Pruebas TDD:** `src/data/satisfaction.test.ts` cubre rango 1–5, rechazo sin QR, creación, edición sin duplicado, sesiones distintas, promedios y normalización del comentario.

### Autenticación, Roles y Separación de Interfaces
1. **Rutas sin dependencias:** `/login` y `/registro` son públicas; `/` renderiza el portal del participante y `/admin` el panel del organizador. `/acceso` redirige a login o al inicio del rol. La resolución vive en `app/routing.ts` y usa la History API (`app/navigation.ts`), sin agregar `react-router`.
2. **Cuentas locales:** `auth/userStorage.ts` persiste las cuentas en `eventovivo_auth_users` y la sesión en `eventovivo_auth_session`. Las contraseñas se guardan como hash PBKDF2-SHA256 con 120.000 iteraciones y salt de 16 bytes; nunca en texto plano. Los eventos `eventovivo:auth-changed` y `eventovivo:users-changed` sincronizan la interfaz.
3. **Administrador principal:** se crea de forma idempotente con correo `sully.toala@uleam.edu.ec`, usuario `sully.toala` y contraseña inicial `Sully#2026*`. Puede iniciar sesión con usuario o correo. La contraseña seed debe cambiarse antes de un despliegue real.
4. **Registro de participantes:** el alta valida usuario, contraseña y correo; solo acepta los dominios `gmail.com`, `hotmail.com`, `outlook.com` y `uleam.edu.ec`. No hay verificación por correo ni OTP. Tras registrarse, la sesión se inicia automáticamente como participante.
5. **Guarda de rutas:** sin sesión, cualquier ruta privada redirige a `/login`; con sesión, cada rol solo accede a su interfaz y es redirigido a la otra si corresponde. Login y registro redirigen al inicio del rol autenticado.
6. **Gestión de usuarios:** la pestaña *Usuarios* del panel permite buscar cuentas y conceder o revocar el rol de administrador. Un admin no puede cambiar su propio rol y el administrador principal no puede perder el rol. El cambio afecta la sesión activa del usuario objetivo.
7. **Portal del participante:** `ParticipantPortal` usa la cuenta autenticada (`UserAccount` convertida con `auth/attendee.ts`) y exige sesión para catálogo, reservas, espera, credencial QR y encuesta US-09. Cada usuario ve únicamente sus inscripciones y turnos.
8. **Aislamiento multiusuario:** `enrollInSession` y `joinWaitlist` reciben `attendeeId`; los duplicados, conflictos horarios y hooks `useEnrollments`/`useWaitlist` se filtran por asistente. Dos cuentas pueden inscribirse en la misma sesión sin bloquearse mutuamente.
9. **Credenciales reales:** al inscribirse desde el portal, `enrollInSession(sessionId, attendeeId)` emite una credencial US-04 y guarda `qrCredentialToken` en la inscripción. Cada sesión confirmada muestra su propio QR y permite descargarlo como PNG; el lector US-05 lo valida y el check-in habilita la encuesta.
10. **Cancelación y espera:** `participantActions.ts` cancela inscripciones y abandona listas de espera dentro del cerrojo compartido. Al cancelar, revoca el QR y promueve al siguiente turno (prioridad y luego FIFO) sin bajar el aforo si la plaza se transfiere.
11. **Limitación documentada:** las inscripciones del portal actualizan el aforo de la sesión y validan su QR en el escáner, pero no aparecen en el modal legacy “Inscripciones” del organizador (`eventovivo_enrolled_attendees`). El escáner resuelve nombres desde las cuentas auth cuando el registro legacy no los conoce. Unificar ambos registros y los componentes aislados `Navbar.tsx`/`SessionManagement.tsx` queda como tarea posterior.
12. **Verificación:** pruebas de validación, hashing, registro/login, cambio de contraseña, protección del principal, rutas y aislamiento multiusuario. `npm test` (72/72), `npm run lint` y `npm run build` quedan en verde; la cámara se valida manualmente en `localhost` o HTTPS.
