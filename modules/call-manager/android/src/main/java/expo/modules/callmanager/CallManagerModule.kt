package expo.modules.callmanager

import android.Manifest
import android.annotation.SuppressLint
import android.app.DatePickerDialog
import android.app.TimePickerDialog
import android.content.Context
import android.content.Intent
import android.content.pm.PackageManager
import android.net.Uri
import android.os.Build
import android.os.Environment
import android.os.Handler
import android.os.Looper
import android.os.PowerManager
import android.provider.CallLog
import android.provider.ContactsContract
import android.provider.MediaStore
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
import java.util.Calendar
import kotlin.math.abs

class CallManagerModule : Module() {
  companion object {
    private const val TAG = "LeadCareManager"
    private var lastForegroundTriggerTime: Long = 0L

    const val PREFS_NAME = "leadcare_call_prefs"
    const val KEY_PENDING_PHONE = "pending_call_phone"
    const val KEY_PENDING_NAME = "pending_call_name"
    const val KEY_PENDING_DURATION = "pending_call_duration"
    const val KEY_PENDING_DIRECTION = "pending_call_direction"
    const val KEY_PENDING_START_TIME = "pending_call_start_time"
    const val KEY_PENDING_RECORDING = "pending_call_recording"
    const val KEY_PENDING_SAVED_AT = "pending_call_saved_at"

    data class LatestCallDetails(
      val phoneNumber: String,
      val contactName: String?,
      val durationSeconds: Int,
      val direction: String,
      val timestamp: Long
    )

    fun hasPermission(ctx: Context, permission: String): Boolean {
      return ContextCompat.checkSelfPermission(ctx, permission) == PackageManager.PERMISSION_GRANTED
    }

    fun normalizeDigits(raw: String?): String {
      if (raw.isNullOrBlank()) return ""
      return raw.filter { it.isDigit() }
    }

    fun hasOverlayPermission(ctx: Context): Boolean {
      return if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M) {
        Settings.canDrawOverlays(ctx)
      } else {
        true
      }
    }

