package expo.modules.tvbluetooth

import android.bluetooth.BluetoothAdapter
import android.content.Intent
import android.provider.Settings
import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition

/** Ponte entre o JavaScript e o [HidController]. */
class TvBluetoothModule : Module() {
  private var controller: HidController? = null
  @Volatile private var destroyed = false

  private fun ctl(): HidController {
    controller?.let { return it }
    val context = appContext.reactContext ?: throw IllegalStateException("App ainda não iniciou")
    return HidController(context.applicationContext) { status, address, name ->
      if (!destroyed) {
        try {
          sendEvent(EVENT_STATUS, mapOf("status" to status, "address" to address, "name" to name))
        } catch (e: Exception) {
          // O app pode estar fechando; o aviso não é essencial.
        }
      }
    }.also { controller = it }
  }

  override fun definition() = ModuleDefinition {
    Name("TvBluetooth")

    Events(EVENT_STATUS)

    Function("availability") { ctl().availability() }

    Function("getStatus") { ctl().currentStatus() }

    AsyncFunction("start") { ctl().start() }

    AsyncFunction("stop") { ctl().stop() }

    AsyncFunction("pairedDevices") { ctl().pairedDevices() }

    AsyncFunction("connect") { address: String -> ctl().connect(address) }

    AsyncFunction("disconnect") { ctl().disconnect() }

    Function("keyboard") { modifiers: Int, usage: Int -> ctl().keyboard(modifiers, usage) }

    Function("consumer") { usage: Int -> ctl().consumer(usage) }

    Function("holdModifiers") { modifiers: Int -> ctl().holdModifiers(modifiers) }

    Function("mouseMove") { dx: Int, dy: Int, wheel: Int -> ctl().mouseMove(dx, dy, wheel) }

    Function("mouseButtons") { buttons: Int -> ctl().mouseButtons(buttons) }

    /** Abre a tela de Bluetooth do celular (para parear com a TV). */
    Function("openBluetoothSettings") {
      val intent = Intent(Settings.ACTION_BLUETOOTH_SETTINGS).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
      (appContext.currentActivity ?: appContext.reactContext)?.startActivity(intent)
      true
    }

    /** Deixa o celular visível por 2 minutos (para a TV encontrar em "Adicionar acessório"). */
    Function("makeDiscoverable") {
      val intent = Intent(BluetoothAdapter.ACTION_REQUEST_DISCOVERABLE)
        .putExtra(BluetoothAdapter.EXTRA_DISCOVERABLE_DURATION, 120)
      val activity = appContext.currentActivity
      if (activity != null) {
        activity.startActivity(intent)
      } else {
        appContext.reactContext?.startActivity(intent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK))
      }
      true
    }

    OnDestroy {
      destroyed = true
      controller?.stop()
      controller = null
    }
  }

  companion object {
    private const val EVENT_STATUS = "onStatus"
  }
}
