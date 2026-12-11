import 'package:core_foundation/core_foundation.dart';
import 'package:dio/dio.dart';

/// Maps a [DioException] into a domain-friendly [Failure].
Failure mapDioExceptionToFailure(DioException error) {
  return switch (error.type) {
    DioExceptionType.connectionTimeout ||
    DioExceptionType.sendTimeout ||
    DioExceptionType.receiveTimeout ||
    DioExceptionType.connectionError => const NetworkFailure(),
    DioExceptionType.badCertificate => const NetworkFailure(
      'SSL certificate check failed.',
    ),
    DioExceptionType.badResponse => _mapBadResponse(error.response),
    DioExceptionType.cancel => const UnknownFailure('Request was cancelled.'),
    DioExceptionType.transformTimeout => const UnknownFailure(
      'Response processing timed out.',
    ),
    DioExceptionType.unknown => UnknownFailure(
      error.message ?? 'An unexpected network error occurred.',
    ),
  };
}

Failure _mapBadResponse(Response<dynamic>? response) {
  final statusCode =
      response?.statusCode ?? _statusFromErrorBody(response?.data);
  return switch (statusCode) {
    400 => const ServerFailure('Invalid request.', 400),
    404 => const NotFoundFailure(),
    429 => const RateLimitedFailure(),
    500 => const ServerFailure('Internal server error.', 500),
    final int code when code >= 400 => ServerFailure(
      'Server returned HTTP $code.',
      code,
    ),
    _ => const UnknownFailure('Unexpected HTTP response.'),
  };
}

int? _statusFromErrorBody(Object? data) {
  if (data is! Map) return null;
  final error = data['error'];
  if (error is! Map) return null;
  return switch (error['code']) {
    'BAD_REQUEST' => 400,
    'NOT_FOUND' => 404,
    'RATE_LIMITED' => 429,
    'INTERNAL' => 500,
    _ => null,
  };
}
