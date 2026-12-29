import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  Alert,
  Animated,
  FlatList,
  Image,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';

import EmptyState from '../components/EmptyState';
import TaskCard from '../components/TaskCard';
import { CATEGORIES, ColorScheme, darkTheme, lightTheme } from '../theme';
import { useTaskStore } from '../store/useTaskStore';
import { CategoryFilter, Task } from '../types';
import { RootStackParamList } from '../types/navigation';
import { isFirebaseConfigured } from '../services/firebaseClient';
import { signOutUser } from '../services/authService';

type Nav = NativeStackNavigationProp<RootStackParamList, 'Home'>;
type TabKey = 'tasks' | 'stats' | 'settings';

export default function HomeScreen() {
  const nav = useNavigation<Nav>();
  const {
    darkMode,
    toggleDarkMode,
    filteredTasks,
    counts,
    categoryCounts,
    filter,
    setFilter,
    categoryFilter,
    setCategoryFilter,
    searchQuery,
    setSearchQuery,
    syncNow,
    syncStatus,
    syncEnabled,
    syncOnline,
    userEmail,
    isLoaded,
  } = useTaskStore();

  const theme = darkMode ? darkTheme : lightTheme;
  const [activeTab, setActiveTab] = useState<TabKey>('tasks');
  const [showSearch, setShowSearch] = useState(false);
  const introOpacity = useRef(new Animated.Value(0)).current;
  const introY = useRef(new Animated.Value(24)).current;
  const fabScale = useRef(new Animated.Value(0.9)).current;

  useEffect(() => {
    Animated.parallel([
      Animated.timing(introOpacity, { toValue: 1, duration: 420, useNativeDriver: true }),
      Animated.spring(introY, { toValue: 0, tension: 70, friction: 9, useNativeDriver: true }),
      Animated.spring(fabScale, { toValue: 1, tension: 80, friction: 7, delay: 250, useNativeDriver: true }),
    ]).start();
  }, [fabScale, introOpacity, introY]);

  const taskList = filteredTasks();
  const allTasks = useTaskStore(state => state.tasks);
  const cnt = counts();
  const catCnt = categoryCounts();
  const completedPercent = cnt.all ? Math.round((cnt.done / cnt.all) * 100) : 0;

  const categoryColor = (category: CategoryFilter) => {
    if (category === 'personal') return theme.catPersonal;
    if (category === 'work') return theme.catWork;
    if (category === 'shopping') return theme.catShopping;
    if (category === 'health') return theme.catHealth;
    if (category === 'other') return theme.catOther;
    return theme.primary;
  };

  const renderTask = useCallback(
    ({ item, index }: { item: Task; index: number }) => (
      <TaskCard
        task={item}
        theme={theme}
        index={index}
        onEdit={() => nav.navigate('TaskForm', { taskId: item.id })}
      />
    ),
    [nav, theme],
  );

  const s = styles(theme, darkMode);

  if (!isLoaded) return <View style={s.container} />;

  const cloudIcon = !syncEnabled
    ? 'ellipsis-horizontal'
    : syncOnline
      ? 'cloud-done-outline'
      : 'cloud-offline-outline';
  const cloudColor = !syncEnabled ? theme.textMuted : syncOnline ? theme.success : theme.warning;

  const handleLogout = () => {
    Alert.alert('Se déconnecter', 'Tes tâches restent dans le cloud et sur cet appareil.', [
      { text: 'Annuler', style: 'cancel' },
      {
        text: 'Se déconnecter',
        style: 'destructive',
        onPress: async () => {
          try {
            await signOutUser();
          } catch {
            Alert.alert('Erreur', 'Déconnexion impossible. Réessaie.');
          }
        },
      },
    ]);
  };

  const renderHeader = () => (
    <View style={s.header}>
      <TouchableOpacity
        style={s.headerIcon}
        onPress={() => setShowSearch(value => !value)}
        accessibilityRole="button"
        accessibilityLabel={showSearch ? 'Fermer la recherche' : 'Rechercher une tâche'}
      >
        <Ionicons
          name={showSearch ? 'close-outline' : 'search-outline'}
          size={26}
          color={theme.text}
        />
      </TouchableOpacity>
      <Text style={s.headerTitle}>
        {activeTab === 'tasks' ? 'Mes Tâches' : activeTab === 'stats' ? 'Statistiques' : 'Paramètres'}
      </Text>
      <TouchableOpacity
        style={s.headerIcon}
        onPress={syncNow}
        accessibilityRole="button"
        accessibilityLabel="Synchroniser maintenant"
      >
        <Ionicons name={cloudIcon} size={24} color={cloudColor} />
      </TouchableOpacity>
    </View>
  );

  const renderTasks = () => (
    <>
      {showSearch ? (
        <View style={s.searchBar}>
          <Ionicons name="search-outline" size={18} color={theme.textMuted} />
          <TextInput
            style={s.searchInput}
            placeholder="Rechercher une tâche"
            placeholderTextColor={theme.textMuted}
            value={searchQuery}
            onChangeText={setSearchQuery}
            autoFocus
          />
        </View>
      ) : null}

      <View style={s.heroCard}>
        <View style={s.heroCopy}>
          <Text style={s.heroTitle}>Bon travail !</Text>
          <Text style={s.heroSubtitle}>Tu as {cnt.all} tâches au total</Text>
          <View style={s.progressTrack}>
            <View style={[s.progressFill, { width: `${completedPercent}%` }]} />
          </View>
          <View style={s.progressMeta}>
            <Text style={s.progressText}>{cnt.done} terminées</Text>
            <Text style={s.progressText}>{completedPercent}%</Text>
          </View>
        </View>
        <Image source={require('../../assets/icon.png')} style={s.heroLogo} />
      </View>

      <View style={s.syncLine}>
        <Ionicons name={cloudIcon} size={13} color={cloudColor} />
        <Text style={[s.syncText, { color: cloudColor }]}>{syncStatus}</Text>
      </View>

      <View style={s.quickFilters}>
        {[
          { key: 'all', label: 'Toutes', count: cnt.all },
          { key: 'active', label: 'En cours', count: cnt.active },
          { key: 'done', label: 'Faites', count: cnt.done },
        ].map(item => {
          const active = filter === item.key;
          return (
            <TouchableOpacity
              key={item.key}
              style={[s.quickFilter, active && s.quickFilterActive]}
              onPress={() => setFilter(item.key as typeof filter)}
            >
              <Text style={[s.quickFilterText, active && s.quickFilterTextActive]}>{item.label}</Text>
              <Text style={[s.quickFilterCount, active && s.quickFilterTextActive]}>{item.count}</Text>
            </TouchableOpacity>
          );
        })}
      </View>

      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={s.categoryContent}>
        {[{ id: 'all', label: 'Tout', icon: 'apps-outline' }, ...CATEGORIES].map(item => {
          const id = item.id as CategoryFilter;
          const active = categoryFilter === id;
          const color = categoryColor(id);
          return (
            <TouchableOpacity
              key={id}
              style={[s.categoryChip, active && { borderColor: color, backgroundColor: color + '22' }]}
              onPress={() => setCategoryFilter(id)}
            >
              <Ionicons name={item.icon as keyof typeof Ionicons.glyphMap} size={14} color={active ? color : theme.textMuted} />
              <Text style={[s.categoryText, active && { color }]}>{item.label}</Text>
              <Text style={[s.categoryCount, active && { color }]}>{catCnt[id]}</Text>
            </TouchableOpacity>
          );
        })}
      </ScrollView>

      <Text style={s.sectionTitle}>Tâches</Text>
      <FlatList
        data={taskList}
        keyExtractor={item => item.id}
        renderItem={renderTask}
        contentContainerStyle={[s.listContent, taskList.length === 0 && s.listEmpty]}
        showsVerticalScrollIndicator={false}
        ListEmptyComponent={<EmptyState filter={filter} theme={theme} searchQuery={searchQuery} />}
      />
    </>
  );

  const renderStats = () => (
    <ScrollView contentContainerStyle={s.pageContent} showsVerticalScrollIndicator={false}>
      <View style={s.statsGrid}>
        <View style={s.statBox}>
          <Text style={s.statNumber}>{cnt.all}</Text>
          <Text style={s.statLabel}>Total</Text>
        </View>
        <View style={s.statBox}>
          <Text style={[s.statNumber, { color: theme.warning }]}>{cnt.active}</Text>
          <Text style={s.statLabel}>En cours</Text>
        </View>
        <View style={s.statBox}>
          <Text style={[s.statNumber, { color: theme.success }]}>{cnt.done}</Text>
          <Text style={s.statLabel}>Terminées</Text>
        </View>
      </View>
      <View style={s.panel}>
        <Text style={s.panelTitle}>Progression</Text>
        <View style={s.progressTrackWide}>
          <View style={[s.progressFill, { width: `${completedPercent}%` }]} />
        </View>
        <Text style={s.panelText}>{completedPercent}% des tâches sont terminées.</Text>
      </View>
      <View style={s.panel}>
        <Text style={s.panelTitle}>Par catégorie</Text>
        {CATEGORIES.map(item => (
          <View key={item.id} style={s.categoryStatRow}>
            <View style={s.categoryStatName}>
              <Ionicons name={item.icon} size={18} color={categoryColor(item.id)} />
              <Text style={s.panelText}>{item.label}</Text>
            </View>
            <Text style={s.panelText}>{catCnt[item.id]}</Text>
          </View>
        ))}
      </View>
    </ScrollView>
  );

  const renderSettings = () => (
    <ScrollView contentContainerStyle={s.pageContent} showsVerticalScrollIndicator={false}>
      {isFirebaseConfigured() ? (
        <View style={s.panel}>
          <Text style={s.panelTitle}>Compte</Text>
          <View style={s.settingRow}>
            <View style={s.settingLeft}>
              <Ionicons name="person-circle-outline" size={22} color={theme.primary} />
              <Text style={s.panelText} numberOfLines={1}>{userEmail ?? 'Connecté'}</Text>
            </View>
          </View>
          <TouchableOpacity
            style={s.logoutRow}
            onPress={handleLogout}
            accessibilityRole="button"
            accessibilityLabel="Se déconnecter"
          >
            <Ionicons name="log-out-outline" size={20} color={theme.danger} />
            <Text style={[s.panelText, { color: theme.danger }]}>Se déconnecter</Text>
          </TouchableOpacity>
        </View>
      ) : null}
      <View style={s.panel}>
        <Text style={s.panelTitle}>Apparence</Text>
        <TouchableOpacity style={s.settingRow} onPress={toggleDarkMode}>
          <View style={s.settingLeft}>
            <Ionicons name={darkMode ? 'moon-outline' : 'sunny-outline'} size={22} color={theme.primary} />
            <Text style={s.panelText}>{darkMode ? 'Mode sombre' : 'Mode clair'}</Text>
          </View>
          <View style={[s.switchTrack, darkMode && s.switchTrackOn]}>
            <View style={[s.switchThumb, darkMode && s.switchThumbOn]} />
          </View>
        </TouchableOpacity>
      </View>
      <View style={s.panel}>
        <Text style={s.panelTitle}>Synchronisation</Text>
        <TouchableOpacity style={s.settingRow} onPress={syncNow}>
          <View style={s.settingLeft}>
            <Ionicons name={cloudIcon} size={22} color={cloudColor} />
            <Text style={s.panelText}>{syncStatus}</Text>
          </View>
          <Ionicons name="refresh-outline" size={22} color={theme.textMuted} />
        </TouchableOpacity>
      </View>
      <View style={s.panel}>
        <Text style={s.panelTitle}>Résumé</Text>
        <Text style={s.panelText}>{allTasks.length} tâches enregistrées localement.</Text>
      </View>
    </ScrollView>
  );

  return (
    <SafeAreaView style={s.container} edges={['top']}>
      <Animated.View style={[s.content, { opacity: introOpacity, transform: [{ translateY: introY }] }]}>
        {renderHeader()}
        {activeTab === 'tasks' ? renderTasks() : activeTab === 'stats' ? renderStats() : renderSettings()}
      </Animated.View>

      {activeTab === 'tasks' ? (
        <Animated.View style={[s.fabWrap, { transform: [{ scale: fabScale }] }]}>
          <TouchableOpacity style={s.fab} onPress={() => nav.navigate('TaskForm', {})} activeOpacity={0.86}>
            <Ionicons name="add" size={34} color="#fff" />
          </TouchableOpacity>
        </Animated.View>
      ) : null}

      <View style={s.bottomNav}>
        {[
          { key: 'tasks', label: 'Tâches', icon: 'checkbox' },
          { key: 'stats', label: 'Statistiques', icon: 'bar-chart-outline' },
          { key: 'settings', label: 'Paramètres', icon: 'settings-outline' },
        ].map(item => {
          const active = activeTab === item.key;
          return (
            <TouchableOpacity key={item.key} style={active ? s.navItemActive : s.navItem} onPress={() => setActiveTab(item.key as TabKey)}>
              <Ionicons name={item.icon as keyof typeof Ionicons.glyphMap} size={24} color={active ? theme.primary : theme.textMuted} />
              <Text style={active ? s.navTextActive : s.navText}>{item.label}</Text>
            </TouchableOpacity>
          );
        })}
      </View>
    </SafeAreaView>
  );
}

