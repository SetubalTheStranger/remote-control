# Tevê — controle remoto pelo celular

Controle remoto para TVs com **Android TV / Google TV** (feito e testado numa TCL 43S6500FS), que funciona pelo **Wi-Fi de casa**. O celular conversa direto com a TV pelo protocolo **Android TV Remote v2**, o mesmo usado pelo app Google TV. Não precisa de internet nem de servidor.

Feito com **Expo (SDK 58)**, **React Native** e **TypeScript**. Só Android.

## O que o app faz

- **Controle completo**: setas e OK, Início, Voltar, Mudo, Ajustes da TV, volume, desligar e controles de vídeo.
- **TV ao vivo e canais**: troca de canal pelo número, com o teclado numérico ou pelos canais salvos. A troca é "inteligente": se a TV já está na TV ao vivo, o app digita direto; senão, abre a TV ao vivo e espera ela ficar pronta.
- **Atalhos fixos** na tela inicial (4 espaços com canais ou apps à sua escolha).
- **Abrir apps na TV** (Netflix, YouTube…) por link.
- **Escrever na TV em tempo real** usando o teclado do celular (com acentos e ç). A barra abre sozinha quando você seleciona uma busca na TV.
- **Botões de volume do celular** controlam a TV (opcional).
- **Vários celulares** na mesma TV: cada um tem nome e certificado próprios.
- **Avisos de rede**: sem Wi-Fi, só dados móveis ou Wi-Fi diferente do da TV.
- **Modo Bluetooth (reserva)**: sem Wi-Fi, o celular vira um teclado/controle Bluetooth da TV. Troca sozinho: Wi-Fi quando dá, Bluetooth quando o Wi-Fi cai. Ver [docs/BLUETOOTH.md](docs/BLUETOOTH.md).
- **Reconexão automática**, com espera crescente entre as tentativas.
- **Tema claro/escuro** seguindo o celular (o claro é um cinza suave, sem branco forte), botões grandes e cores fixas por função (laranja = Voltar, roxo = Início…), pensando em acessibilidade.

## Requisitos

- TV com Android TV / Google TV e o serviço **Android TV Remote Service** atualizado.
- Celular Android no **mesmo Wi-Fi** da TV.
- Node.js LTS e uma conta gratuita na [Expo](https://expo.dev) (para os builds).

## Rodando o projeto

```bash
npm install
```

O app usa bibliotecas nativas (TLS com certificado, mDNS, volume), então **não roda no Expo Go**. O fluxo é:

1. **Gerar o app de desenvolvimento uma vez** (na nuvem da Expo):
   ```bash
   npm run build:dev
   ```
   Instale o APK no celular.
2. **Ligar o servidor de desenvolvimento** no PC:
   ```bash
   npm run dev
   ```
   Abra o app no celular e toque no seu PC em _Development servers_. A partir daí, cada alteração no código aparece no celular em segundos.

Só é preciso gerar um build novo quando entrar uma biblioteca **nativa** nova.

### Build para uso (APK que funciona sozinho)

```bash
npm run build:preview
```

O APK fica disponível no painel do projeto no expo.dev.

## Scripts

| Comando                 | O que faz                                                        |
| ----------------------- | ---------------------------------------------------------------- |
| `npm run dev`           | Servidor de desenvolvimento para o app de desenvolvimento        |
| `npm run typecheck`     | Confere os tipos (TypeScript)                                    |
| `npm run lint`          | ESLint (configuração oficial da Expo)                            |
| `npm run format`        | Formata todo o código com o Prettier                             |
| `npm run check`         | Tipos + lint + formatação, tudo de uma vez (rode antes de subir) |
| `npm run logos`         | Registra os logos que estão em `assets/logos/`                   |
| `npm run build:dev`     | Build de desenvolvimento (EAS)                                   |
| `npm run build:preview` | Build normal, APK independente (EAS)                             |

## Logos de canais e apps

Salve o PNG em `assets/logos/<marca>.png` e rode `npm run logos`. Nomes reconhecidos: `globo`, `sbt`, `record`, `band`, `redetv`, `netflix`, `youtube`. Sem imagem, o app mostra um quadrado com a cor da marca. Prefira imagens quadradas de até 512 px.

> Os logos são marcas dos seus donos. Se um dia deixar o repositório público, considere tirar os PNGs de `assets/logos/` (o app funciona sem eles depois de rodar `npm run logos`).

## Estrutura

```
src/
├── app/        Raiz do app: provedores, estrutura da tela, topo, abertura e avisos
├── features/   Telas e blocos por funcionalidade
│   ├── remote/     Aba Controle: cruz, volume, canal, vídeo, atalhos
│   ├── channels/   Aba Canais: teclado numérico e canais salvos
│   ├── apps/       Aba Apps: apps salvos e apps abertos
│   ├── keyboard/   Barra "Escrevendo na TV"
│   ├── settings/   Configurações, TVs salvas e pareamento
│   └── common/     Peças compartilhadas entre telas (ex.: TvButton)
├── core/       Lógica sem interface: protocolo e conexão com a TV
│   ├── protocol/   Protobuf mínimo e códigos de tecla
│   └── tv/         TLS, certificado, pareamento, conexão, descoberta, erros
├── state/      Estado global (React Context): conexão com a TV e dados salvos
├── hooks/      Hooks de sistema (rede do celular, botões de volume)
├── ui/         Componentes visuais reutilizáveis (botões, cartões, grade, painel…)
├── theme/      Cores (claro/escuro) e utilitários de cor
├── config/     Canais e apps padrão, marcas e logos
├── types/      Tipos compartilhados
└── utils/      Funções pequenas e genéricas

modules/
└── tv-bluetooth/   Código nativo (Kotlin) do modo Bluetooth
```

Detalhes em [docs/ARQUITETURA.md](docs/ARQUITETURA.md). Como o app conversa com a TV: [docs/PROTOCOLO.md](docs/PROTOCOLO.md) (Wi-Fi) e [docs/BLUETOOTH.md](docs/BLUETOOTH.md).

## Limitações conhecidas

- **O app não sabe qual canal está passando**: a TV não informa. A troca é feita digitando o número.
- **CH+ / CH−** não funcionam na TV testada; as setas de canal andam pela sua lista de canais salvos.
- **Escrever texto** só funciona em campos que usam o teclado do sistema da TV.
- **Apps abertos** (tela de apps recentes) depende do modelo e pode não funcionar.
- **Assistir a TV no celular** não é possível por este protocolo (ele só envia comandos).
- A TV aceita bem uma conexão por vez; com dois celulares usando ao mesmo tempo, um pode derrubar o outro.

## Ideias para o futuro

- Botão de **apps abertos** confiável.
- Seção de **filmes e séries** (TMDB) com "onde assistir" e trailer direto na TV.

## Créditos

O protocolo foi implementado do zero em TypeScript, usando como referência a biblioteca Python [androidtvremote2](https://github.com/tronikos/androidtvremote2) e as discussões da comunidade sobre o Android TV Remote v2.

## Licença

[MIT](LICENSE)
