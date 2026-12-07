# Busca por palavras em todos os dados do cliente

## O que muda
Na tela de Clientes, o seletor de tipo de busca (Nome, CPF, Telefone, Convênio) ganha a opção **"Tudo (palavras)"**, que passa a ser a padrão.

- Procura em **todos os clientes** (não só na página atual), no texto digitado dos campos: nome, observações, e-mail, endereço, matrícula, órgão, convênio, origem, tipo de contrato, banco/agência/conta de recebimento, CPF e telefone.
- Ignora acentos e maiúsculas ("joao" encontra "João").
- Várias palavras: mostra só clientes que tenham **todas** as palavras (em qualquer campo). Ex.: "aposentado banese".
- Embaixo do nome do cliente na lista, aparece um trecho curto mostrando onde a palavra foi encontrada (ex.: "Obs.: ...ligar depois do dia 10...") com a palavra destacada.
- As opções atuais (Nome, CPF, Telefone, Convênio) continuam iguais.

## Detalhes técnicos
- Busca feita no navegador sobre a lista já carregada (respeita as permissões atuais; nada muda no banco).
- Função pura `matchClientWords(client, query)` em `src/lib/pipeline.ts` usando `normalizeName`, retornando se casou e o campo/trecho; com testes em `pipeline.test.ts`.
- Ajuste em `src/routes/app.clientes.tsx`: novo tipo "tudo" no filtro, no rótulo do filtro ativo e no trecho exibido (desktop e celular).
