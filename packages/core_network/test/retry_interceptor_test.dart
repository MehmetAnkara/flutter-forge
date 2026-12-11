import 'package:core_network/core_network.dart';
import 'package:dio/dio.dart';
import 'package:test/test.dart';

void main() {
  test('uses Retry-After before retrying a GET after 429', () async {
    final dio = Dio(BaseOptions(baseUrl: 'https://example.com'));
    addTearDown(() => dio.close());

    var requestCount = 0;
    final delays = <Duration>[];

    dio.interceptors.add(
      RetryInterceptor(
        dio: dio,
        onDelay: (delay) async {
          delays.add(delay);
        },
      ),
    );

    dio.interceptors.add(
      InterceptorsWrapper(
        onRequest: (options, handler) {
          requestCount++;

          if (requestCount == 1) {
            final response = Response<void>(
              requestOptions: options,
              statusCode: 429,
              headers: Headers.fromMap({
                'retry-after': ['3'],
              }),
            );

            handler.reject(
              DioException.badResponse(
                statusCode: 429,
                requestOptions: options,
                response: response,
              ),
              true,
            );
            return;
          }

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

    expect(requestCount, 2);
    expect(delays, [const Duration(seconds: 3)]);
    expect(response.statusCode, 200);
  });
  test('retries a GET after 503 and returns 200', () async {
    final dio = Dio(BaseOptions(baseUrl: 'https://example.com'));
    addTearDown(() => dio.close());

    var requestCount = 0;
    final delays = <Duration>[];

    dio.interceptors.add(
      RetryInterceptor(
        dio: dio,
        onDelay: (delay) async {
          delays.add(delay);
        },
      ),
    );

    dio.interceptors.add(
      InterceptorsWrapper(
        onRequest: (options, handler) {
          requestCount++;

          if (requestCount == 1) {
            final response = Response<void>(
              requestOptions: options,
              statusCode: 503,
            );
            handler.reject(
              DioException.badResponse(
                statusCode: 503,
                requestOptions: options,
                response: response,
              ),
              true,
            );
            return;
          }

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

    expect(requestCount, 2);
    expect(delays, [const Duration(milliseconds: 500)]);
    expect(response.statusCode, 200);
    expect(response.data, 'ok');
  });

  test('stops after two retries and forwards the final 503', () async {
    final dio = Dio(BaseOptions(baseUrl: 'https://example.com'));
    addTearDown(() => dio.close());

    var requestCount = 0;
    final delays = <Duration>[];

    dio.interceptors.add(
      RetryInterceptor(
        dio: dio,
        maxRetries: 2,
        onDelay: (delay) async {
          delays.add(delay);
        },
      ),
    );

    dio.interceptors.add(
      InterceptorsWrapper(
        onRequest: (options, handler) {
          requestCount++;
          final response = Response<void>(
            requestOptions: options,
            statusCode: 503,
          );

          handler.reject(
            DioException.badResponse(
              statusCode: 503,
              requestOptions: options,
              response: response,
            ),
            true,
          );
        },
      ),
    );

    await expectLater(
      dio.get<String>('/jobs'),
      throwsA(
        isA<DioException>().having(
          (error) => error.response?.statusCode,
          'status code',
          503,
        ),
      ),
    );

    expect(requestCount, 3);
    expect(delays, [
      const Duration(milliseconds: 500),
      const Duration(seconds: 1),
    ]);
  });
}
