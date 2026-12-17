package com.fonda.quizmaster.quiz;

import com.fonda.quizmaster.web.NotFoundException;
import com.fonda.quizmaster.web.dto.MediaResponse;
import java.util.List;
import org.springframework.core.io.Resource;
import org.springframework.http.MediaType;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.multipart.MultipartFile;

@Service
@Transactional
public class MediaService {

    public record MediaContent(Resource resource, MediaType contentType) {}

    private final QuestionRepository questions;
    private final MediaRepository mediaRepository;
    private final MediaStorage storage;

    public MediaService(
            QuestionRepository questions,
            MediaRepository mediaRepository,
            MediaStorage storage) {
        this.questions = questions;
        this.mediaRepository = mediaRepository;
        this.storage = storage;
    }

    public MediaResponse upload(Long questionId, MediaRole role, MultipartFile file) {
        Question question = questions.findById(questionId)
                .orElseThrow(() -> new NotFoundException("Question not found: " + questionId));

        MediaRole effectiveRole = role != null ? role : MediaRole.QUESTION;
        MediaStorage.StoredMedia stored = storage.store(file);

        try {
            Media item = new Media(stored.kind(), effectiveRole, stored.relativePath());
            int nextPosition = question.getMedia().isEmpty()
                    ? 0
                    : question.getMedia().getLast().getPosition() + 1;
            item.setPosition(nextPosition);
            question.addMedia(item);
            mediaRepository.saveAndFlush(item);
            return MediaResponse.from(item);
        } catch (RuntimeException ex) {
            storage.deleteQuietly(stored.relativePath());
            throw ex;
        }
    }

    public void delete(Long mediaId) {
        Media item = mediaRepository.findById(mediaId)
                .orElseThrow(() -> new NotFoundException("Media not found: " + mediaId));

        String relativePath = item.getPath();
        Question question = item.getQuestion();
        question.getMedia().remove(item);
        List<Media> remaining = question.getMedia();
        for (int i = 0; i < remaining.size(); i++) {
            remaining.get(i).setPosition(i);
        }
        questions.saveAndFlush(question);
        storage.deleteQuietly(relativePath);
    }

    @Transactional(readOnly = true)
    public MediaContent load(Long mediaId) {
        Media item = mediaRepository.findById(mediaId)
                .orElseThrow(() -> new NotFoundException("Media not found: " + mediaId));
        return new MediaContent(
                storage.loadAsResource(item.getPath()),
                storage.contentTypeFor(item.getPath()));
    }
}
