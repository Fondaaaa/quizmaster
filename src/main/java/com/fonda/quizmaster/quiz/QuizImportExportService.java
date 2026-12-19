package com.fonda.quizmaster.quiz;

import com.fonda.quizmaster.quiz.QuizExportBundle.ExportedCategory;
import com.fonda.quizmaster.quiz.QuizExportBundle.ExportedMedia;
import com.fonda.quizmaster.quiz.QuizExportBundle.ExportedQuestion;
import com.fonda.quizmaster.quiz.QuizExportBundle.ExportedQuiz;
import com.fonda.quizmaster.web.BadRequestException;
import com.fonda.quizmaster.web.NotFoundException;
import com.fonda.quizmaster.web.dto.QuizDetail;
import jakarta.validation.ConstraintViolation;
import jakarta.validation.Validator;
import java.io.ByteArrayOutputStream;
import java.io.FilterInputStream;
import java.io.IOException;
import java.io.InputStream;
import java.io.OutputStream;
import java.io.UncheckedIOException;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Path;
import java.time.Instant;
import java.util.ArrayList;
import java.util.Enumeration;
import java.util.HashMap;
import java.util.HashSet;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Set;
import java.util.stream.Collectors;
import java.util.zip.ZipEntry;
import java.util.zip.ZipException;
import java.util.zip.ZipFile;
import java.util.zip.ZipOutputStream;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.core.io.Resource;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.transaction.support.TransactionTemplate;
import org.springframework.util.unit.DataSize;
import org.springframework.web.multipart.MultipartFile;
import tools.jackson.core.JacksonException;
import tools.jackson.databind.json.JsonMapper;

@Service
public class QuizImportExportService {

    private static final Logger log = LoggerFactory.getLogger(QuizImportExportService.class);

    public static final String MANIFEST_ENTRY = "quiz.json";
    public static final String MEDIA_PREFIX = "media/";

    private static final int MAX_ZIP_ENTRIES = 500;
    private static final long MAX_JSON_BYTES = 5L * 1024 * 1024;
    private static final JsonMapper MAPPER = JsonMapper.builder().build();

    public record MediaArchiveEntry(String zipPath, String storagePath) {}

    public record ExportedArchive(
            String filename,
            QuizExportBundle bundle,
            List<MediaArchiveEntry> mediaEntries) {}

    private final QuizRepository quizzes;
    private final MediaStorage mediaStorage;
    private final Validator validator;
    private final TransactionTemplate transactionTemplate;
    private final DataSize maxImportSize;

    public QuizImportExportService(
            QuizRepository quizzes,
            MediaStorage mediaStorage,
            Validator validator,
            TransactionTemplate transactionTemplate,
            @Value("${quizmaster.import.max-size:100MB}") DataSize maxImportSize) {
        this.quizzes = quizzes;
        this.mediaStorage = mediaStorage;
        this.validator = validator;
        this.transactionTemplate = transactionTemplate;
        this.maxImportSize = maxImportSize;
    }

    @Transactional(readOnly = true)
    public ExportedArchive prepareExport(Long quizId) {
        Quiz quiz = quizzes.findById(quizId)
                .orElseThrow(() -> new NotFoundException("Quiz not found: " + quizId));

        List<MediaArchiveEntry> mediaEntries = new ArrayList<>();
        List<ExportedCategory> exportedCategories = new ArrayList<>();

        for (Category category : quiz.getCategories()) {
            List<ExportedQuestion> exportedQuestions = new ArrayList<>();
            for (Question question : category.getQuestions()) {
                List<ExportedMedia> exportedMedia = new ArrayList<>();
                for (Media media : question.getMedia()) {
                    // Fail fast if a referenced media file is missing on disk.
                    mediaStorage.loadAsResource(media.getPath());
                    String zipPath = MEDIA_PREFIX + media.getPath();
                    mediaEntries.add(new MediaArchiveEntry(zipPath, media.getPath()));
                    exportedMedia.add(new ExportedMedia(media.getKind(), media.getRole(), zipPath));
                }
                exportedQuestions.add(new ExportedQuestion(
                        question.getType(),
                        question.getText(),
                        question.getExplanation(),
                        List.copyOf(question.getOptions()),
                        question.getPoints(),
                        exportedMedia));
            }
            exportedCategories.add(new ExportedCategory(
                    category.getName(),
                    category.getDescription(),
                    category.getType(),
                    category.getDefaultPoints(),
                    exportedQuestions));
        }

        QuizExportBundle bundle = new QuizExportBundle(
                QuizExportBundle.CURRENT_SCHEMA_VERSION,
                Instant.now(),
                new ExportedQuiz(
                        quiz.getName(),
                        quiz.getDescription(),
                        quiz.getSettings() != null ? quiz.getSettings() : QuizSettings.defaults(),
                        exportedCategories));

        return new ExportedArchive(buildFilename(quiz.getName(), quiz.getId()), bundle, List.copyOf(mediaEntries));
    }

