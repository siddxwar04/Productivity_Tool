import React from 'react';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { ProfileScreen } from '../screens/Profile/ProfileScreen';
import { lazyNamedScreen } from './lazyScreen';
import { ProfileStackParamList } from './types';

const Stack = createNativeStackNavigator<ProfileStackParamList>();

const DetailsScreen = lazyNamedScreen(() => require('../screens/Profile/DetailsScreen'), 'DetailsScreen');
const FocusSettingsScreen = lazyNamedScreen(
  () => require('../screens/Profile/FocusSettingsScreen'),
  'FocusSettingsScreen',
);
const NotificationsScreen = lazyNamedScreen(
  () => require('../screens/Profile/NotificationsScreen'),
  'NotificationsScreen',
);
const DataScreen = lazyNamedScreen(() => require('../screens/Profile/DataScreen'), 'DataScreen');

export function ProfileStackNavigator() {
  return (
    <Stack.Navigator screenOptions={{ headerShown: false }}>
      <Stack.Screen name="ProfileMain" component={ProfileScreen} />
      <Stack.Screen name="Details" component={DetailsScreen} />
      <Stack.Screen name="FocusSettings" component={FocusSettingsScreen} />
      <Stack.Screen name="Notifications" component={NotificationsScreen} />
      <Stack.Screen name="Data" component={DataScreen} />
    </Stack.Navigator>
  );
}
