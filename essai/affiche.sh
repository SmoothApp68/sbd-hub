#!/bin/bash
# « L'affiche » dans la VRAIE app : repliée, dépliée, clair, sombre, verrouillée, longue charge, fin ; et les poses de la jauge.
S=/tmp/sortie; mkdir -p $S; P=app.trainbase; C=com.android.chrome; N=android.permission.POST_NOTIFICATIONS
source <(grep -E '^(dis|ordre|photo|compte|eteindre|rallumer|cartes)\(\)' essai/essai.sh)
source <(grep -E '^(prets|app|taire)\(\)' essai/gestes131.sh)
D=$(adb shell wm density | grep -oE '[0-9]+' | tail -1)
voir() { photo "$1"; adb shell uiautomator dump --windows /sdcard/u.xml >/dev/null 2>&1; adb shell cat /sdcard/u.xml > /tmp/u.xml; dis "$1"; ~/venv/bin/python essai/mesurer.py $S/$1.png /tmp/u.xml $D | tee -a $S/resume.txt; tesseract $S/$1.png - --psm 11 2>/dev/null | grep -v '^ *$' | tr '\n' ' ' | cut -c1-220 | sed 's/^/   lu : /' | tee -a $S/resume.txt; echo | tee -a $S/resume.txt; }
volet() { adb shell cmd statusbar collapse; sleep 1; adb shell cmd statusbar expand-notifications; sleep 3; }
deplier() { local b; b=$(tr '>' '\n' < /tmp/u.xml | grep -A400 "Trainbase" | grep 'content-desc="Expand"' | grep -oE 'bounds="[^"]*"' | head -1 | grep -oE '[0-9]+' | tr '\n' ' '); [ -n "$b" ] && adb shell input tap $(echo $b | awk '{print int(($1+$3)/2), int(($2+$4)/2)}') || dis "chevron absent"; sleep 2; }
geste() { adb shell am broadcast -n $P/.ReposActions -a $P.repos.$1 >/dev/null; sleep 1; }
poses() { adb logcat -b events -d | grep -E "notification_enqueue" | grep -c "$P,7401"; }
adb shell settings put global window_animation_scale 0; adb root; sleep 3; adb wait-for-device
adb shell "echo '_ --ignore-certificate-errors --disable-features=Translate,TranslateUI --disable-fre --no-first-run --no-default-browser-check --disable-digital-asset-link-verification-for-url=\"https://localhost:8443\"' > /data/local/tmp/chrome-command-line"
adb shell chmod 644 /data/local/tmp/chrome-command-line; adb shell am set-debug-app --persistent $C
adb reverse tcp:8443 tcp:8443; adb logcat -G 8M
adb install -r android/app/build/outputs/apk/debug/app-debug.apk; adb shell pm grant $P $N; taire $C
adb shell settings put secure lock_screen_show_notifications 1; adb shell settings put secure lock_screen_allow_private_notifications 1
adb shell cmd appops set $P POST_PROMOTED_NOTIFICATIONS deny
adb shell cmd uimode night yes
adb shell am start -a android.intent.action.MAIN -c android.intent.category.LAUNCHER -f 0x10200000 -n $P/.LauncherActivity >/dev/null 2>&1
for i in $(seq 40); do [ "$(prets)" -gt 0 ] && break; sleep 3; done; sleep 4; dis "ouverte : $(app)"; ordre demarrer 0; sleep 8
adb logcat -b events -c; ordre valider 0; sleep 25; dis "Trainbase devant, 25 s : $(poses) poses ; $(cartes) ; $(app)"
lancer() { adb shell am start -a android.intent.action.MAIN -c android.intent.category.LAUNCHER -f 0x10200000 -n $P/.LauncherActivity >/dev/null 2>&1; sleep 6; }
finir_vite() { local F R; F=$(adb shell dumpsys notification --noredact | grep -A60 "NotificationRecord(.*pkg=$P.*id=7401 " | grep -oE "(mW|w)hen=[0-9]+" | head -1 | grep -oE "[0-9]+"); R=$(( ${F:-0}/1000 - $(date +%s) )); while [ $R -gt 22 ]; do geste MOINS; R=$((R-15)); done; for i in $(seq 40); do [ "$(compte 7402)" != 0 ] && break; sleep 1; done; sleep 1; }
dis "clair, app devant"; adb shell cmd uimode night no; sleep 10; dis "$(app)"; ordre valider 1; sleep 7; dis "$(app)"
adb shell input keyevent 3; sleep 3; dis "$(app)"; lancer; dis "revenue : $(app)"
adb shell input keyevent 3; sleep 3; dis "sombre, app cachée"; adb shell cmd uimode night yes; sleep 6; dis "$(app)"; lancer; sleep 5; dis "revenue : $(app)"; ordre valider 2; sleep 7; dis "$(app)"
adb shell input keyevent 3; sleep 2; volet; voir 1-sombre; for t in 1.3 2.0; do adb shell settings put system font_scale $t; sleep 8; volet; voir texte-$t; done; dis "$(app)"
adb shell cmd statusbar collapse; finir_vite; voir 2-fini; dis "$(cartes) ; $(app)"
adb logcat -d > $S/logcat.txt
dis "plantages : $(grep -c 'FATAL EXCEPTION' $S/logcat.txt)"; grep -A12 "FATAL EXCEPTION" $S/logcat.txt | head -30; grep -E " (Repos|Canal|ReposService|NotifContentInflater|RemoteViews|InflationState) *:" $S/logcat.txt | tail -60
grep " APP " /tmp/page.log | grep -vE "MONTRE" | cut -c1-260 | tail -60; echo; echo "===== RÉSUMÉ"; cat $S/resume.txt