    public void writeArchive(ExportedArchive archive, OutputStream out) {
        try (ZipOutputStream zos = new ZipOutputStream(out, StandardCharsets.UTF_8)) {
            ZipEntry manifest = new ZipEntry(MANIFEST_ENTRY);
            zos.putNextEntry(manifest);
            byte[] json = MAPPER.writerWithDefaultPrettyPrinter().writeValueAsBytes(archive.bundle());
            zos.write(json);
            zos.closeEntry();

            Set<String> writtenEntries = new HashSet<>();
            for (MediaArchiveEntry entry : archive.mediaEntries()) {
                if (!writtenEntries.add(entry.zipPath())) {
                    continue;
                }
                Resource resource = mediaStorage.loadAsResource(entry.storagePath());
                zos.putNextEntry(new ZipEntry(entry.zipPath()));
                try (InputStream in = resource.getInputStream()) {
                    in.transferTo(zos);
                }
                zos.closeEntry();
            }
        } catch (IOException ex) {
            throw new UncheckedIOException("Failed to write quiz export archive", ex);
        }
    }

    public QuizDetail importQuiz(MultipartFile file) {
        if (file == null || file.isEmpty()) {
            throw new BadRequestException("Import file is empty");
        }
        long maxArchiveBytes = maxImportSize.toBytes();
        if (file.getSize() > maxArchiveBytes) {
            throw new BadRequestException("Import file is too large (max " + formatSize(maxImportSize) + ")");
        }

        Path tempZip = null;
        List<String> storedPaths = new ArrayList<>();
        try {
            tempZip = copyToTempFile(file, maxArchiveBytes);
            return importFromZipFile(tempZip, storedPaths);
        } catch (RuntimeException ex) {
            storedPaths.forEach(mediaStorage::deleteQuietly);
            throw ex;
        } finally {
            if (tempZip != null) {
                try {
                    Files.deleteIfExists(tempZip);
                } catch (IOException ex) {
                    log.warn("Failed to delete temporary import file '{}': {}", tempZip, ex.getMessage());
                }
            }
        }
    }

    private QuizDetail importFromZipFile(Path tempZip, List<String> storedPaths) {
        long maxTotalUncompressed = Math.max(maxImportSize.toBytes() * 2, 200L * 1024 * 1024);

        try (ZipFile zip = new ZipFile(tempZip.toFile(), StandardCharsets.UTF_8)) {
            Map<String, ZipEntry> entries = indexAndValidateEntries(zip);

            ZipEntry manifestEntry = entries.get(MANIFEST_ENTRY);
            if (manifestEntry == null || manifestEntry.isDirectory()) {
                throw new BadRequestException("Archive is missing " + MANIFEST_ENTRY);
            }

            byte[] manifestBytes = readBounded(zip, manifestEntry, MAX_JSON_BYTES, MANIFEST_ENTRY + " is too large");
            QuizExportBundle bundle = parseAndValidateBundle(manifestBytes);

            ExportedQuiz exportedQuiz = bundle.quiz();
            QuizSettings settings = exportedQuiz.settings() != null
                    ? exportedQuiz.settings()
                    : QuizSettings.defaults();

            validateBusinessRulesAndMedia(exportedQuiz, settings, entries);

            long[] totalExtracted = {manifestBytes.length};
            Quiz quiz = buildQuizEntity(exportedQuiz, settings, zip, entries, storedPaths, totalExtracted, maxTotalUncompressed);

            QuizDetail saved = transactionTemplate.execute(status -> QuizDetail.from(quizzes.saveAndFlush(quiz)));
            if (saved == null) {
                throw new IllegalStateException("Failed to persist imported quiz");
            }
            return saved;
        } catch (ZipException ex) {
            throw new BadRequestException("Invalid ZIP archive");
        } catch (IOException ex) {
            throw new UncheckedIOException("Failed to read quiz import archive", ex);
        }
    }

    private Map<String, ZipEntry> indexAndValidateEntries(ZipFile zip) {
        Map<String, ZipEntry> entries = new HashMap<>();
        Enumeration<? extends ZipEntry> enumeration = zip.entries();
        int count = 0;

        while (enumeration.hasMoreElements()) {
            count++;
            if (count > MAX_ZIP_ENTRIES) {
                throw new BadRequestException("Archive contains too many entries (max " + MAX_ZIP_ENTRIES + ")");
            }
            ZipEntry entry = enumeration.nextElement();
            String name = entry.getName();
            validateZipEntryName(name);
            if (entries.put(name, entry) != null) {
                throw new BadRequestException("Archive contains duplicate entry: " + name);
            }
        }
        return entries;
    }

