#!/bin/bash
# Le minuteur de repos sur un émulateur : la vraie enveloppe, le vrai Chrome, le vrai service worker ; une page réduite au minuteur.
S=/tmp/sortie; mkdir -p $S; P=app.trainbase
dis() { echo "### $*" | tee -a $S/resume.txt; }
ordre() { curl -sk "https://localhost:8443/donner?quoi=$1&s=$2" >/dev/null; }
photo() { adb exec-out screencap -p > $S/$1.png; }
notifs() { adb shell dumpsys notification --noredact | grep -E "NotificationRecord\(.*$P|android.title=|android.text=|mWhen|when=" | grep -A3 "$P" ; }
compte() { adb shell dumpsys notification --noredact | grep -c "NotificationRecord(.*pkg=$P.*id=$1 "; }
service() { adb shell dumpsys activity services $P | grep -E "ReposService|isForeground|foregroundId|allowStart|mAllowStart" | head -8; }
lancer_repos() { AVANT=$(wc -l < /tmp/page.log); ordre repos $1; for i in 1 2 3 4 5 6; do sleep 1; FIN=$(tail -n +$((AVANT+1)) /tmp/page.log | grep -oE "repos $1 fin=[0-9]+" | tail -1 | grep -oE "[0-9]+$"); [ -n "$FIN" ] && return 0; done; return 1; }
repos() { lancer_repos $1 || { dis "page muette, à l'écran : $(textes)"; adb reverse --list; rouvrir; lancer_repos $1; } || { dis "ESSAI NON VALABLE : la page n'a pas lancé le repos"; FIN=0; }; }
# L'écart entre l'heure de fin prévue et l'arrivée de l'alerte (7402), en secondes, lu dans le journal du système.
ecart() { local p; p=$(adb logcat -b events -v epoch -d | grep notification_enqueue | grep "$P,7402" | tail -1 | grep -oE "[0-9]{10}\.[0-9]+" | head -1); if [ -z "$p" ]; then echo "AUCUNE ALERTE"; else echo "$p $FIN" | awk '{printf "%.1f s", $1 - $2/1000}'; fi; }
attendre_fin() { local m=$(( FIN/1000 - $(date +%s) + ${1:-4} )); [ $m -gt 0 ] && sleep $m; }
eteindre() { adb shell input keyevent 223; sleep 2; }
rallumer() { adb shell input keyevent 224; sleep 1; adb shell wm dismiss-keyguard; adb shell input swipe 500 1500 500 300; sleep 1; adb shell input text 1234; adb shell input keyevent 66; sleep 2; }
# Rouvre l'app et attend que la page réponde (jamais une durée devinée).
rouvrir() { local n; n=$(grep -c pret /tmp/page.log); adb reverse tcp:8443 tcp:8443 >/dev/null; adb shell am force-stop com.android.chrome; adb shell am force-stop $P; sleep 2; adb shell am start -n $P/.LauncherActivity >/dev/null 2>&1; for i in $(seq 45); do [ "$(grep -c pret /tmp/page.log)" -gt "$n" ] && break; sleep 2; done; dis "app rouverte : $(( $(grep -c pret /tmp/page.log) - n )) page prête ; à l'écran : $(textes)"; sleep 2; }
textes() { adb shell uiautomator dump --windows /sdcard/u.xml >/dev/null 2>&1; adb shell cat /sdcard/u.xml | grep -oE '(text|content-desc)="[^"]+"' | sort -u | tr '\n' '|' | cut -c1-1500; }
boutons() { adb shell uiautomator dump --windows /sdcard/u.xml >/dev/null 2>&1; adb shell cat /sdcard/u.xml | tr '>' '\n' | grep -E 'text="(.15 s|Passer|Repos)"' | grep -oE 'text="[^"]*"|bounds="[^"]*"' | tr '\n' ' '; }
vider() { adb logcat -b events -c; }

adb shell settings put global window_animation_scale 0
adb root; sleep 3; adb wait-for-device
adb shell "echo '_ --ignore-certificate-errors --disable-features=Translate,TranslateUI --disable-fre --no-first-run --no-default-browser-check --disable-digital-asset-link-verification-for-url=\"https://localhost:8443\"' > /data/local/tmp/chrome-command-line"
adb shell chmod 644 /data/local/tmp/chrome-command-line
adb shell am set-debug-app --persistent com.android.chrome
adb shell dumpsys package com.android.chrome | grep versionName | head -1 | tee -a $S/resume.txt
adb reverse tcp:8443 tcp:8443
adb install -r android/app/build/outputs/apk/debug/app-debug.apk
[ "$(adb shell getprop ro.build.version.sdk)" -ge 33 ] && adb shell pm grant $P android.permission.POST_NOTIFICATIONS
adb shell am start -n $P/.LauncherActivity; sleep 25; photo 00-ouverture
adb shell uiautomator dump --windows /sdcard/u.xml >/dev/null; adb shell cat /sdcard/u.xml > $S/ouverture.xml
if ! grep -q "pret" /tmp/page.log; then sleep 20; photo 00-ouverture-2; fi
dis "PAGE : $(grep pret /tmp/page.log | tail -1)"

dis "1. Repos lancé, écran allumé"; vider; repos 30; notifs | tee -a $S/resume.txt; service | tee -a $S/resume.txt
adb shell cmd statusbar expand-notifications; sleep 2; photo 01-volet; adb shell cmd statusbar collapse; sleep 1
attendre_fin 4; dis "page visible à la fin : alerte Android = $(ecart) (attendu AUCUNE) ; page = $(tail -1 /tmp/page.log)"

