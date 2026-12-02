# Portfólio de Simone Pinheiro | MVP Front-End

Portfólio profissional de **Simone Pinheiro**, Desenvolvedora Back-end Java Sênior / Software Engineer. A aplicação apresenta sua trajetória técnica, estudos de caso de arquitetura distribuída, artigos técnicos e iniciativas de comunidade.

🔗 **[ACESSE O PORTFÓLIO AO VIVO](https://apinheira-tech.github.io "Portfólio de Simone Pinheiro")**

## Estrutura do projeto

* `index.html`: estrutura e conteúdo da página.
* `style.css`: estilos e layout responsivo.
* `script.js`: interações e inicialização dos diagramas Mermaid.
* `img/`: marca do cabeçalho, favicon PNG de fallback e imagem Open Graph usada nas prévias de compartilhamento.
* `favicon.ico`: favicon multi-resolução na raiz, para navegadores que procuram automaticamente o ícone convencional do site.
* `docs/openapi.yaml`: contrato OpenAPI 3.1 planejado para a futura API Spring Boot.
* `docs/`: visualizador Swagger UI do contrato. A documentação é estática e não representa endpoints implantados.

## Contrato OpenAPI

* **Visualização publicada:** [apinheira-tech.github.io/docs/](https://apinheira-tech.github.io/docs/)
* **Arquivo da especificação:** [docs/openapi.yaml](./docs/openapi.yaml)
* **Imagem de prévia para compartilhamento:** [docs/swagger-preview.png](./docs/swagger-preview.png)

O contrato documenta cenários de sucesso e erros esperados para solicitações de orçamento, inscrições de comunidade, newsletter com double opt-in e assistente. Os endpoints ainda não existem: o Swagger UI mantém as operações de teste desabilitadas para evitar chamadas que aparentem funcionar sem backend.

## Solicitação de orçamento

A seção `#orcamento` agora tem duas etapas. A primeira reúne PF/PJ, organização e responsável contratante, contato por e-mail/telefone, área de atuação, origem de como a pessoa conheceu o portfólio, prazo e faixas opcionais. Ao selecionar “Outra área” ou “Outro” na origem, é necessário descrever a opção. A segunda etapa reúne o problema/desafio, tipo de serviço ou escopo e detalhes adicionais da solicitação. A autorização opcional para lembretes por e-mail vem desmarcada e não bloqueia o formulário. A validação no navegador é apenas para experiência de uso; com os endpoints não configurados em `script.js`, a demonstração informa que os dados **não são enviados nem armazenados**. Não registra payloads pessoais no console e não cria IDs locais que aparentem confirmar um lead.

O fluxo futuro usa `POST /api/v1/quote-leads` ao concluir a etapa 1, recebendo do servidor o identificador do lead; a etapa 2 envia `POST /api/v1/quote-requests` com esse ID. O recurso lead tem um ciclo de vida próprio porque pode permanecer incompleto e, somente se a pessoa autorizar, entrar numa sequência de até três lembretes (24h, 72h e 7 dias). `POST /api/v1/quote-leads/{leadId}/follow-up-opt-out` representa a retirada da autorização. O serviço futuro deve parar lembretes ao concluir a solicitação, retirar a autorização ou quando o lead deixar de ser elegível. Swagger continua sendo contrato; essas rotas não estão implementadas.

O aviso do formulário é uma informação preliminar, não uma política de privacidade completa nem uma garantia de conformidade legal. Antes de ativar coleta persistente ou e-mails, definir e publicar a identidade/canal do controlador, finalidade e fundamento jurídico aplicável, dados e destinatários, retenção/exclusão, direitos dos titulares, registro da autorização e processo de retirada. A sequência deve ser estritamente relacionada ao pedido, sem transformar a autorização opcional em consentimento geral de marketing. Confirmar o desenho com orientação jurídica/privacidade adequada antes de operar com dados reais.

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
        Actions["GitHub Actions agendado<br/>(consulta e atualiza JSON)"]
        Feed[("Feed JSON estático<br/>publicado no GitHub Pages")]
        Instagram["Instagram Graph API"]
        DB[("PostgreSQL<br/>Conteúdos & Eventos")]

        API --> Chat
        API --> News
        Actions --> Instagram
        Actions --> Feed
        API --> DB
    end

    GH -. "Integração REST / SSE (Em breve)" .-> API
    GH --> Feed

    style MVP fill:#0E121B,stroke:#4169E1,stroke-width:2px,color:#F3F4F6
    style V2 fill:#0E121B,stroke:#00B4D8,stroke-width:2px,stroke-dasharray: 5 5,color:#F3F4F6
    style GH fill:#111827,stroke:#4169E1,color:#fff
    style API fill:#111827,stroke:#00B4D8,color:#fff
    style Chat fill:#1E293B,stroke:#38BDF8,color:#fff
    style News fill:#1E293B,stroke:#38BDF8,color:#fff
    style Actions fill:#1E293B,stroke:#38BDF8,color:#fff
    style Feed fill:#07090E,stroke:#00B4D8,color:#fff
    style Instagram fill:#111827,stroke:#4169E1,color:#fff
    style DB fill:#07090E,stroke:#4169E1,color:#fff
```

---

## 🚀 Próximos Passos (Back-end Java)

* **API Centralizadora (Spring Boot):** Facilitar a inscrição em eventos, mentorias e centralizar os conteúdos das comunidades (**#DebugTech**, **Coders.java** e **EngineersGirls**).
* **Feed automático do Instagram de EngineersGirls (possibilidade a avaliar):** Investigar se um workflow agendado do **GitHub Actions** pode consultar a **Instagram Graph API** e atualizar um arquivo JSON estático publicado pelo GitHub Pages com as três publicações mais recentes. O site poderia continuar inteiramente estático e ler esse arquivo; a atualização seria periódica, não em tempo real, e não exigiria manter um servidor Spring Boot sempre ligado.
  * **Viabilidade técnica ainda não confirmada:** verificar requisitos vigentes da Meta, tipo de conta compatível, permissões, aprovação do aplicativo e disponibilidade/validade do token. Acesso à API não é garantido apenas por armazenar credenciais no GitHub.
  * **Custo ainda não confirmado:** revisar os limites e termos atuais do GitHub Actions e da Meta para este repositório e volume de uso. A opção pode caber nas cotas gratuitas, mas isso não é garantido e os limites podem mudar.
  * Guardar credenciais somente em **GitHub Actions Secrets**; nunca publicá-las no HTML, JavaScript ou JSON. Restringir permissões do workflow e definir tratamento para falha da consulta sem apagar o último feed válido.
  * Como alternativa futura, se for necessário consultar sob demanda ou oferecer uma API, avaliar um serviço separado, por exemplo em **Java com Spring Boot**, hospedado em um provedor. Isso adiciona configuração, operação e possível custo de hospedagem.
  * Até a viabilidade ser verificada e a automação implementada, manter o link para o perfil do Instagram; o feed automático ainda não está disponível.
* **Formulário de solicitação de orçamento:** Conectar o formulário já disponível na seção `#orcamento` a um endpoint Spring Boot para validar e armazenar solicitações com segurança e, posteriormente, notificar sobre novos pedidos. No MVP atual, o formulário apenas valida os campos e não transmite nem persiste dados.
* **Newsletter Automatizada:** Fluxo de cadastro e disparo periódico de artigos técnicos e novidades.
* **Chat Interativo sobre Carreira & Portfólio:** Assistente integrado via **Spring AI** para responder dúvidas sobre as seções do site, decisões de arquitetura dos projetos e trajetória profissional.
