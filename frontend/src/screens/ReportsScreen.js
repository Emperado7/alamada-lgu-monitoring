import React, { useState, useEffect, useCallback } from 'react';
import {
  View, Text, ScrollView, TouchableOpacity,
  StyleSheet, RefreshControl, Alert,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useFocusEffect } from '@react-navigation/native';

import {
  getEnrollmentSummary,
  getEnrollmentComparison,
  getAvailableYears,
} from '../services/api';
import Header         from '../components/Header';
import LoadingSpinner from '../components/LoadingSpinner';

const CURRENT_YEAR = new Date().getFullYear();

// ── Reusable sub-components ───────────────────────────────────────────────────

function SectionCard({ title, icon, children }) {
  return (
    <View style={styles.card}>
      <View style={styles.cardHeader}>
        <Ionicons name={icon} size={16} color="#1565C0" />
        <Text style={styles.cardTitle}>{title}</Text>
      </View>
      {children}
    </View>
  );
}

function BigStat({ value, label, color = '#1565C0', bg = '#E3F2FD' }) {
  return (
    <View style={[styles.bigStat, { backgroundColor: bg }]}>
      <Text style={[styles.bigStatVal, { color }]}>{value}</Text>
      <Text style={styles.bigStatLbl}>{label}</Text>
    </View>
  );
}

function BarRow({ label, value, total, color }) {
  const pct = total > 0 ? (value / total) * 100 : 0;
  return (
    <View style={styles.barRow}>
      <Text style={styles.barLabel}>{label}</Text>
      <View style={styles.barTrack}>
        <View style={[styles.barFill, { width: `${pct}%`, backgroundColor: color }]} />
      </View>
      <Text style={[styles.barVal, { color }]}>{value}</Text>
    </View>
  );
}

function CompareColumn({ data, highlight }) {
  if (!data) return null;
  const growthColor = highlight > 0 ? '#2E7D32' : highlight < 0 ? '#C62828' : '#455A64';
  return (
    <View style={[styles.compareCol, highlight !== undefined && styles.compareColHighlight]}>
      <Text style={styles.compareYear}>SY {data.year}</Text>
      <Text style={styles.compareTotal}>{data.total}</Text>
      <Text style={styles.compareSub}>Total enrolled</Text>
      <View style={styles.compareDivider} />
      <Text style={[styles.compareGender, { color: '#0288D1' }]}>{data.male} Male</Text>
      <Text style={[styles.compareGender, { color: '#C2185B' }]}>{data.female} Female</Text>
      {highlight !== undefined && (
        <View style={[styles.growthBadge, { backgroundColor: growthColor + '15' }]}>
          <Ionicons
            name={highlight > 0 ? 'trending-up' : highlight < 0 ? 'trending-down' : 'remove'}
            size={13}
            color={growthColor}
          />
          <Text style={[styles.growthText, { color: growthColor }]}>
            {highlight > 0 ? '+' : ''}{highlight}
          </Text>
        </View>
      )}
    </View>
  );
}

// ── Main screen ───────────────────────────────────────────────────────────────

