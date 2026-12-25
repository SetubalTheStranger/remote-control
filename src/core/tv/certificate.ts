import 'react-native-get-random-values';
import forge from 'node-forge';
import AsyncStorage from '@react-native-async-storage/async-storage';

export type ClientCert = { cert: string; key: string; id: string };
export type PubKey = { n: string; e: string }; // hexadecimal

// v2: cada celular tem um certificado com nome próprio (antes todos eram "controle-tcl").
const STORE_KEY = '@tcl:clientCert.v2';

function generateClientCert(): Promise<ClientCert> {
  return new Promise((resolve, reject) => {
    // Sem Web Workers no React Native: o forge cai no modo assíncrono (não trava a tela).
    forge.pki.rsa.generateKeyPair({ bits: 2048, workers: -1 }, (err, pair) => {
      if (err || !pair) return reject(err ?? new Error('Falha ao gerar a chave'));
      try {
        const cert = forge.pki.createCertificate();
        cert.publicKey = pair.publicKey;
        cert.serialNumber = '01' + forge.util.bytesToHex(forge.random.getBytesSync(8));
        cert.validity.notBefore = new Date(Date.now() - 24 * 3600 * 1000);
        cert.validity.notAfter = new Date(Date.now() + 20 * 365 * 24 * 3600 * 1000);
        const id = forge.util.bytesToHex(forge.random.getBytesSync(4));
        const attrs = [{ name: 'commonName', value: `controle-tcl-${id}` }];
        cert.setSubject(attrs);
        cert.setIssuer(attrs);
        cert.sign(pair.privateKey, forge.md.sha256.create());
        const key = forge.pki.privateKeyInfoToPem(
          forge.pki.wrapRsaPrivateKey(forge.pki.privateKeyToAsn1(pair.privateKey))
        );
        resolve({ cert: forge.pki.certificateToPem(cert), key, id });
      } catch (e) {
        reject(e);
      }
    });
  });
}

let pending: Promise<ClientCert> | null = null;

/** Certificado do app (gerado uma vez e guardado). A TV reconhece o app por ele. */
export function getClientCert(): Promise<ClientCert> {
  if (!pending) {
    pending = (async () => {
      const raw = await AsyncStorage.getItem(STORE_KEY);
      if (raw) return JSON.parse(raw) as ClientCert;
      const c = await generateClientCert();
      await AsyncStorage.setItem(STORE_KEY, JSON.stringify(c));
      return c;
    })().catch((e) => {
      pending = null;
      throw e;
    });
  }
  return pending;
}

export function clientPublicKey(c: ClientCert): PubKey {
  const pk = forge.pki.certificateFromPem(c.cert).publicKey as forge.pki.rsa.PublicKey;
  return { n: pk.n.toString(16), e: pk.e.toString(16) };
}

const normHex = (h: string) => h.replace(/^0x/i, '').replace(/[\s:]/g, '').toLowerCase();

/** Extrai a chave pública do certificado da TV, em formatos diferentes que a biblioteca pode devolver. */
export function parsePeerCert(c: any): PubKey {
  if (c?.modulus && c?.exponent) return { n: normHex(String(c.modulus)), e: normHex(String(c.exponent)) };
  const raw = c?.raw ?? c?.data ?? c;
  let bin: string;
  if (typeof raw === 'string') bin = forge.util.decode64(raw.replace(/-----[^-]+-----|\s/g, ''));
  else bin = Array.from(raw as ArrayLike<number>, (b) => String.fromCharCode(b)).join('');
  const cert = forge.pki.certificateFromAsn1(forge.asn1.fromDer(bin));
  const pk = cert.publicKey as forge.pki.rsa.PublicKey;
  return { n: pk.n.toString(16), e: pk.e.toString(16) };
}

/**
 * Apaga o certificado deste celular: o próximo pareamento cria um novo.
 * Resolve o caso em que a TV passa a recusar o certificado antigo
 * (o mesmo efeito de "limpar os dados do app", sem perder canais e atalhos).
 */
export async function resetClientCert() {
  pending = null;
  await AsyncStorage.removeItem(STORE_KEY);
}
