# Encuesta de brechas tecnológicas · GERESA Cusco

Aplicación web (React + TypeScript + Vite) con un servidor local (Express) que guarda todo en archivos JSON.
No usa base de datos.

## Cómo ejecutarla

```bash
pnpm install
pnpm dev
```

| Dirección | Para qué sirve |
| --- | --- |
| `http://localhost:5173/` | Encuesta (se ingresa con el código IPRESS) |
| `http://localhost:5173/panel_admin` | Panel de administración (requiere usuario) |
| `http://localhost:5173/register` | Crear usuarios del panel |

El servidor (API) corre en el puerto 3001 y Vite lo usa como proxy en `/api`.

**Primer uso del panel:** entra a `/register` y crea el primer administrador. Mientras no exista ningún usuario, ese
registro es abierto; después solo puede crear cuentas quien ya inició sesión.

**Logo:** coloca la imagen en `public/images/logoGeresa.jpg`. Se usa en la encuesta, en el panel y en el PDF.

## Dependencias

```bash
pnpm add react-router-dom framer-motion lucide-react express exceljs pdfkit
pnpm add -D sass tsx concurrently @types/express @types/pdfkit
```

## Scripts (`package.json`)

```json
"dev": "concurrently -n web,api -c cyan,magenta \"vite\" \"tsx watch backend/index.ts\"",
"api": "tsx backend/index.ts"
```

## Estructura

```
├── index.html                 Página base (fuentes, idioma)
├── vite.config.ts             Vite: proxy de /api y exclusión de backend/ del recargado
├── tsconfig.node.json         TypeScript del backend y de Vite
├── .editorconfig              Indentación con tabulaciones
├── public/images/             logoGeresa.jpg (lo colocas tú)
│
├── backend/                   TODO lo del servidor
│   ├── index.ts               Arranque de Express (puerto 3001)
│   ├── routes.ts              API de la encuesta: /api/auth, /api/encuesta/:codigo y su PDF
│   ├── admin.ts               API del panel: /api/admin/*
│   ├── auth.ts                Contraseñas (scrypt), sesiones firmadas y freno de intentos
│   ├── storage.ts             Lectura y escritura atómica de los JSON
│   ├── seguimiento.ts         Cruza establecimientos con encuestas y calcula el avance
│   ├── excel.ts               Excel unificado y resumen por establecimiento (exceljs)
│   ├── pdf.ts                 PDF del resumen de la encuesta (pdfkit)
│   └── data/
│       ├── establecimientos.json   Lista maestra (se llena a mano)  ← tú la creas
│       ├── establecimientos.example.json   Ejemplo del formato
│       ├── encuestas/<codigo>.json  Una encuesta por establecimiento (automático)
│       ├── users.json               Usuarios del panel (automático)
│       └── .secret                  Clave para firmar sesiones (automático)
│
└── src/
    ├── main.tsx · App.tsx     Entrada y rutas
    ├── config.ts · types.ts   Constantes y tipos compartidos
    ├── survey/                Las preguntas
    │   ├── fields.ts          Atajos para escribir preguntas, listas de opciones y "Otros"
    │   ├── parte1.ts          Parte 1: cantidad actual
    │   ├── parte2.ts          Parte 2: cantidad faltante
    │   ├── index.ts           Orden de los bloques, partes y referencias "Actual: X"
    │   ├── totales.ts         Totales calculados
    │   ├── progreso.ts        Avance real de una encuesta
    │   └── comparacion.ts     Comparación Actual | Faltante por área
    ├── lib/                   validation · format · progress (línea inferior) · navigation · periodos
    │                          (fechas de reporte) · useNow · download · utils
    ├── api/client.ts          Llamadas al servidor
    ├── context/               Estado de la encuesta: context.ts · SurveyProvider.tsx · useSurvey.ts
    ├── components/            layout/ (barra, índice, progreso) · fields/ · summary/ · ReportingPeriod.tsx
    ├── pages/                 Bienvenida, ingreso, datos del establecimiento, bloques, transición, resumen
    ├── admin/                 Panel: ingreso, registro, seguimiento, detalle (context.ts · AdminProvider · useAdmin)
    └── styles/                main.scss importa app.scss (todos los estilos, por secciones)
```

## Datos

`backend/data/establecimientos.json` es una lista de objetos. Se agregan a mano; el sistema escribe `ESTADO` y
`ACTUALIZADO EN` solo.

```json
{
	"CODIGO IPRESS": 2420,
	"NOMBRE DEL ESTABLECIMIENTO": "ACCOCUNCA",
	"PROVINCIA": "ESPINAR",
	"DISTRITO": "ALTO PICHIGUA",
	"RED": "CANAS-CANCHIS-ESPINAR",
	"MICRORED": "YAURI",
	"CATEGORIA": "I-1"
}
```

Si empiezas de cero, copia `establecimientos.example.json` como `establecimientos.json`.

## Varias personas a la vez

- Cada guardado envía solo el bloque que se respondió y el servidor lo combina con lo ya guardado, así dos personas
  con el mismo código no se pisan entre bloques distintos.
- Los archivos se escriben en un temporal y luego se renombran, para que una lectura nunca vea un archivo a medias.
- Funciona con un solo proceso de Node. Haz copias de seguridad de `backend/data`.

## Limpiar datos de un establecimiento

En el panel, la tabla de seguimiento tiene una casilla a la izquierda de cada fila (y una para marcar todos los que se
muestran). Al marcar uno o más aparece el botón **Limpiar datos**, que pide confirmación y entonces:

- cambia `ESTADO` a `pendiente` y elimina `ACTUALIZADO EN` en `establecimientos.json`;
- elimina el archivo de respuestas, por ejemplo `backend/data/encuestas/00001111.json`.

El establecimiento no se borra de la lista. Si esa persona estaba respondiendo en ese momento, al guardar verá un
aviso de que la encuesta fue reiniciada y volverá a la pantalla de ingreso.

## Periodos de reporte

La página de inicio muestra la fecha de hoy y un contador. Los periodos son del 1 al 5 de enero, abril, julio y
octubre (hora de Lima) y se definen en `src/lib/periodos.ts`. Es solo informativo: no bloquea la encuesta.

## Editar las preguntas

Todo está en `src/survey/`. Cada bloque es un objeto con sus campos; los tipos son `number`, `text`, `toggle`
(Sí/No), `select`, `ip` y `mask`. Un campo puede ser calculado (`computed`), autocompletarse (`prefill`), permitir
"No aplica" (`allowNA`), exigir un valor mayor a 0 (`positive`) o mostrar lo respondido en otro bloque (`ref`).
`selectConOtros` crea una lista con el campo "Especifica cuál". Para repetir registros con el botón "+" (como los
servidores) se usa `repeat`.

## Notas

- `backend/data/.gitignore` evita subir a git los usuarios, la clave de sesiones y las encuestas.
- Cualquiera que conozca un código IPRESS puede abrir y editar la encuesta de ese establecimiento.
