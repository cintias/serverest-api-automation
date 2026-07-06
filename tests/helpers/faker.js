// @ts-check
const { faker } = require('@faker-js/faker');

function sufixoUnico() {
  return `${Date.now()}-${faker.string.alphanumeric(6).toLowerCase()}`;
}

function gerarDadosUsuario() {
  const sufixo = sufixoUnico();

  return {
    nome: faker.person.fullName(),
    email: `qa.${sufixo}@qa.com.br`,
    password: faker.internet.password({ length: 10 })
  };
}

function gerarPerfilAdministrador(administrador = 'false') {
  return administrador === 'true' ? 'true' : 'false';
}

function gerarDadosProduto() {
  const sufixo = sufixoUnico();

  return {
    nome: `Produto QA ${faker.commerce.productName()} ${sufixo}`,
    preco: faker.number.int({ min: 10, max: 1000 }),
    descricao: faker.commerce.productDescription(),
    quantidade: faker.number.int({ min: 1, max: 100 })
  };
}

module.exports = {
  gerarDadosUsuario,
  gerarPerfilAdministrador,
  gerarDadosProduto
};
