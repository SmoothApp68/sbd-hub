package app.trainbase;

import androidx.annotation.NonNull;

import com.google.firebase.messaging.FirebaseMessagingService;
import com.google.firebase.messaging.RemoteMessage;

/** Ce que Google confie à l'app : un nouveau jeton, et les messages arrivés pendant qu'elle est devant. Les autres, il les affiche lui-même. */
public class ReceptionNotifs extends FirebaseMessagingService {
    @Override
    public void onNewToken(@NonNull String jeton) {
        Notifs.de(this).nouveauJeton(jeton);
    }

    @Override
    public void onMessageReceived(@NonNull RemoteMessage message) {
        RemoteMessage.Notification n = message.getNotification();
        if (n != null) Notifs.de(this).montrer(n.getTitle(), n.getBody(), n.getTag(), message.getData().get(OuvrirNotification.ADRESSE));
    }
}
