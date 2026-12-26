# 🌿 Hojas · Flashcards con repetición espaciada

Aplicación web progresiva (PWA) personal para preparar la PAES: tranquila, sin conexión, con algoritmo FSRS, 4 tipos de tarjeta, LaTeX con barra de símbolos, imágenes, oclusión de imagen, etiquetas, tarjetas críticas, mapa de constancia, buscador global, pomodoro y sincronización gratuita con tu Google Drive.

**Versión 1.1** · etiquetas y filtros rápidos · marcador de tarjeta crítica / frecuente · barra de símbolos de Matemática y Ciencias.

---

## 1. Arquitectura técnica

**Decisión principal: JavaScript moderno sin compilación (ES Modules).**
No hay `npm install`, ni `build`, ni servidor propio. Subes la carpeta tal cual a GitHub Pages o Netlify y funciona. Esto reduce a cero los puntos de falla y hace que actualizarla sea editar un archivo.

| Capa | Tecnología | Por qué |
|---|---|---|
| Interfaz | HTML + CSS (variables por tema) + JS nativo | Rápida, sin dependencias, fácil de mantener |
| Datos locales | **IndexedDB** | Guarda miles de tarjetas e imágenes (Blobs) sin el límite de 5 MB de `localStorage` |
| Algoritmo | **FSRS 4.5** (+ actualización de corto plazo de FSRS‑5) | El mismo enfoque moderno que usa Anki; muestra el tiempo exacto de cada botón |
| Fórmulas | **KaTeX** (CDN, queda en caché para usar sin internet) | Render instantáneo de LaTeX |
| Audio | **Web Audio API** | Sonido de papel, campana zen y aviso del pomodoro sintetizados: no hay archivos que fallen |
| Sin conexión | **Service Worker** + `manifest.webmanifest` | Se instala como app en celular, tablet y PC |
| Sincronización | **Google Identity Services** + **Drive API v3**, carpeta oculta `appDataFolder` | Gratis, privada, sin base de datos de pago |

### Cómo se evita perder datos
1. **Todo se guarda al instante en IndexedDB** del dispositivo, también sin internet.
2. **Nada se borra de verdad:** al eliminar, el registro queda como “lápida” (`deleted: true`) con su fecha. Así, al sincronizar, un borrado no se “resucita” y una edición no se pierde.
3. **Fusión registro por registro:** al sincronizar, para cada carpeta, nota, tarjeta, repaso e imagen gana la versión con `updatedAt` más reciente. Dos dispositivos pueden trabajar sin conexión y luego juntarse sin pisarse.
4. **Respaldo en Drive** (`flashcards_backup.json`, en la carpeta oculta de la app: no aparece en tu Drive ni lo ve otra app) con **subida reanudable**, que soporta respaldos grandes con muchas imágenes.
5. **Exportar / Importar .json** manual, con opción de *combinar* o *reemplazar*.
6. La app pide al navegador **almacenamiento persistente** (`navigator.storage.persist()`), para que no borre los datos por falta de espacio.

### Modelo de datos
```
Carpeta  { id, name, parentId, color, icon, updatedAt, deleted }
Nota     { id, folderId, type: basic|reversed|cloze|image, front, back, text, extra,
           image, rects[], ioMode, tags[], starred, updatedAt, deleted }
Tarjeta  { id, noteId, ord, folderId, state: new|learning|review|relearning,
           stability, difficulty, due, lastReview, reps, lapses, step, updatedAt, deleted }
Repaso   { id, cardId, noteId, rating 1–4, prevState, mode: fsrs|free, day, ts, ms }
Imagen   { id, blob (WebP comprimido), type, size, updatedAt }
```
Las **etiquetas** y la **estrella** viven en la nota, así que viajan con la sincronización de Drive y con los respaldos sin cambios adicionales.

