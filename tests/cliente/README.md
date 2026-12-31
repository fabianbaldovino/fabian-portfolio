# Testes da área do cliente

Tudo roda contra os emuladores do Firebase e um servidor de e-mail local. O Firebase de produção e a caixa da Hostinger não são tocados: o navegador de teste bloqueia e conta qualquer chamada ao Firebase real, e a contagem precisa dar zero.

## Antes da primeira vez

- Node 22 e Java 21 (https://adoptium.net).
- `npm install` e depois `npm run test:cliente:setup` (baixa o navegador de teste).
- Feche qualquer `npm run dev` aberto nesta pasta.

## Comandos

| Comando | O que faz |
|---|---|
| `npm run test:cliente` | Todas as baterias. Usa o YouTube real se ele abrir; senão, o player simulado. |
| `npm run test:cliente:youtube` | Vídeo e linha do tempo com o YouTube real, com o navegador na tela. |
| `node tests/cliente/run.mjs --only=carga,api` | Só as baterias pedidas. |
| `node tests/cliente/run.mjs --youtube=fake --ver` | Força o player simulado e mostra o navegador. |

Baterias: `regras`, `entrada`, `video`, `carga`, `concorrencia`, `api`, `caos`.
O relatório, os logs e as capturas de tela ficam em `tests/cliente/.resultado/`.

## O que os testes não cobrem

- O Google de verdade (login, limite de uso do plano grátis, validade de token) e a entrega de e-mail pela Hostinger. Isso só um envio real confirma.
- Os tempos de resposta são do site em modo de desenvolvimento, na máquina que rodou. Em produção são outros.
- O YouTube real não roda onde a rede bloqueia o youtube.com.
