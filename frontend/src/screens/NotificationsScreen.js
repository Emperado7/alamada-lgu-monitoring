import React, { useState, useCallback } from 'react';
import {
  View, Text, ScrollView, TouchableOpacity,
  StyleSheet, Alert, TextInput, RefreshControl,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useFocusEffect } from '@react-navigation/native';

import { getChildren, updateChildStatus } from '../services/api';
import LoadingSpinner from '../components/LoadingSpinner';

const GREEN      = '#388E3C';
const GREEN_LITE = '#E8F5E9';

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

// ── Notification row ──────────────────────────────────────────────────────────
function NotifRow({ notif, onRead, onDelete }) {
  const typeStyle = NOTIF_TYPES[notif.type] ?? NOTIF_TYPES.info;
  return (
    <TouchableOpacity
      style={[styles.notifRow, !notif.read && styles.notifRowUnread]}
      onPress={() => onRead(notif.id)}
      activeOpacity={0.8}
    >
      <View style={[styles.notifIcon, { backgroundColor: typeStyle.bg }]}>
        <Ionicons name={typeStyle.icon} size={18} color={typeStyle.color} />
      </View>
      <View style={styles.notifBody}>
        <View style={styles.notifTitleRow}>
          <Text style={styles.notifTitle} numberOfLines={1}>{notif.title}</Text>
          {!notif.read && <View style={styles.unreadDot} />}
        </View>
        <Text style={styles.notifMessage} numberOfLines={2}>{notif.message}</Text>
        <Text style={styles.notifTime}>{notif.time}</Text>
      </View>
      <View style={[styles.notifBadge, { backgroundColor: typeStyle.bg }]}>
        <Text style={[styles.notifBadgeText, { color: typeStyle.color }]}>{notif.type}</Text>
      </View>
    </TouchableOpacity>
  );
}

const NOTIF_TYPES = {
  Enrollment: { icon: 'person-add-outline',   color: GREEN,     bg: GREEN_LITE  },
  Attendance: { icon: 'calendar-outline',      color: '#E65100', bg: '#FFF3E0'   },
  Report:     { icon: 'document-text-outline', color: '#1565C0', bg: '#E3F2FD'   },
  System:     { icon: 'settings-outline',      color: '#6A1B9A', bg: '#F3E5F5'   },
  info:       { icon: 'information-circle-outline', color: '#0288D1', bg: '#E1F5FE' },
};

