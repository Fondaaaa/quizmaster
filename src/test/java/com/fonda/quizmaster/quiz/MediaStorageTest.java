package com.fonda.quizmaster.quiz;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import com.fonda.quizmaster.web.BadRequestException;
import com.fonda.quizmaster.web.NotFoundException;
import java.io.ByteArrayInputStream;
import java.nio.file.Files;
import java.nio.file.Path;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.io.TempDir;
import org.springframework.core.io.Resource;
import org.springframework.http.MediaType;
import org.springframework.mock.web.MockMultipartFile;
import org.springframework.util.unit.DataSize;

class MediaStorageTest {

    @TempDir
    Path tempDir;

    @Test
    void storesLoadsAndDeletesValidMediaFiles() throws Exception {
        MediaStorage storage = new MediaStorage(tempDir.toString(), DataSize.ofMegabytes(25));

        byte[] pngBytes = new byte[] {(byte) 0x89, 0x50, 0x4E, 0x47};
        MockMultipartFile png = new MockMultipartFile("file", "../sneaky/photo.PNG", "image/png", pngBytes);

        MediaStorage.StoredMedia stored = storage.store(png);
        assertThat(stored.kind()).isEqualTo(MediaKind.IMAGE);
        assertThat(stored.relativePath()).endsWith(".png").doesNotContain("sneaky").doesNotContain("photo");
        assertThat(storage.contentTypeFor(stored.relativePath())).isEqualTo(MediaType.IMAGE_PNG);

        Resource resource = storage.loadAsResource(stored.relativePath());
        assertThat(resource.getContentAsByteArray()).isEqualTo(pngBytes);

        storage.deleteQuietly(stored.relativePath());
        assertThat(Files.exists(tempDir.resolve(stored.relativePath()))).isFalse();
        assertThatThrownBy(() -> storage.loadAsResource(stored.relativePath()))
                .isInstanceOf(NotFoundException.class);
    }

    @Test
    void derivesAudioAndVideoKinds() {
        MediaStorage storage = new MediaStorage(tempDir.toString(), DataSize.ofMegabytes(25));

        MediaStorage.StoredMedia audio = storage.store(
                new MockMultipartFile("file", "clip.mp3", "audio/mpeg", new byte[] {1, 2, 3}));
        MediaStorage.StoredMedia video = storage.store(
                new MockMultipartFile("file", "intro.mp4", "video/mp4", new byte[] {4, 5, 6}));

        assertThat(audio.kind()).isEqualTo(MediaKind.AUDIO);
        assertThat(video.kind()).isEqualTo(MediaKind.VIDEO);
    }

    @Test
    void rejectsEmptyOversizedDisallowedAndMismatchedFiles() {
        MediaStorage storage = new MediaStorage(tempDir.toString(), DataSize.ofBytes(4));

        assertThatThrownBy(() -> storage.store(new MockMultipartFile("file", "a.png", "image/png", new byte[0])))
                .isInstanceOf(BadRequestException.class);

        assertThatThrownBy(() -> storage.store(new MockMultipartFile("file", "a.png", "image/png", new byte[5])))
                .isInstanceOf(BadRequestException.class)
                .hasMessageContaining("too large");

        assertThatThrownBy(() -> storage.store(new MockMultipartFile("file", "shell.sh", "text/plain", new byte[] {1})))
                .isInstanceOf(BadRequestException.class);

        assertThatThrownBy(() -> storage.store(new MockMultipartFile("file", "fake.png", "text/html", new byte[] {1})))
                .isInstanceOf(BadRequestException.class);

        assertThatThrownBy(() -> storage.store(new MockMultipartFile("file", "noext", "image/png", new byte[] {1})))
                .isInstanceOf(BadRequestException.class);
    }

    @Test
    void rejectsPathTraversalOnLoad() {
        MediaStorage storage = new MediaStorage(tempDir.toString(), DataSize.ofMegabytes(25));

        assertThatThrownBy(() -> storage.loadAsResource("../secret.png"))
                .isInstanceOf(BadRequestException.class);
        assertThatThrownBy(() -> storage.loadAsResource("sub/file.png"))
                .isInstanceOf(BadRequestException.class);
        assertThatThrownBy(() -> storage.loadAsResource("..\\secret.png"))
                .isInstanceOf(BadRequestException.class);
    }

    @Test
    void storesValidStreamUnderGeneratedName() throws Exception {
        MediaStorage storage = new MediaStorage(tempDir.toString(), DataSize.ofMegabytes(25));

        byte[] audioBytes = new byte[] {1, 2, 3, 4};
        MediaStorage.StoredMedia stored = storage.store("media/clip.MP3", new ByteArrayInputStream(audioBytes));

        assertThat(stored.kind()).isEqualTo(MediaKind.AUDIO);
        assertThat(stored.relativePath()).endsWith(".mp3").doesNotContain("clip").doesNotContain("/");
        assertThat(storage.loadAsResource(stored.relativePath()).getContentAsByteArray()).isEqualTo(audioBytes);
    }

    @Test
    void rejectsInvalidStreamsAndLeavesNoPartialFiles() throws Exception {
        MediaStorage storage = new MediaStorage(tempDir.toString(), DataSize.ofBytes(4));

        assertThatThrownBy(() -> storage.store("a.png", null))
                .isInstanceOf(BadRequestException.class);
        assertThatThrownBy(() -> storage.store("a.png", new ByteArrayInputStream(new byte[0])))
                .isInstanceOf(BadRequestException.class)
                .hasMessageContaining("empty");
        assertThatThrownBy(() -> storage.store("a.png", new ByteArrayInputStream(new byte[5])))
                .isInstanceOf(BadRequestException.class)
                .hasMessageContaining("too large");
        assertThatThrownBy(() -> storage.store("script.svg", new ByteArrayInputStream(new byte[] {1})))
                .isInstanceOf(BadRequestException.class);
        assertThatThrownBy(() -> storage.store("noext", new ByteArrayInputStream(new byte[] {1})))
                .isInstanceOf(BadRequestException.class);

        try (var files = Files.list(tempDir)) {
            assertThat(files.toList()).isEmpty();
        }
    }

    @Test
    void kindForFilenameValidatesExtension() {
        MediaStorage storage = new MediaStorage(tempDir.toString(), DataSize.ofMegabytes(25));

        assertThat(storage.kindForFilename("media/pic.WEBP")).isEqualTo(MediaKind.IMAGE);
        assertThat(storage.kindForFilename("clip.ogg")).isEqualTo(MediaKind.AUDIO);
        assertThat(storage.kindForFilename("vid.webm")).isEqualTo(MediaKind.VIDEO);
        assertThatThrownBy(() -> storage.kindForFilename("bad.exe"))
                .isInstanceOf(BadRequestException.class);
    }
}
