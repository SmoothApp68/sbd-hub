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
dis "1. Allumé par le navigateur, l'app et Chrome coupés, l'icône"; ordre web 0; sleep 12; dis "$(app)"; fermer; ouvrir; sleep 8; compte; dis "$(app)"; dis "mémoire : $(memoire) ; écrans : $(taches)"; photo 1-reglages
dis "2. Essai, app devant, puis toucher : pas de rechargement (marque=true)"; ordre marquer 0; sleep 2; ordre essayer 0; sleep 9; dis "$(app)"; toucher "Les notifications arrivent"; sleep 6; etat "touchée"
dis "2 bis. Accueil du téléphone puis l'icône, rien de coupé : la page reste (marque=true)"; adb shell input keyevent 3; sleep 3; icone; etat "revenue"; dis "écrans : $(taches)"; icone 4; etat "icône deux fois"
dis "2 ter. L'app seule coupée, Chrome vit ; l'icône"; adb shell input keyevent 3; sleep 2; adb shell "kill -9 \$(pidof $P)"; sleep 2; charger icone 1; compte; dis "$(app)"; dis "écrans : $(taches)"
dis "2 quater. Les deux coupés, retour par les applis récentes"; fermer; adb shell input keyevent 187; sleep 4; photo recentes; charger adb shell input tap 540 1100; dis "$(app)"; compte; dis "$(app)"; dis "écrans : $(taches)"; photo 2-loin
dis "2 quinquies. Puis l'icône"; adb shell input keyevent 3; sleep 2; charger icone 1; compte; dis "$(app)"
dis "3. App fermée, une notification touchée (l'intention que Google pose)"; fermer; charger adb shell am start -a $P.OUVRIR -n $P/.OuvrirNotification --es ouvre /jeu/fil; sleep 2; etat "ouverte"
dis "3 bis. UN VRAI ENVOI : app coupée, écran éteint, veille profonde, appli peu utilisée"
fermer; J=$(adb shell cat /data/data/$P/shared_prefs/notifs.xml | grep -oE 'name="jeton">[^<]*' | cut -d'>' -f2 | tr -d '\r\n'); printf 'android:%s' "$J" | openssl pkeyutl -encrypt -pubin -inkey essai/cle.pub -pkeyopt rsa_padding_mode:oaep | base64 -w0 > /tmp/jeton.txt; API=$(adb shell getprop ro.build.version.sdk | tr -d '\r')
( mkdir -p /tmp/j && cd /tmp/j && git init -q && cp /tmp/jeton.txt jeton && git add jeton && git -c user.name=essai -c user.email=essai@localhost commit -qm "adresse chiffrée, essai" && git push -q -f "https://x-access-token:$GH_TOKEN@github.com/$GITHUB_REPOSITORY" HEAD:refs/heads/claude/essai-adresse-$API ) && dis "adresse donnée"
adb logcat -b events -c; adb shell input keyevent 223; adb shell dumpsys battery unplug; adb shell am set-standby-bucket $P rare; adb shell dumpsys deviceidle enable >/dev/null; dis "veille : $(adb shell dumpsys deviceidle force-idle | tr '\n' ' ') ; rang $(adb shell am get-standby-bucket $P) ; app : [$(adb shell pidof $P)] chrome : [$(adb shell pidof $C)]"
for i in $(seq 90); do adb shell dumpsys notification --noredact | grep -q "NotificationRecord(.*pkg=$P.*tag=reaction" && break; sleep 10; done
dis "après $((i*10)) s : $(date -u +%T) ; app : [$(adb shell pidof $P)] ; veille $(adb shell dumpsys deviceidle get deep)"; adb shell dumpsys notification --noredact | grep -A70 "NotificationRecord(.*pkg=$P" | grep -E "NotificationRecord|android.(title|text)=|color=|importance=|opPkg" | tr -s ' ' | cut -c1-200 | head -8 | tee -a $S/resume.txt
adb shell dumpsys deviceidle unforce >/dev/null; adb shell dumpsys battery reset; adb shell input keyevent 224; adb shell wm dismiss-keyguard; sleep 3; adb shell cmd statusbar expand-notifications; sleep 3; photo 3-vraie; adb shell cmd statusbar collapse; sleep 1; N1=$(grep -c "APP CHARGEE" /tmp/page.log); toucher 'text="[^"]*séance'; sleep 30; dis "touchée : $(( $(grep -c 'APP CHARGEE' /tmp/page.log) - N1 )) chargement"; etat "après le toucher"
dis "4. « Quitter » touché dans Chrome, l'app rouverte par l'icône"; compte; ordre quitter 0; sleep 3; fermer; ouvrir; sleep 8; app >/dev/null; dis "mémoire : $(memoire)"
dis "5. Revenu, rallumé à la main"; charger ordre revenir 0; ordre compte 0; sleep 6; ordre basculer 0; sleep 22; etat "allumé"; dis "mémoire : $(memoire)"
dis "6. La session finit seule : rien ne s'oublie"; ordre finie 0; sleep 3; fermer; ouvrir; sleep 8; app >/dev/null; dis "mémoire : $(memoire)"
dis "7. Revenu, éteint"; charger ordre revenir 0; ordre compte 0; sleep 6; ordre basculer 0; sleep 16; dis "$(app)"; dis "mémoire : $(memoire)"
adb logcat -d > $S/logcat.txt
dis "plantages : $(grep -c 'FATAL EXCEPTION' $S/logcat.txt)"; grep -A12 "FATAL EXCEPTION" $S/logcat.txt | head -30; grep -E " (Notifs|Canal|Firebase[A-Za-z]*|FCM|GCM)[^:]*:" $S/logcat.txt | sed -E 's/[A-Za-z0-9_-]{60,}/…/g' | tail -40
sed -i -E 's/[A-Za-z0-9_-]{100,}/…/g' $S/logcat.txt
echo "===== RÉSUMÉ"; cat $S/resume.txt
