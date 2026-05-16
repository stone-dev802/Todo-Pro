import React, {
  useRef,
  useState,
  useCallback,
  useEffect,
} from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TouchableOpacity,
  Animated,
  TextInput,
  Platform,
  Dimensions,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';

import { useTaskStore } from '../store/useTaskStore';
import { lightTheme, darkTheme, ColorScheme } from '../theme';
import TaskCard from '../components/TaskCard';
import FilterTabs from '../components/FilterTabs';
import EmptyState from '../components/EmptyState';
import { Task } from '../types';
import { RootStackParamList } from '../types/navigation';

type Nav = NativeStackNavigationProp<RootStackParamList, 'Home'>;

export default function HomeScreen() {
  const nav = useNavigation<Nav>();
  const {
    darkMode, toggleDarkMode,
    filteredTasks, counts,
    filter, setFilter,
    searchQuery, setSearchQuery,
    isLoaded,
  } = useTaskStore();

  const theme = darkMode ? darkTheme : lightTheme;
  const [showSearch, setShowSearch] = useState(false);

  /* ── entrance animations ── */
  const headerY  = useRef(new Animated.Value(-40)).current;
  const headerOp = useRef(new Animated.Value(0)).current;
  const fabScale = useRef(new Animated.Value(0)).current;
  const searchH  = useRef(new Animated.Value(0)).current;
  const fabPulse = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    Animated.parallel([
      Animated.spring(headerY,  { toValue: 0, tension: 60, friction: 8, useNativeDriver: true }),
      Animated.timing(headerOp, { toValue: 1, duration: 400, useNativeDriver: true }),
      Animated.spring(fabScale, { toValue: 1, tension: 80, friction: 6, delay: 400, useNativeDriver: true }),
    ]).start();

    // gentle fab pulse loop
    const pulse = Animated.loop(
      Animated.sequence([
        Animated.timing(fabPulse, { toValue: 1.06, duration: 1000, useNativeDriver: true }),
        Animated.timing(fabPulse, { toValue: 1,    duration: 1000, useNativeDriver: true }),
      ]),
    );
    const timer = setTimeout(() => pulse.start(), 1200);
    return () => { clearTimeout(timer); pulse.stop(); };
  }, []);

  const toggleSearch = useCallback(() => {
    const next = !showSearch;
    setShowSearch(next);
    Animated.spring(searchH, {
      toValue: next ? 52 : 0,
      tension: 90, friction: 12, useNativeDriver: false,
    }).start();
    if (!next) setSearchQuery('');
  }, [showSearch]);

  const taskList = filteredTasks();
  const cnt = counts();

  const renderTask = useCallback(
    ({ item, index }: { item: Task; index: number }) => (
      <TaskCard
        task={item}
        theme={theme}
        index={index}
        onEdit={() => nav.navigate('TaskForm', { taskId: item.id })}
      />
    ),
    [theme, nav],
  );

  const s = styles(theme);

  if (!isLoaded) return <View style={s.container} />;

  return (
    <SafeAreaView style={s.container} edges={['top']}>
      {/* ── Header ── */}
      <Animated.View
        style={[s.header, { transform: [{ translateY: headerY }], opacity: headerOp }]}
      >
        <View>
          <Text style={s.greeting}>Bonjour 👋</Text>
          <Text style={s.title}>Mes Tâches</Text>
        </View>
        <View style={s.headerRight}>
          <TouchableOpacity style={[s.iconBtn, { backgroundColor: theme.card }]} onPress={toggleSearch}>
            <Ionicons
              name={showSearch ? 'search' : 'search-outline'}
              size={21}
              color={showSearch ? theme.primary : theme.text}
            />
          </TouchableOpacity>
          <TouchableOpacity style={[s.iconBtn, { backgroundColor: theme.card }]} onPress={toggleDarkMode}>
            <Ionicons name={darkMode ? 'sunny-outline' : 'moon-outline'} size={21} color={theme.text} />
          </TouchableOpacity>
        </View>
      </Animated.View>

      {/* ── Stats ── */}
      <View style={s.statsRow}>
        <View style={[s.stat, { backgroundColor: theme.primary + '18' }]}>
          <Text style={[s.statNum, { color: theme.primary }]}>{cnt.all}</Text>
          <Text style={[s.statLbl, { color: theme.primary }]}>Total</Text>
        </View>
        <View style={[s.stat, { backgroundColor: theme.warning + '18' }]}>
          <Text style={[s.statNum, { color: theme.warning }]}>{cnt.active}</Text>
          <Text style={[s.statLbl, { color: theme.warning }]}>En cours</Text>
        </View>
        <View style={[s.stat, { backgroundColor: theme.success + '18' }]}>
          <Text style={[s.statNum, { color: theme.success }]}>{cnt.done}</Text>
          <Text style={[s.statLbl, { color: theme.success }]}>Faites</Text>
        </View>
      </View>

      {/* ── Search bar (collapsible) ── */}
      <Animated.View style={[s.searchWrap, { height: searchH }]}>
        <View style={[s.searchBar, { backgroundColor: theme.inputBg, borderColor: theme.border }]}>
          <Ionicons name="search" size={17} color={theme.textMuted} />
          <TextInput
            style={[s.searchInput, { color: theme.text }]}
            placeholder="Rechercher…"
            placeholderTextColor={theme.textMuted}
            value={searchQuery}
            onChangeText={setSearchQuery}
            autoFocus={showSearch}
            returnKeyType="search"
          />
          {searchQuery.length > 0 && (
            <TouchableOpacity onPress={() => setSearchQuery('')} hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}>
              <Ionicons name="close-circle" size={17} color={theme.textMuted} />
            </TouchableOpacity>
          )}
        </View>
      </Animated.View>

      {/* ── Filters ── */}
      <FilterTabs
        active={filter}
        onSelect={setFilter}
        counts={cnt}
        theme={theme}
      />

      {/* ── Task list ── */}
      <FlatList
        data={taskList}
        keyExtractor={item => item.id}
        renderItem={renderTask}
        contentContainerStyle={[
          s.listContent,
          taskList.length === 0 && s.listEmpty,
        ]}
        showsVerticalScrollIndicator={false}
        ListEmptyComponent={<EmptyState filter={filter} theme={theme} />}
      />

      {/* ── FAB ── */}
      <Animated.View
        style={[
          s.fabWrap,
          { transform: [{ scale: Animated.multiply(fabScale, fabPulse) }] },
        ]}
      >
        <TouchableOpacity
          style={[s.fab, { backgroundColor: theme.primary }]}
          onPress={() => nav.navigate('TaskForm', {})}
          activeOpacity={0.85}
        >
          <Ionicons name="add" size={30} color="#fff" />
        </TouchableOpacity>
      </Animated.View>
    </SafeAreaView>
  );
}

