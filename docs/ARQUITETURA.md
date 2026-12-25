# Arquitetura

O código é dividido em **camadas**. Cada camada só importa das camadas abaixo dela:

```
app  →  features  →  state  →  core
              ↘        ↘
               ui, theme, hooks, config, types, utils
```

- `core` não sabe nada de React nem de telas: é TypeScript puro (protocolo, TLS, certificado).
- `ui` não sabe nada da TV: são peças visuais genéricas, que serviriam em qualquer app.
- `features` junta tudo: telas que usam o estado e os componentes visuais.

## Pastas

| Pasta                    | Responsabilidade                                                                                |
| ------------------------ | ----------------------------------------------------------------------------------------------- |
| `src/app/`               | Ponto de entrada: provedores, estrutura da tela (`AppShell`), topo, abertura e aviso flutuante  |
| `src/features/remote/`   | Tela do controle e seus blocos (cruz, volume, canais, teclado numérico, vídeo, atalhos)         |
| `src/features/channels/` | Aba Canais: teclado numérico e canais salvos (abrir, reordenar, editar, adicionar)              |
| `src/features/apps/`     | Aba Apps: apps salvos e "Apps abertos"                                                          |
| `src/features/keyboard/` | Barra "Escrevendo na TV" (envia só a diferença do texto)                                        |
| `src/features/settings/` | Configurações: TVs salvas, busca na rede, pareamento e preferências                             |
| `src/features/common/`   | Peças de tela que dependem do estado da TV (ex.: `TvButton`, desativado quando desconectado)    |
| `src/state/`             | Estado global em React Context: `TvProvider` (conexão) e `DataProvider` (canais, apps, atalhos) |
| `src/state/tv/`          | Partes do `TvProvider` separadas em hooks: avisos, teclado, app aberto, troca de canal          |
| `src/core/protocol/`     | Protobuf mínimo (codificar/decodificar) e códigos de tecla do Android                           |
| `src/core/tv/`           | Canal TLS, certificado do celular, pareamento, conexão do controle, descoberta (mDNS), erros    |
| `src/core/bluetooth/`    | Tradução de teclas e texto para códigos HID (modo Bluetooth)                                    |
| `src/state/bluetooth/`   | Estado do modo Bluetooth (`useBluetooth`), usado pelo `TvProvider`                              |
| `modules/tv-bluetooth/`  | Módulo nativo em Kotlin: celular como teclado/controle Bluetooth (ver `docs/BLUETOOTH.md`)      |
| `src/hooks/`             | Hooks de sistema: estado da rede do celular e botões de volume                                  |
| `src/ui/`                | Componentes visuais reutilizáveis: `Button`, `Card`, `Grid`, `Tile`, `Sheet`, `TextField`…      |
| `src/theme/`             | Paletas clara/escura, `useTheme` e utilitários de cor                                           |
| `src/config/`            | Canais e apps padrão, marcas e o mapa de logos (gerado por `npm run logos`)                     |
| `src/types/`             | Tipos compartilhados (`SavedTv`, `Channel`, `AppShortcut`, `Prefs`…)                            |
| `src/utils/`             | Funções pequenas e genéricas (`moveItem`, `upsert`, `newId`, `sleep`)                           |

## Fluxo principal

### Conectar

1. `TvProvider` lê a TV ativa salva e chama `RemoteConnection.connect()`.
2. `RemoteConnection` abre um `TlsChannel` na porta **6466** usando o certificado do celular (`certificate.ts`).
3. A TV responde com a configuração; o app envia as funções que quer usar e passa a responder os _pings_.
4. Se cair, o `TvProvider` tenta de novo com espera crescente (3, 4, 8, 15, 30 s). Sem Wi-Fi, ele pausa e volta sozinho quando a rede volta (`useNetwork`).

### Parear

1. `PairingModal` gera um certificado novo (`resetClientCert`) e abre o `PairingSession` na porta **6467**.
2. A TV mostra um código de 6 caracteres; o usuário digita.
3. O segredo é calculado com as chaves públicas do celular e da TV + o código e enviado. Se a TV aceitar, a TV é salva e a conexão normal começa.

### Apertar um botão

```
Button (ui) → TvButton (features/common) → useTv().sendKey (state) → RemoteConnection.sendKey (core) → TV
                                                                 ↘ sem Wi-Fi: useBluetooth.sendKey → módulo nativo → TV
```

### Trocar de canal

`useTuning` (features/remote) → `tuneChannel` (state/tv/channelTuner):

1. Se a TV já está no app de TV ao vivo, digita o número direto.
2. Senão, aperta **TV**, espera o aviso de troca de app (`useAppTracker`) e mais 2 s.
3. Segundo toque no mesmo canal em até 15 s → vai por Início → TV (para quando a TV "trava" fora da TV ao vivo).
4. Os dígitos saem a cada 350 ms e terminam com ENTER.

### Escrever na TV

1. Quando um campo de texto é selecionado na TV, chega uma mensagem de IME e `useKeyboardState` abre a barra.
2. `TextBar` compara o texto novo com o anterior e manda **só a diferença**: letras novas por texto, apagadas por tecla DEL.
3. "Buscar" envia a tecla `NUMPAD_ENTER`.

## Dados salvos (AsyncStorage, prefixo `@tcl:`)

| Chave           | Conteúdo                                         |
| --------------- | ------------------------------------------------ |
| `tvs.v2`        | TVs pareadas                                     |
| `activeTvId.v2` | TV em uso                                        |
| `prefs.v3`      | Preferências (nome do celular, botões de volume) |
| `clientCert.v2` | Certificado e chave do celular                   |
| `channels.v2`   | Canais salvos                                    |
| `apps.v2`       | Apps salvos                                      |
| `lastChannel`   | Último canal escolhido no app                    |
| `homeSlots`     | Os 4 atalhos da tela inicial                     |
| `liveTvApp`     | Pacote do app de TV ao vivo descoberto           |

Ao mudar o formato de algo salvo, troque a versão na chave (ex.: `.v2` → `.v3`) para não ler dado antigo incompatível.

## Convenções

- **Componentes**: um por arquivo, nome em PascalCase igual ao arquivo.
- **Hooks**: começam com `use`, um por arquivo.
- **Sem lógica da TV dentro da `ui/`**: se um componente precisa saber se a TV está conectada, ele fica em `features/`.
- **Textos da interface** em português; nomes no código em inglês.
- Antes de subir para o GitHub: `npm run check`.
