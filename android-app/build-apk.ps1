param(
    [string]$Sdk = $env:ANDROID_HOME,
    [string]$Jdk = $env:JAVA_HOME,
    [string]$Server = 'https://blizflow.subhanh.com',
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
$firebaseSource = Get-Content -Raw -LiteralPath (Join-Path $PSScriptRoot '..\src\firebase\index.ts')
function Get-FirebaseDefault([string]$Name) {
    $match = [Regex]::Match($firebaseSource, 'process\.env\.' + $Name + '\s*\|\|\s*"([^"]+)"')
    if (-not $match.Success) { throw "Missing public Firebase default: $Name" }
    $match.Groups[1].Value
}
$apiKey = Get-FirebaseDefault 'NEXT_PUBLIC_FIREBASE_API_KEY'
$project = Get-FirebaseDefault 'NEXT_PUBLIC_FIREBASE_PROJECT_ID'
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
$apk = Join-Path $output 'BlizFlow-Android-debug.apk'
$source = Join-Path $PSScriptRoot 'src\main'
$manifest = Join-Path $build 'AndroidManifest.xml'
$manifestContent = Get-Content -Raw -LiteralPath (Join-Path $source 'AndroidManifest.xml')
$manifestContent.Replace('<manifest ', '<manifest package="com.blizflow.mobile" ') | Set-Content -LiteralPath $manifest -Encoding utf8
Invoke-AndroidBuildTool (Join-Path $toolsPath 'aapt2.exe') @('compile','--dir',(Join-Path $source 'res'),'-o',$resourceZip)
Invoke-AndroidBuildTool (Join-Path $toolsPath 'aapt2.exe') @(
    'link','-I',$androidJar,'--manifest',$manifest,
    '--min-sdk-version','26','--target-sdk-version','36',
    '--version-code','6','--version-name','1.5','-o',$unsigned,$resourceZip
)
$javaSources = @(Get-ChildItem -LiteralPath (Join-Path $source 'java') -Filter '*.java' -Recurse -File | Select-Object -ExpandProperty FullName)
Invoke-AndroidBuildTool (Join-Path $javaBin 'javac.exe') (@('-encoding','UTF-8','-source','17','-target','17','-classpath',$androidJar,'-d',$classes,$buildConfig)+$javaSources)
$archive = Join-Path $build 'classes.jar'
Invoke-AndroidBuildTool (Join-Path $javaBin 'jar.exe') @('--create','--file',$archive,'-C',$classes,'.')
Invoke-AndroidBuildTool (Join-Path $toolsPath 'd8.bat') @('--min-api','26','--lib',$androidJar,'--output',$dex,$archive)
Invoke-AndroidBuildTool (Join-Path $javaBin 'jar.exe') @('--update','--file',$unsigned,'-C',$dex,'classes.dex')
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
