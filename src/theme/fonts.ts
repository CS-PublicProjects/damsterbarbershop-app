import { useFonts } from 'expo-font';
import { SofiaSans_400Regular, SofiaSans_600SemiBold } from '@expo-google-fonts/sofia-sans';
import { SofiaSansCondensed_600SemiBold } from '@expo-google-fonts/sofia-sans-condensed';

/** Laadt de drie lettertypen; geeft true zodra ze klaar zijn (of het laden mislukt is). */
export function useAppFonts(): boolean {
  const [loaded, error] = useFonts({
    SofiaSansCondensed_600SemiBold,
    SofiaSans_400Regular,
    SofiaSans_600SemiBold,
  });
  return loaded || error != null;
}
