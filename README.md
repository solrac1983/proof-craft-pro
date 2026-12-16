# Prova Fácil

Abaixo vai um **desenho de sistema (produto + regras + arquitetura)** para coordenadores criarem demandas de provas online, professores montarem as provas e a coordenação **gerar PDF pronto para impressão** — com editor estilo Word, imagens, fórmulas e banco de questões/provas com tags + notificações por e-mail.

---

## 1) Perfis e permissões (RBAC)

**Papéis**

* **Professor**

  * Recebe demandas

  * Cria/edita provas a partir de modelo

  * Usa banco de provas/questões (buscar, reutilizar)

  * Submete prova para revisão/aprovação

* **Coordenador**

  * Cria demanda por professor/turma/disciplina/prazo

  * Vincula turmas e disciplinas aos professores

  * Cria/gerencia **modelos** (prova e cabeçalho)

  * Revisa e aprova provas

  * Gera PDF para impressão (com versão final)

* **Diretor**

  * Visão macro (status, relatórios, auditoria)

  * Pode aprovar versões finais (opcional)

  * Pode gerenciar coordenadores (opcional)

**Regras**

* Coordenador **não edita conteúdo** da prova (por padrão). Ele aprova/reprova e pede ajuste.

* Prova tem **versionamento**: rascunho → enviada → revisada → aprovada → “final” (PDF).

---

## 2) Cadastros obrigatórios (entidades)

1. **Cadastro de Professores**

   * Nome, e-mail, telefone (opcional)

   * Disciplinas habilitadas

   * Turmas vinculadas (por coordenação)

   * Status (ativo/inativo)

2. **Cadastro de Coordenadores**

   * Nome, e-mail

   * Unidade/Escola

   * Permissões (ex.: gerenciar modelos, aprovar, etc.)

3. **Cadastro de Diretores**

   * Nome, e-mail

   * Unidades sob gestão (se houver)

4. **Cadastro de Turmas**

   * Nome/identificador (ex.: 2ºA)

   * Série/ano

   * Turno (opcional)

   * Unidade

5. **Cadastro de Disciplinas**

   * Nome (Matemática, Química etc.)

   * Área (opcional)

   * Tags padrão sugeridas (opcional)

**Vínculos feitos pela coordenação**

* Professor ↔ Turmas

* Professor ↔ Disciplinas

---

## 3) Fluxo principal do sistema (de ponta a ponta)

### A) Coordenador cria uma demanda

Campos:

* Professor responsável

* Turma(s)

* Disciplina

* Tipo de prova (mensal, bimestral, simulado…)

* Data de aplicação (opcional)

* **Prazo final**

* Modelo de prova (opcional)

* Modelo de cabeçalho (por turma/unificado)

* Observações (instruções)

Ações:

* Ao criar: **dispara e-mail** para o professor + cria lembretes automáticos.

### B) Professor monta a prova no editor “tipo Word”

* Abre a demanda → “Criar prova”

* Escolhe:

  * Modelo de prova (estrutura: seções, instruções, formatação)

  * Cabeçalho (unificado ou por turma)

  * Banco de questões/provas para reutilizar

* Monta conteúdo com:

  * Texto rico (negrito, alinhamento, listas, tabelas)

  * Imagens no corpo (arrastar/soltar)

  * Fórmulas matemáticas e químicas

  * Numeração automática de questões

  * Campos como: Nome do aluno, Turma, Data (para impressão)

### C) Submissão + revisão

* Professor: “Enviar para revisão”

* Coordenador: Aprovar / Solicitar ajustes (com comentários)

* Tudo com histórico e versão.

### D) Geração de PDF (impressão)

* Coordenador (ou diretor): “Gerar PDF final”

* Opções:

  * PDF por turma (se cabeçalho varia)

  * PDF unificado

  * Com/sem gabarito

  * Com marca d’água (opcional)

  * Padrão de margens e paginação

* PDF fica salvo e versionado.

---

## 4) Editor completo estilo Word (decisão técnica)

Você tem 2 caminhos bons (recomendação prática):

### Opção 1 (mais “Word-like” e robusta): **CKEditor 5**

* Editor rico completo (tabelas, colagem do Word, imagens, estilos)

* Plugins para **equações** (MathType / Wiris) ou LaTeX via plugin

* Ótimo para UX “professor-friendly”

### Opção 2 (mais flexível e moderno): **TipTap / ProseMirror**

* Excelente para criar recursos customizados:

  * bloco de questão

  * numeração automática

  * banco de questões “arrastar para a prova”

* Equações via KaTeX/MathJax

* Requer mais trabalho de produto/engenharia

**Requisito crítico**: “fórmulas químicas e matemáticas”

* Matemática: **LaTeX + KaTeX/MathJax**

* Química:

  * ou via LaTeX (mhchem) no renderer

  * ou plugin específico (dependendo do editor)

**Minha recomendação para MVP confiável**: **CKEditor 5 + plugin de equações (Wiris/MathType)**, e no back-end converter para PDF com fidelidade.

---

## 5) Modelos (templates) que você pediu

### 1) Modelos de provas

* Estrutura pronta:

  * instruções

  * seções (Objetiva / Discursiva)

  * formatação padrão

  * campos dinâmicos: {TURMA}, {DISCIPLINA}, {PROFESSOR}, {DATA}

### 2) Modelos de cabeçalho

* **Por turma** (ex.: 1ºA com logo e informações específicas)

* **Unificado** (um cabeçalho padrão da escola)

* Cabeçalho pode ser:

  * Texto editável

  * **Imagem anexada** (logo/brasão) + alinhamento e tamanho

  * Campo para “Nome do aluno” e “Número”

---

## 6) Banco de provas/questões com tags (pesquisa e reaproveitamento)

