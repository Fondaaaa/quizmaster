package com.fonda.quizmaster.quiz;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import com.fonda.quizmaster.web.NotFoundException;
import com.fonda.quizmaster.web.dto.CategoryDetail;
import com.fonda.quizmaster.web.dto.CategoryRequest;
import com.fonda.quizmaster.web.dto.MediaResponse;
import com.fonda.quizmaster.web.dto.QuestionRequest;
import com.fonda.quizmaster.web.dto.QuestionResponse;
import com.fonda.quizmaster.web.dto.QuizDetail;
import com.fonda.quizmaster.web.dto.QuizRequest;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.List;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.mock.web.MockMultipartFile;

@SpringBootTest
class MediaServiceTest {

    @Autowired
    private QuizService quizService;

    @Autowired
    private MediaService mediaService;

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
    void uploadLoadDeleteAndRepackPositions() throws Exception {
        QuizDetail quiz = quizService.createQuiz(new QuizRequest("Media Quiz", null, QuestionKind.MULTIPLE_CHOICE, null));
        CategoryDetail cat = quizService.addCategory(
                quiz.id(), new CategoryRequest("Images", null, QuestionKind.MULTIPLE_CHOICE, 1));
        QuestionResponse question = quizService.addQuestionToCategory(cat.id(), new QuestionRequest(
                "Identify this image", null, null, List.of(), null));

        byte[] imgBytes = new byte[] {(byte) 0x89, 0x50, 0x4E, 0x47};
        MediaResponse m0 = mediaService.upload(
                question.id(),
                null, // defaults to QUESTION
                new MockMultipartFile("file", "pic.png", "image/png", imgBytes));
        MediaResponse m1 = mediaService.upload(
                question.id(),
                MediaRole.ANSWER,
                new MockMultipartFile("file", "clip.mp3", "audio/mpeg", new byte[] {1, 2, 3}));

        assertThat(m0.position()).isEqualTo(0);
        assertThat(m0.kind()).isEqualTo(MediaKind.IMAGE);
        assertThat(m0.role()).isEqualTo(MediaRole.QUESTION);
        assertThat(m0.url()).isEqualTo("/media/" + m0.id());

        assertThat(m1.position()).isEqualTo(1);
        assertThat(m1.kind()).isEqualTo(MediaKind.AUDIO);
        assertThat(m1.role()).isEqualTo(MediaRole.ANSWER);

        MediaService.MediaContent loaded = mediaService.load(m0.id());
        assertThat(loaded.contentType()).isEqualTo(MediaType.IMAGE_PNG);
        assertThat(loaded.resource().getContentAsByteArray()).isEqualTo(imgBytes);

        String m0Path = mediaRepository.findById(m0.id()).orElseThrow().getPath();
        assertThat(Files.exists(Path.of(mediaDir, m0Path))).isTrue();

        // Delete first item: second item should re-pack to position 0, and file should be removed
        mediaService.delete(m0.id());
        assertThat(Files.exists(Path.of(mediaDir, m0Path))).isFalse();

        QuizDetail afterDelete = quizService.getQuiz(quiz.id());
        List<MediaResponse> remaining = afterDelete.categories().getFirst().questions().getFirst().media();
        assertThat(remaining).hasSize(1);
        assertThat(remaining.getFirst().id()).isEqualTo(m1.id());
        assertThat(remaining.getFirst().position()).isEqualTo(0);
    }

    @Test
    void deletingQuestionAndQuizDeletesMediaFilesFromDisk() {
        QuizDetail quiz = quizService.createQuiz(new QuizRequest("Cascade Quiz", null, QuestionKind.OPEN, null));
        CategoryDetail cat1 = quizService.addCategory(quiz.id(), new CategoryRequest("C1", null, QuestionKind.OPEN, 1));
        CategoryDetail cat2 = quizService.addCategory(quiz.id(), new CategoryRequest("C2", null, QuestionKind.OPEN, 1));
        QuestionResponse q1 = quizService.addQuestionToCategory(cat1.id(), new QuestionRequest("Q1", null, null, List.of(), null));
        QuestionResponse q2 = quizService.addQuestionToCategory(cat2.id(), new QuestionRequest("Q2", null, null, List.of(), null));

        MediaResponse m1 = mediaService.upload(
                q1.id(), MediaRole.QUESTION, new MockMultipartFile("file", "a.png", "image/png", new byte[] {1}));
        MediaResponse m2 = mediaService.upload(
                q2.id(), MediaRole.ANSWER, new MockMultipartFile("file", "b.png", "image/png", new byte[] {2}));

        String p1 = mediaRepository.findById(m1.id()).orElseThrow().getPath();
        String p2 = mediaRepository.findById(m2.id()).orElseThrow().getPath();
        assertThat(Files.exists(Path.of(mediaDir, p1))).isTrue();
        assertThat(Files.exists(Path.of(mediaDir, p2))).isTrue();

        quizService.deleteCategory(cat1.id());
        assertThat(Files.exists(Path.of(mediaDir, p1))).isFalse();
        assertThat(Files.exists(Path.of(mediaDir, p2))).isTrue();

        quizService.deleteQuiz(quiz.id());
        assertThat(Files.exists(Path.of(mediaDir, p2))).isFalse();
    }

    @Test
    void throwsNotFoundForMissingQuestionOrMedia() {
        assertThatThrownBy(() -> mediaService.upload(
                999L, MediaRole.QUESTION, new MockMultipartFile("file", "a.png", "image/png", new byte[] {1})))
                .isInstanceOf(NotFoundException.class);

        assertThatThrownBy(() -> mediaService.load(999L))
                .isInstanceOf(NotFoundException.class);

        assertThatThrownBy(() -> mediaService.delete(999L))
                .isInstanceOf(NotFoundException.class);
    }
}