Una **nota** genera una o varias **tarjetas**: la invertida crea 2; el texto oculto crea una por cada número `c1`, `c2`…; la imagen oculta crea una por recuadro. Al editar una nota se conserva la programación de las tarjetas que siguen existiendo.

## 2. Plan de archivos

```
hojas/
├── index.html              Esqueleto, KaTeX, fuentes, registro de módulos
├── manifest.webmanifest    Instalación como app
├── sw.js                   Service worker (sin conexión y actualizaciones)
├── css/styles.css          Temas Bosque, Otoño y Primavera; animación 3D; responsive
├── icons/                  Íconos de la app (192, 512, maskable, Apple)
└── js/
    ├── config.js           ← AQUÍ va tu ID de cliente de Google
    ├── app.js              Rutas, inicio, carpetas, temas y ajustes
    ├── db.js               IndexedDB
    ├── store.js            Estado, carpetas, notas → tarjetas, historial, imágenes
    ├── fsrs.js             Algoritmo de repetición espaciada
    ├── render.js           Formato, LaTeX, oclusión de texto e imagen
    ├── editor.js           Editor con 4 formatos, vista previa y dibujo de recuadros
    ├── images.js           Pegado, arrastre y compresión de imágenes
    ├── study.js            Estudio FSRS, repaso libre, volteo 3D, gestos, atajos, deshacer
    ├── heatmap.js          Mapa de constancia (año y mes)
    ├── search.js           Buscador global (Ctrl+K)
    ├── pomodoro.js         Temporizador configurable
    ├── audio.js            Sonidos sintetizados
    ├── sync.js             Google Drive, exportar/importar, fusión sin pérdidas
    ├── ui.js               Utilidades de interfaz
    └── icons.js            Íconos de línea
```

---

## 3. Probarla en tu computador (2 minutos)

Los módulos de JavaScript no funcionan abriendo `index.html` con doble clic: necesitan un servidor local.

- **VS Code:** instala la extensión **Live Server**, abre la carpeta `hojas` y haz clic en **Go Live**.
- **Terminal (Node):** dentro de la carpeta, `npx serve -l 8080` y abre <http://localhost:8080>.
- **Terminal (Python):** `python -m http.server 8080`.

---

## 4. Publicarla gratis

### Opción A · GitHub Pages (recomendada: queda una dirección fija)
1. Crea una cuenta en <https://github.com> (gratis).
2. Botón **New** (nuevo repositorio) → nombre: `hojas` → **Public** → **Create repository**.
3. En el repositorio vacío: **uploading an existing file** → arrastra **todo el contenido** de la carpeta `hojas` (los archivos y las carpetas `css`, `js`, `icons`, no la carpeta contenedora) → **Commit changes**.
4. **Settings → Pages** → en *Source* elige **Deploy from a branch** → *Branch*: **main** y **/(root)** → **Save**.
5. Espera 1–2 minutos. Tu app queda en `https://TU-USUARIO.github.io/hojas/`.

> El código queda público, pero **tus tarjetas no**: viven en tu dispositivo y en tu Drive privado. El ID de cliente de Google también es público por diseño en las apps de navegador; no es una contraseña.

### Opción B · Netlify (arrastrar y soltar)
1. Entra a <https://app.netlify.com/drop> e inicia sesión (gratis).
2. Arrastra la carpeta `hojas` completa. En segundos te da una dirección `https://algo.netlify.app`.
3. En **Site configuration → Change site name** puedes ponerle un nombre más bonito.

### Instalarla como app
- **Android (Chrome):** menú ⋮ → **Instalar app** o **Agregar a la pantalla principal**.
- **iPhone/iPad (Safari):** botón **Compartir** → **Agregar a inicio**.
- **PC (Chrome/Edge):** ícono de instalar en la barra de direcciones.

### Publicar una actualización
Cambia los archivos y **sube el número de `VERSION` en `sw.js`** (por ejemplo `hojas-v1.0.1`). Al abrir la app verás el aviso “Hay una versión nueva”: ciérrala y ábrela otra vez.

