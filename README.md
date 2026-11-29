# Observatório da Diversidade Evolutiva Humana

Site: https://mesquita1991.github.io/observatorio-diversidade-evolutiva-humana/

- Base curada original preservada integralmente em curated.html (83 observações).
- Ingestão semanal (segunda 08:37 UTC) e manual via GitHub Actions; nove rsIDs selecionados, 26 populações Phase 3.
- Dados agregados da Ensembl REST, separados de frequências publicadas e séries paleogenômicas. Não são prevalências fenotípicas nem estimativas nacionais.
- Validação de completude, duplicatas conflitantes, soma de frequências, denominadores e integridade SQLite. Falha impede nova publicação. Não inferimos N de indivíduos ou zeros ausentes.
- Respostas originais armazenadas no snapshot versionado; CSV, JSON, SQLite e HTML publicados no mesmo build.
- Execução local: python3 -m unittest discover -s tests; python3 pipeline.py --cached (base original ou último snapshot); python3 pipeline.py (rede necessária).
- Fontes: https://www.internationalgenome.org/data-portal/data-collection/phase3 ; https://rest.ensembl.org/documentation/info/variation_id ; https://doi.org/10.1038/nature15393
- A fase 3 é uma coleção histórica fixa; atualização semanal verifica mudanças na distribuição/anotação da API, não significa nova amostragem.
- Âncoras geográficas ilustrativas; sem dados individuais. Não confundir população amostral com raça.

## Correção de ingestão
A Ensembl REST usa `allele_count`. Zero derivado só é aceito em locus autossômico, com alelo alvo confirmado na montagem e em outra população da fase 3, soma de frequências igual a 1 e contagens totalizando 2N do painel. Caso contrário, o pipeline falha sem substituir o snapshot. Ver https://rest.ensembl.org/documentation/info/variation_id .

## Consolidação v2.0.1
A publicação exige reconciliação independente dos 234 pares marcador/população, denominadores autossômicos completos, 45 agrupamentos (AC/AN) e concordância com os valores curados arredondados a 0,1 ponto percentual. O manifesto SHA-256 comprova equivalência dos arquivos JSON, HTML, CSV e SQLite, e a etapa pós-deploy verifica HTTP e os hashes servidos. O escopo permanece exclusivamente 1KG Phase 3; não representa a diversidade genômica global. Não somar os cinco agrupamentos curados às 26 populações constituintes; são amostras sobrepostas. A verificação dos dados brutos é de consistência e reconciliação, não uma replicação independente do estudo original. Sete observações curadas continuam pendentes de revisão bibliográfica. A auditoria de acessibilidade ainda é pendente.

## Revisão v2.0.2
Os registros 77–83 foram conferidos em Kenny et al. (2012), DOI 10.1126/science.1217849, e Tishkoff et al. (2007), DOI 10.1038/ng1946, tabela 1. Frequências, N publicado, s e idades mantidos; IC95% de s acrescentados separadamente. scientific-review.json contém a evidência e o status atual; o campo verification é histórico e permanece intacto para auditoria dos 83 originais. O N de haplótipos não é convertido em AN. Filtros distinguem populações 1KG constituintes, superpopulações sobrepostas e estudos externos. Comparações limitadas a mesmo marcador, alelo, medida, fonte e escopo; não há agregação entre níveis. O teste automatizado de acessibilidade verifica axe WCAG A/AA, teclado e quatro viewports Chromium; não equivale a certificação integral WCAG ou teste humano com leitor de tela. Cron continua segunda 08:37 UTC; somente um evento schedule bem-sucedido comprova o disparo periódico. Não se considera execução manual como evidência de cron. Critérios de inclusão: marcador e alelo explícitos, fonte identificada, unidade e amostra definidas; rejeitar conflitos, fontes retratadas e inferência de denominadores ausentes. Sem expansão de bases.

## v2.1.0 — pesquisa e exportação
Mantém os 317 registros e o layout original. A camada research.js + research-layout.json é incorporada ao HTML no build, sem dependências em runtime. Presets, links reproduzíveis, relatórios da seleção, mapa, comparação, série temporal e atlas completo. TXT, HTML autônomo, impressão A4/PDF pelo navegador, cópia e prévia; todas as observações e campos do recorte, referências, limitações e hashes. Contraste do heatmap calculado pela luminância relativa WCAG. Testes Playwright abrangem os relatórios e downloads. Não duplica artificialmente observações nem integra novas bases.

## v2.2.0 — linguagem simples
Explicações contextuais dos filtros, atalhos, seletores e resultados; texto adaptativo por recorte, comparação, mapa, série temporal e atlas. Relatório simples padrão e modo científico completo preservado (com apêndice explicativo). Sem IA externa, sem novas bases, sem inferências individuais. Textos determinados pelas observações e regras explícitas; exportação TXT/HTML/PDF continua local. Testes de ausência de dados, comparação, série temporal, filtros, escopo e preservação da base.

## v2.3.0 — alfabetização genética verificável
Trilha Aprender, glossário de 15 conceitos, exercícios com feedback local e questões adaptadas a contagens e zeros do recorte. Referências educativas NHGRI (glossário e descritores populacionais) e IGSR. Mantém distinção entre estimativa e observação, contagem de cópias e pessoas, associação e causa, falta de informação e zero, e todos os empates nos extremos. Testes de interface incluem interação correta/incorreta, cobertura de IDs, fontes, contagens e ajuda acessível. Não constitui validação pedagógica em usuários humanos nem diagnóstico genético. Nenhum novo conjunto de dados.

## v3.0.0 — Academia Digital de Genética Humana
16 unidades introdutórias e 48 questões comentadas, diagnóstico e avaliação final com formas distintas, revisão priorizada por erros e intervalos de 1/3/7/30 dias, reavaliações desbloqueadas 7/30 dias após a primeira avaliação final. Progresso local, relatório TXT e exportação JSON; comprovante autodeclarado, sem acreditação. Dois laboratórios fictícios (cruzamento de um gene e seleção proporcional), separados dos dados observados. Critérios iniciais de conclusão definidos pelo projeto, não validados pedagogicamente. A avaliação inicial/final não é teste psicométrico validado; diferença descritiva não comprova efeito causal. Sem coleta remota de respostas.
Para estudo piloto voluntário: protocolo prévio, consentimento, critérios de inclusão, avaliação de equivalência das formas, perdas de acompanhamento, análise pareada e IC; avaliação ética conforme finalidade. Não há resultados de eficácia, retenção ou conclusão em participantes reais. A base original de 317 registros permanece intacta.

A primeira avaliação final é imutável no histórico local; novas tentativas podem habilitar o comprovante com 14/16. Alternativas são embaralhadas. O teste automatizado de reavaliação usa relógio simulado; não representa retenção real. Itens de avaliação também integram o banco de prática; há risco de familiaridade, e as formas não foram calibradas.
