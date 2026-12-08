const express = require('express');
const coursesRouter = require('./routes/courses');

const app = express();

// Permite recibir JSON en el cuerpo de las peticiones
app.use(express.json());

// Ruta de bienvenida
app.get('/', (req, res) => {
    res.json({ message: 'Bienvenido a CodeCraftHub API' });
});

// Rutas de cursos
app.use('/api/courses', coursesRouter);

// Ruta inexistente
app.use((req, res) => {
    res.status(404).json({ error: 'Ruta no encontrada' });
});

// Manejo central de errores: un solo lugar para responder los fallos
app.use((error, req, res, next) => {
    if (error.type === 'entity.parse.failed') {
        return res.status(400).json({ error: 'El cuerpo de la petición no es un JSON válido' });
    }
    console.error(error);
    res.status(500).json({ error: 'Error interno del servidor' });
});

module.exports = app;
