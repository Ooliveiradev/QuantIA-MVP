# Premissas estruturais preliminares

O QuantIA só gera vigas, pilares, concreto, aço e fôrmas paramétricos quando o usuário confirma explicitamente a estimativa no upload e o escopo inclui estrutura. A área dos ambientes informa uma hipótese geométrica, não uma leitura do projeto estrutural. Todos esses itens têm confiança baixa e exigem conferência por responsável técnico.

A laje treliçada requer confirmação independente do sistema e uma área positiva informada pelo usuário. O motor não transforma automaticamente a soma das áreas dos cômodos em área de laje. A capa de concreto e a malha são calculadas separadamente.

Quando há prancha estrutural, cada grandeza lida prevalece sobre sua hipótese correspondente. Um volume global de concreto lido substitui o concreto paramétrico e serve como base para a taxa hipotética de aço se a armadura não foi lida. Para evitar duplicidade, a capa de laje não é acrescentada quando já há volume estrutural global lido; o relatório não consegue provar se esse volume inclui a capa.

Os identificadores `QT-*` são internos e configuráveis via `parametrosProprios`. Não são códigos SINAPI. Seções, taxas, espessura, consumo de malha e perdas são valores iniciais de orçamento, sem atribuição normativa. O campo `sinapi_oficial` do modo legado seleciona quantidade de projeto sem perdas; não transforma a premissa em composição oficial.

O resolvedor de composições não devolve versão futura quando nenhuma composição é vigente na data de referência. As associações introduzidas na PR entre `92760`, `92761`, `92763`, `92722`, `92431` e os itens estruturais descritos acima foram removidas por incompatibilidade de serviço, material ou unidade.
