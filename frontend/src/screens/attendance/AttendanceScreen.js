import React, { useState, useCallback } from 'react';
import {
  View, Text, TouchableOpacity, StyleSheet,
  Alert, ActivityIndicator, RefreshControl, ScrollView, TextInput,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useFocusEffect } from '@react-navigation/native';

import { getTodayAttendance, bulkRecordAttendance } from '../../services/api';
import { useAuth }    from '../../services/AuthContext';
import LoadingSpinner from '../../components/LoadingSpinner';

const GREEN      = '#388E3C';
const GREEN_LITE = '#E8F5E9';

const STATUS_META = {
  Present:      { color: '#2E7D32', bg: '#E8F5E9' },
  Absent:       { color: '#C62828', bg: '#FFEBEE' },
  Late:         { color: '#E65100', bg: '#FFF3E0' },
  Excused:      { color: '#6A1B9A', bg: '#F3E5F5' },
  'Not Recorded':{ color: '#90A4AE', bg: '#F5F5F5' },
};

const GENDER_COLOR = { Male: '#1565C0', Female: '#C2185B' };
const GENDER_BG    = { Male: '#E3F2FD', Female: '#FCE4EC' };

export default function AttendanceScreen({ navigation }) {
  const { user } = useAuth();

  const [records,    setRecords]    = useState([]);
  const [selections, setSelections] = useState({});
  const [date,       setDate]       = useState(() => new Date().toISOString().split('T')[0]);
  const [search,     setSearch]     = useState('');
  const [loading,    setLoading]    = useState(true);
  const [saving,     setSaving]     = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [showFilters,setShowFilters]= useState(false);

  const CURRENT_YEAR = new Date().getFullYear();
  const syLabel = `${CURRENT_YEAR} - ${CURRENT_YEAR + 1}`;

  // Format date for display: Nov 12, 2026
  const formatDate = d => {
    const dt = new Date(d + 'T00:00:00');
    return dt.toLocaleDateString('en-US', { month: 'short', day: '2-digit', year: 'numeric' });
  };

  const fetchToday = async () => {
    try {
      const res = await getTodayAttendance();
      setRecords(res.data.records);
      setDate(res.data.date);
      const init = {};
      res.data.records.forEach(r => {
        if (r.status !== 'Not Recorded') init[r.child_id] = r.status;
      });
      setSelections(init);
    } catch {
      Alert.alert('Error', 'Could not load today\'s attendance.');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useFocusEffect(useCallback(() => { fetchToday(); }, []));

  const setStatus = (childId, status) =>
    setSelections(prev => ({ ...prev, [childId]: status }));

  const handleSave = async () => {
    const payload = records.map(r => ({
      child_id: r.child_id,
      status:   selections[r.child_id] || 'Absent',
    }));
    if (!payload.length) { Alert.alert('No Students', 'No active students.'); return; }

    setSaving(true);
    try {
      await bulkRecordAttendance(date, payload, user?.id);
      Alert.alert('Saved', `Attendance for ${date} saved.`);
      fetchToday();
    } catch (err) {
      Alert.alert('Error', err.response?.data?.error || 'Failed to save.');
    } finally {
      setSaving(false);
    }
  };

  if (loading) return <LoadingSpinner message="Loading attendance..." />;

  // Stats
  const total      = records.length;
  const present    = Object.values(selections).filter(v => v === 'Present').length;
  const absent     = Object.values(selections).filter(v => v === 'Absent').length;
  const recorded   = Object.keys(selections).length;
  const rate       = recorded > 0 ? Math.round((present / total) * 100) : 0;

  // Filtered list
  const filtered = records.filter(r =>
    !search ||
    `${r.first_name} ${r.last_name}`.toLowerCase().includes(search.toLowerCase())
  );

  // Format time for display (mocked as "Time In" since API doesn't have it)
  const timeIn = '—';

  return (
    <View style={styles.root}>
      {/* Page header */}
      <View style={styles.header}>
        <View>
          <Text style={styles.headerTitle}>Attendance Dashboard</Text>
          <Text style={styles.headerBreadcrumb}>Dashboard › Attendance</Text>
        </View>
        <TouchableOpacity
          style={styles.historyBtn}
          onPress={() => navigation.navigate('AttendanceHistory')}
        >
          <Ionicons name="time-outline" size={15} color="#fff" />
          <Text style={styles.historyBtnText}>History</Text>
        </TouchableOpacity>
      </View>

      <ScrollView
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => { setRefreshing(true); fetchToday(); }} colors={[GREEN]} />}
      >
        {/* Stat cards */}
        <View style={styles.statsRow}>
          {/* Today's Attendance */}
          <View style={styles.statCard}>
            <View style={[styles.statIcon, { backgroundColor: GREEN_LITE }]}>
              <Ionicons name="calendar-outline" size={22} color={GREEN} />
            </View>
            <Text style={styles.statLabel}>TODAY'S ATTENDANCE</Text>
            <Text style={[styles.statValue, { color: GREEN }]}>{present} / {total}</Text>
            <Text style={styles.statSub}>{rate}% Present</Text>
            <View style={styles.statLink}><Text style={styles.statLinkText}>View Details</Text><Ionicons name="arrow-forward" size={11} color={GREEN} /></View>
          </View>

          {/* Present Today */}
          <View style={styles.statCard}>
            <View style={[styles.statIcon, { backgroundColor: '#E3F2FD' }]}>
              <Ionicons name="people-outline" size={22} color="#1565C0" />
            </View>
            <Text style={styles.statLabel}>PRESENT TODAY</Text>
            <Text style={[styles.statValue, { color: '#1565C0' }]}>{present}</Text>
            <View style={styles.statLink}><Text style={styles.statLinkText}>View Details</Text><Ionicons name="arrow-forward" size={11} color={GREEN} /></View>
          </View>
        </View>

        <View style={styles.statsRow}>
          {/* Absent Today */}
          <View style={styles.statCard}>
            <View style={[styles.statIcon, { backgroundColor: '#FFEBEE' }]}>
              <Ionicons name="person-remove-outline" size={22} color="#C62828" />
            </View>
            <Text style={styles.statLabel}>ABSENT TODAY</Text>
            <Text style={[styles.statValue, { color: '#C62828' }]}>{absent}</Text>
            <View style={styles.statLink}><Text style={styles.statLinkText}>View Details</Text><Ionicons name="arrow-forward" size={11} color={GREEN} /></View>
          </View>

          {/* Attendance Rate */}
          <View style={styles.statCard}>
            <View style={[styles.statIcon, { backgroundColor: '#FFF3E0' }]}>
              <Ionicons name="stats-chart-outline" size={22} color="#E65100" />
            </View>
            <Text style={styles.statLabel}>ATTENDANCE RATE</Text>
            <Text style={[styles.statValue, { color: '#E65100', fontSize: 24 }]}>{rate}%</Text>
            <Text style={styles.statSub}>This Month</Text>
            <View style={styles.statLink}><Text style={styles.statLinkText}>View Details</Text><Ionicons name="arrow-forward" size={11} color={GREEN} /></View>
          </View>
        </View>

        {/* Filter toolbar */}
        <View style={styles.filterToolbar}>
          {/* School Year chip */}
          <View style={styles.filterChip}>
            <Text style={styles.filterChipLabel}>School Year</Text>
            <View style={styles.filterChipValue}>
              <Text style={styles.filterChipValueText}>{syLabel}</Text>
              <Ionicons name="chevron-down" size={12} color="#546E7A" />
            </View>
          </View>

          {/* Date chip */}
          <View style={styles.filterChip}>
            <Text style={styles.filterChipLabel}>Date</Text>
            <View style={styles.filterChipValue}>
              <Ionicons name="calendar-outline" size={12} color={GREEN} />
              <Text style={styles.filterChipValueText}>{formatDate(date)}</Text>
              <Ionicons name="chevron-down" size={12} color="#546E7A" />
            </View>
          </View>
        </View>

        {/* Search + actions row */}
        <View style={styles.searchRow}>
          <View style={styles.searchWrap}>
            <Ionicons name="search-outline" size={16} color="#90A4AE" />
            <TextInput
              style={styles.searchInput}
              placeholder="Search child..."
              placeholderTextColor="#B0BEC5"
              value={search}
              onChangeText={setSearch}
            />
            {search ? <TouchableOpacity onPress={() => setSearch('')}><Ionicons name="close-circle" size={16} color="#B0BEC5" /></TouchableOpacity> : null}
          </View>
          <TouchableOpacity
            style={[styles.filterBtn, showFilters && styles.filterBtnActive]}
            onPress={() => setShowFilters(f => !f)}
          >
            <Ionicons name="filter-outline" size={15} color={showFilters ? '#fff' : GREEN} />
            <Text style={[styles.filterBtnText, showFilters && { color: '#fff' }]}>Filters</Text>
          </TouchableOpacity>
        </View>

        {/* Quick mark all present */}
        {showFilters && (
          <View style={styles.quickPanel}>
            <TouchableOpacity
              style={styles.markAllBtn}
              onPress={() => {
                const all = {};
                records.forEach(r => { all[r.child_id] = 'Present'; });
                setSelections(all);
              }}
            >
              <Ionicons name="checkmark-done" size={16} color="#fff" />
              <Text style={styles.markAllText}>Mark All Present</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.markAllBtn, { backgroundColor: '#C62828' }]}
              onPress={() => {
                const all = {};
                records.forEach(r => { all[r.child_id] = 'Absent'; });
                setSelections(all);
              }}
            >
              <Ionicons name="close-circle-outline" size={16} color="#fff" />
              <Text style={styles.markAllText}>Mark All Absent</Text>
            </TouchableOpacity>
          </View>
        )}

        {/* Table */}
        <View style={styles.tableWrap}>
          <ScrollView horizontal showsHorizontalScrollIndicator={false}>
            <View>
              {/* Header */}
              <View style={styles.tableHeader}>
                <Text style={[styles.headCell, { width: 60 }]}>ID</Text>
                <Text style={[styles.headCell, { width: 36 }]}>Photo</Text>
                <Text style={[styles.headCell, { width: 130 }]}>Child Name</Text>
                <Text style={[styles.headCell, { width: 110 }]}>Diagnosis</Text>
                <Text style={[styles.headCell, { width: 80 }]}>Time In</Text>
                <Text style={[styles.headCell, { width: 90 }]}>Status</Text>
                <Text style={[styles.headCell, { width: 110 }]}>Actions</Text>
              </View>

              {/* Rows */}
              {filtered.length === 0 ? (
                <View style={{ padding: 32, alignItems: 'center' }}>
                  <Ionicons name="people-outline" size={40} color="#B0BEC5" />
                  <Text style={{ color: '#90A4AE', fontSize: 14, marginTop: 8 }}>No students found.</Text>
                </View>
              ) : (
                filtered.map((item, index) => {
                  const chId   = `CH-${String(item.child_id).padStart(3, '0')}`;
                  const sel    = selections[item.child_id] ?? 'Not Recorded';
                  const meta   = STATUS_META[sel] ?? STATUS_META['Not Recorded'];

                  return (
                    <View key={item.child_id} style={[styles.tableRow, index % 2 === 0 && styles.tableRowAlt]}>

                      {/* ID */}
                      <Text style={[styles.cell, { width: 60, color: GREEN, fontWeight: '700' }]}>{chId}</Text>

                      {/* Avatar */}
                      <View style={{ width: 36, alignItems: 'center', justifyContent: 'center' }}>
                        <View style={[styles.avatar, { backgroundColor: GENDER_BG[item.gender] ?? '#F5F5F5' }]}>
                          <Text style={[styles.avatarText, { color: GENDER_COLOR[item.gender] ?? '#607D8B' }]}>
                            {item.first_name[0]}{item.last_name[0]}
                          </Text>
                        </View>
                      </View>

                      {/* Name */}
                      <View style={{ width: 130, paddingHorizontal: 4, justifyContent: 'center' }}>
                        <Text style={styles.nameText} numberOfLines={1}>
                          {item.first_name} {item.last_name}
                        </Text>
                        <Text style={styles.nameNote} numberOfLines={1}>
                          {item.gender}
                        </Text>
                      </View>

                      {/* Diagnosis (notes placeholder) */}
                      <Text style={[styles.cell, { width: 110, color: GREEN, fontSize: 11 }]} numberOfLines={2}>
                        —
                      </Text>

                      {/* Time In */}
                      <Text style={[styles.cell, { width: 80 }]}>—</Text>

                      {/* Status badge — tappable to cycle */}
                      <TouchableOpacity
                        style={{ width: 90, alignItems: 'center', justifyContent: 'center' }}
                        onPress={() => {
                          const opts = ['Present', 'Absent', 'Late', 'Excused'];
                          const cur  = opts.indexOf(sel);
                          const next = opts[(cur + 1) % opts.length];
                          setStatus(item.child_id, next);
                        }}
                      >
                        <View style={[styles.statusBadge, { backgroundColor: meta.bg }]}>
                          <Text style={[styles.statusText, { color: meta.color }]}>{sel === 'Not Recorded' ? 'Tap to Set' : sel}</Text>
                        </View>
                      </TouchableOpacity>

                      {/* Actions */}
                      <View style={{ width: 110, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 2 }}>
                        {['Present', 'Absent', 'Late'].map(s => (
                          <TouchableOpacity
                            key={s}
                            style={[
                              styles.actionStatusBtn,
                              sel === s && { backgroundColor: STATUS_META[s].color },
                            ]}
                            onPress={() => setStatus(item.child_id, s)}
                          >
                            <Ionicons
                              name={s === 'Present' ? 'eye-outline' : s === 'Absent' ? 'create-outline' : 'trash-outline'}
                              size={14}
                              color={sel === s ? '#fff' : STATUS_META[s].color}
                            />
                          </TouchableOpacity>
                        ))}
                      </View>
                    </View>
                  );
                })
              )}
            </View>
          </ScrollView>
        </View>

        <View style={{ height: 90 }} />
      </ScrollView>

      {/* Save button */}
      {records.length > 0 && (
        <TouchableOpacity
          style={[styles.saveBtn, saving && { opacity: 0.7 }]}
          onPress={handleSave}
          disabled={saving}
        >
          {saving
            ? <ActivityIndicator color="#fff" />
            : <>
                <Ionicons name="save-outline" size={18} color="#fff" />
                <Text style={styles.saveBtnText}>Save Attendance</Text>
              </>
          }
        </TouchableOpacity>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: '#F5F9FF' },

  /* Header */
  header: {
    backgroundColor: '#fff', paddingTop: 52, paddingBottom: 14,
    paddingHorizontal: 16, flexDirection: 'row',
    justifyContent: 'space-between', alignItems: 'flex-end',
    borderBottomWidth: 1, borderBottomColor: '#E8F5E9', elevation: 2,
  },
  headerTitle:      { fontSize: 22, fontWeight: '800', color: '#1A237E' },
  headerBreadcrumb: { fontSize: 11, color: '#90A4AE', marginTop: 2 },
  historyBtn: {
    flexDirection: 'row', alignItems: 'center', gap: 5,
    backgroundColor: GREEN, borderRadius: 10,
    paddingHorizontal: 14, paddingVertical: 9, elevation: 2,
  },
  historyBtnText: { color: '#fff', fontSize: 13, fontWeight: '700' },

  /* Stats */
  statsRow: { flexDirection: 'row', paddingHorizontal: 12, paddingTop: 12, gap: 10 },
  statCard: {
    flex: 1, backgroundColor: '#fff', borderRadius: 14, padding: 14, elevation: 2,
    shadowColor: '#000', shadowOffset: { width: 0, height: 1 }, shadowOpacity: 0.07, shadowRadius: 3,
  },
  statIcon:     { width: 42, height: 42, borderRadius: 10, alignItems: 'center', justifyContent: 'center', marginBottom: 8 },
  statLabel:    { fontSize: 10, fontWeight: '700', color: '#90A4AE', textTransform: 'uppercase', letterSpacing: 0.5 },
  statValue:    { fontSize: 30, fontWeight: '900', marginTop: 2 },
  statSub:      { fontSize: 11, color: '#90A4AE', marginTop: 1 },
  statLink:     { flexDirection: 'row', alignItems: 'center', gap: 3, marginTop: 8 },
  statLinkText: { fontSize: 11, color: GREEN, fontWeight: '600' },

  /* Filter toolbar */
  filterToolbar: {
    flexDirection: 'row', paddingHorizontal: 12, paddingTop: 14, gap: 10,
  },
  filterChip: {
    flex: 1, backgroundColor: '#fff', borderRadius: 10, borderWidth: 1,
    borderColor: '#E0E0E0', paddingHorizontal: 10, paddingVertical: 8,
  },
  filterChipLabel:     { fontSize: 10, color: '#90A4AE', fontWeight: '600', textTransform: 'uppercase', marginBottom: 2 },
  filterChipValue:     { flexDirection: 'row', alignItems: 'center', gap: 4 },
  filterChipValueText: { fontSize: 12, color: '#263238', fontWeight: '600', flex: 1 },

  /* Search row */
  searchRow: {
    flexDirection: 'row', alignItems: 'center',
    paddingHorizontal: 12, paddingTop: 10, paddingBottom: 8, gap: 8,
  },
  searchWrap: {
    flex: 1, flexDirection: 'row', alignItems: 'center', gap: 6,
    backgroundColor: '#fff', borderRadius: 10, borderWidth: 1,
    borderColor: '#E0E0E0', paddingHorizontal: 10, height: 40,
  },
  searchInput:   { flex: 1, fontSize: 13, color: '#263238' },
  filterBtn:     { flexDirection: 'row', alignItems: 'center', gap: 4, backgroundColor: '#E8F5E9', borderRadius: 10, borderWidth: 1, borderColor: GREEN, paddingHorizontal: 10, height: 40 },
  filterBtnActive:{ backgroundColor: GREEN },
  filterBtnText: { fontSize: 12, color: GREEN, fontWeight: '600' },

  /* Quick panel */
  quickPanel: { flexDirection: 'row', gap: 10, paddingHorizontal: 12, paddingBottom: 8 },
  markAllBtn: {
    flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center',
    gap: 6, backgroundColor: GREEN, borderRadius: 10, paddingVertical: 10,
  },
  markAllText: { color: '#fff', fontWeight: '700', fontSize: 13 },

  /* Table */
  tableWrap: {
    marginHorizontal: 12, backgroundColor: '#fff', borderRadius: 14,
    overflow: 'hidden', elevation: 2,
    shadowColor: '#000', shadowOffset: { width: 0, height: 1 }, shadowOpacity: 0.07, shadowRadius: 3,
  },
  tableHeader: {
    flexDirection: 'row', backgroundColor: '#fff',
    borderBottomWidth: 2, borderBottomColor: '#E8F5E9',
    paddingVertical: 11, paddingHorizontal: 4,
  },
  headCell: { fontSize: 11, fontWeight: '800', color: '#546E7A', textTransform: 'uppercase', letterSpacing: 0.3, paddingHorizontal: 4 },

  tableRow:    { flexDirection: 'row', paddingVertical: 10, paddingHorizontal: 4, alignItems: 'center', borderTopWidth: 1, borderColor: '#F5F9FF' },
  tableRowAlt: { backgroundColor: '#FAFAFA' },
  cell:        { fontSize: 12, color: '#263238', paddingHorizontal: 4 },

  avatar:     { width: 30, height: 30, borderRadius: 15, alignItems: 'center', justifyContent: 'center' },
  avatarText: { fontSize: 11, fontWeight: '800' },
  nameText:   { fontSize: 12, color: '#1A237E', fontWeight: '700', paddingHorizontal: 4 },
  nameNote:   { fontSize: 10, color: '#90A4AE', paddingHorizontal: 4, marginTop: 1 },

  statusBadge: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: 20 },
  statusText:  { fontSize: 11, fontWeight: '700' },

  actionStatusBtn: {
    width: 28, height: 28, borderRadius: 14,
    alignItems: 'center', justifyContent: 'center',
    backgroundColor: '#F5F5F5', borderWidth: 1, borderColor: '#E0E0E0',
  },

  /* Save button */
  saveBtn: {
    position: 'absolute', bottom: 20, left: 20, right: 20,
    backgroundColor: GREEN, borderRadius: 14, height: 54,
    flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 10,
    elevation: 6, shadowColor: GREEN, shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.35, shadowRadius: 6,
  },
  saveBtnText: { color: '#fff', fontSize: 16, fontWeight: '700' },
});
