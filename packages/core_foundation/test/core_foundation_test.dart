import 'package:core_foundation/core_foundation.dart';
import 'package:test/test.dart';

void main() {
  group('Result', () {
    test('exhaustive switch handles Ok and Err', () {
      String describe(Result<int, Failure> result) {
        return switch (result) {
          Ok(:final value) => 'ok: $value',
          Err(:final error) => 'err: ${error.message}',
        };
      }

      const okResult = Ok<int, Failure>(42);
      const errResult = Err<int, Failure>(NotFoundFailure('Missing'));

      expect(describe(okResult), 'ok: 42');
      expect(describe(errResult), 'err: Missing');
    });
  });

  group('Failure', () {
    test('exhaustive switch covers all Failure subtypes', () {
      String label(Failure failure) {
        return switch (failure) {
          NetworkFailure() => 'network',
          NotFoundFailure() => 'not_found',
          RateLimitedFailure() => 'rate_limited',
          ServerFailure() => 'server',
          UnknownFailure() => 'unknown',
        };
      }

      expect(label(const NetworkFailure()), 'network');
      expect(label(const NotFoundFailure()), 'not_found');
      expect(label(const RateLimitedFailure()), 'rate_limited');
      expect(label(const ServerFailure()), 'server');
      expect(label(const UnknownFailure()), 'unknown');
    });
  });

  test('fromCode maps backend error codes accurately', () {
    expect(Failure.fromCode('NOT_FOUND'), isA<NotFoundFailure>());

    final badRequest = Failure.fromCode('BAD_REQUEST');
    expect(badRequest, isA<ServerFailure>());
    expect((badRequest as ServerFailure).statusCode, 400);

    expect(Failure.fromCode('RATE_LIMITED'), isA<RateLimitedFailure>());

    final internal = Failure.fromCode('INTERNAL');
    expect(internal, isA<ServerFailure>());
    expect((internal as ServerFailure).statusCode, 500);

    final unknown = Failure.fromCode('SOMETHING_ELSE');
    expect(unknown, isA<UnknownFailure>());
    expect(unknown.message, contains('SOMETHING_ELSE'));
  });
}
