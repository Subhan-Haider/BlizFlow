param(
    [string]$Sdk = $env:ANDROID_HOME,
    [string]$Jdk = $env:JAVA_HOME,
    [string]$Server = 'https://bizflow.subhanh.com',
    [string]$DebugKeystore
)

$ErrorActionPreference = 'Stop'
if (-not $Sdk) {
    $Sdk = Join-Path $env:LOCALAPPDATA 'Android\Sdk'
    if (-not (Test-Path -LiteralPath $Sdk)) { $Sdk = Join-Path $env:USERPROFILE 'AppData\Local\Android\Sdk' }
}
if (-not $Jdk) { $Jdk = 'C:\Program Files\Android\Android Studio\jbr' }
$serverUri = [Uri]$Server
if ($serverUri.Scheme -ne 'https' -or $serverUri.AbsolutePath -ne '/' -or $serverUri.Query -or $serverUri.Fragment -or $serverUri.UserInfo) {
    throw 'Server must be an HTTPS origin.'
}
$Server = $serverUri.GetLeftPart([UriPartial]::Authority)
$toolsPath = Join-Path $Sdk 'build-tools\36.0.0'
$androidJar = Join-Path $Sdk 'platforms\android-36\android.jar'
$javaBin = Join-Path $Jdk 'bin'
$env:JAVA_HOME = $Jdk

function Invoke-AndroidBuildTool([string]$Executable, [string[]]$Arguments) {
    if (-not (Test-Path -LiteralPath $Executable)) { throw "Build tool unavailable: $Executable" }
    & $Executable @Arguments
    if ($LASTEXITCODE -ne 0) { throw "Build tool failed: $Executable ($LASTEXITCODE)" }
}

