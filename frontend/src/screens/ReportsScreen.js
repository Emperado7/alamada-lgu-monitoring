import React, { useState, useEffect, useCallback } from 'react';
import {
  View, Text, ScrollView, TouchableOpacity,
  StyleSheet, RefreshControl, Alert, TextInput,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useFocusEffect } from '@react-navigation/native';

import {
  getEnrollmentSummary,
  getEnrollmentComparison,
  getAttendanceReport,
  getAvailableYears,
} from '../services/api';
import LoadingSpinner from '../components/LoadingSpinner';

const GREEN      = '#388E3C';
const GREEN_LITE = '#E8F5E9';
const CURRENT_YEAR = new Date().getFullYear();

// ── Stat card ─────────────────────────────────────────────────────────────────
function StatCard({ icon, iconColor, iconBg, label, value, sub }) {
  return (
    <View style={styles.statCard}>
      <View style={[styles.statIcon, { backgroundColor: iconBg }]}>
        <Ionicons name={icon} size={22} color={iconColor} />
      </View>
      <Text style={styles.statLabel}>{label}</Text>
      <Text style={[styles.statValue, { color: iconColor }]}>{value}</Text>
      {sub ? <Text style={styles.statSub}>{sub}</Text> : null}
      <View style={styles.statLink}>
        <Text style={styles.statLinkText}>View Details</Text>
        <Ionicons name="arrow-forward" size={11} color={GREEN} />
      </View>
    </View>
  );
}

// ── Section card ──────────────────────────────────────────────────────────────
function SectionCard({ title, icon, iconColor = GREEN, children }) {
  return (
    <View style={styles.sectionCard}>
      <View style={styles.sectionHeader}>
        <Ionicons name={icon} size={16} color={iconColor} />
        <Text style={styles.sectionTitle}>{title}</Text>
      </View>
      {children}
    </View>
  );
}

// ── Bar row ───────────────────────────────────────────────────────────────────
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

