package com.fonda.quizmaster.web;

import com.fonda.quizmaster.quiz.MediaService;
import org.springframework.core.io.Resource;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/media")
public class MediaController {

    private final MediaService mediaService;

    public MediaController(MediaService mediaService) {
        this.mediaService = mediaService;
    }

    @GetMapping("/{id}")
    public ResponseEntity<Resource> serve(@PathVariable Long id) {
        MediaService.MediaContent content = mediaService.load(id);
        return ResponseEntity.ok()
                .contentType(content.contentType())
                .header("X-Content-Type-Options", "nosniff")
                .body(content.resource());
    }
}
