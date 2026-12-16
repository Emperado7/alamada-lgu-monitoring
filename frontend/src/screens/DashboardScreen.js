import React, { useEffect, useState, useCallback } from 'react';
import {
  View, Text, ScrollView, StyleSheet,
  TouchableOpacity, RefreshControl, Alert,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useFocusEffect } from '@react-navigation/native';

import { useAuth }             from '../services/AuthContext';
import { getEnrollmentSummary, getTodayAttendance } from '../services/api';
import StatCard       from '../components/StatCard';
import LoadingSpinner from '../components/LoadingSpinner';

export default function DashboardScreen({ navigation }) {
  const { user, signOut }         = useAuth();
  const [stats, setStats]         = useState(null);
  const [today, setToday]         = useState(null);
  const [refreshing, setRefreshing] = useState(false);
  const [loading, setLoading]     = useState(true);

  const fetchData = async () => {
    try {
      const [enrollRes, todayRes] = await Promise.all([
        getEnrollmentSummary(),
        getTodayAttendance(),
      ]);
      setStats(enrollRes.data);
      setToday(todayRes.data);
    } catch (err) {
      console.warn('Dashboard fetch error:', err.message);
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

  if (loading) return <LoadingSpinner message="Loading dashboard..." />;

  const totalEnrolled = stats?.total ?? 0;
  const male   = stats?.byGender?.find(g => g.gender === 'Male')?.count   ?? 0;
  const female = stats?.byGender?.find(g => g.gender === 'Female')?.count ?? 0;
  const presentToday = today?.records?.filter(r => r.status === 'Present').length ?? 0;
  const absentToday  = today?.records?.filter(r => r.status === 'Absent').length  ?? 0;
  const totalActive  = today?.records?.length ?? 0;

  return (
    <ScrollView
      style={styles.root}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} colors={['#1565C0']} />}
    >
      {/* Top bar */}
      <View style={styles.topBar}>
        <View>
          <Text style={styles.greeting}>Good day, {user?.full_name?.split(' ')[0]} 👋</Text>
          <Text style={styles.role}>{user?.role === 'admin' ? 'Administrator' : 'Staff'} · Alamada LGU Learning Center</Text>
        </View>
        <TouchableOpacity onPress={handleLogout} style={styles.logoutBtn}>
          <Ionicons name="log-out-outline" size={22} color="#fff" />
        </TouchableOpacity>
      </View>

      <View style={styles.body}>
        {/* Date banner */}
        <View style={styles.dateBanner}>
          <Ionicons name="calendar-outline" size={16} color="#1565C0" />
          <Text style={styles.dateText}>
            {new Date().toLocaleDateString('en-PH', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}
          </Text>
        </View>

        {/* Enrollment stats */}
        <Text style={styles.sectionTitle}>Enrollment Overview</Text>
        <View style={styles.row}>
          <StatCard icon="people"       label="Total Enrolled" value={totalEnrolled} color="#1565C0" bg="#E3F2FD" />
          <StatCard icon="male"         label="Male"           value={male}          color="#0288D1" bg="#E1F5FE" />
        </View>
        <View style={styles.row}>
          <StatCard icon="female"       label="Female"         value={female}        color="#C2185B" bg="#FCE4EC" />
          <StatCard icon="school"       label="School Year"    value={new Date().getFullYear()} color="#388E3C" bg="#E8F5E9" />
        </View>

        {/* Today's attendance */}
        <Text style={styles.sectionTitle}>Today's Attendance</Text>
        <View style={styles.row}>
          <StatCard icon="checkmark-circle" label="Present"      value={presentToday} color="#2E7D32" bg="#E8F5E9" />
          <StatCard icon="close-circle"     label="Absent"       value={absentToday}  color="#C62828" bg="#FFEBEE" />
        </View>
        <View style={styles.row}>
          <StatCard icon="time"             label="Not Recorded" value={totalActive - presentToday - absentToday} color="#E65100" bg="#FFF3E0" />
          <StatCard icon="people-circle"    label="Active Total" value={totalActive}  color="#6A1B9A" bg="#F3E5F5" />
        </View>

        {/* Quick actions */}
        <Text style={styles.sectionTitle}>Quick Actions</Text>
        <View style={styles.actionsGrid}>
          {[
            { label: 'Mark Attendance', icon: 'calendar',       tab: 'Attendance' },
            { label: 'Enroll Child',    icon: 'person-add',     tab: 'Enrollment', params: { screen: 'EnrollmentForm', params: { mode: 'add' } } },
            { label: 'View Students',   icon: 'people',         tab: 'Enrollment' },
            { label: 'View Reports',    icon: 'bar-chart',      tab: 'Reports' },
          ].map((a) => (
            <TouchableOpacity
              key={a.label}
              style={styles.actionBtn}
              onPress={() => navigation.navigate(a.tab, a.params)}
            >
              <View style={styles.actionIcon}>
                <Ionicons name={a.icon} size={24} color="#1565C0" />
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
    backgroundColor: '#1565C0',
    paddingTop: 52,
    paddingBottom: 20,
    paddingHorizontal: 20,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  greeting:  { color: '#fff', fontSize: 18, fontWeight: '700' },
  role:      { color: '#BBDEFB', fontSize: 12, marginTop: 2 },
  logoutBtn: { padding: 8, backgroundColor: 'rgba(255,255,255,0.15)', borderRadius: 8 },

  body: { padding: 16 },

  dateBanner: {
    flexDirection: 'row', alignItems: 'center', gap: 6,
    backgroundColor: '#E3F2FD', borderRadius: 10,
    paddingVertical: 10, paddingHorizontal: 14, marginBottom: 16,
  },
  dateText: { color: '#1565C0', fontSize: 13, fontWeight: '500' },

  sectionTitle: { fontSize: 15, fontWeight: '700', color: '#1A237E', marginBottom: 4, marginTop: 8 },
  row:          { flexDirection: 'row', marginHorizontal: -6 },

  actionsGrid: { flexDirection: 'row', flexWrap: 'wrap', marginHorizontal: -6, marginTop: 4 },
  actionBtn: {
    width: '45%',
    margin: '2.5%',
    backgroundColor: '#fff',
    borderRadius: 14,
    padding: 18,
    alignItems: 'center',
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
  },
  actionIcon:  { marginBottom: 8 },
  actionLabel: { fontSize: 13, fontWeight: '600', color: '#1A237E', textAlign: 'center' },
});
