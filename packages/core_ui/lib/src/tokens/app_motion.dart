import 'package:flutter/animation.dart';

/// Motion durations and curves from `docs/design/TOKENS.md`.
abstract final class AppMotion {
  /// Fast-start, soft-landing curve used for springy movement.
  static const Curve spring = Cubic(0.2, 0.8, 0.2, 1);

  /// Standard ease-out curve for entering elements.
  static const Curve easeOut = Cubic(0.23, 1, 0.32, 1);

  /// Detail card opening.
  static const Duration detailOpen = Duration(milliseconds: 450);

  /// Detail card closing.
  static const Duration detailClose = Duration(milliseconds: 320);

  /// Scrim fade behind the detail card.
  static const Duration scrimFade = Duration(milliseconds: 250);

  /// Bottom sheet movement.
  static const Duration sheet = Duration(milliseconds: 350);

  /// Chip selection change.
  static const Duration chip = Duration(milliseconds: 150);

  /// One loop of the loading skeleton shimmer.
  static const Duration skeleton = Duration(milliseconds: 1200);

  /// One loop of the floating decoration (moves ±6 px).
  static const Duration float = Duration(milliseconds: 3000);

  /// Crossfade that replaces all transforms when reduce motion is on.
  static const Duration reduceMotion = Duration(milliseconds: 200);
}
