# Modo Bluetooth

Reserva para quando o Wi-Fi não funciona (roteador fora, TV resetada, outra rede). O celular se apresenta para a TV como um **teclado/controle Bluetooth comum** (perfil HID Device, Android 9+). A TV não precisa de app nenhum.

## Como funciona

```
Botão → TvProvider.sendKey → (sem Wi-Fi) useBluetooth.sendKey → hidKeys (tecla Android → código HID)
      → módulo nativo TvBluetooth (Kotlin) → BluetoothHidDevice.sendReport → TV
```

- **Sempre automático:** o Bluetooth fica pronto o tempo todo. Com o Wi-Fi conectado, os comandos vão por ele (tem mais recursos); se o Wi-Fi cair, passam para o Bluetooth na hora. Se o Bluetooth do celular estiver desligado, o app só avisa.
- A tela **Conexão** (toque no topo) mostra Wi-Fi e Bluetooth juntos, com a lista de TVs de cada um.
- Código nativo em `modules/tv-bluetooth/` (módulo local do Expo, descoberto sozinho pelo autolinking).
  - `HidDescriptor.kt`: "ficha técnica" do aparelho — relatório 1 = teclado, relatório 2 = teclas de controle (Consumer Control).
  - `HidController.kt`: registra o celular como teclado, conecta na TV e envia as teclas (apertar → 40 ms → soltar).
  - `TvBluetoothModule.kt`: ponte para o JavaScript (funções e o evento `onStatus`).
- `src/core/bluetooth/hidKeys.ts`: tradução das teclas e do texto (layout americano; acentos são removidos).
- `src/state/bluetooth/useBluetooth.ts`: estado, permissão, religar ao abrir o app.

## Teclas

| Botão do app                | Código HID                                 |
| --------------------------- | ------------------------------------------ |
| Setas                       | teclado 0x52 / 0x51 / 0x50 / 0x4F          |
| OK                          | teclado Enter (0x28)                       |
| Números                     | teclado 0x1E–0x27                          |
| Início / Voltar             | controle 0x223 (AC Home) / 0x224 (AC Back) |
| Volume + / − / Mudo         | controle 0xE9 / 0xEA / 0xE2                |
| Desligar                    | controle 0x30 (Power)                      |
| Play/Pause, voltar, avançar | controle 0xCD / 0xB4 / 0xB3                |
| Menu, Buscar                | controle 0x40 / 0x221                      |
| CH+ / CH−, TV               | controle 0x9C / 0x9D, 0x89                 |

Sem equivalente (avisa na tela): Ajustes da TV e Apps abertos. Abrir apps por link e ler o volume só existem no Wi-Fi.

## Limitações

- O fabricante do celular pode ter desligado o perfil HID Device (acontece em alguns Xiaomi, Motorola, OnePlus…). O app detecta e avisa.
- Ligar a TV pelo Bluetooth depende do modelo; desligar costuma funcionar.
- Texto: teclado americano, sem acentos nem ç.
- Enquanto o modo está ligado, o próprio celular não usa teclados Bluetooth externos.

## Parear (uma vez)

1. Na TV: Configurações → Controles remotos e acessórios → Adicionar acessório.
2. No app: Configurações → Bluetooth → ligar → "Deixar visível". Escolher o celular na TV e confirmar o código.
3. "Escolher TV" e selecionar a TV.

## Modo PC (Windows e Linux)

O botão **TV | PC** (`device` no `TvProvider`) escolhe o que o app controla. No modo PC tudo vai pelo Bluetooth, mesmo com o Wi-Fi da TV conectado; cada modo tem o seu aparelho salvo (`bluetooth.v1` = TV, `bluetoothPc.v1` = PC).

- Tela deitada (`expo-screen-orientation`) com duas páginas, uma embaixo da outra: **mouse** e **teclado**, em `src/features/pc/`. Arrastar em cima dos botões troca de página; o touchpad nunca troca.
  - `layout.ts`: posição, cor e ação de cada área. Para mudar um botão ou o símbolo de segurar a tecla (`HOLD`), é aqui.
  - `TouchEngine.ts`: lê os toques dedo por dedo. Fora do touchpad, tudo dispara ao soltar, ao segurar ou quando outro dedo encosta (nunca ao encostar), para o arrasto não apertar nada.
  - `PcBoard.tsx`: um componente só recebe todos os toques (no Android, o React Native entrega todos os dedos ao componente do primeiro dedo, então botões comuns falhariam com dois polegares). `ZoneView.tsx` só desenha.
  - `TypedPreview.ts`: o texto que aparece no touchpad. É montado com as teclas enviadas (o PC não informa nada) e recomeça em clique, setas, Enter ou atalho.
- Cores: cada uma com um significado, igual na TV. Azul anda, verde confirma, laranja volta, roxo é o menu, vermelho apaga ou está sem som, cinza são teclas do PC.
- O Android segura **um** aparelho Bluetooth por vez. `bluetoothTarget.v1` guarda o dono; abrir a outra tela não derruba, só o primeiro toque num botão dela (`wake` no `TvProvider`).
- Mudo: a TV informa o estado pelo Wi-Fi; no PC é contado pelos toques.
- Teclas: `src/core/bluetooth/pcKeys.ts`, supondo teclado **ABNT2** no PC.
- Mouse: relatório HID 3 (botões, X, Y, roda). O Kotlin soma os movimentos e envia no máximo a cada 8 ms.
- A tecla `/ ?` do ABNT2 (0x87) não cabe no descritor atual: `/` sai pelo teclado numérico e `?` por AltGr + W.
- **Parear** (`PairBluetooth.tsx`): enquanto a tela está aberta (no máximo 2 min) a reconexão a cada 3 s fica pausada, para o PC conseguir ler a ficha SDP do teclado. Fora dela, a reconexão continua igual.
- Mudou o `HidDescriptor.kt`? O PC guarda a ficha antiga: é preciso parear de novo.