    private QuizExportBundle parseAndValidateBundle(byte[] manifestBytes) {
        QuizExportBundle bundle;
        try {
            bundle = MAPPER.readValue(manifestBytes, QuizExportBundle.class);
        } catch (JacksonException ex) {
            throw new BadRequestException("Malformed " + MANIFEST_ENTRY + ": " + ex.getOriginalMessage());
        }

        if (bundle == null) {
            throw new BadRequestException("Malformed " + MANIFEST_ENTRY);
        }
        if (bundle.schemaVersion() != QuizExportBundle.CURRENT_SCHEMA_VERSION) {
            throw new BadRequestException(
                    "Unsupported quiz export schema version: " + bundle.schemaVersion());
        }

        Set<ConstraintViolation<QuizExportBundle>> violations = validator.validate(bundle);
        if (!violations.isEmpty()) {
            String details = violations.stream()
                    .map(v -> v.getPropertyPath() + ": " + v.getMessage())
                    .sorted()
                    .collect(Collectors.joining("; "));
            throw new BadRequestException("Invalid " + MANIFEST_ENTRY + ": " + details);
        }
        return bundle;
    }

    private void validateBusinessRulesAndMedia(
            ExportedQuiz exportedQuiz,
            QuizSettings settings,
            Map<String, ZipEntry> entries) {
        for (ExportedCategory cat : exportedQuiz.categories()) {
            if (settings.hasPointScale() && cat.questions().size() > settings.pointScale().size()) {
                throw new BadRequestException(
                        "Category '" + cat.name() + "' has " + cat.questions().size()
                                + " questions, exceeding point scale size of " + settings.pointScale().size());
            }

            for (ExportedQuestion q : cat.questions()) {
                validateUniqueOptionIds(q.options());
                for (ExportedMedia m : q.media()) {
                    validateMediaReference(m, entries);
                }
            }
        }
    }

    private void validateMediaReference(ExportedMedia media, Map<String, ZipEntry> entries) {
        String file = media.file();
        validateZipEntryName(file);
        if (!file.startsWith(MEDIA_PREFIX) || file.length() == MEDIA_PREFIX.length()) {
            throw new BadRequestException("Invalid media path in manifest: " + file);
        }
        String relativeName = file.substring(MEDIA_PREFIX.length());
        if (relativeName.contains("/")) {
            throw new BadRequestException("Invalid media path in manifest: " + file);
        }

        ZipEntry entry = entries.get(file);
        if (entry == null || entry.isDirectory()) {
            throw new BadRequestException("Missing media file in archive: " + file);
        }

        MediaKind inferredKind = mediaStorage.kindForFilename(relativeName);
        if (media.kind() != null && media.kind() != inferredKind) {
            throw new BadRequestException(
                    "Media kind mismatch for '" + file + "': declared " + media.kind() + ", expected " + inferredKind);
        }
    }

    private Quiz buildQuizEntity(
            ExportedQuiz exportedQuiz,
            QuizSettings settings,
            ZipFile zip,
            Map<String, ZipEntry> entries,
            List<String> storedPaths,
            long[] totalExtracted,
            long maxTotalUncompressed) throws IOException {
        Quiz quiz = new Quiz(exportedQuiz.name(), exportedQuiz.description());
        quiz.setSettings(settings);

        List<ExportedCategory> exportedCategories = exportedQuiz.categories();
        for (int catPos = 0; catPos < exportedCategories.size(); catPos++) {
            ExportedCategory expCat = exportedCategories.get(catPos);
            int defaultPoints = expCat.defaultPoints() != null ? expCat.defaultPoints() : 1;
            Category category = new Category(expCat.name(), expCat.description(), expCat.type(), defaultPoints);
            category.setPosition(catPos);
            quiz.addCategory(category);

            List<ExportedQuestion> exportedQuestions = expCat.questions();
            for (int qPos = 0; qPos < exportedQuestions.size(); qPos++) {
                ExportedQuestion expQ = exportedQuestions.get(qPos);
                Question question = new Question(expQ.text(), expQ.type(), expQ.options());
                question.setExplanation(expQ.explanation());
                question.setPosition(qPos);
                int points = settings.hasPointScale()
                        ? settings.pointScale().get(qPos)
                        : (expQ.points() != null ? expQ.points() : defaultPoints);
                question.setPoints(points);
                category.addQuestion(question);

                List<ExportedMedia> exportedMedia = expQ.media();
                for (int mPos = 0; mPos < exportedMedia.size(); mPos++) {
                    ExportedMedia expM = exportedMedia.get(mPos);
                    ZipEntry mediaEntry = entries.get(expM.file());
                    String relativeName = expM.file().substring(MEDIA_PREFIX.length());

                    MediaStorage.StoredMedia stored;
                    try (InputStream raw = zip.getInputStream(mediaEntry);
                            InputStream bounded = new TotalLimitInputStream(raw, totalExtracted, maxTotalUncompressed)) {
                        stored = mediaStorage.store(relativeName, bounded);
                    }
                    storedPaths.add(stored.relativePath());

                    MediaRole role = expM.role() != null ? expM.role() : MediaRole.QUESTION;
                    Media media = new Media(stored.kind(), role, stored.relativePath());
                    media.setPosition(mPos);
                    question.addMedia(media);
                }
            }
        }

        return quiz;
    }

