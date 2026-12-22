# Sales & Marketing SaaS --- Engineering Docs

Version 1.0 \| 21 December 2026

This package is an implementation blueprint for a multi-tenant B2B sales
prospecting and engagement SaaS. Read in order: 1. Product requirements
2. System architecture 3. Modules and provider integrations 4. Database
design 5. API and asynchronous workflows 6. AI and agent design 7.
Security, testing and operations 8. Implementation plan

**Baseline stack:** React + Vite + JavaScript; Node.js + Express.js +
JavaScript (ES modules); PostgreSQL + Prisma; Redis + BullMQ; Socket.IO
where realtime is useful; OpenAI/Anthropic APIs; LangGraph.js only for
genuinely stateful multi-step agents; Docker + Nginx; Sentry and
structured logs.

No TypeScript, Next.js, NestJS, Kubernetes, microservices, RabbitMQ or
second database is required for MVP.

Apollo and other vendors are candidate providers, not guaranteed
capabilities. Verify official API docs, account access, pricing, rate
limits, data rights, geography and permitted use before implementation.
Our SaaS must own the data model, workflows, orchestration, customer
experience, credit ledger and analytics.
