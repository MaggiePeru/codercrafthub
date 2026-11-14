const express = require('express');
const fs = require('fs/promises');
const path = require('path');

const router = express.Router();
const dataFile = path.join(__dirname, '..', 'data', 'courses.json');
const allowedStatuses = ["No iniciado", "En progreso", "Completado"];

// Leer los cursos desde el archivo JSON
async function readCourses() {
    try {
        const data = await fs.readFile(dataFile, 'utf-8');
        return JSON.parse(data);
    } catch (error) {
        return [];
    }
}

// Guardar los cursos en el archivo JSON
async function writeCourses(courses) {
    await fs.writeFile(dataFile, JSON.stringify(courses, null, 2), 'utf-8');
}

// Validar los datos recibidos
function validateCourseData(body) {
    const { name, description, targetCompletionDate, status } = body;
    if (!name || !description || !targetCompletionDate || !status) {
        return "Todos los campos son obligatorios";
    }
    if (!allowedStatuses.includes(status)) {
        return `El estado debe ser uno de: ${allowedStatuses.join(", ")}`;
    }
    if (Number.isNaN(Date.parse(targetCompletionDate))) {
        return "La fecha objetivo no es válida";
    }
    return null;
}

// GET /api/courses
router.get('/', async (req, res) => {
    try {
        const courses = await readCourses();
        res.json(courses);
    } catch (error) {
        res.status(500).json({ error: "No se pudieron obtener los cursos" });
    }
});
// GET /api/courses/stats - Obtener estadísticas de los cursos
router.get('/stats', async (req, res) => {
    try {
        const courses = await readCourses();
        const total = courses.length;
        
        const stats = {
            total_courses: total,
            by_status: {
                "No iniciado": courses.filter(c => c.status === "No iniciado").length,
                "En progreso": courses.filter(c => c.status === "En progreso").length,
                "Completado": courses.filter(c => c.status === "Completado").length
            }
        };

        res.json({ success: true, stats });
    } catch (error) {
        res.status(500).json({ error: "No se pudieron calcular las estadísticas" });
    }
});

// GET /api/courses/:id
router.get('/:id', async (req, res) => {
    try {
        const courses = await readCourses();
        const course = courses.find(course => course.id === req.params.id);
        if (!course) {
            return res.status(404).json({ error: "Curso no encontrado" });
        }
        res.json(course);
    } catch (error) {
        res.status(500).json({ error: "No se pudo obtener el curso" });
    }
});

// POST /api/courses
router.post('/', async (req, res) => {
    try {
        const validationError = validateCourseData(req.body);
        if (validationError) {
            return res.status(400).json({ error: validationError });
        }
        const courses = await readCourses();
        const newCourse = {
            id: Date.now().toString(),
            name: req.body.name,
            description: req.body.description,
            targetCompletionDate: req.body.targetCompletionDate,
            status: req.body.status
        };
        courses.push(newCourse);
        await writeCourses(courses);
        res.status(201).json(newCourse);
    } catch (error) {
        res.status(500).json({ error: "No se pudo crear el curso" });
    }
});

// PUT /api/courses/:id
router.put('/:id', async (req, res) => {
    try {
        const validationError = validateCourseData(req.body);
        if (validationError) {
            return res.status(400).json({ error: validationError });
        }
        const courses = await readCourses();
        const index = courses.findIndex(course => course.id === req.params.id);
        if (index === -1) {
            return res.status(404).json({ error: "Curso no encontrado" });
        }
        const updatedCourse = {
            id: req.params.id,
            name: req.body.name,
            description: req.body.description,
            targetCompletionDate: req.body.targetCompletionDate,
            status: req.body.status
        };
        courses[index] = updatedCourse;
        await writeCourses(courses);
        res.json(updatedCourse);
    } catch (error) {
        res.status(500).json({ error: "No se pudo actualizar el curso" });
    }
});

// PATCH /api/courses/:id/status
router.patch('/:id/status', async (req, res) => {
    try {
        const { status } = req.body;
        if (!allowedStatuses.includes(status)) {
            return res.status(400).json({ error: `El estado debe ser uno de: ${allowedStatuses.join(", ")}` });
        }
        const courses = await readCourses();
        const course = courses.find(course => course.id === req.params.id);
        if (!course) {
            return res.status(404).json({ error: "Curso no encontrado" });
        }
        course.status = status;
        await writeCourses(courses);
        res.json(course);
    } catch (error) {
        res.status(500).json({ error: "No se pudo actualizar el estado" });
    }
});

// DELETE /api/courses/:id
router.delete('/:id', async (req, res) => {
    try {
        const courses = await readCourses();
        const filteredCourses = courses.filter(course => course.id !== req.params.id);
        if (filteredCourses.length === courses.length) {
            return res.status(404).json({ error: "Curso no encontrado" });
        }
        await writeCourses(filteredCourses);
        res.status(204).send();
    } catch (error) {
        res.status(500).json({ error: "No se pudo eliminar el curso" });
    }
});

module.exports = router;