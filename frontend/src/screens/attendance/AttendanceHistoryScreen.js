import React, { useState, useEffect, useCallback } from 'react';
import {
  View, Text, FlatList, TouchableOpacity,
  StyleSheet, Alert, RefreshControl, ScrollView,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useFocusEffect } from '@react-navigation/native';

import { getAttendance, getAttendanceSummary, getChildren } from '../../services/api';
import Header         from '../../components/Header';
import LoadingSpinner from '../../components/LoadingSpinner';
import EmptyState     from '../../components/EmptyState';

const STATUS_META = {
  Present: { color: '#2E7D32', bg: '#E8F5E9' },
  Absent:  { color: '#C62828', bg: '#FFEBEE' },
  Late:    { color: '#E65100', bg: '#FFF3E0' },
  Excused: { color: '#6A1B9A', bg: '#F3E5F5' },
};

const MONTHS = [
  'January','February','March','April','May','June',
  'July','August','September','October','November','December',
];

export default function AttendanceHistoryScreen({ navigation }) {
  const now = new Date();

  const [view,       setView]       = useState('daily');   // 'daily' | 'summary'
  const [year,       setYear]       = useState(now.getFullYear());
  const [month,      setMonth]      = useState(now.getMonth() + 1);
  const [childId,    setChildId]    = useState(null);
  const [children,   setChildren]   = useState([]);
  const [records,    setRecords]    = useState([]);
  const [summary,    setSummary]    = useState([]);
  const [loading,    setLoading]    = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  // Load children list for filter dropdown
  useEffect(() => {
    getChildren({ status: 'Active' })
      .then(r => setChildren(r.data))
      .catch(() => {});
  }, []);

  const fetchData = async () => {
    try {
      const params = { year, month };
      if (childId) params.child_id = childId;

      const [recRes, sumRes] = await Promise.all([
        getAttendance(params),
        getAttendanceSummary(params),
      ]);
      setRecords(recRes.data);
      setSummary(sumRes.data.perChild);
    } catch {
      Alert.alert('Error', 'Failed to load attendance history.');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useFocusEffect(useCallback(() => { fetchData(); }, []));

  useEffect(() => { fetchData(); }, [year, month, childId]);

  const prevMonth = () => {
    if (month === 1) { setMonth(12); setYear(y => y - 1); }
    else setMonth(m => m - 1);
  };
  const nextMonth = () => {
    if (month === 12) { setMonth(1); setYear(y => y + 1); }
    else setMonth(m => m + 1);
  };

  // Group daily records by date
  const byDate = records.reduce((acc, r) => {
    if (!acc[r.date]) acc[r.date] = [];
    acc[r.date].push(r);
    return acc;
  }, {});
  const dates = Object.keys(byDate).sort((a, b) => b.localeCompare(a));

  const renderDailySection = ({ item: date }) => {
    const dayRecords = byDate[date];
    const present = dayRecords.filter(r => r.status === 'Present').length;
    const absent  = dayRecords.filter(r => r.status === 'Absent').length;

    return (
      <View style={styles.dateSection}>
        <View style={styles.dateSectionHeader}>
          <Ionicons name="calendar-outline" size={14} color="#1565C0" />
          <Text style={styles.dateSectionTitle}>{formatDate(date)}</Text>
          <View style={styles.dateCounts}>
            <Text style={[styles.dateCount, { color: '#2E7D32' }]}>{present}P</Text>
            <Text style={[styles.dateCount, { color: '#C62828' }]}>{absent}A</Text>
          </View>
        </View>
        {dayRecords.map(r => {
          const meta = STATUS_META[r.status] ?? { color: '#78909C', bg: '#ECEFF1' };
          return (
            <View key={r.id} style={styles.attRow}>
              <Text style={styles.attName} numberOfLines={1}>
                {r.last_name}, {r.first_name}
              </Text>
              <View style={[styles.badge, { backgroundColor: meta.bg }]}>
                <Text style={[styles.badgeText, { color: meta.color }]}>{r.status}</Text>
              </View>
              {r.remarks ? <Text style={styles.remarks} numberOfLines={1}>{r.remarks}</Text> : null}
            </View>
          );
        })}
      </View>
    );
  };

  const renderSummaryItem = ({ item: s }) => {
    const total = s.total_records || 1;
    const pct   = Math.round((s.present / total) * 100) || 0;
    return (
      <View style={styles.summaryCard}>
        <View style={styles.summaryHeader}>
          <Text style={styles.summaryName}>{s.last_name}, {s.first_name}</Text>
          <View style={[styles.pctBadge, { backgroundColor: pct >= 75 ? '#E8F5E9' : '#FFEBEE' }]}>
            <Text style={[styles.pctText, { color: pct >= 75 ? '#2E7D32' : '#C62828' }]}>{pct}%</Text>
          </View>
        </View>
        <View style={styles.summaryBars}>
          {[
            { label: 'Present', val: s.present, color: '#2E7D32' },
            { label: 'Absent',  val: s.absent,  color: '#C62828' },
            { label: 'Late',    val: s.late,    color: '#E65100' },
            { label: 'Excused', val: s.excused, color: '#6A1B9A' },
          ].map(b => (
            <View key={b.label} style={styles.summaryBarItem}>
              <Text style={[styles.summaryBarVal, { color: b.color }]}>{b.val}</Text>
              <Text style={styles.summaryBarLbl}>{b.label[0]}</Text>
            </View>
          ))}
          <View style={styles.summaryBarItem}>
            <Text style={[styles.summaryBarVal, { color: '#455A64' }]}>{s.total_records}</Text>
            <Text style={styles.summaryBarLbl}>Tot</Text>
          </View>
        </View>
        {/* Attendance rate bar */}
        <View style={styles.rateBarBg}>
          <View style={[styles.rateBarFill, { width: `${pct}%`, backgroundColor: pct >= 75 ? '#2E7D32' : '#C62828' }]} />
        </View>
      </View>
    );
  };

  if (loading) return <LoadingSpinner message="Loading history…" />;

  return (
    <View style={styles.root}>
      <Header
        title="Attendance History"
        subtitle={`${MONTHS[month - 1]} ${year}`}
        onBack={() => navigation.goBack()}
      />

      {/* Month navigator */}
      <View style={styles.monthNav}>
        <TouchableOpacity onPress={prevMonth} style={styles.monthBtn}>
          <Ionicons name="chevron-back" size={20} color="#1565C0" />
        </TouchableOpacity>
        <Text style={styles.monthLabel}>{MONTHS[month - 1]} {year}</Text>
        <TouchableOpacity onPress={nextMonth} style={styles.monthBtn}>
          <Ionicons name="chevron-forward" size={20} color="#1565C0" />
        </TouchableOpacity>
      </View>

      {/* View toggle */}
      <View style={styles.viewToggle}>
        {['daily', 'summary'].map(v => (
          <TouchableOpacity
            key={v}
            style={[styles.viewBtn, view === v && styles.viewBtnActive]}
            onPress={() => setView(v)}
          >
            <Ionicons
              name={v === 'daily' ? 'list-outline' : 'bar-chart-outline'}
              size={15}
              color={view === v ? '#fff' : '#1565C0'}
            />
            <Text style={[styles.viewBtnText, view === v && styles.viewBtnTextActive]}>
              {v === 'daily' ? 'Daily Records' : 'Summary'}
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      {/* Child filter */}
      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.childFilterScroll} contentContainerStyle={{ padding: 8, gap: 6 }}>
        <TouchableOpacity
          style={[styles.chip, !childId && styles.chipActive]}
          onPress={() => setChildId(null)}
        >
          <Text style={[styles.chipText, !childId && styles.chipTextActive]}>All Students</Text>
        </TouchableOpacity>
        {children.map(c => (
          <TouchableOpacity
            key={c.id}
            style={[styles.chip, childId === c.id && styles.chipActive]}
            onPress={() => setChildId(childId === c.id ? null : c.id)}
          >
            <Text style={[styles.chipText, childId === c.id && styles.chipTextActive]}>
              {c.first_name} {c.last_name}
            </Text>
          </TouchableOpacity>
        ))}
      </ScrollView>

      {view === 'daily' ? (
        <FlatList
          data={dates}
          keyExtractor={d => d}
          renderItem={renderDailySection}
          contentContainerStyle={{ padding: 12, paddingBottom: 80, flexGrow: 1 }}
          refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => { setRefreshing(true); fetchData(); }} colors={['#1565C0']} />}
          ListEmptyComponent={
            <EmptyState
              icon="calendar-outline"
              title="No records found"
              subtitle={`No attendance data for ${MONTHS[month - 1]} ${year}.`}
            />
          }
        />
      ) : (
        <FlatList
          data={summary}
          keyExtractor={s => String(s.id)}
          renderItem={renderSummaryItem}
          contentContainerStyle={{ padding: 12, paddingBottom: 80, flexGrow: 1 }}
          refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => { setRefreshing(true); fetchData(); }} colors={['#1565C0']} />}
          ListEmptyComponent={
            <EmptyState
              icon="bar-chart-outline"
              title="No summary data"
              subtitle="Mark attendance first to see summaries."
            />
          }
        />
      )}
    </View>
  );
}

