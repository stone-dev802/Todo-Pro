import React, { useEffect, useRef, useState } from 'react';
import { Platform, View } from 'react-native';
import { NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { StatusBar } from 'expo-status-bar';
import * as Notifications from 'expo-notifications';

import { useTaskStore } from './src/store/useTaskStore';
import HomeScreen from './src/screens/HomeScreen';
import TaskFormScreen from './src/screens/TaskFormScreen';
import AuthScreen from './src/screens/AuthScreen';
import { darkTheme, lightTheme } from './src/theme';
import { RootStackParamList } from './src/types/navigation';
import { isFirebaseConfigured } from './src/services/firebaseClient';
import { AppUser, subscribeToAuth } from './src/services/authService';
import { navigationRef } from './src/navigation/ref';

const Stack = createNativeStackNavigator<RootStackParamList>();

export default function App() {
  const darkMode = useTaskStore(state => state.darkMode);
  const setSession = useTaskStore(state => state.setSession);
  const [booting, setBooting] = useState(true);
  const [user, setUser] = useState<AppUser | null>(null);
  const handledInitialResponse = useRef(false);

  const firebaseConfigured = isFirebaseConfigured();
  const theme = darkMode ? darkTheme : lightTheme;

  useEffect(() => {
    let active = true;
    let unsubscribe = () => {};
    let timeout: ReturnType<typeof setTimeout> | undefined;

    const start = async () => {
      if (!firebaseConfigured) {
        await setSession(null, null);
        if (active) setBooting(false);
        return;
      }

      unsubscribe = subscribeToAuth(next => {
        if (!active) return;
        setUser(next);
        setBooting(false);
        void setSession(next?.uid ?? null, next?.email ?? null);
      });

      timeout = setTimeout(() => {
        if (active) setBooting(false);
      }, 10000);
    };

    void start();

    return () => {
      active = false;
      unsubscribe();
      if (timeout) clearTimeout(timeout);
    };
  }, [firebaseConfigured, setSession]);

  useEffect(() => {
    if (Platform.OS === 'web' || booting) return;
    if (firebaseConfigured && !user) return;

    const openTask = (taskId: unknown) => {
      if (typeof taskId !== 'string' || !taskId) return;
      if (!navigationRef.isReady()) return;
      navigationRef.navigate('TaskForm', { taskId });
    };

    const subscription = Notifications.addNotificationResponseReceivedListener(response => {
      openTask(response.notification.request.content.data?.taskId);
    });

    if (!handledInitialResponse.current) {
      handledInitialResponse.current = true;
      Notifications.getLastNotificationResponseAsync()
        .then(response => {
          if (response) openTask(response.notification.request.content.data?.taskId);
        })
        .catch(() => {});
    }

    return () => subscription.remove();
  }, [booting, firebaseConfigured, user]);

  if (booting) {
    return <View style={{ flex: 1, backgroundColor: theme.background }} />;
  }

  const showAuth = firebaseConfigured && !user;

  return (
    <NavigationContainer ref={navigationRef}>
      <StatusBar style={darkMode ? 'light' : 'dark'} />
      <Stack.Navigator
        screenOptions={{
          headerShown: false,
          contentStyle: { backgroundColor: theme.background },
          animation: 'default',
        }}
      >
        {showAuth ? (
          <Stack.Screen name="Auth" component={AuthScreen} />
        ) : (
          <>
            <Stack.Screen name="Home" component={HomeScreen} />
            <Stack.Screen
              name="TaskForm"
              component={TaskFormScreen}
              options={{
                presentation: 'modal',
                animation: 'slide_from_bottom',
              }}
            />
          </>
        )}
      </Stack.Navigator>
    </NavigationContainer>
  );
}
