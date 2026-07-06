const { expect } = require('@playwright/test');
const {
  gerarDadosUsuario,
  gerarPerfilAdministrador,
  gerarDadosProduto
} = require('./faker');

const MAX_RESPONSE_TIME_MS = 2000;
const MAX_ATTACHMENT_TEXT_LENGTH = 2000;

function buildUser(administrador = 'false') {
  const baseUser = gerarDadosUsuario();

  return {
    nome: baseUser.nome,
    email: baseUser.email,
    password: baseUser.password,
    administrador: gerarPerfilAdministrador(administrador)
  };
}

function buildProduct() {
  return gerarDadosProduto();
}

async function parseResponseBody(response) {
  const contentType = response.headers()['content-type'] || '';

  if (contentType.includes('application/json')) {
    return response.json();
  }

  return response.text();
}

function truncateValue(value, maxLength = MAX_ATTACHMENT_TEXT_LENGTH) {
  const stringValue = typeof value === 'string' ? value : JSON.stringify(value, null, 2);

  if (stringValue.length <= maxLength) {
    return stringValue;
  }

  return `${stringValue.slice(0, maxLength)}\n...[truncated]`;
}

function maskHeaders(headers = {}) {
  if (!headers || typeof headers !== 'object') {
    return {};
  }

  const masked = { ...headers };
  const authHeaderKey = Object.keys(masked).find((key) => key.toLowerCase() === 'authorization');

  if (authHeaderKey) {
    masked[authHeaderKey] = '[masked-token]';
  }

  return masked;
}

function normalizeRequestUrl(url) {
  if (typeof url !== 'string') {
    return String(url);
  }

  return url;
}

function formatForEvidence(value) {
  if (value === undefined) {
    return 'undefined';
  }

  if (typeof value === 'string') {
    return truncateValue(value);
  }

  return truncateValue(value);
}

function escapeXml(value) {
  return String(value)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&apos;');
}

function wrapLine(line, maxChars) {
  if (line.length <= maxChars) {
    return [line];
  }

  const wrapped = [];
  let cursor = 0;

  while (cursor < line.length) {
    wrapped.push(line.slice(cursor, cursor + maxChars));
    cursor += maxChars;
  }

  return wrapped;
}

function buildRequestEvidenceSvg(data) {
  const baseLines = [
    `Timestamp: ${new Date().toISOString()}`,
    `Method: ${data.method}`,
    `URL: ${data.url}`,
    `Status: ${data.status}`,
    `DurationMs: ${data.durationMs}`,
    '',
    'Request headers:',
    formatForEvidence(data.requestHeaders),
    '',
    'Request body:',
    formatForEvidence(data.requestBody),
    '',
    'Response body:',
    formatForEvidence(data.responseBody)
  ];

  const maxChars = 120;
  const wrappedLines = baseLines
    .flatMap((line) => String(line).split('\n'))
    .flatMap((line) => wrapLine(line, maxChars));

  const lineHeight = 20;
  const paddingTop = 52;
  const paddingBottom = 32;
  const height = Math.max(720, paddingTop + (wrappedLines.length * lineHeight) + paddingBottom);

  const linesSvg = wrappedLines
    .map((line, index) => `<text x="28" y="${paddingTop + (index * lineHeight)}">${escapeXml(line)}</text>`)
    .join('');

  return `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" width="1400" height="${height}" viewBox="0 0 1400 ${height}">
  <defs>
    <linearGradient id="bg" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="#f7fafc"/>
      <stop offset="100%" stop-color="#edf2f7"/>
    </linearGradient>
  </defs>
  <rect x="0" y="0" width="1400" height="${height}" fill="url(#bg)"/>
  <rect x="14" y="14" width="1372" height="${height - 28}" rx="12" fill="#ffffff" stroke="#cbd5e0" stroke-width="2"/>
  <text x="28" y="34" font-size="20" font-weight="700" fill="#1a202c">Playwright API Request Evidence</text>
  <g font-size="16" font-family="Consolas, 'Courier New', monospace" fill="#2d3748">${linesSvg}</g>
</svg>`;
}