const styles = (t: ColorScheme) =>
  StyleSheet.create({
    container: { flex: 1, backgroundColor: t.background },

    /* header */
    header: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      paddingHorizontal: 20,
      paddingTop: 6,
      paddingBottom: 4,
    },
    greeting: { fontSize: 13, color: t.textMuted, fontWeight: '600' },
    title:    { fontSize: 28, fontWeight: '800', color: t.text, marginTop: 2 },
    headerRight: { flexDirection: 'row', gap: 8 },
    iconBtn: {
      width: 42, height: 42, borderRadius: 21,
      alignItems: 'center', justifyContent: 'center',
      shadowColor: '#000', shadowOffset: { width: 0, height: 1 },
      shadowOpacity: 0.07, shadowRadius: 4, elevation: 2,
    },

    /* stats */
    statsRow: {
      flexDirection: 'row',
      paddingHorizontal: 20,
      paddingVertical: 10,
      gap: 10,
    },
    stat: {
      flex: 1, borderRadius: 16,
      paddingVertical: 12, alignItems: 'center',
    },
    statNum: { fontSize: 24, fontWeight: '800' },
    statLbl: { fontSize: 11, fontWeight: '700', marginTop: 1 },

    /* search */
    searchWrap: {
      overflow: 'hidden',
      paddingHorizontal: 20,
      marginBottom: 2,
    },
    searchBar: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 10,
      borderRadius: 14,
      borderWidth: 1.5,
      paddingHorizontal: 14,
      height: 44,
    },
    searchInput: { flex: 1, fontSize: 15, height: '100%' },

    /* list */
    listContent: {
      paddingHorizontal: 20,
      paddingBottom: 110,
      paddingTop: 4,
    },
    listEmpty: { flexGrow: 1 },

    /* fab */
    fabWrap: {
      position: 'absolute',
      bottom: Platform.OS === 'ios' ? 34 : 24,
      right: 24,
    },
    fab: {
      width: 62, height: 62, borderRadius: 31,
      alignItems: 'center', justifyContent: 'center',
      shadowColor: t.primary,
      shadowOffset: { width: 0, height: 8 },
      shadowOpacity: 0.45,
      shadowRadius: 14,
      elevation: 12,
    },
  });
