import React from 'react';
import { NavigationContainer } from '@react-navigation/native';
import { createStackNavigator }     from '@react-navigation/stack';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { Ionicons } from '@expo/vector-icons';

import { useAuth } from '../services/AuthContext';

// Screens
import LoginScreen       from '../screens/LoginScreen';
import DashboardScreen   from '../screens/DashboardScreen';

// Enrollment stack
import EnrollmentListScreen   from '../screens/enrollment/EnrollmentListScreen';
import EnrollmentFormScreen   from '../screens/enrollment/EnrollmentFormScreen';
import ChildProfileScreen     from '../screens/enrollment/ChildProfileScreen';

// Attendance stack
import AttendanceScreen       from '../screens/attendance/AttendanceScreen';
import AttendanceHistoryScreen from '../screens/attendance/AttendanceHistoryScreen';

// Reports
import ReportsScreen     from '../screens/ReportsScreen';

const Stack = createStackNavigator();
const Tab   = createBottomTabNavigator();

// ── Enrollment Stack ──────────────────────────────────────────────────────────
function EnrollmentStack() {
  return (
    <Stack.Navigator screenOptions={{ headerShown: false }}>
      <Stack.Screen name="EnrollmentList" component={EnrollmentListScreen} />
      <Stack.Screen name="EnrollmentForm" component={EnrollmentFormScreen} />
      <Stack.Screen name="ChildProfile"   component={ChildProfileScreen} />
    </Stack.Navigator>
  );
}

// ── Attendance Stack ──────────────────────────────────────────────────────────
function AttendanceStack() {
  return (
    <Stack.Navigator screenOptions={{ headerShown: false }}>
      <Stack.Screen name="AttendanceMain"    component={AttendanceScreen} />
      <Stack.Screen name="AttendanceHistory" component={AttendanceHistoryScreen} />
    </Stack.Navigator>
  );
}

// ── Main Tab Navigator (authenticated) ───────────────────────────────────────
function MainTabs() {
  return (
    <Tab.Navigator
      screenOptions={({ route }) => ({
        headerShown: false,
        tabBarActiveTintColor:   '#1565C0',
        tabBarInactiveTintColor: '#90A4AE',
        tabBarStyle: {
          backgroundColor: '#fff',
          borderTopWidth: 1,
          borderTopColor: '#E3F2FD',
          height: 62,
          paddingBottom: 8,
        },
        tabBarLabelStyle: { fontSize: 11, fontWeight: '600' },
        tabBarIcon: ({ color, size }) => {
          const icons = {
            Dashboard:  'home',
            Enrollment: 'people',
            Attendance: 'calendar',
            Reports:    'bar-chart',
          };
          return <Ionicons name={icons[route.name] ?? 'circle'} size={size} color={color} />;
        },
      })}
    >
      <Tab.Screen name="Dashboard"  component={DashboardScreen} />
      <Tab.Screen name="Enrollment" component={EnrollmentStack} />
      <Tab.Screen name="Attendance" component={AttendanceStack} />
      <Tab.Screen name="Reports"    component={ReportsScreen} />
    </Tab.Navigator>
  );
}

// ── Root Navigator ────────────────────────────────────────────────────────────
export default function AppNavigator() {
  const { user, loading } = useAuth();

  if (loading) return null; // Splash handled by LoadingSpinner in App.js

  return (
    <NavigationContainer>
      <Stack.Navigator screenOptions={{ headerShown: false }}>
        {user ? (
          <Stack.Screen name="Main" component={MainTabs} />
        ) : (
          <Stack.Screen name="Login" component={LoginScreen} />
        )}
      </Stack.Navigator>
    </NavigationContainer>
  );
}
