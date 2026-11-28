# Forja — app de treino híbrido pessoal

## Sobre quem usa
- Dono e único usuário: 21 anos, 174 cm, 87 kg, iniciante em corrida e musculação.
- **Não sabe programar.** Explique cada passo em português simples, sem jargão. Antes de mudanças grandes, diga em 2–3 frases o que vai fazer.
- Treina à noite, 5–6x por semana, na academia do condomínio.
- Objetivo: equilibrar perda de gordura e ganho de massa.

## Regras do projeto
- Todo o texto do app em **português do Brasil**.
- **Mobile first**: desenhado para celular (largura 360–430 px). Botões grandes, fáceis de tocar com a mão suada.
- **Stack simples, sem etapa de build**: HTML + CSS + JavaScript puro (módulos ES). Sem React, sem npm obrigatório para rodar.
- **PWA**: `manifest.json` + service worker, para funcionar offline e poder ser adicionado à tela inicial do celular.
- **Dados salvos no aparelho** (IndexedDB ou localStorage), com botão "Exportar dados" e "Importar dados" (arquivo .json) nas Configurações.
- Construa **uma funcionalidade por vez**. Depois de cada uma: teste no navegador em tamanho de celular, corrija erros e faça um commit no git com mensagem em português.
- Se algo precisar de decisão minha, pergunte antes.

## Design
- **Tema escuro + verde-limão neon.**
  - Fundo: `#0A0B0D` com brilhos neon desfocados bem suaves.
  - Destaque: `#C6FF3D` (verde-limão). Secundárias para a aura: azul `#3DD6FF`, roxo `#A66BFF`, dourado `#FFC93D`.
  - Texto: `#F2F4F5`; texto secundário: `#8A9099`.
- **Cartões de vidro fosco (glassmorphism)**: fundo translúcido, `backdrop-filter: blur`, borda fina clara, cantos arredondados (20 px).
- **Fonte limpa e moderna**, arredondada e legível (ex.: Inter, Manrope ou a fonte do sistema).
- **Animações equilibradas**: rápidas no dia a dia, especiais só nos momentos importantes. Respeitar `prefers-reduced-motion`.
- **Faíscas de forja** saindo do botão ao concluir uma série.
- **Timer "tanque"**: a tela se enche de verde e vai esvaziando conforme o tempo passa.
- **Barra de navegação inferior** fixa: Hoje · Treino · Corrida · Progresso · Perfil.
- **Tela de abertura**: logo (bigorna com chama verde-limão) surgindo com faíscas.
- **Saudação por horário**: "Bom dia", "Boa tarde", "Boa noite, hora de forjar".
- **Logo/ícone**: bigorna estilizada com uma chama verde-limão (SVG original).

## Plano de treino (dados do app)

### Semana
| Dia | Treino |
|---|---|
| Segunda | Musculação A (inferior) |
| Terça | Corrida intervalada |
| Quarta | Musculação B (superior) |
| Quinta | Corrida intervalada |
| Sexta | Musculação C (corpo inteiro) |
| Sábado | Opcional: corrida ou caminhada leve |
| Domingo | Descanso (alongamento e mobilidade) |

Se faltar um treino, **ele passa para o dia seguinte** (a sequência é empurrada, nada se perde).

### Equipamentos disponíveis
Polia, banco de supino, agachamento fixo (Smith), barra W, halteres de 1 a ~12 kg, cadeira extensora, banco, steps.

### Treino A — Inferior
| Exercício | Equipamento | Séries x reps | Descanso | Substituto |
|---|---|---|---|---|
| Agachamento | Smith | 3x10 | 90 s | Agachamento goblet com halter |
| Stiff | Halteres | 3x10 | 90 s | Terra romeno com barra W |
| Subida no step | Step + halteres | 3x10 cada perna | 60 s | Afundo com halteres |
| Cadeira extensora | Extensora | 3x12 | 60 s | Agachamento búlgaro no banco |
| Panturrilha sentado | Banco + halter nos joelhos | 3x15 | 45 s | Panturrilha em pé no step |
| Prancha | Chão | 3x30 s | 45 s | Prancha lateral |

### Treino B — Superior
| Exercício | Equipamento | Séries x reps | Descanso | Substituto |
|---|---|---|---|---|
| Supino reto | Banco + halteres | 3x10 | 90 s | Flexão de braço |
| Remada baixa | Polia | 3x12 | 90 s | Remada unilateral com halter |
| Desenvolvimento sentado | Banco + halteres | 3x10 | 60 s | Elevação lateral |
| Puxada frontal / remada unilateral | Polia ou halter | 3x12 | 60 s | Pullover com halter |
| Rosca direta | Barra W | 3x12 | 60 s | Rosca alternada com halteres |
| Tríceps na polia | Polia | 3x12 | 60 s | Tríceps francês com halter |

