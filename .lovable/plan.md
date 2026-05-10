## Plano de Melhoria da Tela de Simulados

Para tornar a tela de Simulados mais humana, organizada e funcional, implementaremos as seguintes melhorias:

### 1. UX e Design da Tela de Lista (SimuladosPage.tsx)
- **Cabeçalho Mais Acolhedor:** Reformular a área de resumo (stats) para usar cards com ícones mais expressivos e cores de estado mais suaves (estilo "dashboard" moderno).
- **Toolbars Inteligentes:** Organizar os filtros e ferramentas de ordenação em grupos lógicos com um visual mais limpo (usando `shadcn/ui` components de forma consistente).
- **Lista de Simulados (Grid e Lista):** Melhorar o `SimuladoCard` para destacar o status com badges mais legíveis e um layout que agrupa melhor as informações cruciais (prazo, turmas, progresso).

### 2. Humanização do Componente de Card (SimuladoCard.tsx)
- **Barra de Progresso Visual:** Adicionar uma barra de progresso simples mostrando visualmente quanto do trabalho foi concluído.
- **Hierarquia de Informações:** Melhorar a legibilidade com fontes, pesos e contrastes ajustados. Separar ações em "Principais" (Edit/PDF) e "Secundárias" (Excluir/Comunicado).
- **Estados Vazios (Empty States):** Criar estados vazios personalizados e mais ilustrativos quando não houver simulados.

### 3. Funcionalidade e Organização
- **Filtros e Ações:** Manter a facilidade de acesso, mas com um visual menos "administrativo" e mais "operacional".
- **Comportamento de Edição/Criação:** Garantir transições suaves e estados de carregamento (loaders) mais elegantes para operações que dependem de rede (criação, aprovação, geração de PDF).

### Detalhes Técnicos
- Utilizar `framer-motion` para transições de layout se possível.
- Padronizar cores e espaçamentos seguindo o design system do projeto.
- Melhorar a gestão do `state` dos filtros para evitar re-renderizações desnecessárias.
