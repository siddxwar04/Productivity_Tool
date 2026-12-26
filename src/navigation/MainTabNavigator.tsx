import React from 'react';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { ErrorBoundary } from '../components/ErrorBoundary';
import { useDailyReset } from '../hooks/useDailyReset';
import { TodayScreen } from '../screens/Today/TodayScreen';
import { CustomTabBar } from './CustomTabBar';
import { ProfileStackNavigator } from './ProfileStackNavigator';
import { ProgressStackNavigator } from './ProgressStackNavigator';
import { StudyStackNavigator } from './StudyStackNavigator';
import { MainTabParamList } from './types';

const Tab = createBottomTabNavigator<MainTabParamList>();

/**
 * SocialStackNavigator is left out on purpose: without a sign-in backend it can
 * only show invented people. Add it back here once that exists.
 */
export function MainTabNavigator() {
  useDailyReset();

  return (
    <Tab.Navigator
      tabBar={(props) => <CustomTabBar {...props} />}
      screenLayout={({ children }) => <ErrorBoundary>{children}</ErrorBoundary>}
      screenOptions={{ headerShown: false, lazy: true }}
    >
      <Tab.Screen name="Today" component={TodayScreen} />
      <Tab.Screen name="Study" component={StudyStackNavigator} />
      <Tab.Screen name="Progress" component={ProgressStackNavigator} />
      <Tab.Screen name="You" component={ProfileStackNavigator} />
    </Tab.Navigator>
  );
}