function formatDate(isoDate) {
  const d = new Date(isoDate + 'T00:00:00');
  return d.toLocaleDateString('en-PH', { weekday: 'short', year: 'numeric', month: 'short', day: 'numeric' });
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: '#F5F9FF' },

  monthNav: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    backgroundColor: '#fff', paddingHorizontal: 16, paddingVertical: 10,
    borderBottomWidth: 1, borderColor: '#E3F2FD',
  },
  monthBtn:   { padding: 6, borderRadius: 8, backgroundColor: '#E3F2FD' },
  monthLabel: { fontSize: 15, fontWeight: '700', color: '#1A237E' },

  viewToggle: {
    flexDirection: 'row', backgroundColor: '#E3F2FD',
    margin: 12, borderRadius: 10, padding: 3,
  },
  viewBtn: {
    flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center',
    gap: 6, paddingVertical: 8, borderRadius: 8,
  },
  viewBtnActive:    { backgroundColor: '#1565C0' },
  viewBtnText:      { fontSize: 13, fontWeight: '600', color: '#1565C0' },
  viewBtnTextActive:{ color: '#fff' },

  childFilterScroll: { maxHeight: 50, flexGrow: 0 },
  chip: {
    paddingHorizontal: 12, paddingVertical: 6, borderRadius: 20,
    backgroundColor: '#E3F2FD', marginRight: 6,
  },
  chipActive:    { backgroundColor: '#1565C0' },
  chipText:      { fontSize: 12, color: '#1565C0', fontWeight: '600' },
  chipTextActive:{ color: '#fff' },

  dateSection: {
    backgroundColor: '#fff', borderRadius: 12, marginBottom: 10, overflow: 'hidden',
    elevation: 1, shadowColor: '#000', shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.07, shadowRadius: 1,
  },
  dateSectionHeader: {
    flexDirection: 'row', alignItems: 'center', gap: 6,
    backgroundColor: '#E3F2FD', paddingHorizontal: 14, paddingVertical: 10,
  },
  dateSectionTitle: { flex: 1, fontSize: 13, fontWeight: '700', color: '#1A237E' },
  dateCounts: { flexDirection: 'row', gap: 8 },
  dateCount:  { fontSize: 12, fontWeight: '700' },

  attRow: {
    flexDirection: 'row', alignItems: 'center',
    paddingHorizontal: 14, paddingVertical: 9,
    borderTopWidth: 1, borderColor: '#F5F9FF', gap: 8,
  },
  attName:   { flex: 1, fontSize: 13, color: '#263238', fontWeight: '500' },
  badge:     { paddingHorizontal: 8, paddingVertical: 3, borderRadius: 20 },
  badgeText: { fontSize: 11, fontWeight: '700' },
  remarks:   { flex: 1, fontSize: 11, color: '#90A4AE' },

  summaryCard: {
    backgroundColor: '#fff', borderRadius: 12, padding: 14, marginBottom: 10,
    elevation: 2, shadowColor: '#000', shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.08, shadowRadius: 2,
  },
  summaryHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 },
  summaryName:   { fontSize: 14, fontWeight: '700', color: '#1A237E', flex: 1 },
  pctBadge:      { paddingHorizontal: 10, paddingVertical: 4, borderRadius: 20, marginLeft: 8 },
  pctText:       { fontSize: 13, fontWeight: '800' },

  summaryBars:    { flexDirection: 'row', marginBottom: 8 },
  summaryBarItem: { flex: 1, alignItems: 'center' },
  summaryBarVal:  { fontSize: 16, fontWeight: '800' },
  summaryBarLbl:  { fontSize: 10, color: '#90A4AE', marginTop: 1 },

  rateBarBg: {
    height: 6, backgroundColor: '#ECEFF1', borderRadius: 3, overflow: 'hidden',
  },
  rateBarFill: { height: '100%', borderRadius: 3 },
});
