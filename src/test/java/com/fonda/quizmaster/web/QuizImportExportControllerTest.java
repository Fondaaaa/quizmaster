package com.fonda.quizmaster.web;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.http.MediaType.APPLICATION_JSON;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.asyncDispatch;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.multipart;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.content;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.header;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.request;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.fonda.quizmaster.quiz.QuizRepository;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Path;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.http.HttpHeaders;
import org.springframework.mock.web.MockMultipartFile;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;
import org.springframework.test.web.servlet.request.RequestPostProcessor;
import tools.jackson.databind.JsonNode;
import tools.jackson.databind.json.JsonMapper;

@SpringBootTest
@AutoConfigureMockMvc
class QuizImportExportControllerTest {

    @Autowired MockMvc mvc;
    @Autowired QuizRepository quizzes;

    @Value("${quizmaster.media.dir}")
    private String mediaDir;

    private final JsonMapper mapper = JsonMapper.builder().build();

    private static RequestPostProcessor fromIp(String ip) {
        return req -> {
            req.setRemoteAddr(ip);
            return req;
        };
    }

    @AfterEach
    void cleanUp() throws Exception {
        quizzes.deleteAll();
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
    void exportAndImportRoundTripOverHttp() throws Exception {
        long quizId = mapper.readTree(mvc.perform(post("/api/admin/quizzes")
                        .with(fromIp("127.0.0.1"))
                        .contentType(APPLICATION_JSON)
                        .content("""
                                {
                                  "name": "Movie Night",
                                  "description": "Film trivia",
                                  "settings": {"pointScale": [100, 200]}
                                }
                                """))
                .andExpect(status().isCreated())
                .andReturn().getResponse().getContentAsString()).get("id").asLong();

        long catId = mapper.readTree(mvc.perform(post("/api/admin/quizzes/" + quizId + "/categories")
                        .with(fromIp("127.0.0.1"))
                        .contentType(APPLICATION_JSON)
                        .content("""
                                {"name": "Classics", "type": "MULTIPLE_CHOICE", "defaultPoints": 50}
                                """))
                .andExpect(status().isCreated())
                .andReturn().getResponse().getContentAsString()).get("id").asLong();

        long qId = mapper.readTree(mvc.perform(post("/api/admin/categories/" + catId + "/questions")
                        .with(fromIp("127.0.0.1"))
                        .contentType(APPLICATION_JSON)
                        .content("""
                                {
                                  "text": "Who directed Jaws?",
                                  "explanation": "Released in 1975",
                                  "options": [
                                    {"id": "a", "text": "Steven Spielberg", "correct": true},
                                    {"id": "b", "text": "George Lucas", "correct": false}
                                  ]
                                }
                                """))
                .andExpect(status().isCreated())
                .andReturn().getResponse().getContentAsString()).get("id").asLong();

        byte[] pngBytes = new byte[] {(byte) 0x89, 0x50, 0x4E, 0x47, 0x0D, 0x0A};
        mvc.perform(multipart("/api/admin/questions/" + qId + "/media")
                        .file(new MockMultipartFile("file", "poster.png", "image/png", pngBytes))
                        .param("role", "QUESTION")
                        .with(fromIp("127.0.0.1")))
                .andExpect(status().isCreated());

        MvcResult asyncExport = mvc.perform(get("/api/admin/quizzes/" + quizId + "/export")
                        .with(fromIp("127.0.0.1")))
                .andExpect(request().asyncStarted())
                .andReturn();

        MvcResult exported = mvc.perform(asyncDispatch(asyncExport))
                .andExpect(status().isOk())
                .andExpect(content().contentType("application/zip"))
                .andExpect(header().string(
                        HttpHeaders.CONTENT_DISPOSITION,
                        "attachment; filename=\"movie-night-quiz-" + quizId + ".zip\""))
                .andReturn();

        byte[] zipBytes = exported.getResponse().getContentAsByteArray();
        assertThat(zipBytes).isNotEmpty();

        String importedJson = mvc.perform(multipart("/api/admin/quizzes/import")
                        .file(new MockMultipartFile("file", "movie-night.zip", "application/zip", zipBytes))
                        .with(fromIp("127.0.0.1")))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.name").value("Movie Night"))
                .andExpect(jsonPath("$.description").value("Film trivia"))
                .andExpect(jsonPath("$.settings.pointScale[0]").value(100))
                .andExpect(jsonPath("$.categories[0].name").value("Classics"))
                .andExpect(jsonPath("$.categories[0].questions[0].text").value("Who directed Jaws?"))
                .andExpect(jsonPath("$.categories[0].questions[0].points").value(100))
                .andExpect(jsonPath("$.categories[0].questions[0].media.length()").value(1))
                .andReturn().getResponse().getContentAsString();

        JsonNode imported = mapper.readTree(importedJson);
        long importedQuizId = imported.get("id").asLong();
        assertThat(importedQuizId).isNotEqualTo(quizId);

        String mediaUrl = imported.get("categories").get(0)
                .get("questions").get(0)
                .get("media").get(0)
                .get("url").asText();

        mvc.perform(get(mediaUrl).with(fromIp("127.0.0.1")))
                .andExpect(status().isOk())
                .andExpect(content().contentType("image/png"))
                .andExpect(content().bytes(pngBytes));
    }

    @Test
    void errorHandlingAndAdminGuard() throws Exception {
        mvc.perform(get("/api/admin/quizzes/99999/export").with(fromIp("127.0.0.1")))
                .andExpect(status().isNotFound())
                .andExpect(jsonPath("$.error").value("not_found"));

        mvc.perform(multipart("/api/admin/quizzes/import")
                        .file(new MockMultipartFile(
                                "file", "bad.zip", "application/zip", "not-a-zip".getBytes(StandardCharsets.UTF_8)))
                        .with(fromIp("127.0.0.1")))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.error").value("bad_request"));

        mvc.perform(multipart("/api/admin/quizzes/import")
                        .with(fromIp("127.0.0.1")))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.error").value("bad_request"));

        mvc.perform(get("/api/admin/quizzes/1/export").with(fromIp("192.168.1.99")))
                .andExpect(status().isForbidden());

        mvc.perform(multipart("/api/admin/quizzes/import")
                        .file(new MockMultipartFile("file", "quiz.zip", "application/zip", new byte[] {1, 2}))
                        .with(fromIp("192.168.1.99")))
                .andExpect(status().isForbidden());
    }
}
