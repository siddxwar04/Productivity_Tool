import React from 'react';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { ErrorBoundary } from '../components/ErrorBoundary';
import { InertWhenHidden } from '../components/InertWhenHidden';
import { useDailyReset } from '../hooks/useDailyReset';
import { ProfileScreen } from '../screens/Profile/ProfileScreen';
import { ProgressScreen } from '../screens/Progress/ProgressScreen';
import { StudyHubScreen } from '../screens/Study/StudyHubScreen';
import { TodayScreen } from '../screens/Today/TodayScreen';
import { CustomTabBar } from './CustomTabBar';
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
      screenLayout={({ children }) => (
        <InertWhenHidden>
          <ErrorBoundary>{children}</ErrorBoundary>
        </InertWhenHidden>
      )}
      screenOptions={{ headerShown: false, lazy: true }}
    >
      <Tab.Screen name="Today" component={TodayScreen} />
      <Tab.Screen name="Study" component={StudyHubScreen} />
      <Tab.Screen name="Progress" component={ProgressScreen} />
      <Tab.Screen name="You" component={ProfileScreen} />
    </Tab.Navigator>
  );
}
