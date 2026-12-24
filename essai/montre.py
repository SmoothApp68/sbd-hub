"""Une montre de papier, mais une vraie radio Bluetooth (celle de l'emulateur). /tmp/montre.ordre : « diffuser » ou « couper »."""
import asyncio, math, time
from bumble.core import AdvertisingData, UUID
from bumble.device import Device
from bumble.hci import Address
from bumble.profiles.heart_rate_service import HeartRateService
from bumble.transport import open_transport

def dire(m):
    with open('/tmp/montre.log', 'a') as f: f.write(f'{int(time.time() * 1000)} {m}\n')

async def main():
    t = await open_transport('android-netsim')
    d = Device.with_hci('Montre A', Address('F0:F1:F2:F3:F4:F5'), t.source, t.sink)
    def lire(_c):
        return HeartRateService.HeartRateMeasurement(heart_rate=round(120 + 30 * math.sin(time.time() / 20)), sensor_contact_detected=True)
    s = HeartRateService(read_heart_rate_measurement=lire, body_sensor_location=HeartRateService.BodySensorLocation.WRIST)
    d.add_services([s])
    d.advertising_data = bytes(AdvertisingData([
        (AdvertisingData.FLAGS, bytes([6])), (AdvertisingData.COMPLETE_LOCAL_NAME, b'Montre A'),
        (AdvertisingData.INCOMPLETE_LIST_OF_16_BIT_SERVICE_CLASS_UUIDS, bytes(UUID.from_16_bits(0x180D)))]))
    d.on('connection', lambda c: (dire('reliee'), c.on('disconnection', lambda r: dire(f'deliee {r}'))))
    await d.power_on()
    dire('allumee')
    diffuse = False
    while True:
        try: ordre = open('/tmp/montre.ordre').read().strip()
        except FileNotFoundError: ordre = 'diffuser'
        try:
            if ordre == 'couper':
                if diffuse: await d.stop_advertising()
                diffuse = False
                for c in list(d.connections.values()): await c.disconnect()
            elif d.connections:
                diffuse = False   # reliee, elle ne se signale plus
                await d.notify_subscribers(s.heart_rate_measurement_characteristic)
            elif not diffuse:
                await d.start_advertising(auto_restart=False); diffuse = True; dire('se signale')
        except Exception as e: dire(f'ERREUR {type(e).__name__} {e}')
        await asyncio.sleep(1)

asyncio.run(main())
