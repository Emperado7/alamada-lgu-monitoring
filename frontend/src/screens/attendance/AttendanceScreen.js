import React, { useState, useCallback } from 'react';
import {
  View, Text, FlatList, TouchableOpacity,
  StyleSheet, Alert, ActivityIndicator, RefreshControl,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useFocusEffect } from '@react-navigation/native';
import { getTodayAttendance, bulkRecordAttendance } from '../../services/api';
import { useAuth } from '../../services/AuthContext';
import LoadingSpinner from '../../components/LoadingSpinner';
import EmptyState from '../../components/EmptyState';

const G  = '#388E3C';
const GL = '#E8F5E9';

const SM = {
  Present: { color: '#2E7D32', bg: '#E8F5E9', label: 'P' },
  Absent:  { color: '#C62828', bg: '#FFEBEE', label: 'A' },
  Late:    { color: '#E65100', bg: '#FFF3E0', label: 'L' },
  Excused: { color: '#6A1B9A', bg: '#F3E5F5', label: 'E' },
};

export default function AttendanceScreen({ navigation }) {
  const { user } = useAuth();
  const [records,    setRecords]    = useState([]);
  const [selections, setSelections] = useState({});
  const [date,       setDate]       = useState(() => new Date().toISOString().split('T')[0]);
  const [loading,    setLoading]    = useState(true);
  const [saving,     setSaving]     = useState(false);
  const [refreshing, setRefreshing] = useState(false);

  const fetchToday = async () => {
    try {
      const res = await getTodayAttendance();
      setRecords(res.data.records);
      setDate(res.data.date);
      const init = {};
      res.data.records.forEach(r => { if (r.status !== 'Not Recorded') init[r.child_id] = r.status; });
      setSelections(init);
    } catch {
      Alert.alert('Error', 'Could not load attendance.');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useFocusEffect(useCallback(() => { fetchToday(); }, []));

  const setStatus = (id, status) => setSelections(p => ({ ...p, [id]: status }));

  const handleSave = async () => {
    const payload = records.map(r => ({ child_id: r.child_id, status: selections[r.child_id] || 'Absent' }));
    if (!payload.length) return;
    setSaving(true);
    try {
      await bulkRecordAttendance(date, payload, user?.id);
      Alert.alert('Saved', `Attendance for ${date} saved.`);
      fetchToday();
    } catch (e) {
      Alert.alert('Error', e.response?.data?.error || 'Failed to save.');
    } finally { setSaving(false); }
  };

  const present = Object.values(selections).filter(v => v === 'Present').length;
  const absent  = Object.values(selections).filter(v => v === 'Absent').length;
  const total   = records.length;
  const rate    = total > 0 ? Math.round((present / total) * 100) : 0;

  const renderItem = ({ item }) => {
    const sel = selections[item.child_id];
    const GC = { Male: '#1565C0', Female: '#C2185B' };
    const GB = { Male: '#E3F2FD', Female: '#FCE4EC' };
    return (
      <View style={s.row}>
        <View style={[s.avatar, { backgroundColor: GB[item.gender] ?? '#E0E0E0' }]}>
          <Text style={[s.avatarText, { color: GC[item.gender] ?? '#607D8B' }]}>
            {item.first_name[0]}{item.last_name[0]}
          </Text>
        </View>
        <View style={s.nameCol}>
          <Text style={s.name} numberOfLines={1}>{item.last_name}, {item.first_name}</Text>
          <Text style={s.gender}>{item.gender}</Text>
        </View>
        <View style={s.btnGroup}>
          {['Present', 'Absent', 'Late', 'Excused'].map(st => {
            const m = SM[st];
            const active = sel === st;
            return (
              <TouchableOpacity
                key={st}
                style={[s.statusBtn, { backgroundColor: active ? m.color : m.bg, borderColor: m.color }]}
                onPress={() => setStatus(item.child_id, st)}
              >
                <Text style={[s.statusBtnText, { color: active ? '#fff' : m.color }]}>{m.label}</Text>
              </TouchableOpacity>
            );
          })}
        </View>
      </View>
    );
  };

  if (loading) return <LoadingSpinner message="Loading attendance..." />;

  return (
    <View style={s.root}>
      {/* Header */}
      <View style={s.header}>
        <View>
          <Text style={s.headerTitle}>Attendance Dashboard</Text>
          <Text style={s.headerSub}>Dashboard › Attendance</Text>
        </View>
        <TouchableOpacity style={s.histBtn} onPress={() => navigation.navigate('AttendanceHistory')}>
          <Ionicons name="time-outline" size={15} color="#fff" />
          <Text style={s.histBtnText}> History</Text>
        </TouchableOpacity>
      </View>

      {/* Summary cards */}
      <View style={s.statsRow}>
        <View style={[s.statCard, { backgroundColor: GL }]}>
          <Text style={[s.statVal, { color: G }]}>{present}/{total}</Text>
          <Text style={s.statLbl}>Today</Text>
          <Text style={[s.statRate, { color: G }]}>{rate}% Present</Text>
        </View>
        <View style={[s.statCard, { backgroundColor: '#E3F2FD' }]}>
          <Text style={[s.statVal, { color: '#1565C0' }]}>{present}</Text>
          <Text style={s.statLbl}>Present</Text>
        </View>
        <View style={[s.statCard, { backgroundColor: '#FFEBEE' }]}>
          <Text style={[s.statVal, { color: '#C62828' }]}>{absent}</Text>
          <Text style={s.statLbl}>Absent</Text>
        </View>
        <View style={[s.statCard, { backgroundColor: '#FFF3E0' }]}>
          <Text style={[s.statVal, { color: '#E65100' }]}>{rate}%</Text>
          <Text style={s.statLbl}>Rate</Text>
        </View>
      </View>

      {/* Date + mark all */}
      <View style={s.toolbar}>
        <View style={s.datePill}>
          <Ionicons name="calendar-outline" size={13} color={G} />
          <Text style={s.dateText}> {date}</Text>
        </View>
        <TouchableOpacity
          style={s.markAllBtn}
          onPress={() => { const all = {}; records.forEach(r => { all[r.child_id] = 'Present'; }); setSelections(all); }}
        >
          <Ionicons name="checkmark-done" size={14} color={G} />
          <Text style={s.markAllText}> All Present</Text>
        </TouchableOpacity>
      </View>

      <Text style={s.legend}>Tap P / A / L / E to mark each student</Text>

      <FlatList
        data={records}
        keyExtractor={i => String(i.child_id)}
        renderItem={renderItem}
        contentContainerStyle={{ padding: 12, paddingBottom: 100, flexGrow: 1 }}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => { setRefreshing(true); fetchToday(); }} colors={[G]} />}
        ListEmptyComponent={<EmptyState icon="people-outline" title="No active students" subtitle="Enroll students first." />}
      />

      {records.length > 0 && (
        <TouchableOpacity style={[s.saveBtn, saving && { opacity: 0.7 }]} onPress={handleSave} disabled={saving}>
          {saving
            ? <ActivityIndicator color="#fff" />
            : <><Ionicons name="save-outline" size={18} color="#fff" /><Text style={s.saveBtnText}> Save Attendance</Text></>
          }
        </TouchableOpacity>
      )}
    </View>
  );
}

