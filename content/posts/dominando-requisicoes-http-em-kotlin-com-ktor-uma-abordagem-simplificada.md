---
title: "Dominando Requisições HTTP em Kotlin com Ktor: Uma Abordagem Simplificada"
subtitle: "O Ktor é um framework poderoso e flexível que permite a criação de aplicações em Kotlin, tanto do lado do servidor quanto do cliente. Neste artigo, vamos explorar como simplificar..."
date: "2024-11-10"
tags: ["Android", "Ktor", "KMP", "HTTP"]
featured: false
coverAccent: "slate"
coverImage: "https://cdn-images-1.medium.com/max/1024/1*4aBfRqsFco67-aiA1EFFmg.png"
source: "Medium"
originalUrl: "https://medium.com/@tumusx/dominando-requisi%C3%A7%C3%B5es-http-em-kotlin-com-ktor-uma-abordagem-simplificada-ab359df50e37"
---

O Ktor é um framework poderoso e flexível que permite a criação de aplicações em Kotlin, tanto do lado do servidor quanto do cliente. Neste artigo, vamos explorar como simplificar requisições HTTP utilizando o Ktor, criando uma classe que centraliza essa funcionalidade.

### Estrutura do Código

Vamos analisar as principais classes que facilitam a realização de requisições HTTP: KtorRequest, KtorClient, ApiResponse, RequestConfige RequestType.

### Classe ApiResponse

Esta classe encapsula os diferentes estados que a nossa requisição pode ter. Aqui está como ela é definida:

```kotlin
sealed interface ApiResponse {
    data object Loading : ApiResponse
    data class Success<T>(val contentData: T? = null, val statusCode: Int) : ApiResponse
    data class Error(val statusCode: Int) : ApiResponse
}
```

### Explicação do código

- **Loading**: Representa o estado de carregamento da requisição.
- **Success**: Representa uma resposta bem-sucedida, contendo os dados retornados e o código de status da resposta.
- **Error**: Representa um erro na requisição, apenas com o código de status.

### Enum RequestType

O enum RequestType define os tipos de requisição disponíveis e fornece uma função para mapear esses tipos para métodos HTTP utilizando a classe HttpMethod:

```kotlin
enum class RequestType {
    Get, Post, Delete, Put;
    
companion object {
        internal fun RequestType.onMapperRequest(): HttpMethod {
            return HttpMethod.parse(this.name)
        }
    }
}
```

### Explicação do código

- Os métodos Get, Post, Delete e Put representam os tipos de requisição.
- **onMapperRequest**: Uma função que converte o tipo de requisição em um método HTTP correspondente.

### Classe RequestConfig

A classe RequestConfig contém as configurações necessárias para realizar uma requisição. Aqui está o código:

```kotlin
data class RequestConfig(
    val requestType: RequestType,
    val contentType: String,
    val headers: HashMap<String, String>?,
    val body: Any? = null,
    val url: String
)
```

### Explicação do código

- **requestType**: Define o tipo de requisição (GET, POST, etc.).
- **contentType**: Especifica o tipo de conteúdo da requisição.
- **headers**: Um mapa de cabeçalhos para a requisição.
- **body**: O corpo da requisição, se aplicável.
- **url**: A URL para a qual a requisição será feita.

### Classe KtorRequest

A classe KtorRequest é responsável por fazer requisições e decodificar o JSON de resposta. Aqui está o código:

```kotlin
internal class KtorRequest(client: KtorClient) {

    private val clientRequest = client.clientKtor

    suspend inline fun <reified Response> onRequest(requestConfig: RequestConfig): ApiResponse {
        val response = clientRequest.request {
            this.url(requestConfig.url)

            requestConfig.headers?.forEach { (key, value) ->
                this.headers.append(key, value)
            }

            requestConfig.body?.let { this.setBody(it) }

            this.contentType(ContentType.parse(requestConfig.contentType))

            this.method = requestConfig.requestType.onMapperRequest()
        }

        return onProcessResponse<Response>(response)
    }

    private suspend inline fun <reified Response> onProcessResponse(response: HttpResponse): ApiResponse {
        return if (response.status.isSuccess()) {
            ApiResponse.Success(decodeJson<Response>(response.bodyAsText()), response.status.value)
        } else {
            ApiResponse.Error(response.status.value)
        }
    }

    private inline fun <reified T> decodeJson(rawContent: String): T {
        val json = Json { ignoreUnknownKeys = true }
        return json.decodeFromString(rawContent)
    }
}
```

