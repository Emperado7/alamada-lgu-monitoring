import React, { useState } from 'react';
import {
  View, Text, TextInput, TouchableOpacity,
  StyleSheet, Alert, KeyboardAvoidingView,
  Platform, ActivityIndicator, ScrollView,
  Image,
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
      {/* Background decorative circles */}
      <View style={styles.circleBL} />
      <View style={styles.circleBR} />

      <ScrollView
        contentContainerStyle={styles.scroll}
        keyboardShouldPersistTaps="handled"
      >
        {/* Card */}
        <View style={styles.card}>

          {/* Logo / Illustration area */}
          <View style={styles.logoWrap}>
            {/* Phone icon with decorative elements mimicking the illustration */}
            <View style={styles.illustrationBox}>
              <View style={styles.phoneIcon}>
                <Ionicons name="phone-portrait" size={48} color="#4CAF50" />
                {/* Heart on top */}
                <View style={styles.heartBadge}>
                  <Ionicons name="heart" size={12} color="#4CAF50" />
                </View>
              </View>
              {/* Star decorations */}
              <Text style={[styles.star, { top: 8, left: 18 }]}>✦</Text>
              <Text style={[styles.star, { top: 4, right: 14 }]}>✦</Text>
              <Text style={[styles.star, { bottom: 16, left: 10 }]}>·</Text>
            </View>

            {/* Title */}
            <Text style={styles.titleMain}>ALAMADA</Text>
            <Text style={styles.titleSub}>LEARNING CENTER</Text>
            <View style={styles.titleDivider}>
              <View style={styles.dividerLine} />
              <Text style={styles.titleSmall}>MONITORING SYSTEM</Text>
              <View style={styles.dividerLine} />
            </View>
          </View>

          {/* Username field */}
          <View style={styles.inputWrap}>
            <Ionicons name="mail-outline" size={18} color="#BDBDBD" style={styles.inputIcon} />
            <TextInput
              style={styles.input}
              placeholder="Email Address"
              placeholderTextColor="#BDBDBD"
              autoCapitalize="none"
              value={username}
              onChangeText={setUsername}
            />
          </View>

          {/* Password field */}
          <View style={styles.inputWrap}>
            <Ionicons name="lock-closed-outline" size={18} color="#BDBDBD" style={styles.inputIcon} />
            <TextInput
              style={[styles.input, { flex: 1 }]}
              placeholder="Password"
              placeholderTextColor="#BDBDBD"
              secureTextEntry={!showPw}
              value={password}
              onChangeText={setPassword}
            />
            <TouchableOpacity onPress={() => setShowPw(!showPw)} style={styles.eyeBtn}>
              <Ionicons
                name={showPw ? 'eye-off-outline' : 'eye-outline'}
                size={18}
                color="#BDBDBD"
              />
            </TouchableOpacity>
          </View>

          {/* Log In button */}
          <TouchableOpacity
            style={[styles.loginBtn, loading && { opacity: 0.75 }]}
            onPress={handleLogin}
            disabled={loading}
          >
            {loading ? (
              <ActivityIndicator color="#fff" />
            ) : (
              <View style={styles.loginBtnInner}>
                <Ionicons name="log-in-outline" size={18} color="#fff" style={{ marginRight: 6 }} />
                <Text style={styles.loginBtnText}>Log In</Text>
              </View>
            )}
          </TouchableOpacity>

          {/* Forgotten password */}
          <TouchableOpacity style={styles.forgotWrap}>
            <Text style={styles.forgotText}>Forgotten password?</Text>
          </TouchableOpacity>

          {/* Role badges */}
          <View style={styles.badgesRow}>
            <View style={[styles.roleBadge, styles.badgeAdmin]}>
              <Text style={[styles.roleBadgeText, { color: '#fff' }]}>Admin</Text>
            </View>
            <View style={[styles.roleBadge, styles.badgeStaff]}>
              <Text style={[styles.roleBadgeText, { color: '#fff' }]}>Staff</Text>
            </View>
          </View>

        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const GREEN       = '#4CAF50';
const GREEN_LIGHT = '#E8F5E9';
const GREEN_MID   = '#A5D6A7';

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: '#E8F5E9',
  },

  /* Background decorative blobs */
  circleBL: {
    position: 'absolute',
    width: 130,
    height: 130,
    borderRadius: 65,
    backgroundColor: GREEN,
    bottom: -30,
    left: -40,
    opacity: 0.6,
  },
  circleBR: {
    position: 'absolute',
    width: 130,
    height: 130,
    borderRadius: 65,
    backgroundColor: GREEN,
    bottom: -30,
    right: -40,
    opacity: 0.6,
  },

  scroll: {
    flexGrow: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingVertical: 40,
    paddingHorizontal: 24,
  },

  /* Card */
  card: {
    width: '100%',
    maxWidth: 360,
    backgroundColor: '#fff',
    borderRadius: 24,
    paddingVertical: 32,
    paddingHorizontal: 28,
    alignItems: 'center',
    elevation: 6,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.1,
    shadowRadius: 12,
  },

  /* Logo / Illustration */
  logoWrap: {
    alignItems: 'center',
    marginBottom: 24,
  },
  illustrationBox: {
    width: 90,
    height: 90,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 10,
    position: 'relative',
  },
  phoneIcon: {
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
  },
  heartBadge: {
    position: 'absolute',
    top: -6,
    right: -8,
  },
  star: {
    position: 'absolute',
    color: GREEN,
    fontSize: 14,
    fontWeight: '700',
  },

  titleMain: {
    fontSize: 22,
    fontWeight: '900',
    color: GREEN,
    letterSpacing: 3,
  },
  titleSub: {
    fontSize: 13,
    fontWeight: '700',
    color: GREEN,
    letterSpacing: 2,
    marginTop: 1,
  },
  titleDivider: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 6,
    gap: 6,
  },
  dividerLine: {
    flex: 1,
    height: 1,
    backgroundColor: GREEN_MID,
    maxWidth: 30,
  },
  titleSmall: {
    fontSize: 9,
    fontWeight: '600',
    color: '#78909C',
    letterSpacing: 1.5,
    textTransform: 'uppercase',
  },

  /* Inputs */
  inputWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    width: '100%',
    backgroundColor: '#F9F9F9',
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#E0E0E0',
    paddingHorizontal: 12,
    height: 48,
    marginBottom: 14,
  },
  inputIcon: {
    marginRight: 8,
  },
  input: {
    flex: 1,
    fontSize: 14,
    color: '#424242',
  },
  eyeBtn: {
    padding: 4,
  },

  /* Login button */
  loginBtn: {
    width: '100%',
    backgroundColor: GREEN,
    borderRadius: 10,
    height: 48,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 4,
    elevation: 3,
    shadowColor: GREEN,
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.35,
    shadowRadius: 5,
  },
  loginBtnInner: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  loginBtnText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '700',
  },

  /* Forgotten password */
  forgotWrap: {
    marginTop: 14,
  },
  forgotText: {
    fontSize: 13,
    color: GREEN,
    fontWeight: '500',
  },

  /* Role badges */
  badgesRow: {
    flexDirection: 'row',
    gap: 8,
    marginTop: 16,
  },
  roleBadge: {
    paddingHorizontal: 14,
    paddingVertical: 5,
    borderRadius: 20,
  },
  badgeAdmin: {
    backgroundColor: '#F44336',
  },
  badgeStaff: {
    backgroundColor: '#4CAF50',
  },
  roleBadgeText: {
    fontSize: 12,
    fontWeight: '700',
  },
});