$build = Join-Path $PSScriptRoot ('build\sdk-' + [Guid]::NewGuid().ToString('N'))
$classes = Join-Path $build 'classes'
$dex = Join-Path $build 'dex'
$output = Join-Path $PSScriptRoot 'build\outputs'
New-Item -ItemType Directory -Force -Path $classes,$dex,$output | Out-Null
$localEnvPath = Join-Path $PSScriptRoot '..\.env.local'
function Get-FirebaseValue([string]$Name, [string]$Pattern) {
    $value = [Environment]::GetEnvironmentVariable($Name)
    if (-not $value -and (Test-Path -LiteralPath $localEnvPath)) {
        $line = Select-String -LiteralPath $localEnvPath -Pattern ('^\s*' + $Name + '\s*=') | Select-Object -First 1
        if ($line) { $value = ($line.Line -split '=', 2)[1].Trim().Trim('"', "'") }
    }
    if (-not $value -or $value.Trim() -cnotmatch $Pattern) {
        throw "Set $Name to a valid Firebase client value before building."
    }
    $value.Trim()
}
$apiKey = Get-FirebaseValue 'NEXT_PUBLIC_FIREBASE_API_KEY' '^[A-Za-z0-9_-]+$'
$project = Get-FirebaseValue 'NEXT_PUBLIC_FIREBASE_PROJECT_ID' '^[a-z0-9-]+$'
$buildConfig = Join-Path $build 'BuildConfig.java'
@"
package com.blizflow.mobile;
final class BuildConfig {
    static final String FIREBASE_API_KEY = "$apiKey";
    static final String FIREBASE_PROJECT_ID = "$project";
    static final String APP_SERVER = "$Server";
}
"@ | Set-Content -LiteralPath $buildConfig -Encoding utf8
$resourceZip = Join-Path $build 'resources.zip'
$unsigned = Join-Path $build 'unsigned.apk'
$aligned = Join-Path $build 'aligned.apk'
$apk = Join-Path $output 'BizFlow-Android-debug.apk'
$source = Join-Path $PSScriptRoot 'src\main'
$manifest = Join-Path $build 'AndroidManifest.xml'
$manifestContent = [xml](Get-Content -Raw -LiteralPath (Join-Path $source 'AndroidManifest.xml'))
$manifestContent.DocumentElement.SetAttribute('package', 'com.blizflow.mobile')
$manifestContent.Save($manifest)
$gradleConfig = Get-Content -Raw -LiteralPath (Join-Path $PSScriptRoot 'build.gradle')
$versionCode = [Regex]::Match($gradleConfig, '(?m)^\s*versionCode\s+(\d+)').Groups[1].Value
$versionName = [Regex]::Match($gradleConfig, "(?m)^\s*versionName\s+['""]([^'""]+)").Groups[1].Value
if (-not $versionCode -or -not $versionName) { throw 'Android version is missing from build.gradle.' }
Invoke-AndroidBuildTool (Join-Path $toolsPath 'aapt2.exe') @('compile','--dir',(Join-Path $source 'res'),'-o',$resourceZip)
Invoke-AndroidBuildTool (Join-Path $toolsPath 'aapt2.exe') @(
    'link','-I',$androidJar,'--manifest',$manifest,'--java',$build,
    '--min-sdk-version','26','--target-sdk-version','36',
    '--version-code',$versionCode,'--version-name',$versionName,'-o',$unsigned,$resourceZip
)
function Get-ScanAsset([string]$Url, [string]$Hash) {
    $file = Join-Path $PSScriptRoot ('build\' + $Url.Split('/')[-1])
    if (!(Test-Path -LiteralPath $file)) {
        Invoke-WebRequest -Uri $Url -OutFile $file
    }
    if ((Get-FileHash -LiteralPath $file).Hash -ne $Hash) { throw "Invalid scanner dependency: $file" }
    return $file
}
$barcode = Get-ScanAsset 'https://repo.maven.apache.org/maven2/com/google/zxing/core/3.5.3/core-3.5.3.jar' '8D8064C1636FDAEF7189DD9055C7D59950A8940A12F2293956446EC3C109FD82'
$ocr = Get-ScanAsset 'https://repo.maven.apache.org/maven2/com/rmtheis/tess-two/9.1.0/tess-two-9.1.0.aar' '99F307367539699E3FDDD09E0F27F24AF14655C545B7B8CCEA29277266C10AD8'
$english = Get-ScanAsset 'https://raw.githubusercontent.com/tesseract-ocr/tessdata/3.04.00/eng.traineddata' 'C0515C9F1E0C79E1069FCC05C2B2F6A6841FB5E1082D695DB160333C1154F06D'
$scan = Join-Path $build 'scan'
[IO.Compression.ZipFile]::ExtractToDirectory($ocr,$scan)
Rename-Item -LiteralPath (Join-Path $scan 'jni') -NewName 'lib'
$assets = New-Item -ItemType Directory -Path (Join-Path $scan 'assets')
Copy-Item -LiteralPath $english -Destination $assets.FullName
$ocrJar = Join-Path $scan 'classes.jar'
$javaSources = @(Get-ChildItem -LiteralPath (Join-Path $source 'java') -Filter '*.java' -Recurse -File | Where-Object Name -ne 'BuildConfig.java' | Select-Object -ExpandProperty FullName)
$resourcesSource = Join-Path $build 'com\blizflow\mobile\R.java'
Invoke-AndroidBuildTool (Join-Path $javaBin 'javac.exe') (@('-encoding','UTF-8','-source','17','-target','17','-classpath',"$androidJar;$barcode;$ocrJar",'-d',$classes,$buildConfig,$resourcesSource)+$javaSources)
$archive = Join-Path $build 'classes.jar'
Invoke-AndroidBuildTool (Join-Path $javaBin 'jar.exe') @('--create','--file',$archive,'-C',$classes,'.')
Invoke-AndroidBuildTool (Join-Path $toolsPath 'd8.bat') @('--min-api','26','--lib',$androidJar,'--output',$dex,$archive,$barcode,$ocrJar)
Invoke-AndroidBuildTool (Join-Path $javaBin 'jar.exe') @('--update','--file',$unsigned,'-C',$dex,'classes.dex','-C',$scan,'lib','-C',$scan,'assets')
Invoke-AndroidBuildTool (Join-Path $toolsPath 'zipalign.exe') @('-f','4',$unsigned,$aligned)
$key = $DebugKeystore
if (-not $key) {
    $studioKey = Join-Path $env:USERPROFILE '.android\debug.keystore'
    $key = if (Test-Path -LiteralPath $studioKey) { $studioKey } else { Join-Path $output 'debug.keystore' }
}
if ($DebugKeystore -and -not (Test-Path -LiteralPath $key)) { throw 'The specified debug keystore does not exist.' }
if (-not (Test-Path -LiteralPath $key)) {
    Invoke-AndroidBuildTool (Join-Path $javaBin 'keytool.exe') @(
        '-genkeypair','-keystore',$key,'-storepass','android','-keypass','android','-alias','androiddebugkey',
        '-dname','CN=Android Debug,O=Android,C=US','-keyalg','RSA','-keysize','2048','-validity','10000'
    )
}
Invoke-AndroidBuildTool (Join-Path $toolsPath 'apksigner.bat') @(
    'sign','--ks',$key,'--ks-pass','pass:android','--key-pass','pass:android','--out',$apk,$aligned
)
Invoke-AndroidBuildTool (Join-Path $toolsPath 'apksigner.bat') @('verify','--verbose',$apk)
Write-Output $apk
