package com.fonda.quizmaster.web;

import static org.springframework.http.MediaType.APPLICATION_JSON;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.fonda.quizmaster.quiz.QuizRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.request.RequestPostProcessor;
import tools.jackson.databind.JsonNode;
import tools.jackson.databind.json.JsonMapper;

@SpringBootTest
@AutoConfigureMockMvc
class QuizAdminControllerTest {

    @Autowired MockMvc mvc;
    @Autowired QuizRepository quizzes;

    private final JsonMapper mapper = JsonMapper.builder().build();

    private static RequestPostProcessor fromIp(String ip) {
        return req -> {
            req.setRemoteAddr(ip);
            return req;
        };
    }

    @BeforeEach
    void cleanDb() {
        quizzes.deleteAll();
    }

    @Test
    void fullQuizAndQuestionLifecycle() throws Exception {
        String createBody = """
                {"name":"Geography","description":"World capitals","type":"MULTIPLE_CHOICE","settings":{"defaultPoints":2}}
                """;
        String createdJson = mvc.perform(post("/api/admin/quizzes")
                        .with(fromIp("127.0.0.1"))
                        .contentType(APPLICATION_JSON)
                        .content(createBody))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.name").value("Geography"))
                .andExpect(jsonPath("$.settings.defaultPoints").value(2))
                .andReturn().getResponse().getContentAsString();

        long quizId = mapper.readTree(createdJson).get("id").asLong();

        mvc.perform(get("/api/admin/quizzes").with(fromIp("127.0.0.1")))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.length()").value(1))
                .andExpect(jsonPath("$[0].questionCount").value(0));

        mvc.perform(put("/api/admin/quizzes/" + quizId)
                        .with(fromIp("127.0.0.1"))
                        .contentType(APPLICATION_JSON)
                        .content("""
                                {"name":"World Geo","description":"Updated","type":"MULTIPLE_CHOICE","settings":{"defaultPoints":3}}
                                """))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.name").value("World Geo"))
                .andExpect(jsonPath("$.settings.defaultPoints").value(3));

        String q1Json = mvc.perform(post("/api/admin/quizzes/" + quizId + "/questions")
                        .with(fromIp("127.0.0.1"))
                        .contentType(APPLICATION_JSON)
                        .content("""
                                {
                                  "text":"Capital of France?",
                                  "options":[
                                    {"id":"a","text":"Paris","correct":true},
                                    {"id":"b","text":"Lyon","correct":false}
                                  ]
                                }
                                """))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.position").value(0))
                .andExpect(jsonPath("$.points").value(3))
                .andExpect(jsonPath("$.options[0].correct").value(true))
                .andReturn().getResponse().getContentAsString();
        long q1Id = mapper.readTree(q1Json).get("id").asLong();

        String q2Json = mvc.perform(post("/api/admin/quizzes/" + quizId + "/questions")
                        .with(fromIp("127.0.0.1"))
                        .contentType(APPLICATION_JSON)
                        .content("""
                                {
                                  "text":"Capital of Italy?",
                                  "type":"OPEN",
                                  "explanation":"Since 1871",
                                  "options":[{"id":"a","text":"Rome","correct":true}],
                                  "points":5
                                }
                                """))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.position").value(1))
                .andExpect(jsonPath("$.points").value(5))
                .andReturn().getResponse().getContentAsString();
        long q2Id = mapper.readTree(q2Json).get("id").asLong();

        mvc.perform(put("/api/admin/questions/" + q2Id)
                        .with(fromIp("127.0.0.1"))
                        .contentType(APPLICATION_JSON)
                        .content("""
                                {
                                  "text":"Capital of Italy (edited)?",
                                  "type":"OPEN",
                                  "options":[{"id":"a","text":"Rome","correct":true}],
                                  "points":4
                                }
                                """))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.text").value("Capital of Italy (edited)?"))
                .andExpect(jsonPath("$.points").value(4));

        mvc.perform(put("/api/admin/quizzes/" + quizId + "/order")
                        .with(fromIp("127.0.0.1"))
                        .contentType(APPLICATION_JSON)
                        .content("{\"questionIds\":[" + q2Id + "," + q1Id + "]}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.questions[0].id").value(q2Id))
                .andExpect(jsonPath("$.questions[1].id").value(q1Id));

        mvc.perform(delete("/api/admin/questions/" + q2Id).with(fromIp("127.0.0.1")))
                .andExpect(status().isNoContent());

        mvc.perform(get("/api/admin/quizzes/" + quizId).with(fromIp("127.0.0.1")))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.questions.length()").value(1))
                .andExpect(jsonPath("$.questions[0].id").value(q1Id))
                .andExpect(jsonPath("$.questions[0].position").value(0));

        mvc.perform(delete("/api/admin/quizzes/" + quizId).with(fromIp("127.0.0.1")))
                .andExpect(status().isNoContent());

        mvc.perform(get("/api/admin/quizzes/" + quizId).with(fromIp("127.0.0.1")))
                .andExpect(status().isNotFound())
                .andExpect(jsonPath("$.error").value("not_found"));
    }