### Estrutura recomendada

* **Questão (item)**: enunciado + alternativas (se for objetiva) + resposta + explicação (opcional) + dificuldade + tags

* **Prova (documento)**: conjunto de questões + tags + metadados

### Tags e filtros

* Tags: “frações”, “2º grau”, “estequiometria”, “interpretação”

* Filtros:

  * Disciplina

  * Série/ano

  * Turma (opcional)

  * Dificuldade

  * Tipo (objetiva/discursiva)

  * Autor

  * Data de criação

* Busca:

  * por texto (full-text)

  * por tags (autocomplete)

### Como vincula na prova nova

* Painel lateral “Banco”

* Arrastar a questão para dentro do documento

* Ao inserir: permite “inserir como cópia” (não altera original) ou “referenciar” (avançado)

---

## 7) Notificações por e-mail (demandas e prazos)

Eventos que disparam e-mail:

1. **Demanda criada** para professor

2. **Lembretes automáticos** (ex.: 7 dias antes, 3 dias antes, 1 dia antes, no dia)

3. **Mudança de status**:

   * “Enviado para revisão”

   * “Ajustes solicitados”

   * “Aprovado”

4. **Prazo alterado**

Boas práticas:

* Envio via provedor (SendGrid, Amazon SES, Mailgun)

* Fila/worker para não travar o sistema (ex.: BullMQ/Redis, RabbitMQ, SQS)

* Logs de envio + tentativas + “re-enviar”

---

## 8) Experiência (amigável e intuitivo)

### Painéis principais

* **Professor**

  * “Minhas demandas” (cards com prazo e status)

  * “Criar/editar prova” (um clique)

  * “Banco de questões”

* **Coordenador**

  * “Criar demanda”

  * “Demandas em andamento” (por professor/turma/prazo)

  * “Aprovações pendentes”

  * “Modelos”

  * “Relatórios”

* **Diretor**

  * “Visão geral” (KPIs simples: em dia/atrasadas/aprovadas)

### UX que reduz erro

* Validação de campos

* Autosave no editor

* Histórico de versões

* Comentários por trecho (opcional) ou comentários gerais

---

## 9) Geração de PDF (com fidelidade)

Abordagens que funcionam bem:

1. **HTML → PDF com Chrome Headless (Puppeteer)**

* Alta fidelidade com CSS de impressão

* Suporta paginação, cabeçalho/rodapé, quebra de página

* Ótimo para layouts “de prova”

2. Alternativa Python: **WeasyPrint**

* Bom, mas às vezes sofre com CSS avançado dependendo do conteúdo

Recomendação: **Puppeteer** para impressão estável.

Recursos de impressão:

* Numeração de páginas

* Margens e espaçamento

* “Evitar quebrar questão no meio”

* Cabeçalho repetido (por página, se necessário)

* QR interno da versão (opcional) para rastrear

---

## 10) Modelo de dados (alto nível)

* User (id, nome, email, role, status)

* TeacherProfile (user_id, …)

* CoordinatorProfile (user_id, …)

* DirectorProfile (user_id, …)

* ClassGroup/Turma (id, nome, serie, turno, unidade)

* Subject/Disciplina (id, nome, area)

* TeacherClass (teacher_id, class_id)

* TeacherSubject (teacher_id, subject_id)

* Demand (id, coordinator_id, teacher_id, subject_id, deadline, notes, status, created_at)

* Exam (id, demand_id, version, content_json/html, header_template_id, status, submitted_at, approved_at)

* TemplateExam (id, nome, content_base)

* TemplateHeader (id, nome, escopo: unificado/turma, class_id?, content + image)

* QuestionBankItem (id, subject_id, grade, content, answer, tags, author_id)

* ExamTag / QuestionTag (tag_id, exam_id/question_id)

* NotificationLog (id, user_id, type, status, sent_at, payload)

---

## 11) MVP (primeira versão que já resolve) vs Evoluções

### MVP (recomendado)

* Cadastros + vínculos (professor/turma/disciplina)

* Demandas com prazo e status

* Editor rico com imagens e equações

* Modelos de prova e cabeçalho (com imagem)

* Banco de questões com tags e busca

* PDF final

* E-mails: demanda criada + lembretes + mudanças de status

### V2 (quando estabilizar)

* Gabarito automático

* Versão para aplicação online (aluno responder no sistema)

* Rubricas para discursivas

* Exportação para plataformas externas

* Comentários por trecho no editor

* Analytics por disciplina/competência

---

## 12) Stack sugerida (prática e comum)

* **Front-end**: React / Next.js

* **Editor**: CKEditor 5 (ou TipTap se quiser custom pesado)

* **Back-end**: Node.js (NestJS/Express) ou Django

* **Banco**: PostgreSQL

* **Busca**: PostgreSQL full-text (MVP) → Elastic/OpenSearch (se crescer)

* **Arquivos (imagens)**: S3 compatível (AWS S3 / MinIO)

* **Fila de e-mail**: Redis + BullMQ (ou SQS)

* **PDF**: Puppeteer (Chrome Headless)

This project was built with [Lovable](https://lovable.dev).

## Build with Lovable

Continue developing this project in the [Lovable editor](https://lovable.dev/projects/74773247-85bb-49d0-8a36-e52d7ae0be8e).

- **Ship faster**: describe what you want to build and Lovable handles the code.
- **Stay in sync**: every change made in Lovable is committed straight to this repository.
- **Full ownership**: this code is yours. Push to `main` on GitHub and your changes sync back into Lovable, ready for your next prompt.

## Development

Prefer working locally? You need Node.js and npm — [install with nvm](https://github.com/nvm-sh/nvm#installing-and-updating).

```sh
git clone <this-repository-url>
cd <repository-name>
npm i
npm run dev
```
