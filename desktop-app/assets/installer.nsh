!macro customInstall
  FileOpen $0 "$INSTDIR\resources\blizflow-nsis-update" w
  FileWrite $0 "NSIS"
  FileClose $0
!macroend
