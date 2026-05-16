import React, { useRef, useEffect } from 'react';
import { View, Text, StyleSheet, Animated } from 'react-native';
import { FilterType } from '../types';
import { ColorScheme } from '../theme';

const MSGS = {
  all: {
    emoji: '✨',
    title: 'Aucune tâche',
    sub: 'Appuyez sur + pour créer votre première tâche !',
  },
  active: {
    emoji: '🎉',
    title: 'Tout est fait !',
    sub: 'Bravo, vous avez terminé toutes vos tâches.',
  },
  done: {
    emoji: '📋',
    title: 'Rien ici',
    sub: 'Les tâches terminées apparaîtront ici.',
  },
};

interface Props {
  filter: FilterType;
  theme: ColorScheme;
}

export default function EmptyState({ filter, theme }: Props) {
  const scaleAnim = useRef(new Animated.Value(0.7)).current;
  const opAnim   = useRef(new Animated.Value(0)).current;
  const msg = MSGS[filter];

  useEffect(() => {
    Animated.parallel([
      Animated.spring(scaleAnim, { toValue: 1, tension: 80, friction: 7, useNativeDriver: true }),
      Animated.timing(opAnim, { toValue: 1, duration: 400, useNativeDriver: true }),
    ]).start();
  }, [filter]);

  const s = styles(theme);

  return (
    <Animated.View style={[s.container, { opacity: opAnim, transform: [{ scale: scaleAnim }] }]}>
      <Text style={s.emoji}>{msg.emoji}</Text>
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
    emoji: { fontSize: 72, marginBottom: 16 },
    title:  { fontSize: 22, fontWeight: '800', color: t.text, marginBottom: 8 },
    sub: {
      fontSize: 15,
      color: t.textMuted,
      textAlign: 'center',
      maxWidth: 260,
      lineHeight: 22,
    },
  });
