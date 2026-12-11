import 'package:core_foundation/core_foundation.dart';
import 'package:core_network/core_network.dart';
import 'package:dio/dio.dart';
import 'package:test/test.dart';

void main() {
  test('uses the HTTP status when the error body disagrees', () {
    final request = RequestOptions(path: '/jobs/123');
    final response = Response<Map<String, Object?>>(
      requestOptions: request,
      statusCode: 404,
      data: {
        'error': {'code': 'INTERNAL'},
      },
    );

    final error = DioException.badResponse(
      statusCode: 404,
      requestOptions: request,
      response: response,
    );

    final failure = mapDioExceptionToFailure(error);

    expect(failure, isA<NotFoundFailure>());
  });
  test('uses known error body codes when the HTTP status is missing', () {
    final expectedFailures = <String, Failure>{
      'BAD_REQUEST': const ServerFailure('Invalid request.', 400),
      'NOT_FOUND': const NotFoundFailure(),
      'RATE_LIMITED': const RateLimitedFailure(),
      'INTERNAL': const ServerFailure('Internal server error.', 500),
    };

    for (final entry in expectedFailures.entries) {
      final request = RequestOptions(path: '/jobs');
      final response = Response<Map<String, Object?>>(
        requestOptions: request,
        data: {
          'error': {'code': entry.key},
        },
      );
      final error = DioException(
        requestOptions: request,
        response: response,
        type: DioExceptionType.badResponse,
      );

      final failure = mapDioExceptionToFailure(error);
      final expected = entry.value;

      expect(failure.runtimeType, expected.runtimeType, reason: entry.key);

      if (expected is ServerFailure) {
        expect((failure as ServerFailure).statusCode, expected.statusCode);
      }
    }
  });
}
