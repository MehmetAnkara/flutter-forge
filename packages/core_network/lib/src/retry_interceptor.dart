import 'package:dio/dio.dart';

/// Retries failed idempotent (`GET`) requests using exponential backoff
/// or the server's `Retry-After` header when rate-limited.
final class RetryInterceptor extends Interceptor {
  /// Creates a [RetryInterceptor] bound to [dio].
  RetryInterceptor({
    required Dio dio,
    this.maxRetries = 2,
    this.baseDelay = const Duration(milliseconds: 500),
    Future<void> Function(Duration delay)? onDelay,
  }) : _dio = dio,
       _onDelay = onDelay ?? _defaultDelay;

  static const String _retryCountKey = '_retryCount';
  static const int _httpTooManyRequests = 429;
  static const int _httpServerErrorStart = 500;
  static const Duration _maxRetryAfter = Duration(seconds: 10);

  final Dio _dio;

  /// Maximum number of retry attempts after the initial failure.
  final int maxRetries;

  /// Initial delay before the first retry; doubles on each attempt.
  final Duration baseDelay;

  final Future<void> Function(Duration delay) _onDelay;

  static Future<void> _defaultDelay(Duration delay) =>
      Future<void>.delayed(delay);

  @override
  Future<void> onError(
    DioException err,
    ErrorInterceptorHandler handler,
  ) async {
    final attempt = (err.requestOptions.extra[_retryCountKey] as int?) ?? 0;
    if (attempt >= maxRetries || !_isRetryable(err)) {
      handler.next(err);
      return;
    }

    final delay = _resolveDelay(err, attempt);
    if (delay == null) {
      handler.next(err);
      return;
    }

    await _onDelay(delay);
    err.requestOptions.extra[_retryCountKey] = attempt + 1;

    try {
      final response = await _dio.fetch<Object?>(err.requestOptions);
      handler.resolve(response);
    } on DioException catch (retryError) {
      handler.next(retryError);
    }
  }

  bool _isRetryable(DioException err) {
    if (err.requestOptions.method.toUpperCase() != 'GET') {
      return false;
    }

    return switch (err.type) {
      DioExceptionType.connectionTimeout ||
      DioExceptionType.sendTimeout ||
      DioExceptionType.receiveTimeout ||
      DioExceptionType.connectionError => true,
      DioExceptionType.badResponse => _isRetryableStatus(
        err.response?.statusCode,
      ),
      DioExceptionType.badCertificate ||
      DioExceptionType.cancel ||
      DioExceptionType.transformTimeout ||
      DioExceptionType.unknown => false,
    };
  }

  bool _isRetryableStatus(int? statusCode) {
    if (statusCode == null) return false;
    return statusCode == _httpTooManyRequests ||
        statusCode >= _httpServerErrorStart;
  }

  Duration? _resolveDelay(DioException err, int attempt) {
    final retryAfterHeader = err.response?.headers.value('retry-after');
    if (retryAfterHeader != null) {
      final seconds = int.tryParse(retryAfterHeader.trim());
      if (seconds != null && seconds >= 0) {
        final serverDelay = Duration(seconds: seconds);
        return serverDelay > _maxRetryAfter ? null : serverDelay;
      }
    }
    return baseDelay * (1 << attempt);
  }
}
