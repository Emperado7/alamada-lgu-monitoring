import React, { useState, useEffect, useCallback } from 'react';
import {
  View, Text, ScrollView, TouchableOpacity,
  StyleSheet, RefreshControl, Alert,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useFocusEffect } from '@react-navigation/native';
import { getEnrollmentSummary, getEnrollmentComparison, getAvailableYears } from '../services/api';
import LoadingSpinner from '../components/LoadingSpinner';

const G  = '#388E3C';
const GL = '#E8F5E9';
const CY = new Date().getFullYear();

function BarRow({ label, value, total, color }) {
  const pct = total > 0 ? (value / total) * 100 : 0;
  return (
    <View style={s.barRow}>
      <Text style={s.barLabel}>{label}</Text>
      <View style={s.barTrack}>
        <View style={[s.barFill, { width: `${pct}%`, backgroundColor: color }]} />
      </View>
      <Text style={[s.barVal, { color }]}>{value}</Text>
    </View>
  );
}

export default function ReportsScreen() {
  const [loading,    setLoading]    = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [filterYear, setFilterYear] = useState(String(CY));
  const [availYears, setAvailYears] = useState([CY]);
  const [summary,    setSummary]    = useState(null);
  const [comparison, setComparison] = useState(null);

  const fetchData = async () => {
    try {
      const [sRes, cRes, yRes] = await Promise.all([
        getEnrollmentSummary({ status: 'Active', year: filterYear }),
        getEnrollmentComparison({ current_year: filterYear || CY, previous_year: (Number(filterYear || CY)) - 1 }),
        getAvailableYears(),
      ]);
      setSummary(sRes.data);
      setComparison(cRes.data);
      const merged = [...new Set([...yRes.data, CY, CY - 1])].sort((a, b) => b - a);
      setAvailYears(merged);
    } catch {
      Alert.alert('Error', 'Failed to load reports.');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useFocusEffect(useCallback(() => { fetchData(); }, []));
  useEffect(() => { if (!loading) { setLoading(true); fetchData(); } }, [filterYear]);

  if (loading) return <LoadingSpinner message="Generating reports..." />;

  const total  = summary?.total ?? 0;
  const male   = summary?.byGender?.find(g => g.gender === 'Male')?.count   ?? 0;
  const female = summary?.byGender?.find(g => g.gender === 'Female')?.count ?? 0;
  const byAge  = summary?.byAge    ?? [];
  const byStatus = summary?.byStatus ?? [];

  return (
    <View style={s.root}>
      {/* Header */}
      <View style={s.header}>
        <Text style={s.headerTitle}>Reports Dashboard</Text>
        <Text style={s.headerSub}>Dashboard › Reports</Text>
      </View>

      <ScrollView
        contentContainerStyle={s.scroll}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => { setRefreshing(true); fetchData(); }} colors={[G]} />}
      >
        {/* Year filter */}
        <Text style={s.sectionLabel}>School Year</Text>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={s.yearScroll}>
          {availYears.map(y => (
            <TouchableOpacity
              key={y}
              style={[s.chip, filterYear === String(y) && s.chipActive]}
              onPress={() => setFilterYear(String(y))}
            >
              <Text style={[s.chipText, filterYear === String(y) && s.chipTextActive]}>SY {y}</Text>
            </TouchableOpacity>
          ))}
        </ScrollView>

        {/* Totals */}
        <View style={s.card}>
          <View style={s.cardHeader}>
            <Ionicons name="people-outline" size={16} color={G} />
            <Text style={s.cardTitle}>Total Enrollment — SY {filterYear}</Text>
          </View>
          <View style={s.bigStatRow}>
            <View style={[s.bigStat, { backgroundColor: GL }]}>
              <Text style={[s.bigStatVal, { color: G }]}>{total}</Text>
              <Text style={s.bigStatLbl}>Total</Text>
            </View>
            <View style={[s.bigStat, { backgroundColor: '#E3F2FD' }]}>
              <Text style={[s.bigStatVal, { color: '#1565C0' }]}>{male}</Text>
              <Text style={s.bigStatLbl}>Male</Text>
            </View>
            <View style={[s.bigStat, { backgroundColor: '#FCE4EC' }]}>
              <Text style={[s.bigStatVal, { color: '#C2185B' }]}>{female}</Text>
              <Text style={s.bigStatLbl}>Female</Text>
            </View>
          </View>
        </View>

        {/* By Status */}
        <View style={s.card}>
          <View style={s.cardHeader}>
            <Ionicons name="shield-checkmark-outline" size={16} color={G} />
            <Text style={s.cardTitle}>Enrollment by Status</Text>
          </View>
          {byStatus.length === 0
            ? <Text style={s.noData}>No data available.</Text>
            : byStatus.map(st => (
                <BarRow
                  key={st.status}
                  label={st.status}
                  value={st.count}
                  total={byStatus.reduce((a, x) => a + x.count, 0)}
                  color={st.status === 'Active' ? G : st.status === 'Inactive' ? '#E65100' : '#6A1B9A'}
                />
              ))
          }
        </View>

        {/* By Age */}
        <View style={s.card}>
          <View style={s.cardHeader}>
            <Ionicons name="hourglass-outline" size={16} color={G} />
            <Text style={s.cardTitle}>Enrollment by Age</Text>
          </View>
          {byAge.length === 0
            ? <Text style={s.noData}>No data for selected year.</Text>
            : byAge.map(a => (
                <BarRow key={a.age} label={`Age ${a.age}`} value={a.count} total={total || 1} color={G} />
              ))
          }
        </View>

        {/* Year comparison */}
        {comparison && (
          <View style={s.card}>
            <View style={s.cardHeader}>
              <Ionicons name="swap-horizontal-outline" size={16} color={G} />
              <Text style={s.cardTitle}>Year-over-Year</Text>
            </View>
            <View style={s.compareRow}>
              <View style={s.compareBox}>
                <Text style={s.compareYear}>SY {comparison.previous?.year}</Text>
                <Text style={[s.compareVal, { color: '#546E7A' }]}>{comparison.previous?.total}</Text>
              </View>
              <View style={s.vsBox}>
                <Text style={s.vsText}>VS</Text>
                <Text style={[s.growthText, { color: comparison.growth >= 0 ? G : '#C62828' }]}>
                  {comparison.growth >= 0 ? '+' : ''}{comparison.growth}
                </Text>
              </View>
              <View style={[s.compareBox, { backgroundColor: GL, borderWidth: 1.5, borderColor: G }]}>
                <Text style={[s.compareYear, { color: G }]}>SY {comparison.current?.year}</Text>
                <Text style={[s.compareVal, { color: G }]}>{comparison.current?.total}</Text>
              </View>
            </View>
          </View>
        )}

        <Text style={s.footer}>© {CY} Alamada Learning Center Monitoring System</Text>
        <View style={{ height: 24 }} />
      </ScrollView>
    </View>
  );
}

