package com.fonda.quizmaster.quiz;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import com.fonda.quizmaster.web.BadRequestException;
import com.fonda.quizmaster.web.NotFoundException;
import com.fonda.quizmaster.web.dto.CategoryDetail;
import com.fonda.quizmaster.web.dto.CategoryRequest;
import com.fonda.quizmaster.web.dto.MediaResponse;
import com.fonda.quizmaster.web.dto.QuestionRequest;
import com.fonda.quizmaster.web.dto.QuestionResponse;
import com.fonda.quizmaster.web.dto.QuizDetail;
import com.fonda.quizmaster.web.dto.QuizRequest;
import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.List;
import java.util.Map;
import java.util.zip.ZipEntry;
import java.util.zip.ZipOutputStream;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.mock.web.MockMultipartFile;

@SpringBootTest
class QuizImportExportServiceTest {

    @Autowired
    private QuizService quizService;

    @Autowired
    private MediaService mediaService;

    @Autowired
    private QuizImportExportService importExportService;

    @Autowired
    private QuizRepository quizRepository;

    @Autowired
    private MediaRepository mediaRepository;

    @Value("${quizmaster.media.dir}")
    private String mediaDir;

    @AfterEach
    void cleanUp() throws Exception {
        quizRepository.deleteAll();
        Path dir = Path.of(mediaDir);
        if (Files.isDirectory(dir)) {
            try (var stream = Files.list(dir)) {
                for (Path p : stream.toList()) {
                    Files.deleteIfExists(p);
                }
            }
        }
    }

    @Test
    void roundTripQuizWithCategoriesQuestionsSettingsAndMedia() throws Exception {
        QuizDetail original = quizService.createQuiz(new QuizRequest(
                "Pub Trivia Night!",
                "Friday edition",
                new QuizSettings(List.of(100, 200))));

        CategoryDetail science = quizService.addCategory(
                original.id(), new CategoryRequest("Science", "Lab stuff", QuestionKind.MULTIPLE_CHOICE, 10));
        CategoryDetail music = quizService.addCategory(
                original.id(), new CategoryRequest("Music", null, QuestionKind.OPEN, 5));

        QuestionResponse q0 = quizService.addQuestionToCategory(science.id(), new QuestionRequest(
                "Chemical symbol for water?",
                null,
                "Two hydrogens and one oxygen",
                List.of(
                        new McOption("a", "H2O", true),
                        new McOption("b", "CO2", false)),
                null));
        QuestionResponse q1 = quizService.addQuestionToCategory(science.id(), new QuestionRequest(
                "Name the red planet",
                QuestionKind.OPEN,
                null,
                List.of(new McOption("a", "Mars", true)),
                null));
        QuestionResponse q2 = quizService.addQuestionToCategory(music.id(), new QuestionRequest(
                "Identify this riff",
                null,
                "Classic 1970s rock",
                List.of(new McOption("a", "Smoke on the Water", true)),
                null));

        byte[] pngBytes = new byte[] {(byte) 0x89, 0x50, 0x4E, 0x47, 0x0D, 0x0A};
        byte[] mp3Bytes = new byte[] {0x49, 0x44, 0x33, 0x01, 0x02};
        MediaResponse origImg = mediaService.upload(
                q0.id(), MediaRole.QUESTION, new MockMultipartFile("file", "water.png", "image/png", pngBytes));
        MediaResponse origAudio = mediaService.upload(
                q2.id(), MediaRole.ANSWER, new MockMultipartFile("file", "riff.mp3", "audio/mpeg", mp3Bytes));

        String origImgPath = mediaRepository.findById(origImg.id()).orElseThrow().getPath();
        String origAudioPath = mediaRepository.findById(origAudio.id()).orElseThrow().getPath();

        QuizImportExportService.ExportedArchive archive = importExportService.prepareExport(original.id());
        assertThat(archive.filename()).isEqualTo("pub-trivia-night-quiz-" + original.id() + ".zip");

        ByteArrayOutputStream baos = new ByteArrayOutputStream();
        importExportService.writeArchive(archive, baos);

        QuizDetail imported = importExportService.importQuiz(
                new MockMultipartFile("file", archive.filename(), "application/zip", baos.toByteArray()));

        assertThat(imported.id()).isNotNull().isNotEqualTo(original.id());
        assertThat(imported.name()).isEqualTo("Pub Trivia Night!");
        assertThat(imported.description()).isEqualTo("Friday edition");
        assertThat(imported.settings().pointScale()).containsExactly(100, 200);
        assertThat(imported.categories()).hasSize(2);

        CategoryDetail impScience = imported.categories().get(0);
        assertThat(impScience.position()).isEqualTo(0);
        assertThat(impScience.name()).isEqualTo("Science");
        assertThat(impScience.description()).isEqualTo("Lab stuff");
        assertThat(impScience.type()).isEqualTo(QuestionKind.MULTIPLE_CHOICE);
        assertThat(impScience.defaultPoints()).isEqualTo(10);
        assertThat(impScience.questions()).hasSize(2);

        QuestionResponse impQ0 = impScience.questions().get(0);
        assertThat(impQ0.position()).isEqualTo(0);
        assertThat(impQ0.type()).isNull();
        assertThat(impQ0.text()).isEqualTo("Chemical symbol for water?");
        assertThat(impQ0.explanation()).isEqualTo("Two hydrogens and one oxygen");
        assertThat(impQ0.points()).isEqualTo(100);
        assertThat(impQ0.options()).containsExactly(
                new McOption("a", "H2O", true),
                new McOption("b", "CO2", false));
        assertThat(impQ0.media()).hasSize(1);
        MediaResponse impImg = impQ0.media().getFirst();
        assertThat(impImg.id()).isNotEqualTo(origImg.id());
        assertThat(impImg.kind()).isEqualTo(MediaKind.IMAGE);
        assertThat(impImg.role()).isEqualTo(MediaRole.QUESTION);
        assertThat(mediaService.load(impImg.id()).resource().getContentAsByteArray()).isEqualTo(pngBytes);
        assertThat(mediaRepository.findById(impImg.id()).orElseThrow().getPath()).isNotEqualTo(origImgPath);

        QuestionResponse impQ1 = impScience.questions().get(1);
        assertThat(impQ1.position()).isEqualTo(1);
        assertThat(impQ1.type()).isEqualTo(QuestionKind.OPEN);
        assertThat(impQ1.points()).isEqualTo(200);

        CategoryDetail impMusic = imported.categories().get(1);
        assertThat(impMusic.position()).isEqualTo(1);
        QuestionResponse impQ2 = impMusic.questions().getFirst();
        assertThat(impQ2.points()).isEqualTo(100);
        assertThat(impQ2.media()).hasSize(1);
        MediaResponse impAudio = impQ2.media().getFirst();
        assertThat(impAudio.id()).isNotEqualTo(origAudio.id());
        assertThat(impAudio.kind()).isEqualTo(MediaKind.AUDIO);
        assertThat(impAudio.role()).isEqualTo(MediaRole.ANSWER);
        assertThat(mediaService.load(impAudio.id()).resource().getContentAsByteArray()).isEqualTo(mp3Bytes);
        assertThat(mediaRepository.findById(impAudio.id()).orElseThrow().getPath()).isNotEqualTo(origAudioPath);
    }

