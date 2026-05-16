import React, { useRef, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Animated,
  Dimensions,
} from 'react-native';
import { FilterType } from '../types';
import { ColorScheme } from '../theme';

const { width } = Dimensions.get('window');
const PADDING = 20;
const GAP = 8;
const TAB_W = (width - PADDING * 2 - GAP * 2) / 3;

interface Props {
  active: FilterType;
  onSelect: (f: FilterType) => void;
  counts: { all: number; active: number; done: number };
  theme: ColorScheme;
}

const TABS: { key: FilterType; label: string }[] = [
  { key: 'all',    label: 'Toutes' },
  { key: 'active', label: 'En cours' },
  { key: 'done',   label: 'Faites' },
];

export default function FilterTabs({ active, onSelect, counts, theme }: Props) {
  const slideAnim = useRef(new Animated.Value(0)).current;
  const idx = TABS.findIndex(t => t.key === active);

  useEffect(() => {
    Animated.spring(slideAnim, {
      toValue: idx * (TAB_W + GAP),
      tension: 120,
      friction: 10,
      useNativeDriver: true,
    }).start();
  }, [idx, slideAnim]);

  const s = styles(theme);

  return (
    <View style={s.container}>
      {/* sliding pill */}
      <Animated.View
        style={[
          s.pill,
          { width: TAB_W, transform: [{ translateX: slideAnim }] },
        ]}
      />

      {TABS.map(tab => {
        const isActive = active === tab.key;
        const count = counts[tab.key];
        return (
          <TouchableOpacity
            key={tab.key}
            style={s.tab}
            onPress={() => onSelect(tab.key)}
            activeOpacity={0.75}
          >
            <Text style={[s.label, isActive && s.labelActive]}>
              {tab.label}
            </Text>
            <View
              style={[
                s.badge,
                isActive && { backgroundColor: 'rgba(255,255,255,0.3)' },
              ]}
            >
              <Text
                style={[s.badgeText, isActive && { color: '#fff' }]}
              >
                {count}
              </Text>
            </View>
          </TouchableOpacity>
        );
      })}
    </View>
  );
}

const styles = (t: ColorScheme) =>
  StyleSheet.create({
    container: {
      flexDirection: 'row',
      marginHorizontal: PADDING,
      marginVertical: 10,
      backgroundColor: t.card,
      borderRadius: 18,
      padding: 4,
      gap: GAP,
      shadowColor: '#000',
      shadowOffset: { width: 0, height: 2 },
      shadowOpacity: 0.06,
      shadowRadius: 6,
      elevation: 3,
    },
    pill: {
      position: 'absolute',
      top: 4,
      bottom: 4,
      left: 4,
      borderRadius: 14,
      backgroundColor: t.primary,
      zIndex: 0,
    },
    tab: {
      flex: 1,
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      paddingVertical: 9,
      gap: 5,
      zIndex: 1,
    },
    label: {
      fontSize: 12,
      fontWeight: '700',
      color: t.textMuted,
      letterSpacing: 0.2,
    },
    labelActive: { color: '#fff' },
    badge: {
      minWidth: 18,
      height: 18,
      borderRadius: 9,
      paddingHorizontal: 5,
      backgroundColor: t.borderLight,
      alignItems: 'center',
      justifyContent: 'center',
    },
    badgeText: {
      fontSize: 10,
      fontWeight: '800',
      color: t.textMuted,
    },
  });