### Explicação do código

- **onRequest**: Esta função recebe um RequestConfig que contém informações sobre a requisição, como o metódo HTTP, URL, cabeçalhos e o body da requisição, se houver. Ela executa a requisição e chama onProcessResponse para tratar a resposta. O interessante é que ele processa qualquer tipo de requisição mapeado pelo HttpMethod do Ktor, sem precisar ficar criando métodos para representar os tipos de requisições HTTP.
- **onProcessResponse**: Esta função verifica se a resposta foi bem-sucedida e, se sim, decodifica o JSON usando a função decodeJson.
- **decodeJson**: Utiliza a biblioteca kotlinx.serialization para converter a string JSON em um objeto.

### Interface KtorClient

KtorClient é uma interface que contém uma variável do tipo HttpClient para ser configurada ao implementar a interface. A implementação CustomClientKtorconfigura o cliente com timeouts e suporte a JSON:

```kotlin
internal interface KtorClient {
    val clientKtor: HttpClient
}

internal class CustomClientKtor(private val timeoutConfig: Long = 3600) : KtorClient {

    override val clientKtor: HttpClient = HttpClient(CIO) {
        install(ContentNegotiation) {
            json()
        }
        install(HttpTimeout) {
            requestTimeoutMillis = timeoutConfig
            socketTimeoutMillis = timeoutConfig
            connectTimeoutMillis = timeoutConfig
        }
    }
}
```

### Explicação do código

- **KtorClient**: Define a interface que deve ser implementada por qualquer cliente Ktor.
- **CustomClientKtor**: Implementa a interface e configura o cliente HTTP com timeouts e suporte a negociação de conteúdo.

### Realizando uma requisição

Agora, vamos ver como fazer uma requisição utilizando o módulo que criamos:

```kotlin
suspend fun main() {

    val ktorClient: KtorClient = CustomClientKtor()

    val ktorRequest = KtorRequest(ktorClient)

    val result = ktorRequest.onRequest<List<Cats>>(
        requestConfig = RequestConfig(
            requestType = RequestType.Get,
            headers = null,
            body = null,
            url = "https://api.thecatapi.com/v1/images/search",
            contentType = "application/json"
        )
    )

    println(result)
}
```

### Definindo o Response

Por fim, precisamos de um data class para representar a estrutura dos dados que estamos recebendo:

```kotlin
@Serializable
internal data class Cats(
    val id: String,
    val url: String,
    val width: Int,
    val height: Int
)
```

### Resultado da Requisição

![Resultado da requisição GET](https://cdn-images-1.medium.com/max/1024/1*5aJtAC73a1HZfPE0ugH9cA.png)
*Resultado da requisição GET*

### Conclusão

Neste artigo, mostramos como dominar requisições HTTP em Kotlin utilizando o Ktor através de uma abordagem simplificada. Com as classes KtorRequest, KtorClient, ApiResponse, RequestConfig e RequestType, você pode facilmente realizar requisições e processar respostas JSON de forma eficiente. Sinta-se à vontade para expandir e personalizar essas classes conforme suas necessidades. O código do projeto está disponível neste [repositório](https://github.com/tumusx/sample-docs/tree/main/ktor/src/main/kotlin).

Para acompanhar mais discussões sobre engenharia de software e desenvolvimento Android, você pode me seguir no [LinkedIn](http://linkedin.com/in/tumusx), [Youtube](https://www.youtube.com/@tumusx/videos) e conferir meus projetos no [GitHub](http://github.com/tumusx).