    private Path copyToTempFile(MultipartFile file, long maxBytes) {
        Path tempFile;
        try {
            tempFile = Files.createTempFile("quiz-import-", ".zip");
        } catch (IOException ex) {
            throw new UncheckedIOException("Failed to create temporary import file", ex);
        }

        long written = 0;
        byte[] buffer = new byte[8192];
        try (InputStream in = file.getInputStream();
                OutputStream out = Files.newOutputStream(tempFile)) {
            int read;
            while ((read = in.read(buffer)) != -1) {
                written += read;
                if (written > maxBytes) {
                    out.close();
                    Files.deleteIfExists(tempFile);
                    throw new BadRequestException("Import file is too large (max " + formatSize(maxImportSize) + ")");
                }
                out.write(buffer, 0, read);
            }
        } catch (BadRequestException ex) {
            throw ex;
        } catch (IOException ex) {
            try {
                Files.deleteIfExists(tempFile);
            } catch (IOException ignored) {
                // Best-effort cleanup of temp file.
            }
            throw new UncheckedIOException("Failed to read uploaded import file", ex);
        }

        if (written == 0) {
            try {
                Files.deleteIfExists(tempFile);
            } catch (IOException ignored) {
                // Best-effort cleanup of temp file.
            }
            throw new BadRequestException("Import file is empty");
        }
        return tempFile;
    }

    private static byte[] readBounded(ZipFile zip, ZipEntry entry, long maxBytes, String tooLargeMessage)
            throws IOException {
        try (InputStream in = zip.getInputStream(entry);
                ByteArrayOutputStream out = new ByteArrayOutputStream()) {
            byte[] buffer = new byte[8192];
            long total = 0;
            int read;
            while ((read = in.read(buffer)) != -1) {
                total += read;
                if (total > maxBytes) {
                    throw new BadRequestException(tooLargeMessage);
                }
                out.write(buffer, 0, read);
            }
            return out.toByteArray();
        }
    }

    private static void validateZipEntryName(String name) {
        if (name == null || name.isBlank()
                || name.startsWith("/") || name.startsWith("\\")
                || name.contains("\\") || name.contains(":")) {
            throw new BadRequestException("Invalid archive entry path: " + name);
        }
        for (String segment : name.split("/")) {
            if ("..".equals(segment)) {
                throw new BadRequestException("Invalid archive entry path: " + name);
            }
        }
    }

    private static void validateUniqueOptionIds(List<McOption> options) {
        Set<String> seen = new HashSet<>();
        for (McOption option : options) {
            if (!seen.add(option.id())) {
                throw new BadRequestException("Duplicate option id: " + option.id());
            }
        }
    }

    private static String buildFilename(String quizName, Long quizId) {
        String slug = quizName == null ? "" : quizName.toLowerCase(Locale.ROOT)
                .replaceAll("[^a-z0-9]+", "-")
                .replaceAll("^-+|-+$", "");
        if (slug.length() > 60) {
            slug = slug.substring(0, 60).replaceAll("-+$", "");
        }
        if (slug.isBlank()) {
            slug = "quiz";
        }
        return slug + "-quiz-" + quizId + ".zip";
    }

    private static String formatSize(DataSize size) {
        long mb = size.toMegabytes();
        if (mb > 0 && DataSize.ofMegabytes(mb).toBytes() == size.toBytes()) {
            return mb + "MB";
        }
        return size.toBytes() + " bytes";
    }

    private static final class TotalLimitInputStream extends FilterInputStream {
        private final long[] totalExtracted;
        private final long maxTotal;

        TotalLimitInputStream(InputStream in, long[] totalExtracted, long maxTotal) {
            super(in);
            this.totalExtracted = totalExtracted;
            this.maxTotal = maxTotal;
        }

        @Override
        public int read() throws IOException {
            int b = super.read();
            if (b != -1) {
                account(1);
            }
            return b;
        }

        @Override
        public int read(byte[] b, int off, int len) throws IOException {
            int n = super.read(b, off, len);
            if (n > 0) {
                account(n);
            }
            return n;
        }

        private void account(int bytes) {
            totalExtracted[0] += bytes;
            if (totalExtracted[0] > maxTotal) {
                throw new BadRequestException("Archive uncompressed content exceeds maximum allowed size");
            }
        }
    }
}
