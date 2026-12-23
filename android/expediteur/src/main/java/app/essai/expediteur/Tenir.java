package app.essai.expediteur;

import android.app.Activity;
import android.bluetooth.*;
import android.bluetooth.le.*;
import android.os.Bundle;
import android.os.ParcelUuid;
import android.util.Log;
import java.util.List;

/** Tient la liaison d'une montre, comme Garmin Connect : elle ne se signale plus. */
public class Tenir extends Activity {
    static BluetoothGatt gatt;
    @Override
    protected void onCreate(Bundle b) {
        super.onCreate(b);
        if (getIntent().getBooleanExtra("lacher", false)) { if (gatt != null) { gatt.disconnect(); gatt.close(); gatt = null; } Log.i("TENIR", "lachee"); finish(); return; }
        BluetoothLeScanner s = getSystemService(BluetoothManager.class).getAdapter().getBluetoothLeScanner();
        ScanFilter f = new ScanFilter.Builder().setServiceUuid(ParcelUuid.fromString("0000180d-0000-1000-8000-00805f9b34fb")).build();
        s.startScan(List.of(f), new ScanSettings.Builder().setScanMode(ScanSettings.SCAN_MODE_LOW_LATENCY).build(), new ScanCallback() {
            @Override public void onScanResult(int t, ScanResult r) {
                if (gatt != null) return;
                s.stopScan(this);
                gatt = r.getDevice().connectGatt(getApplicationContext(), false, new BluetoothGattCallback() {
                    @Override public void onConnectionStateChange(BluetoothGatt g, int st, int n) { Log.i("TENIR", "etat " + n + " statut " + st); }
                }, BluetoothDevice.TRANSPORT_LE);
            }
        });
    }
}
