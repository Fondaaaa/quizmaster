package com.fonda.quizmaster.web;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.multipart;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.content;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.header;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.fonda.quizmaster.quiz.QuestionKind;
import com.fonda.quizmaster.quiz.QuizRepository;
import com.fonda.quizmaster.quiz.QuizService;
import com.fonda.quizmaster.web.dto.CategoryDetail;
import com.fonda.quizmaster.web.dto.CategoryRequest;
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
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.http.MediaType;
import org.springframework.mock.web.MockMultipartFile;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.request.RequestPostProcessor;
import tools.jackson.databind.json.JsonMapper;

@SpringBootTest
@AutoConfigureMockMvc
class MediaControllerTest {

    @Autowired
    private MockMvc mvc;

    @Autowired
    private QuizService quizService;

    @Autowired
    private QuizRepository quizRepository;

    @Value("${quizmaster.media.dir}")
    private String mediaDir;

    private final JsonMapper json = JsonMapper.builder().build();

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

    private static RequestPostProcessor from(String ip) {
        return req -> {
            req.setRemoteAddr(ip);
            return req;
        };
    }

    @Test
    void uploadServeAndDeleteMediaLifecycle() throws Exception {
        QuizDetail quiz = quizService.createQuiz(new QuizRequest("Geo", null, QuestionKind.MULTIPLE_CHOICE, null));
        CategoryDetail cat = quizService.addCategory(
                quiz.id(), new CategoryRequest("Flags", null, QuestionKind.MULTIPLE_CHOICE, 1));
        QuestionResponse question = quizService.addQuestionToCategory(cat.id(), new QuestionRequest(
                "Flag?", null, null, List.of(), null));

        byte[] pngBytes = new byte[] {(byte) 0x89, 0x50, 0x4E, 0x47, 0x0D, 0x0A};
        MockMultipartFile file = new MockMultipartFile("file", "flag.png", "image/png", pngBytes);

        String createdJson = mvc.perform(multipart("/api/admin/questions/{id}/media", question.id())
                        .file(file)
                        .param("role", "ANSWER")
                        .with(from("127.0.0.1")))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.position").value(0))
                .andExpect(jsonPath("$.kind").value("IMAGE"))
                .andExpect(jsonPath("$.role").value("ANSWER"))
                .andReturn()
                .getResponse()
                .getContentAsString();

        long mediaId = json.readTree(createdJson).get("id").asLong();

        mvc.perform(get("/media/{id}", mediaId).with(from("127.0.0.1")))
                .andExpect(status().isOk())
                .andExpect(content().contentType(MediaType.IMAGE_PNG))
                .andExpect(header().string("X-Content-Type-Options", "nosniff"))
                .andExpect(content().bytes(pngBytes));

        mvc.perform(get("/api/admin/quizzes/{id}", quiz.id()).with(from("127.0.0.1")))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.categories[0].questions[0].media[0].id").value(mediaId))
                .andExpect(jsonPath("$.categories[0].questions[0].media[0].url").value("/media/" + mediaId));

        mvc.perform(delete("/api/admin/media/{id}", mediaId).with(from("127.0.0.1")))
                .andExpect(status().isNoContent());

        mvc.perform(get("/media/{id}", mediaId).with(from("127.0.0.1")))
                .andExpect(status().isNotFound());
    }

    @Test
    void handlesBadRequestsNotFoundAndForbidden() throws Exception {
        QuizDetail quiz = quizService.createQuiz(new QuizRequest("Geo", null, QuestionKind.OPEN, null));
        CategoryDetail cat = quizService.addCategory(
                quiz.id(), new CategoryRequest("General", null, QuestionKind.OPEN, 1));
        QuestionResponse question = quizService.addQuestionToCategory(cat.id(), new QuestionRequest(
                "Q?", null, null, List.of(), null));

        MockMultipartFile badFile = new MockMultipartFile("file", "script.js", "application/javascript", "alert(1)".getBytes());
        mvc.perform(multipart("/api/admin/questions/{id}/media", question.id())
                        .file(badFile)
                        .with(from("127.0.0.1")))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.error").value("bad_request"));

        MockMultipartFile validFile = new MockMultipartFile("file", "pic.png", "image/png", new byte[] {1, 2});
        mvc.perform(multipart("/api/admin/questions/{id}/media", question.id())
                        .file(validFile)
                        .param("role", "UNKNOWN")
                        .with(from("127.0.0.1")))
                .andExpect(status().isBadRequest());

        mvc.perform(multipart("/api/admin/questions/{id}/media", 999L)
                        .file(validFile)
                        .with(from("127.0.0.1")))
                .andExpect(status().isNotFound());

        mvc.perform(get("/media/999").with(from("127.0.0.1")))
                .andExpect(status().isNotFound());

        mvc.perform(delete("/api/admin/media/999").with(from("127.0.0.1")))
                .andExpect(status().isNotFound());

        mvc.perform(multipart("/api/admin/questions/{id}/media", question.id())
                        .file(validFile)
                        .with(from("192.168.1.50")))
                .andExpect(status().isForbidden());

        mvc.perform(get("/media/1").with(from("192.168.1.50")))
                .andExpect(status().isForbidden());
    }
}
