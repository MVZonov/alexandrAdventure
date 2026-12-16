$ErrorActionPreference = "Stop"

$proj = $PSScriptRoot
$sdk = Join-Path $env:LOCALAPPDATA "Android\Sdk"
$bt = Join-Path $sdk "build-tools\35.0.0"
$jar = Join-Path $sdk "platforms\android-35\android.jar"
$javac = Join-Path "C:\Program Files\Common Files\Oracle\Java\javapath" "javac.exe"
$jarTool = Join-Path "C:\Program Files\Java\jdk-22\bin" "jar.exe"
$keytool = Join-Path "C:\Program Files\Java\jdk-22\bin" "keytool.exe"
$build = Join-Path $proj "build"
$ks = Join-Path $proj "keystore\debug.keystore"
$vcFile = Join-Path $proj "version-code.txt"

New-Item -ItemType Directory -Force -Path (Split-Path $ks) | Out-Null
$vc = 1
if (Test-Path $vcFile) { $vc = [int](Get-Content -LiteralPath $vcFile) + 1 }
Set-Content -LiteralPath $vcFile -Value $vc

if (Test-Path $build) { Remove-Item -Recurse -Force $build }
New-Item -ItemType Directory -Force -Path $build, "$build\gen", "$build\classes", "$build\dex" | Out-Null

& "$bt\aapt2.exe" compile --dir "$proj\res" -o "$build\res.zip"
if ($LASTEXITCODE -ne 0) { throw "aapt2 compile failed" }

& "$bt\aapt2.exe" link -o "$build\app-unsigned.apk" -I "$jar" --manifest "$proj\AndroidManifest.xml" -A "$proj\assets" --java "$build\gen" --version-code $vc --min-sdk-version 24 --target-sdk-version 35 "$build\res.zip"
if ($LASTEXITCODE -ne 0) { throw "aapt2 link failed" }

& $javac -source 8 -target 8 -encoding UTF-8 -classpath "$jar" -d "$build\classes" "$build\gen\com\alexandr\chukhonya\R.java" "$proj\src\com\alexandr\chukhonya\MainActivity.java"
if ($LASTEXITCODE -ne 0) { throw "javac failed" }

& $jarTool cf "$build\classes.jar" -C "$build\classes" .
if ($LASTEXITCODE -ne 0) { throw "jar failed" }

& "$bt\d8.bat" --lib "$jar" --min-api 24 --output "$build\dex" "$build\classes.jar"
if ($LASTEXITCODE -ne 0) { throw "d8 failed" }

Add-Type -AssemblyName System.IO.Compression.FileSystem
$zip = [System.IO.Compression.ZipFile]::Open("$build\app-unsigned.apk", "Update")
$existing = $zip.GetEntry("classes.dex")
if ($existing) { $existing.Delete() }
[System.IO.Compression.ZipFileExtensions]::CreateEntryFromFile($zip, "$build\dex\classes.dex", "classes.dex") | Out-Null
$zip.Dispose()

& "$bt\zipalign.exe" -f -p 4 "$build\app-unsigned.apk" "$build\app-aligned.apk"
if ($LASTEXITCODE -ne 0) { throw "zipalign failed" }

if (-not (Test-Path $ks)) {
    & $keytool -genkeypair -v -keystore $ks -storepass android -keypass android -alias androiddebugkey -keyalg RSA -keysize 2048 -validity 10000 -dname "CN=Android Debug,O=Android,C=US"
    if ($LASTEXITCODE -ne 0) { throw "keytool failed" }
}

$out = Join-Path (Split-Path $proj -Parent) "serdce-chukhoni.apk"
& "$bt\apksigner.bat" sign --ks $ks --ks-pass pass:android --key-pass pass:android --out "$out" "$build\app-aligned.apk"
if ($LASTEXITCODE -ne 0) { throw "apksigner sign failed" }

& "$bt\apksigner.bat" verify --print-certs "$out"
if ($LASTEXITCODE -ne 0) { throw "apksigner verify failed" }

Write-Output ("versionCode: " + $vc)
Get-Item $out | Select-Object FullName, Length

