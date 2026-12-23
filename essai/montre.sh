#!/bin/bash
# La montre dans la VRAIE app : vrai Chrome, vraie enveloppe, vraie radio (simulee), fausse montre.
S=/tmp/sortie; mkdir -p $S; P=app.trainbase
dis() { echo "### $*" | tee -a $S/resume.txt; }
ordre() { curl -sk "https://localhost:8443/donner?quoi=$1&s=0" >/dev/null; }
montre() { echo "$1" > /tmp/montre.ordre; }
ms() { date +%s%3N; }
textes() { adb shell uiautomator dump --windows /sdcard/u.xml >/dev/null 2>&1; adb shell cat /sdcard/u.xml | grep -oE '(text|content-desc)="[^"]+"' | sort -u | tr '\n' '|' | cut -c1-900; }
toucher() { adb shell uiautomator dump --windows /sdcard/u.xml >/dev/null 2>&1; local b; b=$(adb shell cat /sdcard/u.xml | tr '>' '\n' | grep -E "text=\"($1)\"" | head -1 | grep -oE 'bounds="[^"]*"' | grep -oE '[0-9]+' | tr '\n' ' '); [ -z "$b" ] && return 1; adb shell input tap $(echo $b | awk '{print int(($1+$3)/2), int(($2+$4)/2)}'); }
# attendre MOTIF SECONDES DEPUIS(ms) : le temps qu'il a fallu, lu dans l'horloge de la page
attendre() { local i l; for i in $(seq $(( $2 * 2 ))); do l=$(awk -v d="$(( $3 - 1500 ))" '$1 >= d' /tmp/page.log | grep -E "$1" | head -1); [ -n "$l" ] && { echo "$(( $(echo $l | cut -d' ' -f1) - $3 )) ms : $(echo $l | cut -d' ' -f3- | cut -c1-200)"; return 0; }; sleep .5; done; echo "PAS VU en $2 s ; dernier : $(grep MONTRE /tmp/page.log | tail -1 | cut -c1-250)"; return 1; }
points() { local d; d=$(ms); ordre points; attendre "POINTS" 10 $d; }
demarrer() { D=$(ms); ordre demarrer; }
valider() { curl -sk "https://localhost:8443/donner?quoi=valider&s=$1" >/dev/null; sleep "$2"; }
terminer() { local d; valider 0 12; valider 1 3; d=$(ms); ordre terminer; attendre "TERMINEE" 25 $d; }
service() { adb shell dumpsys activity services $P | grep -E "MontreService|isForeground=true" | tr '\n' ' ' | cut -c1-250; }

adb shell settings put global window_animation_scale 0; adb shell settings put global stay_on_while_plugged_in 0; adb shell settings put system screen_off_timeout 1800000
adb root; sleep 3; adb wait-for-device
adb shell "echo '_ --ignore-certificate-errors --disable-features=Translate,TranslateUI --disable-fre --custom-tabs-log-service-requests --no-first-run --no-default-browser-check --disable-digital-asset-link-verification-for-url=\"https://localhost:8443\"' > /data/local/tmp/chrome-command-line"
adb shell chmod 644 /data/local/tmp/chrome-command-line; adb shell am set-debug-app --persistent com.android.chrome
adb shell dumpsys package com.android.chrome | grep versionName | head -1 | tee -a $S/resume.txt
adb shell svc bluetooth enable; sleep 3; dis "Bluetooth : $(adb shell settings get global bluetooth_on)"
adb reverse tcp:8443 tcp:8443
adb install -r android/app/build/outputs/apk/debug/app-debug.apk; adb install -r android/expediteur/build/outputs/apk/debug/expediteur-debug.apk
adb shell pm grant $P android.permission.POST_NOTIFICATIONS
for p in BLUETOOTH_CONNECT BLUETOOTH_SCAN; do adb shell pm grant app.essai.expediteur android.permission.$p; done
echo diffuser > /tmp/montre.ordre; nohup ~/venv/bin/python essai/montre.py > /tmp/montre-py.log 2>&1 & sleep 8
dis "fausse montre : $(tr '\n' '|' < /tmp/montre.log | cut -c1-300) $(tail -3 /tmp/montre-py.log | cut -c1-300)"
[ -s /tmp/montre.log ] || { cat /tmp/montre-py.log; echo "===== RÉSUMÉ"; echo "la fausse montre ne s'allume pas"; tail -20 /tmp/montre-py.log; exit 1; }
adb logcat -G 8M; adb shell am start -n $P/.LauncherActivity >/dev/null 2>&1; for i in $(seq 50); do grep -q "APP prete" /tmp/page.log && break; sleep 3; done
sleep 5; dis "ouverte : $(grep -E 'prete|PONT' /tmp/page.log | cut -d' ' -f3- | tr '\n' '|' | cut -c1-600)"

