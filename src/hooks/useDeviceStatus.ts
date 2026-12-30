import { useEffect, useState } from 'react';
import { RealBatteryState, RealNetworkState } from '../types/jarvis';

interface BatteryManagerLike extends EventTarget {
  level: number;
  charging: boolean;
}

interface NetworkInfoLike extends EventTarget {
  effectiveType?: string;
  downlink?: number;
}

export function useDeviceStatus() {
  const [battery, setBattery] = useState<RealBatteryState>({
    supported: false,
    level: null,
    charging: false,
  });

  const [network, setNetwork] = useState<RealNetworkState>(() => {
    const nav = typeof navigator !== 'undefined' ? (navigator as unknown as { connection?: NetworkInfoLike; onLine?: boolean }) : null;
    return {
      online: nav?.onLine ?? true,
      effectiveType: nav?.connection?.effectiveType ?? '',
      downlink: typeof nav?.connection?.downlink === 'number' ? nav.connection.downlink : null,
    };
  });

  useEffect(() => {
    let batteryObj: BatteryManagerLike | null = null;
    const nav = navigator as unknown as { getBattery?: () => Promise<BatteryManagerLike> };

    const updateBattery = () => {
      if (!batteryObj) return;
      setBattery({
        supported: true,
        level: Math.round(batteryObj.level * 100),
        charging: batteryObj.charging,
      });
    };

    if (typeof nav.getBattery === 'function') {
      nav.getBattery()
        .then((bm) => {
          batteryObj = bm;
          updateBattery();
          bm.addEventListener('levelchange', updateBattery);
          bm.addEventListener('chargingchange', updateBattery);
        })
        .catch(() => {
          setBattery({ supported: false, level: null, charging: false });
        });
    }

    const updateNet = () => {
      const n = navigator as unknown as { connection?: NetworkInfoLike; onLine?: boolean };
      setNetwork({
        online: n.onLine ?? true,
        effectiveType: n.connection?.effectiveType ?? '',
        downlink: typeof n.connection?.downlink === 'number' ? n.connection.downlink : null,
      });
    };

    window.addEventListener('online', updateNet);
    window.addEventListener('offline', updateNet);
    const conn = (navigator as unknown as { connection?: NetworkInfoLike }).connection;
    conn?.addEventListener?.('change', updateNet);

    return () => {
      if (batteryObj) {
        batteryObj.removeEventListener('levelchange', updateBattery);
        batteryObj.removeEventListener('chargingchange', updateBattery);
      }
      window.removeEventListener('online', updateNet);
      window.removeEventListener('offline', updateNet);
      conn?.removeEventListener?.('change', updateNet);
    };
  }, []);

  return { battery, network };
}
