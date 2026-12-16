# SmartTest em homologação local

Execute iniciar.cmd no Windows. O aplicativo abre em http://127.0.0.1:8080/login e usa apenas o backend local. Mantenha a janela aberta e encerre com Ctrl+C. Não abra duas instâncias sobre o mesmo banco.

O modo de homologação usa o frontend completo do projeto com Tinbase 0.25.0 e PostgreSQL embarcado (PGlite). Destina-se a dados fictícios, em uma única máquina. O aplicativo padrão na raiz continua com a configuração original. Não execute npm run dev na raiz para testar o banco local.

## Acesso

A senha gerada para os perfis de teste aparece no terminal ao iniciar e fica em runtime/senha.txt. Se alterar uma senha pelo aplicativo, use a nova no próximo login.

| Conta | Uso |
| --- | --- |
| admin@escola.test | Cadastros, avaliações, simulados, correção e relatórios |
| professor@escola.test | Provas atribuídas, entrega e turmas |
| coordinator@escola.test | Coordenação e simulados |
| superadmin@escola.test | Empresas, usuários e financeiro |

## Roteiro de teste

1. Entre com a conta admin e abra Simulados → Correções → Simulado de homologação.
2. Ative pesos e informe 3 para Matemática e 1 para Português.
3. Lance as respostas A e D para Ana Lima. O gabarito é A e B. A nota esperada é 75% e 7,5 no boletim.
4. Lance novamente com A e B. Confira 100%, o histórico e a nota 10.
5. Em Avaliações, crie uma demanda vinculada a Teste professor. Entre como professor, edite e entregue. Volte à conta admin para aprovar.
6. Para testar mensagens entre contas, use outro perfil de navegador ou uma janela privada.
7. O link de pagamento gerado pelo superadministrador simula uma baixa local. Expira em 15 minutos ou ao reiniciar o servidor. Nenhum pagamento externo é criado.

## Dados e testes

- runtime/db contém o banco. runtime/files contém arquivos. runtime/secret assina sessões. Faça cópia da pasta runtime inteira com o servidor parado. Não a publique.
- As migrações vêm de ../supabase/migrations. Há uma publicação local de Realtime e uma política em local.sql para envio de prova pelo professor responsável. Nenhuma alteração é aplicada ao Supabase em nuvem.
- Instalação neste computador já preparada com Node.js 26. Para reinstalar em outra máquina com Node.js 26, instale as dependências da raiz e execute npm ci e npm run build dentro de homologacao.
- Pare o servidor antes de executar npm test nesta pasta. A suíte usa banco em memória na mesma porta e testa a interface com jsdom. npm run check testa a inicialização e encerra o servidor. npm run build recompila o frontend depois de mudanças.
- Pagamentos e e-mail são locais de desenvolvimento. Não há processamento bancário, webhook externo, envio de e-mails reais ou importação dos usuários e arquivos de produção. Extensões, agendamentos e políticas devem ser revalidados antes de qualquer implantação externa.

## IA local

Ao abrir iniciar.cmd, aguarde a mensagem "IA local pronta". O servidor carrega o Qwen3-VL-2B-Instruct Q8_0 e o projetor de visão com llama.cpp b13373 em CPU. As requisições de inferência vão para 127.0.0.1 na porta 11439. Feche o sistema com Ctrl+C para encerrar os dois processos. A opção SMARTTEST_MODELO_LOCAL fica reservada para quem deseja substituir esse modelo por um serviço local na porta 11434. Deixe a variável sem valor para usar o modelo instalado.

### Gerar uma prova ou um simulado

1. Entre como admin@escola.test com a senha exibida no terminal. Abra o Banco de Questões ou o editor de uma prova e escolha a geração por IA.
2. Informe um texto curto, selecione duas questões objetivas e inicie a geração. Para reduzir o tempo na CPU, comece com uma ou duas questões por vez.
3. Verifique conceitos, alternativas, explicações e gabarito. Edite os itens antes de inserir. No editor de uma disciplina do simulado, use a geração de questões e confira o gabarito antes de liberar a avaliação.
4. Para testar a leitura, acesse Simulados → Correções e escolha Simulado de homologação. Defina os pesos 3 e 1. Em Lançar Resultado, selecione o arquivo fixtures/duas-colunas.jpg. Ele tem A e D marcadas. Escolha Ana Lima, compare a imagem com cada resposta e ajuste o que estiver incorreto. Marque a confirmação e salve. O resultado esperado é 75% e nota 7,5.
5. Na correção em lote, selecione o aluno de cada folha e confira todas as respostas em cada cartão. A confirmação é desfeita quando o aluno ou as respostas mudam. Para testar os outros cartões, use um simulado com cinco questões. O vertical contém C, A, E, B, D. O de revisão contém D, dupla marcação B/C, branco, E, A.

O modelo pode errar mesmo em imagens nítidas. Não use uma nota sugerida sem conferir o cartão, especialmente em respostas em branco ou duplas. O modelo não transcreve áudio. A identificação do aluno é manual na leitura com o modelo instalado.

### Manutenção

Os binários e pesos ficam em homologacao/runtime/ai, fora do Git. Para reinstalar em Windows x64, entre em homologacao, pare o servidor e execute npm run install:ai. Essa etapa requer internet para baixar arquivos ausentes. As hashes SHA-256 são conferidas antes da utilização.

Com a porta 8080 livre, npm run test:ai executa o teste em banco temporário e grava runtime/ai/report.json. O comando retorna falha quando qualquer marcação diverge, mesmo se a geração e a correção de outro cartão tiverem funcionado. Os resultados dos testes automáticos não aparecem no banco persistente da escola.