export default function ReportsScreen() {
  const [loading,     setLoading]     = useState(true);
  const [refreshing,  setRefreshing]  = useState(false);

  // Filter state
  const [filterYear,   setFilterYear]   = useState(String(CURRENT_YEAR));
  const [filterGender, setFilterGender] = useState('');       // '' = All
  const [filterAgeMin, setFilterAgeMin] = useState('');
  const [filterAgeMax, setFilterAgeMax] = useState('');
  const [availYears,   setAvailYears]   = useState([CURRENT_YEAR]);

  // Data
  const [summary,    setSummary]    = useState(null);
  const [comparison, setComparison] = useState(null);

  const fetchData = async () => {
    try {
      const params = { status: 'Active' };
      if (filterYear)   params.year    = filterYear;
      if (filterGender) params.gender  = filterGender;
      if (filterAgeMin) params.age_min = filterAgeMin;
      if (filterAgeMax) params.age_max = filterAgeMax;

      const [sumRes, cmpRes, yearsRes] = await Promise.all([
        getEnrollmentSummary(params),
        getEnrollmentComparison({
          current_year:  filterYear || CURRENT_YEAR,
          previous_year: (Number(filterYear || CURRENT_YEAR)) - 1,
        }),
        getAvailableYears(),
      ]);

      setSummary(sumRes.data);
      setComparison(cmpRes.data);

      // Build year list from DB years + current year
      const dbYears = yearsRes.data;
      const merged  = [...new Set([...dbYears, CURRENT_YEAR, CURRENT_YEAR - 1])].sort((a, b) => b - a);
      setAvailYears(merged);
    } catch (err) {
      Alert.alert('Error', 'Failed to load report data.');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useFocusEffect(useCallback(() => { fetchData(); }, []));

  useEffect(() => { fetchData(); }, [filterYear, filterGender, filterAgeMin, filterAgeMax]);

  const clearFilters = () => {
    setFilterGender('');
    setFilterAgeMin('');
    setFilterAgeMax('');
  };

  if (loading) return <LoadingSpinner message="Generating reports…" />;

  const total    = summary?.total ?? 0;
  const byGender = summary?.byGender ?? [];
  const byAge    = summary?.byAge    ?? [];
  const byYear   = summary?.byYear   ?? [];
  const byStatus = summary?.byStatus ?? [];

  const male   = byGender.find(g => g.gender === 'Male')?.count   ?? 0;
  const female = byGender.find(g => g.gender === 'Female')?.count ?? 0;

  const activeFilters = [filterGender, filterAgeMin, filterAgeMax].filter(Boolean).length;

  return (
    <View style={styles.root}>
      <Header
        title="Reports"
        subtitle="Enrollment & Attendance Data"
      />

      <ScrollView
        contentContainerStyle={styles.scroll}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={() => { setRefreshing(true); fetchData(); }}
            colors={['#1565C0']}
          />
        }
      >
        {/* ── Filter Panel ── */}
        <View style={styles.filterPanel}>
          <View style={styles.filterPanelHeader}>
            <Ionicons name="filter-outline" size={15} color="#1565C0" />
            <Text style={styles.filterPanelTitle}>Filters</Text>
            {activeFilters > 0 && (
              <TouchableOpacity onPress={clearFilters} style={styles.clearBtn}>
                <Text style={styles.clearBtnText}>Clear ({activeFilters})</Text>
              </TouchableOpacity>
            )}
          </View>

          {/* School year */}
          <Text style={styles.filterLabel}>School Year</Text>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginBottom: 10 }}>
            {availYears.map(y => (
              <TouchableOpacity
                key={y}
                style={[styles.chip, filterYear === String(y) && styles.chipActive]}
                onPress={() => setFilterYear(String(y))}
              >
                <Text style={[styles.chipText, filterYear === String(y) && styles.chipTextActive]}>SY {y}</Text>
              </TouchableOpacity>
            ))}
          </ScrollView>

          {/* Gender */}
          <Text style={styles.filterLabel}>Gender</Text>
          <View style={styles.chipRow}>
            {['', 'Male', 'Female'].map(g => (
              <TouchableOpacity
                key={g || 'All'}
                style={[styles.chip, filterGender === g && styles.chipActive]}
                onPress={() => setFilterGender(g)}
              >
                {g === 'Male'   && <Ionicons name="male"   size={12} color={filterGender === g ? '#fff' : '#1565C0'} />}
                {g === 'Female' && <Ionicons name="female" size={12} color={filterGender === g ? '#fff' : '#1565C0'} />}
                <Text style={[styles.chipText, filterGender === g && styles.chipTextActive]}>
                  {g || 'All Genders'}
                </Text>
              </TouchableOpacity>
            ))}
          </View>

          {/* Age range */}
          <Text style={styles.filterLabel}>Age Range</Text>
          <View style={styles.chipRow}>
            {[
              { label: 'All Ages', min: '', max: '' },
              { label: '3–4 yrs',  min: '3', max: '4' },
              { label: '5–6 yrs',  min: '5', max: '6' },
              { label: '7+ yrs',   min: '7', max: '' },
            ].map(r => {
              const active = filterAgeMin === r.min && filterAgeMax === r.max;
              return (
                <TouchableOpacity
                  key={r.label}
                  style={[styles.chip, active && styles.chipActive]}
                  onPress={() => { setFilterAgeMin(r.min); setFilterAgeMax(r.max); }}
                >
                  <Text style={[styles.chipText, active && styles.chipTextActive]}>{r.label}</Text>
                </TouchableOpacity>
              );
            })}
          </View>
        </View>

        {/* ── Enrollment Totals ── */}
        <SectionCard title="Total Enrollment" icon="people-outline">
          <View style={styles.bigStatRow}>
            <BigStat value={total}  label="Total Enrolled" color="#1565C0" bg="#E3F2FD" />
            <BigStat value={male}   label="Male"           color="#0288D1" bg="#E1F5FE" />
            <BigStat value={female} label="Female"         color="#C2185B" bg="#FCE4EC" />
          </View>
          <Text style={styles.filterCaption}>
            Filters: SY {filterYear || 'All'} · Gender: {filterGender || 'All'} · Age: {filterAgeMin || '—'}–{filterAgeMax || '—'}
          </Text>
        </SectionCard>

        {/* ── By Status ── */}
        <SectionCard title="Enrollment by Status" icon="shield-checkmark-outline">
          {byStatus.length === 0
            ? <Text style={styles.noData}>No data.</Text>
            : byStatus.map(s => (
                <BarRow
                  key={s.status}
                  label={s.status}
                  value={s.count}
                  total={byStatus.reduce((a, x) => a + x.count, 0)}
                  color={s.status === 'Active' ? '#2E7D32' : s.status === 'Inactive' ? '#E65100' : '#6A1B9A'}
                />
              ))
          }
        </SectionCard>

        {/* ── By Age ── */}
        <SectionCard title="Enrollment by Age" icon="hourglass-outline">
          {byAge.length === 0
            ? <Text style={styles.noData}>No data for selected filters.</Text>
            : byAge.map(a => (
                <BarRow
                  key={a.age}
                  label={`Age ${a.age}`}
                  value={a.count}
                  total={total || 1}
                  color="#1565C0"
                />
              ))
          }
        </SectionCard>

        {/* ── By Gender (visual split) ── */}
        <SectionCard title="Gender Distribution" icon="stats-chart-outline">
          {total === 0
            ? <Text style={styles.noData}>No data.</Text>
            : <>
                <View style={styles.genderSplit}>
                  <View style={[styles.genderBlock, { flex: male || 1, backgroundColor: '#1565C0' }]}>
                    <Text style={styles.genderBlockText}>{male}</Text>
                    <Text style={styles.genderBlockSub}>Male</Text>
                    <Text style={styles.genderBlockPct}>{total > 0 ? Math.round((male / total) * 100) : 0}%</Text>
                  </View>
                  <View style={[styles.genderBlock, { flex: female || 1, backgroundColor: '#C2185B' }]}>
                    <Text style={styles.genderBlockText}>{female}</Text>
                    <Text style={styles.genderBlockSub}>Female</Text>
                    <Text style={styles.genderBlockPct}>{total > 0 ? Math.round((female / total) * 100) : 0}%</Text>
                  </View>
                </View>
              </>
          }
        </SectionCard>

        {/* ── Year-over-Year Enrollment History ── */}
        <SectionCard title="Enrollment by Year" icon="calendar-outline">
          {byYear.length === 0
            ? <Text style={styles.noData}>No multi-year data available.</Text>
            : byYear.map(y => (
                <BarRow
                  key={y.year}
                  label={`SY ${y.year}`}
                  value={y.count}
                  total={Math.max(...byYear.map(x => x.count))}
                  color={String(y.year) === filterYear ? '#1565C0' : '#90CAF9'}
                />
              ))
          }
        </SectionCard>

        {/* ── Year-over-Year Comparison ── */}
        <SectionCard title="Year-over-Year Comparison" icon="swap-horizontal-outline">
          {!comparison
            ? <Text style={styles.noData}>No comparison data.</Text>
            : <>
                <View style={styles.compareRow}>
                  <CompareColumn data={comparison.previous} />
                  <View style={styles.vsCol}>
                    <Text style={styles.vsText}>VS</Text>
                    <View style={[styles.growthBadge, {
                      backgroundColor: comparison.growth > 0 ? '#E8F5E9' : comparison.growth < 0 ? '#FFEBEE' : '#ECEFF1',
                      marginTop: 6,
                    }]}>
                      <Ionicons
                        name={comparison.growth > 0 ? 'trending-up' : comparison.growth < 0 ? 'trending-down' : 'remove'}
                        size={16}
                        color={comparison.growth > 0 ? '#2E7D32' : comparison.growth < 0 ? '#C62828' : '#455A64'}
                      />
                      <Text style={[styles.growthText, {
                        color: comparison.growth > 0 ? '#2E7D32' : comparison.growth < 0 ? '#C62828' : '#455A64',
                        fontSize: 15,
                      }]}>
                        {comparison.growth > 0 ? '+' : ''}{comparison.growth}
                      </Text>
                    </View>
                  </View>
                  <CompareColumn data={comparison.current} highlight={comparison.growth} />
                </View>

                {/* Age breakdown comparison */}
                {comparison.current?.byAge?.length > 0 && (
                  <>
                    <Text style={styles.compSubTitle}>Age breakdown comparison</Text>
                    {comparison.current.byAge.map(ca => {
                      const pa = comparison.previous?.byAge?.find(x => x.age === ca.age);
                      const diff = ca.count - (pa?.count ?? 0);
                      return (
                        <View key={ca.age} style={styles.ageCompRow}>
                          <Text style={styles.ageCompLabel}>Age {ca.age}</Text>
                          <Text style={styles.ageCompPrev}>{pa?.count ?? 0}</Text>
                          <Ionicons
                            name={diff > 0 ? 'arrow-up' : diff < 0 ? 'arrow-down' : 'remove'}
                            size={12}
                            color={diff > 0 ? '#2E7D32' : diff < 0 ? '#C62828' : '#90A4AE'}
                          />
                          <Text style={styles.ageCompCurr}>{ca.count}</Text>
                          <Text style={[styles.ageCompDiff, {
                            color: diff > 0 ? '#2E7D32' : diff < 0 ? '#C62828' : '#90A4AE',
                          }]}>
                            {diff > 0 ? '+' : ''}{diff}
                          </Text>
                        </View>
                      );
                    })}
                  </>
                )}
              </>
          }
        </SectionCard>

        <View style={{ height: 40 }} />
      </ScrollView>
    </View>
  );
}

