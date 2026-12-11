import 'package:dio/dio.dart';

final class AuthInterceptor extends Interceptor {
  AuthInterceptor({required Future<String?> Function() readAccessToken})
    : _readAccessToken = readAccessToken;

  final Future<String?> Function() _readAccessToken;

  @override
  Future<void> onRequest(
    RequestOptions options,
    RequestInterceptorHandler handler,
  ) async {
    final String? token;
    try {
      token = (await _readAccessToken())?.trim();
    } catch (error, stackTrace) {
      handler.reject(
        DioException(
          requestOptions: options,
          error: error,
          stackTrace: stackTrace,
          message: 'Could not read the access token.',
        ),
      );
      return;
    }
    if (token != null && token.isNotEmpty) {
      options.headers['Authorization'] = 'Bearer $token';
    }
    handler.next(options);
  }
}
