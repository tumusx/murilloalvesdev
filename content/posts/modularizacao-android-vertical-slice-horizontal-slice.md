---
title: "Modularização em Projetos Android: Comparando padrões arquiteturais Vertical Slice e Horizontal Slice"
subtitle: "No desenvolvimento Android, enfrentamos desafios significativos ao lidar com a manutenção e o gerenciamento de projetos monolíticos, onde todo o código reside em um único módulo..."
date: "2024-08-15"
tags: ["Clean Architecture", "Clean Code", "Android", "Android SDK"]
featured: false
coverAccent: "rose"
source: "Medium"
originalUrl: "https://medium.com/@tumusx/modulariza%C3%A7%C3%A3o-em-projetos-android-comparando-padr%C3%B5es-arquiteturais-vertical-slice-e-horizontal-c1ed30f1ba20"
---

No desenvolvimento Android, enfrentamos desafios significativos ao lidar com a manutenção e o gerenciamento de projetos monolíticos, onde todo o código reside em um único módulo, chamado de application. Nesse cenário, todas as funcionalidades do projeto são alocadas em um único módulo, o que complica a integração e o reaproveitamento por outros times, além de não aproveitar o cachê do gradle em relação ao tempo de build, pois cada compilação envolve a reconstrução de todo o módulo.

Para resolver esses problemas, o conceito de modularização é introduzido, permitindo a separação de responsabilidades em módulos distintos. Isso melhora o tempo de build e facilita a integração com outros times, que podem simplesmente importar o módulo compilado (AAR) em seus projetos.

Os tipos mais comuns de módulos utilizados são:

- **Application:** Contém o aplicativo principal e gerencia os outros módulos necessários para a construção do app.
- **Library:** Frequentemente usado para construir bibliotecas reutilizáveis entre times. No contexto de modularização, é a abordagem mais recomendada.
- **Kotlin/Java Library:** Destinado ao compartilhamento de código independente do framework Android. É ideal para encapsular regras de negócio que serão aproveitadas por outros times de plataformas diferentes, pois essas devem ser agnósticas a qualquer framework.
- **Dynamic e Instant Features:** Embora diferentes entre si, ambos tratam da não acumulação de código desnecessário no aplicativo. Por exemplo, em aplicativos onde certas funcionalidades só são liberadas após uma compra, esses módulos podem ser uma solução eficaz.

A modularização é, portanto, uma etapa crucial para a manutenibilidade do projeto. No entanto, é essencial definir processos e padrões adequados, pois uma modularização inadequada pode ser mais prejudicial que um projeto monolítico. Isso ocorre especialmente em termos de tempo de build, onde dependências internas mal gerenciadas podem exigir a recompilação de grandes partes do projeto após mudanças mínimas em um único módulo, além de causar desorganização nas responsabilidades de cada módulo.

## Entendendo os padrões Vertical Slice e Horizontal Slice

Como em qualquer padrão arquitetural, esses modelos possuem peculiaridades e casos de uso específicos. **O Vertical Slice** foca na divisão de funcionalidades em módulos separados, onde cada funcionalidade representa um módulo independente. Por outro lado, o **Horizontal Slice**organiza o projeto em camadas modulares, separando, por exemplo, os módulos de dados, lógica e interface do usuário (UI).

**Vertical Slice:** A principal vantagem do Vertical Slice é a **entrega de funcionalidades completas**, onde o módulo correspondente a uma feature é considerado pronto apenas quando está completamente funcional. A complexidade de gerenciamento dos módulos tende a ser menor, pois cada funcionalidade é isolada em seu próprio módulo. No entanto, o grande **desafio desse padrão é o reaproveitamento de recursos entre módulos.** Por exemplo, se um módulo precisar acessar um recurso de outro, ele precisará importar o módulo inteiro, o que pode não aproveitar de forma otimizada o cache do Gradle ao mexer em um arquivo separado.

![Separação de módulos seguindo o vertical slice](https://cdn-images-1.medium.com/max/886/1*uHZIXX480nzjeArzlugKDA.png)
*Separação de módulos seguindo o vertical slice*

- **Horizontal Slice:** Diferente do Vertical Slice, o Horizontal Slice completo só pode ser entregue quando todas as camadas estiverem desenvolvidas. Essa abordagem apresenta uma vantagem significativa em grandes projetos, pois permite designar a responsabilidade pela construção de cada camada a diferentes times, facilitando o reaproveitamento de código em toda a aplicação. No entanto, a complexidade arquitetural e o tempo necessário para entregar uma funcionalidade completa podem ser desvantagens dessa abordagem, já que o valor só é percebido após o desenvolvimento de todas as camadas desse recurso.

![Separação de módulos seguindo o horizontal slice](https://cdn-images-1.medium.com/max/1024/1*s0_0a4P17JwPXFSCe96W3A.png)
*Separação de módulos seguindo o horizontal slice*

Um aspecto crucial dessa arquitetura modular (**Horizontal Slice)**é a criação de um módulo de API (também chamado de contratos ou interfaces). Este módulo centraliza os contratos, permitindo que outros módulos acessem recursos do módulo de dados, por exemplo, sem depender diretamente de suas implementações concretas, que mudam com frequência. Isso não só promove a separação de responsabilidades, mas também aproveita o cache do Gradle, evitando recompilações desnecessárias.

## Conclusão

A modularização em projetos Android, seja através da abordagem Vertical Slice ou Horizontal Slice, desempenha um papel vital na organização, manutenibilidade e escalabilidade de grandes aplicações. Escolher o padrão arquitetural mais adequado depende das necessidades específicas do projeto e das equipes envolvidas. Compreender as vantagens e desafios de cada abordagem permite tomar decisões mais informadas e alinhadas aos objetivos do produto. Para acompanhar mais discussões sobre arquitetura de software e desenvolvimento Android, você pode me seguir no [LinkedIn](http://linkedin.com/in/tumusx) e conferir meus projetos no [GitHub](http://github.com/tumusx).
