import React from 'react';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { HomeScreen } from '../screens/Home/HomeScreen';
import { StudyStackNavigator } from './StudyStackNavigator';
import { GoalsStackNavigator } from './GoalsStackNavigator';
import { WellnessStackNavigator } from './WellnessStackNavigator';
import { SocialStackNavigator } from './SocialStackNavigator';
import { ProfileStackNavigator } from './ProfileStackNavigator';
import { MainTabParamList } from './types';
import { CustomTabBar } from './CustomTabBar';
import { ErrorBoundary } from '../components/ErrorBoundary';

const Tab = createBottomTabNavigator<MainTabParamList>();

import { useDailyReset } from '../hooks/useDailyReset';

export function MainTabNavigator() {
  useDailyReset();

  return (
    <Tab.Navigator
      tabBar={(props) => <CustomTabBar {...props} />}
      screenLayout={({ children }) => <ErrorBoundary>{children}</ErrorBoundary>}
      screenOptions={{ headerShown: false, lazy: true }}
    >
      <Tab.Screen name="Home" component={HomeScreen} />
      <Tab.Screen name="Study" component={StudyStackNavigator} />
      <Tab.Screen name="Goals" component={GoalsStackNavigator} />
      <Tab.Screen name="Wellness" component={WellnessStackNavigator} />
      <Tab.Screen name="Social" component={SocialStackNavigator} />
      <Tab.Screen name="Profile" component={ProfileStackNavigator} />
    </Tab.Navigator>
  );
}
