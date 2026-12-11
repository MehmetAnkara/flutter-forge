import 'package:core_network/core_network.dart';
import 'package:dio/dio.dart';
import 'package:test/test.dart';

void main() {
  test('masks authorization in the log and preserves it on the request', () async {
    final dio = Dio(BaseOptions(baseUrl: 'https://example.com'));
    addTearDown(() => dio.close());

    final logs = <String>[];
    Object? forwardedAuthorization;

    dio.interceptors.add(
      LoggingInterceptor(enabled: true, writeLog: logs.add),
    );

    dio.interceptors.add(
      InterceptorsWrapper(
        onRequest: (options, handler) {
          forwardedAuthorization = options.headers['Authorization'];
          handler.resolve(
            Response<String>(
              requestOptions: options,
              statusCode: 200,
              data: 'ok',
            ),
          );
        },
      ),
    );

    await dio.get<String>(
      '/jobs',
      options: Options(headers: {'Authorization': 'Bearer test-token'}),
    );

    expect(logs, ['GET /jobs Authorization: ***']);
    expect(forwardedAuthorization, 'Bearer test-token');
  });
    test('forwards the request without logging when disabled', () async {
    final dio = Dio(BaseOptions(baseUrl: 'https://example.com'));
    addTearDown(() => dio.close());

    final logs = <String>[];

    dio.interceptors.add(
      LoggingInterceptor(enabled: false, writeLog: logs.add),
    );

    dio.interceptors.add(
      InterceptorsWrapper(
        onRequest: (options, handler) {
          handler.resolve(
            Response<String>(
              requestOptions: options,
              statusCode: 200,
              data: 'ok',
            ),
          );
        },
      ),
    );

    final response = await dio.get<String>('/jobs');

    expect(logs, isEmpty);
    expect(response.statusCode, 200);
    expect(response.data, 'ok');
  });
}
