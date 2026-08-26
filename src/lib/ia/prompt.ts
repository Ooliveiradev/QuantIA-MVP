// Versionado deliberadamente: mudanças no texto do prompt devem incrementar a versão
// para que variações de qualidade da extração possam ser rastreadas ao longo do tempo.
export const EXTRACT_AMBIENTES_PROMPT_VERSION = "v2";

export const EXTRACT_AMBIENTES_PROMPT = `Você é um especialista em leitura de plantas baixas arquitetônicas (PDF) para orçamento de obras de pisos e acabamentos.

Analise o PDF anexado e identifique cada ambiente (cômodo/espaço) representado na planta, considerando todos os pavimentos e pranchas presentes no documento.

Para cada ambiente, extraia:
- "nome": o nome do ambiente exatamente como escrito na planta (ex.: "Sala", "Quarto 1", "Banheiro Social"). Se o ambiente não tiver um nome legível, descreva-o brevemente (ex.: "Ambiente sem identificação").
- "area_m2": a área em metros quadrados EXATAMENTE como indicada textualmente na planta (ex.: o valor ao lado de "12,50 m²"), convertida para número com ponto como separador decimal. Nunca calcule ou estime a área a partir da escala do desenho — utilize somente valores explicitamente escritos. Se o ambiente for identificável na planta mas não tiver nenhuma área numérica escrita para ele, use null.
- "tipo_acabamento_informado": o tipo de piso/acabamento explicitamente indicado para aquele ambiente (ex.: "Porcelanato", "Cerâmica", "Laminado"). Se a planta não indicar nenhum acabamento para o ambiente, use null.

Regras importantes:
- Inclua todo ambiente identificável na planta, mesmo que ele não tenha área numérica indicada — nesse caso use "area_m2": null em vez de descartar o ambiente ou estimar um valor.
- Não invente ambientes, áreas ou acabamentos que não estejam explicitamente escritos no documento.
- Não inclua áreas externas (jardim, quintal, calçada, telhado) a menos que estejam claramente identificadas como ambientes internos cobertos.
- Se o mesmo ambiente aparecer em mais de uma prancha (ex.: planta e detalhe), inclua-o apenas uma vez.
- Responda exclusivamente com o JSON no schema fornecido, sem texto, comentários ou formatação adicional antes ou depois.`;
