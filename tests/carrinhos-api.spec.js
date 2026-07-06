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
  getCartById,
  safeCancelCart,
  safeDeleteProduct,
  safeDeleteUser,
  attachEvidence
} = require('./helpers/api-helpers');

/**
 * @param {import('@playwright/test').APIRequestContext} request
 */
async function setupCartContext(request) {
  const admin = buildUser('true');
  const customer = buildUser('false');

  let adminId;
  let adminToken;
  let customerId;
  let customerToken;
  let productId;

  try {
    ({ id: adminId } = await createUser(request, admin));
    adminToken = await login(request, admin);

    const productPayload = buildProduct();
    productPayload.quantidade = 10;
    productId = await createProduct(request, adminToken, productPayload);

    ({ id: customerId } = await createUser(request, customer));
    customerToken = await login(request, customer);

    return {
      adminId,
      adminToken,
      customerId,
      customerToken,
      productId
    };
  } catch (error) {
    await safeCancelCart(request, customerToken);
    await safeDeleteProduct(request, adminToken, productId);
    await safeDeleteUser(request, customerId);
    await safeDeleteUser(request, adminId);
    throw error;
  }
}

/**
 * @param {import('@playwright/test').APIRequestContext} request
 * @param {string} customerToken
 * @param {string} productId
 * @param {number} quantidade
 */
async function createCart(request, customerToken, productId, quantidade = 1) {
  const result = await requestWithTiming(request, 'post', '/carrinhos', {
    headers: { Authorization: customerToken },
    data: {
      produtos: [
        {
          idProduto: productId,
          quantidade
        }
      ]
    }
  });

  expect(result.response.status()).toBe(201);
  expect(result.body).toEqual(expect.objectContaining({
    message: 'Cadastro realizado com sucesso',
    _id: expect.any(String)
  }));

  return result.body._id;
}

/**
 * @param {import('@playwright/test').APIRequestContext} request
 * @param {string} cartId
 * @param {number} maxAttempts
 */
async function waitForCartToBeUnavailable(request, cartId, maxAttempts = 5) {
  for (let attempt = 1; attempt <= maxAttempts; attempt += 1) {
    const checkResult = await requestWithTiming(request, 'get', `/carrinhos/${cartId}`);

    if (checkResult.response.status() === 400) {
      return;
    }
  }

  throw new Error(`Carrinho ${cartId} ainda disponivel apos cancelamento`);
}

