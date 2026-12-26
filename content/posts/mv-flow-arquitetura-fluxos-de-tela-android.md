---
title: "MV-Flow: Arquitetura Inovadora para Gerenciar Vários Fluxos de Tela em aplicativos Android"
subtitle: "Quando se trata de gerenciar múltiplos fluxos em aplicativos Android, as arquiteturas tradicionais como MVVM ou MVI nem sempre oferecem a flexibilidade necessária para lidar com..."
date: "2024-12-01"
tags: ["Kotlin", "Mobile", "Android", "MVVM"]
featured: false
coverAccent: "amber"
coverImage: "https://cdn-images-1.medium.com/max/471/1*GvOiokf33Ks1FFwzHmuUpg.png"
source: "Medium"
originalUrl: "https://medium.com/@tumusx/mv-flow-arquitetura-inovadora-para-gerenciar-v%C3%A1rios-fluxos-de-tela-em-aplicativos-android-32002b17f704"
---

### Introdução

Quando se trata de gerenciar múltiplos fluxos em aplicativos Android, as arquiteturas tradicionais como MVVM ou MVI nem sempre oferecem a flexibilidade necessária para lidar com diferentes rotas, ações contextuais e mudanças dinâmicas no fluxo das telas.

Pensando nisso, apresento a **MV-Flow**, uma arquitetura projetada para gerenciar fluxos de telas de forma desacoplada, reutilizável e escalável. Com o MV-Flow, cada fluxo de tela é encapsulado em uma interface dedicada, permitindo que diferentes ações de navegação sejam executadas dinamicamente com base no contexto de cada tela que a chama.

### Motivação

Em muitos aplicativos modernos, uma mesma tela pode ser acessada por diferentes fluxos e apresentar comportamentos distintos dependendo da origem. Por exemplo:

- A tela de **Perfil** pode ser acessada a partir do **Dashboard** ou da **Lista de Usuários**, mas em cada caso, a ação realizada após o clique pode ser diferente.
- O fluxo de navegação precisa ser adaptável, mas mantendo a organização e separação de responsabilidades.
- Um exemplo pode ser uma navegação onde você deseja ir para telas diferentes na mesma ação, mas deseja reaproveitar a tela. Até aí tudo bem, mas imagine que, além da navegação, você deseje alternar entre mensagens de modais e ações delas na mesma tela. Imagine o quão **acoplado** ao ViewModel isso ficaria?

**A arquitetura MV-Flow resolve esse problema ao:**

- Abstrair os fluxos através de interfaces.
- Permitir que as telas se comportem de maneira diferente com base no fluxo que as acessa.
- Tornar o ViewModel independente do fluxo específico.

### Estrutura da Arquitetura MV-Flow

Neste artigo, iremos demonstrar um exemplo prático onde a próxima navegação pode ser diferente dependendo de qual fluxo a tela for iniciada. A arquitetura é composta por três componentes principais:

1. **Interface****IFlow**: Define a estrutura básica de um fluxo, com métodos e propriedades para navegação.
2. **Implementações dos Fluxos IFlow (****UserFlowImpl,****ProfileFlowImpl)**: Controlam o comportamento específico de cada fluxo.
3. **MvFlowViewModel**: Gerencia a comunicação com os fluxos. É como se fosse um middleware.

### 1. Interface IFlow

A interface IFlow define o contrato básico para qualquer fluxo:

```kotlin
interface IFlow {
    val infoNavigation: Flow<InfoNavigation?>
    fun onNavigateToRoute()
}

data class InfoNavigation(
    val action: Actions
)

enum class Actions {
    GoToUser, GoToProfile
}
```

Essa interface garante que cada fluxo tenha uma maneira consistente de gerenciar suas rotas.

### 2. Implementações dos Fluxos

Cada fluxo implementa a interface IFlow e define suas ações de navegação:

