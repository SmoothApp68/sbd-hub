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
adb install -r android/expediteur/build/outputs/apk/debug/expediteur-debug.apk
[ "$(adb shell getprop ro.build.version.sdk)" -ge 33 ] && adb shell pm grant $P android.permission.POST_NOTIFICATIONS
adb shell am start -n $P/.LauncherActivity; sleep 25; photo 00-ouverture
adb shell uiautomator dump --windows /sdcard/u.xml >/dev/null; adb shell cat /sdcard/u.xml > $S/ouverture.xml
if ! grep -q "pret" /tmp/page.log; then sleep 20; photo 00-ouverture-2; fi
dis "PAGE : $(grep pret /tmp/page.log | tail -1)"

quand() { adb shell dumpsys notification --noredact | grep -A60 "NotificationRecord(.*pkg=$P.*id=7401 " | grep -oE "(mW|w)hen=[0-9/]+" | head -1; }
# Un seul relevé pour les trois boutons (il est lent) ; un relevé raté ne laisse jamais lire l'ancien.
relever() { local n; for n in 1 2 3 4; do adb shell input keyevent 224; sleep 1; adb exec-out screencap -p > /tmp/ecran.png; tesseract /tmp/ecran.png /tmp/ecran --psm 11 tsv 2>/dev/null; cut -f12 /tmp/ecran.tsv | grep -v '^ *$' | tr '\n' ' ' > /tmp/ecran.txt; grep -q "Passer" /tmp/ecran.txt && { dis "boutons vus (essai $n) : $(cut -c1-300 /tmp/ecran.txt)"; return 0; }; deplier; sleep 1; done; dis "boutons PAS vus : $(cut -c1-300 /tmp/ecran.txt)"; cp /tmp/ecran.png $S/boutons-pas-vus-$RANDOM.png; return 1; }
# Le chevron « Expand » de la première carte, lu par le système (l'image ne le nomme pas).
deplier() { adb shell uiautomator dump --windows /sdcard/u.xml >/dev/null 2>&1; local b; b=$(adb shell cat /sdcard/u.xml | tr '>' '\n' | grep 'content-desc="Expand"' | grep -oE 'bounds="[^"]*"' | head -1 | grep -oE '[0-9]+' | tr '\n' ' '); dis "chevron : $b"; [ -n "$b" ] && adb shell input tap $(echo $b | awk '{print int(($1+$3)/2), int(($2+$4)/2)}'); sleep 1; }
place() { awk -F'\t' -v m="$1" 'index($12, m) {print int($7+$9/2), int($8+$10/2); exit}' /tmp/ecran.tsv; }
serie() { relever || return; local plus moins passer; plus=$(place "[+]15 s"); moins=$(place "−15 s"); passer=$(place "Passer"); dis "$1, places : $plus / $moins / $passer"
A=$(quand); adb shell "input keyevent 224; sleep 1; input tap $plus"; sleep 2; B=$(quand); adb shell "input keyevent 224; sleep 1; input tap $moins"; sleep 2; C=$(quand); dis "$1 : $A / après +15 $B / après −15 $C"
adb shell "input keyevent 224; sleep 1; input tap $passer"; sleep 3; dis "$1, après Passer : décompte = $(compte 7401) ; verrouillé : $(adb shell dumpsys window | grep -oE "isKeyguardShowing=[a-z]+" | head -1) ; page = $(grep geste /tmp/page.log | tail -3 | tr '\n' '|')"; }
cartes() { echo "série=$(compte 7403) décompte=$(compte 7401) alerte=$(compte 7402)"; }
promue() { adb shell dumpsys notification --noredact | grep -A80 "NotificationRecord(.*pkg=$P.*id=7401 " | grep -iE "flags=|promoted" | head -5 | tr '\n' ' '; }
adb shell locksettings set-pin 1234; adb shell settings put secure lock_screen_lock_after_timeout 0; adb shell settings put secure lock_screen_show_notifications 1; adb shell settings put secure lock_screen_allow_private_notifications 1
dis "A. Une série à faire, écran éteint"; eteindre; sleep 2; dis "$(cartes)"; adb shell input keyevent 224; sleep 2; photo A; adb shell dumpsys notification | grep -i promot | head -5; dis "écran verrouillé : $(textes)"
rallumer; sleep 3; dis "A, de retour dans l'app : $(cartes)"
dis "B. Un repos de 45 s puis l'écran éteint"; repos 45; sleep 1; eteindre; sleep 2; dis "$(cartes) ; promue : $(promue)"; attendre_fin 5; dis "après la fin : $(cartes), écart $(ecart)"; adb shell input keyevent 224; sleep 2; dis "écran verrouillé : $(textes)"; rallumer; sleep 3; dis "B, de retour : $(cartes)"
dis "C. Passer depuis l'écran verrouillé"; repos 600; sleep 1; eteindre; adb shell input keyevent 224; sleep 2; relever; P2=$(place "Passer"); adb shell "input keyevent 224; sleep 1; input tap $P2"; sleep 3; dis "C : $(cartes) ; page : $(grep geste /tmp/page.log | tail -1)"; rallumer; sleep 3; dis "C, de retour : $(cartes)"
dis "D. Dans une autre app"; repos 600; sleep 1; adb shell input keyevent 3; sleep 4; photo D; dis "$(cartes) ; en haut : $(adb shell uiautomator dump --windows /sdcard/u.xml >/dev/null; adb shell cat /sdcard/u.xml | tr '>' '\n' | grep systemui | grep -oE 'text="[^"]+"' | head -8 | tr '\n' ' ') ; appops : $(adb shell cmd appops get $P 2>/dev/null | grep -i promot | tr '\n' ' ')"
adb shell am start -n $P/.LauncherActivity >/dev/null 2>&1; sleep 4; ordre fini 0; sleep 3; adb shell input keyevent 3; sleep 3; dis "séance finie : $(cartes)"
dis "E. Partager un fichier"
for t in text/csv text/comma-separated-values text/plain application/octet-stream image/png; do dis "proposée pour $t : $(adb shell cmd package query-activities --brief -a android.intent.action.SEND -t $t | grep -c $P)"; done
printf 'title,start_time,end_time\n"Seance A","3 mars 2024"\n' > /tmp/workouts.csv; adb push /tmp/workouts.csv /sdcard/Download/workouts.csv >/dev/null; adb shell content call --uri content://media --method scan_volume --arg external_primary >/dev/null; sleep 3
ID=$(adb shell "content query --uri content://media/external/file --projection _id:mime_type:_display_name --where \"_display_name='workouts.csv'\""); dis "fichier : $ID"; ID=$(echo "$ID" | grep -oE "_id=[0-9]+" | head -1 | cut -d= -f2)
partager() { adb shell am force-stop app.essai.expediteur; adb shell am start -n app.essai.expediteur/.Envoi --es type "$1" --es fichier "$2" 2>&1 | grep -i error; for i in $(seq 25); do sleep 2; grep -qE "RECU|PARTAGE VIDE" <(tail -n +$((L+1)) /tmp/page.log) && break; done; tail -n +$((L+1)) /tmp/page.log | grep -E "RECU|VIDE|pret" | cut -c1-200; }
L=$(wc -l < /tmp/page.log); for t in text/csv text/comma-separated-values application/octet-stream text/csv text/plain text/csv application/vnd.ms-excel text/comma-separated-values text/csv text/csv; do L=$(wc -l < /tmp/page.log); dis "app ouverte, $t : $(partager $t petit | tr '\n' ' ')"; done
adb shell am force-stop com.android.chrome; adb shell am force-stop $P; sleep 2; L=$(wc -l < /tmp/page.log); dis "app fermée : $(partager text/csv petit | tr '\n' ' ')"
L=$(wc -l < /tmp/page.log); adb shell "am start -a android.intent.action.SEND -t text/plain --es android.intent.extra.TEXT 'Push Squat' -n $P/.LauncherActivity" >/dev/null; sleep 12; dis "texte partagé : $(tail -n +$((L+1)) /tmp/page.log | grep -E "RECU|VIDE" | cut -c1-200)"
dis "F. LA VRAIE APP"
pkill -f essai/serveur.js; sleep 1; APP=1 nohup node essai/serveur.js > /tmp/serveur-app.log 2>&1 & sleep 3
adb shell am force-stop $P; adb shell pm clear com.android.chrome >/dev/null; adb shell am set-debug-app --persistent com.android.chrome; adb reverse tcp:8443 tcp:8443 >/dev/null; sleep 2
app() { grep " APP " /tmp/page.log | tail -n +$((LA+1)) | cut -d' ' -f3- | tr '\n' '|' | cut -c1-900; LA=$(grep -c " APP " /tmp/page.log); }; LA=0
adb shell am start -n $P/.LauncherActivity >/dev/null 2>&1; for i in $(seq 40); do grep -q "APP prete" /tmp/page.log && break; sleep 3; done; dis "ouverte : $(app)"
ordre demarrer 0; sleep 6; dis "démarrée : $(app)"
ordre valider 0; sleep 5; dis "série validée : $(app) ; $(cartes)"
eteindre; sleep 1; dis "écran éteint : $(cartes)"; relever; dis "écran verrouillé, lu sur l'image : $(cut -c1-400 /tmp/ecran.txt)"
deplier; adb shell input keyevent 224; sleep 1; adb exec-out screencap -p > /tmp/ecran.png; tesseract /tmp/ecran.png /tmp/ecran --psm 11 tsv 2>/dev/null; dis "carte dépliée : $(cut -f12 /tmp/ecran.tsv | grep -v '^ *$' | tr '\n' ' ' | cut -c1-400)"; P2=$(place "+15"); adb shell "input keyevent 224; sleep 1; input tap $P2"; sleep 2; dis "après +15 : $(quand)"; P2=$(place "Passer"); adb shell "input keyevent 224; sleep 1; input tap $P2"; sleep 3; dis "après Passer : $(cartes)"; adb shell input keyevent 224; sleep 1; dis "écran verrouillé : $(textes)"
rallumer; sleep 3; ordre lire 0; sleep 3; dis "de retour : $(cartes) ; $(app)"
adb shell am force-stop app.essai.expediteur; adb shell am start -n app.essai.expediteur/.Envoi --es type text/csv --es fichier hevy >/dev/null 2>&1; for i in $(seq 20); do sleep 2; grep -q "trouvée" /tmp/page.log && break; done; dis "fichier partagé pendant la séance : $(app)"
adb logcat -d > $S/logcat.txt; dis "plantages : $(grep -c "FATAL EXCEPTION" $S/logcat.txt)"; grep -A12 "FATAL EXCEPTION" $S/logcat.txt | head -30; grep -iE "TWALauncher|share|ungranted|rejected" $S/logcat.txt | grep -iE "$P|TWA|Dropping" | tail -8
echo; echo "===== RÉSUMÉ"; cat $S/resume.txt
