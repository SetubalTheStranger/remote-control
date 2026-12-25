import { NativeModule, requireOptionalNativeModule } from 'expo';

/** Situação do modo Bluetooth (vem do código nativo). */
export type BtStatus =
  | 'unsupported_android' // Android 8 ou mais antigo
  | 'no_bluetooth'
  | 'no_permission'
  | 'bluetooth_off'
  | 'unsupported' // o fabricante desligou o perfil "teclado Bluetooth" neste celular
  | 'starting'
  | 'ready' // registrado, esperando a TV
  | 'connecting'
  | 'connected'
  | 'disconnecting'
  | 'off';

export type BtStatusEvent = { status: BtStatus; address: string | null; name: string | null };
export type BtDevice = { address: string; name: string; isTv: boolean };

type Events = { onStatus: (e: BtStatusEvent) => void };

declare class TvBluetoothNative extends NativeModule<Events> {
  availability(): 'ok' | BtStatus;
  getStatus(): BtStatusEvent;
  start(): Promise<'ok' | BtStatus>;
  stop(): Promise<void>;
  pairedDevices(): Promise<BtDevice[]>;
  connect(address: string): Promise<boolean>;
  disconnect(): Promise<boolean>;
  /** Tecla de teclado (página HID 0x07). `modifiers`: 0x02 = Shift. */
  keyboard(modifiers: number, usage: number): boolean;
  /** Tecla de mídia/controle (página HID 0x0C). */
  consumer(usage: number): boolean;
  /** Segura modificadores até a próxima chamada (0 = solta todos). */
  holdModifiers(modifiers: number): boolean;
  /** Move o cursor e gira a roda (positivo = para cima). Só números inteiros. */
  mouseMove(dx: number, dy: number, wheel: number): boolean;
  /** Botões do mouse apertados agora: 1 = esquerdo, 2 = direito, 4 = meio (somados). */
  mouseButtons(buttons: number): boolean;
  openBluetoothSettings(): boolean;
  makeDiscoverable(): boolean;
}

/**
 * Módulo nativo do modo Bluetooth. É `null` quando o app instalado no celular ainda é um build
 * antigo (sem o código nativo) — aí a interface esconde o Bluetooth em vez de travar.
 */
export const TvBluetooth = requireOptionalNativeModule<TvBluetoothNative>('TvBluetooth');