```kotlin
class ProfileFlowImpl : IFlow {
    private val _infoNavigation: MutableStateFlow<InfoNavigation?> = MutableStateFlow(null)
    override val infoNavigation: Flow<InfoNavigation?> = _infoNavigation.asStateFlow()

    override fun onNavigateToRoute() {
        _infoNavigation.value = InfoNavigation(Actions.GoToProfile)
    }
}

class UserFlowImpl : IFlow {
    private val _infoNavigation: MutableStateFlow<InfoNavigation?> = MutableStateFlow(null)
    override val infoNavigation: Flow<InfoNavigation?> = _infoNavigation.asStateFlow()

    override fun onNavigateToRoute() {
        _infoNavigation.value = InfoNavigation(Actions.GoToUser)
    }
}
```

### 3. ViewModel MV-Flow

O MvFlowViewModel gerencia a navegação utilizando o fluxo passado na inicialização:

```kotlin
class MvFlowViewModel(private val iFlow: IFlow) : ViewModel() {
    fun goToAnotherScreen() {
        viewModelScope.launch {
            iFlow.onNavigateToRoute()
            val action = iFlow.infoNavigation.first()
            println("Action navigation: " + action?.action?.name!!)
        }
    }
}
```

### 4. Composição do Fluxo

A função MvFlowFeature decide qual fluxo será utilizado com base no parâmetro passado:

```kotlin
@Composable
fun MvFlowFeature(flow: Flow) {
    val iFlow = if (flow == Flow.USER) UserFlowImpl() else ProfileFlowImpl()
    val viewModel = MvFlowViewModel(iFlow)
    MainScreen(viewModel)
}
```

### 5. Configuração dos Fluxos

Na MainActivity, o fluxo de navegação é selecionado dinamicamente com base em uma interação do usuário. Cada vez que o botão é clicado, um fluxo aleatório é escolhido e a tela correspondente é exibida:

```kotlin
class MainActivity : ComponentActivity() {
    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        enableEdgeToEdge()
        setContent {
            var showRandom by remember { mutableStateOf(Flow.USER) }
            Scaffold(modifier = Modifier.fillMaxSize()) { innerPadding ->
                Text(
                    text = "Change",
                    modifier = Modifier
                        .padding(innerPadding)
                        .fillMaxWidth()
                        .clickable {
                            showRandom = Flow.entries.random()
                        }
                )
            }
            key(showRandom) {
                MvFlowFeature(showRandom)
            }
        }
    }
}
```

### Principais Benefícios do MV-Flow

- **Desacoplamento**: O ViewModel não precisa conhecer os detalhes dos fluxos, apenas interage com a interface IFlow.
- **Reutilização**: Os fluxos podem ser facilmente reutilizados em diferentes contextos.
- **Flexibilidade**: Permite alterar o comportamento de navegação dinamicamente sem modificar a lógica central.

### Por que a abordagem de injeção de dependências manual pode ser melhor no caso do MV-Flow:

Em uma arquitetura como a **MV-Flow**, onde os fluxos podem ser alterados dinamicamente, usar DI de forma **manual** oferece um maior controle sobre como as dependências são criadas e manipuladas, sem a necessidade de uma camada extra de abstração.

Isso se alinha bem com o fato de que, no MV-Flow, os fluxos de navegação são escolhidos dinamicamente, e você talvez precise de uma flexibilidade maior para configurar e gerenciar essas dependências conforme necessário.

### Conclusão

A arquitetura **MV-Flow** é uma solução inovadora para gerenciar múltiplos fluxos em aplicativos Android, especialmente quando uma mesma tela precisa se comportar de maneiras diferentes dependendo da origem.

Experimente o **MV-Flow** no seu projeto e veja como ele pode simplificar o gerenciamento de fluxos e estados, tornando seu código mais limpo, modular e fácil de manter! O código do projeto está disponível neste [repositório](https://github.com/tumusx/sample-docs/tree/main/android-projects/mv-flow).

Para acompanhar mais discussões sobre engenharia de software e desenvolvimento Android, você pode me seguir no [LinkedIn](http://linkedin.com/in/tumusx), [Youtube](https://www.youtube.com/@tumusx/videos) e conferir meus projetos no [GitHub](http://github.com/tumusx).