    fun openOverlaySettings(ctx: Context): Boolean {
      return try {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M) {
          val intent = Intent(
            Settings.ACTION_MANAGE_OVERLAY_PERMISSION,
            Uri.parse("package:${ctx.packageName}")
          ).apply {
            addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
          }
          ctx.startActivity(intent)
          true
        } else {
          false
        }
      } catch (e: Exception) {
        try {
          val fallback = Intent(Settings.ACTION_MANAGE_OVERLAY_PERMISSION).apply {
            addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
          }
          ctx.startActivity(fallback)
          true
        } catch (err: Exception) {
          Log.w(TAG, "Cannot open overlay settings: ${err.message}")
          false
        }
      }
    }

    fun isIgnoringBatteryOptimizations(ctx: Context): Boolean {
      return if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M) {
        val pm = ctx.getSystemService(Context.POWER_SERVICE) as? PowerManager
        pm?.isIgnoringBatteryOptimizations(ctx.packageName) ?: false
      } else {
        true
      }
    }

    @SuppressLint("BatteryLife")
    fun requestIgnoreBatteryOptimizations(ctx: Context): Boolean {
      if (Build.VERSION.SDK_INT < Build.VERSION_CODES.M) return true
      val pm = ctx.getSystemService(Context.POWER_SERVICE) as? PowerManager
      if (pm?.isIgnoringBatteryOptimizations(ctx.packageName) == true) {
        return true
      }
      return try {
        val intent = Intent(Settings.ACTION_REQUEST_IGNORE_BATTERY_OPTIMIZATIONS).apply {
          data = Uri.parse("package:${ctx.packageName}")
          addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
        }
        ctx.startActivity(intent)
        true
      } catch (e: Exception) {
        try {
          val fallback = Intent(Settings.ACTION_IGNORE_BATTERY_OPTIMIZATION_SETTINGS).apply {
            addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
          }
          ctx.startActivity(fallback)
          true
        } catch (err: Exception) {
          Log.w(TAG, "Cannot open battery optimization settings: ${err.message}")
          false
        }
      }
    }

    fun savePendingCallDisposition(
      ctx: Context,
      phoneNumber: String,
      contactName: String?,
      durationSeconds: Int,
      direction: String,
      startTime: Long,
      recordingPath: String?
    ) {
      try {
        val prefs = ctx.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE)
        prefs.edit().apply {
          putString(KEY_PENDING_PHONE, phoneNumber)
          putString(KEY_PENDING_NAME, contactName)
          putInt(KEY_PENDING_DURATION, durationSeconds)
          putString(KEY_PENDING_DIRECTION, direction)
          putLong(KEY_PENDING_START_TIME, startTime)
          putString(KEY_PENDING_RECORDING, recordingPath)
          putLong(KEY_PENDING_SAVED_AT, System.currentTimeMillis())
          apply()
        }
        Log.d(TAG, "Saved pending call disposition: $phoneNumber ($contactName)")
      } catch (e: Exception) {
        Log.w(TAG, "Failed to save pending call disposition: ${e.message}")
      }
    }

    fun getPendingCallDisposition(ctx: Context): Map<String, Any?>? {
      return try {
        val prefs = ctx.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE)
        val savedAt = prefs.getLong(KEY_PENDING_SAVED_AT, 0L)
        val now = System.currentTimeMillis()
        if (savedAt <= 0L || (now - savedAt) > 180_000L) {
          clearPendingCallDisposition(ctx)
          return null
        }
        val phone = prefs.getString(KEY_PENDING_PHONE, null) ?: return null
        val name = prefs.getString(KEY_PENDING_NAME, null)
        val duration = prefs.getInt(KEY_PENDING_DURATION, 0)
        val direction = prefs.getString(KEY_PENDING_DIRECTION, "outgoing") ?: "outgoing"
        val startTime = prefs.getLong(KEY_PENDING_START_TIME, savedAt)
        val recording = prefs.getString(KEY_PENDING_RECORDING, null)

        mapOf(
          "phoneNumber" to phone,
          "contactName" to name,
          "durationSeconds" to duration,
          "direction" to direction,
          "startTime" to startTime.toDouble(),
          "recordingPath" to recording
        )
      } catch (e: Exception) {
        Log.w(TAG, "Failed to get pending call disposition: ${e.message}")
        null
      }
    }

    fun clearPendingCallDisposition(ctx: Context) {
      try {
        val prefs = ctx.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE)
        prefs.edit().clear().apply()
      } catch (_: Exception) {}
    }

    fun lookupContactName(ctx: Context, phoneNumber: String): String? {
      if (!hasPermission(ctx, Manifest.permission.READ_CONTACTS)) return null
      if (phoneNumber.isBlank() || phoneNumber == "Unknown") return null
      return try {
        val uri = Uri.withAppendedPath(ContactsContract.PhoneLookup.CONTENT_FILTER_URI, Uri.encode(phoneNumber))
        val projection = arrayOf(ContactsContract.PhoneLookup.DISPLAY_NAME)
        ctx.contentResolver.query(uri, projection, null, null, null)?.use { cursor ->
          if (cursor.moveToFirst()) {
            val idx = cursor.getColumnIndex(ContactsContract.PhoneLookup.DISPLAY_NAME)
            if (idx >= 0) cursor.getString(idx)?.takeIf { it.isNotBlank() } else null
          } else null
        }
      } catch (e: Exception) {
        null
      }
    }

    fun lookupLatestCallNumber(ctx: Context?): String? {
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

    fun queryLatestDeviceCall(
      ctx: Context?,
      maxAgeMs: Long = 180_000L,
      minStartTimeMs: Long = 0L
    ): LatestCallDetails? {
      if (ctx == null || !hasPermission(ctx, Manifest.permission.READ_CALL_LOG)) return null
      return try {
        val projection = arrayOf(
          CallLog.Calls._ID,
          CallLog.Calls.NUMBER,
          CallLog.Calls.CACHED_NAME,
          CallLog.Calls.TYPE,
          CallLog.Calls.DATE,
          CallLog.Calls.DURATION
        )
        val now = System.currentTimeMillis()
        val cursor = ctx.contentResolver.query(
          CallLog.Calls.CONTENT_URI,
          projection,
          null,
          null,
          "${CallLog.Calls.DATE} DESC"
        )
        cursor?.use { c ->
          if (c.moveToFirst()) {
            val numIdx = c.getColumnIndex(CallLog.Calls.NUMBER)
            val nameIdx = c.getColumnIndex(CallLog.Calls.CACHED_NAME)
            val typeIdx = c.getColumnIndex(CallLog.Calls.TYPE)
            val dateIdx = c.getColumnIndex(CallLog.Calls.DATE)
            val durIdx = c.getColumnIndex(CallLog.Calls.DURATION)

            val number = if (numIdx >= 0) c.getString(numIdx) else null
            val cachedName = if (nameIdx >= 0) c.getString(nameIdx) else null
            val typeInt = if (typeIdx >= 0) c.getInt(typeIdx) else CallLog.Calls.OUTGOING_TYPE
            val timestamp = if (dateIdx >= 0) c.getLong(dateIdx) else 0L
            val duration = if (durIdx >= 0) c.getInt(durIdx) else 0

            if (!number.isNullOrBlank()) {
              val isRecent = (now - timestamp) <= maxAgeMs || (minStartTimeMs > 0L && timestamp >= (minStartTimeMs - 15_000L))
              if (isRecent) {
                val resolvedName = cachedName?.takeIf { it.isNotBlank() } ?: lookupContactName(ctx, number)
                val direction = when (typeInt) {
                  CallLog.Calls.INCOMING_TYPE -> "incoming"
                  CallLog.Calls.MISSED_TYPE, CallLog.Calls.REJECTED_TYPE -> "missed"
                  else -> "outgoing"
                }
                return LatestCallDetails(
                  phoneNumber = number,
                  contactName = resolvedName,
                  durationSeconds = duration,
                  direction = direction,
                  timestamp = timestamp
                )
              }
            }
          }
          null
        }
      } catch (e: Exception) {
        Log.w(TAG, "queryLatestDeviceCall error: ${e.message}")
        null
      }
    }

    fun findMatchingPhoneRecording(
      ctx: Context,
      phoneNumber: String,
      callStartTimeMs: Long,
      callEndTimeMs: Long = System.currentTimeMillis()
    ): String? {
      val norm = normalizeDigits(phoneNumber)
      val suffix = if (norm.length > 7) norm.takeLast(10) else norm
      val startTime = if (callStartTimeMs > 0L) callStartTimeMs else callEndTimeMs - 60_000L

      // 1. Query MediaStore Audio
      try {
        val projection = arrayOf(
          MediaStore.Audio.Media._ID,
          MediaStore.Audio.Media.DATA,
          MediaStore.Audio.Media.DISPLAY_NAME,
          MediaStore.Audio.Media.TITLE,
          MediaStore.Audio.Media.DATE_MODIFIED
        )
        val minDateSec = (startTime - 180_000L) / 1000L
        val maxDateSec = (callEndTimeMs + 180_000L) / 1000L
        val selection = "${MediaStore.Audio.Media.DATE_MODIFIED} >= ? AND ${MediaStore.Audio.Media.DATE_MODIFIED} <= ?"
        val selectionArgs = arrayOf(minDateSec.toString(), maxDateSec.toString())

        val cursor = ctx.contentResolver.query(
          MediaStore.Audio.Media.EXTERNAL_CONTENT_URI,
          projection,
          selection,
          selectionArgs,
          "${MediaStore.Audio.Media.DATE_MODIFIED} DESC"
        )

        cursor?.use { c ->
          val dataIdx = c.getColumnIndex(MediaStore.Audio.Media.DATA)
          val nameIdx = c.getColumnIndex(MediaStore.Audio.Media.DISPLAY_NAME)
          val titleIdx = c.getColumnIndex(MediaStore.Audio.Media.TITLE)

          while (c.moveToNext()) {
            val path = if (dataIdx >= 0) c.getString(dataIdx) else null
            val name = if (nameIdx >= 0) c.getString(nameIdx) else ""
            val title = if (titleIdx >= 0) c.getString(titleIdx) else ""
            val combined = "${name.orEmpty()} ${title.orEmpty()} ${path.orEmpty()}"

            if (suffix.isNotEmpty() && combined.contains(suffix)) {
              if (path != null && File(path).exists() && File(path).length() > 0L) {
                return path
              }
            }
            if (combined.contains("Call", ignoreCase = true) || combined.contains("Recordings/Call", ignoreCase = true)) {
              if (path != null && File(path).exists() && File(path).length() > 0L) {
                return path
              }
            }
          }
        }
      } catch (e: Exception) {
        Log.w(TAG, "Error querying MediaStore for recordings: ${e.message}")
      }

      // 2. Scan standard device recording directories
      val candidateDirs = listOf(
        File(Environment.getExternalStorageDirectory(), "Recordings/Call"),
        File(Environment.getExternalStorageDirectory(), "Recordings"),
        File(Environment.getExternalStorageDirectory(), "Call"),
        File(Environment.getExternalStorageDirectory(), "Music/Recordings/Call"),
        File(Environment.getExternalStorageDirectory(), "Voice Recorder"),
        File(Environment.getExternalStorageDirectory(), "Sounds"),
        File(ctx.filesDir, "recordings")
      )

      val validExtensions = setOf("m4a", "mp3", "amr", "3gp", "aac", "wav", "ogg")

      for (dir in candidateDirs) {
        if (!dir.exists() || !dir.isDirectory) continue
        val files = dir.listFiles { f ->
          f.isFile && f.length() > 0L && validExtensions.contains(f.extension.lowercase())
        } ?: continue

        for (file in files) {
          val name = file.name
          if (suffix.isNotEmpty() && normalizeDigits(name).contains(suffix)) {
            return file.absolutePath
          }
          val lastMod = file.lastModified()
          if (abs(lastMod - callEndTimeMs) <= 180_000L || abs(lastMod - startTime) <= 180_000L) {
            if (name.contains("Call", ignoreCase = true) || dir.name.contains("Call", ignoreCase = true)) {
              return file.absolutePath
            }
          }
        }
      }

      return null
    }

    fun bringAppToForeground(
      ctx: Context,
      phoneNumber: String? = null,
      contactName: String? = null,
      durationSeconds: Int = 0,
      direction: String = "outgoing",
      startTime: Long = System.currentTimeMillis(),
      recordingPath: String? = null
    ) {
      val now = System.currentTimeMillis()
      if (now - lastForegroundTriggerTime < 800L) {
        return
      }
      lastForegroundTriggerTime = now

      if (!phoneNumber.isNullOrBlank()) {
        savePendingCallDisposition(
          ctx,
          phoneNumber,
          contactName,
          durationSeconds,
          direction,
          startTime,
          recordingPath
        )
      }

      try {
        val launchIntent = ctx.packageManager.getLaunchIntentForPackage(ctx.packageName)?.apply {
          addFlags(
            Intent.FLAG_ACTIVITY_NEW_TASK or
              Intent.FLAG_ACTIVITY_SINGLE_TOP or
              Intent.FLAG_ACTIVITY_CLEAR_TOP or
              Intent.FLAG_ACTIVITY_REORDER_TO_FRONT
          )
          putExtra("from_call_overlay", true)
          if (!phoneNumber.isNullOrBlank()) {
            putExtra("phone_number", phoneNumber)
          }
          if (!contactName.isNullOrBlank()) {
            putExtra("contact_name", contactName)
          }
          putExtra("duration_seconds", durationSeconds)
          putExtra("call_direction", direction)
          putExtra("call_start_time", startTime)
          if (!recordingPath.isNullOrBlank()) {
            putExtra("recording_path", recordingPath)
          }
        }
        if (launchIntent != null) {
          ctx.startActivity(launchIntent)
        }
      } catch (e: Exception) {
        Log.w(TAG, "Could not bring app to foreground: ${e.message}")
      }
    }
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
        "READ_CONTACTS" to hasPermission(ctx, Manifest.permission.READ_CONTACTS),
        "RECORD_AUDIO" to hasPermission(ctx, Manifest.permission.RECORD_AUDIO),
        "POST_NOTIFICATIONS" to if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU) {
          hasPermission(ctx, Manifest.permission.POST_NOTIFICATIONS)
        } else {
          true
        },
        "SYSTEM_ALERT_WINDOW" to hasOverlayPermission(ctx),
        "IGNORE_BATTERY_OPTIMIZATIONS" to isIgnoringBatteryOptimizations(ctx)
      )
    }

    Function("canDrawOverlays") {
      val ctx = appContext.reactContext ?: return@Function false
      hasOverlayPermission(ctx)
    }

    Function("requestOverlayPermission") {
      val ctx = appContext.reactContext ?: return@Function false
      openOverlaySettings(ctx)
    }

    Function("isIgnoringBatteryOptimizations") {
      val ctx = appContext.reactContext ?: return@Function false
      isIgnoringBatteryOptimizations(ctx)
    }

    Function("requestIgnoreBatteryOptimizations") {
      val ctx = appContext.reactContext ?: return@Function false
      requestIgnoreBatteryOptimizations(ctx)
    }

    Function("bringAppToForeground") {
      val ctx = appContext.reactContext ?: return@Function false
      bringAppToForeground(ctx, activePhoneNumber)
      true
    }

    Function("getPendingCallEnded") {
      val ctx = appContext.reactContext ?: return@Function null
      getPendingCallDisposition(ctx)
    }

    Function("clearPendingCallEnded") {
      val ctx = appContext.reactContext ?: return@Function false
      clearPendingCallDisposition(ctx)
      true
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
      try {
        val intent = Intent(ctx, CallRecordingService::class.java).apply {
          action = CallRecordingService.ACTION_PAUSE_RECORDING
        }
        ctx.startService(intent)
        true
      } catch (e: Exception) {
        Log.w(TAG, "pauseRecording failed: ${e.message}")
        false
      }
    }

    Function("resumeRecording") {
      val ctx = appContext.reactContext ?: return@Function false
      try {
        val intent = Intent(ctx, CallRecordingService::class.java).apply {
          action = CallRecordingService.ACTION_RESUME_RECORDING
        }
        ctx.startService(intent)
        true
      } catch (e: Exception) {
        Log.w(TAG, "resumeRecording failed: ${e.message}")
        false
      }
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

    AsyncFunction("getDeviceContacts") { limit: Int?, promise: Promise ->
      val ctx = reactContext
      try {
        val results = queryDeviceContacts(ctx, (limit ?: 1000).coerceIn(1, 5000))
        if (results.isNotEmpty()) {
          promise.resolve(results)
          return@AsyncFunction
        }
      } catch (e: Exception) {
        Log.w(TAG, "Direct contact query skipped: ${e.message}")
      }

      // Fallback: extract unique callers from device call logs
      try {
        val callLogs = queryDeviceCallLogs(ctx, (limit ?: 500).coerceIn(1, 1000))
        val seen = mutableSetOf<String>()
        val fromLogs = mutableListOf<Map<String, Any?>>()
        for (log in callLogs) {
          val num = log["phoneNumber"] as? String ?: continue
          val clean = num.replace(Regex("\\D"), "")
          if (clean.length >= 7 && !seen.contains(clean)) {
            seen.add(clean)
            val name = (log["contactName"] as? String)?.takeIf { it.isNotBlank() }
              ?: lookupContactName(ctx, num)
              ?: num
            fromLogs.add(mapOf("name" to name, "phone" to num))
          }
        }
        promise.resolve(fromLogs)
      } catch (e2: Exception) {
        Log.w(TAG, "Error importing callers from call logs: ${e2.message}")
        promise.resolve(emptyList<Map<String, Any?>>())
      }
    }

    AsyncFunction("findDeviceRecording") { phoneNumber: String, callTimestampMs: Double?, promise: Promise ->
      val ctx = reactContext
      try {
        val ts = if (callTimestampMs != null && callTimestampMs > 0) callTimestampMs.toLong() else System.currentTimeMillis()
        val path = findMatchingPhoneRecording(ctx, phoneNumber, ts)
        promise.resolve(path)
      } catch (e: Exception) {
        Log.w(TAG, "Error finding device recording: ${e.message}")
        promise.resolve(null)
      }
    }

    AsyncFunction("showDatePicker") { initialTimestampMs: Double?, promise: Promise ->
      val activity = appContext.currentActivity ?: run {
        promise.reject("E_NO_ACTIVITY", "Current activity not available", null)
        return@AsyncFunction
      }

      activity.runOnUiThread {
        val cal = Calendar.getInstance()
        if (initialTimestampMs != null && initialTimestampMs > 0.0) {
          cal.timeInMillis = initialTimestampMs.toLong()
        }
        val y = cal.get(Calendar.YEAR)
        val m = cal.get(Calendar.MONTH)
        val d = cal.get(Calendar.DAY_OF_MONTH)

        val picker = DatePickerDialog(activity, { _, year, month, dayOfMonth ->
          promise.resolve(
            mapOf(
              "year" to year,
              "month" to month,
              "day" to dayOfMonth
            )
          )
        }, y, m, d)

        picker.setOnCancelListener {
          promise.resolve(null)
        }
        picker.show()
      }
    }

    AsyncFunction("showTimePicker") { initialTimestampMs: Double?, is24Hour: Boolean?, promise: Promise ->
      val activity = appContext.currentActivity ?: run {
        promise.reject("E_NO_ACTIVITY", "Current activity not available", null)
        return@AsyncFunction
      }

      activity.runOnUiThread {
        val cal = Calendar.getInstance()
        if (initialTimestampMs != null && initialTimestampMs > 0.0) {
          cal.timeInMillis = initialTimestampMs.toLong()
        }
        val h = cal.get(Calendar.HOUR_OF_DAY)
        val min = cal.get(Calendar.MINUTE)

        val picker = TimePickerDialog(activity, { _, hourOfDay, minute ->
          promise.resolve(
            mapOf(
              "hour" to hourOfDay,
              "minute" to minute
            )
          )
        }, h, min, is24Hour ?: false)

        picker.setOnCancelListener {
          promise.resolve(null)
        }
        picker.show()
      }
    }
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

        val resolvedPhone = activePhoneNumber ?: pendingOutgoingPhone
        activePhoneNumber = resolvedPhone
        activeDirection = if (hadRinging) "incoming" else "outgoing"
        callStartTimeMs = System.currentTimeMillis()
        currentRecordingPath = null

        sendEvent(
          "onCallStarted",
          bundleOf(
            "phoneNumber" to (resolvedPhone ?: "Unknown"),
            "direction" to activeDirection,
            "startTime" to callStartTimeMs.toDouble(),
            "recordingPath" to null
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

        // If phone wasn't tracked (e.g. user called directly from native dialer),
        // query CallLog.Calls with a brief delay for Android OS to flush the new call entry.
        val currentKnownPhone = activePhoneNumber?.takeIf { it.isNotBlank() && it != "Unknown" }
          ?: pendingOutgoingPhone?.takeIf { it.isNotBlank() && it != "Unknown" }

        var latestCall: LatestCallDetails? = null
        if (ctx != null) {
          latestCall = queryLatestDeviceCall(ctx)
          if (latestCall == null && currentKnownPhone == null) {
            try {
              Thread.sleep(250L)
            } catch (_: Exception) {}
            latestCall = queryLatestDeviceCall(ctx)
          }
        }

        val resolvedPhone = currentKnownPhone
          ?: latestCall?.phoneNumber
          ?: lookupLatestCallNumber(ctx)
          ?: "Unknown"

        val resolvedContactName = latestCall?.contactName
          ?: (if (ctx != null && resolvedPhone != "Unknown") lookupContactName(ctx, resolvedPhone) else null)

        val endTime = System.currentTimeMillis()
        var durationSeconds = if (wasOffhook && callStartTimeMs > 0L) {
          ((endTime - callStartTimeMs) / 1000L).toInt().coerceAtLeast(1)
        } else {
          0
        }
        if (durationSeconds <= 0 && latestCall != null && latestCall.durationSeconds > 0) {
          durationSeconds = latestCall.durationSeconds
        }

        val finalDirection = if (!wasOffhook && wasRinging) {
          "missed"
        } else if (latestCall != null && (activeDirection == "outgoing" || activeDirection == "incoming")) {
          latestCall.direction
        } else {
          activeDirection
        }

        // Discover call recording produced by native phone dialer (Samsung etc.)
        val validRecordingPath = if (ctx != null && durationSeconds > 0) {
          findMatchingPhoneRecording(ctx, resolvedPhone, callStartTimeMs, endTime)
        } else null

        sendEvent(
          "onCallEnded",
          bundleOf(
            "phoneNumber" to resolvedPhone,
            "contactName" to resolvedContactName,
            "direction" to finalDirection,
            "startTime" to (if (callStartTimeMs > 0L) callStartTimeMs else (latestCall?.timestamp ?: endTime)).toDouble(),
            "durationSeconds" to durationSeconds,
            "recordingPath" to validRecordingPath
          )
        )

        if (ctx != null) {
          bringAppToForeground(
            ctx,
            phoneNumber = resolvedPhone,
            contactName = resolvedContactName,
            durationSeconds = durationSeconds,
            direction = finalDirection,
            startTime = if (callStartTimeMs > 0L) callStartTimeMs else (latestCall?.timestamp ?: endTime),
            recordingPath = validRecordingPath
          )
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
    try {
      val stopIntent = Intent(ctx, CallRecordingService::class.java).apply {
        action = CallRecordingService.ACTION_STOP_RECORDING
      }
      ctx.startService(stopIntent)
    } catch (e: Exception) {
      Log.w(TAG, "Error stopping recording service: ${e.message}")
    }
  }

  private fun queryDeviceCallLogs(ctx: Context, limit: Int): List<Map<String, Any?>> {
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
        val resolvedName = (cachedName?.takeIf { it.isNotBlank() }) ?: lookupContactName(ctx, number)

        val direction = when (typeInt) {
          CallLog.Calls.INCOMING_TYPE -> "incoming"
          CallLog.Calls.MISSED_TYPE, CallLog.Calls.REJECTED_TYPE -> "missed"
          else -> "outgoing"
        }

        val matchingRecording = if (duration > 0) {
          findMatchingPhoneRecording(ctx, number, timestamp, timestamp + (duration * 1000L))
        } else null

        list.add(
          mapOf(
            "id" to "device-$rawId",
            "phoneNumber" to number,
            "contactName" to resolvedName,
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

  private fun queryDeviceContacts(ctx: Context, limit: Int): List<Map<String, Any?>> {
    if (!hasPermission(ctx, Manifest.permission.READ_CONTACTS)) {
      Log.w(TAG, "queryDeviceContacts: READ_CONTACTS permission not granted")
      return emptyList()
    }
    val list = mutableListOf<Map<String, Any?>>()
    val projection = arrayOf(
      ContactsContract.CommonDataKinds.Phone.CONTACT_ID,
      ContactsContract.CommonDataKinds.Phone.DISPLAY_NAME,
      ContactsContract.CommonDataKinds.Phone.NUMBER
    )

    val cursor = ctx.contentResolver.query(
      ContactsContract.CommonDataKinds.Phone.CONTENT_URI,
      projection,
      null,
      null,
      "${ContactsContract.CommonDataKinds.Phone.DISPLAY_NAME} ASC"
    ) ?: return list

    val seenPhones = mutableSetOf<String>()

    cursor.use { c ->
      val idIdx = c.getColumnIndex(ContactsContract.CommonDataKinds.Phone.CONTACT_ID)
      val nameIdx = c.getColumnIndex(ContactsContract.CommonDataKinds.Phone.DISPLAY_NAME)
      val numIdx = c.getColumnIndex(ContactsContract.CommonDataKinds.Phone.NUMBER)

      while (c.moveToNext() && list.size < limit) {
        val rawId = if (idIdx >= 0) c.getString(idIdx) else "${list.size}"
        val name = if (nameIdx >= 0) c.getString(nameIdx)?.trim() else null
        val number = if (numIdx >= 0) c.getString(numIdx)?.trim() else null

        if (!number.isNullOrBlank()) {
          val digits = normalizeDigits(number)
          val suffix = if (digits.length > 10) digits.takeLast(10) else digits
          if (suffix.isNotEmpty() && !seenPhones.contains(suffix)) {
            seenPhones.add(suffix)
            val displayName = name?.takeIf { it.isNotBlank() } ?: number
            list.add(
              mapOf(
                "id" to "device-c-$rawId-${list.size}",
                "name" to displayName,
                "phone" to number
              )
            )
          }
        }
      }
    }
    return list
  }
}
