// @ts-check
const { test, expect } = require('@playwright/test');
const {
  buildUser,
  buildProduct,
  enableRequestScreenshots,
  requestWithTiming,
  createUser,
  login,
  createProduct,
  getProductById,
  safeDeleteProduct,
  safeDeleteUser,
  attachEvidence
} = require('./helpers/api-helpers');

/**
 * @param {import('@playwright/test').APIRequestContext} request
 */
async function createAdminSession(request) {
  const admin = buildUser('true');
  const { id: adminId } = await createUser(request, admin);

  try {
    const adminToken = await login(request, admin);

    return { adminId, adminToken };
  } catch (error) {
    await safeDeleteUser(request, adminId);
    throw error;
  }
}

test.describe('ServeRest API - Produtos', () => {
  test.beforeEach(async ({ request }, testInfo) => {
    enableRequestScreenshots(request, testInfo);
  });

  test('PRD-01 deve cadastrar produto com dados validos', async ({ request }, testInfo) => {
    let adminId;
    let adminToken;
    let productId;

    try {
      ({ adminId, adminToken } = await createAdminSession(request));
      const product = buildProduct();
      productId = await createProduct(request, adminToken, product);

      const details = await getProductById(request, productId);
      expect(details.body.nome).toBe(product.nome);
      expect(details.body.preco).toBe(product.preco);
      expect(details.body.descricao).toBe(product.descricao);
      expect(details.body.quantidade).toBe(product.quantidade);

      await attachEvidence(testInfo, 'prd01-cadastro-produto', {
        endpoint: '/produtos',
        status: 201,
        productId,
        tempoMs: details.durationMs
      });
    } finally {
      await safeDeleteProduct(request, adminToken, productId);
      await safeDeleteUser(request, adminId);
    }
  });

  test('PRD-02 deve listar produtos cadastrados', async ({ request }, testInfo) => {
    let adminId;
    let adminToken;
    /** @type {string | undefined} */
    let productId;

    try {
      ({ adminId, adminToken } = await createAdminSession(request));
      productId = await createProduct(request, adminToken, buildProduct());

      const { response, durationMs, body } = await requestWithTiming(request, 'get', '/produtos');
      expect(response.status()).toBe(200);
      expect(body).toEqual(expect.objectContaining({
        quantidade: expect.any(Number),
        produtos: expect.any(Array)
      }));

      const produtos = /** @type {Array<{ _id: string, nome: string, preco: number, descricao: string, quantidade: number }>} */ (body.produtos);
      const listed = produtos.find((item) => item._id === productId);
      expect(listed).toEqual(expect.objectContaining({
        _id: productId,
        nome: expect.any(String),
        preco: expect.any(Number),
        descricao: expect.any(String),
        quantidade: expect.any(Number)
      }));

      await attachEvidence(testInfo, 'prd02-listar-produtos', {
        endpoint: '/produtos',
        status: response.status(),
        tempoMs: durationMs,
        quantidade: body.quantidade
      });
    } finally {
      await safeDeleteProduct(request, adminToken, productId);
      await safeDeleteUser(request, adminId);
    }
  });

  test('PRD-03 deve buscar produto por id', async ({ request }, testInfo) => {
    let adminId;
    let adminToken;
    let productId;

    try {
      ({ adminId, adminToken } = await createAdminSession(request));
      const product = buildProduct();
      productId = await createProduct(request, adminToken, product);

      const { response, durationMs, body } = await getProductById(request, productId);
      expect(response.status()).toBe(200);
      expect(body.nome).toBe(product.nome);
      expect(body.preco).toBe(product.preco);
      expect(body.descricao).toBe(product.descricao);
      expect(body.quantidade).toBe(product.quantidade);

      await attachEvidence(testInfo, 'prd03-buscar-produto-id', {
        endpoint: `/produtos/${productId}`,
        status: response.status(),
        tempoMs: durationMs,
        produto: {
          nome: body.nome,
          quantidade: body.quantidade
        }
      });
    } finally {
      await safeDeleteProduct(request, adminToken, productId);
      await safeDeleteUser(request, adminId);
    }
  });

  test('PRD-04 deve editar produto por id', async ({ request }, testInfo) => {
    let adminId;
    let adminToken;
    let productId;

    try {
      ({ adminId, adminToken } = await createAdminSession(request));
      productId = await createProduct(request, adminToken, buildProduct());

      const updatedProduct = buildProduct();
      updatedProduct.preco = 199;
      updatedProduct.quantidade = 40;

      const updateResult = await requestWithTiming(request, 'put', `/produtos/${productId}`, {
        headers: { Authorization: adminToken },
        data: updatedProduct
      });

      expect(updateResult.response.status()).toBe(200);
      expect(updateResult.body).toEqual(expect.objectContaining({
        message: expect.stringContaining('sucesso')
      }));

      const details = await getProductById(request, productId);
      expect(details.body.nome).toBe(updatedProduct.nome);
      expect(details.body.preco).toBe(updatedProduct.preco);
      expect(details.body.descricao).toBe(updatedProduct.descricao);
      expect(details.body.quantidade).toBe(updatedProduct.quantidade);

      await attachEvidence(testInfo, 'prd04-editar-produto', {
        endpoint: `/produtos/${productId}`,
        status: updateResult.response.status(),
        tempoMs: updateResult.durationMs,
        nomeAtualizado: details.body.nome,
        quantidadeAtualizada: details.body.quantidade
      });
    } finally {
      await safeDeleteProduct(request, adminToken, productId);
      await safeDeleteUser(request, adminId);
    }
  });

  test('PRD-05 deve deletar produto por id', async ({ request }, testInfo) => {
    let adminId;
    let adminToken;
    let productId;

    try {
      ({ adminId, adminToken } = await createAdminSession(request));
      productId = await createProduct(request, adminToken, buildProduct());

      const deleteResult = await requestWithTiming(request, 'delete', `/produtos/${productId}`, {
        headers: { Authorization: adminToken }
      });

      expect(deleteResult.response.status()).toBe(200);
      expect(deleteResult.body).toEqual(expect.objectContaining({
        message: expect.stringContaining('sucesso')
      }));

      const notFound = await requestWithTiming(request, 'get', `/produtos/${productId}`);
      expect(notFound.response.status()).toBe(400);
      expect(notFound.body).toEqual(expect.objectContaining({
        message: expect.stringContaining('não encontrado')
      }));

      await attachEvidence(testInfo, 'prd05-deletar-produto', {
        endpoint: `/produtos/${productId}`,
        statusDelete: deleteResult.response.status(),
        tempoDeleteMs: deleteResult.durationMs,
        statusConsultaPosDelete: notFound.response.status(),
        tempoConsultaMs: notFound.durationMs
      });
    } finally {
      await safeDeleteProduct(request, adminToken, productId);
      await safeDeleteUser(request, adminId);
    }
  });
});
