# Arkhron [D&D5e] — Survival & Rest v0.8.2

Responsive provision cards use full-width horizontal layouts, separate inventory quantities, wrapping labels, and color-coded effect badges. The layout adapts to all seven languages and hides disabled rule effects.

The Items directory also contains **Arkhron — Provisions**, organized by seven language folders, each containing 30 localized items in six categories. Earlier catalog folders and items are migrated without replacing existing item IDs or custom properties. Compendiums remain available independently.

## Configuração modular

Em Configurações do jogo → Survival & Rest → Configurar sobrevivência, habilite alimentação e bebida, estresse e embriaguez independentemente. A opção de exaustão por privação é uma simplificação opcional baseada no descanso longo (um dia): sem bebida +1, a partir do quinto dia consecutivo sem comida +1; bloqueia a recuperação enquanto persistir privação. Para aplicar as regras oficiais completas (quantidades por tamanho, porções parciais e calendário), deixe a opção desativada e utilize o registro de consumo com adjudicação do mestre.

Na primeira entrada do mestre, é criada a pasta **Arkhron — Survival & Rest** no diretório de Compêndios, com sete subpastas por idioma. Cada uma contém um compêndio de 30 itens (seis categorias) e um compêndio com o guia de regras naquele idioma. Os itens importados e os guias existentes são preservados; o compêndio antigo fica em Legacy. O inglês é o idioma inicial, com preferências salvas preservadas.

Módulo independente para Foundry V14 / D&D5e 5.3.0. Inspirado no conceito de administração de provisões no descanso; implementação original. Requer Arkhron Hub 0.7.0 ou posterior.

## Recursos

- Painel ao iniciar descanso curto/longo individual do personagem. A opção pode ser desativada nas configurações.
- Catálogo de 29 provisões e um cantil reutilizável, com 30 ícones originais pintados digitalmente em WebP, preço, peso e descrições narrativas em sete idiomas; disponível nos compêndios por idioma. As seis categorias são alimentos básicos, refeições, alimentos exóticos, bebidas não alcoólicas, bebidas alcoólicas e recipientes. Arraste os itens diretamente do compêndio para a ficha ou importe para o Diretório de Itens. As descrições e os itens existentes são preservados. Apenas itens marcados pelo módulo aparecem nas opções.
- Cards de provisões com quantidade e efeitos; consumo ao concluir o descanso.
- Barras de estresse e embriaguez sob os dados de vida na ficha nativa, com ajuste manual pelos usuários que controlam o personagem.
- Embriaguez (0–20): cerveja +1/−1 estresse, vinho +2/−2, destilado +3/−3, vinho nobre +4/−4, destilado envelhecido +5/−5. Descanso curto −3 e longo −9 (configuráveis) antes da bebida selecionada. As barras contínuas mudam de cor a cada estágio e destacam o estado atual. Active Effects automáticos ao alterar as barras ou finalizar o descanso, não cumulativos para estresse e cumulativos para embriaguez. Os dois conjuntos de efeitos podem ser desabilitados nas configurações.
- Isenções de alimentação e hidratação editáveis pelo mestre.
- Ambiente seguro, exposto ou hostil, configurável pelo mestre.
- Estresse como regra homebrew opcional: +1 por falta de comida/água, +1 exposto ou +2 hostil; recuperação de 1 com provisões em ambiente seguro. Limite e recuperação configuráveis.
- Conversão opcional de novos limiares de estresse em exaustão (desativada por padrão), sem substituir a recuperação nativa.
- Descansos curtos não consomem provisões por padrão. Descansos nativos continuam responsáveis pelo gasto de dados de vida, PV e recuperação de recursos.
- Os itens são debitados no hook de conclusão nativa; cancelar antes da conclusão não debita provisões. O Foundry pode ter gasto dados de vida durante seu próprio diálogo de descanso curto. O módulo não reverte operações anteriores do sistema.

Não substitui regras nativas de fome, sede, calendário nem módulos de recuperação. Não habilite junto de outro substituto de descansos sem testar conflitos. Não inclui compra automatizada, poções, condições diárias ou testes ambientais.

## Catálogo PHB 2024

Preços de alimentos, bebidas e refeições da tabela *Food, Drink, and Lodging* e de rações e odre no capítulo de equipamento das [Basic Rules 2024](https://www.dndbeyond.com/sources/dnd/br-2024/equipment). Hospedagem não é provisão. Pesos oficiais: ração 2 lb e odre cheio 5 lb. Os demais pesos, efeitos de estresse/embriaguez e preços dos extras são regras do módulo. O antigo odre cheio permanece uma provisão consumível para compatibilidade; use o novo Cantil reutilizável como recipiente.

## Cantil e provisões exóticas

O Cantil reutilizável é um contêiner nativo do D&D5e com capacidade de quatro unidades. Arraste até quatro porções de bebidas do módulo para dentro do recipiente; bebidas podem ser de tipos diferentes. O consumo durante o descanso reduz a pilha de bebida sem consumir o cantil. Pilhas acima da capacidade precisam ser divididas antes de mover.

Cinco alimentos exóticos concedem +2 a uma perícia (Percepção, Atletismo, Intimidação, Persuasão ou Furtividade) por até 8 horas de tempo do mundo ou até o próximo descanso gerenciado. O bônus é um Active Effect no personagem, não cumulativo com outros alimentos exóticos do módulo. Cinco bebidas fictícias adicionam novas combinações de preço, estresse e embriaguez. Nenhuma penalidade de embriaguez automática nesta versão.

Os itens existentes recebem peso e metadados novos; o vinho nobre passa a 10 po conforme a tabela oficial e o destilado envelhecido, extra do módulo, passa a 15 po. Preços personalizados diferentes dos antigos padrões são mantidos.

## Uso

Instale pelo manifest:

```
https://raw.githubusercontent.com/DMArkhron/Arkhron-Survival-Rest/main/module.json
```

Ou extraia a pasta `arkhron-survival` do ZIP versionado em Data/modules. Habilite o Hub e o módulo em um mundo D&D5e. Use o ícone de acampamento do Hub ou o botão nativo de descanso na ficha. Selecione provisões, ambiente (mestre) e confirme; o diálogo nativo é exibido em seguida.

O Hub utiliza a API pública `game.modules.get("arkhron-survival").api.openRest()`.

Idioma por cliente: Português, English, Español, Русский, Deutsch, Français e Italiano. Conteúdo do usuário permanece inalterado.

Testes: `node --test tests/*.test.mjs`. Teste no seu Foundry antes de usar em uma campanha ativa.
