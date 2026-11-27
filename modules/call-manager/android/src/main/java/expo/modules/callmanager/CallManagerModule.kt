package expo.modules.callmanager

import android.Manifest
import android.annotation.SuppressLint
import android.content.Context
import android.content.Intent
import android.content.pm.PackageManager
import android.net.Uri
import android.os.Build
import android.provider.CallLog
import android.provider.Settings
import android.telephony.PhoneStateListener
import android.telephony.TelephonyCallback
import android.telephony.TelephonyManager
import android.util.Log
import androidx.core.content.ContextCompat
import androidx.core.os.bundleOf
import expo.modules.kotlin.Promise
import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition
import java.io.File
import kotlin.math.abs

class CallManagerModule : Module() {
  companion object {
    private const val TAG = "VeloCallManager"
  }

  private var telephonyCallback: Any? = null
  @Suppress("DEPRECATION")
  private var legacyPhoneStateListener: PhoneStateListener? = null
  private var isListening = false

  private var lastCallState: Int = TelephonyManager.CALL_STATE_IDLE
  private var hadRinging: Boolean = false
  private var pendingOutgoingPhone: String? = null
  private var activePhoneNumber: String? = null
  private var activeDirection: String = "outgoing"
  private var callStartTimeMs: Long = 0L
  private var currentRecordingPath: String? = null

  private val reactContext: Context
    get() = appContext.reactContext ?: throw IllegalStateException("React context unavailable")

  override fun definition() = ModuleDefinition {
    Name("CallManager")

    Events("onCallStarted", "onCallEnded", "onCallStateChanged")

    OnCreate {
      tryRegisterTelephonyListener()
    }

    OnDestroy {
      unregisterTelephonyListener()
    }

    Function("startCallStateListener") {
      tryRegisterTelephonyListener()
    }

    Function("getPermissionsStatus") {
      val ctx = appContext.reactContext ?: return@Function emptyMap<String, Boolean>()
      mapOf(
        "CALL_PHONE" to hasPermission(ctx, Manifest.permission.CALL_PHONE),
        "READ_PHONE_STATE" to hasPermission(ctx, Manifest.permission.READ_PHONE_STATE),
        "READ_CALL_LOG" to hasPermission(ctx, Manifest.permission.READ_CALL_LOG),
        "RECORD_AUDIO" to hasPermission(ctx, Manifest.permission.RECORD_AUDIO),
        "POST_NOTIFICATIONS" to if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU) {
          hasPermission(ctx, Manifest.permission.POST_NOTIFICATIONS)
        } else {
          true
        }
      )
    }

    Function("openAppSettings") {
      val ctx = reactContext
      val intent = Intent(
        Settings.ACTION_APPLICATION_DETAILS_SETTINGS,
        Uri.fromParts("package", ctx.packageName, null)
      ).apply {
        addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
      }
      ctx.startActivity(intent)
    }

    AsyncFunction("makeCall") { phoneNumber: String, promise: Promise ->
      val ctx = reactContext
      if (!hasPermission(ctx, Manifest.permission.CALL_PHONE)) {
        promise.reject("E_PERMISSION_DENIED", "CALL_PHONE permission is not granted.", null)
        return@AsyncFunction
      }

      tryRegisterTelephonyListener()

      pendingOutgoingPhone = phoneNumber
      activePhoneNumber = phoneNumber
      activeDirection = "outgoing"
      hadRinging = false

      try {
        val intent = Intent(Intent.ACTION_CALL).apply {
          data = Uri.parse("tel:${Uri.encode(phoneNumber)}")
          addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
        }
        ctx.startActivity(intent)
        promise.resolve(true)
      } catch (e: Exception) {
        pendingOutgoingPhone = null
        promise.reject("E_CALL_FAILED", "Failed to initiate call: ${e.message}", e)
      }
    }

    Function("pauseRecording") {
      val ctx = appContext.reactContext ?: return@Function false
      val intent = Intent(ctx, CallRecordingService::class.java).apply {
        action = CallRecordingService.ACTION_PAUSE_RECORDING
      }
      ctx.startService(intent)
      true
    }

    Function("resumeRecording") {
      val ctx = appContext.reactContext ?: return@Function false
      val intent = Intent(ctx, CallRecordingService::class.java).apply {
        action = CallRecordingService.ACTION_RESUME_RECORDING
      }
      ctx.startService(intent)
      true
    }

