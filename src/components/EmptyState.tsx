import React, { useRef, useEffect } from 'react';
import { View, Text, StyleSheet, Animated } from 'react-native';
import { Ionicons } from '@expo/vector-icons';

import { FilterType } from '../types';
import { ColorScheme } from '../theme';

const MSGS = {
  all: {
    icon: 'clipboard-outline',
    title: 'Aucune tâche',
    sub: 'Appuyez sur + pour créer votre première tâche !',
  },
  active: {
    icon: 'checkmark-done-circle-outline',
    title: 'Tout est fait !',
    sub: 'Bravo, vous avez terminé toutes vos tâches.',
  },
  done: {
    icon: 'archive-outline',
    title: 'Rien ici',
    sub: 'Les tâches terminées apparaîtront ici.',
  },
};

interface Props {
  filter: FilterType;
  theme: ColorScheme;
  searchQuery?: string;
}

export default function EmptyState({ filter, theme, searchQuery }: Props) {
  const scaleAnim = useRef(new Animated.Value(0.7)).current;
  const opAnim = useRef(new Animated.Value(0)).current;
  const msg = searchQuery?.trim()
    ? {
        icon: 'search-outline',
        title: 'Aucun résultat',
        sub: 'Essayez une autre recherche ou changez de catégorie.',
      }
    : MSGS[filter];

  useEffect(() => {
    Animated.parallel([
      Animated.spring(scaleAnim, { toValue: 1, tension: 80, friction: 7, useNativeDriver: true }),
      Animated.timing(opAnim, { toValue: 1, duration: 400, useNativeDriver: true }),
    ]).start();
  }, [filter, opAnim, scaleAnim]);

  const s = styles(theme);

  return (
    <Animated.View style={[s.container, { opacity: opAnim, transform: [{ scale: scaleAnim }] }]}>
      <View style={s.iconWrap}>
        <Ionicons name={msg.icon as keyof typeof Ionicons.glyphMap} size={42} color={theme.primary} />
      </View>
      <Text style={s.title}>{msg.title}</Text>
      <Text style={s.sub}>{msg.sub}</Text>
    </Animated.View>
  );
}

const styles = (t: ColorScheme) =>
  StyleSheet.create({
    container: {
      flex: 1,
      alignItems: 'center',
      justifyContent: 'center',
      paddingBottom: 100,
      paddingTop: 40,
    },
    iconWrap: {
      width: 74,
      height: 74,
      borderRadius: 24,
      backgroundColor: t.primary + '14',
      alignItems: 'center',
      justifyContent: 'center',
      marginBottom: 16,
    },
    title: { fontSize: 22, fontWeight: '800', color: t.text, marginBottom: 8 },
    sub: {
      fontSize: 15,
      color: t.textMuted,
      textAlign: 'center',
      maxWidth: 260,
      lineHeight: 22,
    },
  });