---

## 5. Activar Google Drive (ID de cliente gratuito)

Solo se hace una vez y no cuesta nada.

1. Entra a <https://console.cloud.google.com> con tu Gmail.
2. Arriba, en el selector de proyectos → **Proyecto nuevo** → nombre `Hojas` → **Crear** (y selecciónalo).
3. **Activa la API de Drive:** menú ☰ → **APIs y servicios → Biblioteca** → busca **Google Drive API** → **Habilitar**.
4. **Configura la pantalla de inicio de sesión:** menú ☰ → **Google Auth Platform** (antes “Pantalla de consentimiento de OAuth”) → **Comenzar**:
   - *Información de la app:* nombre `Hojas` y tu correo.
   - *Público (Audience):* **Externo**.
   - *Contacto:* tu correo → acepta y **Crear**.
   - Ve a **Público → Usuarios de prueba → Agregar usuarios** y agrega **tu Gmail**. Deja la app en modo **Prueba (Testing)**: para uso personal no necesitas verificarla.
   - Ve a **Acceso a datos → Agregar o quitar permisos** y busca y marca `https://www.googleapis.com/auth/drive.appdata` (el permiso para la carpeta oculta de datos de la app; no da acceso a tus otros archivos) → **Actualizar → Guardar**.
5. **Crea el ID de cliente:** **Google Auth Platform → Clientes → Crear cliente**:
   - *Tipo de aplicación:* **Aplicación web**.
   - *Orígenes autorizados de JavaScript* → **Agregar URI**:
     - `https://TU-USUARIO.github.io` (sin `/hojas` y sin barra final) **o** tu dirección de Netlify, por ejemplo `https://mis-hojas.netlify.app`.
     - Opcional, para probar en tu computador: `http://localhost:8080`.
   - *URIs de redireccionamiento:* déjalo vacío.
   - **Crear** y copia el **ID de cliente** (termina en `.apps.googleusercontent.com`). No necesitas el “secreto”.
6. Abre `js/config.js` y pégalo:
   ```js
   export const GOOGLE_CLIENT_ID = '1234567890-abcdefg.apps.googleusercontent.com';
   ```
   En GitHub puedes editarlo directo en la web (ícono del lápiz) → **Commit changes**. Sube también la `VERSION` de `sw.js`.
7. Espera unos minutos (Google puede tardar en aplicar los cambios), abre la app → **Ajustes → Conectar con Google Drive** → elige tu cuenta.
   Verás “Google no verificó esta app”: es normal porque es tu app personal. Toca **Configuración avanzada → Ir a Hojas** → **Continuar**.
8. Repite el paso 7 en cada dispositivo con **la misma cuenta**: tus tarjetas aparecen solas.

### Cómo funciona la sincronización en el día a día
- Cada cambio se sube solo a los pocos segundos mientras la sesión de Google está activa (dura 1 hora, es una regla de Google para apps de navegador).
- Si pasó más tiempo, arriba aparece **“Sincronizar”**: un toque y listo (Google renueva el permiso sin pedirte la contraseña).
- Al volver a abrir la app en otro dispositivo, toca **Sincronizar** para traer lo último.

### Si algo falla
| Mensaje | Solución |
|---|---|
| `origin_mismatch` | El origen en el paso 5 no coincide exactamente con la dirección de tu app (revisa `https`, sin ruta ni barra final). |
| `access_denied` | Falta agregar tu Gmail como usuario de prueba (paso 4). |
| “El navegador bloqueó la ventana de Google” | Permite ventanas emergentes para tu sitio. |
| “Falta el ID de cliente” | No guardaste `js/config.js` con tu ID, o no subiste el cambio. |

---

## 6. Uso rápido

