import { Stack } from 'expo-router';
import { Text, View } from 'react-native';

export default function Today() {
  return (
    <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}>
      <Stack.Screen options={{ title: 'Today' }} />
      <Text>Islam Maxxing</Text>
    </View>
  );
}
