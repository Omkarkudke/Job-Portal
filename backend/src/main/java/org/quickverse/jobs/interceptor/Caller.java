package org.quickverse.jobs.interceptor;

import java.util.UUID;

/** Who is calling. Kept on the request itself, never on the thread, so it cannot leak into another request. */
public record Caller(UUID id, String phone, boolean admin) {
}
