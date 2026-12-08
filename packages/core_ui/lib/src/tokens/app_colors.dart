import 'package:flutter/painting.dart';

/// Primitive color palette from `docs/design/TOKENS.md`.
///
/// Colors are named by how they look, not by their role. Widgets must not
/// use these directly; they read role-based colors from the theme instead.
/// Translucent variants (glass, scrim, accent-soft) are derived from these
/// in the semantic layer.
abstract final class AppColors {
  // Dark neutrals
  /// `#0C0C0E` — near-black ink.
  static const Color ink = Color(0xFF0C0C0E);

  /// `#151517` — raised dark surface.
  static const Color raised = Color(0xFF151517);

  /// `#1C1C1F` — higher raised dark surface.
  static const Color raisedHigh = Color(0xFF1C1C1F);

  /// `#232326` — dark charcoal.
  static const Color charcoal = Color(0xFF232326);

  /// `#252528` — dark hairline gray.
  static const Color line = Color(0xFF252528);

  // Mid neutrals
  /// `#4A4842` — warm dark stone.
  static const Color stone = Color(0xFF4A4842);

  /// `#6B6963` — warm mid gray.
  static const Color pebble = Color(0xFF6B6963);

  /// `#9A9A9F` — cool mid gray.
  static const Color smoke = Color(0xFF9A9A9F);

  /// `#B5B3AE` — warm light gray.
  static const Color ash = Color(0xFFB5B3AE);

  // Light neutrals
  /// `#D9D6CE` — warm light line.
  static const Color linen = Color(0xFFD9D6CE);

  /// `#E1DED6` — pale sand.
  static const Color sand = Color(0xFFE1DED6);

  /// `#E6E3DC` — pale dune.
  static const Color dune = Color(0xFFE6E3DC);

  /// `#F2F0EB` — warm off-white paper.
  static const Color paper = Color(0xFFF2F0EB);

  /// `#FFFFFF` — pure white.
  static const Color white = Color(0xFFFFFFFF);

  /// `#000000` — pure black.
  static const Color black = Color(0xFF000000);

  // Brand
  /// `#C6F24E` — brand lime.
  static const Color lime = Color(0xFFC6F24E);

  /// `#4F6600` — dark olive, readable lime on light backgrounds.
  static const Color olive = Color(0xFF4F6600);

  // Status
  /// `#FF6B5E` — soft coral red.
  static const Color coral = Color(0xFFFF6B5E);

  /// `#C8372A` — deep brick red.
  static const Color brick = Color(0xFFC8372A);
}
