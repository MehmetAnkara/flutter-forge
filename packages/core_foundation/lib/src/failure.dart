/// Base sealed type representing a domain-level failure.
sealed class Failure {
  /// Creates a [Failure] with a descriptive [message].
  const Failure(this.message);

  /// Human-readable or loggable description of the failure.
  final String message;
}

/// Failure caused by missing connectivity, DNS issues, or timeouts.
final class NetworkFailure extends Failure {
  /// Creates a [NetworkFailure] with an optional [message].
  const NetworkFailure([super.message = 'Network error occurred.']);
}

/// Failure when the requested resource does not exist.
final class NotFoundFailure extends Failure {
  /// Creates a [NotFoundFailure] with an optional [message].
  const NotFoundFailure([super.message = 'Requested resource was not found.']);
}

/// Failure when the client exceeds the allowed request rate.
final class RateLimitedFailure extends Failure {
  const RateLimitedFailure([
    super.message = 'Too many requests. Please try again later.',
  ]);
}

/// Failure returned by the backend server (e.g. 4xx or 5xx responses).
final class ServerFailure extends Failure {
  /// Creates a [ServerFailure] with an optional [message] and HTTP [statusCode].
  const ServerFailure([
    super.message = 'Server error occurred.',
    this.statusCode,
  ]);

  /// Optional HTTP status code associated with the server failure.
  final int? statusCode;
}

/// Fallback failure for unexpected or unrecognized errors.
final class UnknownFailure extends Failure {
  /// Creates an [UnknownFailure] with an optional [message].
  const UnknownFailure([super.message = 'An unexpected error occurred.']);
}