    @Test
    void validationAndErrorResponses() throws Exception {
        // Blank quiz name -> 400
        mvc.perform(post("/api/admin/quizzes")
                        .with(fromIp("127.0.0.1"))
                        .contentType(APPLICATION_JSON)
                        .content("""
                                {"name":"  ","type":"MULTIPLE_CHOICE"}
                                """))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.error").value("validation_failed"));

        // Unknown QuestionKind enum -> 400
        mvc.perform(post("/api/admin/quizzes")
                        .with(fromIp("127.0.0.1"))
                        .contentType(APPLICATION_JSON)
                        .content("""
                                {"name":"Bad Type","type":"UNKNOWN_KIND"}
                                """))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.error").value("invalid_request"));

        // Create valid quiz for question/reorder checks
        JsonNode created = mapper.readTree(mvc.perform(post("/api/admin/quizzes")
                        .with(fromIp("127.0.0.1"))
                        .contentType(APPLICATION_JSON)
                        .content("""
                                {"name":"Quiz","type":"MULTIPLE_CHOICE"}
                                """))
                .andExpect(status().isCreated())
                .andReturn().getResponse().getContentAsString());
        long quizId = created.get("id").asLong();

        // Duplicate option ids -> 400
        mvc.perform(post("/api/admin/quizzes/" + quizId + "/questions")
                        .with(fromIp("127.0.0.1"))
                        .contentType(APPLICATION_JSON)
                        .content("""
                                {
                                  "text":"Q?",
                                  "options":[
                                    {"id":"a","text":"One","correct":true},
                                    {"id":"a","text":"Two","correct":false}
                                  ]
                                }
                                """))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.error").value("bad_request"));

        // Bad reorder (unknown id) -> 400
        mvc.perform(put("/api/admin/quizzes/" + quizId + "/order")
                        .with(fromIp("127.0.0.1"))
                        .contentType(APPLICATION_JSON)
                        .content("""
                                {"questionIds":[99999]}
                                """))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.error").value("bad_request"));

        // Unknown id -> 404
        mvc.perform(get("/api/admin/quizzes/99999").with(fromIp("127.0.0.1")))
                .andExpect(status().isNotFound())
                .andExpect(jsonPath("$.error").value("not_found"));

        // Non-loopback -> 403
        mvc.perform(get("/api/admin/quizzes").with(fromIp("192.168.1.99")))
                .andExpect(status().isForbidden());
    }

    @Test
    void categoryCrudAndReorderLifecycle() throws Exception {
        long quizId = mapper.readTree(mvc.perform(post("/api/admin/quizzes")
                        .with(fromIp("127.0.0.1"))
                        .contentType(APPLICATION_JSON)
                        .content("""
                                {"name":"Board Quiz","type":"MULTIPLE_CHOICE"}
                                """))
                .andExpect(status().isCreated())
                .andReturn().getResponse().getContentAsString()).get("id").asLong();

        long c1Id = mapper.readTree(mvc.perform(post("/api/admin/quizzes/" + quizId + "/categories")
                        .with(fromIp("127.0.0.1"))
                        .contentType(APPLICATION_JSON)
                        .content("""
                                {"name":"Europe","type":"MULTIPLE_CHOICE","defaultPoints":50}
                                """))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.position").value(0))
                .andExpect(jsonPath("$.defaultPoints").value(50))
                .andReturn().getResponse().getContentAsString()).get("id").asLong();

        long c2Id = mapper.readTree(mvc.perform(post("/api/admin/quizzes/" + quizId + "/categories")
                        .with(fromIp("127.0.0.1"))
                        .contentType(APPLICATION_JSON)
                        .content("""
                                {"name":"Asia","type":"OPEN"}
                                """))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.position").value(1))
                .andReturn().getResponse().getContentAsString()).get("id").asLong();

        mvc.perform(put("/api/admin/quizzes/" + quizId + "/categories/order")
                        .with(fromIp("127.0.0.1"))
                        .contentType(APPLICATION_JSON)
                        .content("{\"categoryIds\":[" + c2Id + "," + c1Id + "]}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.categories[0].id").value(c2Id))
                .andExpect(jsonPath("$.categories[1].id").value(c1Id));

        long q1Id = mapper.readTree(mvc.perform(post("/api/admin/categories/" + c1Id + "/questions")
                        .with(fromIp("127.0.0.1"))
                        .contentType(APPLICATION_JSON)
                        .content("""
                                {"text":"Capital of France?"}
                                """))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.points").value(50))
                .andReturn().getResponse().getContentAsString()).get("id").asLong();

        long q2Id = mapper.readTree(mvc.perform(post("/api/admin/categories/" + c1Id + "/questions")
                        .with(fromIp("127.0.0.1"))
                        .contentType(APPLICATION_JSON)
                        .content("""
                                {"text":"Capital of Italy?","points":100}
                                """))
                .andExpect(status().isCreated())
                .andReturn().getResponse().getContentAsString()).get("id").asLong();

        mvc.perform(put("/api/admin/categories/" + c1Id + "/order")
                        .with(fromIp("127.0.0.1"))
                        .contentType(APPLICATION_JSON)
                        .content("{\"questionIds\":[" + q2Id + "," + q1Id + "]}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.questions[0].id").value(q2Id));

        mvc.perform(delete("/api/admin/categories/" + c2Id).with(fromIp("127.0.0.1")))
                .andExpect(status().isNoContent());
    }
}
