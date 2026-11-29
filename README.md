# Portfólio de Simone Pinheiro | MVP Front-End

Portfólio profissional de **Simone Pinheiro**, Desenvolvedora Back-end Java Sênior / Software Engineer. A aplicação apresenta sua trajetória técnica, estudos de caso de arquitetura distribuída, artigos técnicos e iniciativas de comunidade.

🔗 **[ACESSE O PORTFÓLIO AO VIVO](https://apinheira-tech.github.io "Portfólio de Simone Pinheiro")**

## Estrutura do projeto

* `index.html`: estrutura e conteúdo da página.
* `style.css`: estilos e layout responsivo.
* `script.js`: interações e inicialização dos diagramas Mermaid.
* `img/`: marca do cabeçalho, favicon e imagem Open Graph usada nas prévias de compartilhamento.

---

## 🏗️ Arquitetura do Projeto & Roadmap de Evolução

O projeto foi desenhado em uma **arquitetura desacoplada**, permitindo publicação imediata do MVP estático e evolução contínua para uma plataforma integrada com back-end em Java (Spring Boot):

```mermaid
flowchart LR
    subgraph MVP ["Fase 1: MVP Atual (No Ar)"]
        direction TB
        User((Visitante)) --> GH["GitHub Pages<br/>HTML5 • Tailwind CSS • JS"]
        GH --> Mermaid["Diagramas de Arquitetura<br/>(Mermaid.js)"]
        GH --> Links["Hub de Comunidades<br/>(#DebugTech • Coders.java • EngineersGirls)"]
    end

    subgraph V2 ["Fase 2: Evolução Back-End (Roadmap)"]
        direction TB
        API["API Gateway / Spring Boot 3<br/>(Java 21)"]
        Chat["Assistente Virtual IA<br/>(Spring AI + RAG Carreira)"]
        News["Newsletter & Inscrições<br/>(Spring Batch + E-mail)"]
        DB[("PostgreSQL<br/>Conteúdos & Eventos")]

        API --> Chat
        API --> News
        API --> DB
    end

    GH -. "Integração REST / SSE (Em breve)" .-> API

    style MVP fill:#0E121B,stroke:#10B981,stroke-width:2px,color:#F3F4F6
    style V2 fill:#0E121B,stroke:#06B6D4,stroke-width:2px,stroke-dasharray: 5 5,color:#F3F4F6
    style GH fill:#111827,stroke:#10B981,color:#fff
    style API fill:#111827,stroke:#06B6D4,color:#fff
    style Chat fill:#1E293B,stroke:#38BDF8,color:#fff
    style News fill:#1E293B,stroke:#38BDF8,color:#fff
    style DB fill:#07090E,stroke:#10B981,color:#fff
```

---

## 🚀 Próximos Passos (Back-end Java)

* **API Centralizadora (Spring Boot):** Facilitar a inscrição em eventos, mentorias e centralizar os conteúdos das comunidades (**#DebugTech**, **Coders.java** e **EngineersGirls**).
* **Newsletter Automatizada:** Fluxo de cadastro e disparo periódico de artigos técnicos e novidades.
* **Chat Interativo sobre Carreira & Portfólio:** Assistente integrado via **Spring AI** para responder dúvidas sobre as seções do site, decisões de arquitetura dos projetos e trajetória profissional.
