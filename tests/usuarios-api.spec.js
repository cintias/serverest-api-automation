// @ts-check
const { test, expect } = require('@playwright/test');
const {
  buildUser,
  enableRequestScreenshots,
  requestWithTiming,
  createUser,
  getUserById,
  safeDeleteUser,
  attachEvidence
} = require('./helpers/api-helpers');

test.describe('ServeRest API - Usuarios', () => {
  test.beforeEach(async ({ request }, testInfo) => {
    enableRequestScreenshots(request, testInfo);
  });

  test('USR-01 deve cadastrar usuario com dados validos', async ({ request }, testInfo) => {
    const user = buildUser('false');
    let userId;

    try {
      const created = await createUser(request, user);
      userId = created.id;

      const details = await getUserById(request, userId);
      expect(details.body.nome).toBe(user.nome);
      expect(details.body.email).toBe(user.email);
      expect(details.body.administrador).toBe(user.administrador);

      await attachEvidence(testInfo, 'usr01-cadastro-usuario', {
        endpoint: '/usuarios',
        status: 201,
        userId,
        tempoMs: details.durationMs
      });
    } finally {
      await safeDeleteUser(request, userId);
    }
  });

  test('USR-02 deve listar usuarios cadastrados', async ({ request }, testInfo) => {
    const user = buildUser('false');
    let userId;

    try {
      const created = await createUser(request, user);
      userId = created.id;

      const { response, durationMs, body } = await requestWithTiming(request, 'get', '/usuarios');
      expect(response.status()).toBe(200);
      expect(body).toEqual(expect.objectContaining({
        quantidade: expect.any(Number),
        usuarios: expect.any(Array)
      }));

      const listed = body.usuarios.find((item) => item._id === userId);
      expect(listed).toEqual(expect.objectContaining({
        _id: userId,
        nome: user.nome,
        email: user.email
      }));

      await attachEvidence(testInfo, 'usr02-listar-usuarios', {
        endpoint: '/usuarios',
        status: response.status(),
        tempoMs: durationMs,
        quantidade: body.quantidade
      });
    } finally {
      await safeDeleteUser(request, userId);
    }
  });

  test('USR-03 deve buscar usuario por id', async ({ request }, testInfo) => {
    const user = buildUser('false');
    let userId;

    try {
      const created = await createUser(request, user);
      userId = created.id;

      const { response, durationMs, body } = await getUserById(request, userId);
      expect(response.status()).toBe(200);
      expect(body.nome).toBe(user.nome);
      expect(body.email).toBe(user.email);
      expect(body.password).toBe(user.password);

      await attachEvidence(testInfo, 'usr03-buscar-usuario-id', {
        endpoint: `/usuarios/${userId}`,
        status: response.status(),
        tempoMs: durationMs,
        usuario: {
          nome: body.nome,
          email: body.email
        }
      });
    } finally {
      await safeDeleteUser(request, userId);
    }
  });

  test('USR-04 deve editar usuario por id', async ({ request }, testInfo) => {
    const originalUser = buildUser('false');
    const updatedUser = buildUser('false');
    let userId;

    try {
      const created = await createUser(request, originalUser);
      userId = created.id;

      const updateResult = await requestWithTiming(request, 'put', `/usuarios/${userId}`, {
        data: updatedUser
      });

      expect(updateResult.response.status()).toBe(200);
      expect(updateResult.body).toEqual(expect.objectContaining({
        message: expect.stringContaining('sucesso')
      }));

      const details = await getUserById(request, userId);
      expect(details.body.nome).toBe(updatedUser.nome);
      expect(details.body.email).toBe(updatedUser.email);
      expect(details.body.password).toBe(updatedUser.password);
      expect(details.body.administrador).toBe(updatedUser.administrador);

      await attachEvidence(testInfo, 'usr04-editar-usuario', {
        endpoint: `/usuarios/${userId}`,
        status: updateResult.response.status(),
        tempoMs: updateResult.durationMs,
        nomeAtualizado: details.body.nome,
        emailAtualizado: details.body.email
      });
    } finally {
      await safeDeleteUser(request, userId);
    }
  });

  test('USR-05 deve deletar usuario por id', async ({ request }, testInfo) => {
    const user = buildUser('false');
    let userId;

    const created = await createUser(request, user);
    userId = created.id;

    const deleteResult = await requestWithTiming(request, 'delete', `/usuarios/${userId}`);
    expect(deleteResult.response.status()).toBe(200);
    expect(deleteResult.body).toEqual(expect.objectContaining({
      message: expect.stringContaining('sucesso')
    }));

    const notFoundResult = await requestWithTiming(request, 'get', `/usuarios/${userId}`);
    expect(notFoundResult.response.status()).toBe(400);
    expect(notFoundResult.body).toEqual(expect.objectContaining({
      message: expect.stringContaining('não encontrado')
    }));

    await attachEvidence(testInfo, 'usr05-deletar-usuario', {
      endpoint: `/usuarios/${created.id}`,
      statusDelete: deleteResult.response.status(),
      tempoDeleteMs: deleteResult.durationMs,
      statusConsultaPosDelete: notFoundResult.response.status(),
      tempoConsultaMs: notFoundResult.durationMs
    });
  });

  test('USR-06 deve realizar login com credenciais validas', async ({ request }, testInfo) => {
    const credentials = {
      email: 'fulano@qa.com',
      password: 'teste'
    };

    const { response, durationMs, body } = await requestWithTiming(request, 'post', '/login', {
      data: credentials
    });

    expect(response.status()).toBe(200);
    expect(body).toEqual(expect.objectContaining({
      message: 'Login realizado com sucesso',
      authorization: expect.any(String)
    }));
    expect(body.authorization.length).toBeGreaterThan(10);

    await attachEvidence(testInfo, 'usr06-login-valido', {
      endpoint: '/login',
      status: response.status(),
      tempoMs: durationMs,
      email: credentials.email,
      tokenGerado: true
    });
  });
});
