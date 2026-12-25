/** Traduz erros técnicos da conexão em mensagens que dá para entender. */
export function friendlyError(raw: string | null | undefined): string {
  const m = String(raw ?? '');
  if (/incorreto|código tem 6/i.test(m)) return m; // já está em português e claro
  if (/recusou|status/i.test(m)) return 'A TV recusou o pareamento. Tente de novo e confira o código.';
  if (/unreachable|EHOSTUNREACH|ENETUNREACH|no route/i.test(m))
    return 'Não consegui chegar na TV. Confira se ela está ligada e no mesmo Wi-Fi. Se estiver, toque em "Parear de novo".';
  if (/tempo esgotado|timeout|não respondeu|ETIMEDOUT/i.test(m))
    return 'A TV não respondeu. Ela pode estar desligada ou longe do Wi-Fi. Se estiver ligada, toque em "Parear de novo".';
  if (/refused|ECONNREFUSED/i.test(m)) return 'A TV recusou a conexão. Toque em "Parear de novo".';
  if (/certific|handshake|ssl|tls|trust/i.test(m))
    return 'A TV não reconheceu este celular. Toque em "Parear de novo".';
  if (/encerrada|closed|reset|ECONNRESET/i.test(m))
    return 'A conexão caiu. Toque em "Parear de novo" se continuar assim.';
  return m || 'Não foi possível conectar.';
}
