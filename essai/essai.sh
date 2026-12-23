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

quand() { adb shell dumpsys notification --noredact | grep -A60 "NotificationRecord(.*pkg=$P.*id=7401 " | grep -oE "(mW|w)hen=[0-9/]+" | head -1; }
# Un seul relevé pour les trois boutons (il est lent) ; un relevé raté ne laisse jamais lire l'ancien.
relever() { local n; for n in $(seq 8); do adb shell input keyevent 224; adb shell rm -f /sdcard/u.xml; adb shell uiautomator dump --windows /sdcard/u.xml >/tmp/dump.txt 2>&1; adb shell cat /sdcard/u.xml 2>/dev/null > /tmp/u.xml; grep -q 'text="Passer"' /tmp/u.xml && { dis "relevé $n bon"; return 0; }; done; dis "aucun relevé avec les boutons : $(tr '\n' ' ' </tmp/dump.txt | cut -c1-200)"; return 1; }
place() { grep -oE "text=\"$1\"[^>]*bounds=\"[^\"]*\"" /tmp/u.xml | grep -oE "\[[0-9]+,[0-9]+\]\[[0-9]+,[0-9]+\]" | head -1 | tr '][,' '   ' | awk '{print int(($1+$3)/2), int(($2+$4)/2)}'; }
serie() { relever || return; local plus moins passer; plus=$(place "[+]15 s"); moins=$(place "−15 s"); passer=$(place "Passer"); dis "$1, places : $plus / $moins / $passer"
A=$(quand); adb shell "input keyevent 224; sleep 1; input tap $plus"; sleep 2; B=$(quand); adb shell "input keyevent 224; sleep 1; input tap $moins"; sleep 2; C=$(quand); dis "$1 : $A / après +15 $B / après −15 $C"
adb shell "input keyevent 224; sleep 1; input tap $passer"; sleep 3; dis "$1, après Passer : décompte = $(compte 7401) ; verrouillé : $(adb shell dumpsys window | grep -oE "isKeyguardShowing=[a-z]+" | head -1) ; page = $(grep geste /tmp/page.log | tail -3 | tr '\n' '|')"; }
dis "A. Volet, téléphone déverrouillé"; repos 600; sleep 3; adb shell cmd statusbar expand-notifications; sleep 3; serie volet; adb shell cmd statusbar collapse
adb shell locksettings set-pin 1234; adb shell settings put secure lock_screen_lock_after_timeout 0; adb shell settings put secure lock_screen_show_notifications 1; adb shell settings put secure lock_screen_allow_private_notifications 1
dis "B. Écran verrouillé"; sleep 2; repos 600; sleep 3; eteindre; adb shell input keyevent 224; sleep 3; serie verrou
adb logcat -d > $S/logcat.txt; dis "plantages : $(grep -c "FATAL EXCEPTION" $S/logcat.txt)"; cp /tmp/page.log $S/