    @Test
    void roundTripMediaLessFreeformQuiz() {
        QuizDetail original = quizService.createQuiz(new QuizRequest("Quick Quiz", null, null));
        CategoryDetail cat = quizService.addCategory(
                original.id(), new CategoryRequest("General", null, QuestionKind.OPEN, 3));
        quizService.addQuestionToCategory(cat.id(), new QuestionRequest(
                "Capital of Italy?", null, null, List.of(new McOption("a", "Rome", true)), 7));

        QuizImportExportService.ExportedArchive archive = importExportService.prepareExport(original.id());
        ByteArrayOutputStream baos = new ByteArrayOutputStream();
        importExportService.writeArchive(archive, baos);

        QuizDetail imported = importExportService.importQuiz(
                new MockMultipartFile("file", "quiz.zip", "application/zip", baos.toByteArray()));

        assertThat(imported.settings().hasPointScale()).isFalse();
        assertThat(imported.categories()).hasSize(1);
        assertThat(imported.categories().getFirst().questions().getFirst().points()).isEqualTo(7);
    }

    @Test
    void prepareExportThrowsNotFoundForMissingQuiz() {
        assertThatThrownBy(() -> importExportService.prepareExport(999999L))
                .isInstanceOf(NotFoundException.class);
    }

    @Test
    void rejectsEmptyNonZipMissingManifestMalformedJsonAndUnsupportedSchema() throws Exception {
        assertThatThrownBy(() -> importExportService.importQuiz(
                new MockMultipartFile("file", "empty.zip", "application/zip", new byte[0])))
                .isInstanceOf(BadRequestException.class)
                .hasMessageContaining("empty");

        assertThatThrownBy(() -> importExportService.importQuiz(
                new MockMultipartFile("file", "not-a-zip.zip", "application/zip", "hello".getBytes(StandardCharsets.UTF_8))))
                .isInstanceOf(BadRequestException.class)
                .hasMessageContaining("Invalid ZIP");

        byte[] noManifest = buildZip(Map.of("notes.txt", "hi".getBytes(StandardCharsets.UTF_8)));
        assertThatThrownBy(() -> importExportService.importQuiz(
                new MockMultipartFile("file", "no-manifest.zip", "application/zip", noManifest)))
                .isInstanceOf(BadRequestException.class)
                .hasMessageContaining("quiz.json");

        byte[] malformedJson = buildZip(Map.of("quiz.json", "{not valid json".getBytes(StandardCharsets.UTF_8)));
        assertThatThrownBy(() -> importExportService.importQuiz(
                new MockMultipartFile("file", "bad.zip", "application/zip", malformedJson)))
                .isInstanceOf(BadRequestException.class)
                .hasMessageContaining("Malformed");

        byte[] unsupportedSchema = buildZip(Map.of("quiz.json", """
                {"schemaVersion": 99, "quiz": {"name": "Future Quiz", "categories": []}}
                """.getBytes(StandardCharsets.UTF_8)));
        assertThatThrownBy(() -> importExportService.importQuiz(
                new MockMultipartFile("file", "future.zip", "application/zip", unsupportedSchema)))
                .isInstanceOf(BadRequestException.class)
                .hasMessageContaining("schema version");
    }

