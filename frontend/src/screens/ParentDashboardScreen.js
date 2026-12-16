import React, { useState, useCallback } from 'react';
import {
  View, Text, ScrollView, StyleSheet,
  TouchableOpacity, RefreshControl, Alert,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useFocusEffect } from '@react-navigation/native';

import { useAuth }                         from '../services/AuthContext';
import { getParentChild, getParentAttendanceSummary } from '../services/api';
import StatCard       from '../components/StatCard';
import LoadingSpinner from '../components/LoadingSpinner';

export default function ParentDashboardScreen({ navigation }) {
  const { user, signOut }     = useAuth();
  const [child, setChild]     = useState(null);
  const [summary, setSummary] = useState(null);
  const [refreshing, setRefreshing] = useState(false);
  const [loading, setLoading] = useState(true);

  const fetchData = async () => {
    try {
      const [childRes, summaryRes] = await Promise.all([
        getParentChild(user.id),
        getParentAttendanceSummary(user.id, {
          year: new Date().getFullYear(),
        }),
      ]);
      setChild(childRes.data);
      setSummary(summaryRes.data.summary);
    } catch (err) {
      console.warn('Parent dashboard fetch error:', err.message);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useFocusEffect(useCallback(() => { fetchData(); }, []));

  const onRefresh = () => { setRefreshing(true); fetchData(); };

  const handleLogout = () => {
    Alert.alert('Sign Out', 'Are you sure you want to sign out?', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Sign Out', style: 'destructive', onPress: signOut },
    ]);
  };

  if (loading) return <LoadingSpinner message="Loading..." />;

  const present = summary?.present ?? 0;
  const absent  = summary?.absent  ?? 0;
  const late    = summary?.late    ?? 0;
  const excused = summary?.excused ?? 0;
  const total   = summary?.total_records ?? 0;
  const rate    = total > 0 ? Math.round((present / total) * 100) : 0;

  return (
    <ScrollView
      style={styles.root}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} colors={['#1565C0']} />}
    >
      {/* Top bar */}
      <View style={styles.topBar}>
        <View>
          <Text style={styles.greeting}>Hello, {user?.full_name?.split(' ')[0]} 👋</Text>
          <Text style={styles.role}>Parent Portal · Alamada LGU Learning Center</Text>
        </View>
        <TouchableOpacity onPress={handleLogout} style={styles.logoutBtn}>
          <Ionicons name="log-out-outline" size={22} color="#fff" />
        </TouchableOpacity>
      </View>

      <View style={styles.body}>
        {/* Child info card */}
        {child ? (
          <View style={styles.childCard}>
            <View style={styles.childAvatar}>
              <Ionicons name={child.gender === 'Female' ? 'person' : 'person'} size={36} color="#1565C0" />
            </View>
            <View style={styles.childInfo}>
              <Text style={styles.childName}>{child.first_name} {child.last_name}</Text>
              <Text style={styles.childMeta}>LRN: {child.lrn ?? 'N/A'} · {child.gender}</Text>
              <View style={[styles.statusBadge, child.status === 'Active' ? styles.badgeActive : styles.badgeInactive]}>
                <Text style={styles.badgeText}>{child.status}</Text>
              </View>
            </View>
          </View>
        ) : (
          <View style={styles.noChild}>
            <Text style={styles.noChildText}>No child linked to this account. Please contact the administrator.</Text>
          </View>
        )}

        {/* This year's attendance */}
        <Text style={styles.sectionTitle}>This Year's Attendance</Text>
        <View style={styles.row}>
          <StatCard icon="checkmark-circle" label="Present" value={present} color="#2E7D32" bg="#E8F5E9" />
          <StatCard icon="close-circle"     label="Absent"  value={absent}  color="#C62828" bg="#FFEBEE" />
        </View>
        <View style={styles.row}>
          <StatCard icon="time"             label="Late"    value={late}    color="#E65100" bg="#FFF3E0" />
          <StatCard icon="shield-checkmark" label="Rate"    value={`${rate}%`} color="#1565C0" bg="#E3F2FD" />
        </View>

        {/* Quick actions */}
        <Text style={styles.sectionTitle}>Quick View</Text>
        <View style={styles.actionsGrid}>
          {[
            { label: 'Attendance History', icon: 'calendar',       screen: 'ParentAttendance' },
            { label: 'Child Profile',      icon: 'person',         screen: 'ParentProfile' },
          ].map((a) => (
            <TouchableOpacity
              key={a.label}
              style={styles.actionBtn}
              onPress={() => navigation.navigate(a.screen)}
            >
              <View style={styles.actionIcon}>
                <Ionicons name={a.icon} size={28} color="#1565C0" />
              </View>
              <Text style={styles.actionLabel}>{a.label}</Text>
            </TouchableOpacity>
          ))}
        </View>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: '#F5F9FF' },
  topBar: {
    backgroundColor: '#1565C0', paddingTop: 52, paddingBottom: 20,
    paddingHorizontal: 20, flexDirection: 'row',
    justifyContent: 'space-between', alignItems: 'center',
  },
  greeting:  { color: '#fff', fontSize: 18, fontWeight: '700' },
  role:      { color: '#BBDEFB', fontSize: 12, marginTop: 2 },
  logoutBtn: { padding: 8, backgroundColor: 'rgba(255,255,255,0.15)', borderRadius: 8 },
  body:      { padding: 16 },

  childCard: {
    backgroundColor: '#fff', borderRadius: 16, padding: 16,
    flexDirection: 'row', alignItems: 'center', marginBottom: 16,
    elevation: 3, shadowColor: '#000', shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1, shadowRadius: 4,
  },
  childAvatar: {
    width: 64, height: 64, borderRadius: 32,
    backgroundColor: '#E3F2FD', alignItems: 'center', justifyContent: 'center',
    marginRight: 14,
  },
  childInfo:  { flex: 1 },
  childName:  { fontSize: 17, fontWeight: '700', color: '#1A237E' },
  childMeta:  { fontSize: 12, color: '#78909C', marginTop: 2 },
  statusBadge: { marginTop: 6, alignSelf: 'flex-start', borderRadius: 20, paddingHorizontal: 10, paddingVertical: 3 },
  badgeActive: { backgroundColor: '#E8F5E9' },
  badgeInactive: { backgroundColor: '#FFEBEE' },
  badgeText:  { fontSize: 11, fontWeight: '700', color: '#388E3C' },

  noChild: { backgroundColor: '#FFF8E1', borderRadius: 12, padding: 16, marginBottom: 16 },
  noChildText: { color: '#795548', textAlign: 'center' },

  sectionTitle: { fontSize: 15, fontWeight: '700', color: '#1A237E', marginBottom: 4, marginTop: 8 },
  row:          { flexDirection: 'row', marginHorizontal: -6 },

  actionsGrid: { flexDirection: 'row', flexWrap: 'wrap', marginHorizontal: -6, marginTop: 4 },
  actionBtn: {
    width: '45%', margin: '2.5%', backgroundColor: '#fff',
    borderRadius: 14, padding: 22, alignItems: 'center',
    elevation: 2, shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 }, shadowOpacity: 0.1, shadowRadius: 2,
  },
  actionIcon:  { marginBottom: 8 },
  actionLabel: { fontSize: 13, fontWeight: '600', color: '#1A237E', textAlign: 'center' },
});