### Treino C — Corpo inteiro
| Exercício | Equipamento | Séries x reps | Descanso | Substituto |
|---|---|---|---|---|
| Agachamento goblet | Halter | 3x12 | 90 s | Agachamento no Smith |
| Supino inclinado | Banco + halteres | 3x10 | 90 s | Supino reto com halteres |
| Remada unilateral | Banco + halter | 3x10 cada lado | 60 s | Remada baixa na polia |
| Terra romeno | Barra W | 3x10 | 90 s | Stiff com halteres |
| Panturrilha em pé (descida em 3 s) | Step | 3x12 | 45 s | Panturrilha sentado |
| Abdominal | Polia ou chão | 3x15 | 45 s | Crunch no chão |

### Regras de carga
- Terminar a série sentindo que ainda faria mais 2 repetições.
- Fez todas as séries no topo das repetições → sugerir aumentar a carga na próxima vez.
- Primeiras 2 semanas: 2 séries por exercício em vez de 3.
- Aquecimento: 5 min de caminhada ou step + 1 série leve do primeiro exercício.

### Corrida (ritmo leve ~7 km/h, sempre 5 min caminhando antes e depois)
| Semanas | Bloco | Repetições |
|---|---|---|
| 1–2 | 1 min correndo / 2 min caminhando | 6x |
| 3–4 | 2 min correndo / 2 min caminhando | 6x |
| 5–6 | 3 min correndo / 1,5 min caminhando | 5x |
| 7–8 | 5 min correndo / 1 min caminhando | 4x |

**Check da panturrilha**: no dia seguinte a cada corrida, o app pergunta "A panturrilha doeu hoje?". Só avança de etapa se a resposta for "não" em todas as corridas da semana; se doer, repete a semana. Mostrar sinais de alerta (dor aguda, dor ao apertar um ponto, inchaço, dor em repouso) com recomendação de procurar fisioterapeuta.

### Rotina
- Água: meta de 3 L por dia, botões rápidos de +250 ml e +500 ml.
- Sono: registrar horas dormidas; meta de 7–9 h; dormir às 23h.

## Funcionalidades

### Etapa 1 — essencial
1. Estrutura do app, design (cores, vidro fosco, fonte), barra inferior, tela de abertura e saudação.
2. **Painel do dia (Hoje)**: cartões de treino do dia, água, sono e desafio da semana.
3. **Treino**: aquecimento guiado, lista de exercícios, registrar carga e reps por série (lembrando a carga da última vez), timer de descanso "tanque" automático, faíscas ao concluir série.
4. **Modo foco**: tela cheia só com o exercício atual, série e timer.
5. **Como executar**: dicas curtas de postura e erros comuns em cada exercício.
6. **Trocar exercício** pelo substituto e **Modo academia cheia** (reordenar exercícios conforme aparelhos livres).
7. **Notas no treino** e **resumo pós-treino** (volume total, tempo, o que melhorou).
8. **Corrida**: timer de intervalos com bipes e vibração + GPS medindo distância e ritmo (com a tela ligada) + check da panturrilha.
9. **Alongamento no dia de descanso**: rotina curta guiada de mobilidade e panturrilha.
10. Água, sono, configurações e exportar/importar dados.

### Etapa 2 — motivação e visual
1. **Avatar atleta estilizado** (SVG original), que evolui por rank: músculos e postura, equipamento (tênis, faixa, luvas, medalha) e **aura de energia em chamas subindo, estilo anime** (verde → azul → roxo → dourado). Criar um visual próprio, sem copiar personagens existentes.
2. **XP e ranks**: Iniciante → Atleta → Elite → Lenda, com barra de XP.
3. **Conquistas**: corrida (5 min sem parar, 20 min contínuos, primeiros 5 km), força (dobrar carga inicial, 10 recordes), constância (7/30/100 dias de sequência, 50 treinos), rotina (7 dias batendo a água, 7 noites com 7 h+).
4. **Recordes pessoais** com destaque.
5. **Sequência diária** (alongar no dia de descanso também conta).
6. **Desafios semanais**: um de corrida e um surpresa sorteado toda segunda, valendo XP bônus.
7. **Relatório de domingo**, **mapa de calor** do ano e **histórico** de treinos.
8. **Card para story** (9:16) com avatar e números do treino, para baixar como imagem.
