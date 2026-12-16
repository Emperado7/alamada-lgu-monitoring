import React, { useState, useCallback } from 'react';
import {
  View, Text, FlatList, TouchableOpacity,
  StyleSheet, Alert, RefreshControl,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useFocusEffect } from '@react-navigation/native';
import { getChildren, updateChildStatus } from '../services/api';
import LoadingSpinner from '../components/LoadingSpinner';
import EmptyState from '../components/EmptyState';

const G  = '#388E3C';
const GL = '#E8F5E9';

const TYPE_META = {
  Enrollment: { icon: 'person-add-outline',    color: G,         bg: GL       },
  Attendance: { icon: 'calendar-outline',       color: '#E65100', bg: '#FFF3E0' },
  Report:     { icon: 'document-text-outline',  color: '#1565C0', bg: '#E3F2FD' },
  System:     { icon: 'settings-outline',       color: '#6A1B9A', bg: '#F3E5F5' },
};

export default function NotificationsScreen() {
  const [pending,       setPending]       = useState([]);
  const [notifications, setNotifications] = useState([]);
  const [loading,       setLoading]       = useState(true);
  const [refreshing,    setRefreshing]    = useState(false);

  const now = new Date();
  const dateStr = now.toLocaleDateString('en-US', { month: 'short', day: '2-digit', year: 'numeric' });

  const fetchData = async () => {
    try {
      const res = await getChildren({ status: 'Inactive' });
      const inactive = res.data.slice(0, 5);
      setPending(inactive);

      setNotifications([
        ...inactive.map((c, i) => ({
          id: 100 + i, type: 'Enrollment', read: false,
          title: 'New Enrollment Pending',
          message: `${c.first_name} ${c.last_name} awaits approval.`,
          time: dateStr,
        })),
        { id: 200, type: 'Attendance', read: false, title: 'Attendance Recorded', message: 'Children marked present today.', time: dateStr },
        { id: 201, type: 'Report',     read: true,  title: 'Report Generated',    message: `Enrollment Report — ${now.toLocaleDateString('en-US', { month: 'long', year: 'numeric' })}`, time: dateStr },
        { id: 202, type: 'System',     read: true,  title: 'System Notification', message: 'Sample notification sent to recipients.', time: dateStr },
      ]);
    } catch {
      Alert.alert('Error', 'Failed to load notifications.');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useFocusEffect(useCallback(() => { fetchData(); }, []));

  const markAllRead = () => setNotifications(n => n.map(x => ({ ...x, read: true })));

  const handleApprove = (child) => {
    Alert.alert('Approve', `Approve ${child.first_name} ${child.last_name}?`, [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Approve', onPress: async () => {
        try { await updateChildStatus(child.id, 'Active'); fetchData(); Alert.alert('Done', 'Enrollment approved.'); }
        catch { Alert.alert('Error', 'Failed to approve.'); }
      }},
    ]);
  };

  const handleReject = (child) => {
    Alert.alert('Reject', `Reject ${child.first_name} ${child.last_name}?`, [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Reject', style: 'destructive', onPress: async () => {
        try { await updateChildStatus(child.id, 'Inactive'); fetchData(); }
        catch { Alert.alert('Error', 'Failed to reject.'); }
      }},
    ]);
  };

  if (loading) return <LoadingSpinner message="Loading notifications..." />;

  const unread = notifications.filter(n => !n.read).length;

  const renderNotif = ({ item }) => {
    const m = TYPE_META[item.type] ?? TYPE_META.System;
    return (
      <View style={[s.notifRow, !item.read && s.notifUnread]}>
        <View style={[s.notifIcon, { backgroundColor: m.bg }]}>
          <Ionicons name={m.icon} size={18} color={m.color} />
        </View>
        <View style={s.notifBody}>
          <View style={s.notifTitleRow}>
            <Text style={s.notifTitle}>{item.title}</Text>
            {!item.read && <View style={s.dot} />}
          </View>
          <Text style={s.notifMsg} numberOfLines={2}>{item.message}</Text>
          <Text style={s.notifTime}>{item.time}</Text>
        </View>
        <View style={[s.typeBadge, { backgroundColor: m.bg }]}>
          <Text style={[s.typeBadgeText, { color: m.color }]}>{item.type}</Text>
        </View>
      </View>
    );
  };

  return (
    <View style={s.root}>
      {/* Header */}
      <View style={s.header}>
        <View>
          <Text style={s.headerTitle}>Notification Dashboard</Text>
          <Text style={s.headerSub}>Dashboard › Notifications</Text>
        </View>
        <TouchableOpacity style={s.markBtn} onPress={markAllRead}>
          <Ionicons name="checkmark-done-outline" size={14} color={G} />
          <Text style={s.markBtnText}> Mark All Read</Text>
        </TouchableOpacity>
      </View>

      <FlatList
        data={[]}
        keyExtractor={() => 'list'}
        renderItem={null}
        ListHeaderComponent={
          <>
            {/* Pending enrollments */}
            {pending.length > 0 && (
              <View style={s.pendingCard}>
                <View style={s.pendingHeader}>
                  <Ionicons name="people-outline" size={20} color="#E65100" />
                  <Text style={s.pendingTitle}> {pending.length} Pending Enrollment{pending.length > 1 ? 's' : ''} Awaiting Approval</Text>
                </View>
                <Text style={s.pendingSub}>Review and approve or reject below.</Text>
                {pending.map((c, i) => (
                  <View key={c.id} style={[s.pendingRow, i % 2 === 0 && { backgroundColor: '#FFFDE7' }]}>
                    <View style={s.pendingInfo}>
                      <Text style={s.pendingName}>{c.first_name} {c.last_name}</Text>
                      <Text style={s.pendingId}>ENR-{String(c.id).padStart(3, '0')} · SY {c.enrollment_year}–{c.enrollment_year + 1}</Text>
                    </View>
                    <View style={s.pendingActions}>
                      <TouchableOpacity style={s.approveBtn} onPress={() => handleApprove(c)}>
                        <Ionicons name="checkmark" size={12} color="#fff" />
                        <Text style={s.approveBtnText}> Approve</Text>
                      </TouchableOpacity>
                      <TouchableOpacity style={s.rejectBtn} onPress={() => handleReject(c)}>
                        <Ionicons name="close" size={12} color="#fff" />
                        <Text style={s.rejectBtnText}> Reject</Text>
                      </TouchableOpacity>
                    </View>
                  </View>
                ))}
              </View>
            )}

            {/* Stats */}
            <View style={s.statsRow}>
              <View style={[s.statCard, { backgroundColor: GL }]}>
                <Text style={[s.statVal, { color: G }]}>{notifications.length}</Text>
                <Text style={s.statLbl}>Total</Text>
              </View>
              <View style={[s.statCard, { backgroundColor: '#FFF3E0' }]}>
                <Text style={[s.statVal, { color: '#E65100' }]}>{unread}</Text>
                <Text style={s.statLbl}>Unread</Text>
              </View>
              <View style={[s.statCard, { backgroundColor: '#E3F2FD' }]}>
                <Text style={[s.statVal, { color: '#1565C0' }]}>{notifications.filter(n => n.type !== 'System').length}</Text>
                <Text style={s.statLbl}>Sent</Text>
              </View>
            </View>

            {/* Notifications list header */}
            <View style={s.listHeader}>
              <Text style={s.listHeaderTitle}>All Notifications</Text>
              {unread > 0 && (
                <View style={s.unreadBadge}>
                  <Text style={s.unreadBadgeText}>{unread} unread</Text>
                </View>
              )}
            </View>

            {/* Notifications */}
            {notifications.length === 0
              ? <EmptyState icon="notifications-off-outline" title="No notifications" />
              : notifications.map(item => (
                  <View key={item.id}>{renderNotif({ item })}</View>
                ))
            }

            <Text style={s.footer}>© {new Date().getFullYear()} Alamada Learning Center Monitoring System</Text>
            <View style={{ height: 24 }} />
          </>
        }
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => { setRefreshing(true); fetchData(); }} colors={[G]} />}
      />
    </View>
  );
}

