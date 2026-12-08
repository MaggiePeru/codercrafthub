# CodeCraftHub

[![Pruebas](https://github.com/MaggiePeru/codercrafthub/actions/workflows/ci.yml/badge.svg)](https://github.com/MaggiePeru/codercrafthub/actions/workflows/ci.yml)
![Node.js](https://img.shields.io/badge/Node.js-20%2B-339933?logo=node.js&logoColor=white)
![Express](https://img.shields.io/badge/Express-4-000000?logo=express&logoColor=white)

**API REST para llevar el seguimiento de tus objetivos de aprendizaje.** Guarda los cursos que quieres estudiar, su fecha
meta y su estado (*No iniciado*, *En progreso*, *Completado*), y te dice cuántos llevas en cada estado.

Hecha con **Node.js y Express**. Guarda los datos en un archivo JSON, así que no necesitas instalar ninguna base de datos.

> *English summary:* a small REST API (Node.js + Express) to track personal learning goals. Full CRUD, input validation,
> centralized error handling, a stats endpoint and automated tests (Jest + Supertest) running in GitHub Actions.

## Qué demuestra este proyecto

- Diseño de una **API RESTful**: rutas claras, códigos HTTP correctos (200, 201, 204, 400, 404, 500).
- **Validación** de los datos recibidos y mensajes de error entendibles.
- **Manejo central de errores**, incluido el JSON mal formado.
- **Pruebas automáticas** (15) con Jest y Supertest, que usan un archivo temporal y nunca tocan tus datos.
- **Integración continua** con GitHub Actions (Node 20 y 22).
- Cuidado con los datos: ids únicos con UUID, escrituras en cola para que dos peticiones a la vez no se pisen,
  y el archivo dañado nunca se sobrescribe en silencio.

## Cómo ejecutarlo

Necesitas [Node.js](https://nodejs.org) 18 o más nuevo.

```bash
git clone https://github.com/MaggiePeru/codercrafthub.git
cd codercrafthub
npm install
npm start
```

El servidor queda en `http://localhost:3000`. Para usar otro puerto: `PORT=4000 npm start`.

Para correr las pruebas: `npm test`

## Endpoints

| Método | Ruta | Qué hace |
|---|---|---|
| `GET` | `/api/courses` | Lista todos los cursos |
| `GET` | `/api/courses/stats` | Total de cursos y cuántos hay por estado |
| `GET` | `/api/courses/:id` | Muestra un curso |
| `POST` | `/api/courses` | Crea un curso |
| `PUT` | `/api/courses/:id` | Reemplaza los datos de un curso |
| `PATCH` | `/api/courses/:id/status` | Cambia solo el estado |
| `DELETE` | `/api/courses/:id` | Elimina un curso |

Un curso tiene este formato. El `id` lo genera el servidor:

```json
{
  "id": "6f1d6f0e-3b0a-4d57-9a53-0a6f2a1b0c01",
  "name": "Fundamentos de Python",
  "description": "Variables, funciones, listas y diccionarios",
  "targetCompletionDate": "2026-12-31",
  "status": "En progreso"
}
```

### Ejemplos

```bash
# Crear un curso
curl -X POST http://localhost:3000/api/courses \
  -H "Content-Type: application/json" \
  -d '{"name":"Docker básico","description":"Imágenes y contenedores","targetCompletionDate":"2027-03-01","status":"No iniciado"}'

# Cambiar su estado (reemplaza ID por el que te devolvió el servidor)
curl -X PATCH http://localhost:3000/api/courses/ID/status \
  -H "Content-Type: application/json" \
  -d '{"status":"Completado"}'

# Ver las estadísticas
curl http://localhost:3000/api/courses/stats
# {"total_courses":3,"by_status":{"No iniciado":1,"En progreso":0,"Completado":2}}
```

Si falta un dato o es inválido, responde `400` con un mensaje claro:

```json
{ "error": "El estado debe ser uno de: No iniciado, En progreso, Completado" }
```

## Estructura

```
codercrafthub/
├── app.js               Aplicación Express (rutas y manejo de errores)
├── server.js            Arranca el servidor
├── routes/courses.js    Rutas, validación y lectura/escritura del archivo
├── data/courses.json    Datos de ejemplo
├── tests/               Pruebas con Jest y Supertest
└── .github/workflows/   Pruebas automáticas en cada cambio
```

## Qué aprendí

- Separar la aplicación (`app.js`) del arranque (`server.js`) para poder probarla sin abrir un puerto.
- Que leer, modificar y guardar un archivo desde varias peticiones a la vez puede perder datos, y cómo evitarlo con una cola.
- Escribir pruebas que cubren también los casos de error, no solo el camino feliz.

## Próximos pasos

- Cambiar el archivo JSON por una base de datos (PostgreSQL o MongoDB).
- Agregar usuarios y autenticación con JWT para que cada persona tenga sus propios cursos.
- Filtrar cursos por estado y paginar los resultados.

## Licencia

[MIT](LICENSE). Hecho por [MaggiePeru](https://github.com/MaggiePeru).
