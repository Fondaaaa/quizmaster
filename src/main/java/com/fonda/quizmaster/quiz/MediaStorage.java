package com.fonda.quizmaster.quiz;

import com.fonda.quizmaster.web.BadRequestException;
import com.fonda.quizmaster.web.NotFoundException;
import java.io.IOException;
import java.io.InputStream;
import java.io.OutputStream;
import java.io.UncheckedIOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.Locale;
import java.util.Map;
import java.util.Set;
import java.util.UUID;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.core.io.FileSystemResource;
import org.springframework.core.io.Resource;
import org.springframework.http.MediaType;
import org.springframework.stereotype.Component;
import org.springframework.util.unit.DataSize;
import org.springframework.web.multipart.MultipartFile;

@Component
public class MediaStorage {

    private static final Logger log = LoggerFactory.getLogger(MediaStorage.class);

    public record StoredMedia(MediaKind kind, String relativePath) {}

    private record AllowedType(MediaKind kind, String canonicalContentType, Set<String> acceptedContentTypes) {}

    private static final Map<String, AllowedType> ALLOWED_BY_EXT = Map.ofEntries(
            Map.entry("png", new AllowedType(MediaKind.IMAGE, "image/png", Set.of("image/png"))),
            Map.entry("jpg", new AllowedType(MediaKind.IMAGE, "image/jpeg", Set.of("image/jpeg"))),
            Map.entry("jpeg", new AllowedType(MediaKind.IMAGE, "image/jpeg", Set.of("image/jpeg"))),
            Map.entry("webp", new AllowedType(MediaKind.IMAGE, "image/webp", Set.of("image/webp"))),
            Map.entry("gif", new AllowedType(MediaKind.IMAGE, "image/gif", Set.of("image/gif"))),
            Map.entry("mp3", new AllowedType(MediaKind.AUDIO, "audio/mpeg", Set.of("audio/mpeg"))),
            Map.entry("ogg", new AllowedType(MediaKind.AUDIO, "audio/ogg", Set.of("audio/ogg"))),
            Map.entry("wav", new AllowedType(MediaKind.AUDIO, "audio/wav", Set.of("audio/wav", "audio/x-wav", "audio/wave"))),
            Map.entry("m4a", new AllowedType(MediaKind.AUDIO, "audio/mp4", Set.of("audio/mp4", "audio/x-m4a"))),
            Map.entry("mp4", new AllowedType(MediaKind.VIDEO, "video/mp4", Set.of("video/mp4"))),
            Map.entry("webm", new AllowedType(MediaKind.VIDEO, "video/webm", Set.of("video/webm"))));

    private final Path rootDir;
    private final DataSize maxSize;

    public MediaStorage(
            @Value("${quizmaster.media.dir:data/media}") String mediaDir,
            @Value("${quizmaster.media.max-size:25MB}") DataSize maxSize) {
        this.rootDir = Path.of(mediaDir).toAbsolutePath().normalize();
        this.maxSize = maxSize;
    }

    public StoredMedia store(MultipartFile file) {
        if (file == null || file.isEmpty()) {
            throw new BadRequestException("File is empty");
        }
        if (file.getSize() > maxSize.toBytes()) {
            throw new BadRequestException("File is too large (max " + formatSize(maxSize) + ")");
        }

        String ext = extractExtension(file.getOriginalFilename());
        AllowedType allowed = ALLOWED_BY_EXT.get(ext);
        if (allowed == null) {
            throw new BadRequestException("Unsupported file extension: " + ext);
        }

        String contentType = normalizeContentType(file.getContentType());
        if (contentType == null || !allowed.acceptedContentTypes().contains(contentType)) {
            throw new BadRequestException("Unsupported or mismatched content type: " + file.getContentType());
        }

        String generatedName = UUID.randomUUID() + "." + ext;
        Path target = resolveSafe(generatedName);
        try {
            Files.createDirectories(rootDir);
            try (InputStream in = file.getInputStream()) {
                Files.copy(in, target);
            }
        } catch (IOException ex) {
            throw new UncheckedIOException("Failed to store media file", ex);
        }

        return new StoredMedia(allowed.kind(), generatedName);
    }

