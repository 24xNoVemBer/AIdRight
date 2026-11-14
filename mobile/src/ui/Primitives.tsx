import React from 'react';
import { Pressable, StyleSheet, Text, View, type StyleProp, type ViewStyle, type TextStyle } from 'react-native';
import { colors, dimensions, radii, spacing, typography } from './tokens';

export const textStyles = StyleSheet.create({
  largeTitle: { color: colors.ink, fontSize: typography.menuTitle, lineHeight: typography.lineHeight.menuTitle, fontWeight: '700' },
  title: { color: colors.ink, fontSize: typography.screenTitle, lineHeight: typography.lineHeight.screenTitle, fontWeight: '700' },
  heading: { color: colors.ink, fontSize: typography.menuHeading, lineHeight: typography.lineHeight.menuHeading, fontWeight: '700' },
  cardHeading: { color: colors.ink, fontSize: typography.cardHeading, lineHeight: typography.lineHeight.cardHeading, fontWeight: '700' },
  subheading: { color: colors.muted, fontSize: typography.bodyLg, lineHeight: typography.lineHeight.bodyLg },
  body: { color: colors.ink, fontSize: typography.body, lineHeight: typography.lineHeight.body },
  bodyMuted: { color: colors.muted, fontSize: typography.body, lineHeight: typography.lineHeight.body },
  small: { color: colors.muted, fontSize: typography.bodySmall, lineHeight: typography.lineHeight.bodySmall },
  caption: { color: colors.muted, fontSize: typography.caption, lineHeight: typography.lineHeight.caption },
});

type ButtonProps = {
  label: string;
  onPress?: () => void;
  disabled?: boolean;
  variant?: 'primary' | 'secondary' | 'quiet';
  style?: StyleProp<ViewStyle>;
  textStyle?: StyleProp<TextStyle>;
  children?: React.ReactNode;
};

export function Button({ label, onPress, disabled = false, variant = 'primary', style, textStyle, children }: ButtonProps) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled }}
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [
        styles.button,
        variant === 'primary' && styles.primary,
        variant === 'secondary' && styles.secondary,
        variant === 'quiet' && styles.quiet,
        disabled && styles.disabled,
        pressed && !disabled && styles.pressed,
        style,
      ]}
    >
      {children ? children : (
        <Text
          style={[
            styles.buttonText,
            variant === 'primary' && styles.primaryText,
            variant === 'secondary' && styles.secondaryText,
            variant === 'quiet' && styles.quietText,
            disabled && styles.disabledText,
            textStyle,
          ]}
        >
          {label}
        </Text>
      )}
    </Pressable>
  );
}

export function Card({ children, style }: { children: React.ReactNode; style?: StyleProp<ViewStyle> }) {
  return <View style={[styles.card, style]}>{children}</View>;
}

export function Badge({ text, tone = 'brand' }: { text: string; tone?: 'brand' | 'muted' | 'warning' | 'pill' }) {
  return (
    <View
      style={[
        styles.badge,
        tone === 'warning' && styles.warningBadge,
        tone === 'muted' && styles.mutedBadge,
        tone === 'pill' && styles.pillBadge,
      ]}
    >
      <Text
        style={[
          styles.badgeText,
          tone === 'warning' && styles.warningBadgeText,
          tone === 'pill' && styles.pillBadgeText,
        ]}
      >
        {text}
      </Text>
    </View>
  );
}

export function SafetyNotice({ compact = false }: { compact?: boolean }) {
  return (
    <View style={[styles.notice, compact && styles.noticeCompact]}>
      <Text style={styles.noticeText}>
        <Text style={styles.noticeBold}>Đây là công cụ luyện tập. </Text>
        <Text style={styles.noticeRegular}>Không dùng trong lúc cấp cứu thật và không thay chứng chỉ sơ cứu. Gặp nạn nhân thật: gọi </Text>
        <Text style={styles.noticeBold}>115</Text>
        <Text style={styles.noticeRegular}> ngay.</Text>
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  button: {
    minHeight: dimensions.primaryActionHeight,
    minWidth: dimensions.minimumTouchTarget,
    paddingHorizontal: spacing.xl,
    paddingVertical: spacing.sm,
    borderRadius: radii.button,
    alignItems: 'center',
    justifyContent: 'center',
  },
  primary: {
    backgroundColor: colors.brand,
    borderWidth: 0,
  },
  secondary: {
    backgroundColor: colors.white,
    borderColor: colors.line,
    borderWidth: 1,
  },
  quiet: {
    backgroundColor: 'transparent',
    minHeight: dimensions.minimumTouchTarget,
    minWidth: dimensions.minimumTouchTarget,
    borderWidth: 0,
    paddingHorizontal: spacing.md,
  },
  disabled: {
    backgroundColor: colors.line,
    borderColor: colors.line,
    borderWidth: 0,
  },
  pressed: {
    opacity: 0.88,
  },
  buttonText: {
    fontSize: typography.bodyLg,
    fontWeight: '700',
    textAlign: 'center',
  },
  primaryText: {
    color: colors.white,
  },
  secondaryText: {
    color: colors.ink,
  },
  quietText: {
    color: colors.brand,
  },
  disabledText: {
    color: colors.disabled,
  },
  card: {
    backgroundColor: colors.white,
    borderColor: colors.line,
    borderWidth: 1,
    borderRadius: radii.card,
    padding: spacing.lg,
    gap: spacing.sm,
  },
  badge: {
    alignSelf: 'flex-start',
    backgroundColor: colors.brandLight,
    borderRadius: radii.round,
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.xxs,
  },
  warningBadge: {
    backgroundColor: colors.warningLight,
  },
  mutedBadge: {
    backgroundColor: colors.line,
  },
  pillBadge: {
    backgroundColor: colors.brandPill,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: radii.round,
  },
  badgeText: {
    color: colors.brand,
    fontSize: typography.caption,
    fontWeight: '700',
  },
  warningBadgeText: {
    color: colors.warningDark,
  },
  pillBadgeText: {
    color: colors.brandPillText,
    fontSize: typography.caption,
    fontWeight: '700',
  },
  notice: {
    backgroundColor: colors.safetyBg,
    borderColor: colors.safetyBorder,
    borderWidth: 1,
    borderRadius: radii.safety,
    padding: 14,
  },
  noticeCompact: {
    padding: 10,
  },
  noticeText: {
    color: colors.safetyText,
    fontSize: typography.bodySmall,
    lineHeight: typography.lineHeight.bodySmall,
  },
  noticeBold: {
    fontWeight: '700',
    color: colors.safetyText,
  },
  noticeRegular: {
    fontWeight: '400',
    color: colors.safetyText,
  },
});
