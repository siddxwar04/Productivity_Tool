import React from 'react';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { ProgressScreen } from '../screens/Progress/ProgressScreen';
import { lazyNamedScreen } from './lazyScreen';
import { ProgressStackParamList } from './types';

const Stack = createNativeStackNavigator<ProgressStackParamList>();

const HabitsScreen = lazyNamedScreen(() => require('../screens/Progress/HabitsScreen'), 'HabitsScreen');
const MilestonesScreen = lazyNamedScreen(() => require('../screens/Progress/MilestonesScreen'), 'MilestonesScreen');
const LogMoodScreen = lazyNamedScreen(() => require('../screens/Wellness/MoodScreen'), 'LogMoodScreen');
const SleepScreen = lazyNamedScreen(() => require('../screens/Wellness/SleepScreen'), 'SleepScreen');
const BreaksScreen = lazyNamedScreen(() => require('../screens/Wellness/BreaksScreen'), 'BreaksScreen');
const YogaScreen = lazyNamedScreen(() => require('../screens/Wellness/YogaScreen'), 'YogaScreen');
const YogaPlayerScreen = lazyNamedScreen(() => require('../screens/Wellness/YogaPlayerScreen'), 'YogaPlayerScreen');

export function ProgressStackNavigator() {
  return (
    <Stack.Navigator screenOptions={{ headerShown: false }}>
      <Stack.Screen name="ProgressMain" component={ProgressScreen} />
      <Stack.Screen name="Habits" component={HabitsScreen} />
      <Stack.Screen name="Milestones" component={MilestonesScreen} />
      <Stack.Screen name="Mood" component={LogMoodScreen} />
      <Stack.Screen name="Sleep" component={SleepScreen} />
      <Stack.Screen name="Breaks" component={BreaksScreen} />
      <Stack.Screen name="Yoga" component={YogaScreen} />
      <Stack.Screen name="YogaPlayer" component={YogaPlayerScreen} options={{ presentation: 'modal' }} />
    </Stack.Navigator>
  );
}
