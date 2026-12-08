import 'package:flutter/widgets.dart';

/// Text styles from `docs/design/TOKENS.md`.
///
/// `height` is a multiplier (line height / font size), so it is written as
/// that division to stay traceable to the design values.
abstract final class AppTypography {
  static const String _serif = 'InstrumentSerif';
  static const String _sans = 'InstrumentSans';
  static const String _mono = 'IBMPlexMono';

  /// Instrument Serif 40/44 — large titles.
  static const TextStyle display = TextStyle(
    fontFamily: _serif,
    fontSize: 40,
    height: 44 / 40,
    fontWeight: FontWeight.w400,
  );

  /// Instrument Serif 28/32 — detail title, sheets.
  static const TextStyle title = TextStyle(
    fontFamily: _serif,
    fontSize: 28,
    height: 32 / 28,
    fontWeight: FontWeight.w400,
  );

  /// Instrument Sans 600 20/26.
  static const TextStyle headline = TextStyle(
    fontFamily: _sans,
    fontSize: 20,
    height: 26 / 20,
    fontWeight: FontWeight.w600,
  );

  /// Instrument Sans 600 17/22 — card title.
  static const TextStyle callout = TextStyle(
    fontFamily: _sans,
    fontSize: 17,
    height: 22 / 17,
    fontWeight: FontWeight.w600,
  );

  /// Instrument Sans 400 16/24.
  static const TextStyle body = TextStyle(
    fontFamily: _sans,
    fontSize: 16,
    height: 24 / 16,
    fontWeight: FontWeight.w400,
  );

  /// Instrument Sans 400 13/18.
  static const TextStyle caption = TextStyle(
    fontFamily: _sans,
    fontSize: 13,
    height: 18 / 13,
    fontWeight: FontWeight.w400,
  );

  /// IBM Plex Mono 13/18 — meta.
  static const TextStyle mono = TextStyle(
    fontFamily: _mono,
    fontSize: 13,
    height: 18 / 13,
    fontWeight: FontWeight.w400,
  );

  /// IBM Plex Mono 11/16 — badges.
  static const TextStyle micro = TextStyle(
    fontFamily: _mono,
    fontSize: 11,
    height: 16 / 11,
    fontWeight: FontWeight.w400,
  );

  /// IBM Plex Mono 500 15/20 — salary on accent-soft.
  static const TextStyle salaryBadge = TextStyle(
    fontFamily: _mono,
    fontSize: 15,
    height: 20 / 15,
    fontWeight: FontWeight.w500,
  );

  /// IBM Plex Mono 500 24/32 — salary in the detail view.
  static const TextStyle salaryLarge = TextStyle(
    fontFamily: _mono,
    fontSize: 24,
    height: 32 / 24,
    fontWeight: FontWeight.w500,
  );

  /// IBM Plex Mono 500 32/40 — paywall price.
  static const TextStyle price = TextStyle(
    fontFamily: _mono,
    fontSize: 32,
    height: 40 / 32,
    fontWeight: FontWeight.w500,
  );
}