dis "1. PREMIERE FOIS : connecter, autoriser, choisir"
demarrer; sleep 6; D=$(ms); ordre connecter; sleep 3; T=; for i in 1 2 3 4; do toucher "Connecter ma montre" && { T=1; break; }; sleep 2; done; [ -n "$T" ] || { dis "vrai toucher impossible, clic de la page : $(textes)"; ordre connecter2; }
sleep 3; dis "ecran : $(textes | cut -c1-400)"; for i in 1 2 3; do toucher "Allow|Autoriser|While using the app" && { dis "question d'Android acceptee"; sleep 2; }; done
R=$(attendre 'MONTRE .*Quelle est ta montre.*Montre A' 40 $D); dis "la montre proposee : $R"
android() { echo "--- android"; cat $S/logcat-avant.txt $S/logcat.txt 2>/dev/null | grep -E " (Montre|Canal|MontreService) *:|requestPostMessageChannel|onMessageChannelReady|onNavigationEvent|warmup\(\)|OriginVerif|AndroidRuntime: |ActivityTaskManager: .*(app.trainbase|BAL)|BAL_BLOCK|TransactionTooLarge" | cut -c1-260 | head -90; grep PONT /tmp/page.log | head -5; }
case "$R" in PAS*) adb logcat -d > $S/logcat.txt; textes > $S/ecran.txt; echo "===== RÉSUMÉ"; cat $S/resume.txt; cut -c1-700 $S/ecran.txt; tail -5 /tmp/montre.log; android; exit 1;; esac
D=$(ms); ordre choisir; dis "reliee apres le choix : $(attendre 'MONTRE direct' 30 $D)"; dis "service : $(service)"
sleep 20; dis "$(points)"
dis "2. ECRAN ETEINT 60 s"; adb shell input keyevent 223; sleep 60; adb shell input keyevent 224; sleep 1; adb shell wm dismiss-keyguard; sleep 9; dis "$(points)"
dis "3. LIAISON PERDUE"; D=$(ms); montre couper; dis "$(attendre 'MONTRE coupe' 45 $D)"; sleep 5; D=$(ms); montre diffuser; dis "revenue seule : $(attendre 'MONTRE direct' 60 $D)"
dis "4. FIN"; sleep 10; dis "$(terminer)"; sleep 3; dis "montre rendue : $(tail -1 /tmp/montre.log) ; service : $(service)"; dis "graphique : $(D=$(ms); ordre recap; attendre 'RECAP' 10 $D)"
dis "5. SEANCE SUIVANTE, la montre se signale"; sleep 4; D=$(ms); ordre accueil; attendre "APP prete" 40 $D >/dev/null; demarrer; dis "$(attendre 'MONTRE direct' 45 $D)"; sleep 5; dis "$(terminer)"; sleep 3
dis "6. MONTRE DEJA RELIEE AU TELEPHONE par une autre app : elle ne se signale plus"
adb logcat -d > $S/logcat-avant.txt; adb logcat -c; adb shell am start -n app.essai.expediteur/.Tenir >/dev/null; sleep 12; dis "tenue : $(adb logcat -d -s TENIR | tail -1) ; $(tail -1 /tmp/montre.log)"; adb shell am start -n $P/.LauncherActivity >/dev/null 2>&1; sleep 5
D=$(ms); ordre accueil; attendre "APP prete" 40 $D >/dev/null; demarrer; dis "$(attendre 'MONTRE direct' 45 $D)"; sleep 15; dis "$(points)"
dis "7. APP BALAYEE puis rouverte"; adb shell am stack list | grep -E 'taskId=[0-9]+: (app.trainbase|com.android.chrome)/' | grep -oE 'taskId=[0-9]+' | cut -d= -f2 | while read t; do adb shell am stack remove $t </dev/null; done; sleep 4; dis "service : $(service)"; adb shell input keyevent 3; sleep 6; D=$(ms); adb shell am start -n $P/.LauncherActivity >/dev/null 2>&1; dis "revenue seule : $(attendre 'MONTRE direct' 70 $D)"; sleep 8; dis "$(points)"; dis "$(terminer)"
adb logcat -d > $S/logcat.txt; dis "plantages : $(cat $S/logcat-avant.txt $S/logcat.txt | grep -c 'FATAL EXCEPTION')"; grep -A12 "FATAL EXCEPTION" $S/logcat.txt | head -40; grep -E " (Montre|Canal) *:" $S/logcat.txt | tail -15; grep ERREUR /tmp/page.log | sort -u | head
cp /tmp/page.log /tmp/montre.log /tmp/montre-py.log $S/
echo; echo "===== RÉSUMÉ"; cat $S/resume.txt; echo "--- montre"; tail -30 /tmp/montre.log; android
