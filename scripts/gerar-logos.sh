#!/usr/bin/env bash
# Gera src/config/logos.ts com os PNGs que existem em assets/logos.
# Rode de novo sempre que adicionar ou remover um logo:  npm run logos
set -e
cd "$(dirname "$0")/.."
out=src/config/logos.ts
{
  echo "// Arquivo gerado por scripts/gerar-logos.sh — não edite à mão (rode: npm run logos)."
  echo "import type { ImageSourcePropType } from 'react-native';"
  echo ""
  echo "export const LOGOS: Record<string, ImageSourcePropType> = {"
  for f in assets/logos/*.png; do
    [ -e "$f" ] || continue
    name=$(basename "$f" .png)
    if [[ "$name" =~ ^[A-Za-z_][A-Za-z0-9_]*$ ]]; then key="$name"; else key="'$name'"; fi
    echo "  $key: require('../../$f'),"
  done
  echo "};"
} > "$out"
echo "Logos encontrados: $(grep -c require "$out")"
