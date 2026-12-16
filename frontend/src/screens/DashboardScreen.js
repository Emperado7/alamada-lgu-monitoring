import React, { useEffect, useState, useCallback } from 'react';
import {
  View, Text, ScrollView, StyleSheet,
  TouchableOpacity, RefreshControl, Alert,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useFocusEffect } from '@react-navigation/native';

import { useAuth }             from '../services/AuthContext';
import { getEnrollmentSummary, getTodayAttendance, getAttendance } from '../services/api';
import LoadingSpinner from '../components/LoadingSpinner';

const GREEN      = '#388E3C';
const GREEN_DARK = '#2E7D32';
const GREEN_LITE = '#E8F5E9';

// ── Mini bar chart ────────────────────────────────────────────────────────────
function AttendanceChart({ records }) {
  if (!records || records.length === 0) return (
    <View style={styles.chartEmpty}>
      <Text style={styles.chartEmptyText}>No attendance data this month.</Text>
    </View>
  );

  // Group by date, count present
  const byDate = {};
  records.forEach(r => {
    if (!byDate[r.date]) byDate[r.date] = 0;
    if (r.status === 'Present') byDate[r.date]++;
  });

  const dates  = Object.keys(byDate).sort();
  const counts = dates.map(d => byDate[d]);
  const maxVal = Math.max(...counts, 1);
  const CHART_H = 80;

  return (
    <ScrollView horizontal showsHorizontalScrollIndicator={false}>
      <View style={{ flexDirection: 'row', alignItems: 'flex-end', height: CHART_H + 24, paddingHorizontal: 4 }}>
        {dates.map((d, i) => {
          const barH = Math.max(4, (counts[i] / maxVal) * CHART_H);
          const day  = new Date(d + 'T00:00:00').getDate();
          return (
            <View key={d} style={{ alignItems: 'center', marginHorizontal: 4 }}>
              <View style={[styles.chartBar, { height: barH }]} />
              <Text style={styles.chartLabel}>{day}</Text>
            </View>
          );
        })}
      </View>
    </ScrollView>
  );
}

// ── Stat card ─────────────────────────────────────────────────────────────────
function StatCard({ icon, iconColor, iconBg, label, value, onPress }) {
  return (
    <TouchableOpacity style={styles.statCard} onPress={onPress} activeOpacity={0.8}>
      <View style={[styles.statIconWrap, { backgroundColor: iconBg }]}>
        <Ionicons name={icon} size={22} color={iconColor} />
      </View>
      <Text style={styles.statLabel}>{label}</Text>
      <Text style={styles.statValue}>{value}</Text>
      <View style={styles.statFooter}>
        <Text style={styles.statLink}>View Details</Text>
        <Ionicons name="arrow-forward" size={12} color={GREEN} />
      </View>
    </TouchableOpacity>
  );
}

// ── Activity row ──────────────────────────────────────────────────────────────
function ActivityRow({ icon, iconBg, iconColor, title, subtitle, time }) {
  return (
    <View style={styles.activityRow}>
      <View style={[styles.activityIcon, { backgroundColor: iconBg }]}>
        <Ionicons name={icon} size={16} color={iconColor} />
      </View>
      <View style={styles.activityInfo}>
        <Text style={styles.activityTitle}>{title}</Text>
        <Text style={styles.activitySub} numberOfLines={1}>{subtitle}</Text>
      </View>
      <Text style={styles.activityTime}>{time}</Text>
    </View>
  );
}