    Function("stopRecording") {
      stopRecordingService()
      currentRecordingPath
    }

    Function("isRecording") {
      CallRecordingService.isRecordingActive
    }

    AsyncFunction("getDeviceCallLogs") { limit: Int, promise: Promise ->
      val ctx = reactContext
      if (!hasPermission(ctx, Manifest.permission.READ_CALL_LOG)) {
        promise.resolve(emptyList<Map<String, Any?>>())
        return@AsyncFunction
      }

      try {
        val results = queryDeviceCallLogs(ctx, limit.coerceIn(1, 250))
        promise.resolve(results)
      } catch (e: Exception) {
        promise.reject("E_CALL_LOG_QUERY", "Failed to query device call logs: ${e.message}", e)
      }
    }
  }

  private fun hasPermission(ctx: Context, permission: String): Boolean {
    return ContextCompat.checkSelfPermission(ctx, permission) == PackageManager.PERMISSION_GRANTED
  }

  private fun normalizeDigits(raw: String?): String {
    if (raw.isNullOrBlank()) return ""
    return raw.filter { it.isDigit() }
  }

  @SuppressLint("MissingPermission")
  private fun tryRegisterTelephonyListener(): Boolean {
    val ctx = appContext.reactContext ?: return false
    if (!hasPermission(ctx, Manifest.permission.READ_PHONE_STATE)) {
      return false
    }
    if (isListening) return true

    val telephonyManager = ctx.getSystemService(Context.TELEPHONY_SERVICE) as? TelephonyManager
      ?: return false

    return try {
      if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S) {
        val cb = object : TelephonyCallback(), TelephonyCallback.CallStateListener {
          override fun onCallStateChanged(state: Int) {
            handleCallState(state, null)
          }
        }
        telephonyManager.registerTelephonyCallback(ctx.mainExecutor, cb)
        telephonyCallback = cb
      } else {
        @Suppress("DEPRECATION")
        val listener = object : PhoneStateListener() {
          @Deprecated("Deprecated in Java")
          override fun onCallStateChanged(state: Int, phoneNumber: String?) {
            handleCallState(state, phoneNumber)
          }
        }
        @Suppress("DEPRECATION")
        telephonyManager.listen(listener, PhoneStateListener.LISTEN_CALL_STATE)
        legacyPhoneStateListener = listener
      }
      isListening = true
      true
    } catch (e: Exception) {
      Log.w(TAG, "Unable to register telephony listener: ${e.message}")
      false
    }
  }

  private fun unregisterTelephonyListener() {
    val ctx = appContext.reactContext ?: return
    val telephonyManager = ctx.getSystemService(Context.TELEPHONY_SERVICE) as? TelephonyManager ?: return
    try {
      if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S) {
        val cb = telephonyCallback as? TelephonyCallback
        if (cb != null) {
          telephonyManager.unregisterTelephonyCallback(cb)
        }
        telephonyCallback = null
      } else {
        @Suppress("DEPRECATION")
        val listener = legacyPhoneStateListener
        if (listener != null) {
          @Suppress("DEPRECATION")
          telephonyManager.listen(listener, PhoneStateListener.LISTEN_NONE)
        }
        legacyPhoneStateListener = null
      }
    } catch (_: Exception) {
    } finally {
      isListening = false
    }
  }

  private fun handleCallState(state: Int, incomingNumber: String?) {
    if (!incomingNumber.isNullOrBlank()) {
      activePhoneNumber = incomingNumber
    }

    val stateName = when (state) {
      TelephonyManager.CALL_STATE_RINGING -> "RINGING"
      TelephonyManager.CALL_STATE_OFFHOOK -> "OFFHOOK"
      else -> "IDLE"
    }
    sendEvent("onCallStateChanged", bundleOf("state" to stateName, "phoneNumber" to activePhoneNumber))

    when (state) {
      TelephonyManager.CALL_STATE_RINGING -> {
        hadRinging = true
        activeDirection = "incoming"
        lastCallState = state
      }

      TelephonyManager.CALL_STATE_OFFHOOK -> {
        if (lastCallState == TelephonyManager.CALL_STATE_OFFHOOK) return
        lastCallState = state

        val resolvedPhone = activePhoneNumber ?: pendingOutgoingPhone ?: "Unknown"
        activePhoneNumber = resolvedPhone
        activeDirection = if (hadRinging) "incoming" else "outgoing"
        callStartTimeMs = System.currentTimeMillis()

        val ctx = appContext.reactContext
        if (ctx != null && hasPermission(ctx, Manifest.permission.RECORD_AUDIO)) {
          val normalized = normalizeDigits(resolvedPhone)
          val targetFile = CallRecordingService.buildTargetFile(ctx, normalized, callStartTimeMs)
          currentRecordingPath = targetFile.absolutePath
          val serviceIntent = Intent(ctx, CallRecordingService::class.java).apply {
            action = CallRecordingService.ACTION_START_RECORDING
            putExtra(CallRecordingService.EXTRA_OUTPUT_PATH, targetFile.absolutePath)
            putExtra(CallRecordingService.EXTRA_PHONE_NUMBER, resolvedPhone)
          }
          ContextCompat.startForegroundService(ctx, serviceIntent)
        } else {
          currentRecordingPath = null
        }

        sendEvent(
          "onCallStarted",
          bundleOf(
            "phoneNumber" to resolvedPhone,
            "direction" to activeDirection,
            "startTime" to callStartTimeMs.toDouble(),
            "recordingPath" to currentRecordingPath
          )
        )
      }

      TelephonyManager.CALL_STATE_IDLE -> {
        if (lastCallState == TelephonyManager.CALL_STATE_IDLE) return
        val wasOffhook = lastCallState == TelephonyManager.CALL_STATE_OFFHOOK
        val wasRinging = hadRinging || lastCallState == TelephonyManager.CALL_STATE_RINGING
        lastCallState = TelephonyManager.CALL_STATE_IDLE

        val ctx = appContext.reactContext
        stopRecordingService()

        val resolvedPhone = activePhoneNumber ?: pendingOutgoingPhone ?: lookupLatestCallNumber(ctx) ?: "Unknown"
        val endTime = System.currentTimeMillis()
        val durationSeconds = if (wasOffhook && callStartTimeMs > 0L) {
          ((endTime - callStartTimeMs) / 1000L).toInt().coerceAtLeast(1)
        } else {
          0
        }
        val finalDirection = if (!wasOffhook && wasRinging) "missed" else activeDirection

        val validRecordingPath = currentRecordingPath?.let { path ->
          val file = File(path)
          if (file.exists() && file.length() > 0L) path else null
        }

        sendEvent(
          "onCallEnded",
          bundleOf(
            "phoneNumber" to resolvedPhone,
            "direction" to finalDirection,
            "startTime" to (if (callStartTimeMs > 0L) callStartTimeMs else endTime).toDouble(),
            "durationSeconds" to durationSeconds,
            "recordingPath" to validRecordingPath
          )
        )

        if (wasOffhook && ctx != null) {
          bringAppToForeground(ctx)
        }

        hadRinging = false
        pendingOutgoingPhone = null
        activePhoneNumber = null
        callStartTimeMs = 0L
        currentRecordingPath = null
      }
    }
  }

  private fun stopRecordingService() {
    val ctx = appContext.reactContext ?: return
    if (CallRecordingService.isRecordingActive) {
      try {
        val stopIntent = Intent(ctx, CallRecordingService::class.java).apply {
          action = CallRecordingService.ACTION_STOP_RECORDING
        }
        ctx.startService(stopIntent)
      } catch (e: Exception) {
        Log.w(TAG, "Error stopping recording service: ${e.message}")
      }
    }
  }

  private fun bringAppToForeground(ctx: Context) {
    try {
      val launchIntent = ctx.packageManager.getLaunchIntentForPackage(ctx.packageName)?.apply {
        addFlags(
          Intent.FLAG_ACTIVITY_NEW_TASK or
            Intent.FLAG_ACTIVITY_SINGLE_TOP or
            Intent.FLAG_ACTIVITY_REORDER_TO_FRONT
        )
      }
      if (launchIntent != null) {
        ctx.startActivity(launchIntent)
      }
    } catch (e: Exception) {
      Log.w(TAG, "Could not bring app to foreground: ${e.message}")
    }
  }

  private fun lookupLatestCallNumber(ctx: Context?): String? {
    if (ctx == null || !hasPermission(ctx, Manifest.permission.READ_CALL_LOG)) return null
    return try {
      val cursor = ctx.contentResolver.query(
        CallLog.Calls.CONTENT_URI,
        arrayOf(CallLog.Calls.NUMBER),
        null,
        null,
        "${CallLog.Calls.DATE} DESC"
      )
      cursor?.use {
        if (it.moveToFirst()) it.getString(0) else null
      }
    } catch (_: Exception) {
      null
    }
  }

  private fun queryDeviceCallLogs(ctx: Context, limit: Int): List<Map<String, Any?>> {
    val recordingsDir = File(ctx.filesDir, "recordings")
    val recordingFiles = if (recordingsDir.exists()) {
      recordingsDir.listFiles { f -> f.isFile && f.extension == "m4a" && f.length() > 0L }?.toList()
        ?: emptyList()
    } else {
      emptyList()
    }

    val list = mutableListOf<Map<String, Any?>>()
    val projection = arrayOf(
      CallLog.Calls._ID,
      CallLog.Calls.NUMBER,
      CallLog.Calls.CACHED_NAME,
      CallLog.Calls.TYPE,
      CallLog.Calls.DATE,
      CallLog.Calls.DURATION
    )

    val cursor = ctx.contentResolver.query(
      CallLog.Calls.CONTENT_URI,
      projection,
      null,
      null,
      "${CallLog.Calls.DATE} DESC"
    ) ?: return list

    cursor.use { c ->
      val idIdx = c.getColumnIndex(CallLog.Calls._ID)
      val numIdx = c.getColumnIndex(CallLog.Calls.NUMBER)
      val nameIdx = c.getColumnIndex(CallLog.Calls.CACHED_NAME)
      val typeIdx = c.getColumnIndex(CallLog.Calls.TYPE)
      val dateIdx = c.getColumnIndex(CallLog.Calls.DATE)
      val durIdx = c.getColumnIndex(CallLog.Calls.DURATION)

      while (c.moveToNext() && list.size < limit) {
        val rawId = if (idIdx >= 0) c.getString(idIdx) else "${list.size}"
        val number = (if (numIdx >= 0) c.getString(numIdx) else null) ?: "Unknown"
        val cachedName = if (nameIdx >= 0) c.getString(nameIdx) else null
        val typeInt = if (typeIdx >= 0) c.getInt(typeIdx) else CallLog.Calls.OUTGOING_TYPE
        val timestamp = if (dateIdx >= 0) c.getLong(dateIdx) else 0L
        val duration = if (durIdx >= 0) c.getInt(durIdx) else 0

        val direction = when (typeInt) {
          CallLog.Calls.INCOMING_TYPE -> "incoming"
          CallLog.Calls.MISSED_TYPE, CallLog.Calls.REJECTED_TYPE -> "missed"
          else -> "outgoing"
        }

        val matchingRecording = findMatchingRecording(recordingFiles, number, timestamp)

        list.add(
          mapOf(
            "id" to "device-$rawId",
            "phoneNumber" to number,
            "contactName" to cachedName,
            "direction" to direction,
            "timestamp" to timestamp.toDouble(),
            "durationSeconds" to duration,
            "recordingPath" to matchingRecording
          )
        )
      }
    }
    return list
  }

  private fun findMatchingRecording(
    files: List<File>,
    phoneNumber: String,
    callTimestampMs: Long
  ): String? {
    if (files.isEmpty() || callTimestampMs <= 0L) return null
    val norm = normalizeDigits(phoneNumber)
    val suffix = if (norm.length > 7) norm.takeLast(10) else norm

    var bestMatch: File? = null
    var bestDelta = Long.MAX_VALUE

    for (file in files) {
      val stem = file.nameWithoutExtension
      val parts = stem.split("_")
      if (parts.size < 2) continue
      val filePhone = parts[0]
      val fileTs = parts.last().toLongOrNull() ?: continue

      val phoneMatches = suffix.isNotEmpty() &&
        (filePhone == norm || filePhone.endsWith(suffix) || norm.endsWith(filePhone))
      if (!phoneMatches) continue

      val delta = abs(fileTs - callTimestampMs)
      // Recording starts shortly after call initiation (within 90 seconds window)
      if (delta <= 90_000L && delta < bestDelta) {
        bestDelta = delta
        bestMatch = file
      }
    }
    return bestMatch?.absolutePath
  }
}
