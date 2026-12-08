import 'package:material_ui/material_ui.dart';

import '../tokens/app_typography.dart';
import 'app_semantic_colors.dart';

/// Builds the app [ThemeData] for each brightness.
abstract final class AppTheme {
  /// Light theme.
  static ThemeData light() => _build(Brightness.light, AppSemanticColors.light);

  /// Dark theme.
  static ThemeData dark() => _build(Brightness.dark, AppSemanticColors.dark);

  static ThemeData _build(Brightness brightness, AppSemanticColors colors) {
    final textTheme = const TextTheme(
      displayLarge: AppTypography.display,
      titleLarge: AppTypography.title,
      headlineMedium: AppTypography.headline,
      titleMedium: AppTypography.callout,
      bodyMedium: AppTypography.body,
      bodySmall: AppTypography.caption,
      labelMedium: AppTypography.mono,
      labelSmall: AppTypography.micro,
    ).apply(bodyColor: colors.text, displayColor: colors.text);

    return ThemeData(
      brightness: brightness,
      scaffoldBackgroundColor: colors.background,
      textTheme: textTheme,
      extensions: [colors],
    );
  }
}