async function attachRequestScreenshot(testInfo, requestData) {
  if (!testInfo) {
    return;
  }

  const safeMethod = (requestData.method || 'REQ').toLowerCase();
  const safeUrl = String(requestData.url || 'endpoint')
    .replace(/^https?:\/\//, '')
    .replace(/[^a-zA-Z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 60) || 'endpoint';

  const svg = buildRequestEvidenceSvg(requestData);
  const fileName = `printscreen-requisicao-${String(requestData.index).padStart(3, '0')}-${safeMethod}-${safeUrl}.svg`;

  await testInfo.attach(fileName, {
    body: Buffer.from(svg, 'utf8'),
    contentType: 'image/svg+xml'
  });
}

function enableRequestScreenshots(request, testInfo) {
  if (!request || request.__requestScreenshotEnabled) {
    return;
  }

  const methods = ['get', 'post', 'put', 'patch', 'delete', 'head', 'fetch'];
  let requestIndex = 0;

  for (const method of methods) {
    if (typeof request[method] !== 'function') {
      continue;
    }

    const original = request[method].bind(request);

    request[method] = async (url, options = {}) => {
      const startedAt = Date.now();
      const response = await original(url, options);
      const durationMs = Date.now() - startedAt;

      let responseBody = '[response-body-unavailable]';
      try {
        responseBody = await parseResponseBody(response);
      } catch (error) {
        responseBody = `[response-body-error] ${error.message}`;
      }

      requestIndex += 1;

      await attachRequestScreenshot(testInfo, {
        index: requestIndex,
        method: method.toUpperCase(),
        url: normalizeRequestUrl(url),
        status: response.status(),
        durationMs,
        requestHeaders: maskHeaders(options.headers),
        requestBody: options.data,
        responseBody
      });

      return response;
    };
  }

  request.__requestScreenshotEnabled = true;
}

async function requestWithTiming(request, method, url, options = {}) {
  const startedAt = Date.now();
  const response = await request[method](url, options);
  const durationMs = Date.now() - startedAt;
  const body = await parseResponseBody(response);

  expect(durationMs).toBeLessThanOrEqual(MAX_RESPONSE_TIME_MS);

  return { response, durationMs, body };
}

async function createUser(request, user) {
  const { response, body } = await requestWithTiming(request, 'post', '/usuarios', {
    data: user
  });

  expect(response.status()).toBe(201);
  expect(body).toEqual(expect.objectContaining({
    message: 'Cadastro realizado com sucesso',
    _id: expect.any(String)
  }));

  return { id: body._id, user };
}

async function login(request, credentials) {
  const { response, body } = await requestWithTiming(request, 'post', '/login', {
    data: {
      email: credentials.email,
      password: credentials.password
    }
  });

  expect(response.status()).toBe(200);
  expect(body).toEqual(expect.objectContaining({
    message: 'Login realizado com sucesso',
    authorization: expect.any(String)
  }));

  return body.authorization;
}

async function createProduct(request, token, product) {
  const { response, body } = await requestWithTiming(request, 'post', '/produtos', {
    headers: { Authorization: token },
    data: product
  });

  expect(response.status()).toBe(201);
  expect(body).toEqual(expect.objectContaining({
    message: 'Cadastro realizado com sucesso',
    _id: expect.any(String)
  }));

  return body._id;
}

async function getUserById(request, userId) {
  const result = await requestWithTiming(request, 'get', `/usuarios/${userId}`);
  expect(result.response.status()).toBe(200);
  expect(result.body).toEqual(expect.objectContaining({
    _id: userId,
    nome: expect.any(String),
    email: expect.any(String),
    password: expect.any(String),
    administrador: expect.any(String)
  }));

  return result;
}

async function getProductById(request, productId) {
  const result = await requestWithTiming(request, 'get', `/produtos/${productId}`);
  expect(result.response.status()).toBe(200);
  expect(result.body).toEqual(expect.objectContaining({
    _id: productId,
    nome: expect.any(String),
    preco: expect.any(Number),
    descricao: expect.any(String),
    quantidade: expect.any(Number)
  }));

  return result;
}

async function getCartById(request, cartId) {
  const result = await requestWithTiming(request, 'get', `/carrinhos/${cartId}`);
  expect(result.response.status()).toBe(200);
  expect(result.body).toEqual(expect.objectContaining({
    _id: cartId,
    precoTotal: expect.any(Number),
    quantidadeTotal: expect.any(Number),
    idUsuario: expect.any(String),
    produtos: expect.any(Array)
  }));

  return result;
}

async function safeDeleteProduct(request, token, productId) {
  if (!token || !productId) {
    return;
  }

  await request.delete(`/produtos/${productId}`, {
    headers: { Authorization: token }
  });
}

async function safeDeleteUser(request, userId) {
  if (!userId) {
    return;
  }

  await request.delete(`/usuarios/${userId}`);
}

async function safeCancelCart(request, token) {
  if (!token) {
    return;
  }

  await request.delete('/carrinhos/cancelar-compra', {
    headers: { Authorization: token }
  });
}

async function attachEvidence(testInfo, name, data) {
  await testInfo.attach(name, {
    body: Buffer.from(JSON.stringify(data, null, 2), 'utf8'),
    contentType: 'application/json'
  });
}

module.exports = {
  MAX_RESPONSE_TIME_MS,
  buildProduct,
  buildUser,
  enableRequestScreenshots,
  requestWithTiming,
  createUser,
  login,
  createProduct,
  getUserById,
  getProductById,
  getCartById,
  safeDeleteProduct,
  safeDeleteUser,
  safeCancelCart,
  attachEvidence
};
