/// Represents the outcome of an operation that can either succeed with [T]
/// or fail with an error of type [E].
sealed class Result<T, E> {
  const Result();
}

/// Successful outcome wrapping a [value] of type [T].
final class Ok<T, E> extends Result<T, E> {
  const Ok(this.value);

  final T value;
}

/// Failed outcome wrapping an [error] of type [E].
final class Err<T, E> extends Result<T, E> {
  /// Creates a failed [Result] holding [error].
  const Err(this.error);

  /// The error produced by the failed operation.
  final E error;
}
