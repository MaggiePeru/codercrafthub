const express = require('express');
const fs = require('fs/promises');
const path = require('path');
const { randomUUID } = require('crypto');

const router = express.Router();

// El archivo de datos se puede cambiar con DATA_FILE (así las pruebas no tocan los datos reales)
const dataFile = process.env.DATA_FILE || path.join(__dirname, '..', 'data', 'courses.json');
const allowedStatuses = ['No iniciado', 'En progreso', 'Completado'];

// Cola de operaciones: evita que dos peticiones a la vez lean el archivo
// y se pisen al guardar (leer → modificar → guardar debe ocurrir de una en una).
let queue = Promise.resolve();
function enCola(operacion) {
    const resultado = queue.then(operacion);
    queue = resultado.catch(() => {});
    return resultado;
}

// Lee los cursos. Si el archivo no existe aún, empieza con una lista vacía.
// Si existe pero está dañado, lanza un error en lugar de devolver [] (que borraría todo al guardar).
async function readCourses() {
    let data;
    try {
        data = await fs.readFile(dataFile, 'utf-8');
    } catch (error) {
        if (error.code === 'ENOENT') return [];
        throw error;
    }
    try {
        return JSON.parse(data);
    } catch {
        throw new Error('El archivo de datos está dañado');
    }
}

async function writeCourses(courses) {
    await fs.mkdir(path.dirname(dataFile), { recursive: true });
    await fs.writeFile(dataFile, JSON.stringify(courses, null, 2), 'utf-8');
}

function isText(value) {
    return typeof value === 'string' && value.trim() !== '';
}

// Devuelve un mensaje de error si los datos no son válidos, o null si todo está bien
function validateCourseData(body = {}) {
    const { name, description, targetCompletionDate, status } = body;
    if (!isText(name) || !isText(description) || !isText(targetCompletionDate) || !isText(status)) {
        return 'Todos los campos son obligatorios: name, description, targetCompletionDate y status';
    }
    if (!allowedStatuses.includes(status)) {
        return `El estado debe ser uno de: ${allowedStatuses.join(', ')}`;
    }
    if (Number.isNaN(Date.parse(targetCompletionDate))) {
        return 'La fecha objetivo no es válida (usa el formato AAAA-MM-DD)';
    }
    return null;
}

function buildCourse(id, body) {
    return {
        id,
        name: body.name.trim(),
        description: body.description.trim(),
        targetCompletionDate: body.targetCompletionDate,
        status: body.status
    };
}

// GET /api/courses
router.get('/', async (req, res, next) => {
    try {
        res.json(await readCourses());
    } catch (error) {
        next(error);
    }
});

// GET /api/courses/stats → total de cursos y cuántos hay por estado.
// Va antes de /:id para que "stats" no se tome como un id.
router.get('/stats', async (req, res, next) => {
    try {
        const courses = await readCourses();
        const by_status = Object.fromEntries(allowedStatuses.map(s => [s, 0]));
        courses.forEach(c => { if (c.status in by_status) by_status[c.status] += 1; });
        res.json({ total_courses: courses.length, by_status });
    } catch (error) {
        next(error);
    }
});

// GET /api/courses/:id
router.get('/:id', async (req, res, next) => {
    try {
        const courses = await readCourses();
        const course = courses.find(c => c.id === req.params.id);
        if (!course) return res.status(404).json({ error: 'Curso no encontrado' });
        res.json(course);
    } catch (error) {
        next(error);
    }
});

// POST /api/courses
router.post('/', async (req, res, next) => {
    try {
        const validationError = validateCourseData(req.body);
        if (validationError) return res.status(400).json({ error: validationError });

        const newCourse = await enCola(async () => {
            const courses = await readCourses();
            const course = buildCourse(randomUUID(), req.body);
            courses.push(course);
            await writeCourses(courses);
            return course;
        });
        res.status(201).json(newCourse);
    } catch (error) {
        next(error);
    }
});

// PUT /api/courses/:id
router.put('/:id', async (req, res, next) => {
    try {
        const validationError = validateCourseData(req.body);
        if (validationError) return res.status(400).json({ error: validationError });

        const updated = await enCola(async () => {
            const courses = await readCourses();
            const index = courses.findIndex(c => c.id === req.params.id);
            if (index === -1) return null;
            courses[index] = buildCourse(req.params.id, req.body);
            await writeCourses(courses);
            return courses[index];
        });
        if (!updated) return res.status(404).json({ error: 'Curso no encontrado' });
        res.json(updated);
    } catch (error) {
        next(error);
    }
});

// PATCH /api/courses/:id/status → cambia solo el estado
router.patch('/:id/status', async (req, res, next) => {
    try {
        const status = req.body && req.body.status;
        if (!allowedStatuses.includes(status)) {
            return res.status(400).json({ error: `El estado debe ser uno de: ${allowedStatuses.join(', ')}` });
        }
        const updated = await enCola(async () => {
            const courses = await readCourses();
            const course = courses.find(c => c.id === req.params.id);
            if (!course) return null;
            course.status = status;
            await writeCourses(courses);
            return course;
        });
        if (!updated) return res.status(404).json({ error: 'Curso no encontrado' });
        res.json(updated);
    } catch (error) {
        next(error);
    }
});

// DELETE /api/courses/:id
router.delete('/:id', async (req, res, next) => {
    try {
        const eliminado = await enCola(async () => {
            const courses = await readCourses();
            const restantes = courses.filter(c => c.id !== req.params.id);
            if (restantes.length === courses.length) return false;
            await writeCourses(restantes);
            return true;
        });
        if (!eliminado) return res.status(404).json({ error: 'Curso no encontrado' });
        res.status(204).send();
    } catch (error) {
        next(error);
    }
});

module.exports = router;
