const os = require('os');
const path = require('path');
const fs = require('fs');
const request = require('supertest');

// Cada ejecución usa un archivo temporal: las pruebas nunca tocan data/courses.json
const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'codecrafthub-'));
process.env.DATA_FILE = path.join(tmpDir, 'courses.json');

const app = require('../app');

const curso = {
    name: 'Docker básico',
    description: 'Imágenes y contenedores',
    targetCompletionDate: '2027-03-01',
    status: 'No iniciado'
};

beforeEach(() => {
    fs.writeFileSync(process.env.DATA_FILE, '[]');
});

afterAll(() => {
    fs.rmSync(tmpDir, { recursive: true, force: true });
});

describe('GET /', () => {
    it('responde con el mensaje de bienvenida', async () => {
        const res = await request(app).get('/');
        expect(res.status).toBe(200);
        expect(res.body.message).toMatch(/CodeCraftHub/);
    });
});

describe('POST /api/courses', () => {
    it('crea un curso con id único y responde 201', async () => {
        const res = await request(app).post('/api/courses').send(curso);
        expect(res.status).toBe(201);
        expect(res.body).toMatchObject(curso);
        expect(typeof res.body.id).toBe('string');
    });

    it('rechaza datos incompletos con 400', async () => {
        const res = await request(app).post('/api/courses').send({ name: 'Solo nombre' });
        expect(res.status).toBe(400);
        expect(res.body.error).toMatch(/obligatorios/);
    });

    it('rechaza un estado que no existe', async () => {
        const res = await request(app).post('/api/courses').send({ ...curso, status: 'Pausado' });
        expect(res.status).toBe(400);
    });

    it('rechaza una fecha inválida', async () => {
        const res = await request(app).post('/api/courses').send({ ...curso, targetCompletionDate: 'mañana' });
        expect(res.status).toBe(400);
    });

    it('rechaza un JSON mal formado con 400', async () => {
        const res = await request(app)
            .post('/api/courses')
            .set('Content-Type', 'application/json')
            .send('{ esto no es json');
        expect(res.status).toBe(400);
    });

    it('no repite ids aunque se creen varios cursos a la vez', async () => {
        const respuestas = await Promise.all(
            Array.from({ length: 10 }, () => request(app).post('/api/courses').send(curso))
        );
        const ids = new Set(respuestas.map(r => r.body.id));
        expect(ids.size).toBe(10);
        const lista = await request(app).get('/api/courses');
        expect(lista.body).toHaveLength(10);
    });
});

describe('GET /api/courses', () => {
    it('lista los cursos y busca por id', async () => {
        const creado = (await request(app).post('/api/courses').send(curso)).body;
        const lista = await request(app).get('/api/courses');
        expect(lista.body).toHaveLength(1);
        const uno = await request(app).get(`/api/courses/${creado.id}`);
        expect(uno.status).toBe(200);
        expect(uno.body.name).toBe(curso.name);
    });

    it('responde 404 si el curso no existe', async () => {
        const res = await request(app).get('/api/courses/no-existe');
        expect(res.status).toBe(404);
    });
});

describe('PUT, PATCH y DELETE', () => {
    it('actualiza un curso completo', async () => {
        const creado = (await request(app).post('/api/courses').send(curso)).body;
        const res = await request(app)
            .put(`/api/courses/${creado.id}`)
            .send({ ...curso, name: 'Docker intermedio', status: 'En progreso' });
        expect(res.status).toBe(200);
        expect(res.body).toMatchObject({ id: creado.id, name: 'Docker intermedio', status: 'En progreso' });
    });

    it('cambia solo el estado con PATCH', async () => {
        const creado = (await request(app).post('/api/courses').send(curso)).body;
        const res = await request(app).patch(`/api/courses/${creado.id}/status`).send({ status: 'Completado' });
        expect(res.status).toBe(200);
        expect(res.body.status).toBe('Completado');
        expect(res.body.name).toBe(curso.name);
    });

    it('rechaza un estado inválido en PATCH', async () => {
        const creado = (await request(app).post('/api/courses').send(curso)).body;
        const res = await request(app).patch(`/api/courses/${creado.id}/status`).send({ status: 'Hecho' });
        expect(res.status).toBe(400);
    });

    it('elimina un curso y luego responde 404', async () => {
        const creado = (await request(app).post('/api/courses').send(curso)).body;
        const borrado = await request(app).delete(`/api/courses/${creado.id}`);
        expect(borrado.status).toBe(204);
        const otraVez = await request(app).delete(`/api/courses/${creado.id}`);
        expect(otraVez.status).toBe(404);
    });
});

describe('GET /api/courses/stats', () => {
    it('cuenta los cursos por estado', async () => {
        await request(app).post('/api/courses').send(curso);
        await request(app).post('/api/courses').send({ ...curso, status: 'Completado' });
        await request(app).post('/api/courses').send({ ...curso, status: 'Completado' });
        const res = await request(app).get('/api/courses/stats');
        expect(res.status).toBe(200);
        expect(res.body).toEqual({
            total_courses: 3,
            by_status: { 'No iniciado': 1, 'En progreso': 0, 'Completado': 2 }
        });
    });
});

describe('Archivo de datos dañado', () => {
    it('responde 500 y no borra los datos', async () => {
        const silencio = jest.spyOn(console, 'error').mockImplementation(() => {});
        fs.writeFileSync(process.env.DATA_FILE, '{ dañado');
        const res = await request(app).get('/api/courses');
        silencio.mockRestore();
        expect(res.status).toBe(500);
        expect(fs.readFileSync(process.env.DATA_FILE, 'utf-8')).toBe('{ dañado');
    });
});
