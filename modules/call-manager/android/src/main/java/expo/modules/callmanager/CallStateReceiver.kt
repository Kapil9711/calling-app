package expo.modules.callmanager

import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent
import android.telephony.TelephonyManager
import android.util.Log

class CallStateReceiver : BroadcastReceiver() {
  companion object {
    private const val TAG = "LeadCareCallReceiver"
    private var lastHandledState: String? = null
    private var lastHandledTime: Long = 0L
  }

  override fun onReceive(context: Context?, intent: Intent?) {
    if (context == null || intent == null) return
    if (intent.action != TelephonyManager.ACTION_PHONE_STATE_CHANGED) return

    val stateStr = intent.getStringExtra(TelephonyManager.EXTRA_STATE) ?: return
    val incomingNumber = intent.getStringExtra(TelephonyManager.EXTRA_INCOMING_NUMBER)
    val now = System.currentTimeMillis()

    // Debounce rapid duplicate broadcasts
    if (stateStr == lastHandledState && (now - lastHandledTime) < 1200L) {
      return
    }
    lastHandledState = stateStr
    lastHandledTime = now

    Log.d(TAG, "Phone state changed: $stateStr (number: $incomingNumber)")

    when (stateStr) {
      TelephonyManager.EXTRA_STATE_OFFHOOK -> {
        // Call is active (incoming answered or outgoing placed).
        // If overlay permission is granted, bring LeadCare to the foreground automatically!
        if (CallManagerModule.hasOverlayPermission(context)) {
          CallManagerModule.bringAppToForeground(context, incomingNumber)
        }
      }

      TelephonyManager.EXTRA_STATE_IDLE -> {
        // Call ended - bring LeadCare back so the user can complete the post-call disposition
        if (CallManagerModule.hasOverlayPermission(context)) {
          CallManagerModule.bringAppToForeground(context, incomingNumber)
        }
      }
    }
  }
}