const styles = (t: ColorScheme, dark: boolean) => {
  const bg = dark ? '#050910' : '#F5F7FB';
  const panel = dark ? '#101822' : '#FFFFFF';
  const panelAlt = dark ? '#131B28' : '#EEF2FF';
  const border = dark ? '#1E2A3A' : '#E5E7EB';
  const textOnHero = '#FFFFFF';

  return StyleSheet.create({
    container: { flex: 1, backgroundColor: bg },
    content: { flex: 1, paddingHorizontal: 18 },
    header: { height: 58, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
    headerIcon: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
    headerTitle: { color: t.text, fontSize: 20, fontWeight: '800' },
    searchBar: {
      height: 50,
      borderRadius: 14,
      paddingHorizontal: 14,
      marginBottom: 12,
      flexDirection: 'row',
      alignItems: 'center',
      gap: 10,
      backgroundColor: panel,
      borderWidth: 1,
      borderColor: border,
    },
    searchInput: { flex: 1, color: t.text, fontSize: 15 },
    heroCard: {
      minHeight: 142,
      borderRadius: 14,
      padding: 18,
      flexDirection: 'row',
      alignItems: 'center',
      overflow: 'hidden',
      backgroundColor: '#6254F5',
    },
    heroCopy: { flex: 1, paddingRight: 10 },
    heroTitle: { color: textOnHero, fontSize: 20, fontWeight: '900' },
    heroSubtitle: { color: '#EEF2FF', fontSize: 16, marginTop: 14 },
    progressTrack: { height: 11, borderRadius: 8, backgroundColor: 'rgba(255,255,255,0.22)', overflow: 'hidden', marginTop: 18 },
    progressTrackWide: { height: 12, borderRadius: 8, backgroundColor: dark ? '#202B3D' : '#E5E7EB', overflow: 'hidden', marginVertical: 14 },
    progressFill: { height: '100%', borderRadius: 8, backgroundColor: t.success },
    progressMeta: { flexDirection: 'row', justifyContent: 'space-between', marginTop: 10 },
    progressText: { color: textOnHero, fontSize: 14, fontWeight: '600' },
    heroLogo: { width: 104, height: 104, borderRadius: 22 },
    syncLine: { flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 12 },
    syncText: { fontSize: 11, fontWeight: '700' },
    quickFilters: { flexDirection: 'row', gap: 8, marginTop: 14 },
    quickFilter: {
      flex: 1,
      minHeight: 42,
      borderRadius: 12,
      backgroundColor: panel,
      alignItems: 'center',
      justifyContent: 'center',
      flexDirection: 'row',
      gap: 6,
      borderWidth: 1,
      borderColor: border,
    },
    quickFilterActive: { borderColor: t.primary, backgroundColor: panelAlt },
    quickFilterText: { color: t.textMuted, fontWeight: '800', fontSize: 12 },
    quickFilterCount: { color: t.textMuted, fontWeight: '900', fontSize: 11 },
    quickFilterTextActive: { color: t.text },
    categoryContent: { gap: 8, paddingVertical: 14 },
    categoryChip: {
      height: 34,
      borderRadius: 12,
      borderWidth: 1,
      borderColor: border,
      paddingHorizontal: 11,
      flexDirection: 'row',
      alignItems: 'center',
      gap: 6,
      backgroundColor: panel,
    },
    categoryText: { color: t.textMuted, fontSize: 12, fontWeight: '800' },
    categoryCount: { color: t.textMuted, fontSize: 11, fontWeight: '900' },
    sectionTitle: { color: t.textSecondary, fontSize: 16, fontWeight: '700', marginBottom: 10 },
    listContent: { paddingBottom: 150 },
    listEmpty: { flexGrow: 1 },
    pageContent: { paddingBottom: 128, gap: 14 },
    statsGrid: { flexDirection: 'row', gap: 10 },
    statBox: { flex: 1, borderRadius: 14, backgroundColor: panel, borderWidth: 1, borderColor: border, padding: 14 },
    statNumber: { color: t.primary, fontSize: 26, fontWeight: '900' },
    statLabel: { color: t.textMuted, fontSize: 12, fontWeight: '700', marginTop: 4 },
    panel: { borderRadius: 16, backgroundColor: panel, borderWidth: 1, borderColor: border, padding: 16 },
    panelTitle: { color: t.text, fontSize: 17, fontWeight: '800', marginBottom: 10 },
    panelText: { color: t.textSecondary, fontSize: 14, fontWeight: '600', lineHeight: 20 },
    categoryStatRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingVertical: 8 },
    categoryStatName: { flexDirection: 'row', alignItems: 'center', gap: 10 },
    settingRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingVertical: 6 },
    settingLeft: { flexDirection: 'row', alignItems: 'center', gap: 12, flex: 1 },
    logoutRow: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 10, marginTop: 6 },
    switchTrack: { width: 52, height: 30, borderRadius: 15, backgroundColor: dark ? '#263244' : '#D1D5DB', padding: 3 },
    switchTrackOn: { backgroundColor: t.primary },
    switchThumb: { width: 24, height: 24, borderRadius: 12, backgroundColor: '#fff' },
    switchThumbOn: { transform: [{ translateX: 22 }] },
    fabWrap: { position: 'absolute', left: '50%', marginLeft: -39, bottom: Platform.OS === 'ios' ? 88 : 76, zIndex: 4 },
    fab: {
      width: 78,
      height: 78,
      borderRadius: 39,
      backgroundColor: t.primary,
      alignItems: 'center',
      justifyContent: 'center',
      shadowColor: t.primary,
      shadowOffset: { width: 0, height: 10 },
      shadowOpacity: 0.45,
      shadowRadius: 18,
      elevation: 14,
    },
    bottomNav: {
      position: 'absolute',
      left: 14,
      right: 14,
      bottom: Platform.OS === 'ios' ? 18 : 12,
      height: 80,
      borderRadius: 18,
      backgroundColor: panel,
      borderWidth: 1,
      borderColor: border,
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-around',
      paddingTop: 8,
    },
    navItem: { alignItems: 'center', gap: 5, minWidth: 86 },
    navItemActive: { alignItems: 'center', gap: 5, minWidth: 86 },
    navText: { color: t.textMuted, fontSize: 12, fontWeight: '600' },
    navTextActive: { color: t.primary, fontSize: 12, fontWeight: '800' },
  });
};