    @Test
    void rejectsValidationAndBusinessRuleViolations() throws Exception {
        byte[] blankName = buildZip(Map.of("quiz.json", """
                {"schemaVersion": 1, "quiz": {"name": "   ", "categories": []}}
                """.getBytes(StandardCharsets.UTF_8)));
        assertThatThrownBy(() -> importExportService.importQuiz(
                new MockMultipartFile("file", "blank.zip", "application/zip", blankName)))
                .isInstanceOf(BadRequestException.class)
                .hasMessageContaining("Invalid quiz.json");

        byte[] duplicateOptions = buildZip(Map.of("quiz.json", """
                {
                  "schemaVersion": 1,
                  "quiz": {
                    "name": "Dup Opts",
                    "categories": [{
                      "name": "Cat",
                      "type": "MULTIPLE_CHOICE",
                      "questions": [{
                        "text": "Q1",
                        "options": [
                          {"id": "a", "text": "One", "correct": true},
                          {"id": "a", "text": "Two", "correct": false}
                        ]
                      }]
                    }]
                  }
                }
                """.getBytes(StandardCharsets.UTF_8)));
        assertThatThrownBy(() -> importExportService.importQuiz(
                new MockMultipartFile("file", "dup.zip", "application/zip", duplicateOptions)))
                .isInstanceOf(BadRequestException.class)
                .hasMessageContaining("Duplicate option id");

        byte[] exceedsScale = buildZip(Map.of("quiz.json", """
                {
                  "schemaVersion": 1,
                  "quiz": {
                    "name": "Too Many",
                    "settings": {"pointScale": [100]},
                    "categories": [{
                      "name": "Cat",
                      "type": "OPEN",
                      "questions": [
                        {"text": "Q1", "options": []},
                        {"text": "Q2", "options": []}
                      ]
                    }]
                  }
                }
                """.getBytes(StandardCharsets.UTF_8)));
        assertThatThrownBy(() -> importExportService.importQuiz(
                new MockMultipartFile("file", "scale.zip", "application/zip", exceedsScale)))
                .isInstanceOf(BadRequestException.class)
                .hasMessageContaining("point scale");
    }

