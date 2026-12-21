import { useEffect, useState } from 'react';
import { useLoyalty } from '../api/hooks';
import { loadQr } from './qrCache';

/** De QR uit de stempelkaart, of de bewaarde als die niet te laden is (bijvoorbeeld zonder internet). */
export function useCardQr(): string | null {
  const loyalty = useLoyalty();
  const [cached, setCached] = useState<string | null>(null);

  useEffect(() => {
    let alive = true;
    void loadQr().then((qr) => alive && setCached(qr));
    return () => {
      alive = false;
    };
  }, []);

  return loyalty.data?.qr_payload ?? cached;
}