const s = StyleSheet.create({
  root:   { flex: 1, backgroundColor: '#F5F9FF' },
  header: { backgroundColor: '#fff', paddingTop: 50, paddingBottom: 14, paddingHorizontal: 16, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-end', borderBottomWidth: 1, borderBottomColor: '#E8F5E9', elevation: 2 },
  headerTitle: { fontSize: 20, fontWeight: '800', color: '#1A237E' },
  headerSub:   { fontSize: 11, color: '#90A4AE', marginTop: 2 },
  histBtn:     { flexDirection: 'row', alignItems: 'center', backgroundColor: G, borderRadius: 10, paddingHorizontal: 12, paddingVertical: 8 },
  histBtnText: { color: '#fff', fontSize: 13, fontWeight: '700' },
  statsRow:    { flexDirection: 'row', padding: 12, paddingBottom: 0 },
  statCard:    { flex: 1, borderRadius: 12, padding: 10, alignItems: 'center', marginHorizontal: 3 },
  statVal:     { fontSize: 20, fontWeight: '900' },
  statLbl:     { fontSize: 10, color: '#546E7A', marginTop: 2, textTransform: 'uppercase' },
  statRate:    { fontSize: 10, fontWeight: '700', marginTop: 2 },
  toolbar:     { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: 14, paddingVertical: 10 },
  datePill:    { flexDirection: 'row', alignItems: 'center', backgroundColor: '#E8F5E9', borderRadius: 20, paddingHorizontal: 10, paddingVertical: 5 },
  dateText:    { fontSize: 12, color: G, fontWeight: '600' },
  markAllBtn:  { flexDirection: 'row', alignItems: 'center', backgroundColor: '#E8F5E9', borderRadius: 20, paddingHorizontal: 12, paddingVertical: 6 },
  markAllText: { fontSize: 12, color: G, fontWeight: '700' },
  legend:      { fontSize: 11, color: '#90A4AE', textAlign: 'center', marginBottom: 4 },
  row:         { flexDirection: 'row', alignItems: 'center', backgroundColor: '#fff', borderRadius: 12, padding: 10, marginBottom: 8, elevation: 1 },
  avatar:      { width: 40, height: 40, borderRadius: 20, alignItems: 'center', justifyContent: 'center', marginRight: 10 },
  avatarText:  { fontSize: 14, fontWeight: '800' },
  nameCol:     { flex: 1, marginRight: 8 },
  name:        { fontSize: 13, fontWeight: '700', color: '#1A237E' },
  gender:      { fontSize: 11, color: '#90A4AE', marginTop: 1 },
  btnGroup:    { flexDirection: 'row' },
  statusBtn:   { width: 30, height: 30, borderRadius: 8, alignItems: 'center', justifyContent: 'center', marginLeft: 4, borderWidth: 1 },
  statusBtnText:{ fontSize: 11, fontWeight: '800' },
  saveBtn:     { position: 'absolute', bottom: 20, left: 20, right: 20, backgroundColor: G, borderRadius: 14, height: 54, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', elevation: 6 },
  saveBtnText: { color: '#fff', fontSize: 16, fontWeight: '700' },
});
