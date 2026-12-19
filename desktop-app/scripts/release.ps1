# Local build and CI share one Windows x64 release path. No upload or publishing.
[CmdletBinding()]
param(
    [switch]$SkipInstall,
    [switch]$ExistingBuild
)

$ErrorActionPreference = 'Stop'
Set-StrictMode -Version Latest

function Invoke-BlizFlowNpm {
    param([string[]]$Arguments)
    & npm.cmd @Arguments
    if ($LASTEXITCODE -ne 0) {
        throw "npm $Arguments failed with code $LASTEXITCODE"
    }
}

$OriginalTestAsar = $env:TEST_ASAR
Push-Location (Split-Path -Parent $PSScriptRoot)
try {
    if ($env:OS -ne 'Windows_NT') { throw 'Use a Windows x64 machine.' }
    if (-not $SkipInstall) {
        Invoke-BlizFlowNpm -Arguments @('ci', '--no-fund', '--no-audit')
    }
    Invoke-BlizFlowNpm -Arguments @('audit', '--audit-level=high')
    & node node_modules/electron/install.js
    if ($LASTEXITCODE -ne 0) { throw 'Unable to install the Electron runtime for testing' }
    Invoke-BlizFlowNpm -Arguments @('test')
    if (-not $ExistingBuild) {
        Invoke-BlizFlowNpm -Arguments @('run', 'release')
    }
    $env:TEST_ASAR = '1'
    Invoke-BlizFlowNpm -Arguments @('run', 'smoke')

    $dist = (Resolve-Path -LiteralPath $(if ($env:BLIZ_DIST -and $ExistingBuild) { $env:BLIZ_DIST } else { 'dist' })).Path
    $release = Join-Path $dist 'release'
    $unpacked = Join-Path $dist 'win-unpacked'
    $required = @('BlizFlow-Setup.exe', 'BlizFlow-Portable.exe', 'BlizFlow.msi', 'win-unpacked/BlizFlow.exe', 'win-unpacked/resources/app.asar')
    foreach ($item in $required) {
        if ((Get-Item -LiteralPath (Join-Path $dist $item)).Length -eq 0) { throw "Empty artifact $item" }
    }
    $stage = Join-Path $dist ('stage-' + [guid]::NewGuid().ToString('N'))
    New-Item -ItemType Directory -Path $stage | Out-Null
    Copy-Item -LiteralPath "$dist/BlizFlow-Setup.exe","$dist/BlizFlow-Portable.exe","$dist/BlizFlow.msi",'LICENSE','RESEARCH.md' -Destination $stage
    & node scripts/stage-updates.cjs $dist $stage win32 x64
    if ($LASTEXITCODE -ne 0) { throw 'Unable to stage update metadata' }
    Copy-Item -LiteralPath 'docs' -Destination $stage -Recurse
    foreach ($file in @('README.md','CHANGELOG.md')) {
        if (Test-Path -LiteralPath $file) { Copy-Item -LiteralPath $file -Destination $stage }
    }
    $archive = Join-Path $stage 'BlizFlow-Windows-x64.zip'
    Add-Type -AssemblyName System.IO.Compression.FileSystem
    [System.IO.Compression.ZipFile]::CreateFromDirectory($unpacked, $archive, [System.IO.Compression.CompressionLevel]::Fastest, $false)
    $zip = [System.IO.Compression.ZipFile]::OpenRead($archive)
    try {
        if (-not $zip.GetEntry('BlizFlow.exe') -or -not $zip.GetEntry('resources/app.asar')) {
            throw 'Application archive is incomplete'
        }
    } finally { $zip.Dispose() }

    $hashes = Get-ChildItem -LiteralPath $stage -Recurse -File | Sort-Object FullName | ForEach-Object {
        $relative = $_.FullName.Substring($stage.Length + 1).Replace('\','/')
        $digest = (Get-FileHash -Algorithm SHA256 -LiteralPath $_.FullName).Hash.ToLowerInvariant()
        "$digest  $relative"
    }
    [System.IO.File]::WriteAllLines((Join-Path $stage 'SHA256SUMS.txt'), [string[]]$hashes, [System.Text.UTF8Encoding]::new($false))
    if (Test-Path -LiteralPath $release) {
        $old = Get-Item -LiteralPath $release
        if ($old.Attributes -band [IO.FileAttributes]::ReparsePoint) { throw 'Refusing to rename a linked release directory' }
        Rename-Item -LiteralPath $release -NewName ('release-previous-' + [guid]::NewGuid().ToString('N'))
    }
    Rename-Item -LiteralPath $stage -NewName 'release'
    Write-Host "Release files ready at $release"
} finally {
    $env:TEST_ASAR = $OriginalTestAsar
    Pop-Location
}
