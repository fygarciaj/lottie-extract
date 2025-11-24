# Lottie Viewer - Plan del Proyecto

## Fecha de inicio: 21 de noviembre de 2025

## Descripción del Proyecto
Extensión de navegador para detectar, descargar y visualizar archivos Lottie (.lottie y .json) desde páginas web.

## Requisitos Funcionales

### 1. Detección Automática
- Detectar archivos .lottie en las páginas visitadas
- Detectar archivos .json con estructura de archivo Lottie
- Monitorear requests de red para capturar estos archivos

### 2. Descarga de Archivos
- Capturar y almacenar archivos .lottie
- Capturar y almacenar archivos .json con estructura Lottie
- Gestionar múltiples archivos por página

### 3. Procesamiento de Archivos .lottie
- Cambiar extensión de .lottie a .zip
- Descomprimir el archivo .zip resultante
- Buscar subcarpeta `animations/` en el contenido descomprimido
- Extraer el archivo JSON de la carpeta animations

### 4. Visualización
- Mostrar archivos en un panel lateral (sidebar/drawer)
- Visualizar el contenido JSON
- Reproducir la animación Lottie si es posible
- Listar todos los archivos detectados en la página actual

## Arquitectura Técnica

### Estructura de Archivos
```
ext-lottie/
├── manifest.json              # Configuración Manifest V3
├── background.js              # Service worker para procesamiento
├── content.js                 # Detección en páginas web
├── sidebar/
│   ├── sidebar.html          # Interfaz del panel lateral
│   ├── sidebar.js            # Lógica del sidebar
│   └── sidebar.css           # Estilos
├── popup/
│   ├── popup.html            # Popup del icono de extensión
│   ├── popup.js              # Lógica del popup
│   └── popup.css             # Estilos del popup
├── lib/
│   ├── jszip.min.js          # Biblioteca para descompresión
│   └── lottie.min.js         # Biblioteca para reproducción
├── icons/
│   ├── icon16.png
│   ├── icon48.png
│   └── icon128.png
└── README.md
```

### Componentes Principales

#### 1. Manifest.json (Manifest V3)
- Permisos: storage, downloads, tabs, sidePanel, activeTab
- Host permissions para acceder a contenido de páginas
- Content scripts para inyección en páginas
- Background service worker
- Side panel configurado

#### 2. Content Script (content.js)
- Interceptar requests XHR/Fetch
- Detectar URLs que terminan en .lottie o .json
- Validar estructura de archivos JSON (verificar si es Lottie)
- Enviar información al background script
- Características de un JSON Lottie válido:
  * Debe tener propiedades: "v", "fr", "ip", "op", "w", "h", "layers"
  * "v" = versión de bodymovin
  * "layers" = array de capas de animación

#### 3. Background Service Worker (background.js)
- Recibir mensajes del content script
- Descargar archivos detectados
- Procesar archivos .lottie:
  * Renombrar a .zip
  * Usar JSZip para descomprimir
  * Buscar carpeta animations/
  * Extraer JSON
- Almacenar archivos procesados en chrome.storage
- Gestionar comunicación con sidebar

#### 4. Sidebar (sidebar.html/js/css)
- Listar archivos Lottie detectados en la página actual
- Mostrar vista previa de animaciones
- Botones de acción:
  * Ver JSON raw
  * Reproducir animación
  * Descargar archivo
- Usar lottie-web para reproducir animaciones
- Diseño limpio y responsive

#### 5. Popup (popup.html/js/css)
- Estadísticas rápidas (archivos encontrados)
- Botón para abrir sidebar
- Toggle para activar/desactivar detección
- Configuraciones básicas

## Tecnologías y Librerías

### Core
- **Manifest V3**: Estándar actual de extensiones Chrome/Edge
- **JavaScript ES6+**: Sintaxis moderna
- **HTML5/CSS3**: Interfaz de usuario

