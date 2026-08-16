import 'react-native-gesture-handler';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import HomeScreen from './src/screens/HomeScreen';
import GameScreen from './src/screens/GameScreen';
import AdminScreen from './src/screens/AdminScreen';
import MatchOverScreen from './src/screens/MatchOverScreen';

const Stack = createNativeStackNavigator();

export default function App() {
  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <NavigationContainer>
        <Stack.Navigator screenOptions={{ headerShown: false }}>
          <Stack.Screen name="Home"      component={HomeScreen} />
          <Stack.Screen name="Admin"     component={AdminScreen} />
          <Stack.Screen name="Game"      component={GameScreen} />
          <Stack.Screen name="MatchOver" component={MatchOverScreen} />
        </Stack.Navigator>
      </NavigationContainer>
    </GestureHandlerRootView>
  );
}
