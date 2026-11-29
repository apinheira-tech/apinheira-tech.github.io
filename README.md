# Portfólio de Simone Pinheiro | MVP Front-End

Portfólio profissional de **Simone Pinheiro**, Desenvolvedora Back-end Java Sênior / Software Engineer. A aplicação apresenta sua trajetória técnica, estudos de caso de arquitetura distribuída, artigos técnicos e iniciativas de comunidade.

🔗 **[ACESSE O PORTFÓLIO AO VIVO](https://apinheira-tech.github.io "Portfólio de Simone Pinheiro")**

## Estrutura do projeto

* `index.html`: estrutura e conteúdo da página.
* `style.css`: estilos e layout responsivo.
* `script.js`: interações e inicialização dos diagramas Mermaid.
* `img/`: marca do cabeçalho, favicon e imagem Open Graph usada nas prévias de compartilhamento.
* `docs/openapi.yaml`: contrato OpenAPI 3.1 planejado para a futura API Spring Boot.
* `docs/`: visualizador Swagger UI do contrato. A documentação é estática e não representa endpoints implantados.

## Contrato OpenAPI

* **Visualização publicada:** [apinheira-tech.github.io/docs/](https://apinheira-tech.github.io/docs/)
* **Arquivo da especificação:** [docs/openapi.yaml](./docs/openapi.yaml)
* **Imagem de prévia para compartilhamento:** [docs/swagger-preview.png](./docs/swagger-preview.png)

O contrato documenta cenários de sucesso e erros esperados para solicitações de orçamento, inscrições de comunidade, newsletter com double opt-in e assistente. Os endpoints ainda não existem: o Swagger UI mantém as operações de teste desabilitadas para evitar chamadas que aparentem funcionar sem backend.

## Solicitação de orçamento

A seção `#orcamento` valida os campos no navegador, mas, enquanto o endpoint Spring não estiver configurado, **não envia nem armazena os dados**. O destino fica intencionalmente desabilitado em `script.js` (`quoteApiEndpoint`).

Ao integrar a API:

* Disponibilize o endpoint somente por HTTPS, preferencialmente na mesma origem, e injete um token CSRF vinculado à sessão em `<meta name="csrf-token">` quando usar autenticação por cookie.
* Valide novamente tamanho, formato e valores permitidos no servidor; aplique rate limiting e controles anti-spam também no back-end. As proteções do navegador podem ser contornadas.
* Trate o resumo como entrada não confiável. Use consultas parametrizadas/prepared statements; não concatene valores em SQL nem insira conteúdo do usuário em HTML. JSON e delimitadores, isoladamente, não evitam SQL injection, XSS ou prompt injection.
* Não inclua segredos no JavaScript. Retorne respostas sem detalhes internos e configure CORS para origens explicitamente autorizadas, se a API não for same-origin.

Configure uma Content Security Policy (CSP) como **cabeçalho HTTP** no servidor de hospedagem/API, ajustada às origens realmente usadas em produção. O GitHub Pages não permite definir esses cabeçalhos; uma política adicionada por `<meta>` é limitada e pode bloquear o Tailwind, Mermaid ou o tradutor externos usados atualmente. Para uma CSP mais estrita, migre esses recursos para assets próprios/build local e remova scripts inline antes de aplicar a política.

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
* **Formulário de solicitação de orçamento:** Conectar o formulário já disponível na seção `#orcamento` a um endpoint Spring Boot para validar e armazenar solicitações com segurança e, posteriormente, notificar sobre novos pedidos. No MVP atual, o formulário apenas valida os campos e não transmite nem persiste dados.
* **Newsletter Automatizada:** Fluxo de cadastro e disparo periódico de artigos técnicos e novidades.
* **Chat Interativo sobre Carreira & Portfólio:** Assistente integrado via **Spring AI** para responder dúvidas sobre as seções do site, decisões de arquitetura dos projetos e trajetória profissional.
