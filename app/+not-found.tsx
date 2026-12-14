import { Link, Stack } from 'expo-router';
import { Text, View } from 'react-native';

export default function NotFoundScreen() {
  return (
    <>
      <Stack.Screen options={{ title: 'Página no encontrada', headerShown: true }} />
      <View className="flex-1 items-center justify-center bg-slate-50 px-6 dark:bg-slate-950">
        <Text className="text-xl font-bold text-slate-900 dark:text-slate-50">
          Esta pantalla no existe
        </Text>
        <Text className="mt-2 text-center text-sm text-slate-500 dark:text-slate-400">
          La ruta solicitada no está disponible.
        </Text>
        <Link href="/(tabs)" className="mt-5 rounded-xl bg-emerald-600 px-5 py-3">
          <Text className="font-semibold text-white">Volver al inicio</Text>
        </Link>
      </View>
    </>
  );
}
