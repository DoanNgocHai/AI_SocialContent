$ErrorActionPreference = "Stop"
Add-Type -AssemblyName System.Speech
New-Item -ItemType Directory -Path .local -Force | Out-Null
$path = Join-Path $PWD ".local/tep-voice.wav"
if (Test-Path -LiteralPath $path) { throw "Fixture already exists" }
$speaker = New-Object System.Speech.Synthesis.SpeechSynthesizer
try {
    $speaker.SetOutputToWaveFile($path)
    $speaker.Speak("Is the glass leaking? Look closely.")
} finally {
    $speaker.Dispose()
}