    @Test
    void rejectsMissingMediaDisallowedExtensionKindMismatchAndPathTraversal() throws Exception {
        byte[] missingMedia = buildZip(Map.of("quiz.json", """
                {
                  "schemaVersion": 1,
                  "quiz": {
                    "name": "Missing Media",
                    "categories": [{
                      "name": "Cat",
                      "type": "OPEN",
                      "questions": [{
                        "text": "Q1",
                        "media": [{"kind": "IMAGE", "role": "QUESTION", "file": "media/missing.png"}]
                      }]
                    }]
                  }
                }
                """.getBytes(StandardCharsets.UTF_8)));
        assertThatThrownBy(() -> importExportService.importQuiz(
                new MockMultipartFile("file", "missing.zip", "application/zip", missingMedia)))
                .isInstanceOf(BadRequestException.class)
                .hasMessageContaining("Missing media file");

        byte[] disallowedExt = buildZip(Map.of(
                "quiz.json", """
                {
                  "schemaVersion": 1,
                  "quiz": {
                    "name": "Bad Ext",
                    "categories": [{
                      "name": "Cat",
                      "type": "OPEN",
                      "questions": [{
                        "text": "Q1",
                        "media": [{"role": "QUESTION", "file": "media/vector.svg"}]
                      }]
                    }]
                  }
                }
                """.getBytes(StandardCharsets.UTF_8),
                "media/vector.svg", "<svg/>".getBytes(StandardCharsets.UTF_8)));
        assertThatThrownBy(() -> importExportService.importQuiz(
                new MockMultipartFile("file", "svg.zip", "application/zip", disallowedExt)))
                .isInstanceOf(BadRequestException.class)
                .hasMessageContaining("Unsupported file extension");

        byte[] kindMismatch = buildZip(Map.of(
                "quiz.json", """
                {
                  "schemaVersion": 1,
                  "quiz": {
                    "name": "Kind Mismatch",
                    "categories": [{
                      "name": "Cat",
                      "type": "OPEN",
                      "questions": [{
                        "text": "Q1",
                        "media": [{"kind": "AUDIO", "role": "QUESTION", "file": "media/pic.png"}]
                      }]
                    }]
                  }
                }
                """.getBytes(StandardCharsets.UTF_8),
                "media/pic.png", new byte[] {1, 2, 3}));
        assertThatThrownBy(() -> importExportService.importQuiz(
                new MockMultipartFile("file", "mismatch.zip", "application/zip", kindMismatch)))
                .isInstanceOf(BadRequestException.class)
                .hasMessageContaining("Media kind mismatch");

        byte[] traversalEntry = buildZip(Map.of(
                "quiz.json", """
                {"schemaVersion": 1, "quiz": {"name": "Sneaky", "categories": []}}
                """.getBytes(StandardCharsets.UTF_8),
                "../evil.png", new byte[] {1, 2, 3}));
        assertThatThrownBy(() -> importExportService.importQuiz(
                new MockMultipartFile("file", "traversal.zip", "application/zip", traversalEntry)))
                .isInstanceOf(BadRequestException.class)
                .hasMessageContaining("Invalid archive entry path");
    }

    @Test
    void cleansUpAlreadyExtractedMediaWhenLaterEntryFails() throws Exception {
        byte[] zipWithEmptySecondMedia = buildZip(Map.of(
                "quiz.json", """
                {
                  "schemaVersion": 1,
                  "quiz": {
                    "name": "Partial Failure",
                    "categories": [{
                      "name": "Cat",
                      "type": "OPEN",
                      "questions": [{
                        "text": "Q1",
                        "media": [
                          {"kind": "IMAGE", "role": "QUESTION", "file": "media/ok.png"},
                          {"kind": "IMAGE", "role": "ANSWER", "file": "media/empty.png"}
                        ]
                      }]
                    }]
                  }
                }
                """.getBytes(StandardCharsets.UTF_8),
                "media/ok.png", new byte[] {(byte) 0x89, 0x50, 0x4E, 0x47},
                "media/empty.png", new byte[0]));

        assertThatThrownBy(() -> importExportService.importQuiz(
                new MockMultipartFile("file", "partial.zip", "application/zip", zipWithEmptySecondMedia)))
                .isInstanceOf(BadRequestException.class)
                .hasMessageContaining("empty");

        assertThat(quizRepository.findAll()).isEmpty();
        Path dir = Path.of(mediaDir);
        if (Files.isDirectory(dir)) {
            try (var stream = Files.list(dir)) {
                assertThat(stream.toList()).isEmpty();
            }
        }
    }

    private static byte[] buildZip(Map<String, byte[]> entries) throws IOException {
        ByteArrayOutputStream baos = new ByteArrayOutputStream();
        try (ZipOutputStream zos = new ZipOutputStream(baos, StandardCharsets.UTF_8)) {
            for (Map.Entry<String, byte[]> entry : entries.entrySet()) {
                zos.putNextEntry(new ZipEntry(entry.getKey()));
                zos.write(entry.getValue());
                zos.closeEntry();
            }
        }
        return baos.toByteArray();
    }
}
