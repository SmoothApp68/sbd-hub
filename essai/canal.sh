#!/bin/bash
# Les notifications de Google dans la VRAIE app (v2/ servie ici, fausse base) : allumer, essayer, toucher, passer du web au direct, quitter, éteindre.
S=/tmp/sortie; mkdir -p $S; P=app.trainbase; C=com.android.chrome; N=android.permission.POST_NOTIFICATIONS
source <(grep -E '^(dis|ordre|photo)\(\)' essai/essai.sh)
app() { local n; n=$(cat /tmp/la 2>/dev/null || echo 0); grep -E " (APP|BASE) " /tmp/page.log | tail -n +$((n+1)) | grep -vE "MONTRE|PONT|Blocked a frame|page (visible|hidden)" | cut -d' ' -f2- | tr '\n' '|' | cut -c1-900; grep -cE " (APP|BASE) " /tmp/page.log > /tmp/la; }
memoire() { adb shell cat /data/data/$P/shared_prefs/notifs.xml 2>/dev/null | tr '\n' ' ' | sed -E 's/(name="(jeton|confirme)">)([^<]{3})[^<]*/\1\3…/g' | grep -oE '<(string|boolean)[^/]*(/>|</string>)' | tr '\n' ' '; }
carte() { adb shell dumpsys notification --noredact | grep -A70 "NotificationRecord(.*pkg=$P.*id=0 tag=" | grep -E "NotificationRecord|android.(title|text)=|color=|importance=" | tr -s ' ' | cut -c1-170 | head -8; }
charger() { local n; n=$(grep -c "APP CHARGEE" /tmp/page.log); "$@" >/dev/null 2>&1; for i in $(seq 40); do [ "$(grep -c 'APP CHARGEE' /tmp/page.log)" -gt "$n" ] && break; sleep 2; done; sleep 14; }
ouvrir() { charger adb shell am start -a android.intent.action.MAIN -c android.intent.category.LAUNCHER -f 0x10200000 -n $P/.LauncherActivity; }
fermer() { adb shell input keyevent 3; sleep 1; adb shell am kill $P; adb shell am kill $C; sleep 1; adb shell "kill -9 \$(pidof $P) \$(pidof $C)" 2>/dev/null; sleep 2; }
compte() { charger ordre reglages 0; ordre compte 0; sleep 6; }
toucher() { adb shell cmd statusbar expand-notifications; sleep 3; adb shell uiautomator dump --windows /sdcard/u.xml >/dev/null 2>&1; local b; b=$(adb shell cat /sdcard/u.xml | tr '>' '\n' | grep "$1" | grep -oE 'bounds="[^"]*"' | head -1 | grep -oE '[0-9]+' | tr '\n' ' '); [ -n "$b" ] && adb shell input tap $(echo $b | awk '{print int(($1+$3)/2), int(($2+$4)/2)}') || dis "carte absente du volet"; }
adb shell settings put global window_animation_scale 0; adb root; sleep 3; adb wait-for-device
adb shell "echo '_ --ignore-certificate-errors --disable-features=Translate,TranslateUI --disable-fre --no-first-run --no-default-browser-check --disable-digital-asset-link-verification-for-url=\"https://localhost:8443\"' > /data/local/tmp/chrome-command-line"
adb shell chmod 644 /data/local/tmp/chrome-command-line; adb shell am set-debug-app --persistent $C
adb reverse tcp:8443 tcp:8443; adb logcat -G 8M
adb install -r android/app/build/outputs/apk/debug/app-debug.apk; adb shell pm grant $P $N
dis "0. Ouverture"; ouvrir; dis "$(app)"; dis "mémoire : $(memoire)"
icone() { adb shell am start -a android.intent.action.MAIN -c android.intent.category.LAUNCHER -f 0x10200000 -n $P/.LauncherActivity >/dev/null 2>&1; sleep ${1:-9}; }
etat() { ordre notifs 0; sleep 3; dis "$1 : $(app)"; }
taches() { adb shell dumpsys activity activities | grep -E "^ *\* Hist" | grep -E "$P|$C" | sed -E 's/.*u0 ([^ ]+) .*/\1/' | tr '\n' ' '; }
canal() { adb logcat -d -v time -s Canal | grep Canal | cut -c7-200 | tee -a $S/resume.txt; adb logcat -d -v time | grep -iE "cr_.*(PostMessage|CustomTabs|ClientManager|Connection)" | cut -c7-220 | tail -15 | tee -a $S/resume.txt; adb logcat -c; }
inscrire() { compte; dis "$(app)"; canal; }
# La preuve : la conversation ouverte APRÈS le geste ET après un rechargement ; l'écran des réglages doit offrir l'interrupteur.
canal() { dis "   conversations : $(adb logcat -d -s Canal | grep -c 'Conversation demandée') demandées, $(adb logcat -d -s Canal | grep -c 'Conversation ouverte') ouvertes ; adoptées $(adb logcat -d -s Canal | grep -c adopter) ; écrans : $(taches)"; adb logcat -c; }
inscrire() { compte; dis "   rechargée : $(app)"; canal; }
geste() { dis "$1"; shift; "$@"; dis "   $(app)"; canal; inscrire; }
accueil() { adb shell input keyevent 3; sleep 2; }
app_coupee() { accueil; adb shell "kill -9 \$(pidof $P)"; sleep 2; }
ordre marquer 0; geste "a. Première ouverture" sleep 1
ordre web 0; sleep 12; fermer; geste "b. Allumé par le navigateur, les deux coupés, l'icône" charger icone 1
app_coupee; geste "c. L'app seule coupée, l'icône" charger icone 1
ordre marquer 0; sleep 2; accueil; icone 10; etat "d. Rien de coupé, l'icône (marque=true attendu)"; canal
geste "e. Rien de coupé, un raccourci" charger adb shell am start -a android.intent.action.VIEW -d https://localhost:8443/jeu/fil -n $P/.LauncherActivity
ordre marquer 0; sleep 2; accueil; icone 10; etat "e bis. L'icône après le raccourci (marque=true attendu)"; canal
fermer; adb shell input keyevent 187; sleep 4; geste "f. Applis récentes (conversation perdue attendue)" charger adb shell input tap 540 1100
accueil; geste "g. Puis l'icône" charger icone 1
app_coupee; geste "h. L'app seule coupée, une notification touchée" charger adb shell am start -a $P.OUVRIR -n $P/.OuvrirNotification --es ouvre /jeu/fil
adb shell input keyevent 4; sleep 3; adb shell input keyevent 4; sleep 3; dis "i. Retour deux fois : $(adb shell dumpsys activity activities | grep -m1 topResumed | tr -s ' ' | cut -c1-120)"; geste "   puis l'icône" icone 20
dis "4. « Quitter » touché dans Chrome, l'app rouverte par l'icône"; dis "mémoire : $(memoire)"; ordre quitter 0; sleep 3; fermer; charger icone 1; sleep 8; app >/dev/null; dis "mémoire : $(memoire)"
dis "5. Revenu, rallumé à la main"; charger ordre revenir 0; ordre compte 0; sleep 6; app >/dev/null; ordre basculer 0; sleep 22; etat "allumé"; dis "mémoire : $(memoire)"
dis "6. La session finit seule : rien ne s'oublie"; ordre finie 0; sleep 3; fermer; charger icone 1; sleep 8; app >/dev/null; dis "mémoire : $(memoire)"
dis "7. Revenu, éteint"; charger ordre revenir 0; ordre compte 0; sleep 6; app >/dev/null; ordre basculer 0; sleep 16; dis "$(app)"; dis "mémoire : $(memoire)"
adb logcat -d > $S/logcat.txt
dis "plantages : $(grep -c 'FATAL EXCEPTION' $S/logcat.txt)"; grep -A12 "FATAL EXCEPTION" $S/logcat.txt | head -30; grep -E " (Notifs|Canal|Firebase[A-Za-z]*|FCM|GCM)[^:]*:" $S/logcat.txt | sed -E 's/[A-Za-z0-9_-]{60,}/…/g' | tail -40
sed -i -E 's/[A-Za-z0-9_-]{100,}/…/g' $S/logcat.txt
echo "===== RÉSUMÉ"; cat $S/resume.txt
