
import React from 'react';
import {
  SafeAreaView,
  StyleSheet,
  Text,
  View,
} from 'react-native';

import { COLORS, SPACING } from '../../src/constants/theme';

export default function HomeScreen() {
  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.content}>
        <Text style={styles.logo}>FLORÉ</Text>

        <Text style={styles.subtitle}>
          BOTANICAL COLLECTION
        </Text>

        <View style={styles.divider} />

        <Text style={styles.title}>
          꽃을 발견하고,
          {'\n'}
          아름다움을 기록하다.
        </Text>

        <Text style={styles.description}>
          나만의 꽃 도감을 만들어 보세요.
        </Text>

        <View style={styles.flowerCard}>
          <Text style={styles.flowerIcon}>✿</Text>
          <Text style={styles.cardTitle}>
            My Flower Collection
          </Text>
          <Text style={styles.cardDescription}>
            당신의 첫 번째 꽃을 기다리고 있어요.
          </Text>
        </View>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.background,
  },

  content: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: SPACING.lg,
  },

  logo: {
    fontSize: 42,
    fontWeight: '300',
    letterSpacing: 6,
    color: COLORS.text,
  },

  subtitle: {
    marginTop: SPACING.sm,
    fontSize: 11,
    letterSpacing: 3,
    color: COLORS.muted,
  },

  divider: {
    width: 50,
    height: 1,
    marginVertical: SPACING.xl,
    backgroundColor: COLORS.text,
  },

  title: {
    fontSize: 25,
    lineHeight: 38,
    fontWeight: '500',
    textAlign: 'center',
    color: COLORS.text,
  },

  description: {
    marginTop: SPACING.md,
    fontSize: 14,
    color: COLORS.muted,
  },

  flowerCard: {
    width: '100%',
    marginTop: 48,
    padding: SPACING.xl,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 20,
    alignItems: 'center',
  },

  flowerIcon: {
    fontSize: 52,
    color: COLORS.text,
  },

  cardTitle: {
    marginTop: SPACING.md,
    fontSize: 18,
    fontWeight: '500',
    color: COLORS.text,
  },

  cardDescription: {
    marginTop: SPACING.sm,
    fontSize: 13,
    textAlign: 'center',
    color: COLORS.muted,
  },
});
