import React from 'react';
import { NavigationContainer } from '@react-navigation/native';
import { createStackNavigator }     from '@react-navigation/stack';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { Ionicons } from '@expo/vector-icons';

import { useAuth } from '../services/AuthContext';

// ── Shared screens ────────────────────────────────────────────────────────────
import LoginScreen from '../screens/LoginScreen';

// ── Admin / Staff screens ─────────────────────────────────────────────────────
import DashboardScreen        from '../screens/DashboardScreen';
import EnrollmentListScreen   from '../screens/enrollment/EnrollmentListScreen';
import EnrollmentFormScreen   from '../screens/enrollment/EnrollmentFormScreen';
import ChildProfileScreen     from '../screens/enrollment/ChildProfileScreen';
import AttendanceScreen       from '../screens/attendance/AttendanceScreen';
import AttendanceHistoryScreen from '../screens/attendance/AttendanceHistoryScreen';
import ReportsScreen          from '../screens/ReportsScreen';
import UsersScreen            from '../screens/UsersScreen';

// ── Parent screens ────────────────────────────────────────────────────────────
import ParentDashboardScreen  from '../screens/ParentDashboardScreen';
import ParentProfileScreen    from '../screens/ParentProfileScreen';
import ParentAttendanceScreen from '../screens/ParentAttendanceScreen';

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

// ── Admin / Staff Tab Navigator ───────────────────────────────────────────────
function StaffTabs({ role }) {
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
            Users:      'shield-checkmark',
          };
          return <Ionicons name={icons[route.name] ?? 'circle'} size={size} color={color} />;
        },
      })}
    >
      <Tab.Screen name="Dashboard"  component={DashboardScreen} />
      <Tab.Screen name="Enrollment" component={EnrollmentStack} />
      <Tab.Screen name="Attendance" component={AttendanceStack} />
      <Tab.Screen name="Reports"    component={ReportsScreen} />
      {/* Users tab only visible to admin */}
      {role === 'admin' && (
        <Tab.Screen name="Users" component={UsersScreen} />
      )}
    </Tab.Navigator>
  );
}

// ── Parent Tab Navigator ──────────────────────────────────────────────────────
function ParentTabs() {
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
            Home:       'home',
            Attendance: 'calendar',
            Profile:    'person',
          };
          return <Ionicons name={icons[route.name] ?? 'circle'} size={size} color={color} />;
        },
      })}
    >
      <Tab.Screen name="Home"       component={ParentDashboardScreen} />
      <Tab.Screen name="Attendance" component={ParentAttendanceScreen} />
      <Tab.Screen name="Profile"    component={ParentProfileScreen} />
    </Tab.Navigator>
  );
}

// ── Root Navigator ────────────────────────────────────────────────────────────
export default function AppNavigator() {
  const { user, loading } = useAuth();

  if (loading) return null;

  return (
    <NavigationContainer>
      <Stack.Navigator screenOptions={{ headerShown: false }}>
        {!user ? (
          <Stack.Screen name="Login" component={LoginScreen} />
        ) : user.role === 'parent' ? (
          <Stack.Screen name="ParentMain">
            {() => (
              <Stack.Navigator screenOptions={{ headerShown: false }}>
                <Stack.Screen name="ParentTabs"       component={ParentTabs} />
                <Stack.Screen name="ParentAttendance" component={ParentAttendanceScreen} />
                <Stack.Screen name="ParentProfile"    component={ParentProfileScreen} />
              </Stack.Navigator>
            )}
          </Stack.Screen>
        ) : (
          <Stack.Screen name="Main">
            {() => <StaffTabs role={user.role} />}
          </Stack.Screen>
        )}
      </Stack.Navigator>
    </NavigationContainer>
  );
}
