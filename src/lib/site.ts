export interface ExperienceItem {
  role: string;
  company: string;
  period: string;
  location: string;
  highlights: string[];
  tags: string[];
}

export interface EducationItem {
  institution: string;
  degree: string;
  period: string;
  focus?: string;
}

export interface ExpertiseGroup {
  title: string;
  items: string[];
}

export const siteConfig = {
  brand: "murilloalvesdev",
  authorName: "Murillo Alves",
  fullName: "Murillo Alves da Silva",
  handle: "@murilloalvesdev",
  githubHandle: "tumusx",
  company: "Stone",
  role: "Engenheiro Mobile · Android, iOS & KMP",
  headline:
    "Engenheiro Mobile especializado em Kotlin, Kotlin Multiplatform (KMP/CMP), Jetpack Compose, SwiftUI e arquiteturas escaláveis.",
  avatarUrl: "https://avatars.githubusercontent.com/u/72824080?v=4",
  location: "São Paulo, Brasil",
  tagline:
    "Artigos sobre engenharia mobile, Kotlin, KMP, arquitetura limpa, modularização e os projetos que estou construindo.",
  bio: "Engenheiro de Software Mobile na Stone, com experiência em aplicativos nativos e multiplataforma em escala. Especializado em Kotlin, KMP/CMP e Jetpack Compose, com foco em Clean Architecture, modularização e entrega contínua.",
  links: {
    github: "https://github.com/tumusx",
    linkedin: "https://www.linkedin.com/in/murilloalves/",
    youtube: "https://www.youtube.com/channel/UCU5FV-Z4JxwqCW5mTsbOwEQ",
  },
  expertise: [
    {
      title: "Mobile Nativo",
      items: ["Kotlin", "Jetpack Compose", "Android", "Swift", "SwiftUI", "Coroutines / Flow", "MVVM / MVI"],
    },
    {
      title: "Cross-Platform",
      items: ["Kotlin Multiplatform (KMP/CMP)", "Flutter", "Dart", "React Native"],
    },
    {
      title: "Arquitetura & Qualidade",
      items: ["Clean Architecture", "Modularização (Vertical & Horizontal Slice)", "TDD", "Testes Unitários & Snapshot", "Koin", "Dagger", "Ktor"],
    },
    {
      title: "CI/CD, Cloud & Web",
      items: ["GitHub Actions", "GitLab CI/CD", "Bitrise", "Fastlane", "Firebase", "AWS (S3, EC2, SNS/SQS)", "RabbitMQ", "TypeScript", "React", "C# .NET"],
    },
  ] as ExpertiseGroup[],
  experience: [
    {
      role: "Engenheiro de Software",
      company: "Stone",
      period: "Mai 2025 – Atual",
      location: "São Paulo, Brasil · Remoto",
      highlights: [
        "Atuação nas squads de Transferências (Pix, TED, TEF, Contestação, Cashout Financiado) e Minhas Finanças (Recebimentos, Extrato e Relatórios) da conta Stone/Ton.",
        "Desenvolvimento com Kotlin, Swift e TypeScript, usando Kotlin Multiplatform (KMP) para compartilhamento de código entre Android e iOS.",
        "Construção de interfaces performáticas com Jetpack Compose, SwiftUI e React Native, com testes unitários e de snapshot.",
      ],
      tags: ["Kotlin", "KMP", "Swift", "Compose", "SwiftUI", "React Native", "TypeScript"],
    },
    {
      role: "Engenheiro Android",
      company: "CI&T",
      period: "Jun 2024 – Mai 2025",
      location: "Campinas, SP · Remoto",
      highlights: [
        "Responsável técnico no projeto Android, liderando a construção de uma arquitetura modularizada focada em escalabilidade e manutenção.",
        "Migração e reconstrução de aplicativo em Flutter/Dart para Android Nativo com Kotlin, Jetpack Compose, MVI, Clean Architecture, TDD, Koin e Ktor.",
        "Autenticação OAuth, automação de CI/CD com Bitrise e Firebase App Distribution, além de monitoramento em produção.",
      ],
      tags: ["Kotlin", "Jetpack Compose", "MVI", "Clean Architecture", "TDD", "Koin", "Bitrise"],
    },
    {
      role: "Engenheiro de Software Android",
      company: "MáximaTech",
      period: "Fev 2023 – Mai 2024",
      location: "Goiânia, GO · Remoto",
      highlights: [
        "Desenvolvimento de aplicativos Android (maxGestão Plus, maxPedido, maxPromotor) com Kotlin e Java usando MVVM, MVP e Coroutines.",
        "Criação de bibliotecas e SDKs Android internos para acelerar entregas e promover reuso entre squads.",
        "Pipelines de CI/CD com Firebase App Distribution, monitoramento com Crashlytics e AWS CloudWatch, além de Firestore e AWS S3.",
      ],
      tags: ["Kotlin", "Java", "Android SDK", "Coroutines", "Firebase", "AWS S3"],
    },
    {
      role: "Desenvolvedor Android",
      company: "DBC Company (TicketLog)",
      period: "Dez 2021 – Fev 2023",
      location: "Porto Alegre, RS · Remoto",
      highlights: [
        "Alocado na TicketLog no desenvolvimento de apps Android (Expers, Ticket Log Sou Parceiro, Sou Log) com Kotlin, Java, Coroutines, Dagger e Realm.",
        "Participação na reestruturação arquitetônica de um super app de gestão de motoristas para plataforma financeira.",
        "Migração do Gradle 4.6 para 7.6, ofuscação com ProGuard, revisão de código e evolução da base de testes.",
      ],
      tags: ["Kotlin", "Java", "Dagger", "Realm", "MVVM", "ProGuard"],
    },
    {
      role: "Estágio em Documentação de Software",
      company: "Aliare",
      period: "Jul 2021 – Nov 2021",
      location: "Goiânia, GO",
      highlights: [
        "Documentação técnica de releases de software ERP com ferramentas Atlassian, validação de dados com SQL e apoio em testes manuais.",
      ],
      tags: ["Documentação", "SQL", "Atlassian"],
    },
    {
      role: "Estágio em Qualidade e Teste de Software",
      company: "Cifarma Científica Farmacêutica",
      period: "Fev 2021 – Jul 2021",
      location: "Goiânia, GO",
      highlights: [
        "Testes manuais, homologação funcional, validação de histórias de usuário e registro de incidentes junto ao time de desenvolvimento.",
      ],
      tags: ["QA", "Homologação", "Testes"],
    },
  ] as ExperienceItem[],
  education: [
    {
      institution: "Universidade Federal de Goiás (UFG)",
      degree: "Pós-graduação em Data Science e Estatística Aplicada",
      period: "Abr 2026 – Set 2027",
      focus: "Data Science, Probabilidade, Inteligência Artificial, Pesquisa Operacional e Estatística.",
    },
    {
      institution: "Instituto Federal de Goiás (IFG) — Câmpus Goiânia",
      degree: "Bacharelado em Sistemas de Informação",
      period: "Fev 2020 – Dez 2023",
    },
  ] as EducationItem[],
};
