import React, { useState, useCallback } from 'react';
import {
  View, Text, FlatList, StyleSheet,
  RefreshControl, TouchableOpacity,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useFocusEffect } from '@react-navigation/native';
import { useAuth }                from '../services/AuthContext';
import { getParentAttendance }    from '../services/api';
import LoadingSpinner             from '../components/LoadingSpinner';
import EmptyState                 from '../components/EmptyState';

const STATUS_COLORS = {
  Present: { bg: '#E8F5E9', text: '#2E7D32' },
  Absent:  { bg: '#FFEBEE', text: '#C62828' },
  Late:    { bg: '#FFF3E0', text: '#E65100' },
  Excused: { bg: '#E3F2FD', text: '#1565C0' },
  default: { bg: '#F5F5F5', text: '#607D8B' },
};

export default function ParentAttendanceScreen() {
  const { user }             = useAuth();
  const [records, setRecords] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [year, setYear]      = useState(new Date().getFullYear());

  const fetchData = async () => {
    try {
      const res = await getParentAttendance(user.id, { year });
      setRecords(res.data);
    } catch (err) {
      console.warn(err.message);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useFocusEffect(useCallback(() => { fetchData(); }, [year]));

  if (loading) return <LoadingSpinner message="Loading attendance..." />;

  const renderItem = ({ item }) => {
    const colors = STATUS_COLORS[item.status] || STATUS_COLORS.default;
    return (
      <View style={styles.item}>
        <View style={styles.dateCol}>
          <Text style={styles.dateDay}>{new Date(item.date).toLocaleDateString('en-PH', { day: '2-digit' })}</Text>
          <Text style={styles.dateMon}>{new Date(item.date).toLocaleDateString('en-PH', { month: 'short' })}</Text>
        </View>
        <View style={styles.detail}>
          <Text style={styles.dateText}>{new Date(item.date).toLocaleDateString('en-PH', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}</Text>
          {item.remarks ? <Text style={styles.remarks}>{item.remarks}</Text> : null}
        </View>
        <View style={[styles.badge, { backgroundColor: colors.bg }]}>
          <Text style={[styles.badgeText, { color: colors.text }]}>{item.status}</Text>
        </View>
      </View>
    );
  };

  return (
    <View style={styles.root}>
      {/* Header */}
      <View style={styles.header}>
        <Text style={styles.title}>Attendance History</Text>
        <View style={styles.yearPicker}>
          <TouchableOpacity onPress={() => setYear(y => y - 1)} style={styles.yearBtn}>
            <Ionicons name="chevron-back" size={18} color="#fff" />
          </TouchableOpacity>
          <Text style={styles.yearText}>{year}</Text>
          <TouchableOpacity onPress={() => setYear(y => y + 1)} style={styles.yearBtn}>
            <Ionicons name="chevron-forward" size={18} color="#fff" />
          </TouchableOpacity>
        </View>
      </View>

      <FlatList
        data={records}
        keyExtractor={item => String(item.id)}
        renderItem={renderItem}
        contentContainerStyle={records.length === 0 ? styles.empty : styles.list}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => { setRefreshing(true); fetchData(); }} colors={['#1565C0']} />}
        ListEmptyComponent={<EmptyState icon="calendar-outline" message="No attendance records found for this year." />}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: '#F5F9FF' },
  header: {
    backgroundColor: '#1565C0', paddingTop: 52, paddingBottom: 20,
    paddingHorizontal: 20, flexDirection: 'row',
    justifyContent: 'space-between', alignItems: 'center',
  },
  title:      { color: '#fff', fontSize: 20, fontWeight: '700' },
  yearPicker: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  yearBtn:    { padding: 4 },
  yearText:   { color: '#fff', fontSize: 16, fontWeight: '700', minWidth: 48, textAlign: 'center' },

  list:  { padding: 16 },
  empty: { flex: 1, padding: 16 },

  item: {
    backgroundColor: '#fff', borderRadius: 12, padding: 14,
    flexDirection: 'row', alignItems: 'center', marginBottom: 10,
    elevation: 1, shadowColor: '#000', shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.07, shadowRadius: 2,
  },
  dateCol:  { alignItems: 'center', marginRight: 14, minWidth: 36 },
  dateDay:  { fontSize: 20, fontWeight: '800', color: '#1565C0' },
  dateMon:  { fontSize: 11, color: '#90A4AE', textTransform: 'uppercase' },
  detail:   { flex: 1 },
  dateText: { fontSize: 13, color: '#263238', fontWeight: '500' },
  remarks:  { fontSize: 12, color: '#78909C', marginTop: 2 },
  badge:    { borderRadius: 20, paddingHorizontal: 10, paddingVertical: 4 },
  badgeText: { fontSize: 12, fontWeight: '700' },
});
