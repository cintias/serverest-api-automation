# Cenários BDD - ServeRest API

## Usuários

### Cadastrar usuário
Dado que eu acesso o endpoint "https://serverest.dev/usuarios" via requisição POST com dados válidos de um novo usuário
Quando a API processar a solicitação
Então o status code da resposta deve ser 201
E o corpo da resposta deve conter os dados do novo usuário cadastrado

### Listar usuários cadastrados
Dado que eu acesso o endpoint "https://serverest.dev/usuarios" via requisição GET
Quando a API processar a solicitação
Então o status code da resposta deve ser 200
E o corpo da resposta deve conter a lista de usuários cadastrados

### Buscar usuário por ID
Dado que eu acesso o endpoint "https://serverest.dev/usuarios/{_id}" via requisição GET com um ID de usuário válido
Quando a API processar a solicitação
Então o status code da resposta deve ser 200
E o corpo da resposta deve conter os dados do usuário correspondente

### Editar usuário
Dado que eu acesso o endpoint "https://serverest.dev/usuarios/{_id}" via requisição PUT com um ID de usuário válido e dados atualizados
Quando a API processar a solicitação
Então o status code da resposta deve ser 200
E o corpo da resposta deve conter os dados do usuário atualizado

### Deletar usuário
Dado que eu acesso o endpoint "https://serverest.dev/usuarios/{_id}" via requisição DELETE com um ID de usuário válido
Quando a API processar a solicitação
Então o status code da resposta deve ser 200
E o corpo da resposta deve conter uma mensagem de confirmação de exclusão

### Login
Dado que eu acesso o endpoint "https://serverest.dev/login" via requisição POST com credenciais email "fulano@qa.com" e password "teste"
Quando a API processar a solicitação
Então o status code da resposta deve ser 200
E o corpo da resposta deve conter um token de autenticação válido

## Produtos

### Cadastrar produto
Dado que eu acesso o endpoint "https://serverest.dev/produtos" via requisição POST com dados válidos de um novo produto
Quando a API processar a solicitação
Então o status code da resposta deve ser 201
E o corpo da resposta deve conter os dados do novo produto cadastrado

### Listar produtos cadastrados
Dado que eu acesso o endpoint "https://serverest.dev/produtos" via requisição GET
Quando a API processar a solicitação
Então o status code da resposta deve ser 200
E o corpo da resposta deve conter a lista de produtos cadastrados

### Buscar produto por ID
Dado que eu acesso o endpoint "https://serverest.dev/produtos/{_id}" via requisição GET com um ID de produto válido
Quando a API processar a solicitação
Então o status code da resposta deve ser 200
E o corpo da resposta deve conter os dados do produto correspondente

### Editar produto
Dado que eu acesso o endpoint "https://serverest.dev/produtos/{_id}" via requisição PUT com um ID de produto válido e dados atualizados
Quando a API processar a solicitação
Então o status code da resposta deve ser 200
E o corpo da resposta deve conter os dados do produto atualizado

### Deletar produto
Dado que eu acesso o endpoint "https://serverest.dev/produtos/{_id}" via requisição DELETE com um ID de produto válido
Quando a API processar a solicitação
Então o status code da resposta deve ser 200
E o corpo da resposta deve conter uma mensagem de confirmação de exclusão

## Carrinhos

> Nota tecnica para automacao: a API ServeRest nao expoe PUT/DELETE em /carrinhos/{_id}. Para manter a intencao BDD de editar/deletar, os testes usam os endpoints oficiais DELETE /carrinhos/cancelar-compra e o fluxo cancelar + recriar carrinho.

### Cadastrar carrinho
Dado que eu acesso o endpoint "https://serverest.dev/carrinhos" via requisição POST com dados válidos de um novo carrinho
Quando a API processar a solicitação
Então o status code da resposta deve ser 201
E o corpo da resposta deve conter os dados do novo carrinho cadastrado

### Listar carrinhos cadastrados
Dado que eu acesso o endpoint "https://serverest.dev/carrinhos" via requisição GET
Quando a API processar a solicitação
Então o status code da resposta deve ser 200
E o corpo da resposta deve conter a lista de carrinhos cadastrados

### Buscar carrinho por ID
Dado que eu acesso o endpoint "https://serverest.dev/carrinhos/{_id}" via requisição GET com um ID de carrinho válido
Quando a API processar a solicitação
Então o status code da resposta deve ser 200
E o corpo da resposta deve conter os dados do carrinho correspondente

### Editar carrinho
Dado que eu acesso o endpoint "https://serverest.dev/carrinhos/{_id}" via requisição PUT com um ID de carrinho válido e dados atualizados
Quando a API processar a solicitação
Então o status code da resposta deve ser 200
E o corpo da resposta deve conter os dados do carrinho atualizado

### Deletar carrinho
Dado que eu acesso o endpoint "https://serverest.dev/carrinhos/{_id}" via requisição DELETE com um ID de carrinho válido
Quando a API processar a solicitação
Então o status code da resposta deve ser 200
E o corpo da resposta deve conter uma mensagem de confirmação de exclusão