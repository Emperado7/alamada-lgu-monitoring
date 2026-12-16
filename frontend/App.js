import React from 'react';
import { StatusBar } from 'expo-status-bar';
import { AuthProvider } from './src/services/AuthContext';
import AppNavigator from './src/navigation/AppNavigator';

export default function App() {
  return (
    <AuthProvider>
      <StatusBar style="light" backgroundColor="#1565C0" />
      <AppNavigator />
    </AuthProvider>
  );
}
