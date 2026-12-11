import 'package:dio/dio.dart';

/// Logs request details with authorization values redacted.
final class LoggingInterceptor extends Interceptor {
  LoggingInterceptor({
    required this.enabled,
    required void Function(String message) writeLog,
  }) : _writeLog = writeLog;

  final bool enabled;
  final void Function(String message) _writeLog;

  @override
  void onRequest(RequestOptions options, RequestInterceptorHandler handler) {
    if (enabled) {
      final hasAuthorization = options.headers.keys.any(
        (name) => name.toLowerCase() == 'authorization',
      );
      final authorization = hasAuthorization ? ' Authorization: ***' : '';

      _writeLog('${options.method} ${options.uri.path}$authorization');
    }

    handler.next(options);
  }
}