// ── Main screen ───────────────────────────────────────────────────────────────
export default function NotificationsScreen() {
  const now = new Date();
  const dateStr = (d) => d.toLocaleDateString('en-US', { month: 'short', day: '2-digit', year: 'numeric' });

  const [loading,    setLoading]    = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [search,     setSearch]     = useState('');
  const [typeFilter, setTypeFilter] = useState('All Types');
  const [statusFilter, setStatusFilter] = useState('All Status');
  const [showFilters, setShowFilters] = useState(false);

  // Pending enrollments (fetched from API)
  const [pendingChildren, setPendingChildren] = useState([]);

  // Local notifications list (simulated from real data)
  const [notifications, setNotifications] = useState([]);

  const fetchData = async () => {
    try {
      const res = await getChildren({ status: 'Inactive' });
      const inactive = res.data.slice(0, 5); // show up to 5 pending
      setPendingChildren(inactive);

      // Build notification feed from real data
      const notifs = [
        ...inactive.map((c, i) => ({
          id:      100 + i,
          type:    'Enrollment',
          title:   'New Enrollment',
          message: `${c.first_name} ${c.last_name} has been enrolled.`,
          time:    dateStr(now),
          read:    false,
        })),
        {
          id: 200, type: 'Attendance',
          title: 'Attendance Recorded',
          message: 'Children marked present today.',
          time: dateStr(now), read: false,
        },
        {
          id: 201, type: 'Report',
          title: 'Report Generated',
          message: `Enrollment Report — ${now.toLocaleDateString('en-US', { month: 'long', year: 'numeric' })}`,
          time: dateStr(now), read: true,
        },
        {
          id: 202, type: 'System',
          title: 'New Notification Sent',
          message: 'Sample notification sent to all recipients.',
          time: dateStr(new Date(now - 7 * 86400000)), read: true,
        },
      ];
      setNotifications(notifs);
    } catch {
      Alert.alert('Error', 'Failed to load notifications.');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useFocusEffect(useCallback(() => { fetchData(); }, []));

  const markRead    = (id) => setNotifications(n => n.map(x => x.id === id ? { ...x, read: true } : x));
  const markAllRead = ()   => setNotifications(n => n.map(x => ({ ...x, read: true })));
  const deleteNotif = (id) => setNotifications(n => n.filter(x => x.id !== id));

  const handleApprove = (child) => {
    Alert.alert('Approve Enrollment', `Approve ${child.first_name} ${child.last_name}?`, [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Approve', onPress: async () => {
        try {
          await updateChildStatus(child.id, 'Active');
          fetchData();
          Alert.alert('Approved', `${child.first_name} ${child.last_name} has been approved.`);
        } catch { Alert.alert('Error', 'Failed to approve.'); }
      }},
    ]);
  };

  const handleReject = (child) => {
    Alert.alert('Reject Enrollment', `Reject ${child.first_name} ${child.last_name}?`, [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Reject', style: 'destructive', onPress: async () => {
        try {
          await updateChildStatus(child.id, 'Inactive');
          fetchData();
        } catch { Alert.alert('Error', 'Failed to reject.'); }
      }},
    ]);
  };

  if (loading) return <LoadingSpinner message="Loading notifications..." />;

  // Stats
  const total    = notifications.length;
  const sent     = notifications.filter(n => n.type !== 'System').length;
  const unread   = notifications.filter(n => !n.read).length;
  const recipients = 2; // placeholder

  // Filtered notifications
  const filtered = notifications.filter(n => {
    const matchSearch = !search || n.title.toLowerCase().includes(search.toLowerCase()) || n.message.toLowerCase().includes(search.toLowerCase());
    const matchType   = typeFilter   === 'All Types'  || n.type === typeFilter;
    const matchStatus = statusFilter === 'All Status' || (statusFilter === 'Unread' ? !n.read : n.read);
    return matchSearch && matchType && matchStatus;
  });

  return (
    <View style={styles.root}>
      {/* Page header */}
      <View style={styles.header}>
        <View>
          <Text style={styles.headerTitle}>Notification Dashboard</Text>
          <Text style={styles.headerBreadcrumb}>Dashboard › Notifications</Text>
        </View>
        <View style={styles.headerBtns}>
          <TouchableOpacity style={styles.markAllBtn} onPress={markAllRead}>
            <Ionicons name="checkmark-done-outline" size={14} color={GREEN} />
            <Text style={styles.markAllText}>Mark All Read</Text>
          </TouchableOpacity>
          <TouchableOpacity style={styles.newNotifBtn}>
            <Ionicons name="add" size={15} color="#fff" />
            <Text style={styles.newNotifText}>New Notification</Text>
          </TouchableOpacity>
        </View>
      </View>

      <ScrollView
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => { setRefreshing(true); fetchData(); }} colors={[GREEN]} />}
      >
        {/* Pending enrollments banner */}
        {pendingChildren.length > 0 && (
          <View style={styles.pendingBanner}>
            <View style={styles.pendingBannerHeader}>
              <View style={styles.pendingBannerLeft}>
                <View style={styles.pendingIconWrap}>
                  <Ionicons name="people-outline" size={22} color="#E65100" />
                </View>
                <View>
                  <Text style={styles.pendingBannerTitle}>
                    {pendingChildren.length} Pending Enrollment{pendingChildren.length > 1 ? 's' : ''} Awaiting Approval
                  </Text>
                  <Text style={styles.pendingBannerSub}>Review and approve or reject each enrollment below.</Text>
                </View>
              </View>
              <TouchableOpacity style={styles.viewPendingBtn}>
                <Text style={styles.viewPendingText}>View All Pending</Text>
              </TouchableOpacity>
            </View>

            {/* Quick approve/reject table */}
            <View style={styles.pendingTable}>
              {/* Header */}
              <View style={styles.pendingTableHeader}>
                <Text style={[styles.pendingHeadCell, { flex: 2 }]}>Child</Text>
                <Text style={[styles.pendingHeadCell, { flex: 2 }]}>Diagnosis</Text>
                <Text style={[styles.pendingHeadCell, { flex: 2 }]}>School Year</Text>
                <Text style={[styles.pendingHeadCell, { flex: 2 }]}>Submitted</Text>
                <Text style={[styles.pendingHeadCell, { flex: 3 }]}>Actions</Text>
              </View>

              {pendingChildren.map((child, i) => {
                const syLabel = `${child.enrollment_year} - ${child.enrollment_year + 1}`;
                const sub = child.enrollment_date
                  ? new Date(child.enrollment_date).toLocaleDateString('en-US', { month: 'short', day: '2-digit', year: 'numeric' })
                  : '—';
                return (
                  <View key={child.id} style={[styles.pendingRow, i % 2 === 0 && { backgroundColor: '#FFFDE7' }]}>
                    <View style={{ flex: 2 }}>
                      <Text style={styles.pendingChildName} numberOfLines={1}>{child.first_name} {child.last_name}</Text>
                      <Text style={styles.pendingChildId}>ENR-{String(child.id).padStart(3, '0')}</Text>
                    </View>
                    <Text style={[styles.pendingCell, { flex: 2, color: GREEN }]} numberOfLines={1}>
                      {child.notes ?? '—'}
                    </Text>
                    <Text style={[styles.pendingCell, { flex: 2 }]}>{syLabel}</Text>
                    <Text style={[styles.pendingCell, { flex: 2, fontSize: 11 }]}>{sub}</Text>
                    <View style={{ flex: 3, flexDirection: 'row', gap: 4, alignItems: 'center' }}>
                      <TouchableOpacity style={styles.approveBtn} onPress={() => handleApprove(child)}>
                        <Ionicons name="checkmark" size={12} color="#fff" />
                        <Text style={styles.approveBtnText}>Approve</Text>
                      </TouchableOpacity>
                      <TouchableOpacity style={styles.rejectBtn} onPress={() => handleReject(child)}>
                        <Ionicons name="close" size={12} color="#fff" />
                        <Text style={styles.rejectBtnText}>Reject</Text>
                      </TouchableOpacity>
                    </View>
                  </View>
                );
              })}
            </View>
          </View>
        )}

        {/* Stat cards */}
        <View style={styles.statsRow}>
          <StatCard icon="notifications-outline" iconColor={GREEN}      iconBg={GREEN_LITE}  label="TOTAL NOTIFICATIONS" value={total}      sub="All Time" />
          <StatCard icon="send-outline"           iconColor="#1565C0"    iconBg="#E3F2FD"     label="SENT"                value={sent}       sub="This Month" />
        </View>
        <View style={styles.statsRow}>
          <StatCard icon="mail-unread-outline"    iconColor="#E65100"    iconBg="#FFF3E0"     label="UNREAD"              value={unread}     />
          <StatCard icon="people-outline"         iconColor="#6A1B9A"    iconBg="#F3E5F5"     label="RECIPIENTS"          value={recipients} sub="This Month" />
        </View>

        {/* Filter bar */}
        <View style={styles.filterBar}>
          {/* Filter by Type */}
          <View style={styles.filterItem}>
            <Text style={styles.filterItemLabel}>Filter by Type</Text>
            <TouchableOpacity
              style={styles.filterItemValue}
              onPress={() => {
                const types = ['All Types', 'Enrollment', 'Attendance', 'Report', 'System'];
                setTypeFilter(t => types[(types.indexOf(t) + 1) % types.length]);
              }}
            >
              <Text style={styles.filterItemText}>{typeFilter}</Text>
              <Ionicons name="chevron-down" size={12} color="#546E7A" />
            </TouchableOpacity>
          </View>

          {/* Status */}
          <View style={styles.filterItem}>
            <Text style={styles.filterItemLabel}>Status</Text>
            <TouchableOpacity
              style={styles.filterItemValue}
              onPress={() => {
                const opts = ['All Status', 'Unread', 'Read'];
                setStatusFilter(s => opts[(opts.indexOf(s) + 1) % opts.length]);
              }}
            >
              <Text style={styles.filterItemText}>{statusFilter}</Text>
              <Ionicons name="chevron-down" size={12} color="#546E7A" />
            </TouchableOpacity>
          </View>
        </View>

        {/* Search row */}
        <View style={styles.searchRow}>
          <View style={styles.searchWrap}>
            <Ionicons name="search-outline" size={16} color="#90A4AE" />
            <TextInput
              style={styles.searchInput}
              placeholder="Search notifications..."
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

        {/* Quick type filter chips */}
        {showFilters && (
          <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.chipScroll} contentContainerStyle={{ paddingHorizontal: 12, gap: 8 }}>
            {['All Types', 'Enrollment', 'Attendance', 'Report', 'System'].map(t => (
              <TouchableOpacity key={t} style={[styles.chip, typeFilter === t && styles.chipActive]} onPress={() => setTypeFilter(t)}>
                <Text style={[styles.chipText, typeFilter === t && styles.chipTextActive]}>{t}</Text>
              </TouchableOpacity>
            ))}
          </ScrollView>
        )}

        {/* Notifications list */}
        <View style={styles.notifList}>
          <View style={styles.notifListHeader}>
            <Text style={styles.notifListTitle}>
              All Notifications <Text style={styles.notifCount}>({filtered.length})</Text>
            </Text>
            {unread > 0 && (
              <View style={styles.unreadBadge}>
                <Text style={styles.unreadBadgeText}>{unread} unread</Text>
              </View>
            )}
          </View>

          {filtered.length === 0 ? (
            <View style={styles.emptyNotif}>
              <Ionicons name="notifications-off-outline" size={48} color="#B0BEC5" />
              <Text style={styles.emptyNotifText}>No notifications found.</Text>
            </View>
          ) : (
            filtered.map(n => (
              <NotifRow key={n.id} notif={n} onRead={markRead} onDelete={deleteNotif} />
            ))
          )}
        </View>

        {/* Footer */}
        <View style={styles.pageFooter}>
          <Text style={styles.pageFooterText}>
            © {new Date().getFullYear()} Alamada Learning Center Monitoring System. All rights reserved.
          </Text>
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
  headerBtns:       { flexDirection: 'row', gap: 8, alignItems: 'center' },
  markAllBtn: {
    flexDirection: 'row', alignItems: 'center', gap: 5,
    backgroundColor: GREEN_LITE, borderRadius: 10, borderWidth: 1, borderColor: GREEN,
    paddingHorizontal: 10, paddingVertical: 8,
  },
  markAllText:  { color: GREEN, fontSize: 12, fontWeight: '700' },
  newNotifBtn: {
    flexDirection: 'row', alignItems: 'center', gap: 4,
    backgroundColor: GREEN, borderRadius: 10,
    paddingHorizontal: 12, paddingVertical: 9, elevation: 2,
  },
  newNotifText: { color: '#fff', fontSize: 13, fontWeight: '700' },

  /* Pending banner */
  pendingBanner: {
    margin: 12, backgroundColor: '#FFFDE7', borderRadius: 14,
    borderWidth: 1, borderColor: '#FFE082',
    overflow: 'hidden', elevation: 2,
  },
  pendingBannerHeader: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    padding: 14, gap: 10,
  },
  pendingBannerLeft:  { flexDirection: 'row', alignItems: 'center', flex: 1, gap: 10 },
  pendingIconWrap: {
    width: 42, height: 42, borderRadius: 21,
    backgroundColor: '#FFF3E0', alignItems: 'center', justifyContent: 'center',
  },
  pendingBannerTitle: { fontSize: 14, fontWeight: '700', color: '#E65100', flex: 1 },
  pendingBannerSub:   { fontSize: 11, color: '#78909C', marginTop: 2 },
  viewPendingBtn: {
    backgroundColor: '#E65100', borderRadius: 8,
    paddingHorizontal: 12, paddingVertical: 7,
  },
  viewPendingText: { color: '#fff', fontSize: 12, fontWeight: '700' },

  /* Pending table */
  pendingTable:       { borderTopWidth: 1, borderColor: '#FFE082' },
  pendingTableHeader: {
    flexDirection: 'row', backgroundColor: '#FFF8E1',
    paddingVertical: 8, paddingHorizontal: 10,
    borderBottomWidth: 1, borderColor: '#FFE082',
  },
  pendingHeadCell: { fontSize: 11, fontWeight: '800', color: '#E65100', textTransform: 'uppercase' },
  pendingRow:      { flexDirection: 'row', paddingVertical: 10, paddingHorizontal: 10, alignItems: 'center', borderTopWidth: 1, borderColor: '#FFF3E0' },
  pendingChildName:{ fontSize: 12, fontWeight: '700', color: '#1A237E' },
  pendingChildId:  { fontSize: 10, color: '#90A4AE' },
  pendingCell:     { fontSize: 12, color: '#546E7A' },
  approveBtn: {
    flexDirection: 'row', alignItems: 'center', gap: 3,
    backgroundColor: GREEN, borderRadius: 8,
    paddingHorizontal: 8, paddingVertical: 5,
  },
  approveBtnText: { color: '#fff', fontSize: 11, fontWeight: '700' },
  rejectBtn: {
    flexDirection: 'row', alignItems: 'center', gap: 3,
    backgroundColor: '#C62828', borderRadius: 8,
    paddingHorizontal: 8, paddingVertical: 5,
  },
  rejectBtnText: { color: '#fff', fontSize: 11, fontWeight: '700' },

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

  /* Search */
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
  filterBtn:       { flexDirection: 'row', alignItems: 'center', gap: 4, backgroundColor: GREEN_LITE, borderRadius: 10, borderWidth: 1, borderColor: GREEN, paddingHorizontal: 10, height: 40 },
  filterBtnActive: { backgroundColor: GREEN },
  filterBtnText:   { fontSize: 12, color: GREEN, fontWeight: '600' },

  chipScroll: { maxHeight: 44, flexGrow: 0, marginBottom: 8 },
  chip:       { paddingHorizontal: 14, paddingVertical: 7, borderRadius: 20, backgroundColor: '#fff', borderWidth: 1, borderColor: '#E0E0E0' },
  chipActive:    { backgroundColor: GREEN, borderColor: GREEN },
  chipText:      { fontSize: 12, color: '#546E7A', fontWeight: '600' },
  chipTextActive:{ color: '#fff' },

  /* Notifications list */
  notifList: {
    marginHorizontal: 12, backgroundColor: '#fff', borderRadius: 14,
    overflow: 'hidden', elevation: 2,
    shadowColor: '#000', shadowOffset: { width: 0, height: 1 }, shadowOpacity: 0.07, shadowRadius: 3,
  },
  notifListHeader: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    paddingHorizontal: 16, paddingVertical: 12,
    borderBottomWidth: 1, borderColor: '#E8F5E9',
  },
  notifListTitle: { fontSize: 15, fontWeight: '700', color: '#1A237E' },
  notifCount:     { color: '#90A4AE', fontWeight: '400' },
  unreadBadge: { backgroundColor: '#FFEBEE', paddingHorizontal: 10, paddingVertical: 3, borderRadius: 20 },
  unreadBadgeText: { fontSize: 11, color: '#C62828', fontWeight: '700' },

  notifRow: {
    flexDirection: 'row', alignItems: 'center', paddingHorizontal: 14, paddingVertical: 12,
    borderBottomWidth: 1, borderColor: '#F5F9FF', gap: 10,
  },
  notifRowUnread: { backgroundColor: '#F9FFF9' },
  notifIcon: { width: 40, height: 40, borderRadius: 20, alignItems: 'center', justifyContent: 'center' },
  notifBody:     { flex: 1 },
  notifTitleRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  notifTitle:    { fontSize: 13, fontWeight: '700', color: '#1A237E', flex: 1 },
  unreadDot:     { width: 8, height: 8, borderRadius: 4, backgroundColor: GREEN },
  notifMessage:  { fontSize: 12, color: '#78909C', marginTop: 2 },
  notifTime:     { fontSize: 10, color: '#B0BEC5', marginTop: 3 },
  notifBadge:    { paddingHorizontal: 8, paddingVertical: 3, borderRadius: 20 },
  notifBadgeText:{ fontSize: 10, fontWeight: '700' },

  emptyNotif:     { padding: 40, alignItems: 'center' },
  emptyNotifText: { color: '#90A4AE', fontSize: 14, marginTop: 10 },

  /* Footer */
  pageFooter:     { margin: 16, alignItems: 'center' },
  pageFooterText: { fontSize: 11, color: '#90A4AE', textAlign: 'center' },
});