adb shell locksettings set-pin 1234; adb shell settings put secure lock_screen_lock_after_timeout 0
adb shell dumpsys battery unplug
for i in 1 2 3; do dis "2.$i Écran éteint et verrouillé, 45 s"; vider; repos 45; eteindre; attendre_fin 4; dis "écart à la fin = $(ecart)"; adb shell input keyevent 224; sleep 2; photo 02-verrou-$i; rallumer; sleep 3; dis "au retour, alertes restantes = $(compte 7402) ; page = $(tail -2 /tmp/page.log | tr '\n' '|')"; done

dis "3. Boutons, écran verrouillé"; vider; repos 600; sleep 2; dis "décompte avant = $(compte 7401)"; eteindre; adb shell input keyevent 224; sleep 2; dis "verrouillé : $(adb shell dumpsys window | grep -m1 -oE "(mDreamingLockscreen|isKeyguardShowing|mShowingLockscreen)=[a-z]+")"; photo 03-verrou-decompte; dis "écran verrouillé : $(textes)"
if [ -z "$(boutons | grep Passer)" ]; then adb shell input swipe 540 1000 540 1500 400; sleep 2; dis "après avoir déplié : $(textes)"; fi; dis "boutons : $(boutons)"; photo 03-deplie
adb shell uiautomator dump --windows /sdcard/u.xml >/dev/null; adb shell cat /sdcard/u.xml > $S/verrou.xml
toucher() { local b; adb shell uiautomator dump --windows /sdcard/u.xml >/dev/null 2>&1; b=$(adb shell cat /sdcard/u.xml | grep -oE "text=\"$(printf %s "$1" | sed 's/+/[+]/')\"[^>]*bounds=\"[^\"]*\"" | grep -oE "\[[0-9]+,[0-9]+\]\[[0-9]+,[0-9]+\]" | head -1 | tr '][,' '   '); if [ -z "$b" ]; then dis "bouton $1 introuvable"; return 1; fi; set -- $b; adb shell input tap $(( ($1+$3)/2 )) $(( ($2+$4)/2 )); sleep 1; }
quand() { adb shell dumpsys notification --noredact | grep -A60 "NotificationRecord(.*pkg=$P.*id=7401 " | grep -oE "(mW|w)hen=[0-9/]+" | head -1; }
A=$(quand); toucher "+15 s"; B=$(quand); toucher "−15 s"; C=$(quand); dis "heure de fin : $A / après +15 $B / après −15 $C"
toucher "Passer"; sleep 2; dis "après Passer : décompte = $(compte 7401)"; photo 03-apres-passer; rallumer; sleep 3; dis "page a reçu : $(grep geste /tmp/page.log | tail -3 | tr '\n' '|')"

dis "4. Deux repos de suite"; vider; repos 60; repos 30; dis "décomptes = $(compte 7401)"; eteindre; attendre_fin 4; dis "écart = $(ecart) ; nombre d'alertes = $(adb logcat -b events -d | grep notification_enqueue | grep -c "$P,7402")"; sleep 32; dis "30 s plus tard, alertes = $(adb logcat -b events -d | grep notification_enqueue | grep -c "$P,7402")"; rallumer; sleep 2

dis "5. Séance finie pendant un repos"; vider; repos 30; ordre fini 0; sleep 3; dis "décompte = $(compte 7401) ; service : $(service | grep -c isForeground=true)"; eteindre; attendre_fin 4; dis "alerte = $(ecart) (attendu AUCUNE)"; rallumer; sleep 2

dis "6. Économie de batterie et mode Doze"; vider; adb shell cmd power set-mode 1; repos 60; sleep 2; dis "décompte = $(compte 7401)"; eteindre; adb shell dumpsys deviceidle force-idle | tee -a $S/resume.txt; dis "veille : $(adb shell dumpsys deviceidle get deep) ; processeur gardé : $(adb shell dumpsys power | grep -c trainbase:repos)"; attendre_fin 4; dis "écart = $(ecart)"; dis "relâché après : $(adb shell dumpsys power | grep -A40 'Wake Locks:' | grep -c trainbase:repos)"; adb shell dumpsys deviceidle unforce >/dev/null; adb shell cmd power set-mode 0; rallumer; sleep 2

dis "7. Navigateur tué pendant le repos"; vider; repos 45; eteindre; adb shell am kill com.android.chrome; adb shell am force-stop com.android.chrome; sleep 1; dis "décompte = $(compte 7401)"; attendre_fin 4; dis "écart = $(ecart)"; rallumer

rouvrir_ok=1; dis "8. App balayée des récents"; rouvrir; vider; repos 45; adb shell input keyevent 187; sleep 3; photo 08-recents; adb shell input swipe 540 1200 540 100 150; sleep 2; photo 08-apres; dis "décompte = $(compte 7401)"; eteindre; attendre_fin 4; dis "écart = $(ecart)"; rallumer

dis "9. Batterie « Restreinte » pour l'app"; rouvrir; adb shell cmd appops set $P RUN_ANY_IN_BACKGROUND ignore; vider; repos 45; dis "service : $(service | tr '\n' '|')"; eteindre; attendre_fin 4; dis "écart = $(ecart)"; rallumer
adb logcat -d > $S/logcat.txt; grep -iE "Repos|ForegroundServiceDidNot|FATAL|BadForeground|ForegroundServiceStartNotAllowed" $S/logcat.txt | grep -v "nothing" | tail -40 > $S/alertes-journal.txt; cp /tmp/page.log $S/
cat $S/alertes-journal.txt
