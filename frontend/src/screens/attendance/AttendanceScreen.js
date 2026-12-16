import React, { useState, useCallback } from 'react';
import {
  View, Text, FlatList, TouchableOpacity,
  StyleSheet, Alert, ActivityIndicator, RefreshControl,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useFocusEffect } from '@react-navigation/native';

import { getTodayAttendance, bulkRecordAttendance } from '../../services/api';
import { useAuth }     from '../../services/AuthContext';
import Header          from '../../components/Header';
import LoadingSpinner  from '../../components/LoadingSpinner';
import EmptyState      from '../../components/EmptyState';

const STATUS_OPTIONS = ['Present', 'Absent', 'Late', 'Excused'];
const STATUS_META = {
  Present: { color: '#2E7D32', bg: '#E8F5E9', icon: 'checkmark-circle' },
  Absent:  { color: '#C62828', bg: '#FFEBEE', icon: 'close-circle'     },
  Late:    { color: '#E65100', bg: '#FFF3E0', icon: 'time'              },
  Excused: { color: '#6A1B9A', bg: '#F3E5F5', icon: 'shield-checkmark' },
};
const GENDER_COLOR = { Male: '#0288D1', Female: '#C2185B' };

export default function AttendanceScreen({ navigation }) {
  const { user }                    = useAuth();
  const [records,    setRecords]    = useState([]);   // { child_id, first_name, last_name, gender, status, attendance_id }
  const [selections, setSelections] = useState({});   // { child_id: 'Present'|'Absent'|... }
  const [date,       setDate]       = useState(() => new Date().toISOString().split('T')[0]);
  const [loading,    setLoading]    = useState(true);
  const [saving,     setSaving]     = useState(false);
  const [refreshing, setRefreshing] = useState(false);

  const fetchToday = async () => {
    try {
      const res = await getTodayAttendance();
      setRecords(res.data.records);
      setDate(res.data.date);

      // Pre-fill selections from already-saved records
      const init = {};
      res.data.records.forEach(r => {
        if (r.status !== 'Not Recorded') init[r.child_id] = r.status;
      });
      setSelections(init);
    } catch (err) {
      Alert.alert('Error', 'Could not load today\'s attendance.');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useFocusEffect(useCallback(() => { fetchToday(); }, []));

  const setStatus = (childId, status) => {
    setSelections(prev => ({ ...prev, [childId]: status }));
  };

  // Mark all active children as Present
  const markAllPresent = () => {
    const all = {};
    records.forEach(r => { all[r.child_id] = 'Present'; });
    setSelections(all);
  };

  const handleSave = async () => {
    const payload = records.map(r => ({
      child_id: r.child_id,
      status:   selections[r.child_id] || 'Absent',
    }));

    if (payload.length === 0) {
      Alert.alert('No Students', 'There are no active students to record attendance for.');
      return;
    }

    setSaving(true);
    try {
      await bulkRecordAttendance(date, payload, user?.id);
      Alert.alert('Saved', `Attendance for ${date} has been saved.`);
      fetchToday();
    } catch (err) {
      Alert.alert('Error', err.response?.data?.error || 'Failed to save attendance.');
    } finally {
      setSaving(false);
    }
  };

  // Summary counts
  const counts = STATUS_OPTIONS.reduce((acc, s) => {
    acc[s] = Object.values(selections).filter(v => v === s).length;
    return acc;
  }, {});
  const unrecorded = records.length - Object.keys(selections).length;

  const renderItem = ({ item }) => {
    const sel = selections[item.child_id];

    return (
      <View style={styles.row}>
        {/* Avatar */}
        <View style={[styles.avatar, { backgroundColor: GENDER_COLOR[item.gender] ?? '#90A4AE' }]}>
          <Text style={styles.avatarText}>{item.first_name[0]}{item.last_name[0]}</Text>
        </View>

        {/* Name */}
        <View style={styles.nameCol}>
          <Text style={styles.name} numberOfLines={1}>{item.last_name}, {item.first_name}</Text>
          <Text style={styles.gender}>{item.gender}</Text>
        </View>

        {/* Status buttons */}
        <View style={styles.btnGroup}>
          {STATUS_OPTIONS.map(s => {
            const meta    = STATUS_META[s];
            const active  = sel === s;
            return (
              <TouchableOpacity
                key={s}
                style={[styles.statusBtn, active && { backgroundColor: meta.color }]}
                onPress={() => setStatus(item.child_id, s)}
              >
                <Ionicons
                  name={meta.icon}
                  size={14}
                  color={active ? '#fff' : meta.color}
                />
                <Text style={[styles.statusBtnText, { color: active ? '#fff' : meta.color }]}>
                  {s[0]}
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>
      </View>
    );
  };

  if (loading) return <LoadingSpinner message="Loading attendance…" />;

  return (
    <View style={styles.root}>
      <Header
        title="Mark Attendance"
        subtitle={date}
        rightIcon="time-outline"
        onRightPress={() => navigation.navigate('AttendanceHistory')}
      />

      {/* Summary strip */}
      <View style={styles.summaryStrip}>
        {STATUS_OPTIONS.map(s => {
          const meta = STATUS_META[s];
          return (
            <View key={s} style={[styles.summaryItem, { backgroundColor: meta.bg }]}>
              <Text style={[styles.summaryCount, { color: meta.color }]}>{counts[s] || 0}</Text>
              <Text style={[styles.summaryLabel, { color: meta.color }]}>{s}</Text>
            </View>
          );
        })}
        <View style={styles.summaryItem}>
          <Text style={[styles.summaryCount, { color: '#90A4AE' }]}>{unrecorded}</Text>
          <Text style={[styles.summaryLabel, { color: '#90A4AE' }]}>Blank</Text>
        </View>
      </View>

      {/* Legend */}
      <View style={styles.legendRow}>
        <Text style={styles.legendText}>P = Present · A = Absent · L = Late · E = Excused</Text>
        <TouchableOpacity onPress={markAllPresent} style={styles.allPresentBtn}>
          <Ionicons name="checkmark-done" size={14} color="#2E7D32" />
          <Text style={styles.allPresentText}>All Present</Text>
        </TouchableOpacity>
      </View>

      <FlatList
        data={records}
        keyExtractor={i => String(i.child_id)}
        renderItem={renderItem}
        contentContainerStyle={{ padding: 12, paddingBottom: 100, flexGrow: 1 }}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => { setRefreshing(true); fetchToday(); }} colors={['#1565C0']} />}
        ListEmptyComponent={
          <EmptyState
            icon="people-outline"
            title="No active students"
            subtitle="Enroll students first to mark attendance."
          />
        }
      />

      {/* Save FAB */}
      {records.length > 0 && (
        <TouchableOpacity
          style={[styles.saveFab, saving && { opacity: 0.7 }]}
          onPress={handleSave}
          disabled={saving}
        >
          {saving
            ? <ActivityIndicator color="#fff" />
            : <>
                <Ionicons name="save-outline" size={20} color="#fff" />
                <Text style={styles.saveFabText}>Save Attendance</Text>
              </>
          }
        </TouchableOpacity>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: '#F5F9FF' },

  summaryStrip: {
    flexDirection: 'row',
    backgroundColor: '#fff',
    paddingVertical: 10,
    paddingHorizontal: 8,
    borderBottomWidth: 1,
    borderColor: '#E3F2FD',
  },
  summaryItem:  { flex: 1, alignItems: 'center', marginHorizontal: 2, borderRadius: 8, paddingVertical: 6 },
  summaryCount: { fontSize: 18, fontWeight: '800' },
  summaryLabel: { fontSize: 10, fontWeight: '600', marginTop: 1 },

  legendRow: {
    flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center',
    paddingHorizontal: 14, paddingVertical: 8,
    backgroundColor: '#F5F9FF', borderBottomWidth: 1, borderColor: '#E3F2FD',
  },
  legendText:    { fontSize: 11, color: '#78909C' },
  allPresentBtn: { flexDirection: 'row', alignItems: 'center', gap: 4, padding: 4 },
  allPresentText:{ fontSize: 12, color: '#2E7D32', fontWeight: '700' },

  row: {
    flexDirection: 'row', alignItems: 'center',
    backgroundColor: '#fff', borderRadius: 12, padding: 10, marginBottom: 8,
    elevation: 1, shadowColor: '#000', shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.07, shadowRadius: 1,
  },
  avatar: {
    width: 40, height: 40, borderRadius: 20,
    alignItems: 'center', justifyContent: 'center', marginRight: 10,
  },
  avatarText: { color: '#fff', fontSize: 14, fontWeight: '700' },
  nameCol:    { flex: 1, marginRight: 8 },
  name:       { fontSize: 13, fontWeight: '700', color: '#1A237E' },
  gender:     { fontSize: 11, color: '#90A4AE', marginTop: 1 },

  btnGroup: { flexDirection: 'row', gap: 4 },
  statusBtn: {
    width: 32, height: 32, borderRadius: 8,
    alignItems: 'center', justifyContent: 'center',
    backgroundColor: '#F5F9FF', borderWidth: 1, borderColor: '#E3F2FD',
  },
  statusBtnText: { fontSize: 9, fontWeight: '700', marginTop: 1 },

  saveFab: {
    position: 'absolute', bottom: 20, left: 20, right: 20,
    backgroundColor: '#1565C0', borderRadius: 14, height: 54,
    flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 10,
    elevation: 6, shadowColor: '#1565C0', shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.35, shadowRadius: 6,
  },
  saveFabText: { color: '#fff', fontSize: 16, fontWeight: '700' },
});
