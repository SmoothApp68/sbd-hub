#!/bin/bash
# Le repos par la conversation directe, dans la VRAIE app : Chrome refuse, Android refuse, écran éteint, app d'avant.
S=/tmp/sortie; mkdir -p $S; P=app.trainbase; C=com.android.chrome; N=android.permission.POST_NOTIFICATIONS; LA=0
source <(grep -E '^(dis|ordre|photo|compte|service|eteindre|rallumer|textes|relever|deplier|place|cartes|app)\(\)' essai/essai.sh)
source <(grep -E '^toucher\(\)' essai/montre.sh)
quand() { adb shell dumpsys notification --noredact | grep -A60 "NotificationRecord(.*pkg=$P.*id=7401 " | grep -oE "(mW|w)hen=[0-9]+" | head -1 | grep -oE "[0-9]+"; }
prets() { grep -c "APP prete" /tmp/page.log; }
ouvrir() { local n; n=$(prets); adb shell am force-stop $C; adb shell am force-stop $P; sleep 2; adb shell am start -n $P/.LauncherActivity >/dev/null 2>&1; for i in $(seq 40); do [ "$(prets)" -gt "$n" ] && break; grep -q "x" /dev/null; [ "$i" = 14 ] && [ -n "$1" ] && break; sleep 3; done; sleep 4; dis "ouverte : $(app)"; }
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
adb shell locksettings set-pin 1234; adb shell settings put secure lock_screen_lock_after_timeout 0; adb shell settings put secure lock_screen_show_notifications 1; adb shell settings put secure lock_screen_allow_private_notifications 1

dis "1. CHROME MUET (ses notifications coupées), Android d'accord"
taire $C; ouvrir; ordre demarrer 0; sleep 6; valider 0; dis "repos : $(cartes) ; $(app) ; service : $(service | tr '\n' ' ' | cut -c1-200)"
eteindre; dis "écran éteint : $(cartes)"; relever; photo 1-verrouille; A=$(quand); toucher_image "[+]15 s"; B=$(quand); relever; toucher_image "−15 s"; D=$(quand); dis "heure de fin : +15 = $((B-A)) ms, puis −15 = $((D-B)) ms"
relever; toucher_image "Passer"; dis "après Passer : $(cartes)"; rallumer; sleep 3; lire "de retour ($(cartes))"

dis "2. SITE REFUSÉ, écran éteint jusqu'à la fin"
ordre refuser 0; sleep 2; ouvrir oui; valider 1; dis "repos : $(cartes) ; $(app)"; FIN=$(quand); eteindre; adb shell dumpsys deviceidle force-idle >/dev/null
M=$(( FIN/1000 - $(date +%s) + 8 )); [ $M -gt 0 ] && [ $M -lt 400 ] && sleep $M; T=$(adb logcat -b events -v epoch -d | grep notification_enqueue | grep "$P,7402" | tail -1 | grep -oE "[0-9]{10}\.[0-9]+" | head -1)
dis "à la fin, écran éteint : $(cartes) ; écart : $(echo "$T $FIN" | awk '{printf "%.1f s", $1-$2/1000}')"; adb shell dumpsys deviceidle unforce >/dev/null; adb shell input keyevent 224; sleep 2; photo 2-fin; rallumer; sleep 3; lire "de retour ($(cartes))"

dis "3. LA CARTE RAMÈNE L'APP, sans la relancer"
valider 2; NB=$(prets); adb shell input keyevent 3; sleep 3; adb shell cmd statusbar expand-notifications; sleep 2; photo 3-volet; toucher "Repos.*" ; sleep 5
dis "devant : $(adb shell dumpsys activity activities | grep -m1 -oE "topResumedActivity=.*" | cut -c1-120) ; pages chargées en plus : $(( $(prets) - NB )) ; $(cartes)"; adb shell cmd statusbar collapse; lire "la page"
dis "3 bis. PAGE ROUVERTE pendant le repos"; ouvrir oui; dis "$(cartes)"; lire "la page"

dis "3 ter. PAGE RECHARGÉE en plein repos, puis écran éteint jusqu'à la fin"; adb logcat -b events -c; NB=$(prets); ordre recharger 0; sleep 15; FIN=$(quand); dis "pages en plus : $(( $(prets) - NB )) ; $(cartes) ; service : $(adb shell dumpsys activity services $P | grep -E 'ServiceRecord|isForeground=true' | tr '\n' ' ' | cut -c1-200)"; eteindre; adb shell dumpsys deviceidle force-idle >/dev/null
M=$(( ${FIN:-0}/1000 - $(date +%s) + 8 )); [ $M -gt 0 ] && [ $M -lt 400 ] && sleep $M; T=$(adb logcat -b events -v epoch -d | grep notification_enqueue | grep "$P,7402" | tail -1 | grep -oE "[0-9]{10}\.[0-9]+" | head -1); dis "à la fin : $(cartes) ; écart : $(echo "$T $FIN" | awk '{printf "%.1f s", $1-$2/1000}')"; adb shell dumpsys deviceidle unforce >/dev/null; rallumer; sleep 3; lire "de retour ($(cartes))"

dis "4. ANDROID REFUSE : l'app dit pourquoi"
taire $P; ouvrir oui; valider 3; dis "$(cartes)"; lire "la page"; photo 4-pourquoi
toucher "Régler" ; sleep 4; photo 4-reglages; dis "après « Régler » : $(adb shell dumpsys activity activities | grep -m1 -oE "topResumedActivity=.*" | cut -c1-140)"
rendre $P; adb shell input keyevent 4; sleep 5; lire "autorisée, de retour ($(cartes))"
dis "4 bis. JAMAIS DEMANDÉ : la question d'Android vient au premier repos"; adb shell pm revoke $P $N; adb shell pm clear-permission-flags $P $N user-set user-fixed; ouvrir oui; valider 4; sleep 3; dis "écran : $(textes | cut -c1-300)"; toucher "Allow|Autoriser"; sleep 5; lire "après « Autoriser » ($(cartes))"

dis "5. FIN DE SÉANCE"; ordre terminer 0; sleep 10; dis "$(cartes)"
adb logcat -d > $S/logcat.txt
dis "6. L'APP 1.3.0 AVEC LE NOUVEAU SITE"
adb shell pm grant $P $N; adb install -r -d /tmp/app-130.apk; ordre permettre 0; sleep 2; rendre $C; ouvrir oui; ordre accueil 0; sleep 12; ordre demarrer 0; sleep 6; valider 0; dis "site permis : $(cartes) ; $(app)"
ordre refuser 0; sleep 2; ouvrir oui; valider 1; dis "site refusé (le défaut d'hier) : $(cartes)"; lire "la page"
adb logcat -d >> $S/logcat.txt; dis "plantages : $(grep -c 'FATAL EXCEPTION' $S/logcat.txt)"; grep -A12 "FATAL EXCEPTION" $S/logcat.txt | head -30; grep -E " (Repos|Canal|ReposService) *:" $S/logcat.txt | tail -20; cp /tmp/page.log $S/
echo; echo "===== RÉSUMÉ"; cat $S/resume.txt
