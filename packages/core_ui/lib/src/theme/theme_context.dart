import 'package:material_ui/material_ui.dart';

import 'app_semantic_colors.dart';

/// Shortcut to read the role colors of the current theme.
extension ThemeContext on BuildContext {
  /// Role colors of the active theme, for example `context.colors.text`.
  AppSemanticColors get colors =>
      Theme.of(this).extension<AppSemanticColors>()!;
}