test.describe('ServeRest API - Carrinhos', () => {
  test.beforeEach(async ({ request }, testInfo) => {
    enableRequestScreenshots(request, testInfo);
  });

  test('CAR-01 deve cadastrar carrinho com dados validos', async ({ request }, testInfo) => {
    let ctx;

    try {
      ctx = await setupCartContext(request);
      const cartId = await createCart(request, ctx.customerToken, ctx.productId, 1);

      const cartDetails = await getCartById(request, cartId);
      expect(cartDetails.body.idUsuario).toBe(ctx.customerId);
      expect(cartDetails.body.produtos[0]).toEqual(expect.objectContaining({
        idProduto: expect.any(String),
        precoUnitario: expect.any(Number),
        quantidade: expect.any(Number)
      }));

      await attachEvidence(testInfo, 'car01-cadastro-carrinho', {
        endpoint: '/carrinhos',
        status: 201,
        cartId,
        tempoMs: cartDetails.durationMs
      });
    } finally {
      if (ctx) {
        await safeCancelCart(request, ctx.customerToken);
        await safeDeleteProduct(request, ctx.adminToken, ctx.productId);
        await safeDeleteUser(request, ctx.customerId);
        await safeDeleteUser(request, ctx.adminId);
      }
    }
  });

  test('CAR-02 deve listar carrinhos cadastrados', async ({ request }, testInfo) => {
    let ctx;

    try {
      ctx = await setupCartContext(request);
      const cartId = await createCart(request, ctx.customerToken, ctx.productId, 1);

      const { response, durationMs, body } = await requestWithTiming(request, 'get', '/carrinhos');
      expect(response.status()).toBe(200);
      expect(body).toEqual(expect.objectContaining({
        quantidade: expect.any(Number),
        carrinhos: expect.any(Array)
      }));

      const carrinhos = /** @type {Array<{ _id: string, precoTotal: number, quantidadeTotal: number, idUsuario: string, produtos: unknown[] }>} */ (body.carrinhos);
      const listed = carrinhos.find((item) => item._id === cartId);
      expect(listed).toEqual(expect.objectContaining({
        _id: cartId,
        precoTotal: expect.any(Number),
        quantidadeTotal: expect.any(Number),
        idUsuario: expect.any(String),
        produtos: expect.any(Array)
      }));

      await attachEvidence(testInfo, 'car02-listar-carrinhos', {
        endpoint: '/carrinhos',
        status: response.status(),
        tempoMs: durationMs,
        quantidade: body.quantidade
      });
    } finally {
      if (ctx) {
        await safeCancelCart(request, ctx.customerToken);
        await safeDeleteProduct(request, ctx.adminToken, ctx.productId);
        await safeDeleteUser(request, ctx.customerId);
        await safeDeleteUser(request, ctx.adminId);
      }
    }
  });

  test('CAR-03 deve buscar carrinho por id', async ({ request }, testInfo) => {
    let ctx;

    try {
      ctx = await setupCartContext(request);
      const cartId = await createCart(request, ctx.customerToken, ctx.productId, 1);

      const { response, durationMs, body } = await getCartById(request, cartId);
      expect(response.status()).toBe(200);
      expect(body._id).toBe(cartId);
      expect(body.idUsuario).toBe(ctx.customerId);
      expect(body.produtos.length).toBeGreaterThan(0);

      await attachEvidence(testInfo, 'car03-buscar-carrinho-id', {
        endpoint: `/carrinhos/${cartId}`,
        status: response.status(),
        tempoMs: durationMs,
        itens: body.quantidadeTotal
      });
    } finally {
      if (ctx) {
        await safeCancelCart(request, ctx.customerToken);
        await safeDeleteProduct(request, ctx.adminToken, ctx.productId);
        await safeDeleteUser(request, ctx.customerId);
        await safeDeleteUser(request, ctx.adminId);
      }
    }
  });

  test('CAR-04 deve editar carrinho por fluxo oficial cancelar e recriar', async ({ request }, testInfo) => {
    let ctx;

    try {
      ctx = await setupCartContext(request);
      const firstCartId = await createCart(request, ctx.customerToken, ctx.productId, 1);

      const cancelResult = await requestWithTiming(request, 'delete', '/carrinhos/cancelar-compra', {
        headers: { Authorization: ctx.customerToken }
      });

      expect(cancelResult.response.status()).toBe(200);
      expect(cancelResult.body).toEqual(expect.objectContaining({
        message: expect.stringContaining('sucesso')
      }));

      await waitForCartToBeUnavailable(request, firstCartId);

      const secondCartId = await createCart(request, ctx.customerToken, ctx.productId, 2);
      const secondCartDetails = await getCartById(request, secondCartId);

      expect(secondCartDetails.body.quantidadeTotal).toBe(2);
      expect(secondCartDetails.body.produtos[0]).toEqual(expect.objectContaining({
        idProduto: ctx.productId,
        quantidade: 2
      }));

      await attachEvidence(testInfo, 'car04-editar-carrinho-adaptado', {
        endpointOriginalBDD: '/carrinhos/{_id} PUT',
        endpointRealUsado: '/carrinhos/cancelar-compra + /carrinhos POST',
        firstCartId,
        secondCartId,
        statusCancelamento: cancelResult.response.status(),
        tempoCancelamentoMs: cancelResult.durationMs,
        quantidadeFinal: secondCartDetails.body.quantidadeTotal
      });
    } finally {
      if (ctx) {
        await safeCancelCart(request, ctx.customerToken);
        await safeDeleteProduct(request, ctx.adminToken, ctx.productId);
        await safeDeleteUser(request, ctx.customerId);
        await safeDeleteUser(request, ctx.adminId);
      }
    }
  });

  test('CAR-05 deve deletar carrinho pelo endpoint oficial de cancelamento', async ({ request }, testInfo) => {
    let ctx;

    try {
      ctx = await setupCartContext(request);
      const cartId = await createCart(request, ctx.customerToken, ctx.productId, 1);

      const deleteResult = await requestWithTiming(request, 'delete', '/carrinhos/cancelar-compra', {
        headers: { Authorization: ctx.customerToken }
      });

      expect(deleteResult.response.status()).toBe(200);
      expect(deleteResult.body).toEqual(expect.objectContaining({
        message: expect.stringContaining('Registro excluído com sucesso')
      }));

      await attachEvidence(testInfo, 'car05-deletar-carrinho-adaptado', {
        endpointOriginalBDD: '/carrinhos/{_id} DELETE',
        endpointRealUsado: '/carrinhos/cancelar-compra',
        cartId,
        status: deleteResult.response.status(),
        tempoMs: deleteResult.durationMs,
        mensagem: deleteResult.body.message
      });
    } finally {
      if (ctx) {
        await safeCancelCart(request, ctx.customerToken);
        await safeDeleteProduct(request, ctx.adminToken, ctx.productId);
        await safeDeleteUser(request, ctx.customerId);
        await safeDeleteUser(request, ctx.adminId);
      }
    }
  });
});