// ── Main screen ───────────────────────────────────────────────────────────────
export default function ReportsScreen() {
  const [loading,     setLoading]     = useState(true);
  const [refreshing,  setRefreshing]  = useState(false);
  const [search,      setSearch]      = useState('');
  const [typeFilter,  setTypeFilter]  = useState('All Types');
  const [showFilters, setShowFilters] = useState(false);

  const [filterYear,   setFilterYear]   = useState(String(CURRENT_YEAR));
  const [filterGender, setFilterGender] = useState('');
  const [filterAgeMin, setFilterAgeMin] = useState('');
  const [filterAgeMax, setFilterAgeMax] = useState('');
  const [availYears,   setAvailYears]   = useState([CURRENT_YEAR]);

  const [summary,    setSummary]    = useState(null);
  const [comparison, setComparison] = useState(null);
  const [attReport,  setAttReport]  = useState(null);

  const fetchData = async () => {
    try {
      const params = { status: 'Active' };
      if (filterYear)   params.year    = filterYear;
      if (filterGender) params.gender  = filterGender;
      if (filterAgeMin) params.age_min = filterAgeMin;
      if (filterAgeMax) params.age_max = filterAgeMax;

      const [sumRes, cmpRes, yearsRes, attRes] = await Promise.all([
        getEnrollmentSummary(params),
        getEnrollmentComparison({ current_year: filterYear || CURRENT_YEAR, previous_year: (Number(filterYear || CURRENT_YEAR)) - 1 }),
        getAvailableYears(),
        getAttendanceReport({ year: filterYear || CURRENT_YEAR }),
      ]);

      setSummary(sumRes.data);
      setComparison(cmpRes.data);
      setAttReport(attRes.data);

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
  useEffect(() => { if (!loading) fetchData(); }, [filterYear, filterGender, filterAgeMin, filterAgeMax]);

  const clearFilters = () => { setFilterGender(''); setFilterAgeMin(''); setFilterAgeMax(''); };

  if (loading) return <LoadingSpinner message="Generating reports..." />;

  const total    = summary?.total ?? 0;
  const byGender = summary?.byGender ?? [];
  const byAge    = summary?.byAge    ?? [];
  const byYear   = summary?.byYear   ?? [];
  const byStatus = summary?.byStatus ?? [];
  const male     = byGender.find(g => g.gender === 'Male')?.count   ?? 0;
  const female   = byGender.find(g => g.gender === 'Female')?.count ?? 0;

  // Build a "generated reports" list from live data
  const now = new Date();
  const dateStr = now.toLocaleDateString('en-US', { month: 'short', day: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' });

  const generatedReports = [
    { id: 1, name: `Enrollment Report — ${now.toLocaleDateString('en-US', { month: 'long', year: 'numeric' })}`, type: 'Enrollment', date: dateStr, by: 'System Administrator', format: 'PDF', status: 'Completed' },
    { id: 2, name: `Attendance Report — ${now.toLocaleDateString('en-US', { month: 'long', year: 'numeric' })}`, type: 'Attendance', date: dateStr, by: 'System Administrator', format: 'PDF', status: 'Completed' },
  ];

  const enrollReports = generatedReports.filter(r => r.type === 'Enrollment').length;
  const attReports    = generatedReports.filter(r => r.type === 'Attendance').length;
  const otherReports  = generatedReports.filter(r => r.type !== 'Enrollment' && r.type !== 'Attendance').length;

  const filteredReports = generatedReports.filter(r => {
    const matchSearch = !search || r.name.toLowerCase().includes(search.toLowerCase());
    const matchType   = typeFilter === 'All Types' || r.type === typeFilter;
    return matchSearch && matchType;
  });

  return (
    <View style={styles.root}>
      {/* Page header */}
      <View style={styles.header}>
        <View>
          <Text style={styles.headerTitle}>Reports Dashboard</Text>
          <Text style={styles.headerBreadcrumb}>Dashboard › Reports</Text>
        </View>
        <TouchableOpacity style={styles.exportBtn}>
          <Ionicons name="download-outline" size={15} color="#fff" />
          <Text style={styles.exportBtnText}>Export Reports</Text>
        </TouchableOpacity>
      </View>

      <ScrollView
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => { setRefreshing(true); fetchData(); }} colors={[GREEN]} />}
      >
        {/* Stat cards */}
        <View style={styles.statsRow}>
          <StatCard icon="document-text-outline" iconColor={GREEN}      iconBg={GREEN_LITE}  label="TOTAL REPORTS GENERATED" value={generatedReports.length} sub="This Month" />
          <StatCard icon="people-outline"         iconColor="#1565C0"    iconBg="#E3F2FD"     label="ENROLLMENT REPORTS"      value={enrollReports}           sub="This Month" />
        </View>
        <View style={styles.statsRow}>
          <StatCard icon="calendar-outline"       iconColor="#E65100"    iconBg="#FFF3E0"     label="ATTENDANCE REPORTS"      value={attReports}              sub="This Month" />
          <StatCard icon="folder-outline"         iconColor="#6A1B9A"    iconBg="#F3E5F5"     label="OTHER REPORTS"           value={otherReports}            sub="This Month" />
        </View>

        {/* Filter bar */}
        <View style={styles.filterBar}>
          {/* Date range (display only) */}
          <View style={styles.filterItem}>
            <Text style={styles.filterItemLabel}>Date Range</Text>
            <View style={styles.filterItemValue}>
              <Ionicons name="calendar-outline" size={12} color={GREEN} />
              <Text style={styles.filterItemText}>
                {`${String(now.getMonth()+1).padStart(2,'0')}/01 - ${String(now.getMonth()+1).padStart(2,'0')}/${now.getDate()}`}
              </Text>
              <Ionicons name="calendar-outline" size={12} color={GREEN} />
            </View>
          </View>

          {/* Report type */}
          <View style={styles.filterItem}>
            <Text style={styles.filterItemLabel}>Report Type</Text>
            <TouchableOpacity
              style={styles.filterItemValue}
              onPress={() => {
                const types = ['All Types', 'Enrollment', 'Attendance'];
                const idx = types.indexOf(typeFilter);
                setTypeFilter(types[(idx + 1) % types.length]);
              }}
            >
              <Text style={styles.filterItemText}>{typeFilter}</Text>
              <Ionicons name="chevron-down" size={12} color="#546E7A" />
            </TouchableOpacity>
          </View>
        </View>

        {/* Search + filters */}
        <View style={styles.searchRow}>
          <View style={styles.searchWrap}>
            <Ionicons name="search-outline" size={16} color="#90A4AE" />
            <TextInput
              style={styles.searchInput}
              placeholder="Search reports..."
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

        {/* Advanced filters */}
        {showFilters && (
          <View style={styles.advFilterPanel}>
            <Text style={styles.advFilterTitle}>School Year</Text>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginBottom: 10 }}>
              {availYears.map(y => (
                <TouchableOpacity key={y} style={[styles.chip, filterYear === String(y) && styles.chipActive]} onPress={() => setFilterYear(String(y))}>
                  <Text style={[styles.chipText, filterYear === String(y) && styles.chipTextActive]}>SY {y}</Text>
                </TouchableOpacity>
              ))}
            </ScrollView>
            <Text style={styles.advFilterTitle}>Gender</Text>
            <View style={styles.chipRow}>
              {['', 'Male', 'Female'].map(g => (
                <TouchableOpacity key={g || 'all'} style={[styles.chip, filterGender === g && styles.chipActive]} onPress={() => setFilterGender(g)}>
                  <Text style={[styles.chipText, filterGender === g && styles.chipTextActive]}>{g || 'All Genders'}</Text>
                </TouchableOpacity>
              ))}
            </View>
          </View>
        )}

        {/* Reports table */}
        <View style={styles.tableWrap}>
          <ScrollView horizontal showsHorizontalScrollIndicator={false}>
            <View>
              {/* Table header */}
              <View style={styles.tableHeader}>
                <Text style={[styles.headCell, { width: 160 }]}>Report Name</Text>
                <Text style={[styles.headCell, { width: 90 }]}>Report Type</Text>
                <Text style={[styles.headCell, { width: 130 }]}>Date Generated</Text>
                <Text style={[styles.headCell, { width: 130 }]}>Generated By</Text>
                <Text style={[styles.headCell, { width: 60 }]}>Format</Text>
                <Text style={[styles.headCell, { width: 90 }]}>Status</Text>
                <Text style={[styles.headCell, { width: 70 }]}>Actions</Text>
              </View>

              {filteredReports.length === 0 ? (
                <View style={{ padding: 32, alignItems: 'center' }}>
                  <Ionicons name="document-outline" size={40} color="#B0BEC5" />
                  <Text style={{ color: '#90A4AE', fontSize: 14, marginTop: 8 }}>No reports found.</Text>
                </View>
              ) : (
                filteredReports.map((r, i) => (
                  <View key={r.id} style={[styles.tableRow, i % 2 === 0 && styles.tableRowAlt]}>

                    {/* Report Name */}
                    <View style={{ width: 160, paddingHorizontal: 4, flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                      <View style={styles.reportIcon}>
                        <Ionicons name="document-text" size={14} color="#1565C0" />
                      </View>
                      <Text style={styles.reportName} numberOfLines={2}>{r.name}</Text>
                    </View>

                    {/* Type */}
                    <Text style={[styles.cell, { width: 90, color: GREEN, fontWeight: '700' }]}>{r.type}</Text>

                    {/* Date */}
                    <Text style={[styles.cell, { width: 130, fontSize: 11 }]}>{r.date}</Text>

                    {/* Generated By */}
                    <Text style={[styles.cell, { width: 130, fontSize: 11 }]}>{r.by}</Text>

                    {/* Format */}
                    <View style={{ width: 60, alignItems: 'center', justifyContent: 'center' }}>
                      <View style={styles.pdfBadge}>
                        <Text style={styles.pdfText}>PDF</Text>
                      </View>
                    </View>

                    {/* Status */}
                    <View style={{ width: 90, alignItems: 'center', justifyContent: 'center' }}>
                      <View style={styles.statusBadge}>
                        <Text style={styles.statusText}>{r.status}</Text>
                      </View>
                    </View>

                    {/* Actions */}
                    <View style={{ width: 70, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 4 }}>
                      <TouchableOpacity style={styles.actionBtn}>
                        <Ionicons name="eye-outline" size={16} color="#1565C0" />
                      </TouchableOpacity>
                      <TouchableOpacity style={styles.actionBtn}>
                        <Ionicons name="download-outline" size={16} color={GREEN} />
                      </TouchableOpacity>
                    </View>
                  </View>
                ))
              )}
            </View>
          </ScrollView>

          {/* Footer */}
          <View style={styles.tableFooter}>
            <Text style={styles.tableFooterText}>Showing {filteredReports.length} entries</Text>
          </View>
        </View>

        {/* Enrollment summary section */}
        <SectionCard title="Enrollment Summary" icon="people-outline">
          <View style={styles.bigStatRow}>
            <View style={[styles.bigStat, { backgroundColor: GREEN_LITE }]}>
              <Text style={[styles.bigStatVal, { color: GREEN }]}>{total}</Text>
              <Text style={styles.bigStatLbl}>Total</Text>
            </View>
            <View style={[styles.bigStat, { backgroundColor: '#E3F2FD' }]}>
              <Text style={[styles.bigStatVal, { color: '#1565C0' }]}>{male}</Text>
              <Text style={styles.bigStatLbl}>Male</Text>
            </View>
            <View style={[styles.bigStat, { backgroundColor: '#FCE4EC' }]}>
              <Text style={[styles.bigStatVal, { color: '#C2185B' }]}>{female}</Text>
              <Text style={styles.bigStatLbl}>Female</Text>
            </View>
          </View>

          <Text style={styles.subTitle}>By Status</Text>
          {byStatus.map(s => (
            <BarRow key={s.status} label={s.status} value={s.count}
              total={byStatus.reduce((a, x) => a + x.count, 0)}
              color={s.status === 'Active' ? GREEN : s.status === 'Inactive' ? '#E65100' : '#6A1B9A'}
            />
          ))}

          <Text style={styles.subTitle}>By Age</Text>
          {byAge.map(a => (
            <BarRow key={a.age} label={`Age ${a.age}`} value={a.count} total={total || 1} color={GREEN} />
          ))}
        </SectionCard>

        {/* Year-over-year */}
        {comparison && (
          <SectionCard title="Year-over-Year Comparison" icon="swap-horizontal-outline">
            <View style={styles.compareRow}>
              <View style={styles.compareCol}>
                <Text style={styles.compareYear}>SY {comparison.previous?.year}</Text>
                <Text style={[styles.compareTotal, { color: '#546E7A' }]}>{comparison.previous?.total}</Text>
              </View>
              <View style={styles.vsCol}>
                <Text style={styles.vsText}>VS</Text>
                <View style={[styles.growthBadge, { backgroundColor: comparison.growth >= 0 ? GREEN_LITE : '#FFEBEE' }]}>
                  <Text style={[styles.growthText, { color: comparison.growth >= 0 ? GREEN : '#C62828' }]}>
                    {comparison.growth >= 0 ? '+' : ''}{comparison.growth}
                  </Text>
                </View>
              </View>
              <View style={[styles.compareCol, styles.compareColHighlight]}>
                <Text style={[styles.compareYear, { color: GREEN }]}>SY {comparison.current?.year}</Text>
                <Text style={[styles.compareTotal, { color: GREEN }]}>{comparison.current?.total}</Text>
              </View>
            </View>
          </SectionCard>
        )}

        {/* Attendance summary */}
        {attReport && attReport.totals && (
          <SectionCard title="Attendance Summary" icon="calendar-outline" iconColor="#E65100">
            <View style={styles.bigStatRow}>
              {[
                { label: 'Present', val: attReport.totals.present, color: GREEN,     bg: GREEN_LITE  },
                { label: 'Absent',  val: attReport.totals.absent,  color: '#C62828', bg: '#FFEBEE'   },
                { label: 'Late',    val: attReport.totals.late,    color: '#E65100', bg: '#FFF3E0'   },
              ].map(s => (
                <View key={s.label} style={[styles.bigStat, { backgroundColor: s.bg }]}>
                  <Text style={[styles.bigStatVal, { color: s.color }]}>{s.val ?? 0}</Text>
                  <Text style={styles.bigStatLbl}>{s.label}</Text>
                </View>
              ))}
            </View>
          </SectionCard>
        )}

        {/* Footer */}
        <View style={styles.pageFooter}>
          <Text style={styles.pageFooterText}>© {CURRENT_YEAR} Alamada Learning Center Monitoring System. All rights reserved.</Text>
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
    backgroundColor: '#fff', paddingTop: 52, paddingBottom: 14,
    paddingHorizontal: 16, flexDirection: 'row',
    justifyContent: 'space-between', alignItems: 'flex-end',
    borderBottomWidth: 1, borderBottomColor: '#E8F5E9', elevation: 2,
  },
  headerTitle:      { fontSize: 22, fontWeight: '800', color: '#1A237E' },
  headerBreadcrumb: { fontSize: 11, color: '#90A4AE', marginTop: 2 },
  exportBtn: {
    flexDirection: 'row', alignItems: 'center', gap: 5,
    backgroundColor: GREEN, borderRadius: 10,
    paddingHorizontal: 14, paddingVertical: 9, elevation: 2,
  },
  exportBtnText: { color: '#fff', fontSize: 13, fontWeight: '700' },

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

  /* Filter bar */
  filterBar: { flexDirection: 'row', paddingHorizontal: 12, paddingTop: 14, gap: 10 },
  filterItem: {
    flex: 1, backgroundColor: '#fff', borderRadius: 10,
    borderWidth: 1, borderColor: '#E0E0E0', padding: 10,
  },
  filterItemLabel: { fontSize: 10, color: '#90A4AE', fontWeight: '600', textTransform: 'uppercase', marginBottom: 3 },
  filterItemValue: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  filterItemText:  { fontSize: 12, color: '#263238', fontWeight: '600', flex: 1 },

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
  searchInput:     { flex: 1, fontSize: 13, color: '#263238' },
  filterBtn:       { flexDirection: 'row', alignItems: 'center', gap: 4, backgroundColor: '#E8F5E9', borderRadius: 10, borderWidth: 1, borderColor: GREEN, paddingHorizontal: 10, height: 40 },
  filterBtnActive: { backgroundColor: GREEN },
  filterBtnText:   { fontSize: 12, color: GREEN, fontWeight: '600' },

  /* Advanced filter panel */
  advFilterPanel: {
    backgroundColor: '#fff', marginHorizontal: 12, borderRadius: 12,
    padding: 14, marginBottom: 8, elevation: 1,
  },
  advFilterTitle: { fontSize: 11, fontWeight: '700', color: '#78909C', marginBottom: 6, textTransform: 'uppercase' },
  chipRow:   { flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginBottom: 10 },
  chip:      { paddingHorizontal: 12, paddingVertical: 5, borderRadius: 20, backgroundColor: '#E8F5E9' },
  chipActive:    { backgroundColor: GREEN },
  chipText:      { fontSize: 12, color: GREEN, fontWeight: '600' },
  chipTextActive:{ color: '#fff' },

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

  tableRow:    { flexDirection: 'row', paddingVertical: 12, paddingHorizontal: 4, alignItems: 'center', borderTopWidth: 1, borderColor: '#F5F9FF' },
  tableRowAlt: { backgroundColor: '#FAFAFA' },
  cell:        { fontSize: 12, color: '#263238', paddingHorizontal: 4 },

  reportIcon: { width: 26, height: 26, borderRadius: 6, backgroundColor: '#E3F2FD', alignItems: 'center', justifyContent: 'center' },
  reportName: { fontSize: 12, color: '#1A237E', fontWeight: '600', flex: 1 },

  pdfBadge: { backgroundColor: '#FFEBEE', paddingHorizontal: 8, paddingVertical: 3, borderRadius: 6 },
  pdfText:  { fontSize: 11, fontWeight: '800', color: '#C62828' },

  statusBadge: { backgroundColor: '#E8F5E9', paddingHorizontal: 10, paddingVertical: 4, borderRadius: 20 },
  statusText:  { fontSize: 11, fontWeight: '700', color: GREEN },

  actionBtn: { padding: 5 },

  tableFooter:     { borderTopWidth: 1, borderColor: '#E8F5E9', paddingHorizontal: 14, paddingVertical: 10 },
  tableFooterText: { fontSize: 12, color: '#78909C' },

  /* Section card */
  sectionCard: {
    marginHorizontal: 12, marginTop: 12, backgroundColor: '#fff',
    borderRadius: 14, padding: 16, elevation: 2,
    shadowColor: '#000', shadowOffset: { width: 0, height: 1 }, shadowOpacity: 0.07, shadowRadius: 3,
  },
  sectionHeader: { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 14 },
  sectionTitle:  { fontSize: 15, fontWeight: '700', color: '#1A237E' },
  subTitle:      { fontSize: 12, fontWeight: '700', color: '#78909C', marginTop: 12, marginBottom: 8, textTransform: 'uppercase', letterSpacing: 0.5 },

  /* Stats inside section */
  bigStatRow: { flexDirection: 'row', gap: 8, marginBottom: 6 },
  bigStat:    { flex: 1, borderRadius: 12, padding: 12, alignItems: 'center' },
  bigStatVal: { fontSize: 26, fontWeight: '800' },
  bigStatLbl: { fontSize: 11, color: '#546E7A', marginTop: 2, textAlign: 'center' },

  /* Bar */
  barRow:    { flexDirection: 'row', alignItems: 'center', marginBottom: 10 },
  barLabel:  { width: 72, fontSize: 12, color: '#455A64', fontWeight: '500' },
  barTrack:  { flex: 1, height: 10, backgroundColor: '#E3F2FD', borderRadius: 5, overflow: 'hidden', marginHorizontal: 8 },
  barFill:   { height: '100%', borderRadius: 5 },
  barVal:    { width: 30, fontSize: 13, fontWeight: '700', textAlign: 'right' },

  /* Comparison */
  compareRow:         { flexDirection: 'row', alignItems: 'center', marginBottom: 12 },
  compareCol:         { flex: 1, backgroundColor: '#F5F9FF', borderRadius: 12, padding: 12, alignItems: 'center' },
  compareColHighlight:{ backgroundColor: '#E8F5E9', borderWidth: 1.5, borderColor: GREEN },
  compareYear:        { fontSize: 12, color: '#78909C', fontWeight: '600', marginBottom: 4 },
  compareTotal:       { fontSize: 32, fontWeight: '800', color: '#1A237E' },
  vsCol:              { width: 50, alignItems: 'center' },
  vsText:             { fontSize: 14, fontWeight: '800', color: '#B0BEC5' },
  growthBadge:        { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 8, paddingVertical: 4, borderRadius: 20, marginTop: 6 },
  growthText:         { fontSize: 13, fontWeight: '800' },

  /* Footer */
  pageFooter:     { margin: 16, alignItems: 'center' },
  pageFooterText: { fontSize: 11, color: '#90A4AE', textAlign: 'center' },
});
