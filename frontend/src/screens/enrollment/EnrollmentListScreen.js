import React, { useState, useCallback } from 'react';
import {
  View, Text, FlatList, TextInput, TouchableOpacity,
  StyleSheet, RefreshControl, Alert, ScrollView,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useFocusEffect } from '@react-navigation/native';

import { getChildren, deleteChild, updateChildStatus } from '../../services/api';
import EmptyState     from '../../components/EmptyState';
import LoadingSpinner from '../../components/LoadingSpinner';

const GREEN      = '#388E3C';
const GREEN_DARK = '#2E7D32';
const GREEN_LITE = '#E8F5E9';

const GENDER_COLOR  = { Male: '#1565C0', Female: '#C2185B' };
const GENDER_BG     = { Male: '#E3F2FD', Female: '#FCE4EC' };
const STATUS_COLOR  = { Active: '#2E7D32', Inactive: '#E65100', Graduated: '#6A1B9A' };

// ── Stat card ─────────────────────────────────────────────────────────────────
function StatCard({ icon, iconColor, iconBg, label, value, sub }) {
  return (
    <View style={styles.statCard}>
      <View style={[styles.statIcon, { backgroundColor: iconBg }]}>
        <Ionicons name={icon} size={22} color={iconColor} />
      </View>
      <View style={styles.statInfo}>
        <Text style={styles.statLabel}>{label}</Text>
        <Text style={[styles.statValue, { color: iconColor }]}>{value}</Text>
        {sub ? <Text style={styles.statSub}>{sub}</Text> : null}
      </View>
      <View style={styles.statFooter}>
        <Text style={styles.statLink}>View Details</Text>
        <Ionicons name="arrow-forward" size={11} color={GREEN} />
      </View>
    </View>
  );
}

