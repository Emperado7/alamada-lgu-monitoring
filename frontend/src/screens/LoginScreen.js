import React, { useState } from 'react';
import {
  View, Text, TextInput, TouchableOpacity,
  StyleSheet, Alert, KeyboardAvoidingView,
  Platform, ActivityIndicator, Image,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { login } from '../services/api';
import { useAuth } from '../services/AuthContext';

export default function LoginScreen() {
  const { signIn }              = useAuth();
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [showPw, setShowPw]     = useState(false);
  const [loading, setLoading]   = useState(false);

  const handleLogin = async () => {
    if (!username.trim() || !password.trim()) {
      Alert.alert('Required', 'Please enter your username and password.');
      return;
    }
    setLoading(true);
    try {
      const res = await login(username.trim(), password);
      await signIn(res.data.user);
    } catch (err) {
      const msg = err.response?.data?.error || 'Unable to connect. Check your network.';
      Alert.alert('Login Failed', msg);
    } finally {
      setLoading(false);
    }
  };

  return (
    <KeyboardAvoidingView
      style={styles.root}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      {/* Hero banner */}
      <View style={styles.banner}>
        <View style={styles.logoWrap}>
          <Ionicons name="school" size={52} color="#fff" />
        </View>
        <Text style={styles.appName}>Alamada LGU</Text>
        <Text style={styles.appSub}>Learning Center Monitoring System</Text>
      </View>

      {/* Card */}
      <View style={styles.card}>
        <Text style={styles.heading}>Sign In</Text>

        {/* Username */}
        <View style={styles.inputWrap}>
          <Ionicons name="person-outline" size={18} color="#90A4AE" style={styles.inputIcon} />
          <TextInput
            style={styles.input}
            placeholder="Username"
            placeholderTextColor="#B0BEC5"
            autoCapitalize="none"
            value={username}
            onChangeText={setUsername}
          />
        </View>

        {/* Password */}
        <View style={styles.inputWrap}>
          <Ionicons name="lock-closed-outline" size={18} color="#90A4AE" style={styles.inputIcon} />
          <TextInput
            style={[styles.input, { flex: 1 }]}
            placeholder="Password"
            placeholderTextColor="#B0BEC5"
            secureTextEntry={!showPw}
            value={password}
            onChangeText={setPassword}
          />
          <TouchableOpacity onPress={() => setShowPw(!showPw)} style={{ padding: 4 }}>
            <Ionicons name={showPw ? 'eye-off-outline' : 'eye-outline'} size={18} color="#90A4AE" />
          </TouchableOpacity>
        </View>

        {/* Login button */}
        <TouchableOpacity
          style={[styles.btn, loading && { opacity: 0.7 }]}
          onPress={handleLogin}
          disabled={loading}
        >
          {loading
            ? <ActivityIndicator color="#fff" />
            : <Text style={styles.btnText}>Login</Text>
          }
        </TouchableOpacity>

        <Text style={styles.hint}>Default: admin / admin123</Text>
      </View>

      <Text style={styles.footer}>© {new Date().getFullYear()} Alamada LGU · Municipality of Alamada</Text>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  root:    { flex: 1, backgroundColor: '#1565C0' },
  banner:  { alignItems: 'center', paddingTop: 70, paddingBottom: 32 },
  logoWrap: {
    width: 90, height: 90, borderRadius: 45,
    backgroundColor: 'rgba(255,255,255,0.2)',
    alignItems: 'center', justifyContent: 'center', marginBottom: 14,
  },
  appName: { color: '#fff', fontSize: 26, fontWeight: '800', letterSpacing: 1 },
  appSub:  { color: '#BBDEFB', fontSize: 13, marginTop: 4, textAlign: 'center', paddingHorizontal: 24 },

  card: {
    marginHorizontal: 20,
    backgroundColor: '#fff',
    borderRadius: 20,
    padding: 28,
    elevation: 8,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.15,
    shadowRadius: 8,
  },
  heading: { fontSize: 20, fontWeight: '700', color: '#1A237E', marginBottom: 20 },

  inputWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F5F9FF',
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#E3F2FD',
    paddingHorizontal: 12,
    marginBottom: 14,
    height: 50,
  },
  inputIcon: { marginRight: 8 },
  input:  { flex: 1, fontSize: 15, color: '#263238' },

  btn: {
    backgroundColor: '#1565C0',
    borderRadius: 10,
    height: 50,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 6,
    elevation: 3,
  },
  btnText: { color: '#fff', fontSize: 16, fontWeight: '700' },
  hint:   { textAlign: 'center', color: '#90A4AE', fontSize: 12, marginTop: 14 },

  footer: { textAlign: 'center', color: '#BBDEFB', fontSize: 11, marginTop: 24, paddingBottom: 16 },
});
