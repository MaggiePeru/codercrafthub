const express = require('express');
const coursesRouter = require('./routes/courses');

const app = express();
const PORT = 3000;

// Permite recibir JSON en el cuerpo de las peticiones
app.use(express.json());

// Ruta de bienvenida
app.get('/', (req, res) => {
    res.json({ message: "Bienvenido a CodeCraftHub API" });
});

// Rutas de cursos
app.use('/api/courses', coursesRouter);

// Middleware para rutas inexistentes
app.use((req, res) => {
    res.status(404).json({ error: "Ruta no encontrada" });
});

app.listen(PORT, () => {
    console.log(`Servidor ejecutándose en http://localhost:${PORT}`);
});