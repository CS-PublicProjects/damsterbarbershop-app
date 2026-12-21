import type { ReactNode } from 'react';
import { Platform } from 'react-native';
import { nativeApplicationVersion } from 'expo-application';
import { useConfig } from '../api/hooks';
import { UpdateRequiredScreen } from '../screens/UpdateRequiredScreen';
import { isVersionSupported } from './version';

// Blokkeert alleen als de config geladen is en de versie te laag is; laden of een fout laat de app door.
export function VersionGate({ children }: { children: ReactNode }) {
  const { data } = useConfig();
  const platform = Platform.OS === 'android' ? 'android' : 'ios';
  const min = data ? (platform === 'android' ? data.min_version_android : data.min_version_ios) : null;
  if (min && nativeApplicationVersion && !isVersionSupported(nativeApplicationVersion, min)) {
    return <UpdateRequiredScreen platform={platform} />;
  }
  return <>{children}</>;
}