    public StoredMedia store(String filename, InputStream content) {
        if (content == null) {
            throw new BadRequestException("File is empty");
        }

        String ext = extractExtension(filename);
        AllowedType allowed = ALLOWED_BY_EXT.get(ext);
        if (allowed == null) {
            throw new BadRequestException("Unsupported file extension: " + ext);
        }

        String generatedName = UUID.randomUUID() + "." + ext;
        Path target = resolveSafe(generatedName);
        long limit = maxSize.toBytes();
        long written = 0;

        try {
            Files.createDirectories(rootDir);
            byte[] buffer = new byte[8192];
            try (OutputStream out = Files.newOutputStream(target)) {
                int read;
                while ((read = content.read(buffer)) != -1) {
                    written += read;
                    if (written > limit) {
                        out.close();
                        deleteQuietly(generatedName);
                        throw new BadRequestException("File is too large (max " + formatSize(maxSize) + ")");
                    }
                    out.write(buffer, 0, read);
                }
            }
        } catch (BadRequestException ex) {
            deleteQuietly(generatedName);
            throw ex;
        } catch (IOException ex) {
            deleteQuietly(generatedName);
            throw new UncheckedIOException("Failed to store media file", ex);
        }

        if (written == 0) {
            deleteQuietly(generatedName);
            throw new BadRequestException("File is empty");
        }

        return new StoredMedia(allowed.kind(), generatedName);
    }

    public MediaKind kindForFilename(String filename) {
        String ext = extractExtension(filename);
        AllowedType allowed = ALLOWED_BY_EXT.get(ext);
        if (allowed == null) {
            throw new BadRequestException("Unsupported file extension: " + ext);
        }
        return allowed.kind();
    }

    public Resource loadAsResource(String relativePath) {
        Path target = resolveSafe(relativePath);
        if (!Files.isRegularFile(target)) {
            throw new NotFoundException("Media file not found");
        }
        return new FileSystemResource(target);
    }

    public MediaType contentTypeFor(String relativePath) {
        String ext = extractExtensionOrNull(relativePath);
        AllowedType allowed = ext == null ? null : ALLOWED_BY_EXT.get(ext);
        return allowed == null
                ? MediaType.APPLICATION_OCTET_STREAM
                : MediaType.parseMediaType(allowed.canonicalContentType());
    }

    public void deleteQuietly(String relativePath) {
        if (relativePath == null || relativePath.isBlank()) {
            return;
        }
        try {
            Path target = resolveSafe(relativePath);
            Files.deleteIfExists(target);
        } catch (BadRequestException | IOException ex) {
            log.warn("Failed to delete media file '{}': {}", relativePath, ex.getMessage());
        }
    }

    public DataSize maxSize() {
        return maxSize;
    }

    Path resolveSafe(String relativePath) {
        if (relativePath == null || relativePath.isBlank()
                || relativePath.contains("/") || relativePath.contains("\\") || relativePath.contains("..")) {
            throw new BadRequestException("Invalid media path");
        }
        Path resolved = rootDir.resolve(relativePath).normalize();
        if (!resolved.startsWith(rootDir) || resolved.equals(rootDir)) {
            throw new BadRequestException("Invalid media path");
        }
        return resolved;
    }

    private static String extractExtension(String filename) {
        String ext = extractExtensionOrNull(filename);
        if (ext == null) {
            throw new BadRequestException("File must have an extension");
        }
        return ext;
    }

    private static String extractExtensionOrNull(String filename) {
        if (filename == null || filename.isBlank()) {
            return null;
        }
        int dot = filename.lastIndexOf('.');
        if (dot < 0 || dot == filename.length() - 1) {
            return null;
        }
        return filename.substring(dot + 1).toLowerCase(Locale.ROOT);
    }

    private static String normalizeContentType(String raw) {
        if (raw == null || raw.isBlank()) {
            return null;
        }
        int semi = raw.indexOf(';');
        String base = semi >= 0 ? raw.substring(0, semi) : raw;
        return base.trim().toLowerCase(Locale.ROOT);
    }

    private static String formatSize(DataSize size) {
        long mb = size.toMegabytes();
        if (mb > 0 && DataSize.ofMegabytes(mb).toBytes() == size.toBytes()) {
            return mb + "MB";
        }
        return size.toBytes() + " bytes";
    }
}
