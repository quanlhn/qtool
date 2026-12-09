package com.personaltoolbox.svg;

import com.personaltoolbox.security.CurrentUser;
import java.nio.charset.StandardCharsets;
import java.util.List;
import java.util.UUID;
import org.springframework.http.ContentDisposition;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/svg-collections")
public class SvgCollectionController {
    private final SvgSyncService svg;

    SvgCollectionController(SvgSyncService svg) {
        this.svg = svg;
    }

    @GetMapping
    List<SvgDtos.CollectionView> list(@AuthenticationPrincipal Jwt jwt) {
        return svg.list(CurrentUser.id(jwt));
    }

    @GetMapping("/{id}")
    SvgDtos.CollectionView get(@AuthenticationPrincipal Jwt jwt, @PathVariable UUID id) {
        return svg.get(CurrentUser.id(jwt), id);
    }

    @PutMapping("/{id}")
    ResponseEntity<SvgDtos.CollectionView> put(
            @AuthenticationPrincipal Jwt jwt, @PathVariable UUID id, @RequestBody SvgDtos.CollectionInput body) {
        UUID owner = CurrentUser.id(jwt);
        boolean created = svg.put(owner, id, body);
        return ResponseEntity.status(created ? HttpStatus.CREATED : HttpStatus.OK)
                .body(svg.get(owner, id));
    }

    @GetMapping("/{id}/items")
    List<SvgDtos.ItemView> items(@AuthenticationPrincipal Jwt jwt, @PathVariable UUID id) {
        return svg.items(CurrentUser.id(jwt), id);
    }

    @PutMapping("/{id}/items/{itemId}")
    ResponseEntity<SvgDtos.ItemView> putItem(
            @AuthenticationPrincipal Jwt jwt,
            @PathVariable UUID id,
            @PathVariable String itemId,
            @RequestBody SvgDtos.ItemUpload body) {
        boolean stored = svg.putItem(CurrentUser.id(jwt), id, itemId, body);
        return ResponseEntity.status(stored ? HttpStatus.CREATED : HttpStatus.OK)
                .body(new SvgDtos.ItemView(
                        itemId,
                        body.name().strip(),
                        body.sizeBytes(),
                        body.sha256(),
                        !stored && isCommitted(jwt, id, itemId)));
    }

    /** Raw bytes as a download, never rendered by the browser from this origin (research R8). */
    @GetMapping("/{id}/items/{itemId}/content")
    ResponseEntity<byte[]> content(
            @AuthenticationPrincipal Jwt jwt, @PathVariable UUID id, @PathVariable String itemId) {
        SvgDtos.Content content = svg.content(CurrentUser.id(jwt), id, itemId);
        return ResponseEntity.ok()
                .contentType(MediaType.APPLICATION_OCTET_STREAM)
                .header(
                        HttpHeaders.CONTENT_DISPOSITION,
                        ContentDisposition.attachment()
                                .filename(content.name(), StandardCharsets.UTF_8)
                                .build()
                                .toString())
                .header("X-Content-Type-Options", "nosniff")
                .body(content.bytes());
    }

    @PostMapping("/{id}/commit")
    SvgDtos.CollectionView commit(
            @AuthenticationPrincipal Jwt jwt, @PathVariable UUID id, @RequestBody SvgDtos.CommitInput body) {
        return svg.commit(CurrentUser.id(jwt), id, body);
    }

    private boolean isCommitted(Jwt jwt, UUID id, String itemId) {
        return svg.items(CurrentUser.id(jwt), id).stream().anyMatch(i -> i.id().equals(itemId) && i.committed());
    }
}
