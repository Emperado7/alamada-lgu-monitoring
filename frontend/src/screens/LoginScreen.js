import React, { useState } from 'react';
import {
  View, Text, TextInput, TouchableOpacity,
  StyleSheet, Alert, KeyboardAvoidingView,
  Platform, ActivityIndicator, ScrollView,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { login } from '../services/api';
import { useAuth } from '../services/AuthContext';

const G  = '#388E3C';
const GL = '#E8F5E9';

export default function LoginScreen() {
  const { signIn }              = useAuth();
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [showPw,   setShowPw]   = useState(false);
  const [loading,  setLoading]  = useState(false);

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
      const msg = err.response?.data?.error || 'Unable to connect. Please wait and try again.';
      Alert.alert('Login Failed', msg);
    } finally {
      setLoading(false);
    }
  };

  return (
    <KeyboardAvoidingView
      style={s.root}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      {/* Background circles */}
      <View style={s.circleBL} />
      <View style={s.circleBR} />

      <ScrollView contentContainerStyle={s.scroll} keyboardShouldPersistTaps="handled">
        <View style={s.card}>
          {/* Logo */}
          <View style={s.logoWrap}>
            <View style={s.logoCircle}>
              <Ionicons name="phone-portrait" size={40} color={G} />
              <View style={s.heartBadge}>
                <Ionicons name="heart" size={12} color={G} />
              </View>
            </View>
            <Text style={s.titleMain}>ALAMADA</Text>
            <Text style={s.titleSub}>LEARNING CENTER</Text>
            <View style={s.dividerRow}>
              <View style={s.dividerLine} />
              <Text style={s.titleSmall}>MONITORING SYSTEM</Text>
              <View style={s.dividerLine} />
            </View>
          </View>

          {/* Username */}
          <View style={s.inputWrap}>
            <Ionicons name="mail-outline" size={18} color="#BDBDBD" style={s.inputIcon} />
            <TextInput
              style={s.input}
              placeholder="Username"
              placeholderTextColor="#BDBDBD"
              autoCapitalize="none"
              value={username}
              onChangeText={setUsername}
            />
          </View>

          {/* Password */}
          <View style={s.inputWrap}>
            <Ionicons name="lock-closed-outline" size={18} color="#BDBDBD" style={s.inputIcon} />
            <TextInput
              style={[s.input, { flex: 1 }]}
              placeholder="Password"
              placeholderTextColor="#BDBDBD"
              secureTextEntry={!showPw}
              value={password}
              onChangeText={setPassword}
            />
            <TouchableOpacity onPress={() => setShowPw(!showPw)} style={s.eyeBtn}>
              <Ionicons name={showPw ? 'eye-off-outline' : 'eye-outline'} size={18} color="#BDBDBD" />
            </TouchableOpacity>
          </View>

          {/* Login button */}
          <TouchableOpacity
            style={[s.loginBtn, loading && { opacity: 0.75 }]}
            onPress={handleLogin}
            disabled={loading}
          >
            {loading
              ? <ActivityIndicator color="#fff" />
              : (
                <View style={s.loginBtnInner}>
                  <Ionicons name="log-in-outline" size={18} color="#fff" />
                  <Text style={s.loginBtnText}>  Log In</Text>
                </View>
              )
            }
          </TouchableOpacity>

          {/* Role badges */}
          <View style={s.badgesRow}>
            <View style={[s.roleBadge, { backgroundColor: '#F44336' }]}>
              <Text style={s.roleBadgeText}>Admin</Text>
            </View>
            <View style={[s.roleBadge, { backgroundColor: G }]}>
              <Text style={s.roleBadgeText}>Staff</Text>
            </View>
            <View style={[s.roleBadge, { backgroundColor: '#1565C0' }]}>
              <Text style={s.roleBadgeText}>Parent</Text>
            </View>
          </View>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const s = StyleSheet.create({
  root:     { flex: 1, backgroundColor: GL },
  circleBL: { position: 'absolute', width: 130, height: 130, borderRadius: 65, backgroundColor: G, bottom: -30, left: -40, opacity: 0.6 },
  circleBR: { position: 'absolute', width: 130, height: 130, borderRadius: 65, backgroundColor: G, bottom: -30, right: -40, opacity: 0.6 },
  scroll:   { flexGrow: 1, justifyContent: 'center', alignItems: 'center', paddingVertical: 40, paddingHorizontal: 24 },
  card:     { width: '100%', maxWidth: 360, backgroundColor: '#fff', borderRadius: 24, paddingVertical: 32, paddingHorizontal: 28, alignItems: 'center', elevation: 6 },

  logoWrap:   { alignItems: 'center', marginBottom: 24 },
  logoCircle: { width: 80, height: 80, borderRadius: 40, backgroundColor: GL, alignItems: 'center', justifyContent: 'center', marginBottom: 12 },
  heartBadge: { position: 'absolute', top: 2, right: 2 },
  titleMain:  { fontSize: 22, fontWeight: '900', color: G, letterSpacing: 3 },
  titleSub:   { fontSize: 13, fontWeight: '700', color: G, letterSpacing: 2, marginTop: 1 },
  dividerRow: { flexDirection: 'row', alignItems: 'center', marginTop: 6 },
  dividerLine:{ width: 30, height: 1, backgroundColor: '#A5D6A7' },
  titleSmall: { fontSize: 9, fontWeight: '600', color: '#78909C', letterSpacing: 1.5, marginHorizontal: 6 },

  inputWrap:  { flexDirection: 'row', alignItems: 'center', width: '100%', backgroundColor: '#F9F9F9', borderRadius: 10, borderWidth: 1, borderColor: '#E0E0E0', paddingHorizontal: 12, height: 48, marginBottom: 14 },
  inputIcon:  { marginRight: 8 },
  input:      { flex: 1, fontSize: 14, color: '#424242' },
  eyeBtn:     { padding: 4 },

  loginBtn:      { width: '100%', backgroundColor: G, borderRadius: 10, height: 48, alignItems: 'center', justifyContent: 'center', marginTop: 4, elevation: 3 },
  loginBtnInner: { flexDirection: 'row', alignItems: 'center' },
  loginBtnText:  { color: '#fff', fontSize: 16, fontWeight: '700' },

  badgesRow:     { flexDirection: 'row', marginTop: 20 },
  roleBadge:     { paddingHorizontal: 14, paddingVertical: 5, borderRadius: 20, marginHorizontal: 4 },
  roleBadgeText: { color: '#fff', fontSize: 12, fontWeight: '700' },
});
