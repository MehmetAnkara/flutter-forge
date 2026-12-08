import 'package:core_ui/src/tokens/app_colors.dart';
import 'package:material_ui/material_ui.dart';

/// Role-based colors that switch between the light and dark theme.
///
/// Widgets read these (for example `text` or `accent`) instead of the
/// primitive `AppColors`, so a theme change needs no widget changes.
class AppSemanticColors extends ThemeExtension<AppSemanticColors> {
  /// Creates a full set of role colors.
  const AppSemanticColors({
    required this.background,
    required this.surface,
    required this.surface2,
    required this.line,
    required this.text,
    required this.text2,
    required this.text3,
    required this.accent,
    required this.onAccent,
    required this.accentInk,
    required this.accentSoft,
    required this.glass,
    required this.glassStrong,
    required this.hairline,
    required this.scrim,
    required this.danger,
    required this.skeleton,
  });

  /// Screen ground.
  final Color background;

  /// Cards and rows.
  final Color surface;

  /// Chips and logo fallback.
  final Color surface2;

  /// 1 px borders.
  final Color line;

  /// Primary text.
  final Color text;

  /// Secondary text.
  final Color text2;

  /// Meta text and placeholders.
  final Color text3;

  /// Primary button and selected state.
  final Color accent;

  /// Text on top of [accent].
  final Color onAccent;

  /// Accent used as text or link color.
  final Color accentInk;

  /// Selected chip and price badge background.
  final Color accentSoft;

  /// Bars and sheets.
  final Color glass;

  /// Detail card.
  final Color glassStrong;

  /// Glass border.
  final Color hairline;

  /// Dimmed layer behind the detail card.
  final Color scrim;

  /// Destructive actions.
  final Color danger;

  /// Loading placeholders.
  final Color skeleton;

  /// Role colors for the dark theme.
  static final dark = AppSemanticColors(
    background: AppColors.ink,
    surface: AppColors.raised,
    surface2: AppColors.raisedHigh,
    line: AppColors.line,
    text: AppColors.paper,
    text2: AppColors.ash,
    text3: AppColors.smoke,
    accent: AppColors.lime,
    onAccent: AppColors.ink,
    accentInk: AppColors.lime,
    accentSoft: AppColors.lime.withValues(alpha: 0.14),
    glass: AppColors.raised.withValues(alpha: 0.72),
    glassStrong: AppColors.raised.withValues(alpha: 0.88),
    hairline: AppColors.white.withValues(alpha: 0.08),
    scrim: AppColors.black.withValues(alpha: 0.55),
    danger: AppColors.coral,
    skeleton: AppColors.charcoal,
  );

  /// Role colors for the light theme.
  static final light = AppSemanticColors(
    background: AppColors.paper,
    surface: AppColors.white,
    surface2: AppColors.dune,
    line: AppColors.linen,
    text: AppColors.ink,
    text2: AppColors.stone,
    text3: AppColors.pebble,
    accent: AppColors.lime,
    onAccent: AppColors.ink,
    accentInk: AppColors.olive,
    accentSoft: AppColors.lime.withValues(alpha: 0.20),
    glass: AppColors.white.withValues(alpha: 0.72),
    glassStrong: AppColors.white.withValues(alpha: 0.90),
    hairline: AppColors.black.withValues(alpha: 0.08),
    scrim: AppColors.ink.withValues(alpha: 0.40),
    danger: AppColors.brick,
    skeleton: AppColors.sand,
  );

  @override
  AppSemanticColors copyWith({
    Color? background,
    Color? surface,
    Color? surface2,
    Color? line,
    Color? text,
    Color? text2,
    Color? text3,
    Color? accent,
    Color? onAccent,
    Color? accentInk,
    Color? accentSoft,
    Color? glass,
    Color? glassStrong,
    Color? hairline,
    Color? scrim,
    Color? danger,
    Color? skeleton,
  }) {
    return AppSemanticColors(
      background: background ?? this.background,
      surface: surface ?? this.surface,
      surface2: surface2 ?? this.surface2,
      line: line ?? this.line,
      text: text ?? this.text,
      text2: text2 ?? this.text2,
      text3: text3 ?? this.text3,
      accent: accent ?? this.accent,
      onAccent: onAccent ?? this.onAccent,
      accentInk: accentInk ?? this.accentInk,
      accentSoft: accentSoft ?? this.accentSoft,
      glass: glass ?? this.glass,
      glassStrong: glassStrong ?? this.glassStrong,
      hairline: hairline ?? this.hairline,
      scrim: scrim ?? this.scrim,
      danger: danger ?? this.danger,
      skeleton: skeleton ?? this.skeleton,
    );
  }

  @override
  AppSemanticColors lerp(AppSemanticColors? other, double t) {
    if (other == null) return this;
    return AppSemanticColors(
      background: Color.lerp(background, other.background, t)!,
      surface: Color.lerp(surface, other.surface, t)!,
      surface2: Color.lerp(surface2, other.surface2, t)!,
      line: Color.lerp(line, other.line, t)!,
      text: Color.lerp(text, other.text, t)!,
      text2: Color.lerp(text2, other.text2, t)!,
      text3: Color.lerp(text3, other.text3, t)!,
      accent: Color.lerp(accent, other.accent, t)!,
      onAccent: Color.lerp(onAccent, other.onAccent, t)!,
      accentInk: Color.lerp(accentInk, other.accentInk, t)!,
      accentSoft: Color.lerp(accentSoft, other.accentSoft, t)!,
      glass: Color.lerp(glass, other.glass, t)!,
      glassStrong: Color.lerp(glassStrong, other.glassStrong, t)!,
      hairline: Color.lerp(hairline, other.hairline, t)!,
      scrim: Color.lerp(scrim, other.scrim, t)!,
      danger: Color.lerp(danger, other.danger, t)!,
      skeleton: Color.lerp(skeleton, other.skeleton, t)!,
    );
  }
}