const s = StyleSheet.create({
  root:   { flex: 1, backgroundColor: '#F5F9FF' },
  header: { backgroundColor: '#fff', paddingTop: 50, paddingBottom: 14, paddingHorizontal: 16, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-end', borderBottomWidth: 1, borderBottomColor: '#E8F5E9', elevation: 2 },
  headerTitle: { fontSize: 20, fontWeight: '800', color: '#1A237E' },
  headerSub:   { fontSize: 11, color: '#90A4AE', marginTop: 2 },
  markBtn:     { flexDirection: 'row', alignItems: 'center', backgroundColor: '#E8F5E9', borderRadius: 10, borderWidth: 1, borderColor: G, paddingHorizontal: 10, paddingVertical: 7 },
  markBtnText: { color: G, fontSize: 12, fontWeight: '700' },

  pendingCard:   { margin: 12, backgroundColor: '#FFFDE7', borderRadius: 14, padding: 14, borderWidth: 1, borderColor: '#FFE082', elevation: 1 },
  pendingHeader: { flexDirection: 'row', alignItems: 'center', marginBottom: 4 },
  pendingTitle:  { fontSize: 14, fontWeight: '700', color: '#E65100', flex: 1 },
  pendingSub:    { fontSize: 11, color: '#78909C', marginBottom: 10 },
  pendingRow:    { flexDirection: 'row', alignItems: 'center', paddingVertical: 8, borderTopWidth: 1, borderColor: '#FFF3E0' },
  pendingInfo:   { flex: 1 },
  pendingName:   { fontSize: 13, fontWeight: '700', color: '#1A237E' },
  pendingId:     { fontSize: 11, color: '#90A4AE', marginTop: 1 },
  pendingActions:{ flexDirection: 'row' },
  approveBtn:    { flexDirection: 'row', alignItems: 'center', backgroundColor: G, borderRadius: 8, paddingHorizontal: 8, paddingVertical: 5, marginLeft: 6 },
  approveBtnText:{ color: '#fff', fontSize: 11, fontWeight: '700' },
  rejectBtn:     { flexDirection: 'row', alignItems: 'center', backgroundColor: '#C62828', borderRadius: 8, paddingHorizontal: 8, paddingVertical: 5, marginLeft: 6 },
  rejectBtnText: { color: '#fff', fontSize: 11, fontWeight: '700' },

  statsRow:  { flexDirection: 'row', paddingHorizontal: 12, paddingTop: 4, paddingBottom: 4 },
  statCard:  { flex: 1, borderRadius: 12, padding: 12, alignItems: 'center', marginHorizontal: 4 },
  statVal:   { fontSize: 24, fontWeight: '900' },
  statLbl:   { fontSize: 10, color: '#546E7A', marginTop: 2, textTransform: 'uppercase' },

  listHeader:    { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 16, paddingVertical: 10 },
  listHeaderTitle:{ fontSize: 15, fontWeight: '700', color: '#1A237E', flex: 1 },
  unreadBadge:   { backgroundColor: '#FFEBEE', paddingHorizontal: 10, paddingVertical: 3, borderRadius: 20 },
  unreadBadgeText:{ fontSize: 11, color: '#C62828', fontWeight: '700' },

  notifRow:    { flexDirection: 'row', alignItems: 'center', backgroundColor: '#fff', paddingHorizontal: 14, paddingVertical: 12, borderBottomWidth: 1, borderColor: '#F5F9FF' },
  notifUnread: { backgroundColor: '#F9FFF9' },
  notifIcon:   { width: 40, height: 40, borderRadius: 20, alignItems: 'center', justifyContent: 'center', marginRight: 10 },
  notifBody:   { flex: 1 },
  notifTitleRow:{ flexDirection: 'row', alignItems: 'center' },
  notifTitle:  { fontSize: 13, fontWeight: '700', color: '#1A237E', flex: 1 },
  dot:         { width: 8, height: 8, borderRadius: 4, backgroundColor: G, marginLeft: 6 },
  notifMsg:    { fontSize: 12, color: '#78909C', marginTop: 2 },
  notifTime:   { fontSize: 10, color: '#B0BEC5', marginTop: 3 },
  typeBadge:   { paddingHorizontal: 7, paddingVertical: 3, borderRadius: 20, marginLeft: 8 },
  typeBadgeText:{ fontSize: 10, fontWeight: '700' },

  footer: { fontSize: 11, color: '#90A4AE', textAlign: 'center', marginTop: 12, marginBottom: 4 },
});
