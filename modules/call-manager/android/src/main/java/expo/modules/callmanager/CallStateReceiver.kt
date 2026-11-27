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
        // DO NOT bring LeadCare to the foreground while the call is ongoing.
        // The user should remain on the phone dialer / system calling UI.
      }

      TelephonyManager.EXTRA_STATE_IDLE -> {
        // Call ended (cut) - query the call that just ended and bring LeadCare back
        val pm = context.getSystemService(Context.POWER_SERVICE) as? android.os.PowerManager
        val wakeLock = pm?.newWakeLock(android.os.PowerManager.PARTIAL_WAKE_LOCK, "leadcare:call_ended_wake")
        try {
          wakeLock?.acquire(5000L)
        } catch (_: Exception) {}

        try {
          // Allow Android Telephony a moment (250ms) to commit the call to CallLog.Calls
          var latestCall = CallManagerModule.queryLatestDeviceCall(context, 180_000L)
          if (latestCall == null) {
            try {
              Thread.sleep(250L)
            } catch (_: Exception) {}
            latestCall = CallManagerModule.queryLatestDeviceCall(context, 180_000L)
          }

          val phone = latestCall?.phoneNumber
            ?: incomingNumber
            ?: CallManagerModule.lookupLatestCallNumber(context)
            ?: "Unknown"

          val name = latestCall?.contactName
            ?: if (phone != "Unknown") CallManagerModule.lookupContactName(context, phone) else null

          val duration = latestCall?.durationSeconds ?: 0
          val direction = latestCall?.direction ?: "outgoing"
          val timestamp = latestCall?.timestamp ?: now

          val recording = if (duration > 0 && phone != "Unknown") {
            CallManagerModule.findMatchingPhoneRecording(context, phone, timestamp, now)
          } else null

          // Always persist pending call disposition so app can consume it immediately upon cold start
          CallManagerModule.savePendingCallDisposition(
            context,
            phoneNumber = phone,
            contactName = name,
            durationSeconds = duration,
            direction = direction,
            startTime = timestamp,
            recordingPath = recording
          )

          // Bring LeadCare back to foreground if overlay permission is granted
          if (CallManagerModule.hasOverlayPermission(context)) {
            CallManagerModule.bringAppToForeground(
              context,
              phoneNumber = phone,
              contactName = name,
              durationSeconds = duration,
              direction = direction,
              startTime = timestamp,
              recordingPath = recording
            )
          }
        } catch (e: Exception) {
          Log.w(TAG, "Error handling call ended in receiver: ${e.message}")
        }
      }
    }
  }
}
