import React, { useState, useCallback } from 'react';
import {
  View, Text, TouchableOpacity, StyleSheet,
  RefreshControl, Alert, ScrollView, TextInput,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useFocusEffect } from '@react-navigation/native';

import { getChildren, deleteChild, updateChildStatus } from '../../services/api';
import EmptyState     from '../../components/EmptyState';
import LoadingSpinner from '../../components/LoadingSpinner';

const GREEN      = '#388E3C';
const GREEN_LITE = '#E8F5E9';

const GENDER_COLOR = { Male: '#1565C0', Female: '#C2185B' };
const GENDER_BG    = { Male: '#E3F2FD', Female: '#FCE4EC' };

const STATUS_COLOR = {
  Active:    '#2E7D32',
  Inactive:  '#E65100',
  Graduated: '#6A1B9A',
};
const STATUS_BG = {
  Active:    '#E8F5E9',
  Inactive:  '#FFF3E0',
  Graduated: '#F3E5F5',
};

// ── Stat card ─────────────────────────────────────────────────────────────────
function StatCard({ icon, iconColor, iconBg, label, value, linkLabel }) {
  return (
    <View style={styles.statCard}>
      <View style={[styles.statIcon, { backgroundColor: iconBg }]}>
        <Ionicons name={icon} size={22} color={iconColor} />
      </View>
      <Text style={styles.statLabel}>{label}</Text>
      <Text style={[styles.statValue, { color: iconColor }]}>{value}</Text>
      <View style={styles.statLink}>
        <Text style={styles.statLinkText}>{linkLabel ?? 'View Details'}</Text>
        <Ionicons name="arrow-forward" size={11} color={GREEN} />
      </View>
    </View>
  );
}

