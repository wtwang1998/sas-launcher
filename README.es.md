<div align="center">

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/design/logo/svg/sas-launcher-horizontal-reverse.svg">
  <img src="docs/design/logo/svg/sas-launcher-horizontal.svg" alt="SAS Launcher" width="380">
</picture>

Ejecutar varios proyectos SAS 9.4 en paralelo en la misma máquina, cada uno con su propio entorno de sesión.

![Plataforma](https://img.shields.io/badge/platform-Windows%2010%20%7C%2011%20x64-0078D4)
![Última versión](https://img.shields.io/github/v/release/wtwang1998/sas-launcher?include_prereleases)
![Descargas](https://img.shields.io/github/downloads/wtwang1998/sas-launcher/total)
![Licencia](https://img.shields.io/badge/license-GPL--3.0--or--later-blue)
[![CI](https://github.com/wtwang1998/sas-launcher/actions/workflows/ci.yml/badge.svg)](https://github.com/wtwang1998/sas-launcher/actions/workflows/ci.yml)

[English](./README.md) | [简体中文](./README.zh-CN.md) | [繁體中文](./README.zh-Hant.md) | [日本語](./README.ja.md) | [한국어](./README.ko.md) | [Deutsch](./README.de.md) | [Français](./README.fr.md) | **Español**

</div>

## Qué es

Un lanzador de SAS 9.4 para Windows. Cada proyecto conserva su propia configuración, y cada ejecución recibe un directorio `SASUSER` privado y con permiso de escritura que se elimina al terminar la sesión. Varios proyectos se ejecutan a la vez y generan sus tablas sin tocar la configuración de los demás.

![Página de proyectos: tres proyectos y sus etiquetas de configuración](docs/images/es/overview-projects.png)

## Por qué

SAS puede abrir varias ventanas a la vez. El problema no es abrirlas, sino que todas comparten la misma carpeta de preferencias del usuario (`SASUSER`): fuentes, colores, estado de las ventanas y la biblioteca de plantillas predeterminada de `PROC TEMPLATE` viven en esa única carpeta, y SAS exige acceso exclusivo para actualizarla (la [opción de sistema RSASUSER](https://support.sas.com/documentation/cdl/en/hostwin/69955/HTML/default/n0npwfu9o7rvtun1f8f4ztpug83z.htm)).

La segunda ventana recurre entonces a una copia en la biblioteca Work, todo luce como de fábrica y los cambios se pierden al salir:

> `NOTE: No se puede abrir SASUSER.PROFILE. Se abrirá WORK.PROFILE.`

Con las tablas es más directo: la plantilla ODS RTF propia del proyecto no puede escribirse en esa carpeta, `PROC TEMPLATE` falla en el acto y después solo queda el estilo predeterminado: esa ventana ejecuta programas, pero no produce la tabla que necesita. La opción oficial `ODS PATH` resuelve las plantillas, no las preferencias; «un acceso directo por proyecto» funciona, pero con muchos proyectos acaba siendo un montón de iconos.

## Instalación

Windows 10 u 11 (x64), SAS Foundation 9.4 instalado y con licencia en la máquina (probado con TS1M7), y el runtime de WebView2. SAS Launcher solo lo inicia; no incluye SAS ni lo licencia. Windows 11 incluye el runtime, en Windows 10 puede hacer falta el Evergreen Runtime, y las barras de desplazamiento superpuestas nativas requieren la versión 125 (las anteriores vuelven a las clásicas).
1. Descargar el instalador más reciente desde [Releases](https://github.com/wtwang1998/sas-launcher/releases).
2. El instalador solo instala para el usuario actual, en `%LOCALAPPDATA%\\SAS Launcher`, y no necesita permisos de administrador.
3. La actualización y la desinstalación usan esa misma carpeta.

> [!NOTE]
> El instalador no está firmado, por lo que Windows SmartScreen mostrará «Windows ha protegido tu PC». Es lo normal en una compilación sin firmar: elegir **Más información** → **Ejecutar de todas formas**. Descargar solo desde la página Releases de este repositorio.

Los proyectos, las configuraciones y los diagnósticos se guardan en `%LOCALAPPDATA%\\com.saslauncher.desktop`, sin relación con dónde esté instalado el programa. La desinstalación solo borra los archivos del programa y conserva los datos; para empezar de cero, borrar esa carpeta a mano.

## Funciones

**Una configuración por proyecto.** Seguir la configuración predeterminada de la instalación, elegir una configuración NLS de fábrica (`zh`, `u8`, `en`…, una por cada `nls\<code>\sasv9.cfg`, normalmente más de veinte), o derivar de cualquiera de ellas una configuración de usuario. Una configuración de usuario es un `sasv9.cfg` fino de tres líneas (`-CONFIG` apunta al archivo de fábrica, más codificación y configuración regional) que puede llevar los cuatro archivos de ajustes de SAS que guardó. El contenido del archivo de fábrica no se copia, así que una actualización de SAS se hereda de forma automática en lugar de repasarse archivo por archivo. La codificación y la configuración regional se cambian en el formulario, o abriendo una sesión SAS dedicada cuyo catálogo se guarda al salir.

![Página de configuraciones: una configuración de usuario derivada de `es`, sobre las de fábrica](docs/images/es/overview-configurations.png)

**Un entorno por ventana.** Cada arranque tiene su propia carpeta `-SASUSER` independiente y escribible. De forma predeterminada el proyecto se lleva los ajustes de interfaz y de entorno (disposición de ventanas, teclas de función, menús, opciones del Explorador, asignaciones de bibliotecas) y recupera los cambios al salir, sea cual sea el código de salida; las plantillas ODS siguen marcándose a mano. Los proyectos habituales se lanzan de una vez y los que ya están en marcha se omiten.

**Código de arranque por proyecto.** Un proyecto puede indicar su propio archivo autoexec, que SAS ejecuta en cada arranque antes de aceptar cualquier entrada. El archivo se añade a la cadena autoexec del sitio, si falta se rechaza el arranque, y un script puede leer `&SASLAUNCHER_STARTUP_FILE` en lugar de adivinar su ruta. «Migrar archivo de arranque» reescribe un script que se apoya en `%sysget(SAS_EXECFILEPATH)`. Detalles: [el archivo de inicio del proyecto](docs/startup-script.md).

**Diagnóstico.** Cada registro conserva la cadena de resolución (cfg fino → cfg de fábrica → codificación, configuración regional y `SASUSER` realmente aplicados), los argumentos de arranque reales, la fase que falló y el código de salida. El registro de SAS se captura con `-ALTLOG` como copia, la ventana Log sigue disponible; por defecto se conservan los últimos 20 registros y en los ajustes se puede cambiar el número de registros y el límite de espacio.

![Página de diagnóstico de sesión: primero las sesiones en marcha, después las terminadas con la fase alcanzada](docs/images/es/overview-diagnostics.png)

## Ajustes

Los ajustes se aplican al instante, sin botón de guardar.

| Ajuste | Efecto |
| --- | --- |
| **Tema** | seguir al sistema o forzar oscuro/claro. Cada color es un par `light-dark()`, y la barra de título, las listas nativas y las barras de desplazamiento lo acompañan; hace falta un runtime de WebView2 reciente. |
| **Paleta** | ocho variantes: verde azulado, índigo, violeta, rubí, ámbar, grafito, papel, alto contraste. La paleta cambia el color de acento y el papel sobre el que se apoya; los colores de estado (ok, aviso, error, info) conservan su significado en todas. |
| **Idioma de la aplicación** | 简体中文, 繁體中文, English, 日本語, 한국어, Deutsch, Français, Español o seguir al sistema. El instalador tiene por su cuenta 23 idiomas de interfaz y recuerda la elección. |
| **Ruta del programa SAS** | muestra el `sas.exe` detectado; se puede escribir a mano, examinar, o usar «Detección automática» para abandonar la ruta manual y volver a buscar. |
| **Iniciar automáticamente al iniciar sesión** | escribe en `HKCU\\Software\\Microsoft\\Windows\\CurrentVersion\\Run` del usuario actual; una ruta con espacios arranca correctamente. |
| **Minimizar a la bandeja del sistema al iniciar** | solo el arranque automático de la sesión inicia en silencio; la fila aparece al activar «Iniciar automáticamente al iniciar sesión», su valor se conserva al desactivarlo y vuelve a aplicarse al reactivarlo. |
| **Minimizar a la bandeja del sistema al cerrar** | activado de forma predeterminada: cerrar la ventana solo la oculta (el icono ofrece «Mostrar ventana» y «Salir»). Desactivado, cerrar sale de la aplicación, aunque pregunta antes si hay sesiones SAS en marcha; al volver a iniciar el programa, la ventana oculta regresa. |
| **Registros de sesión** | Los **límites de retención** conservan por defecto en una instalación nueva los 20 registros terminados más recientes y 256 MB; una instalación actualizada desde una versión anterior mantiene el límite de 20 registros sin límite de espacio hasta que se elija uno. Si ambos están definidos, se aplica el que se alcance primero y se eliminan antes los más antiguos. **Espacio usado** muestra el reparto entre registros de sesión, carpetas SASUSER y archivos de manifiesto e inicio, y permite borrar los registros terminados tras confirmarlo. |

![Página de ajustes: tema, paleta e idioma sobre la ruta de SAS y los interruptores de ventana](docs/images/es/overview-settings.png)

## Limitaciones conocidas

- La fuente, los colores y las teclas del **editor mejorado** de SAS se guardan en el registro de Windows (`HKCU`). SAS no ofrece una opción para cambiarlos de sitio, así que esa parte no se puede aislar ni guardar por configuración. Es una limitación de SAS, no una función que falte.
- Los datos anteriores a 0.2 no se migran: la carpeta antigua se archiva como `_old-<fecha>` dentro de la carpeta de datos de la aplicación, que empieza de cero.

## Compilar desde el código fuente

Hacen falta la cadena de herramientas Rust MSVC (edition 2024), Visual Studio C++ Build Tools, Node.js y el runtime de WebView2. El repositorio fija Rust 1.99.1 con `rust-toolchain.toml` y Node 24.22.3 con `.nvmrc`; `rustup` y `nvm` los eligen solos.

```powershell
winget install --id Rustlang.Rustup
winget install --id Microsoft.VisualStudio.2022.BuildTools --override "--wait --passive --add Microsoft.VisualStudio.Workload.VCTools --includeRecommended"

git clone https://github.com/wtwang1998/sas-launcher.git
cd sas-launcher
npm ci
npm run tauri dev
```

La primera compilación de las dependencias de Rust tarda unos 3 a 10 minutos. Los cambios en `src/**` usan recarga en caliente; los de `src-tauri/**` recompilan y reinician la ventana.

| Comando | Para qué |
| --- | --- |
| `npm run check` | todas las comprobaciones: formato, lint, clippy, tipos y las dos suites de pruebas (unos 12 segundos) |
| `npm run test` / `npm run test:rust` | frontend (vitest) / backend (cargo test) |
| `npm run build` | comprobación de tipos y luego compilación del frontend |
| `npm run tauri build` | compila la aplicación y genera el instalador NSIS en `src-tauri/target/release/bundle/nsis/` |

¿Desarrollar con un agente de IA? Leer primero [AGENTS.md](AGENTS.md): describe las invariantes que las pruebas no cubren.

## Integración continua

Cada pull request y cada push a `main` ejecuta en `windows-latest` las mismas comprobaciones que en local, en tres trabajos paralelos: `web` (formato, lint, tipos, pruebas del frontend, compilación), `rust` (cargo fmt, clippy, pruebas del backend y coherencia de `Cargo.lock` con el manifiesto) y `commitlint`.

Publicar una etiqueta `v<version>` lanza la publicación: si la etiqueta no coincide con las tres versiones de `package.json`, `src-tauri/Cargo.toml` y `src-tauri/tauri.conf.json`, se rechaza la compilación; si coincide, se genera un instalador sin firmar en un borrador de release a la espera de revisión humana.

Se agradecen las contribuciones: ver [CONTRIBUTING.md](CONTRIBUTING.md).

## Licencia

Publicado bajo [GPL-3.0-or-later](LICENSE).
