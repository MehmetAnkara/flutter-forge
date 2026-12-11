import 'package:core_foundation/core_foundation.dart';
import 'package:core_network/core_network.dart';
import 'package:dio/dio.dart';
import 'package:test/test.dart';

void main() {
  test('returns the response body in Ok when GET succeeds', () async {
    final dio = Dio(BaseOptions(baseUrl: 'https://example.com'));
    final client = ApiClient(dio);
    addTearDown(client.close);

    const body = <String, Object?>{
      'items': [
        {'id': 'job-123'},
      ],
      'nextCursor': null,
    };

    dio.interceptors.add(
      InterceptorsWrapper(
        onRequest: (options, handler) {
          handler.resolve(
            Response<Map<String, Object?>>(
              requestOptions: options,
              statusCode: 200,
              data: body,
            ),
          );
        },
      ),
    );

    final result = await client.get<Map<String, Object?>>('/v1/jobs');

    expect(
      result,
      isA<Ok<Map<String, Object?>, Failure>>()
          .having((ok) => ok.value, 'value', body),
    );
  });

  test('returns NotFoundFailure in Err when GET receives 404', () async {
    final dio = Dio(BaseOptions(baseUrl: 'https://example.com'));
    final client = ApiClient(dio);
    addTearDown(client.close);

    dio.interceptors.add(
      InterceptorsWrapper(
        onRequest: (options, handler) {
          handler.reject(
            DioException.badResponse(
              statusCode: 404,
              requestOptions: options,
              response: Response<void>(
                requestOptions: options,
                statusCode: 404,
              ),
            ),
            true,
          );
        },
      ),
    );

    final result = await client.get<Map<String, Object?>>('/v1/jobs/missing');

    expect(
      result,
      isA<Err<Map<String, Object?>, Failure>>()
          .having((err) => err.error, 'error', isA<NotFoundFailure>()),
    );
  });
}
