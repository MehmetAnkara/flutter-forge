import 'package:core_foundation/core_foundation.dart';
import 'package:core_network/core_network.dart';
import 'package:dio/dio.dart';

final class ApiClient {
  ApiClient(this._dio);

  factory ApiClient.withDefaults({
    String baseUrl = 'https://jobs-api.naromex.dev',
    Future<String?> Function()? readAccessToken,
    void Function(String message)? debugLog,
  }) {
    final dio = Dio(BaseOptions(baseUrl: baseUrl));
    dio.interceptors.addAll([
      if (readAccessToken != null)
        AuthInterceptor(readAccessToken: readAccessToken),
      if (debugLog != null)
        LoggingInterceptor(enabled: true, writeLog: debugLog),
      RetryInterceptor(dio: dio),
    ]);
    return ApiClient(dio);
  }
  final Dio _dio;

  Future<Result<T, Failure>> get<T>(
    String path, {
    Map<String, Object?>? queryParameters,
  }) async {
    try {
      final response = await _dio.get<Object?>(
        path,
        queryParameters: queryParameters,
      );
      final data = response.data;
      if (data is T) {
        return Ok<T, Failure>(data);
      }
      return Err<T, Failure>(
        const UnknownFailure('Unexpected response data type.'),
      );
    } on DioException catch (error) {
      return Err<T, Failure>(mapDioExceptionToFailure(error));
    }
  }

  void close() => _dio.close();
}
