import React, { useState, useCallback } from 'react';
import {
  View, Text, ScrollView, StyleSheet,
  TouchableOpacity, RefreshControl, Alert,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useFocusEffect } from '@react-navigation/native';
import { useAuth } from '../services/AuthContext';
import { getEnrollmentSummary, getTodayAttendance } from '../services/api';
import LoadingSpinner from '../components/LoadingSpinner';

const G = '#388E3C';
const GL = '#E8F5E9';

function StatCard({ icon, iconColor, bg, label, value }) {
  return (
    <View style={[s.statCard, { flex: 1 }]}>
      <View style={[s.statIcon, { backgroundColor: bg }]}>
        <Ionicons name={icon} size={22} color={iconColor} />
      </View>
      <Text style={s.statLabel}>{label}</Text>
      <Text style={[s.statVal, { color: iconColor }]}>{value}</Text>
    </View>
  );
}

export default function DashboardScreen({ navigation }) {
  const { user, signOut } = useAuth();
  const [stats, setStats]   = useState(null);
  const [today, setToday]   = useState(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const fetchData = async () => {
    try {
      const [eRes, tRes] = await Promise.all([
        getEnrollmentSummary(),
        getTodayAttendance(),
      ]);
      setStats(eRes.data);
      setToday(tRes.data);
    } catch (e) {
      console.warn('Dashboard fetch error:', e.message);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useFocusEffect(useCallback(() => { fetchData(); }, []));

  const logout = () => Alert.alert('Logout', 'Are you sure?', [
    { text: 'Cancel', style: 'cancel' },
    { text: 'Logout', style: 'destructive', onPress: signOut },
  ]);

  if (loading) return <LoadingSpinner message="Loading dashboard..." />;

  const total    = stats?.total ?? 0;
  const male     = stats?.byGender?.find(g => g.gender === 'Male')?.count ?? 0;
  const female   = stats?.byGender?.find(g => g.gender === 'Female')?.count ?? 0;
  const present  = today?.records?.filter(r => r.status === 'Present').length ?? 0;
  const absent   = today?.records?.filter(r => r.status === 'Absent').length ?? 0;
  const totalAct = today?.records?.length ?? 0;
  const now      = new Date();
  const dateStr  = now.toLocaleDateString('en-PH', { weekday: 'short', year: 'numeric', month: 'short', day: 'numeric' });

  return (
    <View style={s.root}>
      {/* Header */}
      <View style={s.header}>
        <View>
          <Text style={s.headerTitle}>Alamada Learning Center</Text>
          <Text style={s.headerSub}>Monitoring System</Text>
        </View>
        <TouchableOpacity onPress={logout} style={s.avatarBtn}>
          <Text style={s.avatarText}>{user?.full_name?.charAt(0) ?? 'A'}</Text>
        </TouchableOpacity>
      </View>

      <ScrollView
        style={s.body}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => { setRefreshing(true); fetchData(); }} colors={[G]} />}
      >
        {/* Welcome */}
        <View style={s.welcome}>
          <Text style={s.welcomeTitle}>Dashboard</Text>
          <Text style={s.welcomeSub}>Welcome back, <Text style={{ color: G, fontWeight: '700' }}>{user?.full_name}!</Text></Text>
          <View style={s.dateBadge}>
            <Ionicons name="calendar-outline" size={12} color={G} />
            <Text style={s.dateText}> {dateStr}</Text>
          </View>
        </View>

        {/* Enrollment stats */}
        <Text style={s.sectionTitle}>Enrollment Overview</Text>
        <View style={s.row}>
          <StatCard icon="people-outline"  iconColor={G}        bg={GL}       label="Total"  value={total} />
          <View style={{ width: 10 }} />
          <StatCard icon="male-outline"    iconColor="#1565C0"  bg="#E3F2FD"  label="Male"   value={male} />
        </View>
        <View style={[s.row, { marginTop: 10 }]}>
          <StatCard icon="female-outline"  iconColor="#C2185B"  bg="#FCE4EC"  label="Female" value={female} />
          <View style={{ width: 10 }} />
          <StatCard icon="school-outline"  iconColor="#6A1B9A"  bg="#F3E5F5"  label="SY"     value={now.getFullYear()} />
        </View>

        {/* Attendance stats */}
        <Text style={s.sectionTitle}>Today's Attendance</Text>
        <View style={s.row}>
          <StatCard icon="checkmark-circle" iconColor="#2E7D32" bg="#E8F5E9"  label="Present"      value={present} />
          <View style={{ width: 10 }} />
          <StatCard icon="close-circle"     iconColor="#C62828" bg="#FFEBEE"  label="Absent"       value={absent} />
        </View>
        <View style={[s.row, { marginTop: 10 }]}>
          <StatCard icon="time-outline"      iconColor="#E65100" bg="#FFF3E0"  label="Not Recorded" value={totalAct - present - absent} />
          <View style={{ width: 10 }} />
          <StatCard icon="people-circle"     iconColor="#1565C0" bg="#E3F2FD"  label="Active Total" value={totalAct} />
        </View>

        {/* Quick actions */}
        <Text style={s.sectionTitle}>Quick Actions</Text>
        <View style={s.grid}>
          {[
            { label: 'Mark Attendance', icon: 'calendar',   tab: 'Attendance' },
            { label: 'Enroll Child',    icon: 'person-add', tab: 'Enrollment', params: { screen: 'EnrollmentForm', params: { mode: 'add' } } },
            { label: 'View Students',   icon: 'people',     tab: 'Enrollment' },
            { label: 'Reports',         icon: 'bar-chart',  tab: 'Reports' },
          ].map(a => (
            <TouchableOpacity key={a.label} style={s.quickBtn} onPress={() => navigation.navigate(a.tab, a.params)}>
              <Ionicons name={a.icon} size={26} color={G} />
              <Text style={s.quickLabel}>{a.label}</Text>
            </TouchableOpacity>
          ))}
        </View>
        <View style={{ height: 24 }} />
      </ScrollView>
    </View>
  );
}

const s = StyleSheet.create({
  root:   { flex: 1, backgroundColor: '#F5F9FF' },
  header: { backgroundColor: G, paddingTop: 50, paddingBottom: 16, paddingHorizontal: 16, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  headerTitle: { color: '#fff', fontSize: 15, fontWeight: '800' },
  headerSub:   { color: 'rgba(255,255,255,0.8)', fontSize: 11 },
  avatarBtn:   { width: 36, height: 36, borderRadius: 18, backgroundColor: '#fff', alignItems: 'center', justifyContent: 'center' },
  avatarText:  { color: G, fontWeight: '800', fontSize: 16 },
  body:        { flex: 1 },
  welcome:     { padding: 16, paddingBottom: 4 },
  welcomeTitle:{ fontSize: 22, fontWeight: '800', color: '#1A237E' },
  welcomeSub:  { fontSize: 13, color: '#78909C', marginTop: 2 },
  dateBadge:   { flexDirection: 'row', alignItems: 'center', marginTop: 8, backgroundColor: GL, borderRadius: 20, paddingHorizontal: 10, paddingVertical: 4, alignSelf: 'flex-start' },
  dateText:    { fontSize: 11, color: G, fontWeight: '500' },
  sectionTitle:{ fontSize: 14, fontWeight: '700', color: '#1A237E', marginLeft: 16, marginTop: 16, marginBottom: 8 },
  row:         { flexDirection: 'row', paddingHorizontal: 16 },
  statCard:    { backgroundColor: '#fff', borderRadius: 14, padding: 14, elevation: 2 },
  statIcon:    { width: 40, height: 40, borderRadius: 10, alignItems: 'center', justifyContent: 'center', marginBottom: 8 },
  statLabel:   { fontSize: 10, color: '#90A4AE', fontWeight: '700', textTransform: 'uppercase' },
  statVal:     { fontSize: 28, fontWeight: '900', marginTop: 2 },
  grid:        { flexDirection: 'row', flexWrap: 'wrap', paddingHorizontal: 10, marginTop: 4 },
  quickBtn:    { width: '44%', margin: '3%', backgroundColor: '#fff', borderRadius: 14, padding: 18, alignItems: 'center', elevation: 2 },
  quickLabel:  { fontSize: 12, fontWeight: '600', color: '#1A237E', marginTop: 8, textAlign: 'center' },
});