**Atajos:** `Ctrl/⌘ + K` buscar · `Espacio` voltear · `1 2 3 4` calificar · `Z` deshacer · `S` marcar/desmarcar crítica · `Tab` siguiente casilla de una fórmula · `Ctrl + Enter` guardar tarjeta · `Ctrl + Shift + C` ocultar selección (texto oculto) · `Esc` salir.

**Gestos (celular/tablet):** toca la tarjeta para voltearla; después desliza **← Otra vez · ↓ Difícil · → Bien · ↑ Fácil**. Si el contenido es largo, el deslizamiento vertical hace scroll y se califica con los botones.

**Formato del texto:**
| Escribes | Ves |
|---|---|
| `**negrita**`, `*cursiva*`, `__subrayado__`, `==resaltado==` | **negrita**, *cursiva*, subrayado, resaltado |
| `$x^2 + \frac{a}{b}$` | fórmula en línea |
| `$$ \int_0^1 x\,dx $$` | fórmula centrada |
| `- punto` / `1. punto` | listas |
| `{{c1::mitocondria}}` | hueco `[…]` (tarjeta 1) |
| `{{c2::ATP::molécula}}` | hueco con pista `[molécula]` |
| `\$` | un signo `$` literal |

**Etiquetas:** en el editor escribe una etiqueta y presiona Enter, espacio o coma (el `#` es opcional), o toca una sugerida: `#FórmulaClave`, `#ErrorDeEnsayo`, `#TrampaComún`, `#M1`, `#Biología`, `#Química`, `#Física`, más las que ya hayas usado. La última combinación se recuerda para la siguiente tarjeta. En el buscador puedes escribir `#ErrorDeEnsayo`.

**Estudiar con filtro:** botón **Estudiar…** (inicio o carpeta) → elige *Todas*, *★ Críticas* o una etiqueta, y el modo:
- *Pendientes de hoy*: repetición espaciada solo de esas tarjetas.
- *Repaso libre*: todas las de ese filtro, sin cambiar fechas (ideal: todos tus `#ErrorDeEnsayo` antes de un ensayo).

La fila **Estudio rápido** muestra tus críticas y etiquetas más usadas con un toque.

**Tarjeta crítica / frecuente (★):** márcala en el editor, con la estrellita de la lista de notas o durante el estudio (botón ★ arriba o tecla `S`). Las críticas muestran una estrella suave en la esquina de la tarjeta.

**Barra de símbolos:** aparece sobre el campo en que estás escribiendo. Toca `a⁄b √x ⁿ√x x² xₙ → ⇌ Δ ° · × ± ≤ ≥ ≠ ≈ π λ μ Ω v⃗ |x| ∞`:
- Si no estás dentro de una fórmula, se crea sola (`$…$`).
- Si seleccionas texto antes, lo envuelve (por ejemplo, selecciona `n` y toca `a⁄b`: queda como numerador).
- Los que tienen casillas dejan el cursor adentro; `⇥` (o `Tab`) salta a la siguiente casilla o sale de la fórmula.
- Si tocas un símbolo justo después de una fórmula, continúa la misma fórmula.

**Imágenes:** pega con `Ctrl+V`, arrástralas sobre el campo o usa el botón 🖼. Se comprimen a WebP (máx. 1600 px) antes de guardarse.

**Repaso libre:** en cada carpeta, repasa todas sus tarjetas en orden aleatorio **sin cambiar las fechas** del algoritmo (ideal antes de una prueba). Cuenta para tu mapa de constancia.

**Ajustes:** tarjetas nuevas por día, retención deseada (90 % por defecto), sonido y volumen, respaldo, y “Limpiar imágenes sin usar”.

---

## 7. Buenas prácticas de seguridad de datos
- Conecta Google Drive en todos tus dispositivos.
- Una vez al mes, **Ajustes → Exportar todo (.json)** y guarda el archivo donde quieras.
- Borrar los “datos de navegación” del navegador borra la copia local; la de Drive sigue intacta y vuelve con **Sincronizar**.
