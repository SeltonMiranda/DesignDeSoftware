# Atores

O protótipo **não distingue tipos de usuário**: não há login, perfis nem autorização (decisão do grupo, para evitar complexidade excessiva). Existe um único ator, o **Usuário**, que executa todos os casos de uso.

## Usuário

Pessoa do campus que usa o sistema sem se identificar. Na prática ela assume dois papéis conceituais (apenas explicativos, sem efeito no sistema): quem **solicita** transportes (solicitante) e quem **executa e acompanha** as entregas (operador).

| Caso de uso | Requisito |
| :- | :-: |
| Registrar encomenda | RF01 |
| Consultar encomenda pelo código de rastreio, com situação e histórico de movimentação | RF02, RF03 |
| Atualizar a situação da encomenda | RF04 |
| Consultar encomendas (listar com filtros e paginação) | RF05, RF06 |
| Consultar o histórico de auditoria | RF07 |
| Cancelar encomenda, informando o motivo | RF08 |
| Editar encomenda (inclusive a prioridade) | RF09 |

A notificação por e-mail (RF10) é automática e não é um caso de uso do usuário; o destinatário apenas recebe os e-mails.
