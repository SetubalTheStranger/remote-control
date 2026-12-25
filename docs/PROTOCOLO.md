# Protocolo Android TV Remote v2

Resumo do que o app usa para conversar com a TV. É o mesmo protocolo do app Google TV / Google Home.

## Visão geral

| Porta  | Uso                               |
| ------ | --------------------------------- |
| `6467` | Pareamento (só na primeira vez)   |
| `6466` | Controle (teclas, texto, volume…) |

- Tudo passa por **TLS**. O celular se apresenta com um **certificado próprio** (RSA 2048, gerado com `node-forge`). A TV usa um certificado autoassinado, por isso o app não valida a cadeia (`rejectUnauthorized: false`). A segurança vem do pareamento: a TV só aceita certificados que ela pareou.
- Cada mensagem é um **protobuf** precedido do tamanho em _varint_. O app tem um codificador mínimo próprio (`src/core/protocol/protobuf.ts`), sem arquivos `.proto`.
- A TV é encontrada na rede por **mDNS**, serviço `_androidtvremote2._tcp`.

## Pareamento (porta 6467)

| Campo | Mensagem                                         | Quem envia |
| ----- | ------------------------------------------------ | ---------- |
| 10    | `pairing_request` (nome do serviço e do celular) | celular    |
| 11    | `pairing_request_ack`                            | TV         |
| 20    | `options` (código hexadecimal de 6 caracteres)   | celular    |
| 30    | `configuration`                                  | celular    |
| 31    | `configuration_ack` → a TV mostra o código       | TV         |
| 40    | `secret`                                         | celular    |
| 41    | `secret_ack` → pareado                           | TV         |

Toda mensagem também leva `protocol_version = 2` e `status = 200`.

**Cálculo do segredo**

```
hash = SHA-256( n_celular, e_celular, n_tv, e_tv, bytes(código[1:]) )
```

- `n` e `e` são o módulo e o expoente das chaves públicas RSA (em bytes, sem zeros à esquerda).
- O primeiro byte do código (`código[0]`) precisa ser igual a `hash[0]`; se não for, o código foi digitado errado e nada é enviado.

O app gera **um certificado novo a cada pareamento**. Isso evita que a TV recuse um certificado antigo e permite vários celulares com identidades diferentes.

## Controle (porta 6466)

Mensagem `RemoteMessage`, campos usados:

| Campo | Nome                             | Uso no app                                                             |
| ----- | -------------------------------- | ---------------------------------------------------------------------- |
| 1     | `remote_configure`               | Troca de informações e das funções suportadas                          |
| 2     | `remote_set_active`              | Ativa o controle com as funções combinadas                             |
| 8 / 9 | `ping_request` / `ping_response` | A TV manda ping; o app responde com o mesmo valor                      |
| 10    | `key_inject`                     | Tecla: campo 1 = código, campo 2 = direção                             |
| 20    | `ime_key_inject`                 | Estado do campo de texto; `app_info` (campo 12 = pacote do app aberto) |
| 21    | `ime_batch_edit`                 | Envia texto para o campo selecionado                                   |
| 22    | `ime_show_request`               | A TV avisa que um campo de texto foi aberto                            |
| 40    | `remote_start`                   | A TV ligou/desligou                                                    |
| 50    | `remote_set_volume_level`        | Volume: 6 = máximo, 7 = nível, 8 = mudo                                |
| 90    | `remote_app_link_launch_request` | Abre um app por link (ex.: `https://www.netflix.com/title`)            |

**Direção da tecla**: `1` = começa a segurar, `2` = solta, `3` = toque curto. O app usa `3` quase sempre.

**Funções (features)** pedidas pelo app, combinadas (AND) com o que a TV oferece:

```
PING 1 | KEY 2 | IME 4 | POWER 32 | VOLUME 64 | APP_LINK 512  = 615
```

**Vigia de conexão**: se nada chega da TV em **16 s** (nem ping), a conexão é considerada morta e é fechada, para reconectar.

## Texto (IME)

O `ime_batch_edit` **insere** o texto na posição do cursor; não substitui o campo. Por isso:

- o app guarda o que já enviou e manda **só a diferença**;
- letras novas vão por `ime_batch_edit`;
- letras apagadas vão como tecla **DEL** (67), uma por letra;
- cada envio precisa dos contadores certos (`ime_counter` e `field_counter`). O `field_counter` é atualizado a cada `ime_show_request` (22), e os dois a cada `ime_key_inject` (20), inclusive quando vêm com zero;
- para confirmar a busca, o app usa **`NUMPAD_ENTER` (160)**. O ENTER normal (66) em vários teclados da TV só move o foco para o microfone.

## Teclas usadas

| Tecla        | Código  | Tecla        | Código    |
| ------------ | ------- | ------------ | --------- |
| HOME         | 3       | VOL_UP       | 24        |
| BACK         | 4       | VOL_DOWN     | 25        |
| 0 a 9        | 7 a 16  | POWER        | 26        |
| UP / DOWN    | 19 / 20 | PERIOD (.)   | 56        |
| LEFT / RIGHT | 21 / 22 | ENTER        | 66        |
| OK (centro)  | 23      | DEL          | 67        |
| MENU         | 82      | SEARCH       | 84        |
| PLAY_PAUSE   | 85      | REWIND       | 89        |
| FORWARD      | 90      | NUMPAD_ENTER | 160       |
| MUTE         | 164     | CH_UP / DOWN | 166 / 167 |
| TV           | 170     | SETTINGS     | 176       |
| APP_SWITCH   | 187     |              |           |

Lista completa: [KeyEvent do Android](https://developer.android.com/reference/android/view/KeyEvent).

## Canais com subcanal

O número do canal vira teclas: `"30.1"` ou `"30"` → digita `3`, `0` (subcanal `.1` é o padrão da TV); `"2.2"` → `2`, `.`, `2`. Depois de digitar, o app manda ENTER.

## Referências

- [androidtvremote2](https://github.com/tronikos/androidtvremote2) (Python), usada como referência das mensagens.
