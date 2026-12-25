package expo.modules.tvbluetooth

import android.Manifest
import android.annotation.SuppressLint
import android.bluetooth.BluetoothAdapter
import android.bluetooth.BluetoothClass
import android.bluetooth.BluetoothDevice
import android.bluetooth.BluetoothHidDevice
import android.bluetooth.BluetoothHidDeviceAppSdpSettings
import android.bluetooth.BluetoothManager
import android.bluetooth.BluetoothProfile
import android.content.Context
import android.content.pm.PackageManager
import android.os.Build
import android.os.Handler
import android.os.Looper
import java.util.concurrent.ExecutorService
import java.util.concurrent.Executors

/**
 * Faz o celular se apresentar como teclado/controle Bluetooth (perfil HID Device, Android 9+).
 * Não conhece React: o módulo Expo só repassa as chamadas e os avisos.
 *
 * Situações (status): unsupported_android, no_bluetooth, no_permission, bluetooth_off,
 * unsupported (celular sem o perfil HID), starting, ready, connecting, connected, disconnecting, off.
 */
// Classes de HID só existem no Android 9+: os objetos são criados só depois de checar a versão.
@SuppressLint("MissingPermission", "NewApi")
class HidController(
  private val context: Context,
  private val onChange: (status: String, address: String?, name: String?) -> Unit,
) {
  private val adapter: BluetoothAdapter? =
    (context.getSystemService(Context.BLUETOOTH_SERVICE) as? BluetoothManager)?.adapter
  private val main = Handler(Looper.getMainLooper())
  private val executor: ExecutorService = Executors.newSingleThreadExecutor()
  /** Fila só do mouse: as teclas esperam entre apertar e soltar, e isso travaria o cursor. */
  private val mouseExecutor: ExecutorService = Executors.newSingleThreadExecutor()

  @Volatile private var hid: BluetoothHidDevice? = null
  @Volatile private var registered = false
  @Volatile private var host: BluetoothDevice? = null
  @Volatile private var wantedAddress: String? = null
  @Volatile private var status = "off"

  /** Modificadores presos (Ctrl, Alt, Shift): entram em toda tecla até serem soltos. */
  @Volatile private var heldModifiers = 0
  @Volatile private var mouseButtons = 0

  // Movimento ainda não enviado. Os toques chegam mais rápido que o Bluetooth: soma em vez de enfileirar.
  private val moveLock = Any()
  private var pendingX = 0
  private var pendingY = 0
  private var pendingWheel = 0
  private var moveScheduled = false

  /**
   * Número da "sessão" atual. Cada start/stop cria uma nova; avisos atrasados de uma sessão antiga
   * (ex.: o "desregistrado" que chega depois de religar) são ignorados. Sem isso, trocar
   * Wi-Fi → Bluetooth mostrava "desligado" até reabrir o app.
   */
  @Volatile private var session = 0

  // ---------- Situação ----------

  fun availability(): String {
    val a = adapter
    return when {
      Build.VERSION.SDK_INT < Build.VERSION_CODES.P -> "unsupported_android"
      a == null -> "no_bluetooth"
      !hasConnectPermission() -> "no_permission"
      !a.isEnabled -> "bluetooth_off"
      else -> "ok"
    }
  }

  fun currentStatus(): Map<String, Any?> =
    mapOf("status" to status, "address" to host?.address, "name" to host?.let { safeName(it) })

  private fun hasConnectPermission(): Boolean {
    if (Build.VERSION.SDK_INT < Build.VERSION_CODES.S) return true
    return context.checkSelfPermission(Manifest.permission.BLUETOOTH_CONNECT) == PackageManager.PERMISSION_GRANTED
  }

  private fun emit(newStatus: String, device: BluetoothDevice? = host) {
    status = newStatus
    onChange(newStatus, device?.address, device?.let { safeName(it) })
  }

  private fun safeName(device: BluetoothDevice): String? = try {
    device.name
  } catch (e: SecurityException) {
    null
  }

  // ---------- Ligar / desligar o modo Bluetooth ----------

  /** Registra o celular como teclado Bluetooth. A resposta final chega pelo aviso de status. */
  fun start(): String {
    val avail = availability()
    if (avail != "ok") {
      emit(avail, null)
      return avail
    }
    if (status == "starting") return "ok"
    val current = hid
    if (current != null) {
      // Já temos o perfil: se o registro caiu, registra de novo.
      if (registered) emit(status) else register(current, session)
      return "ok"
    }
    val a = adapter ?: return "no_bluetooth"
    session += 1
    val my = session
    if (!a.getProfileProxy(context, listenerFor(my), BluetoothProfile.HID_DEVICE)) {
      emit("unsupported", null)
      return "unsupported"
    }
    emit("starting", null)
    // Em celulares com o perfil desligado pelo fabricante, a resposta simplesmente não chega.
    main.postDelayed({ if (status == "starting") emit("unsupported", null) }, 6000)
    return "ok"
  }

  fun stop() {
    session += 1 // tudo que chegar da sessão anterior passa a ser ignorado
    main.removeCallbacksAndMessages(null)
    val h = hid
    if (h != null) {
      host?.let { h.disconnect(it) }
      if (registered) h.unregisterApp()
      adapter?.closeProfileProxy(BluetoothProfile.HID_DEVICE, h)
    }
    hid = null
    registered = false
    host = null
    emit("off", null)
  }

  // ---------- Conexão com a TV ----------

  fun pairedDevices(): List<Map<String, Any?>> {
    if (availability() != "ok") return emptyList()
    val bonded = adapter?.bondedDevices ?: return emptyList()
    return bonded.map { d ->
      val major = d.bluetoothClass?.majorDeviceClass
      mapOf(
        "address" to d.address,
        "name" to (safeName(d) ?: d.address),
        "isTv" to (major == BluetoothClass.Device.Major.AUDIO_VIDEO),
      )
    }
  }

  /** Conecta na TV (já pareada). Se o registro ainda não terminou, conecta assim que terminar. */
  fun connect(address: String): Boolean {
    wantedAddress = address
    val h = hid ?: return start() == "ok"
    if (!registered) return true
    val device = try {
      adapter?.getRemoteDevice(address)
    } catch (e: IllegalArgumentException) {
      null
    } ?: return false
    return h.connect(device)
  }

  fun disconnect(): Boolean {
    wantedAddress = null
    val h = hid ?: return false
    val d = host ?: return false
    return h.disconnect(d)
  }

  // ---------- Envio de teclas ----------

  /** Tecla de teclado (página HID 0x07): aperta e solta. */
  fun keyboard(modifiers: Int, usage: Int): Boolean {
    if (host == null) return false
    executor.execute {
      send(HidDescriptor.KEYBOARD_ID, byteArrayOf((modifiers or heldModifiers).toByte(), 0, usage.toByte(), 0, 0, 0, 0, 0))
      Thread.sleep(PRESS_MS)
      sendIdleKeyboard()
      Thread.sleep(GAP_MS)
    }
    return true
  }

  /** Segura estes modificadores até a próxima chamada (0 = solta todos). */
  fun holdModifiers(modifiers: Int): Boolean {
    if (host == null) return false
    executor.execute {
      heldModifiers = modifiers
      sendIdleKeyboard()
      Thread.sleep(GAP_MS)
    }
    return true
  }

  /** Nenhuma tecla apertada, só os modificadores presos. */
  private fun sendIdleKeyboard() {
    val report = ByteArray(HidDescriptor.KEYBOARD_SIZE)
    report[0] = heldModifiers.toByte()
    send(HidDescriptor.KEYBOARD_ID, report)
  }

  // ---------- Mouse ----------

  /** Move o cursor e/ou gira a roda (positivo = para cima). */
  fun mouseMove(dx: Int, dy: Int, wheel: Int): Boolean {
    if (host == null) return false
    synchronized(moveLock) {
      pendingX += dx
      pendingY += dy
      pendingWheel += wheel
      if (moveScheduled) return true
      moveScheduled = true
    }
    mouseExecutor.execute { flushMove() }
    return true
  }

  /** Botões apertados agora: 1 = esquerdo, 2 = direito, 4 = meio (somados; 0 = nenhum). */
  fun mouseButtons(buttons: Int): Boolean {
    if (host == null) return false
    mouseExecutor.execute {
      flushMove() // o clique vale onde o cursor já chegou
      mouseButtons = buttons
      sendMouse(0, 0, 0)
      Thread.sleep(CLICK_MS)
    }
    return true
  }

  /** Envia tudo que acumulou, em pedaços que cabem no relatório (-127 a 127). */
  private fun flushMove() {
    while (true) {
      val x: Int
      val y: Int
      val w: Int
      synchronized(moveLock) {
        x = pendingX.coerceIn(-127, 127)
        y = pendingY.coerceIn(-127, 127)
        w = pendingWheel.coerceIn(-127, 127)
        pendingX -= x
        pendingY -= y
        pendingWheel -= w
        if (x == 0 && y == 0 && w == 0) {
          moveScheduled = false
          return
        }
      }
      sendMouse(x, y, w)
      Thread.sleep(MOVE_MS)
    }
  }

  private fun sendMouse(x: Int, y: Int, wheel: Int) {
    send(HidDescriptor.MOUSE_ID, byteArrayOf(mouseButtons.toByte(), x.toByte(), y.toByte(), wheel.toByte()))
  }

  /** Conexão nova ou perdida: nada pode ficar preso (um Ctrl preso atrapalharia tudo). */
  private fun resetInput() {
    heldModifiers = 0
    mouseButtons = 0
    synchronized(moveLock) {
      pendingX = 0
      pendingY = 0
      pendingWheel = 0
    }
  }

  /** Tecla de mídia/controle (página HID 0x0C), ex.: 0x223 = Início. */
  fun consumer(usage: Int): Boolean {
    if (host == null) return false
    executor.execute {
      send(HidDescriptor.CONSUMER_ID, byteArrayOf((usage and 0xFF).toByte(), ((usage shr 8) and 0xFF).toByte()))
      Thread.sleep(PRESS_MS)
      send(HidDescriptor.CONSUMER_ID, ByteArray(HidDescriptor.CONSUMER_SIZE))
      Thread.sleep(GAP_MS)
    }
    return true
  }

  private fun send(id: Byte, data: ByteArray) {
    val h = hid ?: return
    val d = host ?: return
    h.sendReport(d, id.toInt(), data)
  }

  // ---------- Respostas do sistema ----------

  private fun register(h: BluetoothHidDevice, my: Int) {
    val sdp = BluetoothHidDeviceAppSdpSettings(
      SDP_NAME,
      SDP_DESCRIPTION,
      SDP_PROVIDER,
      BluetoothHidDevice.SUBCLASS1_COMBO,
      HidDescriptor.BYTES,
    )
    if (!h.registerApp(sdp, null, null, executor, callbackFor(my))) emit("unsupported", null)
  }

  private fun listenerFor(my: Int): BluetoothProfile.ServiceListener =
    object : BluetoothProfile.ServiceListener {
      override fun onServiceConnected(profile: Int, proxy: BluetoothProfile) {
        if (profile != BluetoothProfile.HID_DEVICE) return
        if (my != session) {
          adapter?.closeProfileProxy(BluetoothProfile.HID_DEVICE, proxy)
          return
        }
        val h = proxy as BluetoothHidDevice
        hid = h
        register(h, my)
      }

      override fun onServiceDisconnected(profile: Int) {
        if (profile != BluetoothProfile.HID_DEVICE || my != session) return
        hid = null
        registered = false
        host = null
        emit("off", null)
      }
    }

  private fun callbackFor(my: Int): BluetoothHidDevice.Callback =
    object : BluetoothHidDevice.Callback() {
      override fun onAppStatusChanged(pluggedDevice: BluetoothDevice?, registered: Boolean) {
        if (my != session) return
        this@HidController.registered = registered
        if (!registered) {
          host = null
          emit("off", null)
          return
        }
        emit("ready", null)
        val target = pluggedDevice ?: wantedAddress?.let {
          try {
            adapter?.getRemoteDevice(it)
          } catch (e: IllegalArgumentException) {
            null
          }
        }
        if (target != null) hid?.connect(target)
      }

      override fun onConnectionStateChanged(device: BluetoothDevice?, state: Int) {
        if (my != session) return
        if (host == null || host?.address == device?.address) resetInput()
        when (state) {
          BluetoothProfile.STATE_CONNECTED -> {
            host = device
            emit("connected", device)
          }
          BluetoothProfile.STATE_CONNECTING -> emit("connecting", device)
          BluetoothProfile.STATE_DISCONNECTING -> emit("disconnecting", device)
          else -> {
            if (host?.address == device?.address) host = null
            emit(if (registered) "ready" else "off", device)
          }
        }
      }

      override fun onGetReport(device: BluetoothDevice?, type: Byte, id: Byte, bufferSize: Int) {
        val size = when (id) {
          HidDescriptor.CONSUMER_ID -> HidDescriptor.CONSUMER_SIZE
          HidDescriptor.MOUSE_ID -> HidDescriptor.MOUSE_SIZE
          else -> HidDescriptor.KEYBOARD_SIZE
        }
        hid?.replyReport(device, type, id, ByteArray(size))
      }
    }

  companion object {
    private const val SDP_NAME = "Controle Tevê"
    private const val SDP_DESCRIPTION = "Controle remoto pelo celular"
    private const val SDP_PROVIDER = "Tevê"
    private const val PRESS_MS = 40L
    private const val GAP_MS = 15L
    private const val CLICK_MS = 15L
    private const val MOVE_MS = 8L
  }
}
