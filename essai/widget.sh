#!/bin/bash
S=/tmp/sortie; mkdir -p $S; P=app.trainbase
dis() { echo "### $*" | tee -a $S/resume.txt; }
textes() { adb shell uiautomator dump /sdcard/u.xml >/dev/null 2>&1; adb shell cat /sdcard/u.xml | tee $S/dernier.xml | grep -oE '(text|content-desc)="[^"]+"' | tr '\n' '|' | cut -c1-1200; }
photo() { adb exec-out screencap -p > $S/$1.png; }
toucher() { local b; adb shell uiautomator dump /sdcard/u.xml >/dev/null 2>&1; adb shell cat /sdcard/u.xml > $S/dernier.xml; b=$(grep -oiE "(text|content-desc)=\"[^\"]*($1)[^\"]*\"[^>]*bounds=\"[^\"]*\"" $S/dernier.xml | grep -oE "\[[0-9]+,[0-9]+\]\[[0-9]+,[0-9]+\]" | tail -1 | tr '][,' '   '); [ -z "$b" ] && { dis "« $1 » introuvable"; return 1; }; set -- $b; adb shell input tap $(( ($1+$3)/2 )) $(( ($2+$4)/2 )); sleep 3; }
adb shell settings put global window_animation_scale 0
adb root; sleep 3; adb wait-for-device; adb reverse tcp:8443 tcp:8443
adb shell "echo '_ --ignore-certificate-errors --disable-features=Translate,TranslateUI --disable-fre --no-first-run --no-default-browser-check --disable-digital-asset-link-verification-for-url=\"https://localhost:8443\"' > /data/local/tmp/chrome-command-line"; adb shell chmod 644 /data/local/tmp/chrome-command-line
adb shell am set-debug-app --persistent com.android.chrome
adb install -r android/app/build/outputs/apk/debug/app-debug.apk
D=$(adb shell date +%F); dis "date du téléphone $D"
[ "$(adb shell getprop ro.build.version.sdk)" -ge 33 ] && adb shell pm grant $P android.permission.POST_NOTIFICATIONS
cp essai/a.json /tmp/apercu.json
adb shell am start -n $P/.LauncherActivity; for i in $(seq 45); do grep -q pret /tmp/page.log && break; sleep 2; done; dis "page : $(tail -1 /tmp/page.log)"; sleep 2; photo 10-page; for i in 1 2 3 4; do toucher "Poser le widget"; sleep 4; adb shell dumpsys activity activities | grep -qE "(mResumedActivity|topResumedActivity).*chrome" || { dis "la page a passé la main au geste $i"; break; }; done; dis "liens suivis : $(adb logcat -d | grep -E "START u0.*(trainbase:|app.trainbase)" | tail -3 | cut -c1-260 | tr "\n" "|")"; photo 11-demande; dis "demande : $(textes)"
grep -oE 'text="[^"]+"' $S/dernier.xml | head -20 > $S/textes-page.txt
if adb shell dumpsys activity activities | grep -q "mResumedActivity.*chrome\|topResumedActivity.*chrome"; then dis "Chrome n'a pas passé la main : lien ouvert directement"; adb shell "am start -a android.intent.action.VIEW -d 'trainbase://widget?j=$(printf 'a%.0s' $(seq 43))' $P" | tail -1; sleep 5; dis "demande (direct) : $(textes)"; fi
for i in 1 2 3; do toucher "Add to home screen|Add automatically|Add widget|Ajouter" && break; sleep 3; done; sleep 4; adb shell input keyevent 3; sleep 6; photo 12-accueil; dis "accueil : $(textes)"
dis "lectures du pont : $(cat /tmp/widget.log 2>/dev/null | wc -l)"; adb shell dumpsys appwidget | grep -A6 "app.trainbase" | head -30 > $S/appwidget.txt
adb shell dumpsys jobscheduler $P | grep -E "JOB #|PERIODIC|Minimum latency" | head > $S/travaux.txt
for x in c; do for g in true; do adb shell am start -S -n $P/.EssaiWidget --ez grand $g --es json "$(base64 -w0 essai/$x.json)" >/dev/null; sleep 4; photo 20-$x-$g; dis "$x $g : $(textes)"; done; done
dis "journal : $(adb logcat -d -s Widget:V | tail -6 | cut -c1-160 | tr "\n" "|")"; dis "404 : le lien retiré"; rm -f /tmp/apercu.json; adb shell input keyevent 3; sleep 1; adb shell am force-stop $P; sleep 3; dis "après l'arrêt forcé, travaux : $(adb shell dumpsys jobscheduler $P | grep -cE "JOB #")"; adb shell monkey -p $P -c android.intent.category.LAUNCHER 1 >/dev/null 2>&1; sleep 8; dis "travaux : $(adb shell dumpsys jobscheduler $P | grep -cE "JOB #")"; dis "relance : $(adb shell cmd jobscheduler run -f $P 7501 2>&1 | tr "\n" " ")"; sleep 5; adb shell input keyevent 3; sleep 3; photo 30-retire; dis "retiré : $(textes)"
adb shell run-as $P cat shared_prefs/widget.xml 2>/dev/null | sed 's/a\{43\}/<lien>/' > $S/prefs.txt
adb logcat -d > $S/logcat.txt; grep -E "FATAL|app.trainbase|Widget  " $S/logcat.txt | grep -iE "exception|fatal|error|denied|RemoteViews|Widget" | head -40 | tee $S/alertes.txt; cp /tmp/widget.log $S/ || true
dis "enregistré : $(tr -d "\n" < $S/prefs.txt | cut -c1-600)"; dis "plantages : $(grep -c "FATAL EXCEPTION" $S/logcat.txt)"; grep -A12 "FATAL EXCEPTION" $S/logcat.txt | head -40