const s = StyleSheet.create({
  root:   { flex: 1, backgroundColor: '#F5F9FF' },
  header: { backgroundColor: '#fff', paddingTop: 50, paddingBottom: 14, paddingHorizontal: 16, borderBottomWidth: 1, borderBottomColor: '#E8F5E9', elevation: 2 },
  headerTitle: { fontSize: 20, fontWeight: '800', color: '#1A237E' },
  headerSub:   { fontSize: 11, color: '#90A4AE', marginTop: 2 },
  scroll:      { padding: 12 },
  sectionLabel:{ fontSize: 12, fontWeight: '700', color: '#78909C', marginBottom: 8, textTransform: 'uppercase' },
  yearScroll:  { maxHeight: 44, flexGrow: 0, marginBottom: 12 },
  chip:        { paddingHorizontal: 14, paddingVertical: 7, borderRadius: 20, backgroundColor: '#fff', borderWidth: 1, borderColor: '#E0E0E0', marginRight: 8 },
  chipActive:  { backgroundColor: G, borderColor: G },
  chipText:    { fontSize: 12, color: '#546E7A', fontWeight: '600' },
  chipTextActive: { color: '#fff' },
  card:        { backgroundColor: '#fff', borderRadius: 14, padding: 16, marginBottom: 12, elevation: 2 },
  cardHeader:  { flexDirection: 'row', alignItems: 'center', marginBottom: 14 },
  cardTitle:   { fontSize: 14, fontWeight: '700', color: '#1A237E', marginLeft: 8 },
  bigStatRow:  { flexDirection: 'row' },
  bigStat:     { flex: 1, borderRadius: 12, padding: 12, alignItems: 'center', marginHorizontal: 3 },
  bigStatVal:  { fontSize: 26, fontWeight: '800' },
  bigStatLbl:  { fontSize: 11, color: '#546E7A', marginTop: 2 },
  noData:      { color: '#90A4AE', fontSize: 13, textAlign: 'center', paddingVertical: 12 },
  barRow:      { flexDirection: 'row', alignItems: 'center', marginBottom: 10 },
  barLabel:    { width: 70, fontSize: 12, color: '#455A64', fontWeight: '500' },
  barTrack:    { flex: 1, height: 10, backgroundColor: '#E3F2FD', borderRadius: 5, overflow: 'hidden', marginHorizontal: 8 },
  barFill:     { height: '100%', borderRadius: 5 },
  barVal:      { width: 30, fontSize: 13, fontWeight: '700', textAlign: 'right' },
  compareRow:  { flexDirection: 'row', alignItems: 'center' },
  compareBox:  { flex: 1, backgroundColor: '#F5F9FF', borderRadius: 12, padding: 12, alignItems: 'center', marginHorizontal: 4 },
  compareYear: { fontSize: 11, color: '#78909C', fontWeight: '600', marginBottom: 4 },
  compareVal:  { fontSize: 30, fontWeight: '800', color: '#1A237E' },
  vsBox:       { width: 48, alignItems: 'center' },
  vsText:      { fontSize: 13, fontWeight: '800', color: '#B0BEC5' },
  growthText:  { fontSize: 14, fontWeight: '800', marginTop: 4 },
  footer:      { fontSize: 11, color: '#90A4AE', textAlign: 'center', marginTop: 8 },
});
