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
accueil() { adb shell input keyevent 3; sleep 2; }
canal() { dis "   conversations ouvertes : $(adb logcat -d -s Canal | grep -c 'Conversation ouverte')"; adb logcat -c; }
ordre demarrer 0; sleep 6; ordre valider 0; sleep 4; ordre taper 1; sleep 2; ordre taperSeul 2; sleep 2; ordre lignes 0; sleep 2; dis "S1. En séance (1re faite, 2e tapée, 3e tapée sans sortir de la case, repos lancé) : $(app)"; photo s1
coupe() { dis "$1"; if [ $2 = app ]; then accueil; adb shell "kill -9 \$(pidof $P)"; sleep 2; else fermer; fi; adb logcat -c; charger icone 1; ordre ecran 0; sleep 2; dis "   d'abord : $(app)"; photo $3-abord; ordre seance 0; sleep 8; ordre lignes 0; sleep 2; dis "   séance : $(app)"; photo $3; canal; }
coupe "S2. App seule coupée, l'icône" app s2
coupe "S3. Les deux coupés, l'icône" deux s3
accueil; icone 6; ordre lignes 0; sleep 2; dis "S4. Rien de coupé, l'icône : $(app)"
printf 'title,start_time,end_time,description,exercise_title,superset_id,exercise_notes,set_index,set_type,weight_kg,reps,distance_km,duration_seconds,rpe\n"Seance A","3 Mar 2024, 10:00","3 Mar 2024, 11:00","","Bench Press (Barbell)",,"",0,"normal",80,8,,,\n' > /tmp/workouts.csv; adb push /tmp/workouts.csv /sdcard/Download/workouts.csv >/dev/null; adb shell content call --uri content://media --method scan_volume --arg external_primary >/dev/null; sleep 3
ID=$(adb shell "content query --uri content://media/external/file --projection _id:_display_name --where \"_display_name='workouts.csv'\"" | grep -oE "_id=[0-9]+" | head -1 | cut -d= -f2); dis "fichier : $ID"
partager() { adb logcat -c; charger adb shell am start -a android.intent.action.SEND -t text/csv --eu android.intent.extra.STREAM content://media/external/file/$ID --grant-read-uri-permission -n $P/.LauncherActivity; ordre ecran 0; sleep 2; dis "$1 : $(app)"; photo $2; canal; }
fermer; adb shell am force-stop $P; adb shell am force-stop $C; sleep 2; partager "P1. Témoin, rien d'ouvert" p1
accueil; adb shell "kill -9 \$(pidof $P)"; sleep 2; partager "P2. App seule coupée, page encore là" p2
fermer; partager "P3. Les deux coupés, page encore dans les récentes" p3
partager "P4. App ouverte" p4
adb logcat -d > $S/logcat.txt
dis "plantages : $(grep -c 'FATAL EXCEPTION' $S/logcat.txt)"; grep -A12 "FATAL EXCEPTION" $S/logcat.txt | head -30; grep -E " (Notifs|Canal|Firebase[A-Za-z]*|FCM|GCM)[^:]*:" $S/logcat.txt | sed -E 's/[A-Za-z0-9_-]{60,}/…/g' | tail -40
sed -i -E 's/[A-Za-z0-9_-]{100,}/…/g' $S/logcat.txt
echo "===== RÉSUMÉ"; cat $S/resume.txt