// ── Main screen ───────────────────────────────────────────────────────────────
export default function EnrollmentListScreen({ navigation }) {
  const [children,    setChildren]    = useState([]);
  const [filtered,    setFiltered]    = useState([]);
  const [search,      setSearch]      = useState('');
  const [genderF,     setGenderF]     = useState('All');
  const [statusF,     setStatusF]     = useState('All');
  const [yearF,       setYearF]       = useState('All Years');
  const [loading,     setLoading]     = useState(true);
  const [refreshing,  setRefreshing]  = useState(false);
  const [showFilters, setShowFilters] = useState(false);

  const CURRENT_YEAR = new Date().getFullYear();

  const fetchChildren = async () => {
    try {
      const res = await getChildren();
      setChildren(res.data);
      applyFilters(res.data, search, genderF, statusF, yearF);
    } catch {
      Alert.alert('Error', 'Failed to load enrollments.');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useFocusEffect(useCallback(() => { fetchChildren(); }, []));

  const applyFilters = (data, s, g, st, y) => {
    let r = data;
    if (s)           r = r.filter(c =>
      `${c.first_name} ${c.last_name}`.toLowerCase().includes(s.toLowerCase()) ||
      (c.guardian_name && c.guardian_name.toLowerCase().includes(s.toLowerCase())) ||
      (c.lrn && c.lrn.includes(s))
    );
    if (g  !== 'All')       r = r.filter(c => c.gender === g);
    if (st !== 'All')       r = r.filter(c => c.status === st);
    if (y  !== 'All Years') r = r.filter(c => String(c.enrollment_year) === y);
    setFiltered(r);
  };

  const onSearch = t  => { setSearch(t);  applyFilters(children, t, genderF, statusF, yearF); };
  const onGender = g  => { setGenderF(g); applyFilters(children, search, g, statusF, yearF); };
  const onStatus = s  => { setStatusF(s); applyFilters(children, search, genderF, s, yearF); };
  const onYear   = y  => { setYearF(y);   applyFilters(children, search, genderF, statusF, y); };

  const handleDelete = child => {
    Alert.alert(
      'Delete Enrollment',
      `Remove ${child.first_name} ${child.last_name}? This cannot be undone.`,
      [
        { text: 'Cancel', style: 'cancel' },
        { text: 'Delete', style: 'destructive', onPress: async () => {
          try { await deleteChild(child.id); fetchChildren(); }
          catch { Alert.alert('Error', 'Failed to delete.'); }
        }},
      ]
    );
  };

  if (loading) return <LoadingSpinner message="Loading enrollments..." />;

  // Computed stats
  const total     = children.length;
  const approved  = children.filter(c => c.status === 'Active').length;
  const pending   = children.filter(c => c.status === 'Inactive').length;
  const graduated = children.filter(c => c.status === 'Graduated').length;

  // Unique school years for filter
  const years = ['All Years', ...Array.from(new Set(children.map(c => String(c.enrollment_year)))).sort((a,b) => b-a)];

  return (
    <View style={styles.root}>
      {/* Page header */}
      <View style={styles.header}>
        <View>
          <Text style={styles.headerTitle}>Enrollment Dashboard</Text>
          <Text style={styles.headerBreadcrumb}>Dashboard › Enrollment</Text>
        </View>
        <TouchableOpacity
          style={styles.newBtn}
          onPress={() => navigation.navigate('EnrollmentForm', { mode: 'add' })}
        >
          <Ionicons name="add" size={16} color="#fff" />
          <Text style={styles.newBtnText}>+ New Enrollment</Text>
        </TouchableOpacity>
      </View>

      <ScrollView
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => { setRefreshing(true); fetchChildren(); }} colors={[GREEN]} />}
      >
        {/* Stat cards row 1 */}
        <View style={styles.statsRow}>
          <StatCard icon="checkmark-circle-outline" iconColor={GREEN}      iconBg={GREEN_LITE}  label="APPROVED ENROLLMENTS" value={approved}  linkLabel="View Approved" />
          <StatCard icon="people-outline"           iconColor="#1565C0"    iconBg="#E3F2FD"     label="TOTAL STUDENTS"       value={total}     linkLabel="View All" />
        </View>
        <View style={styles.statsRow}>
          <StatCard icon="time-outline"             iconColor="#E65100"    iconBg="#FFF3E0"     label="PENDING ENROLLMENTS"  value={pending}   linkLabel="View Details" />
          <StatCard icon="school-outline"           iconColor="#6A1B9A"    iconBg="#F3E5F5"     label="TOTAL GRADUATED"      value={graduated} linkLabel="View Details" />
        </View>

        {/* Filter toolbar */}
        <View style={styles.toolBar}>
          {/* School year picker */}
          <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.yearScroll}>
            {years.map(y => (
              <TouchableOpacity
                key={y}
                style={[styles.yearChip, yearF === y && styles.yearChipActive]}
                onPress={() => onYear(y)}
              >
                <Text style={[styles.yearChipText, yearF === y && styles.yearChipTextActive]}>{y}</Text>
              </TouchableOpacity>
            ))}
          </ScrollView>
        </View>

        {/* Search + filter row */}
        <View style={styles.searchRow}>
          <Text style={styles.showLabel}>
            Show <Text style={styles.showCount}>{filtered.length}</Text> entries
          </Text>
          <View style={styles.searchWrap}>
            <Ionicons name="search-outline" size={16} color="#90A4AE" />
            <TextInput
              style={styles.searchInput}
              placeholder="Search child or guardian..."
              placeholderTextColor="#B0BEC5"
              value={search}
              onChangeText={onSearch}
            />
            {search ? (
              <TouchableOpacity onPress={() => onSearch('')}>
                <Ionicons name="close-circle" size={16} color="#B0BEC5" />
              </TouchableOpacity>
            ) : null}
          </View>
          <TouchableOpacity
            style={[styles.filterBtn, showFilters && styles.filterBtnActive]}
            onPress={() => setShowFilters(f => !f)}
          >
            <Ionicons name="filter-outline" size={16} color={showFilters ? '#fff' : GREEN} />
            <Text style={[styles.filterBtnText, showFilters && { color: '#fff' }]}>Filters</Text>
          </TouchableOpacity>
        </View>

        {/* Expanded filters */}
        {showFilters && (
          <View style={styles.filterPanel}>
            <Text style={styles.filterLabel}>Gender</Text>
            <View style={styles.chipRow}>
              {['All', 'Male', 'Female'].map(g => (
                <TouchableOpacity key={g} style={[styles.chip, genderF === g && styles.chipActive]} onPress={() => onGender(g)}>
                  <Text style={[styles.chipText, genderF === g && styles.chipTextActive]}>{g === 'All' ? 'All Students' : g}</Text>
                </TouchableOpacity>
              ))}
            </View>
            <Text style={styles.filterLabel}>Status</Text>
            <View style={styles.chipRow}>
              {['All', 'Active', 'Inactive', 'Graduated'].map(s => (
                <TouchableOpacity key={s} style={[styles.chip, statusF === s && styles.chipActive]} onPress={() => onStatus(s)}>
                  <Text style={[styles.chipText, statusF === s && styles.chipTextActive]}>{s === 'All' ? 'All Status' : s}</Text>
                </TouchableOpacity>
              ))}
            </View>
          </View>
        )}

        {/* Table */}
        <View style={styles.tableWrap}>
          <ScrollView horizontal showsHorizontalScrollIndicator={false}>
            <View>
              {/* Table header */}
              <View style={styles.tableHeader}>
                <Text style={[styles.headCell, { width: 60 }]}>ID</Text>
                <Text style={[styles.headCell, { width: 36 }]}>Photo</Text>
                <Text style={[styles.headCell, { width: 120 }]}>Child Name</Text>
                <Text style={[styles.headCell, { width: 100 }]}>Date of Birth</Text>
                <Text style={[styles.headCell, { width: 36 }]}>Age</Text>
                <Text style={[styles.headCell, { width: 68 }]}>Gender</Text>
                <Text style={[styles.headCell, { width: 110 }]}>Guardian</Text>
                <Text style={[styles.headCell, { width: 100 }]}>Date Enrolled</Text>
                <Text style={[styles.headCell, { width: 80 }]}>School Year</Text>
                <Text style={[styles.headCell, { width: 80 }]}>Status</Text>
                <Text style={[styles.headCell, { width: 90 }]}>Actions</Text>
              </View>

              {/* Rows */}
              {filtered.length === 0 ? (
                <View style={{ padding: 32, alignItems: 'center' }}>
                  <Ionicons name="document-outline" size={40} color="#B0BEC5" />
                  <Text style={{ color: '#90A4AE', fontSize: 14, marginTop: 8 }}>No enrollments found.</Text>
                </View>
              ) : (
                filtered.map((item, index) => {
                  const enrId  = `ENR-${String(item.id).padStart(3, '0')}`;
                  const syLabel = `${item.enrollment_year} - ${item.enrollment_year + 1}`;
                  return (
                    <View key={item.id} style={[styles.tableRow, index % 2 === 0 && styles.tableRowAlt]}>

                      {/* ID */}
                      <Text style={[styles.cell, { width: 60, color: GREEN, fontWeight: '700' }]}>{enrId}</Text>

                      {/* Avatar */}
                      <View style={{ width: 36, alignItems: 'center', justifyContent: 'center' }}>
                        <View style={[styles.avatar, { backgroundColor: GENDER_BG[item.gender] ?? '#F5F5F5' }]}>
                          <Text style={[styles.avatarText, { color: GENDER_COLOR[item.gender] ?? '#607D8B' }]}>
                            {item.first_name[0]}{item.last_name[0]}
                          </Text>
                        </View>
                      </View>

                      {/* Name + diagnosis/notes */}
                      <TouchableOpacity
                        style={{ width: 120, paddingHorizontal: 4, justifyContent: 'center' }}
                        onPress={() => navigation.navigate('ChildProfile', { childId: item.id })}
                      >
                        <Text style={styles.nameLink} numberOfLines={2}>
                          {item.first_name}{item.middle_name ? ' ' + item.middle_name[0] + '.' : ''} {item.last_name}
                        </Text>
                        {item.notes ? (
                          <Text style={styles.nameNote} numberOfLines={1}>{item.notes}</Text>
                        ) : null}
                      </TouchableOpacity>

                      {/* DOB */}
                      <Text style={[styles.cell, { width: 100, fontSize: 11 }]} numberOfLines={2}>{item.birth_date}</Text>

                      {/* Age */}
                      <Text style={[styles.cell, { width: 36, textAlign: 'center' }]}>{item.age}</Text>

                      {/* Gender badge */}
                      <View style={{ width: 68, alignItems: 'center', justifyContent: 'center' }}>
                        <View style={[styles.genderBadge, { backgroundColor: GENDER_BG[item.gender] }]}>
                          <Text style={[styles.genderText, { color: GENDER_COLOR[item.gender] }]}>{item.gender}</Text>
                        </View>
                      </View>

                      {/* Guardian */}
                      <View style={{ width: 110, paddingHorizontal: 4, justifyContent: 'center' }}>
                        <Text style={styles.guardianName} numberOfLines={1}>{item.guardian_name}</Text>
                        {item.guardian_relation
                          ? <Text style={styles.guardianRel}>({item.guardian_relation})</Text>
                          : null}
                      </View>

                      {/* Date Enrolled */}
                      <Text style={[styles.cell, { width: 100, fontSize: 11 }]} numberOfLines={2}>
                        {item.enrollment_date ?? '—'}
                      </Text>

                      {/* School Year */}
                      <Text style={[styles.cell, { width: 80, fontSize: 11 }]}>{syLabel}</Text>

                      {/* Status badge */}
                      <View style={{ width: 80, alignItems: 'center', justifyContent: 'center' }}>
                        <View style={[styles.statusBadge, { backgroundColor: STATUS_BG[item.status] ?? '#F5F5F5' }]}>
                          <Text style={[styles.statusText, { color: STATUS_COLOR[item.status] ?? '#607D8B' }]}>
                            {item.status === 'Active' ? 'Enrolled' : item.status}
                          </Text>
                        </View>
                      </View>

                      {/* Actions */}
                      <View style={{ width: 90, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 2 }}>
                        <TouchableOpacity
                          style={styles.actionBtn}
                          onPress={() => navigation.navigate('ChildProfile', { childId: item.id })}
                        >
                          <Ionicons name="eye-outline" size={16} color="#1565C0" />
                        </TouchableOpacity>
                        <TouchableOpacity
                          style={styles.actionBtn}
                          onPress={() => navigation.navigate('EnrollmentForm', { mode: 'edit', childId: item.id })}
                        >
                          <Ionicons name="create-outline" size={16} color={GREEN} />
                        </TouchableOpacity>
                        <TouchableOpacity style={styles.actionBtn} onPress={() => handleDelete(item)}>
                          <Ionicons name="trash-outline" size={16} color="#C62828" />
                        </TouchableOpacity>
                      </View>
                    </View>
                  );
                })
              )}
            </View>
          </ScrollView>
        </View>

        <View style={{ height: 24 }} />
      </ScrollView>

      {/* FAB */}
      <TouchableOpacity
        style={styles.fab}
        onPress={() => navigation.navigate('EnrollmentForm', { mode: 'add' })}
      >
        <Ionicons name="add" size={28} color="#fff" />
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: '#F5F9FF' },

  /* Header */
  header: {
    backgroundColor: '#fff',
    paddingTop: 52, paddingBottom: 14,
    paddingHorizontal: 16,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-end',
    borderBottomWidth: 1, borderBottomColor: '#E8F5E9',
    elevation: 2,
  },
  headerTitle:      { fontSize: 22, fontWeight: '800', color: '#1A237E' },
  headerBreadcrumb: { fontSize: 11, color: '#90A4AE', marginTop: 2 },
  newBtn: {
    flexDirection: 'row', alignItems: 'center', gap: 4,
    backgroundColor: GREEN, borderRadius: 10,
    paddingHorizontal: 14, paddingVertical: 9, elevation: 2,
  },
  newBtnText: { color: '#fff', fontSize: 13, fontWeight: '700' },

  /* Stats */
  statsRow: { flexDirection: 'row', paddingHorizontal: 12, paddingTop: 12, gap: 10 },
  statCard: {
    flex: 1, backgroundColor: '#fff', borderRadius: 14,
    padding: 14, elevation: 2,
    shadowColor: '#000', shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.07, shadowRadius: 3,
  },
  statIcon:      { width: 42, height: 42, borderRadius: 10, alignItems: 'center', justifyContent: 'center', marginBottom: 8 },
  statLabel:     { fontSize: 10, fontWeight: '700', color: '#90A4AE', textTransform: 'uppercase', letterSpacing: 0.5 },
  statValue:     { fontSize: 30, fontWeight: '900', marginTop: 2 },
  statLink:      { flexDirection: 'row', alignItems: 'center', gap: 3, marginTop: 8 },
  statLinkText:  { fontSize: 11, color: GREEN, fontWeight: '600' },

  /* Toolbar */
  toolBar:    { paddingHorizontal: 12, paddingTop: 14 },
  yearScroll: { maxHeight: 36, flexGrow: 0 },
  yearChip: {
    paddingHorizontal: 12, paddingVertical: 6, borderRadius: 20,
    backgroundColor: '#fff', borderWidth: 1, borderColor: '#E0E0E0', marginRight: 8,
  },
  yearChipActive:    { backgroundColor: GREEN, borderColor: GREEN },
  yearChipText:      { fontSize: 12, color: '#546E7A', fontWeight: '600' },
  yearChipTextActive:{ color: '#fff' },

  /* Search row */
  searchRow: {
    flexDirection: 'row', alignItems: 'center',
    paddingHorizontal: 12, paddingTop: 10, paddingBottom: 8, gap: 8,
  },
  showLabel:  { fontSize: 12, color: '#78909C', whiteSpace: 'nowrap' },
  showCount:  { fontWeight: '700', color: '#1A237E' },
  searchWrap: {
    flex: 1, flexDirection: 'row', alignItems: 'center', gap: 6,
    backgroundColor: '#fff', borderRadius: 10, borderWidth: 1,
    borderColor: '#E0E0E0', paddingHorizontal: 10, height: 40,
  },
  searchInput: { flex: 1, fontSize: 13, color: '#263238' },
  filterBtn: {
    flexDirection: 'row', alignItems: 'center', gap: 4,
    backgroundColor: GREEN_LITE, borderRadius: 10, borderWidth: 1,
    borderColor: GREEN, paddingHorizontal: 10, height: 40,
  },
  filterBtnActive:  { backgroundColor: GREEN },
  filterBtnText:    { fontSize: 12, color: GREEN, fontWeight: '600' },

  /* Filter panel */
  filterPanel: {
    backgroundColor: '#fff', marginHorizontal: 12, borderRadius: 12,
    padding: 14, marginBottom: 8, elevation: 1,
  },
  filterLabel: { fontSize: 11, fontWeight: '700', color: '#78909C', marginBottom: 6, textTransform: 'uppercase' },
  chipRow:     { flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginBottom: 10 },
  chip: { paddingHorizontal: 12, paddingVertical: 5, borderRadius: 20, backgroundColor: GREEN_LITE },
  chipActive:    { backgroundColor: GREEN },
  chipText:      { fontSize: 12, color: GREEN, fontWeight: '600' },
  chipTextActive:{ color: '#fff' },

  /* Table */
  tableWrap: {
    marginHorizontal: 12, backgroundColor: '#fff',
    borderRadius: 14, overflow: 'hidden', elevation: 2,
    shadowColor: '#000', shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.07, shadowRadius: 3,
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

  nameLink: { fontSize: 12, color: GREEN, fontWeight: '700', paddingHorizontal: 4 },
  nameNote: { fontSize: 10, color: '#90A4AE', paddingHorizontal: 4, marginTop: 1 },

  genderBadge: { paddingHorizontal: 7, paddingVertical: 3, borderRadius: 20 },
  genderText:  { fontSize: 10, fontWeight: '700' },

  guardianName: { fontSize: 11, color: '#263238', fontWeight: '600', paddingHorizontal: 4 },
  guardianRel:  { fontSize: 10, color: '#90A4AE', paddingHorizontal: 4 },

  statusBadge: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: 20 },
  statusText:  { fontSize: 11, fontWeight: '700' },

  actionBtn: { padding: 5 },

  /* FAB */
  fab: {
    position: 'absolute', right: 20, bottom: 24,
    width: 56, height: 56, borderRadius: 28,
    backgroundColor: GREEN, alignItems: 'center', justifyContent: 'center',
    elevation: 6, shadowColor: GREEN,
    shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.4, shadowRadius: 6,
  },
});