// ── Styles ────────────────────────────────────────────────────────────────────

const styles = StyleSheet.create({
  root:   { flex: 1, backgroundColor: '#F5F9FF' },
  scroll: { padding: 12 },

  // Filter panel
  filterPanel: {
    backgroundColor: '#fff', borderRadius: 14, padding: 14, marginBottom: 12,
    elevation: 2, shadowColor: '#000', shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.08, shadowRadius: 2,
  },
  filterPanelHeader: { flexDirection: 'row', alignItems: 'center', gap: 6, marginBottom: 10 },
  filterPanelTitle:  { flex: 1, fontSize: 13, fontWeight: '700', color: '#1565C0' },
  clearBtn:          { paddingHorizontal: 8, paddingVertical: 4, backgroundColor: '#FFEBEE', borderRadius: 8 },
  clearBtnText:      { fontSize: 12, color: '#C62828', fontWeight: '700' },
  filterLabel:       { fontSize: 11, fontWeight: '700', color: '#78909C', marginBottom: 6, textTransform: 'uppercase', letterSpacing: 0.5 },
  chipRow:           { flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginBottom: 10 },
  chip: {
    flexDirection: 'row', alignItems: 'center', gap: 4,
    paddingHorizontal: 10, paddingVertical: 6, borderRadius: 20,
    backgroundColor: '#E3F2FD', marginRight: 6, marginBottom: 4,
  },
  chipActive:    { backgroundColor: '#1565C0' },
  chipText:      { fontSize: 12, color: '#1565C0', fontWeight: '600' },
  chipTextActive:{ color: '#fff' },

  filterCaption: { fontSize: 11, color: '#90A4AE', marginTop: 8, textAlign: 'center' },

  // Section card
  card: {
    backgroundColor: '#fff', borderRadius: 14, padding: 16, marginBottom: 12,
    elevation: 2, shadowColor: '#000', shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.08, shadowRadius: 2,
  },
  cardHeader: { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 14 },
  cardTitle:  { fontSize: 14, fontWeight: '700', color: '#1A237E' },

  // Big stat
  bigStatRow: { flexDirection: 'row', gap: 8, marginBottom: 6 },
  bigStat:    { flex: 1, borderRadius: 12, padding: 12, alignItems: 'center' },
  bigStatVal: { fontSize: 28, fontWeight: '800' },
  bigStatLbl: { fontSize: 11, color: '#546E7A', marginTop: 2, textAlign: 'center' },

  noData: { color: '#90A4AE', fontSize: 13, textAlign: 'center', paddingVertical: 12 },

  // Bar row
  barRow:    { flexDirection: 'row', alignItems: 'center', marginBottom: 10 },
  barLabel:  { width: 72, fontSize: 12, color: '#455A64', fontWeight: '500' },
  barTrack:  { flex: 1, height: 10, backgroundColor: '#E3F2FD', borderRadius: 5, overflow: 'hidden', marginHorizontal: 8 },
  barFill:   { height: '100%', borderRadius: 5 },
  barVal:    { width: 30, fontSize: 13, fontWeight: '700', textAlign: 'right' },

  // Gender split bar
  genderSplit: { flexDirection: 'row', borderRadius: 10, overflow: 'hidden', height: 70, marginTop: 4 },
  genderBlock: { alignItems: 'center', justifyContent: 'center', padding: 8 },
  genderBlockText: { color: '#fff', fontSize: 22, fontWeight: '800' },
  genderBlockSub:  { color: 'rgba(255,255,255,0.8)', fontSize: 11 },
  genderBlockPct:  { color: 'rgba(255,255,255,0.7)', fontSize: 11, marginTop: 2 },

  // Year-over-year comparison
  compareRow:  { flexDirection: 'row', alignItems: 'center', marginBottom: 12 },
  compareCol:  {
    flex: 1, backgroundColor: '#F5F9FF', borderRadius: 12, padding: 12, alignItems: 'center',
  },
  compareColHighlight: { backgroundColor: '#E3F2FD', borderWidth: 1.5, borderColor: '#1565C0' },
  compareYear:  { fontSize: 12, color: '#78909C', fontWeight: '600', marginBottom: 4 },
  compareTotal: { fontSize: 32, fontWeight: '800', color: '#1A237E' },
  compareSub:   { fontSize: 11, color: '#90A4AE' },
  compareDivider:{ width: '80%', height: 1, backgroundColor: '#E3F2FD', marginVertical: 8 },
  compareGender: { fontSize: 13, fontWeight: '600', marginBottom: 2 },

  vsCol:     { width: 50, alignItems: 'center' },
  vsText:    { fontSize: 14, fontWeight: '800', color: '#B0BEC5' },

  growthBadge: {
    flexDirection: 'row', alignItems: 'center', gap: 3,
    paddingHorizontal: 8, paddingVertical: 4, borderRadius: 20,
  },
  growthText: { fontSize: 13, fontWeight: '800' },

  compSubTitle: { fontSize: 12, fontWeight: '700', color: '#546E7A', marginBottom: 8, marginTop: 4 },
  ageCompRow: {
    flexDirection: 'row', alignItems: 'center',
    paddingVertical: 6, borderTopWidth: 1, borderColor: '#F5F9FF', gap: 8,
  },
  ageCompLabel: { width: 48, fontSize: 12, color: '#455A64', fontWeight: '500' },
  ageCompPrev:  { width: 32, fontSize: 13, color: '#90A4AE', textAlign: 'center' },
  ageCompCurr:  { width: 32, fontSize: 13, color: '#1A237E', fontWeight: '700', textAlign: 'center' },
  ageCompDiff:  { width: 36, fontSize: 12, fontWeight: '700', textAlign: 'right' },
});