// ── Main screen ───────────────────────────────────────────────────────────────
export default function EnrollmentListScreen({ navigation }) {
  const [children,   setChildren]   = useState([]);
  const [filtered,   setFiltered]   = useState([]);
  const [search,     setSearch]     = useState('');
  const [genderF,    setGenderF]    = useState('All');
  const [statusF,    setStatusF]    = useState('All');
  const [loading,    setLoading]    = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [showFilters, setShowFilters] = useState(false);

  const fetchChildren = async () => {
    try {
      const res = await getChildren();
      setChildren(res.data);
      applyFilters(res.data, search, genderF, statusF);
    } catch {
      Alert.alert('Error', 'Failed to load children.');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useFocusEffect(useCallback(() => { fetchChildren(); }, []));

  const applyFilters = (data, s, g, st) => {
    let r = data;
    if (s)         r = r.filter(c => `${c.first_name} ${c.last_name}`.toLowerCase().includes(s.toLowerCase()) || (c.lrn && c.lrn.includes(s)));
    if (g  !== 'All') r = r.filter(c => c.gender === g);
    if (st !== 'All') r = r.filter(c => c.status === st);
    setFiltered(r);
  };

  const onSearch = t => { setSearch(t);  applyFilters(children, t, genderF, statusF); };
  const onGender = g => { setGenderF(g); applyFilters(children, search, g, statusF); };
  const onStatus = s => { setStatusF(s); applyFilters(children, search, genderF, s); };

  const handleDelete = child => {
    Alert.alert('Delete Record', `Remove ${child.first_name} ${child.last_name}? This cannot be undone.`, [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Delete', style: 'destructive', onPress: async () => {
        try { await deleteChild(child.id); fetchChildren(); }
        catch { Alert.alert('Error', 'Failed to delete.'); }
      }},
    ]);
  };

  if (loading) return <LoadingSpinner message="Loading children..." />;

  // Computed stats
  const total  = children.length;
  const male   = children.filter(c => c.gender === 'Male').length;
  const female = children.filter(c => c.gender === 'Female').length;
  const avgAge = total > 0
    ? (children.reduce((s, c) => s + (c.age || 0), 0) / total).toFixed(1)
    : '—';

  const renderItem = ({ item, index }) => {
    const chId = `CH-${String(item.id).padStart(3, '0')}`;
    return (
      <View style={[styles.tableRow, index % 2 === 0 && styles.tableRowAlt]}>
        {/* ID */}
        <Text style={[styles.cell, styles.cellId]}>{chId}</Text>

        {/* Avatar / Photo */}
        <View style={[styles.cellAvatar, { backgroundColor: GENDER_BG[item.gender] ?? '#F5F5F5' }]}>
          <Text style={[styles.cellAvatarText, { color: GENDER_COLOR[item.gender] ?? '#607D8B' }]}>
            {item.first_name[0]}{item.last_name[0]}
          </Text>
        </View>

        {/* Full Name */}
        <TouchableOpacity
          style={styles.cellName}
          onPress={() => navigation.navigate('ChildProfile', { childId: item.id })}
        >
          <Text style={styles.cellNameText} numberOfLines={2}>
            {item.first_name} {item.middle_name ? item.middle_name[0] + '. ' : ''}{item.last_name}
          </Text>
        </TouchableOpacity>

        {/* DOB */}
        <Text style={[styles.cell, styles.cellDob]} numberOfLines={2}>{item.birth_date}</Text>

        {/* Age */}
        <Text style={[styles.cell, styles.cellAge]}>{item.age}</Text>

        {/* Gender */}
        <View style={styles.cellGenderWrap}>
          <View style={[styles.genderBadge, { backgroundColor: GENDER_BG[item.gender] }]}>
            <Text style={[styles.genderBadgeText, { color: GENDER_COLOR[item.gender] }]}>
              {item.gender}
            </Text>
          </View>
        </View>

        {/* Guardian */}
        <View style={styles.cellGuardian}>
          <Text style={styles.cellGuardianName} numberOfLines={1}>{item.guardian_name}</Text>
          {item.guardian_relation
            ? <Text style={styles.cellGuardianRel}>({item.guardian_relation})</Text>
            : null}
        </View>

        {/* Status */}
        <View style={styles.cellStatusWrap}>
          <View style={[styles.statusDot, { backgroundColor: STATUS_COLOR[item.status] }]} />
          <Text style={[styles.statusText, { color: STATUS_COLOR[item.status] }]}>{item.status}</Text>
        </View>

        {/* Actions */}
        <View style={styles.cellActions}>
          <TouchableOpacity
            style={styles.actionBtn}
            onPress={() => navigation.navigate('ChildProfile', { childId: item.id })}
          >
            <Ionicons name="eye-outline" size={15} color="#1565C0" />
          </TouchableOpacity>
          <TouchableOpacity
            style={styles.actionBtn}
            onPress={() => navigation.navigate('EnrollmentForm', { mode: 'edit', childId: item.id })}
          >
            <Ionicons name="create-outline" size={15} color={GREEN} />
          </TouchableOpacity>
          <TouchableOpacity style={styles.actionBtn} onPress={() => handleDelete(item)}>
            <Ionicons name="trash-outline" size={15} color="#C62828" />
          </TouchableOpacity>
        </View>
      </View>
    );
  };

  return (
    <View style={styles.root}>

      {/* Green top header */}
      <View style={styles.header}>
        <View>
          <Text style={styles.headerTitle}>Child Information</Text>
          <Text style={styles.headerBreadcrumb}>Dashboard › Child Information</Text>
        </View>
        <TouchableOpacity
          style={styles.addBtn}
          onPress={() => navigation.navigate('EnrollmentForm', { mode: 'add' })}
        >
          <Ionicons name="add" size={16} color="#fff" />
          <Text style={styles.addBtnText}>Add New Child</Text>
        </TouchableOpacity>
      </View>

      <ScrollView
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => { setRefreshing(true); fetchChildren(); }} colors={[GREEN]} />}
      >
        {/* Stat cards */}
        <View style={styles.statsRow}>
          <StatCard icon="people-outline"  iconColor={GREEN}      iconBg={GREEN_LITE}  label="TOTAL CHILDREN"  value={total} />
          <StatCard icon="male-outline"    iconColor="#1565C0"    iconBg="#E3F2FD"     label="MALE"            value={male} />
        </View>
        <View style={styles.statsRow}>
          <StatCard icon="female-outline"  iconColor="#C2185B"    iconBg="#FCE4EC"     label="FEMALE"          value={female} />
          <StatCard icon="location-outline" iconColor="#E65100"   iconBg="#FFF3E0"     label="AVERAGE AGE"     value={avgAge} sub="years" />
        </View>

        {/* Search + filter bar */}
        <View style={styles.toolBar}>
          <Text style={styles.showLabel}>Show <Text style={styles.showCount}>{filtered.length}</Text> entries</Text>
          <View style={styles.searchWrap}>
            <Ionicons name="search-outline" size={16} color="#90A4AE" />
            <TextInput
              style={styles.searchInput}
              placeholder="Search child..."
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
          <TouchableOpacity style={styles.filterToggle} onPress={() => setShowFilters(f => !f)}>
            <Ionicons name="filter-outline" size={18} color={showFilters ? '#fff' : GREEN} />
          </TouchableOpacity>
        </View>

        {/* Filter chips */}
        {showFilters && (
          <View style={styles.filterPanel}>
            <Text style={styles.filterLabel}>Gender</Text>
            <View style={styles.chipRow}>
              {['All', 'Male', 'Female'].map(g => (
                <TouchableOpacity key={g} style={[styles.chip, genderF === g && styles.chipActive]} onPress={() => onGender(g)}>
                  <Text style={[styles.chipText, genderF === g && styles.chipTextActive]}>{g}</Text>
                </TouchableOpacity>
              ))}
            </View>
            <Text style={styles.filterLabel}>Status</Text>
            <View style={styles.chipRow}>
              {['All', 'Active', 'Inactive', 'Graduated'].map(s => (
                <TouchableOpacity key={s} style={[styles.chip, statusF === s && styles.chipActive]} onPress={() => onStatus(s)}>
                  <Text style={[styles.chipText, statusF === s && styles.chipTextActive]}>{s}</Text>
                </TouchableOpacity>
              ))}
            </View>
          </View>
        )}

        {/* Table */}
        <View style={styles.tableContainer}>
          {/* Table header */}
          <ScrollView horizontal showsHorizontalScrollIndicator={false}>
            <View>
              <View style={styles.tableHeader}>
                <Text style={[styles.headCell, styles.cellId]}>ID</Text>
                <Text style={[styles.headCell, { width: 40 }]}>Photo</Text>
                <Text style={[styles.headCell, styles.cellName]}>Full Name</Text>
                <Text style={[styles.headCell, styles.cellDob]}>Date of Birth</Text>
                <Text style={[styles.headCell, styles.cellAge]}>Age</Text>
                <Text style={[styles.headCell, { width: 68 }]}>Gender</Text>
                <Text style={[styles.headCell, styles.cellGuardian]}>Guardian</Text>
                <Text style={[styles.headCell, { width: 72 }]}>Status</Text>
                <Text style={[styles.headCell, { width: 90 }]}>Actions</Text>
              </View>

              {filtered.length === 0 ? (
                <View style={{ padding: 32, alignItems: 'center' }}>
                  <Text style={{ color: '#90A4AE', fontSize: 14 }}>No records found.</Text>
                </View>
              ) : (
                filtered.map((item, index) => (
                  <View key={item.id} style={[styles.tableRow, index % 2 === 0 && styles.tableRowAlt]}>
                    <Text style={[styles.cell, styles.cellId]}>CH-{String(item.id).padStart(3,'0')}</Text>

                    <View style={{ width: 40, alignItems: 'center', justifyContent: 'center' }}>
                      <View style={[styles.cellAvatar, { backgroundColor: GENDER_BG[item.gender] ?? '#F5F5F5' }]}>
                        <Text style={[styles.cellAvatarText, { color: GENDER_COLOR[item.gender] ?? '#607D8B' }]}>
                          {item.first_name[0]}{item.last_name[0]}
                        </Text>
                      </View>
                    </View>

                    <TouchableOpacity
                      style={styles.cellName}
                      onPress={() => navigation.navigate('ChildProfile', { childId: item.id })}
                    >
                      <Text style={styles.cellNameText} numberOfLines={2}>
                        {item.first_name}{item.middle_name ? ' ' + item.middle_name[0] + '.' : ''} {item.last_name}
                      </Text>
                    </TouchableOpacity>

                    <Text style={[styles.cell, styles.cellDob]} numberOfLines={2}>{item.birth_date}</Text>
                    <Text style={[styles.cell, styles.cellAge]}>{item.age}</Text>

                    <View style={{ width: 68, alignItems: 'center', justifyContent: 'center' }}>
                      <View style={[styles.genderBadge, { backgroundColor: GENDER_BG[item.gender] }]}>
                        <Text style={[styles.genderBadgeText, { color: GENDER_COLOR[item.gender] }]}>{item.gender}</Text>
                      </View>
                    </View>

                    <View style={styles.cellGuardian}>
                      <Text style={styles.cellGuardianName} numberOfLines={1}>{item.guardian_name}</Text>
                      {item.guardian_relation
                        ? <Text style={styles.cellGuardianRel}>({item.guardian_relation})</Text>
                        : null}
                    </View>

                    <View style={{ width: 72, flexDirection: 'row', alignItems: 'center', paddingHorizontal: 4 }}>
                      <View style={[styles.statusDot, { backgroundColor: STATUS_COLOR[item.status] }]} />
                      <Text style={[styles.statusText, { color: STATUS_COLOR[item.status] }]} numberOfLines={1}>
                        {item.status}
                      </Text>
                    </View>

                    <View style={styles.cellActions}>
                      <TouchableOpacity style={styles.actionBtn} onPress={() => navigation.navigate('ChildProfile', { childId: item.id })}>
                        <Ionicons name="eye-outline" size={15} color="#1565C0" />
                      </TouchableOpacity>
                      <TouchableOpacity style={styles.actionBtn} onPress={() => navigation.navigate('EnrollmentForm', { mode: 'edit', childId: item.id })}>
                        <Ionicons name="create-outline" size={15} color={GREEN} />
                      </TouchableOpacity>
                      <TouchableOpacity style={styles.actionBtn} onPress={() => handleDelete(item)}>
                        <Ionicons name="trash-outline" size={15} color="#C62828" />
                      </TouchableOpacity>
                    </View>
                  </View>
                ))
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
    borderBottomWidth: 1,
    borderBottomColor: '#E8F5E9',
    elevation: 2,
  },
  headerTitle:      { fontSize: 22, fontWeight: '800', color: '#1A237E' },
  headerBreadcrumb: { fontSize: 11, color: '#90A4AE', marginTop: 2 },
  addBtn: {
    flexDirection: 'row', alignItems: 'center', gap: 5,
    backgroundColor: GREEN, borderRadius: 10,
    paddingHorizontal: 14, paddingVertical: 9,
    elevation: 2,
  },
  addBtnText: { color: '#fff', fontSize: 13, fontWeight: '700' },

  /* Stat cards */
  statsRow: { flexDirection: 'row', paddingHorizontal: 12, paddingTop: 12, gap: 10 },
  statCard: {
    flex: 1, backgroundColor: '#fff', borderRadius: 14,
    padding: 14, elevation: 2,
    shadowColor: '#000', shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.07, shadowRadius: 3,
  },
  statIcon: {
    width: 42, height: 42, borderRadius: 10,
    alignItems: 'center', justifyContent: 'center', marginBottom: 8,
  },
  statInfo:  { flex: 1 },
  statLabel: { fontSize: 10, fontWeight: '700', color: '#90A4AE', letterSpacing: 0.5, textTransform: 'uppercase' },
  statValue: { fontSize: 30, fontWeight: '900', marginTop: 2 },
  statSub:   { fontSize: 11, color: '#90A4AE' },
  statFooter:{ flexDirection: 'row', alignItems: 'center', gap: 3, marginTop: 8 },
  statLink:  { fontSize: 11, color: GREEN, fontWeight: '600' },

  /* Toolbar */
  toolBar: {
    flexDirection: 'row', alignItems: 'center',
    paddingHorizontal: 12, paddingTop: 14, paddingBottom: 8, gap: 8,
  },
  showLabel: { fontSize: 12, color: '#78909C' },
  showCount: { fontWeight: '700', color: '#1A237E' },
  searchWrap: {
    flex: 1, flexDirection: 'row', alignItems: 'center', gap: 6,
    backgroundColor: '#fff', borderRadius: 10, borderWidth: 1, borderColor: '#E0E0E0',
    paddingHorizontal: 10, height: 40,
  },
  searchInput: { flex: 1, fontSize: 13, color: '#263238' },
  filterToggle: {
    width: 40, height: 40, borderRadius: 10,
    backgroundColor: GREEN_LITE, borderWidth: 1, borderColor: GREEN,
    alignItems: 'center', justifyContent: 'center',
  },

  /* Filter panel */
  filterPanel: {
    backgroundColor: '#fff', marginHorizontal: 12, borderRadius: 12,
    padding: 14, marginBottom: 8, elevation: 1,
  },
  filterLabel: { fontSize: 11, fontWeight: '700', color: '#78909C', marginBottom: 6, textTransform: 'uppercase' },
  chipRow:     { flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginBottom: 10 },
  chip: {
    paddingHorizontal: 12, paddingVertical: 5, borderRadius: 20,
    backgroundColor: '#E8F5E9',
  },
  chipActive:    { backgroundColor: GREEN },
  chipText:      { fontSize: 12, color: GREEN, fontWeight: '600' },
  chipTextActive:{ color: '#fff' },

  /* Table */
  tableContainer: {
    marginHorizontal: 12, backgroundColor: '#fff',
    borderRadius: 14, overflow: 'hidden', elevation: 2,
    shadowColor: '#000', shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.07, shadowRadius: 3,
  },
  tableHeader: {
    flexDirection: 'row', backgroundColor: GREEN,
    paddingVertical: 11, paddingHorizontal: 4,
  },
  headCell: { fontSize: 11, fontWeight: '800', color: '#fff', textTransform: 'uppercase', letterSpacing: 0.3, paddingHorizontal: 4 },

  tableRow:    { flexDirection: 'row', paddingVertical: 10, paddingHorizontal: 4, alignItems: 'center', borderTopWidth: 1, borderColor: '#F5F9FF' },
  tableRowAlt: { backgroundColor: '#FAFAFA' },

  cell:    { fontSize: 12, color: '#263238', paddingHorizontal: 4 },
  cellId:  { width: 54, color: GREEN, fontWeight: '700' },
  cellDob: { width: 90, fontSize: 11 },
  cellAge: { width: 32, textAlign: 'center' },

  cellAvatar: {
    width: 30, height: 30, borderRadius: 15,
    alignItems: 'center', justifyContent: 'center',
  },
  cellAvatarText: { fontSize: 11, fontWeight: '800' },

  cellName:     { width: 110, paddingHorizontal: 4, justifyContent: 'center' },
  cellNameText: { fontSize: 12, color: GREEN, fontWeight: '700' },

  genderBadge: {
    paddingHorizontal: 7, paddingVertical: 3, borderRadius: 20,
  },
  genderBadgeText: { fontSize: 10, fontWeight: '700' },

  cellGuardian:    { width: 110, paddingHorizontal: 4, justifyContent: 'center' },
  cellGuardianName:{ fontSize: 11, color: '#263238', fontWeight: '600' },
  cellGuardianRel: { fontSize: 10, color: '#90A4AE' },

  statusDot:  { width: 7, height: 7, borderRadius: 4, marginRight: 4 },
  statusText: { fontSize: 11, fontWeight: '700' },

  cellActions: { width: 90, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 2 },
  actionBtn:   { padding: 5 },

  /* FAB */
  fab: {
    position: 'absolute', right: 20, bottom: 24,
    width: 56, height: 56, borderRadius: 28,
    backgroundColor: GREEN, alignItems: 'center', justifyContent: 'center',
    elevation: 6, shadowColor: GREEN,
    shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.4, shadowRadius: 6,
  },
});
