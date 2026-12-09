package com.personaltoolbox.common;

import java.util.List;
import java.util.Map;
import org.springframework.http.HttpStatus;

/** Business error rendered as {@code ApiError} (docs/openapi.yaml). Messages are safe Vietnamese text, never user content. */
public class ApiException extends RuntimeException {
    private final HttpStatus status;
    private final String code;
    private final List<FieldMessage> fieldErrors;
    private final Map<String, Object> extra;

    public ApiException(
            HttpStatus status, String code, String message, List<FieldMessage> fieldErrors, Map<String, Object> extra) {
        super(message, null, false, false);
        this.status = status;
        this.code = code;
        this.fieldErrors = fieldErrors;
        this.extra = extra;
    }

    public ApiException(HttpStatus status, String code, String message) {
        this(status, code, message, List.of(), Map.of());
    }

    public static ApiException notFound() {
        return new ApiException(HttpStatus.NOT_FOUND, "NOT_FOUND", "Không tìm thấy.");
    }

    public static ApiException quota(String message) {
        return new ApiException(HttpStatus.UNPROCESSABLE_ENTITY, "QUOTA_EXCEEDED", message);
    }

    public HttpStatus status() {
        return status;
    }

    public String code() {
        return code;
    }

    public List<FieldMessage> fieldErrors() {
        return fieldErrors;
    }

    public Map<String, Object> extra() {
        return extra;
    }

    public record FieldMessage(String field, String message) {}
}
