package app.trainbase;

/** La mesure « Heart Rate Measurement » du Bluetooth : un octet de drapeaux, puis le pouls sur 8 ou 16 bits. La même lecture que v2/js/pouls.js. */
final class Trame {
    private Trame() {}

    /** Le pouls, ou 0 : rien de lisible, ou l'appareil dit qu'il ne touche pas la peau. */
    static int lire(byte[] octets) {
        if (octets == null || octets.length < 2) return 0;
        int drapeaux = octets[0];
        if ((drapeaux & 0x06) == 0x04) return 0;
        if ((drapeaux & 0x01) == 0) return octets[1] & 0xFF;
        return octets.length < 3 ? 0 : (octets[1] & 0xFF) | (octets[2] & 0xFF) << 8;
    }
}
