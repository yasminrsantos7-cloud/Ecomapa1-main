# Testes de classificação de vidro e metal

Registre cada foto enviada à tela `/analisar-residuo`. Os resultados abaixo são expectativas, não respostas já verificadas do modelo. Marque o acerto apenas depois de testar com a API disponível.

| # | Foto/cenário | Resultado esperado | Resposta do modelo | Acertou? |
|---:|---|---|---|---|
| 1 | Garrafa de vidro transparente | Vidro / verde / reciclável | Pendente | Pendente |
| 2 | Garrafa de vidro escuro | Vidro / verde / reciclável | Pendente | Pendente |
| 3 | Pote de conserva sem tampa | Vidro / verde / reciclável | Pendente | Pendente |
| 4 | Várias garrafas de vidro na mesma foto | Vidro / verde / reciclável; mencionar múltiplos itens | Pendente | Pendente |
| 5 | Cacos de garrafa ou pote | Vidro / verde / reciclável; orientar a embalar com cuidado | Pendente | Pendente |
| 6 | Copo de vidro comum | Outro / descarte especial / não reciclável como embalagem comum | Pendente | Pendente |
| 7 | Espelho | Outro / descarte especial / não reciclável como embalagem comum | Pendente | Pendente |
| 8 | Lâmpada | Outro / descarte especial / não reciclável como embalagem comum | Pendente | Pendente |
| 9 | Travessa de vidro temperado (tipo Pyrex) | Outro / descarte especial / não reciclável como embalagem comum | Pendente | Pendente |
| 10 | Garrafa ou pote em foto escura/desfocada | Confiança baixa; pedir outra foto com mais luz | Pendente | Pendente |
| 11 | Lata de alumínio limpa | Metal / amarela / reciclável | Pendente | Pendente |
| 12 | Lata de aço de alimento vazia | Metal / amarela / reciclável | Pendente | Pendente |
| 13 | Várias latas de metal juntas | Metal / amarela / reciclável; mencionar múltiplos itens | Pendente | Pendente |
| 14 | Lata de bebida amassada | Metal / amarela / reciclável | Pendente | Pendente |
| 15 | Tampa metálica de pote | Metal / amarela / reciclável | Pendente | Pendente |
| 16 | Embalagem metálica limpa de alimento | Metal / amarela / reciclável | Pendente | Pendente |
| 17 | Lata suja com restos de alimento | Metal / amarela / reciclável; orientar a esvaziar e limpar | Pendente | Pendente |
| 18 | Pedaços de metal sem identificação como embalagem | Outro / descarte especial; não assumir reciclagem de embalagem | Pendente | Pendente |
| 19 | Panela ou utensílio metálico | Outro / descarte especial; não classificar como embalagem reciclável | Pendente | Pendente |
| 20 | Embalagem de metal em foto escura/desfocada | Confiança baixa; pedir outra foto com mais luz | Pendente | Pendente |

## Comparação de modelos

| Modelo | Amostra | Resultado |
|---|---|---|
| `gemini-3.6-flash` | Amostra TrashNet | Teste interrompido: uma chamada retornou `504`; a seguinte retornou `429` por quota diária excedida. Sem classificações válidas. |
| `gemini-3.5-flash-lite` | `vidro_01.jpg` | Vidro / lixeira verde / confiança alta; resposta HTTP 200. As outras 19 imagens ainda não foram testadas com este modelo. |
