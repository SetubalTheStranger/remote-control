# Instruções para agentes de IA (e para o eu do futuro)

App **Expo SDK 58 / React Native / TypeScript**, só **Android**, que controla uma TV Android pelo protocolo Android TV Remote v2. Leia o `README.md` e o `docs/ARQUITETURA.md` antes de mexer.

## Regras do projeto

- **Sem Expo Router.** O app tem uma tela só, com painéis (`Sheet`). `src/app/` é a raiz do app, não pasta de rotas.
- **Não roda no Expo Go**: usa módulos nativos (`react-native-tcp-socket`, `react-native-zeroconf`, `react-native-volume-manager`). Teste no app de desenvolvimento (`npm run dev`).
- Código nativo fica em `modules/` (módulos locais do Expo). Mudou algo lá? Precisa de build novo (`npm run build:dev`).
- Respeite as camadas: `core/` não importa React; `ui/` não conhece a TV; telas ficam em `features/`.
- Componentes visuais novos e genéricos vão para `src/ui/` e são exportados em `src/ui/index.ts`. Antes de criar um, veja se `Button`, `ActionButton`, `Tile`, `Card`, `Grid`, `Sheet`, `TextField` ou `Segmented` já resolvem.
- Cores sempre via `useTheme()`; nada de branco puro (`#FFF`) — o dono do app tem sensibilidade a telas muito claras.
- Textos da interface em português do Brasil; nomes no código em inglês.
- Mudou o formato de algo salvo no AsyncStorage? Suba a versão da chave (`.v2` → `.v3`).
- Nunca coloque chaves de API, tokens ou senhas no código. Use `.env` (já está no `.gitignore`).

## Expo muda a cada versão

Não confie na memória para APIs do Expo/React Native. Confira a documentação da versão do `expo` no `package.json`: `https://docs.expo.dev/versions/v58.0.0/` e `https://docs.expo.dev/llms.txt`.

## Comandos

```bash
npx expo install <pacote>   # SEMPRE use para instalar (escolhe a versão compatível com o SDK)
npm run dev                  # servidor para o app de desenvolvimento
npm run check                # tipos + lint + formatação — rode antes de dar algo como pronto
npm run format               # formata tudo
npm run logos                # registra os PNGs de assets/logos/
npm run build:dev            # novo app de desenvolvimento (só quando entrar lib nativa)
npm run build:preview        # APK independente
```