// ── Main screen ───────────────────────────────────────────────────────────────
export default function DashboardScreen({ navigation }) {
  const { user, signOut }           = useAuth();
  const [stats, setStats]           = useState(null);
  const [today, setToday]           = useState(null);
  const [monthAtt, setMonthAtt]     = useState([]);
  const [refreshing, setRefreshing] = useState(false);
  const [loading, setLoading]       = useState(true);

  const now        = new Date();
  const dateLabel  = now.toLocaleDateString('en-PH', { year: 'numeric', month: 'long', day: 'numeric', weekday: 'long' });
  const monthLabel = now.toLocaleDateString('en-PH', { month: 'short', year: 'numeric' });

  const fetchData = async () => {
    try {
      const [enrollRes, todayRes, attRes] = await Promise.all([
        getEnrollmentSummary(),
        getTodayAttendance(),
        getAttendance({ year: now.getFullYear(), month: now.getMonth() + 1 }),
      ]);
      setStats(enrollRes.data);
      setToday(todayRes.data);
      setMonthAtt(attRes.data);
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
    Alert.alert('Logout', 'Are you sure you want to logout?', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Logout', style: 'destructive', onPress: signOut },
    ]);
  };

  if (loading) return <LoadingSpinner message="Loading dashboard..." />;

  const totalChildren   = stats?.total ?? 0;
  const activeEnrolment = stats?.byStatus?.find(s => s.status === 'Active')?.count ?? totalChildren;
  const presentToday    = today?.records?.filter(r => r.status === 'Present').length ?? 0;
  const reportsCount    = stats?.byYear?.length ?? 0;

  // Build recent activity feed from available data
  const recentActivities = [
    ...(today?.records?.filter(r => r.status === 'Present').slice(0, 2).map(r => ({
      icon: 'person-add-outline', iconBg: GREEN_LITE, iconColor: GREEN,
      title: 'New enrollment',
      subtitle: `${r.first_name} ${r.last_name} is active.`,
      time: 'Today',
    })) ?? []),
    {
      icon: 'calendar-outline', iconBg: '#FFF3E0', iconColor: '#E65100',
      title: 'Attendance recorded',
      subtitle: `${presentToday} children marked present today.`,
      time: 'Today',
    },
    {
      icon: 'bar-chart-outline', iconBg: '#E8EAF6', iconColor: '#3949AB',
      title: 'Report generated',
      subtitle: `Enrollment Report — ${monthLabel}`,
      time: '1w',
    },
  ];

  return (
    <View style={styles.root}>
      {/* Top header bar */}
      <View style={styles.header}>
        <View style={styles.headerLeft}>
          <View style={styles.headerLogo}>
            <Ionicons name="school" size={18} color="#fff" />
          </View>
          <View>
            <Text style={styles.headerTitle}>Alamada Learning Center</Text>
            <Text style={styles.headerSub}>Monitoring System</Text>
          </View>
        </View>
        <View style={styles.headerRight}>
          <TouchableOpacity style={styles.headerBtn}>
            <Ionicons name="notifications-outline" size={20} color="#fff" />
          </TouchableOpacity>
          <TouchableOpacity style={styles.avatarBtn} onPress={handleLogout}>
            <View style={styles.avatar}>
              <Text style={styles.avatarText}>
                {user?.full_name?.charAt(0)?.toUpperCase() ?? 'A'}
              </Text>
            </View>
          </TouchableOpacity>
        </View>
      </View>

      <ScrollView
        style={styles.body}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} colors={[GREEN]} />}
      >
        {/* Page title */}
        <View style={styles.pageTitle}>
          <View>
            <Text style={styles.pageTitleMain}>Dashboard</Text>
            <Text style={styles.pageTitleSub}>
              Welcome back, <Text style={styles.pageTitleBold}>{user?.full_name}!</Text>
              {' '}Here's what's happening today.
            </Text>
          </View>
          <View style={styles.dateBadge}>
            <Ionicons name="calendar-outline" size={12} color={GREEN} />
            <Text style={styles.dateBadgeText}>{dateLabel}</Text>
          </View>
        </View>

        {/* Stat cards row 1 */}
        <View style={styles.statsRow}>
          <StatCard
            icon="people-outline"
            iconColor={GREEN}
            iconBg={GREEN_LITE}
            label="TOTAL CHILDREN"
            value={totalChildren}
            onPress={() => navigation.navigate('Enrollment')}
          />
          <StatCard
            icon="checkbox-outline"
            iconColor="#0288D1"
            iconBg="#E1F5FE"
            label="ACTIVE ENROLMENTS"
            value={activeEnrolment}
            onPress={() => navigation.navigate('Enrollment')}
          />
        </View>

        {/* Stat cards row 2 */}
        <View style={styles.statsRow}>
          <StatCard
            icon="people-circle-outline"
            iconColor="#E65100"
            iconBg="#FFF3E0"
            label="PRESENT TODAY"
            value={presentToday}
            onPress={() => navigation.navigate('Attendance')}
          />
          <StatCard
            icon="document-text-outline"
            iconColor="#6A1B9A"
            iconBg="#F3E5F5"
            label="REPORTS GENERATED"
            value={reportsCount}
            onPress={() => navigation.navigate('Reports')}
          />
        </View>

        {/* Attendance overview chart */}
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <Text style={styles.sectionTitle}>Attendance Overview</Text>
            <Text style={styles.sectionSub}>(This Month)</Text>
            <View style={styles.sectionTag}>
              <Text style={styles.sectionTagText}>{monthLabel}</Text>
              <Ionicons name="chevron-down" size={12} color="#78909C" />
            </View>
          </View>
          <AttendanceChart records={monthAtt} />
        </View>

        {/* Recent activities */}
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <Text style={styles.sectionTitle}>Recent Activities</Text>
            <TouchableOpacity>
              <Text style={styles.viewAll}>View All</Text>
            </TouchableOpacity>
          </View>
          {recentActivities.map((a, i) => (
            <ActivityRow key={i} {...a} />
          ))}
        </View>

        {/* Quick nav shortcuts */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Quick Actions</Text>
          <View style={styles.quickGrid}>
            {[
              { label: 'Child Info',    icon: 'person',         tab: 'Enrollment' },
              { label: 'Enrollment',    icon: 'person-add',     tab: 'Enrollment', params: { screen: 'EnrollmentForm', params: { mode: 'add' } } },
              { label: 'Attendance',    icon: 'calendar',       tab: 'Attendance' },
              { label: 'Reports',       icon: 'bar-chart',      tab: 'Reports' },
              { label: 'Manage Users',  icon: 'shield-checkmark', tab: 'Users' },
            ].filter(a => user?.role === 'admin' || a.tab !== 'Users').map(a => (
              <TouchableOpacity
                key={a.label}
                style={styles.quickBtn}
                onPress={() => navigation.navigate(a.tab, a.params)}
              >
                <View style={styles.quickIcon}>
                  <Ionicons name={a.icon} size={22} color={GREEN} />
                </View>
                <Text style={styles.quickLabel}>{a.label}</Text>
              </TouchableOpacity>
            ))}
          </View>
        </View>

        <View style={{ height: 24 }} />
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: '#F5F9FF' },

  /* Header */
  header: {
    backgroundColor: GREEN,
    paddingTop: 48,
    paddingBottom: 14,
    paddingHorizontal: 16,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    elevation: 4,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.2,
    shadowRadius: 4,
  },
  headerLeft:  { flexDirection: 'row', alignItems: 'center', gap: 10 },
  headerLogo: {
    width: 36, height: 36, borderRadius: 8,
    backgroundColor: 'rgba(255,255,255,0.2)',
    alignItems: 'center', justifyContent: 'center',
  },
  headerTitle: { color: '#fff', fontSize: 14, fontWeight: '700' },
  headerSub:   { color: 'rgba(255,255,255,0.75)', fontSize: 11 },
  headerRight: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  headerBtn:   { padding: 4 },
  avatarBtn:   {},
  avatar: {
    width: 34, height: 34, borderRadius: 17,
    backgroundColor: '#fff',
    alignItems: 'center', justifyContent: 'center',
  },
  avatarText: { color: GREEN, fontWeight: '800', fontSize: 15 },

  /* Body */
  body: { flex: 1 },

  /* Page title */
  pageTitle: {
    paddingHorizontal: 16, paddingTop: 16, paddingBottom: 4,
  },
  pageTitleMain: { fontSize: 22, fontWeight: '800', color: '#1A237E' },
  pageTitleSub:  { fontSize: 13, color: '#78909C', marginTop: 2 },
  pageTitleBold: { color: GREEN, fontWeight: '700' },
  dateBadge: {
    flexDirection: 'row', alignItems: 'center', gap: 4,
    marginTop: 8, alignSelf: 'flex-start',
    backgroundColor: GREEN_LITE, borderRadius: 20,
    paddingHorizontal: 10, paddingVertical: 4,
  },
  dateBadgeText: { fontSize: 11, color: GREEN, fontWeight: '500' },

  /* Stat cards */
  statsRow: {
    flexDirection: 'row', paddingHorizontal: 12,
    paddingTop: 12, gap: 10,
  },
  statCard: {
    flex: 1, backgroundColor: '#fff', borderRadius: 14,
    padding: 14, elevation: 2,
    shadowColor: '#000', shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.07, shadowRadius: 3,
  },
  statIconWrap: {
    width: 40, height: 40, borderRadius: 10,
    alignItems: 'center', justifyContent: 'center', marginBottom: 8,
  },
  statLabel: { fontSize: 10, fontWeight: '700', color: '#90A4AE', letterSpacing: 0.5, textTransform: 'uppercase' },
  statValue: { fontSize: 28, fontWeight: '800', color: '#1A237E', marginTop: 2 },
  statFooter:{ flexDirection: 'row', alignItems: 'center', gap: 3, marginTop: 8 },
  statLink:  { fontSize: 11, color: GREEN, fontWeight: '600' },

  /* Section */
  section: {
    marginHorizontal: 12, marginTop: 14,
    backgroundColor: '#fff', borderRadius: 14,
    padding: 16, elevation: 2,
    shadowColor: '#000', shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.07, shadowRadius: 3,
  },
  sectionHeader: { flexDirection: 'row', alignItems: 'center', marginBottom: 12, gap: 6, justifyContent: 'space-between' },
  sectionTitle:  { fontSize: 15, fontWeight: '700', color: '#1A237E', flex: 1 },
  sectionSub:    { fontSize: 12, color: '#90A4AE' },
  sectionTag: {
    flexDirection: 'row', alignItems: 'center', gap: 3,
    backgroundColor: '#F5F5F5', borderRadius: 20,
    paddingHorizontal: 8, paddingVertical: 3,
  },
  sectionTagText: { fontSize: 11, color: '#78909C', fontWeight: '600' },
  viewAll: { fontSize: 12, color: GREEN, fontWeight: '600' },

  /* Chart */
  chartBar: { width: 12, backgroundColor: GREEN, borderRadius: 4 },
  chartLabel: { fontSize: 9, color: '#90A4AE', marginTop: 3 },
  chartEmpty: { paddingVertical: 20, alignItems: 'center' },
  chartEmptyText: { color: '#90A4AE', fontSize: 13 },

  /* Activity */
  activityRow: {
    flexDirection: 'row', alignItems: 'center',
    paddingVertical: 10, borderTopWidth: 1, borderColor: '#F5F9FF',
    gap: 10,
  },
  activityIcon: {
    width: 36, height: 36, borderRadius: 18,
    alignItems: 'center', justifyContent: 'center',
  },
  activityInfo:  { flex: 1 },
  activityTitle: { fontSize: 13, fontWeight: '700', color: '#1A237E' },
  activitySub:   { fontSize: 11, color: '#78909C', marginTop: 1 },
  activityTime:  { fontSize: 10, color: '#B0BEC5', fontWeight: '500' },

  /* Quick actions */
  quickGrid: {
    flexDirection: 'row', flexWrap: 'wrap', gap: 10, marginTop: 4,
  },
  quickBtn: {
    width: '28%', backgroundColor: GREEN_LITE,
    borderRadius: 12, padding: 12, alignItems: 'center',
  },
  quickIcon:  { marginBottom: 6 },
  quickLabel: { fontSize: 11, fontWeight: '600', color: '#1A237E', textAlign: 'center' },
});
