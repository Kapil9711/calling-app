package expo.modules.callmanager

import android.Manifest
import android.app.Notification
import android.app.NotificationChannel
import android.app.NotificationManager
import android.app.Service
import android.content.Context
import android.content.Intent
import android.content.pm.PackageManager
import android.content.pm.ServiceInfo
import android.media.MediaRecorder
import android.os.Build
import android.os.IBinder
import android.util.Log
import androidx.core.app.NotificationCompat
import androidx.core.app.ServiceCompat
import androidx.core.content.ContextCompat
import java.io.File

class CallRecordingService : Service() {

  companion object {
    private const val TAG = "VeloCallRecordingSvc"
    private const val CHANNEL_ID = "velocall_recording_channel"
    private const val NOTIFICATION_ID = 4102

    const val ACTION_START_RECORDING = "expo.modules.callmanager.ACTION_START_RECORDING"
    const val ACTION_PAUSE_RECORDING = "expo.modules.callmanager.ACTION_PAUSE_RECORDING"
    const val ACTION_RESUME_RECORDING = "expo.modules.callmanager.ACTION_RESUME_RECORDING"
    const val ACTION_STOP_RECORDING = "expo.modules.callmanager.ACTION_STOP_RECORDING"

    const val EXTRA_OUTPUT_PATH = "extra_output_path"
    const val EXTRA_PHONE_NUMBER = "extra_phone_number"

    @Volatile
    var isRecordingActive: Boolean = false
      private set

    @Volatile
    var isRecordingPaused: Boolean = false
      private set

    @Volatile
    var activeRecordingPath: String? = null
      private set

    fun buildTargetFile(context: Context, normalizedPhone: String, timestamp: Long): File {
      val dir = File(context.filesDir, "recordings")
      if (!dir.exists()) {
        dir.mkdirs()
      }
      val safePhone = normalizedPhone.ifEmpty { "unknown" }
      return File(dir, "${safePhone}_${timestamp}.m4a")
    }
  }

  private var mediaRecorder: MediaRecorder? = null
  private var currentOutputPath: String? = null

  override fun onBind(intent: Intent?): IBinder? = null

  override fun onCreate() {
    super.onCreate()
    createNotificationChannel()
  }

  override fun onStartCommand(intent: Intent?, flags: Int, startId: Int): Int {
    when (intent?.action) {
      ACTION_START_RECORDING -> {
        val outputPath = intent.getStringExtra(EXTRA_OUTPUT_PATH)
        val phoneNumber = intent.getStringExtra(EXTRA_PHONE_NUMBER) ?: "Call"
        startForegroundCompat(phoneNumber)
        if (!outputPath.isNullOrBlank()) {
          startRecorder(outputPath)
        }
      }
      ACTION_PAUSE_RECORDING -> {
        pauseRecorder()
      }
      ACTION_RESUME_RECORDING -> {
        resumeRecorder()
      }
      ACTION_STOP_RECORDING -> {
        stopRecorder()
        ServiceCompat.stopForeground(this, ServiceCompat.STOP_FOREGROUND_REMOVE)
        stopSelf()
      }
      else -> {
        startForegroundCompat("Call")
      }
    }
    return START_NOT_STICKY
  }

  override fun onDestroy() {
    stopRecorder()
    super.onDestroy()
  }

  private fun createNotificationChannel() {
    if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
      val channel = NotificationChannel(
        CHANNEL_ID,
        "VeloCall Call Recording",
        NotificationManager.IMPORTANCE_LOW
      ).apply {
        description = "Active call audio recording indicator"
        setShowBadge(false)
      }
      val nm = getSystemService(Context.NOTIFICATION_SERVICE) as NotificationManager
      nm.createNotificationChannel(channel)
    }
  }

  private fun startForegroundCompat(phoneNumber: String) {
    val notification: Notification = NotificationCompat.Builder(this, CHANNEL_ID)
      .setContentTitle("VeloCall Recording Active")
      .setContentText("Recording call with $phoneNumber")
      .setSmallIcon(android.R.drawable.ic_btn_speak_now)
      .setOngoing(true)
      .setPriority(NotificationCompat.PRIORITY_LOW)
      .build()

    val hasMic = ContextCompat.checkSelfPermission(
      this,
      Manifest.permission.RECORD_AUDIO
    ) == PackageManager.PERMISSION_GRANTED

    val serviceType = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.R) {
      if (hasMic) {
        ServiceInfo.FOREGROUND_SERVICE_TYPE_MICROPHONE or ServiceInfo.FOREGROUND_SERVICE_TYPE_PHONE_CALL
      } else {
        ServiceInfo.FOREGROUND_SERVICE_TYPE_PHONE_CALL
      }
    } else {
      0
    }

    ServiceCompat.startForeground(this, NOTIFICATION_ID, notification, serviceType)
  }

  private fun startRecorder(outputPath: String) {
    stopRecorder()

    val file = File(outputPath)
    file.parentFile?.mkdirs()

    val sourcesToTry = intArrayOf(
      MediaRecorder.AudioSource.VOICE_COMMUNICATION,
      MediaRecorder.AudioSource.MIC
    )

    for (source in sourcesToTry) {
      val recorder = createMediaRecorder()
      try {
        recorder.apply {
          setAudioSource(source)
          setOutputFormat(MediaRecorder.OutputFormat.MPEG_4)
          setAudioEncoder(MediaRecorder.AudioEncoder.AAC)
          setAudioSamplingRate(44100)
          setAudioEncodingBitRate(96000)
          setOutputFile(outputPath)
          prepare()
          start()
        }
        mediaRecorder = recorder
        currentOutputPath = outputPath
        activeRecordingPath = outputPath
        isRecordingActive = true
        isRecordingPaused = false
        Log.i(TAG, "Recording started with source=$source at $outputPath")
        return
      } catch (e: Exception) {
        Log.w(TAG, "AudioSource $source failed: ${e.message}")
        try {
          recorder.reset()
          recorder.release()
        } catch (_: Exception) {
        }
      }
    }

    Log.e(TAG, "All MediaRecorder audio sources failed for $outputPath")
    isRecordingActive = false
    isRecordingPaused = false
  }

  private fun pauseRecorder() {
    if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.N && isRecordingActive && !isRecordingPaused) {
      try {
        mediaRecorder?.pause()
        isRecordingPaused = true
      } catch (e: Exception) {
        Log.w(TAG, "Failed to pause MediaRecorder: ${e.message}")
      }
    }
  }

  private fun resumeRecorder() {
    if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.N && isRecordingActive && isRecordingPaused) {
      try {
        mediaRecorder?.resume()
        isRecordingPaused = false
      } catch (e: Exception) {
        Log.w(TAG, "Failed to resume MediaRecorder: ${e.message}")
      }
    }
  }

  private fun stopRecorder() {
    val recorder = mediaRecorder ?: return
    mediaRecorder = null
    try {
      recorder.stop()
    } catch (e: Exception) {
      Log.w(TAG, "MediaRecorder stop error (short or empty recording): ${e.message}")
      currentOutputPath?.let { path ->
        val file = File(path)
        if (file.exists() && file.length() == 0L) {
          file.delete()
        }
      }
    } finally {
      try {
        recorder.reset()
        recorder.release()
      } catch (_: Exception) {
      }
      isRecordingActive = false
      isRecordingPaused = false
    }
  }

  @Suppress("DEPRECATION")
  private fun createMediaRecorder(): MediaRecorder {
    return if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S) {
      MediaRecorder(this)
    } else {
      MediaRecorder()
    }
  }
}
