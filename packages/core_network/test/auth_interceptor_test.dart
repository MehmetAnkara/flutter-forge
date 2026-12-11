import 'package:core_network/core_network.dart';
import 'package:dio/dio.dart';
import 'package:test/test.dart';

void main() {
  test('adds the access token as a Bearer authorization header', () async {
    final dio = Dio(BaseOptions(baseUrl: 'https://example.com'));
    addTearDown(() => dio.close());

    dio.interceptors.add(
      AuthInterceptor(readAccessToken: () async => 'kart-123'),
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

    expect(response.requestOptions.headers['Authorization'], 'Bearer kart-123');
  });

  test(
    'forwards the request without authorization when no token exists',
    () async {
      final dio = Dio(BaseOptions(baseUrl: 'https://example.com'));
      addTearDown(() => dio.close());

      dio.interceptors.add(AuthInterceptor(readAccessToken: () async => null));

      dio.interceptors.add(
        InterceptorsWrapper(
          onRequest: (options, handler) {
            handler.resolve(
              Response<String>(requestOptions: options, statusCode: 200),
            );
          },
        ),
      );

      final response = await dio.get<String>('/jobs');

      expect(
        response.requestOptions.headers.containsKey('Authorization'),
        isFalse,
      );
      expect(response.statusCode, 200);
    },
  );
}
