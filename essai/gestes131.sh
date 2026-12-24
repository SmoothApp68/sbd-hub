#!/bin/bash
# Le repos par la conversation directe, dans la VRAIE app : Chrome refuse, Android refuse, écran éteint, app d'avant.
S=/tmp/sortie; mkdir -p $S; P=app.trainbase; C=com.android.chrome; N=android.permission.POST_NOTIFICATIONS; LA=0
source <(grep -E '^(dis|ordre|photo|compte|service|eteindre|rallumer|textes|relever|deplier|place|cartes|app)\(\)' essai/essai.sh)
source <(grep -E '^toucher\(\)' essai/montre.sh)
app() { local n; n=$(cat /tmp/la 2>/dev/null || echo 0); grep " APP " /tmp/page.log | tail -n +$((n+1)) | grep -vE "MONTRE rien|PONT" | cut -d' ' -f3- | tr '\n' '|' | cut -c1-500; grep -c " APP " /tmp/page.log > /tmp/la; }
ouverte_en_grand() { adb shell input keyevent 224; sleep 1; deplier; adb shell input keyevent 224; sleep 1; adb exec-out screencap -p > /tmp/ecran.png; tesseract /tmp/ecran.png /tmp/ecran --psm 11 tsv 2>/dev/null; dis "carte dépliée : $(cut -f12 /tmp/ecran.tsv | grep -v '^ *$' | tr '\n' ' ' | cut -c1-250)"; }
voir() { adb exec-out screencap -p > /tmp/ecran.png; tesseract /tmp/ecran.png /tmp/ecran --psm 11 tsv 2>/dev/null; dis "$1 : $(cut -f12 /tmp/ecran.tsv | grep -v '^ *$' | tr '\n' ' ' | cut -c1-400)"; }
taper() { local p; p=$(place "$1"); [ -z "$p" ] && { dis "« $1 » pas vu"; return 1; }; adb shell input tap $p; sleep 5; }
devant() { adb shell dumpsys activity activities | grep -m1 -oE "topResumedActivity=.*" | cut -c1-140; }
quand() { adb shell dumpsys notification --noredact | grep -A60 "NotificationRecord(.*pkg=$P.*id=7401 " | grep -oE "(mW|w)hen=[0-9]+" | head -1 | grep -oE "[0-9]+"; }
prets() { grep -c "APP prete" /tmp/page.log; }
ouvrir() { local n; n=$(prets); adb shell am force-stop $C; adb shell am force-stop $P; sleep 2; adb shell am start -a android.intent.action.MAIN -c android.intent.category.LAUNCHER -f 0x10200000 -n $P/.LauncherActivity >/dev/null 2>&1; for i in $(seq 40); do [ "$(prets)" -gt "$n" ] && break; grep -q "x" /dev/null; [ "$i" = 14 ] && [ -n "$1" ] && break; sleep 3; done; sleep 4; [ -n "$1" ] && { ordre seance 0; sleep 9; }; dis "ouverte : $(app)"; }
valider() { ordre valider $1; sleep 6; }
lire() { ordre lire 0; sleep 2; dis "$1 : $(app)"; }
toucher_image() { local p; p=$(place "$1"); [ -z "$p" ] && { dis "« $1 » pas vu"; return 1; }; adb shell "input keyevent 224; sleep 1; input tap $p"; sleep 3; }
taire() { adb shell pm revoke $1 $N; adb shell pm set-permission-flags $1 $N user-set user-fixed; }
rendre() { adb shell pm clear-permission-flags $1 $N user-set user-fixed; adb shell pm grant $1 $N; }

adb shell settings put global window_animation_scale 0; adb root; sleep 3; adb wait-for-device
adb shell "echo '_ --ignore-certificate-errors --disable-features=Translate,TranslateUI --disable-fre --no-first-run --no-default-browser-check --disable-digital-asset-link-verification-for-url=\"https://localhost:8443\"' > /data/local/tmp/chrome-command-line"
adb shell chmod 644 /data/local/tmp/chrome-command-line; adb shell am set-debug-app --persistent $C
adb shell dumpsys package $C | grep versionName | head -1 | tee -a $S/resume.txt
adb reverse tcp:8443 tcp:8443; adb logcat -G 8M
adb install -r android/app/build/outputs/apk/debug/app-debug.apk; adb shell pm grant $P $N

taches() { adb logcat -b events -d | grep -E "wm_(create_activity|finish_activity|destroy_activity|set_resumed|task_moved|restart|new_intent|task_removed)|am_(proc_died|kill)" | grep -E "trainbase|chrome|permission|launcher" | cut -d' ' -f2,8- | cut -c1-170 | tail -${1:-14}; }
volet() { local i; for i in 1 2 3; do adb shell cmd statusbar expand-notifications; sleep 4; voir "volet"; grep -q Repos /tmp/ecran.tsv && return; done; }
neuve() { adb shell am force-stop $P; adb shell pm clear $P >/dev/null; adb shell pm revoke $P $N; adb shell pm clear-permission-flags $P $N user-set user-fixed; }
dis "plan : $(adb shell wm size)"; taire $C; ouvrir; ordre demarrer 0; sleep 6
dis "3. LA CARTE RAMÈNE L'APP, sans la relancer"
valider 0; NB=$(prets); adb shell input keyevent 3; sleep 3; volet; photo 3-volet; adb logcat -b events -c; taper "Repos"
dis "devant : $(devant) ; pages chargées en plus : $(( $(prets) - NB )) ; $(cartes)"; taches; adb shell cmd statusbar collapse; sleep 8; lire "la page"; dis "$(cartes)"

vrai() { ordre vrai $1; sleep 3; voir "avant" >/dev/null; taper "TOUCHER"; sleep 3; }
dis "4 bis. JAMAIS DEMANDÉ : la question vient au premier repos, « Autoriser »"
neuve; ouvrir oui; vrai 1; voir "écran"; photo 4b; toucher "Allow|Autoriser"; sleep 5; dis "devant : $(devant)"; lire "autorisé ($(cartes))"
dis "4 ter. « Ne pas autoriser », puis « Régler »"
neuve; ouvrir oui; vrai 2; toucher "Don.t allow"; sleep 5; dis "devant : $(devant)"; lire "refusé ($(cartes))"; voir "écran"; photo 4c
taper "Régler" || taper "Regler"; voir "réglages"; photo 4-reglages; dis "après « Régler » : $(devant)"
rendre $P; adb shell input keyevent 4; sleep 5; dis "retour : $(devant)"; lire "autorisée, de retour ($(cartes))"
dis "4. ANDROID REFUSE DÉJÀ, sans que l'app le sache"
neuve; adb shell pm set-permission-flags $P $N user-set user-fixed; ouvrir oui; ordre devalider 2; sleep 4; adb logcat -b events -c; vrai 2; dis "devant : $(devant) ; $(cartes)"; taches 14; lire "la page"; voir "écran"; photo 4-pourquoi

dis "5. FIN DE SÉANCE"; ordre terminer 0; sleep 10; lire "$(cartes)"
adb logcat -d > $S/logcat.txt
dis "plantages : $(grep -c 'FATAL EXCEPTION' $S/logcat.txt)"; grep -A12 "FATAL EXCEPTION" $S/logcat.txt | head -30; grep -E " (Repos|Canal|ReposService) *:" $S/logcat.txt | tail -20; cp /tmp/page.log $S/
echo; echo "===== RÉSUMÉ"; cat $S/resume.txt