### Librerías Externas
1. **JSZip** (https://stuk.github.io/jszip/)
   - Descomprimir archivos .lottie (que son ZIP)
   - Extraer contenido de carpetas internas

2. **Lottie-web** (https://github.com/airbnb/lottie-web)
   - Reproducir animaciones Lottie
   - Renderizado en canvas o SVG

## Flujo de Trabajo

### Flujo de Detección y Procesamiento
```
1. Usuario visita página web
   ↓
2. Content script monitorea requests de red
   ↓
3. Detecta archivo .lottie o .json
   ↓
4. Valida si JSON tiene estructura Lottie
   ↓
5. Envía información a background script
   ↓
6. Background descarga el archivo
   ↓
7a. Si es .lottie:
    - Convierte a .zip
    - Descomprime con JSZip
    - Busca animations/*.json
    - Extrae JSON
   ↓
7b. Si es .json:
    - Guarda directamente
   ↓
8. Almacena en chrome.storage.local
   ↓
9. Notifica al sidebar
   ↓
10. Sidebar actualiza lista y muestra animación
```

### Flujo de Visualización
```
1. Usuario abre sidebar (click en icono o atajo)
   ↓
2. Sidebar consulta chrome.storage
   ↓
3. Obtiene archivos de la página actual (por URL)
   ↓
4. Renderiza lista de archivos
   ↓
5. Usuario selecciona archivo
   ↓
6. Lottie-web carga y reproduce animación
   ↓
7. Opciones: pausar, reproducir, ver JSON, descargar
```

## Plan de Implementación (9 Tareas)

### ✅ Tarea 1: Analizar requisitos y definir arquitectura
- **Estado**: Completado
- **Entregable**: Este documento

### 🔄 Tarea 2: Crear estructura base del proyecto
- **Estado**: En progreso
- **Archivos a crear**:
  - manifest.json (configuración Manifest V3)
  - Carpetas: sidebar/, popup/, lib/, icons/
  - Archivos base vacíos o con estructura mínima

### Tarea 3: Implementar detector de archivos en páginas
- **Archivo**: content.js
- **Funcionalidades**:
  - Interceptar XMLHttpRequest y Fetch API
  - Detectar extensiones .lottie y .json
  - Validar estructura JSON de Lottie
  - Enviar mensajes al background

### Tarea 4: Crear funcionalidad de descarga
- **Archivo**: background.js (parte 1)
- **Funcionalidades**:
  - Recibir mensajes del content script
  - Descargar archivos usando fetch
  - Gestionar permisos de descarga
  - Manejar errores de red

### Tarea 5: Implementar conversión y descompresión
- **Archivo**: background.js (parte 2)
- **Funcionalidades**:
  - Integrar JSZip
  - Convertir .lottie a blob/zip
  - Descomprimir y navegar estructura
  - Extraer animations/*.json
  - Guardar en chrome.storage

### Tarea 6: Crear panel lateral (sidebar)
- **Archivos**: sidebar.html, sidebar.js, sidebar.css
- **Funcionalidades**:
  - HTML estructura del panel
  - JS para cargar datos de storage
  - Listar archivos detectados
  - Comunicación con background

### Tarea 7: Implementar visor de animaciones
- **Archivo**: sidebar.js (parte 2)
- **Funcionalidades**:
  - Integrar lottie-web
  - Renderizar animaciones en canvas/SVG
  - Controles: play, pause, loop
  - Vista de JSON raw
  - Exportar/descargar

### Tarea 8: Agregar estilos y diseño
- **Archivos**: sidebar.css, popup.css
- **Funcionalidades**:
  - Diseño responsive
  - Dark mode / Light mode
  - Iconos y botones
  - Animaciones de UI
  - Accesibilidad (a11y)

### Tarea 9: Crear documentación
- **Archivo**: README.md
- **Contenido**:
  - Descripción del proyecto
  - Cómo instalar la extensión
  - Cómo usar la extensión
  - Capturas de pantalla
  - Troubleshooting
  - Licencia

## Detalles Técnicos Importantes

### Permisos Necesarios (manifest.json)
```json
{
  "permissions": [
    "storage",
    "sidePanel",
    "tabs",
    "activeTab"
  ],
  "host_permissions": [
    "<all_urls>"
  ]
}
```

### Validación de JSON Lottie
Un archivo JSON es válido como Lottie si contiene:
```javascript
function isLottieJSON(json) {
  return json.v &&           // versión
         json.fr &&          // frame rate
         json.ip != null &&  // in point
         json.op != null &&  // out point
         json.w &&           // width
         json.h &&           // height
         Array.isArray(json.layers); // layers array
}
```

### Estructura de archivo .lottie
Un archivo .lottie es un ZIP que contiene:
```
archivo.lottie (renombrado a .zip)
  ├── animations/
  │   └── animation.json    # ← Este es el que necesitamos
  ├── images/               # (opcional)
  └── manifest.json         # (opcional)
```

## Notas de Desarrollo

### Compatibilidad
- Chrome 88+
- Edge 88+
- Brave (basado en Chromium)
- Opera (basado en Chromium)

### Limitaciones Conocidas
- Side Panel API solo disponible en Chrome/Edge 114+
- Para versiones anteriores, usar popup expandido
- JSZip funciona con archivos hasta ~500MB en memoria

### Mejoras Futuras (Post-MVP)
- Exportar animación a GIF
- Editar propiedades básicas de la animación
- Búsqueda/filtrado de archivos
- Sincronización con cuenta (chrome.storage.sync)
- Soporte para Firefox (usar WebExtension Polyfill)

## Recursos Externos

### Documentación
- [Chrome Extensions Manifest V3](https://developer.chrome.com/docs/extensions/mv3/)
- [Side Panel API](https://developer.chrome.com/docs/extensions/reference/sidePanel/)
- [Lottie Files Spec](https://lottiefiles.github.io/lottie-docs/)

### Librerías
- [JSZip Documentation](https://stuk.github.io/jszip/)
- [Lottie-web GitHub](https://github.com/airbnb/lottie-web)

### Herramientas de Testing
- [Lottie Files](https://lottiefiles.com/) - ejemplos para probar
- Chrome DevTools - debugging de extensiones

## Control de Versiones

### v1.0.0 (MVP)
- Detección de archivos .lottie y .json
- Descarga y procesamiento básico
- Visualización en sidebar
- Reproducción de animaciones

### v1.1.0 (Futuro)
- Mejoras de UI/UX
- Filtros y búsqueda
- Exportación a otros formatos

### v2.0.0 (Futuro)
- Soporte Firefox
- Edición básica de animaciones
- Sincronización en la nube
