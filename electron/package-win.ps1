$ErrorActionPreference = 'Stop'
Set-Location (Split-Path $PSScriptRoot)
npm.cmd run electron:build:win
if ($LASTEXITCODE) { throw 'Build failed' }
& node_modules/.bin/electron.cmd electron/smoke.cjs
if ($LASTEXITCODE) { throw 'Desktop tests failed' }
$destination = 'dist/desktop/BizFlow Desktop'
New-Item -ItemType Directory -Force -Path $destination | Out-Null
Copy-Item 'dist/desktop/win-unpacked/*' $destination -Force -Recurse
Copy-Item electron/Quick-start.txt $destination -Force
Set-Location dist/desktop
& ../../node_modules/7zip-bin/win/x64/7za.exe a -tzip -mx=3 BizFlow-Desktop-x64.zip 'BizFlow Desktop'
if ($LASTEXITCODE) { throw 'Packaging failed' }
& ../../node_modules/7zip-bin/win/x64/7za.exe t BizFlow-Desktop-x64.zip
if ($LASTEXITCODE) { throw 'Archive verification failed' }
